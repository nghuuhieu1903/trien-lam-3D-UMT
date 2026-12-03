'use client';

/*
 * MÀN "GIAO DIỆN & 3D": cấu hình thương hiệu, âm thanh nền, ánh sáng/môi trường 3D,
 * nhân vật mặc định, điểm xuất phát và hành trình tham quan tự động (Guided Tour).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { resolveTourData } from '@/data/tourData';
import {
  getDraft,
  listPieces,
  publish,
  saveDraft,
  uploadAssetImage,
  uploadBinaryAsset,
} from '@/lib/admin/api';
import { inspectGlbFile } from '@/lib/admin/glbCheck';
import { prepareImage } from '@/lib/admin/resizeImage';
import { HEX_COLOR_RE, ID_RE, normalizeLayout, normalizeSite } from '@/lib/data/schema';
import { disposeTree } from '@/lib/rooms/dispose';
import { tokenHex } from '@/lib/tokens';
import { ENV_PRESETS, applyRenderLook, resolveEnvironmentLook } from '@/lib/world/renderLook';
import { btnDanger, btnPrimary, btnSecondary, focusRing, inputCls } from './ui';

const TABS = [
  { id: 'branding', label: 'Thương hiệu & Âm thanh' },
  { id: 'environment', label: 'Ánh sáng & Môi trường 3D' },
  { id: 'characters', label: 'Nhân vật & Xuất phát' },
  { id: 'waypoints', label: 'Hành trình tự động' },
];

const MAX_CHARACTERS = 12;
const MAX_WAYPOINTS = 30;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const round2 = (v) => Math.round(v * 100) / 100;

function makeSkyTexture(THREEMod, stops) {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.6, stops[1]);
  grad.addColorStop(1, stops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2, 256);
  const tex = new THREEMod.CanvasTexture(canvas);
  tex.colorSpace = THREEMod.SRGBColorSpace;
  return tex;
}

function nextUniqueId(items, prefix) {
  const used = new Set(items.map((x) => x.id));
  let i = 1;
  while (used.has(`${prefix}${i}`)) i++;
  return `${prefix}${i}`;
}

function settingsFormFromSite(site) {
  const s = site?.settings && typeof site.settings === 'object' ? site.settings : {};
  const b = s.branding ?? {};
  const envLook = resolveEnvironmentLook(s.environment, false);
  const sp = s.spawn ?? {};
  const au = s.audio ?? {};
  const gr = s.graphics ?? {};
  const resolved = resolveTourData(site);
  return {
    branding: {
      title: b.title ?? '',
      logoUrl: b.logoUrl ?? '',
      welcomeTitle: b.welcomeTitle ?? '',
      welcomeDesc: b.welcomeDesc ?? '',
      showControlsHint: b.showControlsHint !== false,
    },
    environment: {
      preset: envLook.preset,
      exposure: envLook.exposure,
      sunIntensity: envLook.sun,
      hemiIntensity: envLook.hemi,
      sunColor: envLook.sunColor.toUpperCase(),
      skyTopColor: envLook.skyTopColor.toUpperCase(),
      skyBottomColor: envLook.skyBottomColor.toUpperCase(),
      fogColor: envLook.fogColor.toUpperCase(),
    },
    spawn: {
      floorId: sp.floorId ?? '',
      roomId: sp.roomId ?? '',
      yawDeg: sp.yawDeg ?? 0,
      defaultViewMode: sp.defaultViewMode === 'first' ? 'first' : 'third',
    },
    audio: {
      bgmUrl: au.bgmUrl ?? '',
      volume: au.volume ?? 0.5,
      autoplay: !!au.autoplay,
    },
    graphics: {
      maxDprMobile: gr.maxDprMobile ?? 2,
      shadowsEnabled: gr.shadowsEnabled !== false,
    },
    characters: (resolved.characters ?? []).map((c) => ({
      id: c.id,
      name: c.name ?? '',
      description: c.description ?? '',
      url: c.url ?? '',
      height: c.height ?? 1.8,
      rotationDeg: c.rotationDeg ?? 0,
    })),
    waypoints: Array.isArray(s.waypoints)
      ? s.waypoints.map((w) => ({
          id: w.id,
          label: w.label ?? '',
          floorId: w.floorId ?? '',
          roomId: w.roomId ?? '',
          x: w.x ?? 0,
          z: w.z ?? 0,
          yawDeg: w.yawDeg ?? 0,
          dwellSec: w.dwellSec ?? 6,
          note: w.note ?? '',
        }))
      : [],
  };
}

function EnvironmentPreview3D({ environment }) {
  const mountRef = useRef(null);
  const refs = useRef(null);
  const [webglErr, setWebglErr] = useState('');

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setWebglErr('Trình duyệt không hỗ trợ WebGL để xem thử môi trường 3D.');
      return undefined;
    }
    setWebglErr('');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
    camera.position.set(7.5, 5.2, 8.5);
    camera.lookAt(0, 1.1, 0);

    const look = resolveEnvironmentLook(environment, false);
    const disposeLook = applyRenderLook(THREE, renderer, scene, {
      exposure: look.exposure,
      envIntensity: look.envIntensity,
    });

    const skyTex = makeSkyTexture(THREE, look.skyStops);
    scene.background = skyTex;
    scene.fog = new THREE.Fog(look.fogColor, 18, 55);

    const hemi = new THREE.HemisphereLight('#e8f6ff', look.hemiGround, look.hemi);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(look.sunColor, look.sun);
    sun.position.set(-8, 12, -6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
    sun.shadow.bias = -0.0005;
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun);

    const grassMat = new THREE.MeshStandardMaterial({ color: tokenHex('scene-grass', '#9fd36b'), roughness: 0.9 });
    const floorMat = new THREE.MeshStandardMaterial({ color: tokenHex('scene-floor', '#f1ebe1'), roughness: 0.8 });
    const brandMat = new THREE.MeshStandardMaterial({ color: tokenHex('brand', '#1e376c'), roughness: 0.55 });
    const primaryMat = new THREE.MeshStandardMaterial({ color: tokenHex('primary', '#ed1b30'), roughness: 0.45 });

    const ground = new THREE.Mesh(new THREE.CircleGeometry(24, 36), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const podium = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.28, 4.4), floorMat);
    podium.position.y = 0.14;
    podium.receiveShadow = true;
    podium.castShadow = true;
    scene.add(podium);

    const pavilion = new THREE.Group();
    const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 1.8), brandMat);
    block.position.set(-0.6, 1.18, 0);
    block.castShadow = true;
    block.receiveShadow = true;
    pavilion.add(block);

    const accent = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), primaryMat);
    accent.position.set(1.3, 0.83, 0.5);
    accent.castShadow = true;
    accent.receiveShadow = true;
    pavilion.add(accent);
    scene.add(pavilion);

    refs.current = { renderer, scene, hemi, sun };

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

    const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let angle = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (!reducedMotion) {
        angle += 0.004;
        camera.position.set(Math.cos(angle) * 9.5, 5.2, Math.sin(angle) * 9.5);
        camera.lookAt(0, 1.0, 0);
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      if (scene.background?.isTexture) scene.background.dispose();
      disposeTree(scene);
      hemi.dispose?.();
      sun.dispose?.();
      disposeLook();
      renderer.dispose();
      renderer.domElement.remove();
      refs.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const r = refs.current;
    if (!r) return;
    const look = resolveEnvironmentLook(environment, false);
    r.renderer.toneMappingExposure = look.exposure;
    if (r.scene.environment) r.scene.environmentIntensity = look.envIntensity;
    r.hemi.intensity = look.hemi;
    r.hemi.groundColor.set(look.hemiGround);
    r.sun.intensity = look.sun;
    r.sun.color.set(look.sunColor);
    r.scene.fog = new THREE.Fog(look.fogColor, 18, 55);
    const oldBg = r.scene.background;
    r.scene.background = makeSkyTexture(THREE, look.skyStops);
    if (oldBg?.isTexture) oldBg.dispose();
  }, [environment]);

  return (
    <div className="relative h-64 w-full overflow-hidden rounded-panel border border-line bg-surface-muted">
      <div ref={mountRef} className="h-full w-full" />
      {webglErr && (
        <p role="alert" className="absolute inset-x-3 bottom-3 rounded-control bg-surface p-2 text-xs font-semibold text-warning-foreground">
          {webglErr}
        </p>
      )}
    </div>
  );
}

export default function TourSettings({ onDirtyChange }) {
  const [doc, setDoc] = useState(null);
  const [saved, setSaved] = useState(null);
  const [revision, setRevision] = useState(0);
  const [rooms, setRooms] = useState([]);
  const [tab, setTab] = useState('branding');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');

  const logoInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const glbInputRef = useRef(null);

  const dirty = useMemo(() => !!doc && !!saved && JSON.stringify(doc) !== JSON.stringify(saved), [doc, saved]);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const load = useCallback(async () => {
    try {
      const [draft, listing] = await Promise.all([getDraft(), listPieces()]);
      const next = { site: normalizeSite(draft.site), layout: normalizeLayout(draft.layout) };
      const roomList = (listing.rooms ?? []).map((r) => (typeof r === 'string' ? r : r.id)).filter((id) => ID_RE.test(id));
      setRooms(roomList);
      setDoc(next);
      setSaved(next);
      setRevision(draft.revision ?? 0);
      setLoadError('');
      setError(null);
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const form = useMemo(() => (doc ? settingsFormFromSite(doc.site) : null), [doc]);

  const updateSettings = useCallback((updater) => {
    setNotice('');
    setDoc((d) => {
      const cur = settingsFormFromSite(d.site);
      const nextSettings = updater(cur);
      return { ...d, site: { ...d.site, settings: nextSettings } };
    });
  }, []);

  const restoreDefault = () => {
    setNotice('Đã khôi phục cài đặt mặc định (chưa lưu). Bấm Lưu nháp hoặc Xuất bản để áp dụng.');
    setError(null);
    setDoc((d) => {
      if (!d) return d;
      const { settings: _removed, ...restSite } = d.site;
      return { ...d, site: restSite };
    });
  };

  const handleUploadLogo = async (file) => {
    if (!file) return;
    setUploading('logo');
    setError(null);
    try {
      const { large, small, w, h } = await prepareImage(file);
      const res = await uploadAssetImage({ large, small, w, h });
      updateSettings((s) => ({
        ...s,
        branding: { ...s.branding, logoUrl: res.smallUrl || res.largeUrl },
      }));
      setNotice('Đã tải lên logo mới.');
    } catch (e) {
      setError({ message: e.message, conflict: false });
    } finally {
      setUploading('');
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleUploadAudio = async (file) => {
    if (!file) return;
    setUploading('audio');
    setError(null);
    try {
      const res = await uploadBinaryAsset(file);
      updateSettings((s) => ({
        ...s,
        audio: { ...s.audio, bgmUrl: res.url },
      }));
      setNotice('Đã tải lên file nhạc nền.');
    } catch (e) {
      setError({ message: e.message, conflict: false });
    } finally {
      setUploading('');
      if (audioInputRef.current) audioInputRef.current.value = '';
    }
  };

  const handleUploadCharacterGlb = async (file) => {
    if (!file || !form) return;
    if (form.characters.length >= MAX_CHARACTERS) {
      setError({ message: `Tối đa ${MAX_CHARACTERS} nhân vật.`, conflict: false });
      return;
    }
    setUploading('glb');
    setError(null);
    try {
      const check = await inspectGlbFile(file);
      if (!check.ok) {
        setError({ message: check.error, conflict: false });
        return;
      }
      const res = await uploadBinaryAsset(file);
      const id = nextUniqueId(form.characters, 'nhan-vat-');
      const baseName = file.name.replace(/\.glb$/i, '').slice(0, 60) || `Nhân vật ${id}`;
      updateSettings((s) => ({
        ...s,
        characters: [
          ...s.characters,
          { id, name: baseName, description: `Mô hình GLB (${check.tris} tam giác)`, url: res.url, height: 1.8, rotationDeg: 0 },
        ],
      }));
      setNotice(`Đã thêm nhân vật "${baseName}" (${check.tris} tam giác).`);
    } catch (e) {
      setError({ message: e.message, conflict: false });
    } finally {
      setUploading('');
      if (glbInputRef.current) glbInputRef.current.value = '';
    }
  };

  const firstInvalid = () => {
    const s = doc?.site?.settings;
    if (!s) return '';
    for (const k of ['sunColor', 'skyTopColor', 'skyBottomColor', 'fogColor']) {
      if (s.environment?.[k] && !HEX_COLOR_RE.test(s.environment[k])) {
        return 'Mã màu hex môi trường 3D phải có dạng #RRGGBB';
      }
    }
    if (Array.isArray(s.characters)) {
      const seen = new Set();
      for (const c of s.characters) {
        if (!ID_RE.test(c.id)) return `Mã nhân vật "${c.id}" không hợp lệ`;
        if (seen.has(c.id)) return `Mã nhân vật "${c.id}" bị trùng`;
        seen.add(c.id);
        if (!c.name?.trim()) return `Nhân vật ${c.id}: tên không được để trống`;
        if (!c.url?.trim()) return `Nhân vật ${c.name}: thiếu đường dẫn mô hình`;
      }
    }
    if (Array.isArray(s.waypoints)) {
      const seen = new Set();
      for (const w of s.waypoints) {
        if (!ID_RE.test(w.id)) return `Mã điểm dừng "${w.id}" không hợp lệ`;
        if (seen.has(w.id)) return `Mã điểm dừng "${w.id}" bị trùng`;
        seen.add(w.id);
        if (!w.label?.trim()) return `Điểm dừng ${w.id}: nhãn không được để trống`;
        if (!w.floorId) return `Điểm dừng "${w.label}": chưa chọn tầng`;
      }
    }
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
  }, 'Đã xuất bản. Người xem sẽ thấy giao diện & cấu hình 3D mới.');

  if (loadError) {
    return (
      <section>
        <p role="alert" className="font-semibold text-warning-foreground">{loadError}</p>
        <button type="button" onClick={load} className={`${btnSecondary} mt-3`}>Thử lại</button>
      </section>
    );
  }
  if (!doc || !form) return <p role="status" className="text-fg-muted">Đang tải cấu hình giao diện & 3D…</p>;

  const floors = doc.site.floors ?? [];
  const spawnFloorRooms = form.spawn.floorId ? (doc.layout.floors[form.spawn.floorId]?.rooms ?? []).map((r) => r.id) : rooms;
  const spawnRoomOptions = Array.from(new Set([...spawnFloorRooms, ...rooms]));

  const tabBtnCls = (active) =>
    `inline-flex min-h-touch items-center rounded-control px-4 py-2 text-sm font-semibold transition-colors duration-fast ${focusRing} ${
      active ? 'bg-primary text-primary-foreground' : 'border border-line bg-surface text-fg-secondary hover:bg-surface-hover'
    }`;

  return (
    <section data-testid="tour-settings" aria-label="Quản trị Giao diện & 3D" className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-fg">Giao diện & 3D</h1>
          <p className="text-sm text-fg-muted">Tuỳ chỉnh nhận diện thương hiệu, nhạc nền, ánh sáng 3D, nhân vật và hành trình tự động.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {dirty && <span className="font-semibold text-warning-foreground">Có thay đổi chưa lưu</span>}
          {dirty ? (
            <button type="button" onClick={() => { setError(null); setNotice('Hãy bấm Lưu nháp trước khi xem trong tour.'); }} className={btnSecondary}>Xem trong tour</button>
          ) : (
            <a href="/?draft=1" target="_blank" rel="noopener noreferrer" className={btnSecondary}>Xem trong tour</a>
          )}
          <button type="button" onClick={restoreDefault} disabled={busy || !doc.site.settings} className={btnSecondary}>Khôi phục mặc định</button>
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

      <div role="tablist" aria-label="Nhóm cấu hình" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={tabBtnCls(tab === t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: THƯƠNG HIỆU & ÂM THANH */}
      {tab === 'branding' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="space-y-4 rounded-panel border border-line bg-surface p-5">
            <h2 className="text-lg font-extrabold text-fg">Nhận diện & Lời chào</h2>
            <div className="space-y-1">
              <label htmlFor="ts-title" className="block text-sm font-semibold text-fg-secondary">Tên triển lãm / sự kiện</label>
              <input
                id="ts-title"
                maxLength={120}
                value={form.branding.title}
                placeholder="VD: Triển lãm Đồ án UMT 2026"
                onChange={(e) => updateSettings((s) => ({ ...s, branding: { ...s.branding, title: e.target.value } }))}
                className={inputCls}
              />
            </div>

            <div className="space-y-2 rounded-control border border-line bg-surface-muted p-3">
              <p className="text-sm font-semibold text-fg">Logo góc trên trái</p>
              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={form.branding.logoUrl || '/panos/logo-primary.png'}
                  alt="Logo hiện tại"
                  className="h-12 max-w-[10rem] rounded-control border border-line bg-surface object-contain p-1.5"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={!!uploading}
                    aria-label="Tải lên logo góc trái"
                    onChange={(e) => handleUploadLogo(e.target.files?.[0])}
                    className="text-sm text-fg-secondary"
                  />
                  {form.branding.logoUrl && (
                    <button
                      type="button"
                      onClick={() => updateSettings((s) => ({ ...s, branding: { ...s.branding, logoUrl: '' } }))}
                      className={btnSecondary}
                    >
                      Dùng logo mặc định
                    </button>
                  )}
                </div>
              </div>
              {uploading === 'logo' && <p role="status" className="text-xs font-semibold text-brand">Đang tải lên logo…</p>}
            </div>

            <div className="space-y-1">
              <label htmlFor="ts-wtitle" className="block text-sm font-semibold text-fg-secondary">Tiêu đề lời chào đầu trang</label>
              <input
                id="ts-wtitle"
                maxLength={120}
                value={form.branding.welcomeTitle}
                placeholder="Chào mừng đến với UMT Virtual Tour"
                onChange={(e) => updateSettings((s) => ({ ...s, branding: { ...s.branding, welcomeTitle: e.target.value } }))}
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ts-wdesc" className="block text-sm font-semibold text-fg-secondary">Nội dung lời chào</label>
              <textarea
                id="ts-wdesc"
                rows={3}
                maxLength={500}
                value={form.branding.welcomeDesc}
                placeholder="Giới thiệu ngắn gọn về không gian tham quan…"
                onChange={(e) => updateSettings((s) => ({ ...s, branding: { ...s.branding, welcomeDesc: e.target.value } }))}
                className={`${inputCls} resize-y`}
              />
            </div>

            <label className="flex min-h-touch cursor-pointer items-center gap-3 text-sm font-semibold text-fg">
              <input
                type="checkbox"
                checked={form.branding.showControlsHint}
                onChange={(e) => updateSettings((s) => ({ ...s, branding: { ...s.branding, showControlsHint: e.target.checked } }))}
                className="h-5 w-5 accent-primary"
              />
              Hiện bảng hướng dẫn điều khiển khi mới vào tour
            </label>
          </section>

          <section className="space-y-4 rounded-panel border border-line bg-surface p-5">
            <h2 className="text-lg font-extrabold text-fg">Nhạc nền & Đồ hoạ</h2>
            <div className="space-y-3 rounded-control border border-line bg-surface-muted p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-fg">Nhạc nền (.mp3, .ogg, .wav · tối đa 16 MB)</p>
                  <p className="truncate text-xs text-fg-muted">{form.audio.bgmUrl || 'Chưa gắn nhạc nền'}</p>
                </div>
                {form.audio.bgmUrl && (
                  <button
                    type="button"
                    onClick={() => updateSettings((s) => ({ ...s, audio: { ...s.audio, bgmUrl: '' } }))}
                    className={btnDanger}
                  >
                    Xoá nhạc
                  </button>
                )}
              </div>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/mpeg,audio/ogg,audio/wav,.mp3,.ogg,.wav"
                disabled={!!uploading}
                aria-label="Tải lên file nhạc nền"
                onChange={(e) => handleUploadAudio(e.target.files?.[0])}
                className="block text-sm text-fg-secondary"
              />
              {uploading === 'audio' && <p role="status" className="text-xs font-semibold text-brand">Đang tải lên âm thanh…</p>}
              {form.audio.bgmUrl && (
                <audio controls src={form.audio.bgmUrl} className="w-full" />
              )}
              <div className="space-y-1">
                <label htmlFor="ts-vol" className="flex justify-between text-sm font-semibold text-fg-secondary">
                  <span>Âm lượng nhạc nền</span>
                  <span>{Math.round(form.audio.volume * 100)}%</span>
                </label>
                <input
                  id="ts-vol"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={form.audio.volume}
                  onChange={(e) => updateSettings((s) => ({ ...s, audio: { ...s.audio, volume: Number(e.target.value) } }))}
                  className="w-full accent-primary"
                />
              </div>
              <label className="flex min-h-touch cursor-pointer items-center gap-3 text-sm font-semibold text-fg">
                <input
                  type="checkbox"
                  checked={form.audio.autoplay}
                  onChange={(e) => updateSettings((s) => ({ ...s, audio: { ...s.audio, autoplay: e.target.checked } }))}
                  className="h-5 w-5 accent-primary"
                />
                Tự động phát nhạc khi vào tour (nếu trình duyệt cho phép)
              </label>
            </div>

            <div className="space-y-3 rounded-control border border-line p-3">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-fg-muted">Hiệu năng đồ hoạ 3D</h3>
              <div className="space-y-1">
                <label htmlFor="ts-dpr" className="flex justify-between text-sm font-semibold text-fg-secondary">
                  <span>Giới hạn độ nét di động (maxDprMobile)</span>
                  <span>{form.graphics.maxDprMobile}×</span>
                </label>
                <input
                  id="ts-dpr"
                  type="range"
                  min={1}
                  max={2}
                  step={0.1}
                  value={form.graphics.maxDprMobile}
                  onChange={(e) => updateSettings((s) => ({ ...s, graphics: { ...s.graphics, maxDprMobile: round2(Number(e.target.value)) } }))}
                  className="w-full accent-primary"
                />
              </div>
              <label className="flex min-h-touch cursor-pointer items-center gap-3 text-sm font-semibold text-fg">
                <input
                  type="checkbox"
                  checked={form.graphics.shadowsEnabled}
                  onChange={(e) => updateSettings((s) => ({ ...s, graphics: { ...s.graphics, shadowsEnabled: e.target.checked } }))}
                  className="h-5 w-5 accent-primary"
                />
                Bật đổ bóng mềm 3D (tắt để tăng FPS trên máy yếu)
              </label>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: ÁNH SÁNG & MÔI TRƯỜNG 3D */}
      {tab === 'environment' && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <section className="space-y-4 rounded-panel border border-line bg-surface p-5">
            <h2 className="text-lg font-extrabold text-fg">Mẫu ánh sáng dựng sẵn</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.entries(ENV_PRESETS).map(([id, preset]) => {
                const active = form.environment.preset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`env-preset-${id}`}
                    aria-pressed={active}
                    onClick={() => updateSettings((s) => ({
                      ...s,
                      environment: {
                        preset: id,
                        exposure: preset.exposure,
                        sunIntensity: preset.sun,
                        hemiIntensity: preset.hemi,
                        sunColor: preset.sunColor.toUpperCase(),
                        skyTopColor: preset.skyTopColor.toUpperCase(),
                        skyBottomColor: preset.skyBottomColor.toUpperCase(),
                        fogColor: preset.fogColor.toUpperCase(),
                      },
                    }))}
                    className={`flex min-h-touch items-center justify-between rounded-control border px-4 py-2.5 text-left font-semibold transition-colors duration-fast ${focusRing} ${
                      active ? 'border-primary bg-primary-soft/15 text-primary-strong' : 'border-line bg-surface text-fg hover:bg-surface-hover'
                    }`}
                  >
                    <span>{preset.label}</span>
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span className="h-4 w-4 rounded-full border border-line" style={{ backgroundColor: preset.skyTopColor }} />
                      <span className="h-4 w-4 rounded-full border border-line" style={{ backgroundColor: preset.sunColor }} />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ['exposure', 'Độ phơi sáng', 0.4, 2.0, 0.05],
                ['sunIntensity', 'Cường độ nắng', 0, 5, 0.05],
                ['hemiIntensity', 'Ánh sáng môi trường', 0, 3, 0.05],
              ].map(([key, label, min, max, step]) => (
                <div key={key} className="space-y-1.5">
                  <label htmlFor={`ts-${key}`} className="block text-sm font-semibold text-fg-secondary">{label}</label>
                  <input
                    id={`ts-${key}`}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={form.environment[key]}
                    onChange={(e) => updateSettings((s) => ({
                      ...s,
                      environment: { ...s.environment, [key]: Number(e.target.value) },
                    }))}
                    className="w-full accent-primary"
                  />
                  <input
                    aria-label={`${label} (số)`}
                    type="number"
                    min={min}
                    max={max}
                    step={step}
                    value={form.environment[key]}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isFinite(n)) {
                        updateSettings((s) => ({ ...s, environment: { ...s.environment, [key]: clamp(n, min, max) } }));
                      }
                    }}
                    className={inputCls}
                  />
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['sunColor', 'Màu ánh nắng'],
                ['skyTopColor', 'Màu đỉnh bầu trời'],
                ['skyBottomColor', 'Màu chân trời'],
                ['fogColor', 'Màu sương mù'],
              ].map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <label htmlFor={`ts-${key}`} className="block text-sm font-semibold text-fg-secondary">{label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      aria-label={`Chọn ${label}`}
                      type="color"
                      value={HEX_COLOR_RE.test(form.environment[key]) ? form.environment[key] : '#FFFFFF'}
                      onChange={(e) => updateSettings((s) => ({
                        ...s,
                        environment: { ...s.environment, [key]: e.target.value.toUpperCase() },
                      }))}
                      className="h-touch w-12 shrink-0 cursor-pointer rounded-control border border-line bg-surface p-1"
                    />
                    <input
                      id={`ts-${key}`}
                      value={form.environment[key]}
                      maxLength={7}
                      onChange={(e) => updateSettings((s) => ({
                        ...s,
                        environment: { ...s.environment, [key]: e.target.value.toUpperCase() },
                      }))}
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3 rounded-panel border border-line bg-surface p-5">
            <h2 className="text-lg font-extrabold text-fg">Xem thử ánh sáng 3D</h2>
            <p className="text-xs text-fg-muted">Khung xem thử cập nhật trực tiếp theo độ phơi sáng, màu nắng, bầu trời và sương mù.</p>
            <EnvironmentPreview3D environment={form.environment} />
          </section>
        </div>
      )}

      {/* TAB 3: NHÂN VẬT & XUẤT PHÁT */}
      {tab === 'characters' && (
        <div className="space-y-5">
          <section className="space-y-4 rounded-panel border border-line bg-surface p-5">
            <h2 className="text-lg font-extrabold text-fg">Điểm xuất phát & Góc nhìn mặc định</h2>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-1">
                <label htmlFor="ts-sp-floor" className="block text-sm font-semibold text-fg-secondary">Tầng xuất phát</label>
                <select
                  id="ts-sp-floor"
                  value={form.spawn.floorId}
                  onChange={(e) => updateSettings((s) => ({ ...s, spawn: { ...s.spawn, floorId: e.target.value } }))}
                  className={inputCls}
                >
                  <option value="">Theo mặc định hệ thống</option>
                  {floors.map((f) => <option key={f.id} value={f.id}>{f.name} (mã {f.id})</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="ts-sp-room" className="block text-sm font-semibold text-fg-secondary">Phòng xuất phát</label>
                <select
                  id="ts-sp-room"
                  value={form.spawn.roomId}
                  onChange={(e) => updateSettings((s) => ({ ...s, spawn: { ...s.spawn, roomId: e.target.value } }))}
                  className={inputCls}
                >
                  <option value="">Lối vào chính của tầng</option>
                  {spawnRoomOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="ts-sp-yaw" className="block text-sm font-semibold text-fg-secondary">Hướng nhìn ban đầu (°)</label>
                <input
                  id="ts-sp-yaw"
                  type="number"
                  min={-360}
                  max={360}
                  value={form.spawn.yawDeg}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n)) updateSettings((s) => ({ ...s, spawn: { ...s.spawn, yawDeg: clamp(n, -360, 360) } }));
                  }}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ts-sp-view" className="block text-sm font-semibold text-fg-secondary">Góc nhìn mặc định</label>
                <select
                  id="ts-sp-view"
                  value={form.spawn.defaultViewMode}
                  onChange={(e) => updateSettings((s) => ({ ...s, spawn: { ...s.spawn, defaultViewMode: e.target.value } }))}
                  className={inputCls}
                >
                  <option value="third">Góc ba (nhân vật)</option>
                  <option value="first">Góc nhất (tầm mắt)</option>
                </select>
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-panel border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-fg">Danh sách nhân vật ({form.characters.length}/{MAX_CHARACTERS})</h2>
                <p className="text-xs text-fg-muted">Hỗ trợ .glb (tối đa 15.000 tam giác, 16 MB) hoặc dùng đường dẫn có sẵn trong /models/.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={glbInputRef}
                  type="file"
                  accept=".glb,model/gltf-binary"
                  disabled={!!uploading || form.characters.length >= MAX_CHARACTERS}
                  aria-label="Tải lên nhân vật GLB"
                  onChange={(e) => handleUploadCharacterGlb(e.target.files?.[0])}
                  className="text-sm text-fg-secondary"
                />
                <button
                  type="button"
                  disabled={form.characters.length >= MAX_CHARACTERS}
                  onClick={() => {
                    const id = nextUniqueId(form.characters, 'nhan-vat-');
                    updateSettings((s) => ({
                      ...s,
                      characters: [
                        ...s.characters,
                        { id, name: `Nhân vật ${id}`, description: '', url: '/models/mascot.glb', height: 1.8, rotationDeg: 0 },
                      ],
                    }));
                  }}
                  className={btnSecondary}
                >
                  Thêm nhân vật
                </button>
              </div>
            </div>
            {uploading === 'glb' && <p role="status" className="text-sm font-semibold text-brand">Đang kiểm tra tam giác và tải lên file .glb…</p>}

            <ul className="space-y-3">
              {form.characters.map((c, idx) => (
                <li key={c.id} className="grid gap-3 rounded-control border border-line p-4 md:grid-cols-6">
                  <div className="space-y-1">
                    <label htmlFor={`ch-name-${idx}`} className="block text-xs font-semibold text-fg-secondary">Tên nhân vật</label>
                    <input
                      id={`ch-name-${idx}`}
                      maxLength={80}
                      value={c.name}
                      onChange={(e) => updateSettings((s) => ({
                        ...s,
                        characters: s.characters.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)),
                      }))}
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label htmlFor={`ch-url-${idx}`} className="block text-xs font-semibold text-fg-secondary">Đường dẫn mô hình</label>
                    <input
                      id={`ch-url-${idx}`}
                      value={c.url}
                      onChange={(e) => updateSettings((s) => ({
                        ...s,
                        characters: s.characters.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)),
                      }))}
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={`ch-h-${idx}`} className="block text-xs font-semibold text-fg-secondary">Cao (0,5–3 m)</label>
                    <input
                      id={`ch-h-${idx}`}
                      type="number"
                      step={0.1}
                      min={0.5}
                      max={3.0}
                      value={c.height}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (Number.isFinite(n)) {
                          updateSettings((s) => ({
                            ...s,
                            characters: s.characters.map((x, i) => (i === idx ? { ...x, height: clamp(n, 0.5, 3.0) } : x)),
                          }));
                        }
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={`ch-rot-${idx}`} className="block text-xs font-semibold text-fg-secondary">Xoay mặt (°)</label>
                    <input
                      id={`ch-rot-${idx}`}
                      type="number"
                      min={-360}
                      max={360}
                      value={c.rotationDeg}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (Number.isFinite(n)) {
                          updateSettings((s) => ({
                            ...s,
                            characters: s.characters.map((x, i) => (i === idx ? { ...x, rotationDeg: clamp(n, -360, 360) } : x)),
                          }));
                        }
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-end justify-end">
                    <button
                      type="button"
                      disabled={form.characters.length <= 1}
                      onClick={() => updateSettings((s) => ({
                        ...s,
                        characters: s.characters.filter((_, i) => i !== idx),
                      }))}
                      className={btnDanger}
                    >
                      Xoá
                    </button>
                  </div>
                  <div className="space-y-1 md:col-span-6">
                    <label htmlFor={`ch-desc-${idx}`} className="block text-xs font-semibold text-fg-secondary">Mô tả ngắn</label>
                    <input
                      id={`ch-desc-${idx}`}
                      maxLength={300}
                      value={c.description}
                      onChange={(e) => updateSettings((s) => ({
                        ...s,
                        characters: s.characters.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)),
                      }))}
                      className={inputCls}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* TAB 4: HÀNH TRÌNH TỰ ĐỘNG */}
      {tab === 'waypoints' && (
        <section className="space-y-4 rounded-panel border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-fg">Điểm dừng hành trình tự động ({form.waypoints.length}/{MAX_WAYPOINTS})</h2>
              <p className="text-xs text-fg-muted">Khi người xem chọn “Hành trình gợi ý”, nhân vật sẽ tự di chuyển qua các trạm theo thứ tự từ trên xuống dưới.</p>
            </div>
            <button
              type="button"
              data-testid="add-waypoint"
              disabled={form.waypoints.length >= MAX_WAYPOINTS}
              onClick={() => {
                const id = nextUniqueId(form.waypoints, 'tram-');
                const defaultFloor = floors.find((f) => f.status === 'open')?.id ?? floors[0]?.id ?? doc.site.startFloor ?? '1';
                updateSettings((s) => ({
                  ...s,
                  waypoints: [
                    ...s.waypoints,
                    { id, label: `Điểm dừng ${s.waypoints.length + 1}`, floorId: defaultFloor, roomId: '', x: 0, z: 0, yawDeg: 0, dwellSec: 6, note: '' },
                  ],
                }));
              }}
              className={btnSecondary}
            >
              Thêm điểm dừng
            </button>
          </div>

          {form.waypoints.length === 0 ? (
            <p className="rounded-control border border-line bg-surface-muted p-4 text-sm text-fg-muted">
              Chưa có điểm dừng nào. Bấm “Thêm điểm dừng” để tạo hành trình tham quan tự động.
            </p>
          ) : (
            <ul className="space-y-3">
              {form.waypoints.map((w, idx) => {
                const floorRooms = doc.layout.floors[w.floorId]?.rooms ?? [];
                const updateWp = (patch) => updateSettings((s) => ({
                  ...s,
                  waypoints: s.waypoints.map((x, i) => (i === idx ? { ...x, ...patch } : x)),
                }));
                const moveWp = (delta) => updateSettings((s) => {
                  const next = [...s.waypoints];
                  const target = idx + delta;
                  if (target < 0 || target >= next.length) return s;
                  [next[idx], next[target]] = [next[target], next[idx]];
                  return { ...s, waypoints: next };
                });
                return (
                  <li key={w.id} className="space-y-3 rounded-control border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-brand">Trạm #{idx + 1} · {w.id}</span>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={idx === 0} onClick={() => moveWp(-1)} className={btnSecondary}>Lên</button>
                        <button type="button" disabled={idx === form.waypoints.length - 1} onClick={() => moveWp(1)} className={btnSecondary}>Xuống</button>
                        <button
                          type="button"
                          onClick={() => updateSettings((s) => ({
                            ...s,
                            waypoints: s.waypoints.filter((_, i) => i !== idx),
                          }))}
                          className={btnDanger}
                        >
                          Xoá
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-6">
                      <div className="space-y-1 md:col-span-2">
                        <label htmlFor={`wp-label-${idx}`} className="block text-xs font-semibold text-fg-secondary">Tên điểm dừng</label>
                        <input
                          id={`wp-label-${idx}`}
                          maxLength={120}
                          value={w.label}
                          onChange={(e) => updateWp({ label: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`wp-floor-${idx}`} className="block text-xs font-semibold text-fg-secondary">Tầng</label>
                        <select
                          id={`wp-floor-${idx}`}
                          value={w.floorId}
                          onChange={(e) => updateWp({ floorId: e.target.value })}
                          className={inputCls}
                        >
                          {floors.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.id})</option>)}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`wp-room-${idx}`} className="block text-xs font-semibold text-fg-secondary">Phòng (tuỳ chọn)</label>
                        <select
                          id={`wp-room-${idx}`}
                          value={w.roomId}
                          onChange={(e) => {
                            const rid = e.target.value;
                            const placed = floorRooms.find((r) => r.id === rid);
                            updateWp(placed ? { roomId: rid, x: placed.x, z: placed.z } : { roomId: rid });
                          }}
                          className={inputCls}
                        >
                          <option value="">(Theo toạ độ X, Z)</option>
                          {floorRooms.map((r) => <option key={r.id} value={r.id}>{r.id}</option>)}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`wp-x-${idx}`} className="block text-xs font-semibold text-fg-secondary">Toạ độ X (m)</label>
                        <input
                          id={`wp-x-${idx}`}
                          type="number"
                          step={0.5}
                          value={w.x}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (Number.isFinite(n)) updateWp({ x: clamp(n, -1000, 1000) });
                          }}
                          className={inputCls}
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`wp-z-${idx}`} className="block text-xs font-semibold text-fg-secondary">Toạ độ Z (m)</label>
                        <input
                          id={`wp-z-${idx}`}
                          type="number"
                          step={0.5}
                          value={w.z}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (Number.isFinite(n)) updateWp({ z: clamp(n, -1000, 1000) });
                          }}
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-6">
                      <div className="space-y-1">
                        <label htmlFor={`wp-yaw-${idx}`} className="block text-xs font-semibold text-fg-secondary">Góc nhìn (°)</label>
                        <input
                          id={`wp-yaw-${idx}`}
                          type="number"
                          min={-360}
                          max={360}
                          value={w.yawDeg}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (Number.isFinite(n)) updateWp({ yawDeg: clamp(n, -360, 360) });
                          }}
                          className={inputCls}
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`wp-dwell-${idx}`} className="block text-xs font-semibold text-fg-secondary">Dừng (2–30 giây)</label>
                        <input
                          id={`wp-dwell-${idx}`}
                          type="number"
                          min={2}
                          max={30}
                          value={w.dwellSec}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (Number.isFinite(n)) updateWp({ dwellSec: clamp(n, 2, 30) });
                          }}
                          className={inputCls}
                        />
                      </div>
                      <div className="space-y-1 md:col-span-4">
                        <label htmlFor={`wp-note-${idx}`} className="block text-xs font-semibold text-fg-secondary">Ghi chú thuyết minh</label>
                        <input
                          id={`wp-note-${idx}`}
                          maxLength={300}
                          value={w.note}
                          placeholder="Giới thiệu ngắn hiển thị khi ghé trạm…"
                          onChange={(e) => updateWp({ note: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </section>
  );
}
