'use client';

/*
 * MÀN "TOUR 360°": quản trị các trạm ảnh Panorama 360°, sơ đồ mặt bằng, góc nhìn mở đầu và hotspot chuyển trạm.
 * Lưu vào `site.tour360` qua bản nháp (saveDraft / publish) với kiểm tra revision & cảnh báo 409.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getNodeThumb, normDeg, resolveHotspotsFrom, resolveTourData } from '@/data/tourData';
import { getDraft, listPieces, publish, saveDraft, uploadAssetImage } from '@/lib/admin/api';
import { prepareImage, preparePanoImage } from '@/lib/admin/resizeImage';
import { ID_RE, normalizeLayout, normalizeSite } from '@/lib/data/schema';
import { tokenHex } from '@/lib/tokens';
import { btnDanger, btnPrimary, btnSecondary, focusRing, inputCls } from './ui';

const DEG = Math.PI / 180;
const CARDINAL_LABELS = [
  { id: 'top', label: 'Trên' },
  { id: 'bottom', label: 'Dưới' },
  { id: 'left', label: 'Trái' },
  { id: 'right', label: 'Phải' },
];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round1 = (v) => Math.round(v * 10) / 10;

const dirFromYawPitch = (yaw, pitch) =>
  new THREE.Vector3(
    Math.sin(yaw * DEG) * Math.cos(pitch * DEG),
    Math.sin(pitch * DEG),
    -Math.cos(yaw * DEG) * Math.cos(pitch * DEG),
  );

const yawPitchFromDir = (d) => ({
  yaw: Math.atan2(d.x, -d.z) / DEG,
  pitch: Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) / DEG,
});

function nextNodeId(nodes) {
  const used = new Set(nodes.map((n) => n.id));
  let i = 1;
  while (used.has(`tram${i}`)) i++;
  return `tram${i}`;
}

function tourFromSite(site) {
  const t = resolveTourData(site);
  return {
    startNodeId: t.startNodeId,
    floorplan: {
      image: t.floorplan.image,
      aspect: t.floorplan.aspect,
      labels: [...(t.floorplan.labels ?? [])],
    },
    nodes: t.nodes.map((n) => ({
      id: n.id,
      name: n.name ?? '',
      category: n.category ?? '',
      description: n.description ?? '',
      roomId: n.roomId ?? '',
      label3D: n.label3D ?? 'bottom',
      folder: n.folder ?? '',
      panoUrl: n.panoUrl ?? '',
      thumbUrl: n.thumbUrl ?? '',
      mapPos: { x: n.mapPos?.x ?? 50, y: n.mapPos?.y ?? 50 },
      mapLabel: n.mapLabel ?? 'bottom',
      heading: n.heading ?? null,
      initialYaw: n.initialYaw ?? 0,
      initialPitch: n.initialPitch ?? 0,
      hotspots: (n.hotspots ?? []).map((h) => ({ ...h })),
    })),
  };
}

function PanoPreview360({ node, hotspots, picking, onPickHotspot, cameraPoseRef }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const hotspotsRef = useRef([]);
  const pinElsRef = useRef([]);
  const tokenRef = useRef(0);
  const downRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [webglErr, setWebglErr] = useState('');

  useEffect(() => {
    hotspotsRef.current = hotspots;
  }, [hotspots]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setWebglErr('Trình duyệt không hỗ trợ WebGL để xem trước 360°.');
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(tokenHex('overlay', '#091120'));
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, 1, 0.01, 1000);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = -0.35;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controlsRef.current = controls;

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);

    const onWheel = (e) => {
      e.preventDefault();
      camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.03, 35, 90);
      camera.updateProjectionMatrix();
    };
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const tmp = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      camera.getWorldDirection(camDir);
      if (cameraPoseRef) {
        const pose = yawPitchFromDir(camDir);
        cameraPoseRef.current = {
          yaw: Math.round(normDeg(pose.yaw)),
          pitch: Math.round(clamp(pose.pitch, -85, 85)),
        };
      }
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      hotspotsRef.current.forEach((hs, i) => {
        const pin = pinElsRef.current[i];
        if (!pin) return;
        tmp.copy(dirFromYawPitch(hs.yaw ?? 0, hs.pitch ?? -8));
        if (tmp.dot(camDir) <= 0.2) {
          pin.style.visibility = 'hidden';
          return;
        }
        tmp.multiplyScalar(100).project(camera);
        pin.style.visibility = 'visible';
        pin.style.transform = `translate3d(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px, 0) translate(-50%, -50%)`;
      });
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      renderer.domElement.removeEventListener('wheel', onWheel);
      controls.dispose();
      if (scene.background?.isTexture) scene.background.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [cameraPoseRef]);

  const panoSrc = node?.panoUrl || '';
  const folderSrc = node?.folder || '';
  const initYaw = node?.initialYaw ?? 0;
  const initPitch = node?.initialPitch ?? 0;

  useEffect(() => {
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!scene || !camera || !controls) return;

    const token = ++tokenRef.current;
    setLoadErr('');
    const lookInitial = () => {
      camera.position.copy(dirFromYawPitch(initYaw, initPitch).multiplyScalar(-0.1));
      controls.target.set(0, 0, 0);
      controls.update();
    };
    const applyTex = (tex, rotY) => {
      if (token !== tokenRef.current) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      scene.backgroundRotation.set(0, rotY, 0);
      const old = scene.background;
      scene.background = tex;
      if (old?.isTexture) old.dispose();
      lookInitial();
      setLoading(false);
    };

    if (panoSrc) {
      setLoading(true);
      new THREE.TextureLoader().load(
        panoSrc,
        (tex) => {
          tex.mapping = THREE.EquirectangularReflectionMapping;
          applyTex(tex, 0);
        },
        undefined,
        () => {
          if (token !== tokenRef.current) return;
          setLoadErr(`Không tải được ảnh 360°: ${panoSrc}`);
          setLoading(false);
        },
      );
      return () => { tokenRef.current++; };
    }

    if (folderSrc) {
      setLoading(true);
      const loader = new THREE.CubeTextureLoader();
      loader.setPath(`${folderSrc}/`);
      loader.load(
        ['pano_r.jpg', 'pano_l.jpg', 'pano_u.jpg', 'pano_d.jpg', 'pano_f.jpg', 'pano_b.jpg'],
        (tex) => applyTex(tex, Math.PI),
        undefined,
        () => {
          if (token !== tokenRef.current) return;
          setLoadErr(`Không tải được cubemap: ${folderSrc}`);
          setLoading(false);
        },
      );
      return () => { tokenRef.current++; };
    }

    setLoading(false);
    const old = scene.background;
    scene.background = new THREE.Color(tokenHex('overlay', '#091120'));
    if (old?.isTexture) old.dispose();
    lookInitial();
    return () => { tokenRef.current++; };
  }, [panoSrc, folderSrc, initYaw, initPitch]);

  const handleClick = (e) => {
    if (!picking || !mountRef.current || !cameraRef.current) return;
    const d = downRef.current;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
    const rect = mountRef.current.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);
    const { yaw, pitch } = yawPitchFromDir(raycaster.ray.direction);
    onPickHotspot?.({
      yaw: Math.round(normDeg(yaw)),
      pitch: Math.round(clamp(pitch, -85, 85)),
    });
  };

  return (
    <div
      className="relative h-80 w-full overflow-hidden rounded-card border border-line bg-overlay"
      data-testid="pano-360-editor"
    >
      <div
        ref={mountRef}
        onPointerDown={(e) => { downRef.current = { x: e.clientX, y: e.clientY }; }}
        onClick={handleClick}
        className={`h-full w-full ${picking ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
      />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {hotspots.map((hs, i) => (
          <div
            key={`${hs.targetId}-${i}`}
            ref={(el) => { pinElsRef.current[i] = el; }}
            style={{ visibility: 'hidden' }}
            className="pointer-events-none absolute left-0 top-0 flex flex-col items-center"
          >
            <span className="mb-1 whitespace-nowrap rounded-full border border-on-overlay/20 bg-overlay/90 px-2.5 py-0.5 text-xs font-semibold text-on-overlay">
              {hs.label}
            </span>
            <span className="h-4 w-4 rounded-full border-2 border-surface bg-primary shadow-glow-sm" />
          </div>
        ))}
      </div>
      {picking && (
        <p className="pointer-events-none absolute inset-x-3 top-3 rounded-control bg-warning px-3 py-1.5 text-center text-xs font-bold text-warning-foreground">
          Click lên ảnh 360° để đặt hướng hotspot (kéo chuột để xoay góc nhìn)
        </p>
      )}
      {loading && (
        <p role="status" className="pointer-events-none absolute bottom-3 left-3 rounded-control bg-overlay/90 px-3 py-1 text-xs font-semibold text-on-overlay">
          Đang tải ảnh 360°…
        </p>
      )}
      {(loadErr || webglErr) && (
        <p role="alert" className="pointer-events-none absolute inset-x-3 bottom-3 rounded-control bg-surface p-2 text-xs font-semibold text-warning-foreground">
          {webglErr || loadErr}
        </p>
      )}
    </div>
  );
}

export default function Tour360Editor({ onDirtyChange }) {
  const [doc, setDoc] = useState(null);
  const [saved, setSaved] = useState(null);
  const [revision, setRevision] = useState(0);
  const [rooms, setRooms] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [pickingMode, setPickingMode] = useState(null); // null | 'new' | index
  const panoFileRef = useRef(null);
  const mapFileRef = useRef(null);
  const mapBoxRef = useRef(null);
  const mapDragRef = useRef(false);
  const cameraPoseRef = useRef({ yaw: 0, pitch: 0 });

  const dirty = useMemo(() => !!doc && !!saved && JSON.stringify(doc) !== JSON.stringify(saved), [doc, saved]);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const load = useCallback(async () => {
    try {
      const [draft, listing] = await Promise.all([getDraft(), listPieces()]);
      const next = { site: normalizeSite(draft.site), layout: normalizeLayout(draft.layout) };
      const roomList = (listing.rooms ?? []).map((r) => r.id).filter((id) => ID_RE.test(id));
      const t = tourFromSite(next.site);
      setRooms(roomList);
      setDoc(next);
      setSaved(next);
      setRevision(draft.revision ?? 0);
      setSelectedId((cur) => (cur && t.nodes.some((n) => n.id === cur) ? cur : (t.startNodeId || t.nodes[0]?.id || '')));
      setLoadError('');
      setError(null);
      setPickingMode(null);
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const tour = useMemo(() => (doc ? tourFromSite(doc.site) : null), [doc]);
  const selectedNode = useMemo(
    () => tour?.nodes.find((n) => n.id === selectedId) ?? tour?.nodes[0] ?? null,
    [tour, selectedId],
  );
  const resolvedHotspots = useMemo(
    () => (tour && selectedNode ? resolveHotspotsFrom(tour, selectedNode) : []),
    [tour, selectedNode],
  );

  const updateTour = useCallback((updater) => {
    setNotice('');
    setDoc((d) => {
      const curTour = tourFromSite(d.site);
      const nextTour = updater(curTour);
      return { ...d, site: { ...d.site, tour360: nextTour } };
    });
  }, []);

  const updateSelectedNode = useCallback((patch) => {
    if (!selectedNode) return;
    const targetId = selectedNode.id;
    updateTour((t) => ({
      ...t,
      nodes: t.nodes.map((n) => (n.id === targetId ? { ...n, ...patch } : n)),
    }));
  }, [selectedNode, updateTour]);

  const addNode = () => {
    if (!tour) return;
    if (tour.nodes.length >= 100) {
      setError({ message: 'Đã đạt giới hạn tối đa 100 trạm 360°', conflict: false });
      return;
    }
    const id = nextNodeId(tour.nodes);
    const created = {
      id,
      name: `Trạm ${id}`,
      category: 'Khu vực mới',
      description: '',
      roomId: '',
      label3D: 'bottom',
      folder: '',
      panoUrl: '',
      thumbUrl: '',
      mapPos: { x: 50, y: 50 },
      mapLabel: 'bottom',
      heading: null,
      initialYaw: 0,
      initialPitch: 0,
      hotspots: [],
    };
    updateTour((t) => ({ ...t, nodes: [...t.nodes, created] }));
    setSelectedId(id);
    setPickingMode(null);
  };

  const removeSelectedNode = () => {
    if (!tour || !selectedNode || tour.nodes.length <= 1) return;
    const removeId = selectedNode.id;
    const remaining = tour.nodes.filter((n) => n.id !== removeId);
    updateTour((t) => ({
      ...t,
      startNodeId: t.startNodeId === removeId ? remaining[0].id : t.startNodeId,
      nodes: remaining.map((n) => ({
        ...n,
        hotspots: (n.hotspots ?? []).filter((h) => h.targetId !== removeId),
      })),
    }));
    setSelectedId(remaining[0].id);
    setPickingMode(null);
  };

  const handleUploadPano = async (file) => {
    if (!file || !selectedNode) return;
    setUploading('pano');
    setError(null);
    try {
      const { large, small, w, h } = await preparePanoImage(file);
      const res = await uploadAssetImage({ large, small, w, h });
      updateSelectedNode({ panoUrl: res.largeUrl, thumbUrl: res.smallUrl, folder: '' });
      setNotice('Đã tải ảnh Panorama 360°.');
    } catch (e) {
      setError({ message: e.message, conflict: false });
    } finally {
      setUploading('');
      if (panoFileRef.current) panoFileRef.current.value = '';
    }
  };

  const handleUploadFloorplan = async (file) => {
    if (!file) return;
    setUploading('map');
    setError(null);
    try {
      const { large, small, w, h } = await prepareImage(file);
      const res = await uploadAssetImage({ large, small, w, h });
      const aspect = w && h ? Math.round((w / h) * 1000) / 1000 : 1;
      updateTour((t) => ({
        ...t,
        floorplan: { ...t.floorplan, image: res.largeUrl, aspect },
      }));
      setNotice('Đã cập nhật ảnh sơ đồ mặt bằng.');
    } catch (e) {
      setError({ message: e.message, conflict: false });
    } finally {
      setUploading('');
      if (mapFileRef.current) mapFileRef.current.value = '';
    }
  };

  const updateMapPosFromPointer = (e) => {
    if (!mapBoxRef.current || !selectedNode) return;
    const rect = mapBoxRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = round1(clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100));
    const y = round1(clamp(((e.clientY - rect.top) / rect.height) * 100, 0, 100));
    updateSelectedNode({ mapPos: { x, y } });
  };

  const handlePickHotspot = ({ yaw, pitch }) => {
    if (!selectedNode || !tour) return;
    const curHotspots = [...(selectedNode.hotspots ?? [])];
    if (typeof pickingMode === 'number' && curHotspots[pickingMode]) {
      curHotspots[pickingMode] = { ...curHotspots[pickingMode], yaw, pitch };
      updateSelectedNode({ hotspots: curHotspots });
      setPickingMode(null);
      setNotice(`Đã cập nhật hướng hotspot: yaw ${yaw}°, pitch ${pitch}°.`);
      return;
    }
    if (curHotspots.length >= 24) {
      setError({ message: 'Mỗi trạm tối đa 24 hotspot', conflict: false });
      setPickingMode(null);
      return;
    }
    const target = tour.nodes.find((n) => n.id !== selectedNode.id) ?? selectedNode;
    curHotspots.push({ targetId: target.id, label: target.name || target.id, yaw, pitch });
    updateSelectedNode({ hotspots: curHotspots });
    setPickingMode(null);
    setNotice(`Đã thêm hotspot hướng yaw ${yaw}°, pitch ${pitch}°.`);
  };

  const firstInvalid = () => {
    if (!tour || !tour.nodes.length) return 'Tour 360° phải có ít nhất 1 trạm';
    const seen = new Set();
    for (const n of tour.nodes) {
      if (!ID_RE.test(n.id)) return `Mã trạm "${n.id}" không hợp lệ`;
      if (seen.has(n.id)) return `Trùng mã trạm "${n.id}"`;
      seen.add(n.id);
      if (!n.name.trim()) return `Trạm ${n.id}: tên trạm không được để trống`;
      if (n.roomId && !ID_RE.test(n.roomId)) return `Trạm ${n.id}: mã phòng gắn không hợp lệ`;
      if (!n.panoUrl && !n.folder) return `Trạm "${n.name}": cần tải ảnh Panorama 360°`;
    }
    if (!seen.has(tour.startNodeId)) return 'Chưa chọn trạm mở đầu hợp lệ';
    return '';
  };

  async function doSave() {
    const snapshot = doc;
    const res = await saveDraft({ revision, site: snapshot.site, layout: snapshot.layout });
    setRevision(res.revision);
    setSaved(snapshot);
    return res.revision;
  }

  async function runTask(task, doneText) {
    const invalid = firstInvalid();
    if (invalid) return setError({ message: invalid, conflict: false });
    setBusy(true);
    setError(null);
    setNotice('');
    try {
      await task();
      setNotice(doneText);
    } catch (e) {
      setError({ message: e.message, conflict: e.status === 409 });
    } finally {
      setBusy(false);
    }
  }

  const save = () => runTask(doSave, 'Đã lưu nháp.');
  const publishNow = () => runTask(async () => {
    const rev = dirty || revision === 0 ? await doSave() : revision;
    await publish(rev);
  }, 'Đã xuất bản. Người xem sẽ thấy Tour 360° mới.');

  if (loadError) {
    return (
      <section>
        <p role="alert" className="font-semibold text-warning-foreground">{loadError}</p>
        <button type="button" onClick={load} className={`${btnSecondary} mt-3`}>Thử lại</button>
      </section>
    );
  }
  if (!doc || !tour) return <p role="status" className="text-fg-muted">Đang tải dữ liệu Tour 360°…</p>;

  const otherNodes = tour.nodes.filter((n) => n.id !== selectedNode?.id);
  const roomOptions = selectedNode?.roomId && !rooms.includes(selectedNode.roomId)
    ? [selectedNode.roomId, ...rooms]
    : rooms;

  return (
    <section aria-label="Quản trị Tour 360°" className="space-y-5" data-testid="tour360-editor">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-fg">Tour 360°</h1>
          <p className="text-sm text-fg-muted">Quản lý trạm ảnh Panorama 360°, sơ đồ mặt bằng, góc nhìn mở đầu và điểm chuyển trạm.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {dirty && <span className="font-semibold text-warning-foreground">Có thay đổi chưa lưu</span>}
          {dirty ? (
            <button type="button" onClick={() => { setError(null); setNotice('Hãy bấm Lưu nháp trước khi xem trong tour.'); }} className={btnSecondary}>Xem trong tour</button>
          ) : (
            <a href="/?draft=1" target="_blank" rel="noopener noreferrer" className={btnSecondary}>Xem trong tour</a>
          )}
          <button type="button" onClick={save} disabled={busy || !dirty} className={btnSecondary}>{busy ? 'Đang lưu…' : 'Lưu nháp'}</button>
          <button type="button" onClick={publishNow} disabled={busy} className={btnPrimary}>Xuất bản</button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-panel border border-warning bg-warning-soft p-4 text-warning-foreground">
          <p className="font-semibold">{error.message}</p>
          {error.conflict && <button type="button" onClick={load} className={btnSecondary}>Tải lại bản mới nhất</button>}
        </div>
      )}
      {notice && <p role="status" className="font-semibold text-brand">{notice}</p>}

      <div className="grid gap-5 xl:grid-cols-[18rem_minmax(0,1fr)]">
        {/* Danh sách trạm */}
        <aside className="space-y-3 rounded-panel border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-extrabold text-fg">Các trạm ({tour.nodes.length})</h2>
            <button type="button" data-testid="add-pano-node" onClick={addNode} className={btnSecondary}>
              Thêm trạm
            </button>
          </div>
          <ul data-testid="pano-node-list" className="max-h-[60vh] space-y-1.5 overflow-y-auto">
            {tour.nodes.map((n) => {
              const active = n.id === selectedNode?.id;
              const isStart = n.id === tour.startNodeId;
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    data-node-id={n.id}
                    aria-pressed={active}
                    onClick={() => { setSelectedId(n.id); setPickingMode(null); }}
                    className={`flex w-full items-center gap-2.5 rounded-control border p-2 text-left transition-colors duration-fast ${focusRing} ${
                      active ? 'border-brand bg-brand-subtle' : 'border-line hover:bg-surface-hover'
                    }`}
                  >
                    <img src={getNodeThumb(n)} alt="" className="h-10 w-12 shrink-0 rounded-control bg-surface-muted object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-fg">{n.name || n.id}</span>
                      <span className="block truncate text-xs text-fg-muted">{n.category || n.id}</span>
                      {isStart && <span className="mt-0.5 inline-block rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-brand-foreground">Mở đầu</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Chi tiết trạm & xem thử 360° */}
        {selectedNode && (
          <div className="min-w-0 space-y-5">
            <section className="space-y-4 rounded-panel border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-fg">
                  Trạm: {selectedNode.name || selectedNode.id} <span className="text-sm font-semibold text-fg-muted">({selectedNode.id})</span>
                </h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={tour.startNodeId === selectedNode.id}
                    onClick={() => updateTour((t) => ({ ...t, startNodeId: selectedNode.id }))}
                    className={btnSecondary}
                  >
                    {tour.startNodeId === selectedNode.id ? 'Đang là trạm mở đầu' : 'Đặt làm trạm mở đầu'}
                  </button>
                  <button
                    type="button"
                    disabled={tour.nodes.length <= 1}
                    onClick={removeSelectedNode}
                    className={btnDanger}
                  >
                    Xoá trạm
                  </button>
                </div>
              </div>

              <PanoPreview360
                node={selectedNode}
                hotspots={resolvedHotspots}
                picking={pickingMode !== null}
                onPickHotspot={handlePickHotspot}
                cameraPoseRef={cameraPoseRef}
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickingMode((m) => (m === 'new' ? null : 'new'))}
                  className={btnSecondary}
                  aria-pressed={pickingMode === 'new'}
                >
                  {pickingMode === 'new' ? 'Huỷ đặt hotspot' : 'Đặt hotspot trên ảnh 360°'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const pose = cameraPoseRef.current;
                    updateSelectedNode({ initialYaw: pose.yaw, initialPitch: pose.pitch });
                    setNotice(`Đã lấy góc mở đầu: yaw ${pose.yaw}°, pitch ${pose.pitch}°.`);
                  }}
                  className={btnSecondary}
                >
                  Lấy góc nhìn hiện tại làm góc mở đầu
                </button>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="t360-name" className="block text-sm font-semibold text-fg-secondary">Tên trạm</label>
                  <input id="t360-name" value={selectedNode.name} maxLength={120} onChange={(e) => updateSelectedNode({ name: e.target.value })} className={inputCls} />
                </div>
                <div className="space-y-1">
                  <label htmlFor="t360-cat" className="block text-sm font-semibold text-fg-secondary">Phân khu / Nhãn</label>
                  <input id="t360-cat" value={selectedNode.category} maxLength={80} onChange={(e) => updateSelectedNode({ category: e.target.value })} className={inputCls} />
                </div>
                <div className="space-y-1">
                  <label htmlFor="t360-room" className="block text-sm font-semibold text-fg-secondary">Phòng gắn trong 3D</label>
                  <select id="t360-room" value={selectedNode.roomId} onChange={(e) => updateSelectedNode({ roomId: e.target.value })} className={inputCls}>
                    <option value="">(Không gắn phòng 3D)</option>
                    {roomOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="t360-l3d" className="block text-sm font-semibold text-fg-secondary">Vị trí nhãn trên bản đồ 3D</label>
                  <select id="t360-l3d" value={selectedNode.label3D} onChange={(e) => updateSelectedNode({ label3D: e.target.value })} className={inputCls}>
                    {CARDINAL_LABELS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="t360-desc" className="block text-sm font-semibold text-fg-secondary">Mô tả khu vực</label>
                <textarea id="t360-desc" rows={3} value={selectedNode.description} maxLength={1000} onChange={(e) => updateSelectedNode({ description: e.target.value })} className={`${inputCls} resize-y`} />
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1">
                  <label htmlFor="t360-heading" className="block text-sm font-semibold text-fg-secondary">Hướng la bàn sơ đồ (độ)</label>
                  <input
                    id="t360-heading"
                    type="number"
                    min={-360}
                    max={360}
                    value={selectedNode.heading ?? ''}
                    placeholder="Để trống = không có"
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === '') updateSelectedNode({ heading: null });
                      else if (Number.isFinite(Number(v))) updateSelectedNode({ heading: clamp(Number(v), -360, 360) });
                    }}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="t360-yaw" className="block text-sm font-semibold text-fg-secondary">Góc mở đầu Yaw (°)</label>
                  <input
                    id="t360-yaw"
                    type="number"
                    min={-360}
                    max={360}
                    value={selectedNode.initialYaw}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isFinite(n)) updateSelectedNode({ initialYaw: clamp(n, -360, 360) });
                    }}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="t360-pitch" className="block text-sm font-semibold text-fg-secondary">Góc mở đầu Pitch (°)</label>
                  <input
                    id="t360-pitch"
                    type="number"
                    min={-85}
                    max={85}
                    value={selectedNode.initialPitch}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isFinite(n)) updateSelectedNode({ initialPitch: clamp(n, -85, 85) });
                    }}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-surface-muted p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-fg">Ảnh Panorama 360° (Equirectangular, tối đa 25 MB)</p>
                  <p className="truncate text-xs text-fg-muted">{selectedNode.panoUrl || selectedNode.folder || 'Chưa có ảnh'}</p>
                </div>
                <input
                  ref={panoFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={!!uploading}
                  aria-label="Tải ảnh Panorama 360°"
                  onChange={(e) => handleUploadPano(e.target.files?.[0])}
                  className="text-sm text-fg-secondary"
                />
                {uploading === 'pano' && <span role="status" className="text-sm font-semibold text-brand">Đang xử lý ảnh 360°…</span>}
              </div>
            </section>

            {/* Hotspot chuyển trạm */}
            <section className="space-y-3 rounded-panel border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold text-fg">Hotspot chuyển trạm ({selectedNode.hotspots.length}/24)</h3>
                <button
                  type="button"
                  disabled={selectedNode.hotspots.length >= 24 || tour.nodes.length < 2}
                  onClick={() => {
                    const target = otherNodes[0] ?? selectedNode;
                    updateSelectedNode({
                      hotspots: [...selectedNode.hotspots, { targetId: target.id, label: target.name || target.id, yaw: 0, pitch: -8 }],
                    });
                  }}
                  className={btnSecondary}
                >
                  Thêm hotspot
                </button>
              </div>
              {selectedNode.hotspots.length === 0 ? (
                <p className="text-sm text-fg-muted">Chưa có hotspot. Bấm “Đặt hotspot trên ảnh 360°” rồi click lên ảnh 360° ở trên.</p>
              ) : (
                <ul className="space-y-2">
                  {selectedNode.hotspots.map((hs, idx) => (
                    <li key={idx} className="grid gap-2 rounded-control border border-line p-3 md:grid-cols-[1fr_1fr_5.5rem_5.5rem_auto_auto]">
                      <select
                        aria-label={`Trạm đích hotspot ${idx + 1}`}
                        value={hs.targetId}
                        onChange={(e) => {
                          const tNode = tour.nodes.find((x) => x.id === e.target.value);
                          const next = selectedNode.hotspots.map((x, j) => (j === idx ? { ...x, targetId: e.target.value, label: x.label || tNode?.name || '' } : x));
                          updateSelectedNode({ hotspots: next });
                        }}
                        className={inputCls}
                      >
                        {tour.nodes.map((n) => <option key={n.id} value={n.id}>{n.name || n.id}</option>)}
                      </select>
                      <input
                        aria-label={`Nhãn hotspot ${idx + 1}`}
                        value={hs.label ?? ''}
                        maxLength={80}
                        placeholder="Nhãn hiển thị"
                        onChange={(e) => {
                          const next = selectedNode.hotspots.map((x, j) => (j === idx ? { ...x, label: e.target.value } : x));
                          updateSelectedNode({ hotspots: next });
                        }}
                        className={inputCls}
                      />
                      <input
                        aria-label={`Yaw hotspot ${idx + 1}`}
                        type="number"
                        min={-360}
                        max={360}
                        value={hs.yaw ?? ''}
                        placeholder="Auto"
                        onChange={(e) => {
                          const v = e.target.value;
                          const yaw = v === '' ? null : (Number.isFinite(Number(v)) ? clamp(Number(v), -360, 360) : hs.yaw);
                          const next = selectedNode.hotspots.map((x, j) => (j === idx ? { ...x, yaw } : x));
                          updateSelectedNode({ hotspots: next });
                        }}
                        className={inputCls}
                      />
                      <input
                        aria-label={`Pitch hotspot ${idx + 1}`}
                        type="number"
                        min={-85}
                        max={85}
                        value={hs.pitch ?? ''}
                        placeholder="-8"
                        onChange={(e) => {
                          const v = e.target.value;
                          const pitch = v === '' ? null : (Number.isFinite(Number(v)) ? clamp(Number(v), -85, 85) : hs.pitch);
                          const next = selectedNode.hotspots.map((x, j) => (j === idx ? { ...x, pitch } : x));
                          updateSelectedNode({ hotspots: next });
                        }}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => setPickingMode((m) => (m === idx ? null : idx))}
                        className={btnSecondary}
                        aria-pressed={pickingMode === idx}
                      >
                        {pickingMode === idx ? 'Đang chọn…' : 'Chọn góc'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (pickingMode === idx) setPickingMode(null);
                          updateSelectedNode({ hotspots: selectedNode.hotspots.filter((_, j) => j !== idx) });
                        }}
                        className={btnDanger}
                      >
                        Xoá
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Sơ đồ mặt bằng & vị trí chấm trạm */}
            <section className="space-y-3 rounded-panel border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-fg">Sơ đồ mặt bằng Tour 360°</h3>
                  <p className="text-xs text-fg-muted">Click hoặc kéo trên ảnh sơ đồ để đặt vị trí cho trạm “{selectedNode.name || selectedNode.id}”.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={mapFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={!!uploading}
                    aria-label="Tải ảnh sơ đồ mặt bằng"
                    onChange={(e) => handleUploadFloorplan(e.target.files?.[0])}
                    className="text-sm text-fg-secondary"
                  />
                  {uploading === 'map' && <span role="status" className="text-sm font-semibold text-brand">Đang tải sơ đồ…</span>}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
                <div
                  ref={mapBoxRef}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    mapDragRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    updateMapPosFromPointer(e);
                  }}
                  onPointerMove={(e) => {
                    if (mapDragRef.current) updateMapPosFromPointer(e);
                  }}
                  onPointerUp={() => { mapDragRef.current = false; }}
                  onPointerCancel={() => { mapDragRef.current = false; }}
                  style={{ aspectRatio: tour.floorplan.aspect }}
                  className="relative w-full cursor-crosshair touch-none select-none overflow-hidden rounded-panel border border-line bg-surface-muted"
                >
                  {tour.floorplan.image && (
                    <img
                      src={tour.floorplan.image}
                      alt="Sơ đồ mặt bằng Tour 360°"
                      draggable={false}
                      className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                    />
                  )}
                  {tour.nodes.map((n) => {
                    const active = n.id === selectedNode.id;
                    return (
                      <span
                        key={n.id}
                        style={{ left: `${n.mapPos.x}%`, top: `${n.mapPos.y}%` }}
                        title={n.name}
                        className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface ${
                          active ? 'z-10 h-5 w-5 bg-primary shadow-glow-sm' : 'h-3.5 w-3.5 bg-brand'
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label htmlFor="t360-mx" className="block text-xs font-semibold text-fg-secondary">Vị trí X (%)</label>
                      <input
                        id="t360-mx"
                        type="number"
                        step="0.1"
                        min={0}
                        max={100}
                        value={selectedNode.mapPos.x}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (Number.isFinite(n)) updateSelectedNode({ mapPos: { ...selectedNode.mapPos, x: round1(clamp(n, 0, 100)) } });
                        }}
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="t360-my" className="block text-xs font-semibold text-fg-secondary">Vị trí Y (%)</label>
                      <input
                        id="t360-my"
                        type="number"
                        step="0.1"
                        min={0}
                        max={100}
                        value={selectedNode.mapPos.y}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (Number.isFinite(n)) updateSelectedNode({ mapPos: { ...selectedNode.mapPos, y: round1(clamp(n, 0, 100)) } });
                        }}
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="t360-mlabel" className="block text-xs font-semibold text-fg-secondary">Vị trí nhãn trên sơ đồ lớn</label>
                    <select id="t360-mlabel" value={selectedNode.mapLabel} onChange={(e) => updateSelectedNode({ mapLabel: e.target.value })} className={inputCls}>
                      {CARDINAL_LABELS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </section>
  );
}
