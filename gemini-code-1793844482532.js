'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import gsap from 'gsap';
import { TOUR_DATA } from '@/data/tourData';
import { 
  Map, Image as ImageIcon, Compass, RotateCw, 
  Maximize2, Navigation, Crosshair, ChevronRight, X 
} from 'lucide-react';

export default function VirtualTour() {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);

  const [currentNode, setCurrentNode] = useState(TOUR_DATA.nodes[0]);
  const [isLoading, setIsLoading] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [debugMode, setDebugMode] = useState(false);
  const [clickedCoords, setClickedCoords] = useState(null);
  const [cameraAngle, setCameraAngle] = useState(0); // Góc xoay cho Radar trên Minimap
  const [screenHotspots, setScreenHotspots] = useState([]);

  // 1. Khởi tạo Three.js Scene & Controls
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      70,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 0.1);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = true;
    controls.enablePan = false;
    controls.rotateSpeed = -0.35; // Kéo chuột tự nhiên theo hướng nhìn bên trong khối cầu
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controlsRef.current = controls;

    // Vòng lặp Render & Cập nhật vị trí Hotspot 2D + Góc Radar Minimap
    let reqId;
    const animate = () => {
      reqId = requestAnimationFrame(animate);
      controls.update();

      // Tính góc phương vị của Camera để xoay quạt Radar trên bản đồ
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const angle = Math.atan2(dir.x, -dir.z) * (180 / Math.PI);
      setCameraAngle(angle);

      // Chiếu tọa độ 3D của Hotspot sang tọa độ 2D trên màn hình
      updateHotspotPositions(camera, container);

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(reqId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [currentNode]);

  // 2. Load 6 mặt ảnh Cubemap (pano_r, l, u, d, f, b) khi đổi trạm
  useEffect(() => {
    if (!sceneRef.current || !cameraRef.current) return;
    setIsLoading(true);

    const loader = new THREE.CubeTextureLoader();
    loader.setPath(`${currentNode.folder}/`);

    // Thứ tự chuẩn của Three.js CubeTexture: Right, Left, Up, Down, Front, Back
    const urls = [
      'pano_r.jpg',
      'pano_l.jpg',
      'pano_u.jpg',
      'pano_d.jpg',
      'pano_f.jpg',
      'pano_b.jpg',
    ];

    // Hiệu ứng Zoom nhẹ khi chuyển cảnh giống SIT
    gsap.fromTo(
      cameraRef.current,
      { fov: 45 },
      {
        fov: 70,
        duration: 1.1,
        ease: 'power2.out',
        onUpdate: () => cameraRef.current.updateProjectionMatrix(),
      }
    );

    loader.load(
      urls,
      (texture) => {
        sceneRef.current.background = texture;
        setIsLoading(false);
      },
      undefined,
      (err) => {
        console.error('Lỗi tải ảnh Cubemap:', err);
        setIsLoading(false);
      }
    );
  }, [currentNode]);

  // 3. Bật / Tắt tự động xoay
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      controlsRef.current.autoRotateSpeed = 0.6;
    }
  }, [autoRotate]);

  // Hàm tính toán vị trí Hotspot trên màn hình
  const updateHotspotPositions = (camera, container) => {
    if (!currentNode?.hotspots) return;
    const widthHalf = container.clientWidth / 2;
    const heightHalf = container.clientHeight / 2;

    const updated = currentNode.hotspots.map((hs) => {
      const vector = new THREE.Vector3(...hs.position);
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);

      // Kiểm tra xem điểm hotspot có nằm phía trước ống kính camera không
      const isVisible = vector.clone().normalize().dot(camDir) > 0.15;
      vector.project(camera);

      return {
        ...hs,
        x: vector.x * widthHalf + widthHalf,
        y: -(vector.y * heightHalf) + heightHalf,
        visible: isVisible,
      };
    });
    setScreenHotspots(updated);
  };

  // Hàm hỗ trợ Click lấy tọa độ gắn Hotspot mới (Debug Mode)
  const handleCanvasClick = (e) => {
    if (!debugMode || !mountRef.current || !cameraRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);
    const pos = raycaster.ray.direction.multiplyScalar(450);
    const coords = [Math.round(pos.x), Math.round(pos.y), Math.round(pos.z)];
    setClickedCoords(coords);
  };

  const handleSelectNode = (nodeId) => {
    const target = TOUR_DATA.nodes.find((n) => n.id === nodeId);
    if (target && target.id !== currentNode.id) {
      setCurrentNode(target);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none">
      {/* VÙNG CHỨA CANVAS 3D */}
      <div
        ref={mountRef}
        onClick={handleCanvasClick}
        className={`w-full h-full ${debugMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
      />

      {/* HIỆU ỨNG LOADING CHUYỂN TRẠM */}
      {isLoading && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-sm transition-opacity">
          <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-white text-sm tracking-widest uppercase">Đang tải không gian: {currentNode.name}...</p>
        </div>
      )}

      {/* CÁC NÚT ĐIỀU HƯỚNG 3D (HOTSPOTS) TRÊN MÀN HÌNH */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {screenHotspots.map((hs, idx) =>
          hs.visible ? (
            <button
              key={idx}
              onClick={() => handleSelectNode(hs.targetId)}
              style={{
                transform: `translate3d(${hs.x}px, ${hs.y}px, 0) translate(-50%, -50%)`,
              }}
              className="pointer-events-auto absolute group flex flex-col items-center focus:outline-none"
            >
              <span className="px-3 py-1 mb-2 text-xs font-semibold text-white bg-slate-900/90 border border-white/20 rounded-full shadow-lg opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all whitespace-nowrap">
                {hs.label}
              </span>
              <div className="w-11 h-11 rounded-full bg-red-600/90 border-2 border-white flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.8)] group-hover:bg-red-500 group-hover:scale-110 transition-all animate-bounce">
                <Navigation className="w-5 h-5 text-white -rotate-45" />
              </div>
            </button>
          ) : null
        )}
      </div>

      {/* HEADER GÓC TRÁI: LOGO & TÊN ĐỊA ĐIỂM HIỆN TẠI */}
      <div className="absolute top-5 left-5 z-20 flex items-center gap-4 bg-slate-900/80 backdrop-blur-md p-3 pr-6 rounded-xl border border-white/15 shadow-xl">
        <img
          src={TOUR_DATA.logos.primary}
          alt="Logo"
          className="h-12 w-auto object-contain bg-white/10 rounded-lg p-1"
          onError={(e) => (e.target.style.display = 'none')}
        />
        <div>
          <span className="text-[11px] uppercase tracking-wider text-red-400 font-bold block">
            {currentNode.category}
          </span>
          <h1 className="text-lg font-bold text-white leading-tight">{currentNode.name}</h1>
        </div>
      </div>

      {/* SIDEBAR MENU DANH MỤC TRẠM (PHONG CÁCH SIT) */}
      <div className="absolute top-28 left-5 z-20 w-64 bg-slate-900/80 backdrop-blur-md rounded-xl border border-white/15 shadow-xl overflow-hidden">
        <div className="px-4 py-3 bg-white/5 border-b border-white/10 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Compass className="w-4 h-4 text-red-500" /> Danh sách khu vực
          </span>
        </div>
        <div className="p-2 space-y-1.5 max-h-[50vh] overflow-y-auto">
          {TOUR_DATA.nodes.map((node) => {
            const active = node.id === currentNode.id;
            return (
              <button
                key={node.id}
                onClick={() => handleSelectNode(node.id)}
                className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-all ${
                  active
                    ? 'bg-red-600 text-white shadow-md'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <img
                  src={node.thumb}
                  alt={node.name}
                  className="w-12 h-9 rounded object-cover border border-white/20 shrink-0"
                />
                <div className="overflow-hidden flex-1">
                  <p className="text-xs font-semibold truncate">{node.name}</p>
                  <p className={`text-[10px] truncate ${active ? 'text-red-100' : 'text-slate-400'}`}>
                    {node.category}
                  </p>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* BẢN ĐỒ THU NHỎ TỰ VẼ (SVG MINIMAP / FLOORPLAN) GÓC PHẢI TRÊN */}
      <div className="absolute top-5 right-5 z-20 w-64 bg-slate-900/85 backdrop-blur-md rounded-xl border border-white/15 shadow-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
             Sơ đồ mặt bằng (Floorplan)
          </span>
        </div>

        {/* Bản đồ 2D Vector tự vẽ kèm đường nối các khu */}
        <div className="relative w-full h-44 bg-slate-800/90 rounded-lg border border-white/10 overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 200 140">
            {/* Lưới nền kiến trúc */}
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="200" height="140" fill="url(#grid)" />

            {/* Các khối phòng mô phỏng trên mặt bằng */}
            <rect x="15" y="20" width="55" height="50" rx="4" fill="rgba(51,65,85,0.7)" stroke="rgba(148,163,184,0.4)" />
            <text x="42" y="62" fontSize="6" fill="#94a3b8" textAnchor="middle">STUDIO 8</text>

            <rect x="65" y="55" width="70" height="55" rx="6" fill="rgba(51,65,85,0.7)" stroke="rgba(148,163,184,0.4)" />
            <text x="100" y="102" fontSize="6" fill="#94a3b8" textAnchor="middle">MAIN HUB</text>

            <rect x="130" y="15" width="55" height="50" rx="4" fill="rgba(51,65,85,0.7)" stroke="rgba(148,163,184,0.4)" />
            <text x="157" y="58" fontSize="6" fill="#94a3b8" textAnchor="middle">COFFEE</text>

            {/* Đường hành lang kết nối */}
            <line x1="44" y1="49" x2="100" y2="77" stroke="rgba(239,68,68,0.4)" strokeWidth="1.5" strokeDasharray="3,3" />
            <line x1="100" y1="77" x2="160" y2="42" stroke="rgba(239,68,68,0.4)" strokeWidth="1.5" strokeDasharray="3,3" />
          </svg>

          {/* Các chấm Node & Quạt Radar góc nhìn trên bản đồ */}
          {TOUR_DATA.nodes.map((node) => {
            const isCurrent = node.id === currentNode.id;
            return (
              <div
                key={node.id}
                style={{ left: `${node.mapPos.x}%`, top: `${node.mapPos.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                {/* Quạt Radar xoay theo hướng nhìn của Camera */}
                {isCurrent && (
                  <div
                    style={{ transform: `rotate(${cameraAngle}deg)` }}
                    className="w-14 h-14 -m-5 pointer-events-none transition-transform duration-75"
                  >
                    <div
                      className="w-full h-full rounded-full"
                      style={{
                        background: 'conic-gradient(from -35deg, rgba(239,68,68,0.55) 0deg, rgba(239,68,68,0.55) 70deg, transparent 70deg)',
                      }}
                    />
                  </div>
                )}

                <button
                  onClick={() => handleSelectNode(node.id)}
                  title={node.name}
                  className={`relative z-10 w-3.5 h-3.5 rounded-full border-2 transition-transform ${
                    isCurrent
                      ? 'bg-red-500 border-white scale-125 shadow-[0_0_10px_#ef4444]'
                      : 'bg-slate-300 border-slate-900 hover:scale-125 hover:bg-red-400'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* HIỂN THỊ TỌA ĐỘ KHI BẬT CHẾ ĐỘ DEBUG LẤY ĐIỂM HOTSPOT */}
      {debugMode && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 bg-amber-500 text-slate-950 px-4 py-2 rounded-lg font-mono text-xs font-bold shadow-lg flex items-center gap-3">
          <span>Click bất kỳ đâu trên ảnh 360 để lấy tọa độ gắn Hotspot:</span>
          <span className="bg-slate-950 text-amber-400 px-2 py-1 rounded">
            {clickedCoords ? `position: [${clickedCoords.join(', ')}]` : 'Chưa click'}
          </span>
        </div>
      )}

      {/* THANH CÔNG CỤ DƯỚI ĐÁY (CONTROL DOCK) */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-900/85 backdrop-blur-md px-4 py-2.5 rounded-full border border-white/15 shadow-2xl">
        <button
          onClick={() => setShowGallery(!showGallery)}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            showGallery ? 'bg-red-600 text-white' : 'text-slate-200 hover:bg-white/10'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          Ảnh chụp khu vực ({currentNode.photos2D?.length || 0})
        </button>

        <div className="h-4 w-[1px] bg-white/15 mx-1" />

        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className={`p-2 rounded-full transition-all ${
            autoRotate ? 'bg-red-600 text-white' : 'text-slate-300 hover:bg-white/10'
          }`}
          title="Tự động xoay 360"
        >
          <RotateCw className="w-4 h-4" />
        </button>

        <button
          onClick={() => setDebugMode(!debugMode)}
          className={`p-2 rounded-full transition-all ${
            debugMode ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
          }`}
          title="Bật chế độ đo tọa độ gắn Hotspot"
        >
          <Crosshair className="w-4 h-4" />
        </button>

        <button
          onClick={toggleFullscreen}
          className="p-2 rounded-full text-slate-300 hover:bg-white/10 transition-all"
          title="Toàn màn hình"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* DRAWER HIỂN THỊ CÁC ẢNH CHỤP 2D THƯỜNG (TRỪ ẢNH 360) */}
      {showGallery && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 w-[90vw] max-w-3xl bg-slate-900/95 backdrop-blur-md p-4 rounded-2xl border border-white/15 shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Hình ảnh thực tế tại {currentNode.name}
            </h3>
            <button onClick={() => setShowGallery(false)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {currentNode.photos2D?.map((photo, index) => (
              <div
                key={index}
                onClick={() => setSelectedPhoto(photo)}
                className="group relative w-44 h-28 rounded-lg overflow-hidden border border-white/15 shrink-0 cursor-pointer"
              >
                <img
                  src={photo.url}
                  alt={photo.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                  <p className="text-[11px] text-white font-medium truncate">{photo.title}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL XEM ẢNH 2D PHÓNG TO (LIGHTBOX) */}
      {selectedPhoto && (
        <div
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <div className="relative max-w-4xl max-h-[85vh] bg-slate-900 rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
            <img
              src={selectedPhoto.url}
              alt={selectedPhoto.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">{selectedPhoto.title}</p>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white text-xs rounded-lg"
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