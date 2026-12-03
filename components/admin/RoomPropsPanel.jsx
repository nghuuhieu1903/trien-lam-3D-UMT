'use client';

/*
 * MỤC "ĐẠO CỤ & VẬT LIỆU" CỦA MÀN "SỬA PHÒNG":
 * - Đặt & chỉnh sửa đạo cụ 3D (bục, tủ kính, quầy, ghế, chậu cây, vách ngăn, mô hình .glb)
 * - Kiểm tra ngân sách tam giác .glb ngay trên trình duyệt trước khi tải lên /api/assets
 * - Tuỳ chỉnh chất liệu sàn & màu trần (khi đang sửa phòng, không phải sảnh tầng).
 */

import React, { useEffect, useState } from 'react';
import { uploadBinaryAsset } from '@/lib/admin/api';
import { inspectGlbFile, MAX_PROP_TRIS } from '@/lib/admin/glbCheck';
import {
  addProp,
  CEILING_PALETTE,
  FLOOR_KINDS,
  FLOOR_PALETTE,
  moveProp,
  PROP_MATERIAL_OPTIONS,
  PROP_PALETTE,
  removeProp,
  rotateProp,
  setSurfaces,
  updateProp,
} from '@/lib/admin/roomEdit';
import { EXTRA_OVERRIDE_LIMITS } from '@/lib/data/schema';
import { LIMITS } from '@/lib/rooms/contract';
import { PROP_CATALOG, propDimensions } from '@/lib/rooms/props';
import { btnSecondary, focusRing, inputCls } from './ui';

const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

function PropLabelInput({ value, onChange }) {
  const [local, setLocal] = useState(value);
  return (
    <input
      id="prop-label"
      type="text"
      maxLength={80}
      value={local}
      placeholder="VD: Mô hình vệ tinh"
      onChange={(e) => {
        setLocal(e.target.value);
        onChange(e.target.value);
      }}
      className={inputCls}
    />
  );
}

