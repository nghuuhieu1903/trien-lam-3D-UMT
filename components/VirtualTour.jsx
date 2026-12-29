'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { getNodeFrom, getNodeThumb, getPhotos, normDeg, resolveHotspotsFrom, resolveTourData } from '@/data/tourData';
import { fetchPublicData } from '@/lib/data/client';
import { getDraft, getSession } from '@/lib/admin/api';
import { normalizeSite } from '@/lib/data/schema';
import { sendAnalyticsHit } from '@/lib/data/visitorClient';
import { copyrightLine } from '@/lib/license';
import { tokenHex, tokenRgb, MAP_BACKDROP } from '@/lib/tokens';
import HelpCenter from '@/components/help/HelpCenter';
import { TOUR_HELP } from '@/data/helpContent';
import { isTypingTarget } from '@/lib/world/perfStats';
import {
  Map as MapIcon, Image as ImageIcon, Compass, RotateCw, Maximize2, Navigation,
  Crosshair, ChevronRight, X, Copy, List, CircleHelp,
} from 'lucide-react';

const FOV_DEFAULT = 75;
const FOV_MIN = 35;
const FOV_MAX = 90;
const DEG = Math.PI / 180;

/** yaw/pitch (độ) → vector hướng. yaw 0 = giữa pano_f (trục -Z), yaw 90 = pano_r (trục +X) */
const dirFromYawPitch = (yaw, pitch) =>
  new THREE.Vector3(
    Math.sin(yaw * DEG) * Math.cos(pitch * DEG),
    Math.sin(pitch * DEG),
    -Math.cos(yaw * DEG) * Math.cos(pitch * DEG)
  );

const yawPitchFromDir = (d) => ({
  yaw: Math.atan2(d.x, -d.z) / DEG,
  pitch: Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) / DEG,
});

/** Xoay camera nhìn về yaw/pitch (camera đứng sát gốc toạ độ, OrbitControls xoay quanh gốc) */
const lookAt = (camera, controls, yaw, pitch = 0) => {
  camera.position.copy(dirFromYawPitch(yaw, pitch).multiplyScalar(-0.1));
  controls.target.set(0, 0, 0);
  controls.update();
};

