'use client';

/*
 * CẦU NỐI UNITY (.glb <-> THREE.JS):
 * - Xuất từng phòng (hoặc cả tầng đã ghép) ra file .glb sạch kèm file .unity.json (khung tranh, cửa, điểm thông tin, collider).
 * - Hiển thị danh sách phòng đang dùng mô hình chỉnh tay từ Unity trong public/models/rooms/<id>.glb.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Download, FolderCheck, RefreshCw, ExternalLink, Box, Layers, ArrowLeft } from 'lucide-react';
import { fetchPublicData } from '@/lib/data/client';
import { ROOM_NAMES } from '@/lib/admin/roomEdit';
import { createRoomCtx } from '@/lib/rooms/ctx';
import { countTriangles } from '@/lib/rooms/contract';
import { disposeMaterial, disposeTree } from '@/lib/rooms/dispose';
import {
  applyOverride,
  fetchUnityOverrides,
  instantiatePiece,
  loadPiece,
  resolveUnityPieceOverride,
  roomUrl,
  shellUrl,
  withUnityGlbOverride,
} from '@/lib/rooms/loader';
import { buildUnityManifest, exportGroupToGlb } from '@/lib/rooms/unityGlb';
import { assembleFloor } from '@/lib/world/assembleFloor';
import { coverFit, resolveExhibit } from '@/lib/world/exhibits';
import { btnPrimary, btnSecondary, focusRing, inputCls } from '@/components/admin/ui';

const ALL_ROOM_IDS = Object.keys(ROOM_NAMES);
const SAFE_ID_RE = /^[A-Za-z0-9_-]+$/;

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadBrowserImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Không tải được ảnh ${url}`));
    img.src = url;
  });
}

async function applyExhibitTexturesToGroup(THREE, group, key, frames, exhibits, images) {
  if (typeof document === 'undefined' || !group || !exhibits || !images) return;
  for (const f of frames || []) {
    const mesh = group.getObjectByName(`frame:${f.id}`);
    if (!mesh?.isMesh) continue;
    const ex = resolveExhibit(exhibits, images, key, f.id);
    if (!ex) continue;

    let img = null;
    for (const lvl of [1600, 512]) {
      try {
        img = await loadBrowserImage(`/uploads/${encodeURIComponent(ex.imageId)}-${lvl}.webp`);
        break;
      } catch {
        // try next resolution
      }
    }
    if (!img) continue;

    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const fw = Math.max(0.1, Number(f.w) || 1);
    const fh = Math.max(0.1, Number(f.h) || 1);
    const fit = coverFit(iw / ih, fw / fh, ex.focusX, ex.focusY);

    const canvasW = Math.min(1024, Math.max(256, Math.round(fw * 320)));
    const canvasH = Math.min(1024, Math.max(256, Math.round(canvasW * (fh / fw))));
    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const g2 = canvas.getContext('2d');
    if (!g2) continue;

    const sx = fit.offsetX * iw;
    const sy = Math.max(0, (1 - fit.offsetY - fit.repeatY) * ih);
    const sw = Math.max(1, fit.repeatX * iw);
    const sh = Math.max(1, fit.repeatY * ih);
    g2.drawImage(img, sx, sy, sw, sh, 0, 0, canvasW, canvasH);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;

    const prevMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const nextMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    mesh.material = nextMat;
    for (const pm of prevMats) {
      if (pm && pm !== nextMat) disposeMaterial(pm);
    }
  }
}

export default function UnityBridge({ initialRoomId = null }) {
  const safeInitialRoom = initialRoomId && SAFE_ID_RE.test(initialRoomId) && ALL_ROOM_IDS.includes(initialRoomId)
    ? initialRoomId
    : 'coffee1';

  const [pubData, setPubData] = useState(null);
  const [overrides, setOverrides] = useState({});
  const [shellOverrides, setShellOverrides] = useState({});
  const [exteriorOverrides, setExteriorOverrides] = useState({});
  const [ignoredOverrides, setIgnoredOverrides] = useState([]);
  const [roomId, setRoomId] = useState(safeInitialRoom);
  const [floorId, setFloorId] = useState('1');
  const [includeOutlines, setIncludeOutlines] = useState(false);
  const [splitIslands, setSplitIslands] = useState(true);
  const [busy, setBusy] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastExport, setLastExport] = useState(null);

  const refreshAll = useCallback(async () => {
    try {
      const [pub, ov] = await Promise.all([fetchPublicData(), fetchUnityOverrides()]);
      setPubData(pub);
      setOverrides(ov.rooms || {});
      setShellOverrides(ov.shells || {});
      setExteriorOverrides(ov.exterior || {});
      setIgnoredOverrides(Array.isArray(ov.ignored) ? ov.ignored : []);
      const firstFloor = pub?.site?.floors?.[0]?.id;
      if (firstFloor) setFloorId((prev) => (pub.layout?.floors?.[prev] ? prev : firstFloor));
    } catch (e) {
      setErrorMsg(`Không tải được dữ liệu dự án: ${e?.message || e}`);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const roomFloorMap = useMemo(() => {
    const map = {};
    if (!pubData) return map;
    for (const fl of pubData.site?.floors || []) {
      const fLayout = pubData.layout?.floors?.[fl.id];
      for (const r of fLayout?.rooms || []) {
        map[r.id] = { id: fl.id, label: fl.label ?? fl.id };
      }
    }
    return map;
  }, [pubData]);

  const buildRoomBundle = useCallback(async (targetId, { withOutlines = false, withSplit = true, preferJsSource = false } = {}) => {
    if (!SAFE_ID_RE.test(targetId)) throw new Error('Mã phòng không hợp lệ.');
    const [data, unityOv] = await Promise.all([
      pubData ? Promise.resolve(pubData) : fetchPublicData(),
      preferJsSource ? Promise.resolve(null) : fetchUnityOverrides(),
    ]);
    const rawPiece = await loadPiece(roomUrl(targetId), { expectedId: targetId });
    if (!rawPiece.ok) throw new Error(rawPiece.errors.join('; ') || `Không nạp được phòng ${targetId}`);

    let effPiece = applyOverride(rawPiece, data.layout?.roomOverrides?.[targetId], { expectedId: targetId });
    const unityEntry = preferJsSource ? null : resolveUnityPieceOverride(unityOv, { id: targetId });
    if (unityEntry?.url) {
      effPiece = await withUnityGlbOverride(THREE, effPiece, unityEntry.url);
    }
    const ctx = { ...createRoomCtx(THREE), shellScale: 1 };
    const inst = instantiatePiece(THREE, ctx, effPiece, { id: targetId });
    if (inst.isPlaceholder) {
      disposeTree(inst.group);
      throw new Error(`Phòng ${targetId} không dựng được: ${inst.errors.join('; ')}`);
    }

    try {
      await applyExhibitTexturesToGroup(THREE, inst.group, targetId, inst.meta?.frames, data.exhibits, data.images);
      const triangles = countTriangles(inst.group);
      const manifest = buildUnityManifest({
        kind: 'room',
        id: targetId,
        meta: inst.meta,
        colliders: inst.colliders,
        floorId: roomFloorMap[targetId]?.id ?? inst.meta?.floor ?? null,
      });
      const glbBuffer = await exportGroupToGlb(THREE, inst.group, {
        includeOutlines: withOutlines,
        includeSprites: false,
        expandInstances: true,
        splitIslands: withSplit,
      });
      return { glbBuffer, manifest, triangles };
    } finally {
      disposeTree(inst.group);
    }
  }, [pubData, roomFloorMap]);

  const buildFloorBundle = useCallback(async (targetFloorId, { withOutlines = false, withSplit = true, preferJsSource = false } = {}) => {
    if (!SAFE_ID_RE.test(String(targetFloorId))) throw new Error('Mã tầng không hợp lệ.');
    const [data, unityOv] = await Promise.all([
      pubData ? Promise.resolve(pubData) : fetchPublicData(),
      preferJsSource ? Promise.resolve(null) : fetchUnityOverrides(),
    ]);
    const fid = String(targetFloorId);
    const floorLayout = data.layout?.floors?.[fid];
    if (!floorLayout) throw new Error(`Không có bố cục tầng ${fid}`);

    const siteFloor = data.site?.floors?.find((f) => f.id === fid);
    const shellId = siteFloor?.shell ?? fid;
    const scale = floorLayout.shellScale ?? 1;
    const ctx = { ...createRoomCtx(THREE), shellScale: scale };
    let shellPiece = applyOverride(
      await loadPiece(shellUrl(shellId), { isShell: true }),
      data.layout?.shellOverrides?.[fid],
      { isShell: true },
    );
    const shellUnity = preferJsSource ? null : resolveUnityPieceOverride(unityOv, { id: fid, isShell: true });
    if (shellUnity?.url) {
      shellPiece = await withUnityGlbOverride(THREE, shellPiece, shellUnity.url, { allowShell: true, shellScale: scale });
    }
    if (!shellPiece.ok) throw new Error(shellPiece.errors.join('; '));

    const rooms = {};
    const cleanupGroups = [];
    try {
      await Promise.all(
        (floorLayout.rooms || []).map(async (pl) => {
          let p = applyOverride(
            await loadPiece(roomUrl(pl.id), { expectedId: pl.id }),
            data.layout?.roomOverrides?.[pl.id],
            { expectedId: pl.id },
          );
          const roomUnity = preferJsSource ? null : resolveUnityPieceOverride(unityOv, { id: pl.id });
          if (roomUnity?.url) {
            p = await withUnityGlbOverride(THREE, p, roomUnity.url);
          }
          const inst = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: scale }, p, { id: pl.id });
          rooms[pl.id] = inst;
          cleanupGroups.push(inst.group);
        }),
      );
      const shell = instantiatePiece(THREE, ctx, shellPiece, { id: shellId });
      cleanupGroups.push(shell.group);

      const assembly = assembleFloor(THREE, ctx, { floorId: fid, shell, rooms, floorLayout });
      cleanupGroups.push(assembly.group);

      await applyExhibitTexturesToGroup(THREE, shell.group, `shell-${fid}`, shell.meta?.frames, data.exhibits, data.images);
      for (const [rid, rInst] of Object.entries(rooms)) {
        await applyExhibitTexturesToGroup(THREE, rInst.group, rid, rInst.meta?.frames, data.exhibits, data.images);
      }

      const triangles = countTriangles(assembly.group);
      const manifest = buildUnityManifest({
        kind: 'floor',
        id: `floor-${fid}`,
        meta: {
          id: `floor-${fid}`,
          name: siteFloor?.name || `Tầng ${fid}`,
          height: shell.meta?.height,
          frames: [],
          points: [],
          seats: [],
        },
        colliders: shell.colliders || [],
        floorId: fid,
        floorLayout,
      });
      const glbBuffer = await exportGroupToGlb(THREE, assembly.group, {
        includeOutlines: withOutlines,
        includeSprites: false,
        expandInstances: true,
        splitIslands: withSplit,
      });
      return { glbBuffer, manifest, triangles };
    } finally {
      for (const g of cleanupGroups) {
        if (g) disposeTree(g);
      }
    }
  }, [pubData]);

  const buildShellBundle = useCallback(async (targetFloorId, { withOutlines = false, withSplit = true, preferJsSource = false } = {}) => {
    if (!SAFE_ID_RE.test(String(targetFloorId))) throw new Error('Mã tầng không hợp lệ.');
    const [data, unityOv] = await Promise.all([
      pubData ? Promise.resolve(pubData) : fetchPublicData(),
      preferJsSource ? Promise.resolve(null) : fetchUnityOverrides(),
    ]);
    const fid = String(targetFloorId);
    const floorLayout = data.layout?.floors?.[fid];
    if (!floorLayout) throw new Error(`Không có bố cục tầng ${fid}`);

    const siteFloor = data.site?.floors?.find((f) => f.id === fid);
    const shellId = siteFloor?.shell ?? fid;
    const scale = floorLayout.shellScale ?? 1;
    const ctx = { ...createRoomCtx(THREE), shellScale: scale };
    let shellPiece = applyOverride(
      await loadPiece(shellUrl(shellId), { isShell: true }),
      data.layout?.shellOverrides?.[fid],
      { isShell: true },
    );
    const shellUnity = preferJsSource ? null : resolveUnityPieceOverride(unityOv, { id: fid, isShell: true });
    if (shellUnity?.url) {
      shellPiece = await withUnityGlbOverride(THREE, shellPiece, shellUnity.url, { allowShell: true, shellScale: scale });
    }
    if (!shellPiece.ok) throw new Error(shellPiece.errors.join('; '));

    const rooms = {};
    const cleanupGroups = [];
    try {
      await Promise.all(
        (floorLayout.rooms || []).map(async (pl) => {
          let p = applyOverride(
            await loadPiece(roomUrl(pl.id), { expectedId: pl.id }),
            data.layout?.roomOverrides?.[pl.id],
            { expectedId: pl.id },
          );
          const roomUnity = preferJsSource ? null : resolveUnityPieceOverride(unityOv, { id: pl.id });
          if (roomUnity?.url) {
            p = await withUnityGlbOverride(THREE, p, roomUnity.url);
          }
          const inst = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: scale }, p, { id: pl.id });
          rooms[pl.id] = inst;
          cleanupGroups.push(inst.group);
        }),
      );
      const shell = instantiatePiece(THREE, ctx, shellPiece, { id: shellId });
      cleanupGroups.push(shell.group);

      const assembly = assembleFloor(THREE, ctx, { floorId: fid, shell, rooms, floorLayout });
      cleanupGroups.push(assembly.group);

      await applyExhibitTexturesToGroup(THREE, shell.group, `shell-${fid}`, shell.meta?.frames, data.exhibits, data.images);

      const triangles = countTriangles(shell.group);
      const manifest = buildUnityManifest({
        kind: 'shell',
        id: `floor-${fid}-shell`,
        meta: shell.meta,
        colliders: shell.colliders || [],
        floorId: fid,
        floorLayout,
      });
      manifest.targetOverridePath = `public/models/shells/${fid}.glb`;
      const glbBuffer = await exportGroupToGlb(THREE, shell.group, {
        includeOutlines: withOutlines,
        includeSprites: false,
        expandInstances: true,
        splitIslands: withSplit,
      });
      return { glbBuffer, manifest, triangles };
    } finally {
      for (const g of cleanupGroups) {
        if (g) disposeTree(g);
      }
    }
  }, [pubData]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    window.__umtExportRoomForTest = async (targetId = roomId) => {
      const res = await buildRoomBundle(targetId, { withOutlines: includeOutlines, withSplit: splitIslands });
      return {
        glbBase64: arrayBufferToBase64(res.glbBuffer),
        manifest: res.manifest,
        triangles: res.triangles,
      };
    };
    window.__umtExportAllForUnity = {
      exportRoom: async (targetId, opts = {}) => {
        const res = await buildRoomBundle(targetId, { withOutlines: includeOutlines, withSplit: splitIslands, ...opts });
        return { glbBase64: arrayBufferToBase64(res.glbBuffer), manifest: res.manifest, triangles: res.triangles };
      },
      exportShell: async (targetFloorId, opts = {}) => {
        const res = await buildShellBundle(targetFloorId, { withOutlines: includeOutlines, withSplit: splitIslands, ...opts });
        return { glbBase64: arrayBufferToBase64(res.glbBuffer), manifest: res.manifest, triangles: res.triangles };
      },
      exportFloor: async (targetFloorId, opts = {}) => {
        const res = await buildFloorBundle(targetFloorId, { withOutlines: includeOutlines, withSplit: splitIslands, ...opts });
        return { glbBase64: arrayBufferToBase64(res.glbBuffer), manifest: res.manifest, triangles: res.triangles };
      },
      exportExterior: async () => {
        const mod = await import(/* webpackIgnore: true */ '/floors/_lib/umt-campus-exterior.js');
        const built = mod.buildUmtCampusExterior(THREE);
        try {
          const triangles = countTriangles(built.group);
          const glbBuffer = await exportGroupToGlb(THREE, built.group, {
            includeOutlines: false,
            includeSprites: false,
            expandInstances: true,
            splitIslands: false,
          });
          return { glbBase64: arrayBufferToBase64(glbBuffer), triangles };
        } finally {
          disposeTree(built.group);
        }
      },
      exportExistingGlbSplit: async (url) => {
        if (typeof url !== 'string' || !url.startsWith('/models/') || url.includes('..')) {
          throw new Error('Đường dẫn .glb không hợp lệ.');
        }
        const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
          import('three/examples/jsm/loaders/GLTFLoader.js'),
          import('three/examples/jsm/libs/meshopt_decoder.module.js'),
        ]);
        const loader = new GLTFLoader();
        if (MeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
        const gltf = await loader.loadAsync(url);
        if (!gltf?.scene) throw new Error(`Không đọc được cảnh 3D từ ${url}`);
        try {
          const triangles = countTriangles(gltf.scene);
          const glbBuffer = await exportGroupToGlb(THREE, gltf.scene, {
            includeOutlines: false,
            includeSprites: false,
            expandInstances: true,
            splitIslands: true,
          });
          return { glbBase64: arrayBufferToBase64(glbBuffer), triangles };
        } finally {
          disposeTree(gltf.scene);
        }
      },
      getPublicData: async () => pubData || fetchPublicData(),
    };
    return () => {
      delete window.__umtExportRoomForTest;
      delete window.__umtExportAllForUnity;
    };
  }, [buildFloorBundle, buildRoomBundle, buildShellBundle, includeOutlines, pubData, roomId, splitIslands]);

  const handleExportRoom = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy('room');
    try {
      const { glbBuffer, manifest, triangles } = await buildRoomBundle(roomId, {
        withOutlines: includeOutlines,
        withSplit: splitIslands,
      });
      triggerDownload(new Blob([glbBuffer], { type: 'model/gltf-binary' }), `${roomId}.glb`);
      triggerDownload(new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }), `${roomId}.unity.json`);
      setLastExport({
        label: `${ROOM_NAMES[roomId] || roomId} (${roomId})`,
        file: `${roomId}.glb`,
        bytes: glbBuffer.byteLength,
        triangles,
        frames: manifest.frames.length,
        targetOverridePath: manifest.targetOverridePath,
      });
      setStatusMsg(`Đã xuất ${roomId}.glb (${formatBytes(glbBuffer.byteLength)}, ${triangles.toLocaleString('vi-VN')} tam giác) và ${roomId}.unity.json.`);
    } catch (e) {
      setErrorMsg(e?.message || 'Xuất phòng thất bại.');
    } finally {
      setBusy('');
    }
  };

  const handleExportFloor = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy('floor');
    try {
      const { glbBuffer, manifest, triangles } = await buildFloorBundle(floorId, {
        withOutlines: includeOutlines,
        withSplit: splitIslands,
      });
      triggerDownload(new Blob([glbBuffer], { type: 'model/gltf-binary' }), `floor-${floorId}.glb`);
      triggerDownload(new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }), `floor-${floorId}.unity.json`);
      setLastExport({
        label: `Cả tầng ${floorId}`,
        file: `floor-${floorId}.glb`,
        bytes: glbBuffer.byteLength,
        triangles,
        frames: manifest.frames.length,
        targetOverridePath: null,
      });
      setStatusMsg(`Đã xuất floor-${floorId}.glb (${formatBytes(glbBuffer.byteLength)}, ${triangles.toLocaleString('vi-VN')} tam giác) và floor-${floorId}.unity.json.`);
    } catch (e) {
      setErrorMsg(e?.message || 'Xuất tầng thất bại.');
    } finally {
      setBusy('');
    }
  };

  const handleExportShell = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy('shell');
    try {
      const { glbBuffer, manifest, triangles } = await buildShellBundle(floorId, {
        withOutlines: includeOutlines,
        withSplit: splitIslands,
      });
      triggerDownload(new Blob([glbBuffer], { type: 'model/gltf-binary' }), `floor-${floorId}-shell.glb`);
      triggerDownload(new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }), `floor-${floorId}-shell.unity.json`);
      setLastExport({
        label: `Vỏ sảnh tầng ${floorId}`,
        file: `floor-${floorId}-shell.glb`,
        bytes: glbBuffer.byteLength,
        triangles,
        frames: manifest.frames.length,
        targetOverridePath: manifest.targetOverridePath,
      });
      setStatusMsg(`Đã xuất floor-${floorId}-shell.glb (${formatBytes(glbBuffer.byteLength)}, ${triangles.toLocaleString('vi-VN')} tam giác) và floor-${floorId}-shell.unity.json.`);
    } catch (e) {
      setErrorMsg(e?.message || 'Xuất vỏ tầng thất bại.');
    } finally {
      setBusy('');
    }
  };

  const handleExportExterior = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy('exterior');
    try {
      const mod = await import(/* webpackIgnore: true */ '/floors/_lib/umt-campus-exterior.js');
      const built = mod.buildUmtCampusExterior(THREE);
      try {
        const triangles = countTriangles(built.group);
        const glbBuffer = await exportGroupToGlb(THREE, built.group, {
          includeOutlines: false,
          includeSprites: false,
          expandInstances: true,
          splitIslands: false,
        });
        triggerDownload(new Blob([glbBuffer], { type: 'model/gltf-binary' }), 'umt-campus-exterior.glb');
        setLastExport({
          label: 'Kiến trúc ngoại thất 9 tầng & Cổng trường UMT',
          file: 'umt-campus-exterior.glb',
          bytes: glbBuffer.byteLength,
          triangles,
          frames: 0,
          targetOverridePath: 'public/models/exterior/umt-campus-exterior.glb',
        });
        setStatusMsg(`Đã xuất umt-campus-exterior.glb (${formatBytes(glbBuffer.byteLength)}, ${triangles.toLocaleString('vi-VN')} tam giác).`);
      } finally {
        disposeTree(built.group);
      }
    } catch (e) {
      setErrorMsg(e?.message || 'Xuất kiến trúc ngoại thất thất bại.');
    } finally {
      setBusy('');
    }
  };

  const overrideList = Object.values(overrides);
  const shellOverrideList = Object.values(shellOverrides);
  const exteriorOverrideList = Object.values(exteriorOverrides);

  return (
    <main className="min-h-screen bg-canvas text-fg p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-6 shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-brand">UMT Virtual Tour · Cầu nối 3D</p>
            <h1 className="text-2xl font-bold text-fg">Xuất sang Unity &amp; Nạp ngược phòng (.glb)</h1>
            <p className="text-sm text-fg-muted">
              Xuất từng phòng (hoặc cả tầng) ra file <code className="rounded bg-surface-muted px-1.5 py-0.5">.glb</code> để tự do kéo thả, đục cửa, sửa nội thất trong Unity rồi nạp thẳng lại web.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/admin" className={btnSecondary}>
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
              Về trang quản trị
            </a>
            <a href="/" target="_blank" rel="noopener noreferrer" className={btnSecondary}>
              <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
              Mở Tour 3D
            </a>
          </div>
        </header>

        {errorMsg && (
          <div role="alert" className="rounded-panel border border-warning bg-warning-soft p-4 text-sm font-semibold text-warning-foreground">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div role="status" className="rounded-panel border border-line bg-success-soft p-4 text-sm font-semibold text-success-strong">
            {statusMsg}
          </div>
        )}

        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-card border border-line bg-surface p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Box className="h-5 w-5 text-brand" aria-hidden="true" />
              <h2 className="text-lg font-bold text-fg">1A. Xuất 1 phòng sang Unity (Khuyên dùng)</h2>
            </div>
            <p className="text-sm text-fg-muted">
              Bung sẵn các cụm bàn ghế thành từng vật thể rời, giữ nguyên tên khung tranh <code className="rounded bg-surface-muted px-1">frame:*</code> để không mất tính năng gắn ảnh CMS.
            </p>
            <div className="space-y-2">
              <label htmlFor="unity-room-select" className="block text-sm font-semibold text-fg">Chọn phòng</label>
              <select
                id="unity-room-select"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className={inputCls}
              >
                {ALL_ROOM_IDS.map((id) => {
                  const fl = roomFloorMap[id];
                  return (
                    <option key={id} value={id}>
                      {fl ? `Tầng ${fl.label} · ` : ''}{ROOM_NAMES[id]} ({id})
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm text-fg-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={splitIslands}
                  onChange={(e) => setSplitIslands(e.target.checked)}
                  className={`h-4 w-4 rounded border-line-strong ${focusRing}`}
                />
                Tách từng vật thể rời (bàn, ghế, cột…) để kéo sửa độc lập
              </label>
              <label className="flex items-center gap-2 text-sm text-fg-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeOutlines}
                  onChange={(e) => setIncludeOutlines(e.target.checked)}
                  className={`h-4 w-4 rounded border-line-strong ${focusRing}`}
                />
                Giữ đường viền nét vẽ (LineSegments) — mặc định tắt cho lưới sạch
              </label>
            </div>
            <button
              type="button"
              data-testid="export-room-btn"
              onClick={handleExportRoom}
              disabled={busy !== ''}
              className={`${btnPrimary} w-full`}
            >
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
              {busy === 'room' ? 'Đang đóng gói .glb…' : 'Xuất phòng (.glb + .unity.json)'}
            </button>
          </div>

          <div className="rounded-card border border-line bg-surface p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-brand" aria-hidden="true" />
              <h2 className="text-lg font-bold text-fg">1B. Xuất cả tầng đã ghép (Tham chiếu tổng thể)</h2>
            </div>
            <p className="text-sm text-fg-muted">
              Xuất vỏ kiến trúc tầng cùng toàn bộ các phòng đặt đúng vị trí theo bố cục hiện tại để bạn căn chỉnh hoặc làm bản dựng hoàn toàn bằng Unity.
            </p>
            <div className="space-y-2">
              <label htmlFor="unity-floor-select" className="block text-sm font-semibold text-fg">Chọn tầng</label>
              <select
                id="unity-floor-select"
                value={floorId}
                onChange={(e) => setFloorId(e.target.value)}
                className={inputCls}
              >
                {(pubData?.site?.floors || [{ id: '1', name: 'Tầng 1' }]).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name || `Tầng ${f.label ?? f.id}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                data-testid="export-shell-btn"
                onClick={handleExportShell}
                disabled={busy !== ''}
                className={`${btnSecondary} w-full`}
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                {busy === 'shell' ? 'Đang đóng gói vỏ tầng…' : 'Xuất riêng vỏ sảnh tầng (.glb + .unity.json)'}
              </button>
              <button
                type="button"
                data-testid="export-floor-btn"
                onClick={handleExportFloor}
                disabled={busy !== ''}
                className={`${btnSecondary} w-full`}
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                {busy === 'floor' ? 'Đang đóng gói tầng…' : 'Xuất cả tầng đã ghép (.glb + .unity.json)'}
              </button>
              <button
                type="button"
                data-testid="export-exterior-btn"
                onClick={handleExportExterior}
                disabled={busy !== ''}
                className={`${btnSecondary} w-full`}
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                {busy === 'exterior' ? 'Đang đóng gói ngoại thất 9 tầng…' : 'Xuất vỏ ngoại thất 9 tầng & cổng trường UMT (.glb)'}
              </button>
            </div>
          </div>
        </section>

        {lastExport && (
          <section className="rounded-card border border-line bg-brand-subtle p-5 space-y-2">
            <h3 className="font-bold text-fg">Thông số bản vừa xuất: {lastExport.label}</h3>
            <p className="text-sm text-fg-secondary">
              File: <code>{lastExport.file}</code> · Dung lượng: <strong>{formatBytes(lastExport.bytes)}</strong> · Số tam giác: <strong>{lastExport.triangles.toLocaleString('vi-VN')}</strong> · Số khung ảnh CMS: <strong>{lastExport.frames}</strong>
            </p>
            {lastExport.targetOverridePath && (
              <p className="text-sm text-fg-secondary">
                Sau khi sửa xong trong Unity, xuất lại thành file <code>{lastExport.targetOverridePath}</code> để web tự nạp đè phòng này.
              </p>
            )}
          </section>
        )}

        <section className="rounded-card border border-line bg-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FolderCheck className="h-5 w-5 text-brand" aria-hidden="true" />
              <h2 className="text-lg font-bold text-fg">2. Trạng thái phòng đã nạp ngược từ Unity</h2>
            </div>
            <button type="button" onClick={refreshAll} className={btnSecondary}>
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              Kiểm tra lại thư mục
            </button>
          </div>
          <p className="text-sm text-fg-muted">
            Hệ thống tự quét <code className="rounded bg-surface-muted px-1.5 py-0.5">public/models/rooms/*.glb</code>, <code className="rounded bg-surface-muted px-1.5 py-0.5">public/models/shells/*.glb</code> và <code className="rounded bg-surface-muted px-1.5 py-0.5">public/models/exterior/*.glb</code>. Có file hợp lệ là Tour 3D sẽ tự nạp bản Unity đó thay cho code JS (tự quay về bản JS nếu vượt ngưỡng tam giác).
          </p>

          {overrideList.length === 0 && shellOverrideList.length === 0 && exteriorOverrideList.length === 0 ? (
            <p className="rounded-panel border border-line bg-surface-muted p-4 text-sm text-fg-muted">
              Chưa có file <code>.glb</code> nào trong <code>public/models/rooms/</code>. Hãy xuất 1 phòng ở bước trên, sửa trong Unity rồi lưu file <code>public/models/rooms/&lt;mã-phòng&gt;.glb</code>.
            </p>
          ) : (
            <ul className="divide-y divide-line rounded-panel border border-line" data-testid="unity-overrides-list">
              {overrideList.map((ov) => {
                const fl = roomFloorMap[ov.id];
                return (
                  <li key={ov.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-bold text-fg">{ROOM_NAMES[ov.id] || ov.id} (<code>{ov.id}</code>)</p>
                      <p className="text-xs text-fg-muted">
                        <code>{ov.file}</code> · {formatBytes(ov.bytes)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {fl && (
                        <a
                          href={`/?floor=${encodeURIComponent(fl.id)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={btnSecondary}
                        >
                          Xem tầng {fl.label}
                        </a>
                      )}
                      <a
                        href={`/admin/room-preview?id=${encodeURIComponent(ov.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={btnSecondary}
                      >
                        Mở Xem thử 3D
                      </a>
                    </div>
                  </li>
                );
              })}
              {shellOverrideList.map((ov) => (
                <li key={`shell-${ov.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-bold text-fg">Vỏ sảnh Tầng {ov.id} (<code>shell:{ov.id}</code>)</p>
                    <p className="text-xs text-fg-muted">
                      <code>{ov.file}</code> · {formatBytes(ov.bytes)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`/?floor=${encodeURIComponent(ov.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={btnSecondary}
                    >
                      Xem tầng {ov.id}
                    </a>
                  </div>
                </li>
              ))}
              {exteriorOverrideList.map((ov) => (
                <li key={`exterior-${ov.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-bold text-fg">Kiến trúc ngoại thất 9 tầng &amp; Cổng trường (<code>{ov.id}</code>)</p>
                    <p className="text-xs text-fg-muted">
                      <code>{ov.file}</code> · {formatBytes(ov.bytes)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="/?floor=1"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={btnSecondary}
                    >
                      Xem Tầng 1
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {ignoredOverrides.length > 0 && (
            <div
              role="status"
              data-testid="unity-ignored-files"
              className="rounded-panel border border-warning bg-warning-soft p-4 text-sm text-warning-foreground space-y-1"
            >
              <p className="font-bold">File .glb đặt sai tên / nhầm node con (đã bỏ qua để không làm hỏng Tour):</p>
              <ul className="list-disc pl-5 space-y-0.5 text-xs">
                {ignoredOverrides.map((ig) => (
                  <li key={ig.file}>
                    <code>{ig.file}</code> ({formatBytes(ig.bytes)}) — {ig.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-card border border-line bg-surface p-6 space-y-3">
          <h2 className="text-lg font-bold text-fg">3. Quy trình 3 bước chỉnh sửa tay trong Unity</h2>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-fg-secondary">
            <li>
              <strong>Import vào Unity (URP):</strong> Cài gói <code>UniGLTF</code> hoặc <code>com.unity.cloud.gltfast</code> (+ <code>ProBuilder</code> để sửa tường/cửa). Kéo file <code>.glb</code> vào Scene rồi chuột phải chọn <strong>Prefab &rarr; Unpack Completely</strong> để chỉnh từng chiếc bàn, ghế, vách tường.
            </li>
            <li>
              <strong>Chép script hỗ trợ:</strong> Đưa <code>unity/Editor/UmtRoomBridge.cs</code> vào thư mục <code>Assets/Editor/</code> trong Unity. Dùng menu <strong>UMT Bridge</strong> để hiện các mốc cửa/điểm đứng từ file <code>.unity.json</code> và kiểm tra ngân sách dưới <strong>40.000 tam giác</strong>.
            </li>
            <li>
              <strong>Xuất ngược lại web:</strong> Giữ nguyên tên các tấm tranh <code>frame:&lt;id&gt;</code> (hoặc <code>frame_&lt;id&gt;</code>). Đặt tên <code>collider_&lt;tên&gt;</code> nếu muốn tự quy định vùng chặn đi lại. Xuất bằng <code>UnityGLTF</code> đè vào <code>public/models/rooms/&lt;mã-phòng&gt;.glb</code> rồi tải lại trang Tour 3D.
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}