export default function RoomPropsPanel({
  base,
  edit,
  shown,
  isShell,
  baseTris = 0,
  selectedProp,
  onSelectProp,
  onCommit,
  onFlash,
  planNode = null,
}) {
  const [glbTrisMap, setGlbTrisMap] = useState({});
  const [uploading, setUploading] = useState(false);
  const [glbError, setGlbError] = useState('');
  const [glbStatus, setGlbStatus] = useState('');

  const propsList = shown?.props ?? [];
  const selProp = selectedProp ? propsList.find((p) => p.id === selectedProp) ?? null : null;
  const selDef = selProp ? PROP_CATALOG[selProp.kind] : null;
  const surfaces = shown?.surfaces ?? null;

  useEffect(() => {
    setGlbError('');
    setGlbStatus('');
  }, [selectedProp]);

  // Nạp lại số tam giác thật của các file .glb đã lưu trước đó để tránh vượt ngân sách 40.000 tam giác giữa các phiên.
  useEffect(() => {
    const urls = Array.from(new Set(propsList.map((p) => p.modelUrl).filter((u) => u && glbTrisMap[u] === undefined)));
    if (urls.length === 0) return undefined;
    let cancelled = false;
    (async () => {
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (!res.ok || cancelled) continue;
          const blob = await res.blob();
          const info = await inspectGlbFile(blob, { baseTris: 0, otherPropsTris: 0, maxRoomTris: Infinity });
          if (!cancelled && typeof info.tris === 'number') {
            setGlbTrisMap((prev) => (prev[url] === info.tris ? prev : { ...prev, [url]: info.tris }));
          }
        } catch {
          // Bỏ qua nếu không tải được mô hình để kiểm đếm
        }
      }
    })();
    return () => { cancelled = true; };
  }, [propsList, glbTrisMap]);

  const pill = (on) =>
    `inline-flex min-h-touch items-center justify-center rounded-control border px-3 text-sm font-semibold transition-colors duration-fast ${focusRing} ${
      on ? 'border-brand bg-brand-subtle text-brand' : 'border-line-strong bg-surface text-fg hover:bg-surface-hover'
    }`;

  const pickSpawnSpot = () => {
    const cx = base.anchors?.hall?.x ?? base.anchors?.center?.x ?? 0;
    const cz = base.anchors?.hall?.z ?? base.anchors?.center?.z ?? 0;
    const existing = edit.props ?? [];
    const shownSize = shown?.size ?? base.size;
    const halfW = shownSize ? Math.max(0.5, shownSize.w / 2 - 0.8) : Infinity;
    const halfD = shownSize ? Math.max(0.5, shownSize.d / 2 - 0.8) : Infinity;
    const freeSpot = (x, z) => {
      if (Math.abs(x) > halfW || Math.abs(z) > halfD) return false;
      if (base.spawn && Math.hypot(x - base.spawn.x, z - base.spawn.z) < 1.35) return false;
      return !existing.some((p) => Math.hypot(p.x - x, p.z - z) < 0.85);
    };
    if (freeSpot(cx, cz)) return { x: cx, z: cz };
    for (let ring = 1; ring <= 4; ring++) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const nx = cx + Math.cos(a) * ring * 1.5;
        const nz = cz + Math.sin(a) * ring * 1.5;
        if (freeSpot(nx, nz)) return { x: nx, z: nz };
      }
    }
    return { x: cx, z: cz };
  };

  const handleAddProp = (kind) => {
    const r = addProp(base, edit, kind, pickSpawnSpot());
    if (r.error) {
      onFlash?.(r.error);
      return;
    }
    onCommit(r.edit);
    onSelectProp(r.id);
  };

  const handleGlbChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selProp) return;
    setGlbError('');
    setGlbStatus('Đang kiểm tra tam giác mô hình…');
    setUploading(true);
    try {
      const otherPropsTris = (edit.props ?? [])
        .filter((p) => p.id !== selProp.id)
        .reduce((sum, p) => sum + (p.modelUrl && glbTrisMap[p.modelUrl] ? glbTrisMap[p.modelUrl] : 200), 0);

      const check = await inspectGlbFile(file, {
        baseTris,
        otherPropsTris,
        maxRoomTris: LIMITS.maxTriangles,
      });
      if (!check.ok) {
        setGlbStatus('');
        setGlbError(check.error);
        return;
      }

      setGlbStatus(`Đạt ngân sách (${check.tris} tam giác). Đang tải lên…`);
      const res = await uploadBinaryAsset(file);
      setGlbTrisMap((prev) => ({ ...prev, [res.url]: check.tris }));
      onCommit(updateProp(edit, selProp.id, { modelUrl: res.url }));
      setGlbStatus(`Đã tải lên mô hình (${check.tris} tam giác).`);
    } catch (err) {
      setGlbStatus('');
      setGlbError(err?.message || 'Không tải lên được file .glb.');
    } finally {
      setUploading(false);
    }
  };

  const defaultScale = selProp?.kind === 'glb-model' ? 1.6 : 0.75;
  const currentScale = typeof selProp?.scale === 'number' ? selProp.scale : defaultScale;
  const selDims = selProp ? propDimensions(selProp) : null;
  const customBlockEntries = Object.entries(PROP_CATALOG).filter(([, def]) => def.isCustomBlock);
  const presetPropEntries = Object.entries(PROP_CATALOG).filter(([, def]) => !def.isCustomBlock);

  return (
    <div className="min-w-0 space-y-4" role="tabpanel" aria-label={isShell ? 'Đạo cụ 3D' : 'Đạo cụ & Vật liệu'} data-testid="room-props-panel">
      <section className="space-y-3 rounded-panel border border-line bg-surface p-3" data-testid="props-catalog">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-extrabold text-fg">Thêm khối 3D & đạo cụ</h2>
          <span className="text-sm text-fg-muted">
            {propsList.length}/{EXTRA_OVERRIDE_LIMITS.props} đạo cụ
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-fg-muted">Khối hình học 3D tự chọn</p>
          <div className="flex flex-wrap gap-2">
            {customBlockEntries.map(([kind, def]) => (
              <button
                key={kind}
                type="button"
                data-testid={`add-prop-${kind}`}
                disabled={propsList.length >= EXTRA_OVERRIDE_LIMITS.props}
                onClick={() => handleAddProp(kind)}
                className={btnSecondary}
              >
                + {def.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 border-t border-line pt-2">
          <p className="text-xs font-bold uppercase tracking-wider text-fg-muted">Đạo cụ mẫu & Mô hình .glb</p>
          <div className="flex flex-wrap gap-2">
            {presetPropEntries.map(([kind, def]) => (
              <button
                key={kind}
                type="button"
                data-testid={`add-prop-${kind}`}
                disabled={propsList.length >= EXTRA_OVERRIDE_LIMITS.props}
                onClick={() => handleAddProp(kind)}
                className={btnSecondary}
              >
                + {def.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {planNode}

      <p className="text-sm text-fg-muted">
        Kéo đạo cụ trên sơ đồ để dời (giữ Alt: không bám lưới 0,05 m) · mũi tên dời 0,05 m (Shift: 0,25 m) · R xoay 45° · Delete xoá.
      </p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <section className="space-y-2 rounded-panel border border-line bg-surface p-3">
          <h3 className="font-extrabold text-fg">Đạo cụ đã đặt ({propsList.length})</h3>
          {propsList.length === 0 ? (
            <p className="text-sm text-fg-muted">Chưa có đạo cụ nào. Chọn nút phía trên để thêm.</p>
          ) : (
            <ul className="max-h-60 space-y-1 overflow-y-auto" data-testid="prop-list">
              {propsList.map((p) => {
                const def = PROP_CATALOG[p.kind];
                const isSel = selProp?.id === p.id;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      data-prop-item={p.id}
                      aria-pressed={isSel}
                      onClick={() => onSelectProp(p.id)}
                      className={`flex min-h-touch w-full items-center justify-between gap-2 rounded-control px-2 py-1 text-left text-sm transition-colors duration-fast ${focusRing} ${
                        isSel ? 'bg-brand-subtle font-bold text-brand' : 'text-fg hover:bg-surface-hover'
                      }`}
                    >
                      <span className="truncate">{p.label || def?.label || p.kind}</span>
                      <span className="shrink-0 text-xs text-fg-muted">{p.id}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="space-y-3 rounded-panel border border-line bg-surface p-3" data-testid="prop-inspector">
          {!selProp ? (
            <p className="text-sm text-fg-muted">Chọn một đạo cụ trên sơ đồ hoặc danh sách bên cạnh để tuỳ chỉnh.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-fg">
                    {selDef?.label ?? selProp.kind} ({selProp.id})
                  </h3>
                  <p className="text-xs text-fg-muted">
                    x {fmt(selProp.x)} m · z {fmt(selProp.z)} m · xoay {selProp.rot || 0}°
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="remove-prop"
                  onClick={() => {
                    onCommit(removeProp(edit, selProp.id));
                    onSelectProp(null);
                  }}
                  className={btnSecondary}
                >
                  Xoá đạo cụ
                </button>
              </div>

              <div className="space-y-1">
                <label htmlFor="prop-label" className="block text-sm font-semibold text-fg">
                  Nhãn hiển thị (tối đa 80 ký tự)
                </label>
                <PropLabelInput
                  key={selProp.id}
                  value={selProp.label ?? ''}
                  onChange={(val) => onCommit(updateProp(edit, selProp.id, { label: val }))}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label htmlFor="prop-pos-x" className="block text-xs font-semibold text-fg-secondary">
                    Toạ độ X (m)
                  </label>
                  <input
                    id="prop-pos-x"
                    type="number"
                    step={0.05}
                    value={selProp.x ?? 0}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCommit(moveProp(base, edit, selProp.id, { x: v }, { free: true }));
                    }}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="prop-pos-z" className="block text-xs font-semibold text-fg-secondary">
                    Toạ độ Z (m)
                  </label>
                  <input
                    id="prop-pos-z"
                    type="number"
                    step={0.05}
                    value={selProp.z ?? 0}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCommit(moveProp(base, edit, selProp.id, { z: v }, { free: true }));
                    }}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="prop-pos-y" className="block text-xs font-semibold text-fg-secondary">
                    Độ cao cách sàn Y (m)
                  </label>
                  <input
                    id="prop-pos-y"
                    type="number"
                    min={0}
                    max={6}
                    step={0.1}
                    value={selDims?.y ?? 0}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        const clamped = Math.min(6, Math.max(0, v));
                        onCommit(updateProp(edit, selProp.id, { y: clamped === 0 ? null : clamped }));
                      }
                    }}
                    className={inputCls}
                  />
                </div>
              </div>

              {selDef?.isCustomBlock ? (
                <div className="space-y-3 rounded-control border border-line bg-surface-muted p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-fg">
                      Kích thước khối ({fmt(selDims.w)} × {fmt(selDims.d)} × {fmt(selDims.h)} m)
                    </span>
                    {(selProp.w !== undefined || selProp.d !== undefined || selProp.h !== undefined) && (
                      <button
                        type="button"
                        onClick={() => onCommit(updateProp(edit, selProp.id, { w: null, d: null, h: null }))}
                        className="text-xs font-semibold text-brand underline"
                      >
                        Về cỡ mặc định
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label htmlFor="prop-dim-w" className="block text-xs font-semibold text-fg">
                        Rộng W (m)
                      </label>
                      <input
                        aria-label="Thanh kéo Rộng W"
                        type="range"
                        min={0.2}
                        max={20}
                        step={0.1}
                        value={selDims.w}
                        onChange={(e) => onCommit(updateProp(edit, selProp.id, { w: Number(e.target.value) }))}
                        className="w-full accent-brand"
                      />
                      <input
                        id="prop-dim-w"
                        type="number"
                        min={0.2}
                        max={20}
                        step={0.05}
                        value={selDims.w}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            onCommit(updateProp(edit, selProp.id, { w: Math.min(20, Math.max(0.2, v)) }));
                          }
                        }}
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="prop-dim-d" className="block text-xs font-semibold text-fg">
                        Sâu D (m)
                      </label>
                      <input
                        aria-label="Thanh kéo Sâu D"
                        type="range"
                        min={0.2}
                        max={20}
                        step={0.1}
                        value={selDims.d}
                        onChange={(e) => onCommit(updateProp(edit, selProp.id, { d: Number(e.target.value) }))}
                        className="w-full accent-brand"
                      />
                      <input
                        id="prop-dim-d"
                        type="number"
                        min={0.2}
                        max={20}
                        step={0.05}
                        value={selDims.d}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            onCommit(updateProp(edit, selProp.id, { d: Math.min(20, Math.max(0.2, v)) }));
                          }
                        }}
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="prop-dim-h" className="block text-xs font-semibold text-fg">
                        Cao H (m)
                      </label>
                      <input
                        aria-label="Thanh kéo Cao H"
                        type="range"
                        min={0.1}
                        max={8}
                        step={0.1}
                        value={selDims.h}
                        onChange={(e) => onCommit(updateProp(edit, selProp.id, { h: Number(e.target.value) }))}
                        className="w-full accent-brand"
                      />
                      <input
                        id="prop-dim-h"
                        type="number"
                        min={0.1}
                        max={8}
                        step={0.05}
                        value={selDims.h}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            onCommit(updateProp(edit, selProp.id, { h: Math.min(8, Math.max(0.1, v)) }));
                          }
                        }}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div role="group" aria-label="Chất liệu khối" className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-sm font-semibold text-fg">Chất liệu:</span>
                    {PROP_MATERIAL_OPTIONS.map((m) => {
                      const activeMat = selProp.material ?? selDef.defaultMaterial ?? 'wallPaint';
                      return (
                        <button
                          key={m.kind}
                          type="button"
                          data-prop-material={m.kind}
                          aria-pressed={activeMat === m.kind}
                          onClick={() => onCommit(updateProp(edit, selProp.id, { material: m.kind }))}
                          className={pill(activeMat === m.kind)}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <span className="block text-sm font-semibold text-fg">Góc xoay ({selProp.rot || 0}°)</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => onCommit(rotateProp(edit, selProp.id, -45))} className={btnSecondary} aria-label="Xoay trái 45 độ">
                      -45°
                    </button>
                    <button type="button" onClick={() => onCommit(rotateProp(edit, selProp.id, 45))} className={btnSecondary} aria-label="Xoay phải 45 độ">
                      +45°
                    </button>
                    <input
                      aria-label="Góc xoay (độ)"
                      type="number"
                      min={-360}
                      max={360}
                      step={15}
                      value={selProp.rot ?? 0}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= -360 && v <= 360) {
                          onCommit(updateProp(edit, selProp.id, { rot: v }));
                        }
                      }}
                      className={`${inputCls} w-24`}
                    />
                  </div>
                </div>

                {!selDef?.isCustomBlock && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="prop-scale" className="text-sm font-semibold text-fg">
                        Kích thước ({fmt(currentScale)})
                      </label>
                      {selProp.scale !== undefined && (
                        <button
                          type="button"
                          onClick={() => onCommit(updateProp(edit, selProp.id, { scale: null }))}
                          className="text-xs font-semibold text-brand underline"
                        >
                          Mặc định
                        </button>
                      )}
                    </div>
                    <input
                      id="prop-scale"
                      type="range"
                      min={0.3}
                      max={4}
                      step={0.05}
                      value={currentScale}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) onCommit(updateProp(edit, selProp.id, { scale: v }));
                      }}
                      className="min-h-touch w-full accent-brand"
                    />
                  </div>
                )}
              </div>

              <label className="flex min-h-touch cursor-pointer items-center gap-2.5 text-sm text-fg">
                <input
                  id="prop-collidable"
                  type="checkbox"
                  checked={selProp.collidable !== false}
                  onChange={(e) =>
                    onCommit(updateProp(edit, selProp.id, { collidable: e.target.checked ? null : false }))
                  }
                  className={`h-4 w-4 rounded-control accent-brand ${focusRing}`}
                />
                <span className="font-semibold">Chặn lối đi (va chạm)</span>
                {(selDims?.y ?? 0) >= 1.8 && (
                  <span className="text-xs text-fg-muted">(đang treo ≥ 1,8 m trên đầu nên khách tự đi xuyên bên dưới)</span>
                )}
              </label>

              <div role="group" aria-label="Màu đạo cụ" className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-fg">Màu:</span>
                <button
                  type="button"
                  aria-pressed={!selProp.color}
                  onClick={() => onCommit(updateProp(edit, selProp.id, { color: null }))}
                  className={pill(!selProp.color)}
                >
                  Mặc định
                </button>
                {PROP_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    aria-label={c.label}
                    aria-pressed={selProp.color === c.hex}
                    onClick={() => onCommit(updateProp(edit, selProp.id, { color: c.hex }))}
                    className={`h-touch w-touch rounded-control border-2 ${selProp.color === c.hex ? 'border-primary' : 'border-line-strong'} ${focusRing}`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Chọn màu tuỳ ý"
                  title="Chọn màu tuỳ ý"
                  value={selProp.color ?? PROP_CATALOG[selProp.kind]?.defaultColor ?? PROP_PALETTE[0].hex}
                  onChange={(e) => onCommit(updateProp(edit, selProp.id, { color: e.target.value.toUpperCase() }))}
                  className={`h-touch w-touch cursor-pointer rounded-control border border-line-strong bg-surface p-0.5 ${focusRing}`}
                />
              </div>

              {selDef?.supportsModel && (
                <div className="space-y-2 rounded-control border border-line bg-surface-muted p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="prop-glb-input" className="text-sm font-semibold text-fg">
                      Mô hình 3D (.glb · tối đa {MAX_PROP_TRIS} tam giác, 16 MB)
                    </label>
                    {selProp.modelUrl && (
                      <button
                        type="button"
                        onClick={() => onCommit(updateProp(edit, selProp.id, { modelUrl: null }))}
                        className="text-xs font-semibold text-primary-strong underline"
                      >
                        Gỡ mô hình
                      </button>
                    )}
                  </div>
                  <input
                    id="prop-glb-input"
                    data-testid="prop-glb-input"
                    type="file"
                    accept=".glb,model/gltf-binary"
                    disabled={uploading}
                    onChange={handleGlbChange}
                    className={`block min-h-touch w-full text-sm text-fg-secondary file:mr-3 file:min-h-touch file:rounded-control file:border file:border-line-strong file:bg-surface file:px-4 file:font-semibold file:text-fg hover:file:bg-surface-hover ${focusRing}`}
                  />
                  {selProp.modelUrl && (
                    <p className="truncate text-xs text-fg-secondary" data-testid="prop-model-url">
                      Đang gắn: {selProp.modelUrl}
                    </p>
                  )}
                  {glbStatus && (
                    <p role="status" className="text-xs font-semibold text-brand" data-testid="prop-glb-status">
                      {glbStatus}
                    </p>
                  )}
                  {glbError && (
                    <p role="alert" className="text-xs font-semibold text-primary-strong" data-testid="prop-glb-error">
                      {glbError}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {!isShell && (
        <section className="space-y-3 rounded-panel border border-line bg-surface p-3" data-testid="surfaces-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-extrabold text-fg">Chất liệu Sàn & Trần</h2>
            {surfaces && (
              <button
                type="button"
                onClick={() => onCommit(setSurfaces(edit, null))}
                className="text-sm font-semibold text-brand underline"
              >
                Khôi phục sàn & trần mặc định
              </button>
            )}
          </div>

          <div role="group" aria-label="Loại vật liệu sàn" className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-fg">Vật liệu sàn:</span>
            <button
              type="button"
              aria-pressed={!surfaces?.floorKind}
              onClick={() => onCommit(setSurfaces(edit, { floorKind: null }))}
              className={pill(!surfaces?.floorKind)}
            >
              Như thiết kế
            </button>
            {FLOOR_KINDS.map((fk) => (
              <button
                key={fk.kind}
                type="button"
                data-floor-kind={fk.kind}
                aria-pressed={surfaces?.floorKind === fk.kind}
                onClick={() => onCommit(setSurfaces(edit, { floorKind: fk.kind }))}
                className={pill(surfaces?.floorKind === fk.kind)}
              >
                {fk.label}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Màu sàn" className="flex flex-wrap items-center gap-2" data-testid="floor-colors">
            <span className="text-sm font-semibold text-fg">Màu sàn:</span>
            <button
              type="button"
              aria-pressed={!surfaces?.floorColor}
              onClick={() => onCommit(setSurfaces(edit, { floorColor: null }))}
              className={pill(!surfaces?.floorColor)}
            >
              Như thiết kế
            </button>
            {FLOOR_PALETTE.map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.label}
                aria-label={`Màu sàn ${c.label}`}
                aria-pressed={surfaces?.floorColor === c.hex}
                onClick={() => onCommit(setSurfaces(edit, { floorColor: c.hex }))}
                className={`h-touch w-touch rounded-control border-2 ${surfaces?.floorColor === c.hex ? 'border-primary' : 'border-line-strong'} ${focusRing}`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <div role="group" aria-label="Màu trần" className="flex flex-wrap items-center gap-2" data-testid="ceiling-colors">
            <span className="text-sm font-semibold text-fg">Màu trần:</span>
            <button
              type="button"
              aria-pressed={!surfaces?.ceilingColor}
              onClick={() => onCommit(setSurfaces(edit, { ceilingColor: null }))}
              className={pill(!surfaces?.ceilingColor)}
            >
              Như thiết kế
            </button>
            {CEILING_PALETTE.map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.label}
                aria-label={`Màu trần ${c.label}`}
                aria-pressed={surfaces?.ceilingColor === c.hex}
                onClick={() => onCommit(setSurfaces(edit, { ceilingColor: c.hex }))}
                className={`h-touch w-touch rounded-control border-2 ${surfaces?.ceilingColor === c.hex ? 'border-primary' : 'border-line-strong'} ${focusRing}`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