export default function VirtualTour({ initialNodeId, draft = false, onBack }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const hotspotsRef = useRef([]); // hotspot đã tính yaw/pitch của trạm hiện tại (dùng trong vòng lặp render)
  const hotspotElsRef = useRef([]); // phần tử DOM của từng hotspot
  const radarRefs = useRef([]); // quạt hướng nhìn trên sơ đồ nhỏ và sơ đồ lớn
  const headingRef = useRef(null);
  const loadTokenRef = useRef(0);
  const pointerDownRef = useRef(null);

  const [tour, setTour] = useState(() => resolveTourData(null));
  const [siteLoaded, setSiteLoaded] = useState(false);
  const [currentNodeId, setCurrentNodeId] = useState(initialNodeId ?? null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showList, setShowList] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [debugMode, setDebugMode] = useState(false);
  const [clicked, setClicked] = useState(null);
  const [copied, setCopied] = useState(false);

  const currentNode = useMemo(
    () => getNodeFrom(tour, currentNodeId ?? tour.startNodeId) ?? tour.nodes[0],
    [tour, currentNodeId],
  );
  const hotspots = useMemo(() => resolveHotspotsFrom(tour, currentNode), [tour, currentNode]);
  const photos = useMemo(() => (currentNode ? getPhotos(currentNode) : []), [currentNode]);

  useEffect(() => {
    let cancelled = false;
    async function loadSite() {
      let site = null;
      try {
        const pub = await fetchPublicData();
        site = pub.site;
        if (draft) {
          try {
            const session = await getSession();
            if (session?.loggedIn) {
              const d = await getDraft();
              site = normalizeSite(d.site);
            }
          } catch {
            // Dùng dữ liệu công khai nếu chưa đăng nhập hoặc lỗi đọc nháp
          }
        }
      } catch {
        site = null;
      }
      if (cancelled) return;
      const nextTour = resolveTourData(site);
      setTour(nextTour);
      setCurrentNodeId((cur) => {
        if (cur && getNodeFrom(nextTour, cur)) return cur;
        if (initialNodeId && getNodeFrom(nextTour, initialNodeId)) return initialNodeId;
        return nextTour.startNodeId;
      });
      setSiteLoaded(true);
    }
    loadSite();
    return () => { cancelled = true; };
  }, [draft, initialNodeId]);

  // Cho vòng lặp render đọc dữ liệu trạm mới nhất mà không phải dựng lại scene
  useEffect(() => {
    hotspotsRef.current = hotspots;
    headingRef.current = currentNode?.heading ?? null;
  }, [hotspots, currentNode]);

  useEffect(() => {
    if (currentNodeId) {
      sendAnalyticsHit({ event: 'heartbeat' });
    }
  }, [currentNodeId]);

  // Màn hình nhỏ: ẩn danh sách khu vực lúc đầu để không che ảnh 360°
  useEffect(() => {
    if (window.innerWidth < 768) setShowList(false);
  }, []);

  /* 1. Khởi tạo Three.js Scene & Controls – CHỈ MỘT LẦN */
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(tokenHex('overlay', '#0f172a'));
    scene.backgroundRotation.set(0, Math.PI, 0); // xem giải thích ở phần tải cubemap
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      FOV_DEFAULT,
      container.clientWidth / container.clientHeight,
      0.01,
      1000
    );
    cameraRef.current = camera;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Không khởi tạo được WebGL 360°:', err);
      setLoadError('Trình duyệt đang tắt WebGL hoặc tăng tốc phần cứng.');
      setIsLoading(false);
      return;
    }
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false; // zoom bằng FOV (dolly trong pano không có tác dụng)
    controls.enablePan = false;
    controls.rotateSpeed = -0.35; // kéo chuột "nắm ảnh" tự nhiên khi đứng bên trong khối cầu
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotateSpeed = 0.6;
    controlsRef.current = controls;
    lookAt(camera, controls, 0, 0);

    // Zoom bằng con lăn → đổi FOV
    const onWheel = (e) => {
      e.preventDefault();
      camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.03, FOV_MIN, FOV_MAX);
      camera.updateProjectionMatrix();
    };
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const tmp = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    let reqId;
    const animate = () => {
      reqId = requestAnimationFrame(animate);
      controls.update();
      camera.getWorldDirection(camDir);

      // Quạt hướng nhìn trên sơ đồ = heading của trạm + góc yaw camera (cập nhật DOM trực tiếp, không setState mỗi khung hình)
      const heading = headingRef.current;
      if (heading != null) {
        const mapAngle = heading + yawPitchFromDir(camDir).yaw;
        radarRefs.current.forEach((el) => el && (el.style.transform = `rotate(${mapAngle}deg)`));
      }

      // Chiếu hotspot 3D → toạ độ màn hình
      const w = container.clientWidth;
      const h = container.clientHeight;
      hotspotsRef.current.forEach((hs, i) => {
        const el = hotspotElsRef.current[i];
        if (!el) return;
        tmp.copy(dirFromYawPitch(hs.yaw, hs.pitch));
        const visible = tmp.dot(camDir) > 0.2;
        if (!visible) {
          el.style.visibility = 'hidden';
          return;
        }
        tmp.multiplyScalar(100).project(camera);
        el.style.visibility = 'visible';
        el.style.transform = `translate3d(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px, 0) translate(-50%, -50%)`;
      });

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(reqId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('wheel', onWheel);
      controls.dispose();
      if (scene.background?.isTexture) scene.background.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, []);

  /* 2. Tải ảnh 360° (equirectangular panoUrl hoặc cubemap 6 mặt folder) khi đổi trạm */
  useEffect(() => {
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!scene || !camera || !controls || !siteLoaded || !currentNode) return;

    const token = ++loadTokenRef.current; // bỏ qua kết quả của lần tải cũ nếu người dùng bấm chuyển trạm liên tục
    let activeTween = null;
    setIsLoading(true);
    setLoadError(null);

    const applyTexture = (texture, rotationY) => {
      if (token !== loadTokenRef.current) {
        texture.dispose();
        return;
      }
      texture.colorSpace = THREE.SRGBColorSpace;
      scene.backgroundRotation.set(0, rotationY, 0);
      const old = scene.background;
      scene.background = texture;
      if (old?.isTexture) old.dispose();

      lookAt(camera, controls, currentNode.initialYaw ?? 0, currentNode.initialPitch ?? 0);
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        camera.fov = FOV_DEFAULT;
        camera.updateProjectionMatrix();
      } else {
        activeTween = gsap.fromTo(
          camera,
          { fov: 50 },
          { fov: FOV_DEFAULT, duration: 1.1, ease: 'power2.out', onUpdate: () => camera.updateProjectionMatrix() },
        );
      }
      setIsLoading(false);
    };

    if (currentNode.panoUrl) {
      const loader = new THREE.TextureLoader();
      loader.load(
        currentNode.panoUrl,
        (texture) => {
          texture.mapping = THREE.EquirectangularReflectionMapping;
          applyTexture(texture, 0);
        },
        undefined,
        (err) => {
          if (token !== loadTokenRef.current) return;
          console.error('Lỗi tải ảnh 360°:', err);
          setLoadError(`Không tải được ảnh 360°: ${currentNode.panoUrl}`);
          setIsLoading(false);
        },
      );
      return () => {
        loadTokenRef.current++;
        activeTween?.kill();
      };
    }

    if (currentNode.folder) {
      const loader = new THREE.CubeTextureLoader();
      loader.setPath(`${currentNode.folder}/`);
      // Thứ tự CubeTexture của Three.js: +X, -X, +Y, -Y, +Z, -Z.
      // Với thứ tự này camera nhìn -Z sẽ thấy pano_b, nên nền được xoay 180° (scene.backgroundRotation)
      // để hướng nhìn ban đầu là pano_f và quay phải thấy pano_r – trần/sàn vẫn khớp mép (đã kiểm tra bằng ảnh chụp).
      loader.load(
        ['pano_r.jpg', 'pano_l.jpg', 'pano_u.jpg', 'pano_d.jpg', 'pano_f.jpg', 'pano_b.jpg'],
        (texture) => applyTexture(texture, Math.PI),
        undefined,
        (err) => {
          if (token !== loadTokenRef.current) return;
          console.error('Lỗi tải ảnh cubemap:', err);
          setLoadError(`Không tải được ảnh 360° trong thư mục ${currentNode.folder}`);
          setIsLoading(false);
        },
      );
      return () => {
        loadTokenRef.current++;
        activeTween?.kill();
      };
    }

    setLoadError(`Trạm "${currentNode.name}" chưa có ảnh 360°`);
    setIsLoading(false);
    return () => {
      loadTokenRef.current++;
      activeTween?.kill();
    };
  }, [currentNode, siteLoaded]);

  /* 3. Tự động xoay */
  useEffect(() => {
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  /* Chế độ đo: click (không kéo) để lấy yaw/pitch */
  const handlePointerDown = (e) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };
  const handleCanvasClick = (e) => {
    if (!debugMode || !mountRef.current || !cameraRef.current) return;
    const down = pointerDownRef.current;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return; // đang kéo xoay, không tính là click
    const rect = mountRef.current.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);
    const { yaw, pitch } = yawPitchFromDir(raycaster.ray.direction);
    setClicked({ yaw: Math.round(normDeg(yaw)), pitch: Math.round(pitch) });
    setCopied(false);
  };

  const copyClicked = () => {
    if (!clicked) return;
    const text = `{ targetId: '', label: '', yaw: ${clicked.yaw}, pitch: ${clicked.pitch} }`;
    navigator.clipboard?.writeText(text).then(() => setCopied(true)).catch(() => {});
  };

  const handleSelectNode = useCallback(
    (nodeId) => {
      const target = getNodeFrom(tour, nodeId);
      if (target && target.id !== currentNode?.id) {
        setShowGallery(false);
        setCurrentNodeId(target.id);
      }
    },
    [tour, currentNode?.id],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'KeyH' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target)) { setShowHelp(true); return; }
      if (e.key !== 'Escape') return;
      if (selectedPhoto) setSelectedPhoto(null);
      else if (showMap) setShowMap(false);
      else if (showGallery) setShowGallery(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPhoto, showMap, showGallery]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };

  /* Sơ đồ mặt bằng (dùng chung cho sơ đồ nhỏ và sơ đồ toàn màn hình) */
  const renderFloorplan = (big) => (
    <div className="relative w-full" style={{ aspectRatio: tour.floorplan.aspect }}>
      <img
        src={tour.floorplan.image}
        alt="Sơ đồ mặt bằng tầng trệt"
        className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none"
        draggable={false}
      />
      {big &&
        tour.floorplan.labels.map((l) => (
          <span
            key={l.text}
            style={{ left: `${l.x}%`, top: `${l.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 text-[10px] md:text-xs font-bold text-fg-muted tracking-wider pointer-events-none"
          >
            {l.text}
          </span>
        ))}
      {tour.nodes.map((node) => {
        const isCurrent = node.id === currentNode?.id;
        return (
          <div
            key={node.id}
            style={{ left: `${node.mapPos.x}%`, top: `${node.mapPos.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            {isCurrent && node.heading != null && (
              <div
                ref={(el) => (radarRefs.current[big ? 1 : 0] = el)}
                className={`absolute left-1/2 top-1/2 pointer-events-none ${big ? 'w-28 h-28 -ml-14 -mt-14' : 'w-14 h-14 -ml-7 -mt-7'}`}
              >
                <div
                  className="w-full h-full rounded-full"
                  style={{
                    background:
                      `conic-gradient(from -35deg, ${tokenRgb('primary', 0.55)} 0deg, ${tokenRgb('primary', 0.55)} 70deg, transparent 70deg)`,
                  }}
                />
              </div>
            )}
            <button
              onClick={() => {
                handleSelectNode(node.id);
                if (big) setShowMap(false);
              }}
              title={node.name}
              className={`relative z-10 block rounded-full border-2 transition-transform ${big ? 'w-5 h-5' : 'w-3.5 h-3.5'} ${
                isCurrent
                  ? 'bg-primary border-surface scale-125 shadow-glow-sm'
                  : 'bg-brand border-surface hover:scale-125 hover:bg-primary-hover'
              }`}
            />
            {big && (
              <button
                onClick={() => {
                  handleSelectNode(node.id);
                  setShowMap(false);
                }}
                className={`absolute left-1/2 -translate-x-1/2 ${node.mapLabel === 'top' ? 'bottom-6' : 'top-6'} whitespace-nowrap px-2.5 py-1 rounded-full text-[10px] md:text-xs font-bold uppercase shadow-md transition-all hover:scale-110 ${
                  isCurrent ? 'bg-primary text-primary-foreground' : 'bg-surface text-fg'
                }`}
              >
                {node.name}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-canvas font-sans select-none">
      {/* VÙNG CHỨA CANVAS 3D */}
      <div
        ref={mountRef}
        onPointerDown={handlePointerDown}
        onClick={handleCanvasClick}
        className={`w-full h-full ${debugMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
      />

      {/* LOADING CHUYỂN TRẠM */}
      {isLoading && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-canvas/70 backdrop-blur-sm">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-on-overlay text-sm tracking-widest uppercase">Đang tải không gian: {currentNode?.name ?? ''}...</p>
        </div>
      )}
      {loadError && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 bg-primary text-primary-foreground px-4 py-3 rounded-lg text-sm shadow-xl">
          {loadError}
        </div>
      )}

      {/* HOTSPOT CHUYỂN TRẠM – vị trí do vòng lặp render cập nhật trực tiếp */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {!isLoading &&
          hotspots.map((hs, idx) => (
            <button
              key={`${currentNode?.id}-${hs.targetId}-${idx}`}
              ref={(el) => (hotspotElsRef.current[idx] = el)}
              onClick={() => handleSelectNode(hs.targetId)}
              style={{ visibility: 'hidden' }}
              className="pointer-events-auto absolute left-0 top-0 group flex flex-col items-center focus:outline-none"
            >
              <span className="px-3 py-1 mb-2 text-xs font-semibold text-on-overlay bg-overlay/90 border border-on-overlay/20 rounded-full shadow-lg opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all whitespace-nowrap">
                {hs.label}
              </span>
              <span className="w-11 h-11 rounded-full bg-primary/90 border-2 border-surface flex items-center justify-center shadow-glow group-hover:bg-primary-hover group-hover:scale-110 transition-all animate-bounce">
                <Navigation className="w-5 h-5 text-primary-foreground -rotate-45" />
              </span>
            </button>
          ))}
      </div>

      {/* NÚT VỀ MÔ HÌNH 3D */}
      {onBack && (
        <button
          onClick={onBack}
          className="absolute bottom-20 md:bottom-auto md:top-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface text-fg text-sm font-bold uppercase shadow-xl hover:bg-primary hover:text-on-overlay transition-colors"
        >
          ← Về mô hình 3D
        </button>
      )}

      {/* HEADER: LOGO & TÊN TRẠM */}
      <div className="absolute top-3 left-3 md:top-5 md:left-5 z-20 flex items-center gap-3 md:gap-4 bg-overlay/80 backdrop-blur-md p-2.5 md:p-3 pr-4 md:pr-6 rounded-panel border border-on-overlay/15 shadow-xl max-w-[calc(100vw-1.5rem)] md:max-w-none">
        <img
          src={tour.logos.primary}
          alt="Logo"
          className="h-9 md:h-12 w-auto object-contain bg-surface rounded-lg p-1"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
        <div className="min-w-0">
          <span className="text-[10px] md:text-[11px] uppercase tracking-wider text-primary-soft font-bold block truncate">
            {currentNode?.category}
          </span>
          <h1 className="text-sm md:text-lg font-bold text-on-overlay leading-tight truncate">{currentNode?.name}</h1>
          <a href="/license" data-testid="copyright" className="block truncate text-[10px] text-on-overlay-muted hover:text-on-overlay">
            {copyrightLine()}
          </a>
        </div>
      </div>

      {/* DANH SÁCH TRẠM */}
      {showList && (
        <div className="absolute top-24 md:top-28 left-3 md:left-5 z-20 w-60 md:w-64 bg-overlay/80 backdrop-blur-md rounded-panel border border-on-overlay/15 shadow-xl overflow-hidden">
          <div className="px-4 py-3 bg-on-overlay/5 border-b border-on-overlay/10 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-on-overlay-muted flex items-center gap-2">
              <Compass className="w-4 h-4 text-primary" /> Danh sách khu vực
            </span>
            <button onClick={() => setShowList(false)} className="text-fg-subtle hover:text-on-overlay" aria-label="Ẩn danh sách">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-2 space-y-1.5 max-h-[45vh] overflow-y-auto">
            {tour.nodes.map((node) => {
              const active = node.id === currentNode?.id;
              return (
                <button
                  key={node.id}
                  onClick={() => handleSelectNode(node.id)}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-all ${
                    active ? 'bg-primary text-primary-foreground shadow-md' : 'text-on-overlay-muted hover:bg-on-overlay/10'
                  }`}
                >
                  <img
                    src={getNodeThumb(node)}
                    alt={node.name}
                    className="w-12 h-9 rounded object-cover border border-on-overlay/20 shrink-0"
                  />
                  <div className="overflow-hidden flex-1">
                    <p className="text-xs font-semibold truncate">{node.name}</p>
                    <p className={`text-[10px] truncate ${active ? 'text-primary-foreground/80' : 'text-fg-subtle'}`}>{node.category}</p>
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 ${active ? 'text-primary-foreground' : 'text-fg-muted'}`} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SƠ ĐỒ MẶT BẰNG NHỎ – GÓC PHẢI TRÊN */}
      <div className="hidden md:block absolute top-5 right-5 z-20 w-72 bg-overlay/85 backdrop-blur-md rounded-panel border border-on-overlay/15 shadow-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-on-overlay-muted">Sơ đồ tầng trệt</span>
          <button
            onClick={() => setShowMap(true)}
            className="text-on-overlay-muted hover:text-on-overlay"
            title="Phóng to sơ đồ"
            aria-label="Phóng to sơ đồ"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
        <div className="rounded-lg overflow-hidden bg-surface p-1">{renderFloorplan(false)}</div>
      </div>

      {/* CHẾ ĐỘ ĐO */}
      {debugMode && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 bg-warning text-warning-foreground px-4 py-2 rounded-lg font-mono text-xs font-bold shadow-lg flex flex-wrap items-center justify-center gap-3 max-w-[92vw]">
          <span>Click lên ảnh 360° để lấy hướng gắn hotspot:</span>
          <span className="bg-canvas text-warning-soft px-2 py-1 rounded">
            {clicked ? `yaw: ${clicked.yaw}, pitch: ${clicked.pitch}` : 'Chưa click'}
          </span>
          {clicked && (
            <button onClick={copyClicked} className="flex items-center gap-1 bg-canvas/90 text-on-overlay px-2 py-1 rounded">
              <Copy className="w-3 h-3" /> {copied ? 'Đã chép' : 'Chép'}
            </button>
          )}
        </div>
      )}

      {/* THANH CÔNG CỤ DƯỚI ĐÁY */}
      <div className="absolute bottom-4 md:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 md:gap-2 bg-overlay/85 backdrop-blur-md px-3 md:px-4 py-2.5 rounded-full border border-on-overlay/15 shadow-2xl">
        <button
          onClick={() => setShowGallery(!showGallery)}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            showGallery ? 'bg-primary text-primary-foreground' : 'text-on-overlay-muted hover:bg-on-overlay/10'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span className="hidden sm:inline">Ảnh chụp khu vực</span> ({photos.length})
        </button>
        <div className="h-4 w-px bg-on-overlay/15 mx-1" />
        <button
          onClick={() => setShowMap(true)}
          className="p-2 rounded-full text-on-overlay-muted hover:bg-on-overlay/10 transition-all"
          title="Sơ đồ mặt bằng"
        >
          <MapIcon className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowList(!showList)}
          className={`p-2 rounded-full transition-all ${showList ? 'bg-on-overlay/15 text-on-overlay' : 'text-on-overlay-muted hover:bg-on-overlay/10'}`}
          title="Danh sách khu vực"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className={`p-2 rounded-full transition-all ${autoRotate ? 'bg-primary text-primary-foreground' : 'text-on-overlay-muted hover:bg-on-overlay/10'}`}
          title="Tự động xoay 360°"
        >
          <RotateCw className="w-4 h-4" />
        </button>
        <button
          onClick={() => setDebugMode(!debugMode)}
          className={`p-2 rounded-full transition-all ${debugMode ? 'bg-warning text-warning-foreground' : 'text-on-overlay-muted hover:bg-on-overlay/10'}`}
          title="Chế độ đo hướng gắn hotspot"
        >
          <Crosshair className="w-4 h-4" />
        </button>
        <button onClick={toggleFullscreen} className="p-2 rounded-full text-on-overlay-muted hover:bg-on-overlay/10 transition-all" title="Toàn màn hình">
          <Maximize2 className="w-4 h-4" />
        </button>
        <button onClick={() => setShowHelp(true)} data-testid="help-toggle" aria-haspopup="dialog" className="p-2 rounded-full text-on-overlay-muted hover:bg-on-overlay/10 transition-all" title="Hướng dẫn (H)" aria-label="Hướng dẫn và câu hỏi thường gặp">
          <CircleHelp className="w-4 h-4" />
        </button>
      </div>

      {showHelp && <HelpCenter title="Hướng dẫn tham quan" topics={TOUR_HELP} initialId="pano" onClose={() => setShowHelp(false)} />}

      {/* ẢNH CHỤP 2D */}
      {showGallery && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 w-[92vw] max-w-3xl bg-overlay/95 backdrop-blur-md p-4 rounded-card border border-on-overlay/15 shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-on-overlay">Hình ảnh tại {currentNode?.name}</h3>
            <button onClick={() => setShowGallery(false)} className="text-fg-subtle hover:text-on-overlay" aria-label="Đóng">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {photos.map((photo, index) => (
              <button
                key={index}
                onClick={() => setSelectedPhoto(photo)}
                className="group relative w-44 h-28 rounded-lg overflow-hidden border border-on-overlay/15 shrink-0"
              >
                <img
                  src={photo.url}
                  alt={photo.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-canvas/80 to-transparent p-2 text-left">
                  <span className="text-[11px] text-on-overlay font-medium truncate block">{photo.title}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SƠ ĐỒ TOÀN MÀN HÌNH */}
      {showMap && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sơ đồ mặt bằng toàn màn hình"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10"
          style={{ background: MAP_BACKDROP }}
          onClick={() => setShowMap(false)}
        >
          <button
            onClick={() => setShowMap(false)}
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-surface shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
            aria-label="Đóng sơ đồ"
          >
            <X className="w-5 h-5 text-fg" />
          </button>
          <div
            className="w-full bg-surface rounded-card shadow-2xl p-3 md:p-5"
            style={{ maxWidth: `min(92vw, calc(88vh * ${tour.floorplan.aspect}))` }}
            onClick={(e) => e.stopPropagation()}
          >
            {renderFloorplan(true)}
          </div>
        </div>
      )}

      {/* XEM ẢNH PHÓNG TO */}
      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.title}
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 bg-canvas/85 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <div className="relative max-w-4xl max-h-[85vh] bg-overlay rounded-card overflow-hidden border border-on-overlay/20 shadow-2xl">
            <img src={selectedPhoto.url} alt={selectedPhoto.title} className="w-full max-h-[75vh] object-contain bg-canvas" />
            <div className="p-4 flex items-center justify-between gap-4">
              <p className="text-sm font-semibold text-on-overlay">{selectedPhoto.title}</p>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="px-3 py-1 bg-on-overlay/10 hover:bg-on-overlay/20 text-on-overlay text-xs rounded-lg"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
