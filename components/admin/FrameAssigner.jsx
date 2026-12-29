'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getDraft, getPublic, publish, saveDraft, saveExhibits, updateImage, uploadImage } from '@/lib/admin/api';
import { isDirty, toImageForm } from '@/lib/admin/dirty';
import { pieceLoadKey, switchLosesEdits } from '@/lib/admin/pieceLoad';
import { framePlanShapes, nearestFrame, stripEmptyPieces } from '@/lib/admin/framePlan';
import {
  rankFramesForImage,
  recommendSpots,
  sizeForImage,
  snapDraggedFrame,
} from '@/lib/admin/frameRecommend';
import { ImageError, prepareImage } from '@/lib/admin/resizeImage';
import { aspectRatioStatus } from '@/lib/admin/frameCrop';
import { FOLDER_ALL, FOLDER_UNFILED, buildFolderTree, matchesFolder } from '@/lib/admin/imageFolders';
import {
  addExplicitFrame,
  addFrame,
  editFromMeta,
  editMeta,
  isWallFrame,
  moveItem,
  overrideFromEdit,
  removeItem,
  rotateExplicit,
  ROOM_NAMES,
} from '@/lib/admin/roomEdit';
import { safeExternalUrl } from '@/lib/data/schema';
import { applyOverride, loadPiece, roomUrl, shellUrl } from '@/lib/rooms/loader';
import ConfirmDialog from './ConfirmDialog';
import FrameCropModal from './FrameCropModal';
import ImageConfigFields from './ImageConfigFields';
import { btnDanger, btnPrimary, btnSecondary, focusRing, inputCls } from './ui';

const FILTER_THRESHOLD = 30;
const DRAG_TYPE = 'application/x-umt-image';
const thumb = (id) => `/uploads/${id}-512.webp`;
const round2 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;
const baseName = (name) => name.replace(/\.[^.]+$/, '');

export function svgPointToPlanPos(pt) {
  if (
    !pt ||
    typeof pt.x !== 'number' ||
    !Number.isFinite(pt.x) ||
    typeof pt.y !== 'number' ||
    !Number.isFinite(pt.y)
  ) {
    return null;
  }
  return { x: pt.x, z: pt.y };
}

function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}
const samePieces = (a, b) => JSON.stringify(sortKeys(stripEmptyPieces(a))) === JSON.stringify(sortKeys(stripEmptyPieces(b)));
const sameOverrides = (a, b) => JSON.stringify(sortKeys(a ?? null)) === JSON.stringify(sortKeys(b ?? null));
const acceptsImage = (e) => e.dataTransfer.types.includes(DRAG_TYPE);

function Plan({
  plan,
  entries,
  images,
  selected,
  recommendations,
  showRecommendations,
  highlightFrames,
  onSelect,
  onDropImage,
  onDragFrame,
  onDragFrameEnd,
  onSelectSpot,
  onDropOnSpot,
}) {
  const { outline, centre, frames, doors, polygon } = plan;
  const svgRef = useRef(null);
  const [box, setBox] = useState({ w: 600, h: 600 });
  const dragRef = useRef(null);
  const justDraggedRef = useRef(false);

  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setBox((b) => (b.w === r.width && b.h === r.height ? b : { w: r.width, h: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const big = Math.max(outline.w, outline.d, 1);
  const ppm0 = Math.max(1, Math.min(box.w, box.h) / big);
  const unit = 1 / ppm0;
  const margin = Math.max(big * 0.03, 30 * unit);
  const vbW = outline.w + margin * 2;
  const vbH = outline.d + margin * 2;
  const ppm = Math.min(box.w / vbW, box.h / vbH);
  const px = 1 / ppm;
  const side = 28 * px;
  const hit = 44 * px;
  const vb = [centre.x - outline.w / 2 - margin, centre.z - outline.d / 2 - margin, vbW, vbH];
  const sw = px;
  const order = frames.map((f, i) => ({ f, i })).sort((p, q) => (p.f.id === selected) - (q.f.id === selected));

  const toPlanCoords = (e) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return svgPointToPlanPos(pt.matrixTransform(m.inverse()));
  };

  const frameAt = (e) => {
    const pos = toPlanCoords(e);
    if (!pos) return null;
    return nearestFrame(frames, pos.x, pos.z, hit / 2);
  };

  const spotAt = (e) => {
    const pos = toPlanCoords(e);
    if (!pos || !recommendations?.length) return null;
    return nearestFrame(recommendations, pos.x, pos.z, hit / 2);
  };

  const finishPointer = (e, frameId, cancelled = false) => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    if (e?.currentTarget?.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const targetId = frameId ?? d.frameId;
    if (d.dragging) {
      if (!cancelled) justDraggedRef.current = true;
      onDragFrameEnd?.(targetId);
      if (targetId) onSelect(targetId);
    } else if (!cancelled && targetId) {
      onSelect(targetId);
    }
  };

  const handlePointerDown = (e, frameId) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation?.();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      frameId,
      startX: e.clientX,
      startY: e.clientY,
      dragging: false,
    };
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    if (e.buttons === 0) {
      finishPointer(e, d.frameId, true);
      return;
    }
    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    if (!d.dragging && dist >= 4) {
      d.dragging = true;
    }
    if (d.dragging) {
      const pos = toPlanCoords(e);
      if (pos) onDragFrame(d.frameId, pos, e);
    }
  };

  const handlePointerUp = (e, frameId) => {
    finishPointer(e, frameId, false);
  };

  const handlePointerCancel = (e, frameId) => {
    finishPointer(e, frameId, true);
  };

  return (
    <svg
      ref={svgRef}
      onPointerDownCapture={() => {
        justDraggedRef.current = false;
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => handlePointerUp(e, null)}
      onPointerCancel={(e) => handlePointerCancel(e, null)}
      onClickCapture={(e) => {
        if (justDraggedRef.current) {
          justDraggedRef.current = false;
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      onClick={(e) => {
        if (justDraggedRef.current) {
          justDraggedRef.current = false;
          return;
        }
        const s = spotAt(e);
        if (s && showRecommendations) {
          onSelectSpot(s);
          return;
        }
        const f = frameAt(e);
        if (f) onSelect(f.id);
      }}
      onDragOver={(e) => {
        if (acceptsImage(e) && (frameAt(e) || spotAt(e))) e.preventDefault();
      }}
      onDrop={(e) => {
        const id = e.dataTransfer.getData(DRAG_TYPE);
        if (!id) return;
        const s = spotAt(e);
        if (s && showRecommendations) {
          e.preventDefault();
          onDropOnSpot(s, id);
          return;
        }
        const f = frameAt(e);
        if (f) {
          e.preventDefault();
          onDropImage(f.id, id);
        }
      }}
      viewBox={vb.join(' ')}
      role="group"
      aria-label="Sơ đồ khung ảnh nhìn từ trên xuống, phía Bắc ở trên"
      className="h-auto max-h-[70vh] w-full touch-none select-none rounded-card border border-line bg-surface-muted"
      data-testid="frame-plan"
    >
      {polygon ? (
        <polygon points={polygon.map((p) => p.join(',')).join(' ')} className="fill-surface stroke-line-strong" strokeWidth={sw * 2} />
      ) : (
        <rect x={centre.x - outline.w / 2} y={centre.z - outline.d / 2} width={outline.w} height={outline.d} className="fill-surface stroke-line-strong" strokeWidth={sw * 2} />
      )}
      {doors.map((d, i) => {
        const horiz = d.wall === 'N' || d.wall === 'S';
        const half = d.width / 2;
        return (
          <line key={i} x1={d.x - (horiz ? half : 0)} x2={d.x + (horiz ? half : 0)} y1={d.z - (horiz ? 0 : half)} y2={d.z + (horiz ? 0 : half)} className="stroke-accent" strokeWidth={sw * 4} />
        );
      })}

      {/* Hiển thị gợi ý chỗ treo thông minh */}
      {showRecommendations &&
        recommendations.map((spot) => {
          const s = side * 0.85;
          const rad = ((spot.rot || 0) * Math.PI) / 180;
          const nx = -Math.sin(rad);
          const nz = Math.cos(rad);
          return (
            <g
              key={spot.slotId}
              role="button"
              tabIndex={0}
              aria-label={`Vị trí gợi ý: ${spot.reason}`}
              className="cursor-pointer transition-transform duration-fast hover:scale-110"
              onClick={(e) => {
                e.stopPropagation();
                onSelectSpot(spot);
              }}
              onDragOver={(e) => {
                if (acceptsImage(e)) e.preventDefault();
              }}
              onDrop={(e) => {
                const imgId = e.dataTransfer.getData(DRAG_TYPE);
                if (imgId) {
                  e.preventDefault();
                  e.stopPropagation();
                  onDropOnSpot(spot, imgId);
                }
              }}
            >
              <rect
                x={spot.x - s / 2}
                y={spot.z - s / 2}
                width={s}
                height={s}
                rx={spot.kind === 'standee' ? s / 2 : s * 0.2}
                strokeWidth={sw * 2}
                strokeDasharray={`${sw * 4} ${sw * 3}`}
                className="fill-sky/30 stroke-accent"
              />
              <line
                x1={spot.x}
                y1={spot.z}
                x2={spot.x + nx * s * 0.65}
                y2={spot.z + nz * s * 0.65}
                strokeWidth={sw * 2}
                className="stroke-accent"
                strokeLinecap="round"
              />
              <text x={spot.x} y={spot.z} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.65} fontWeight="700" className="fill-accent">
                +
              </text>
            </g>
          );
        })}

      {/* Danh sách khung ảnh */}
      {order.map(({ f, i }) => {
        const entry = entries[f.id];
        const has = !!(entry && images[entry.imageId]);
        const isSel = selected === f.id;
        const isBestMatch = highlightFrames?.has(f.id);
        const s = side;
        const label = `Khung ${i + 1}, ${f.id}${f.kind === 'standee' ? ', standee' : ''}${has ? ', đã có ảnh' : ', trống'}`;
        const rad = ((f.rot || 0) * Math.PI) / 180;
        const nx = -Math.sin(rad);
        const nz = Math.cos(rad);

        return (
          <g
            key={f.id}
            role="button"
            tabIndex={0}
            aria-label={label}
            aria-pressed={isSel}
            data-frame-id={f.id}
            className="group cursor-move outline-none"
            onPointerDown={(e) => handlePointerDown(e, f.id)}
            onPointerUp={(e) => handlePointerUp(e, f.id)}
            onPointerCancel={(e) => handlePointerCancel(e, f.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(f.id);
              }
            }}
          >
            <rect
              aria-hidden="true"
              x={f.x - hit / 2}
              y={f.z - hit / 2}
              width={hit}
              height={hit}
              rx={sw * 6}
              strokeWidth={sw * 3}
              strokeDasharray={`${sw * 6} ${sw * 4}`}
              className="fill-none stroke-brand opacity-0 group-focus-visible:opacity-100"
            />
            {isBestMatch && (
              <rect
                x={f.x - (s * 1.3) / 2}
                y={f.z - (s * 1.3) / 2}
                width={s * 1.3}
                height={s * 1.3}
                rx={f.kind === 'standee' ? (s * 1.3) / 2 : s * 0.25}
                strokeWidth={sw * 2.5}
                strokeDasharray={`${sw * 4} ${sw * 3}`}
                className="fill-none stroke-brand animate-pulse"
              />
            )}
            <rect
              x={f.x - s / 2}
              y={f.z - s / 2}
              width={s}
              height={s}
              rx={f.kind === 'standee' ? s / 2 : s * 0.15}
              strokeWidth={isSel ? sw * 3.5 : isBestMatch ? sw * 2.5 : sw * 1.5}
              className={`${has ? 'fill-success' : 'fill-surface'} ${isSel ? 'stroke-brand' : isBestMatch ? 'stroke-brand' : 'stroke-line-strong'}`}
            />
            {/* Vạch nhỏ chỉ hướng mặt tranh */}
            <line
              x1={f.x}
              y1={f.z}
              x2={f.x + nx * s * 0.65}
              y2={f.z + nz * s * 0.65}
              strokeWidth={sw * 2.5}
              className={isSel ? 'stroke-brand' : 'stroke-accent'}
              strokeLinecap="round"
            />
            <text
              x={f.x}
              y={f.z}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={s * (i + 1 >= 10 ? 0.4 : 0.5)}
              fontWeight="700"
              className={has ? 'fill-success-foreground' : 'fill-fg'}
            >
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Preview({
  frame,
  image,
  imageId,
  entry,
  isTempPreview = false,
  onFocus,
  onOpenCrop,
  onAssignPreview,
  onClearPreview,
}) {
  const frameW = frame.w > 0 ? frame.w : 1;
  const frameH = frame.h > 0 ? frame.h : 1;
  const aspect = frameW / frameH;
  const hasImage = Boolean(image && imageId);
  const fx = isTempPreview ? 0.5 : (entry?.focusX ?? 0.5);
  const fy = isTempPreview ? 0.5 : (entry?.focusY ?? 0.5);
  const ratio = hasImage ? aspectRatioStatus(image.w, image.h, frameW, frameH) : null;

  const setFrom = (e) => {
    if (!hasImage || isTempPreview || !onFocus) return;
    const r = e.currentTarget.getBoundingClientRect();
    onFocus(round2((e.clientX - r.left) / r.width), round2((e.clientY - r.top) / r.height));
  };
  const onKey = (e) => {
    if (!hasImage || isTempPreview || !onFocus) return;
    const step = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
    if (!step) return;
    e.preventDefault();
    onFocus(round2(fx + step[0]), round2(fy + step[1]));
  };

  return (
    <div className="space-y-3 rounded-card border border-line bg-surface-muted p-4" data-testid="frame-preview-box">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-fg-muted">
          <span className="rounded-control border border-line bg-surface px-2 py-0.5 text-fg">
            {frameW.toFixed(2)}m × {frameH.toFixed(2)}m · Tỉ lệ {aspect.toFixed(2)}:1
          </span>
          {isTempPreview && (
            <span className="rounded-control border border-brand bg-brand-subtle px-2 py-0.5 font-bold text-brand">
              Đang xem thử trước khi gắn
            </span>
          )}
          {ratio && (
            <span
              className={`rounded-control border px-2 py-0.5 font-semibold ${
                ratio.severity === 'ok'
                  ? 'border-success/40 bg-success/10 text-success'
                  : 'border-warning bg-warning-soft text-warning-foreground'
              }`}
            >
              {ratio.label}
            </span>
          )}
        </div>
        {hasImage && onOpenCrop && (
          <button
            type="button"
            onClick={() => onOpenCrop(imageId, image)}
            data-testid="open-crop-btn"
            className={`${btnSecondary} px-3 py-1.5 text-xs`}
          >
            ✂ Cắt ghép vừa tỉ lệ
          </button>
        )}
      </div>

      {/* Mô phỏng khung tranh thật trên tường / standee */}
      <div className="flex flex-col items-center justify-center rounded-control border border-dashed border-line-strong bg-canvas p-4">
        <div className="rounded-control border-4 border-line-strong bg-surface p-1 shadow-md">
          {hasImage ? (
            <div
              role={!isTempPreview ? 'button' : undefined}
              tabIndex={!isTempPreview ? 0 : undefined}
              aria-label={
                isTempPreview
                  ? 'Xem trước ảnh thử trong khung'
                  : 'Xem trước khung. Bấm vào ảnh hoặc dùng phím mũi tên để chọn điểm giữ lại'
              }
              onClick={setFrom}
              onKeyDown={onKey}
              data-testid="frame-preview"
              style={{
                aspectRatio: String(aspect),
                width: aspect >= 1 ? 'min(100%, 340px)' : `${Math.round(Math.min(260, 260 * aspect))}px`,
              }}
              className={`relative max-h-72 overflow-hidden rounded-control bg-surface-muted ${!isTempPreview ? `cursor-crosshair ${focusRing}` : ''}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumb(imageId)}
                alt=""
                draggable={false}
                className="h-full w-full object-cover"
                style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
              />
              {!isTempPreview && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary-foreground bg-primary"
                  style={{ left: `${fx * 100}%`, top: `${fy * 100}%` }}
                />
              )}
            </div>
          ) : (
            <div
              data-testid="frame-preview-empty"
              style={{
                aspectRatio: String(aspect),
                width: aspect >= 1 ? 'min(100%, 300px)' : `${Math.round(Math.min(240, 240 * aspect))}px`,
              }}
              className="flex max-h-64 flex-col items-center justify-center gap-1 rounded-control bg-surface-muted p-4 text-center"
            >
              <span className="text-xs font-extrabold uppercase tracking-wider text-fg-muted">
                {frame.kind === 'standee' ? 'Standee trống' : 'Khung tranh trống'}
              </span>
              <span className="text-[11px] text-fg-subtle">
                Bấm “Xem thử” hoặc chọn ảnh bên dưới để xem trước trong khung này
              </span>
            </div>
          )}
        </div>
        {frame.kind === 'standee' && (
          <div aria-hidden="true" className="mt-1 h-2 w-24 rounded-full bg-line-strong" />
        )}
      </div>

      {hasImage ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
          <span>
            {isTempPreview
              ? `Ảnh xem thử: ${image.title || 'Chưa có tiêu đề'}${image.w && image.h ? ` (${image.w} × ${image.h} px)` : ''}`
              : `Điểm giữ lại: ${Math.round(fx * 100)}% ngang, ${Math.round(fy * 100)}% dọc${image.title ? ` · ${image.title}` : ''}`}
          </span>
          {isTempPreview && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={onAssignPreview} className={`${btnPrimary} px-3 py-1.5 text-xs`}>
                Gắn ảnh này vào khung
              </button>
              <button type="button" onClick={onClearPreview} className={`${btnSecondary} px-3 py-1.5 text-xs`}>
                Đóng xem thử
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-fg-muted">
          Đây là tỉ lệ thực tế của khung trong không gian 3D. Khi chọn ảnh, bạn có thể xem trước và cắt ghép cho vừa khít khung.
        </p>
      )}
    </div>
  );
}

export default function FrameAssigner({ onDirtyChange }) {
  const [boot, setBoot] = useState(null); // { site, layout, images }
  const [loadError, setLoadError] = useState('');
  const [frames, setFrames] = useState({}); // exhibits.frames
  const [saved, setSaved] = useState({});
  const [revision, setRevision] = useState(0);
  const [floorId, setFloorId] = useState('');
  const [sel, setSel] = useState('shell');
  const [loadedPiece, setLoadedPiece] = useState({ status: 'loading', baseMeta: null });
  const [editState, setEditState] = useState(null);
  const [initialOverride, setInitialOverride] = useState(null);
  const [selFrame, setSelFrame] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [metaForm, setMetaForm] = useState(() => toImageForm(null));
  const [metaError, setMetaError] = useState('');
  const [metaSaved, setMetaSaved] = useState(false);
  const [loadTick, setLoadTick] = useState(0);
  const [manualShowRec, setManualShowRec] = useState(false);
  const [draggingImage, setDraggingImage] = useState(null);
  const [draggingFrameId, setDraggingFrameId] = useState(null);
  const [previewPickId, setPreviewPickId] = useState('');
  const [hoverPickId, setHoverPickId] = useState('');
  const [cropTarget, setCropTarget] = useState(null); // { frame, imageId, image }
  const [pickerFolder, setPickerFolder] = useState(FOLDER_ALL);

  const frameDirty = useMemo(() => !samePieces(frames, saved), [frames, saved]);
  const isShell = sel === 'shell';

  const layoutFrameDirty = useMemo(() => {
    if (!loadedPiece.baseMeta || !editState) return false;
    const curOv = overrideFromEdit(loadedPiece.baseMeta, editState, { shell: isShell });
    return !sameOverrides(curOv?.frames, initialOverride?.frames);
  }, [loadedPiece.baseMeta, editState, initialOverride, isShell]);

  const load = useCallback(async () => {
    try {
      const [draft, pub] = await Promise.all([getDraft(), getPublic()]);
      const fr = pub.exhibits?.frames ?? {};
      setBoot({ site: draft.site, layout: draft.layout, images: pub.images?.items ?? {} });
      setFrames(fr);
      setSaved(fr);
      setRevision(pub.exhibits?.revision ?? 0);
      setFloorId((cur) => (draft.site?.floors?.some((f) => f.id === cur) ? cur : draft.site?.floors?.[0]?.id ?? ''));
      setLoadError('');
      setError(null);
      setNotice('');
      setLoadTick((t) => t + 1);
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const floors = boot?.site?.floors ?? [];
  const floor = floors.find((f) => f.id === floorId);
  const rooms = boot?.layout?.floors?.[floorId]?.rooms ?? [];
  const pieceKey = sel === 'shell' ? `shell-${floorId}` : sel;

  // Chỉ nạp lại khi đổi tầng/mảnh hoặc override ĐÃ LƯU của mảnh đổi; upload ảnh / lưu chú thích
  // (đổi boot.images) không được xoá chỉnh sửa khung chưa lưu. Đọc boot mới nhất qua ref.
  const bootRef = useRef(boot);
  bootRef.current = boot;
  const loadKey = boot ? pieceLoadKey({ floorId, sel, layout: boot.layout, isShell }) : '';

  useEffect(() => {
    const curBoot = bootRef.current;
    const curFloor = curBoot?.site?.floors?.find((f) => f.id === floorId);
    if (!curFloor) return undefined;
    let cancelled = false;
    setLoadedPiece({ status: 'loading', baseMeta: null });
    setSelFrame(null);
    setSearch('');
    setFilter('all');
    const url = sel === 'shell' ? shellUrl(curFloor.shell || curFloor.id) : roomUrl(sel);
    const opts = sel === 'shell' ? { isShell: true } : { expectedId: sel };
    const override = sel === 'shell' ? curBoot?.layout?.shellOverrides?.[floorId] : curBoot?.layout?.roomOverrides?.[sel];
    setInitialOverride(override ?? null);

    loadPiece(url, opts).then((loaded) => {
      if (cancelled) return;
      if (loaded.ok) {
        setLoadedPiece({ status: 'ok', baseMeta: loaded.meta });
        setEditState(editFromMeta(loaded.meta, override));
      } else {
        setLoadedPiece({ status: 'error', baseMeta: null, errors: loaded.errors });
        setEditState(null);
      }
    });
    return () => { cancelled = true; };
  }, [loadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const effectiveMeta = useMemo(() => {
    if (loadedPiece.status !== 'ok' || !loadedPiece.baseMeta || !editState) return null;
    return editMeta(loadedPiece.baseMeta, editState);
  }, [loadedPiece, editState]);

  const plan = useMemo(() => (effectiveMeta ? framePlanShapes(effectiveMeta) : null), [effectiveMeta]);
  const entries = frames[pieceKey] ?? {};
  const images = boot?.images ?? {};
  const imagesRef = useRef(images);
  imagesRef.current = images;
  const imageList = useMemo(
    () => Object.entries(images).sort((a, b) => String(b[1].createdAt).localeCompare(String(a[1].createdAt))),
    [images],
  );
  const folderTree = useMemo(
    () => buildFolderTree(boot?.site, boot?.layout, ROOM_NAMES),
    [boot?.site, boot?.layout],
  );
  const pickerImages = useMemo(
    () => imageList.filter(([id, img]) => matchesFolder(pickerFolder, id, img, { frames })),
    [imageList, pickerFolder, frames],
  );

  const list = plan ? plan.frames.map((f, i) => ({ ...f, n: i + 1 })) : [];
  const current = list.find((f) => f.id === selFrame);
  const curEntry = current ? entries[current.id] : null;
  const curImageId = curEntry?.imageId ?? '';
  const curImage = curImageId ? images[curImageId] : null;
  const metaDirty = Boolean(curEntry && curImage && isDirty(metaForm, curImage));
  const dirty = frameDirty || metaDirty || layoutFrameDirty;

  useEffect(() => {
    const img = curImageId ? imagesRef.current[curImageId] : null;
    setMetaForm(toImageForm(img));
    setMetaError('');
    setMetaSaved(false);
    setUploadError('');
    setPreviewPickId('');
    setHoverPickId('');
    setCropTarget(null);
  }, [selFrame, curImageId, loadTick]);

  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const patchEntry = (frameId, entry) => {
    setNotice('');
    setFrames((all) => {
      const mine = { ...(all[pieceKey] ?? {}) };
      if (entry) mine[frameId] = entry;
      else delete mine[frameId];
      return { ...all, [pieceKey]: mine };
    });
  };

  const assign = (frameId, imageId) => {
    const old = entries[frameId];
    patchEntry(frameId, { imageId, focusX: old?.focusX ?? 0.5, focusY: old?.focusY ?? 0.5 });
    setSelFrame(frameId);
  };

  const guard = (action) => (dirty ? setPending(() => action) : action());
  const guardSwitch = (action) => (switchLosesEdits({ metaDirty, layoutFrameDirty }) ? setPending(() => action) : action());
  const guardMeta = (action) => (metaDirty ? setPending(() => action) : action());
  const cancelPending = useCallback(() => setPending(null), []);
  const selectFrame = (id) => { if (id !== selFrame) guardMeta(() => setSelFrame(id)); };
  const assignGuarded = (frameId, imageId) => {
    if (frameId === selFrame && curEntry?.imageId === imageId) return;
    guardMeta(() => assign(frameId, imageId));
  };

  // ------------------------------------------------------------------ Gợi ý & Kéo khung
  const shellScale = floor?.shellScale ?? 1;
  const scaledRooms = useMemo(
    () => rooms.map((r) => ({ ...r, x: r.x / shellScale, z: r.z / shellScale, w: (r.w || 10) / shellScale, d: (r.d || 10) / shellScale })),
    [rooms, shellScale],
  );

  const recommendations = useMemo(() => {
    if (!effectiveMeta) return [];
    return recommendSpots(effectiveMeta, {
      isShell,
      rooms: scaledRooms,
      elevators: floor?.elevators ?? [],
      colliders: floor?.obstacles ?? [],
      image: draggingImage,
    });
  }, [effectiveMeta, isShell, scaledRooms, floor, draggingImage]);

  const highlightFrames = useMemo(() => {
    if (!plan?.frames || !draggingImage) return new Set();
    return rankFramesForImage(plan.frames, entries, draggingImage);
  }, [plan?.frames, entries, draggingImage]);

  const showRec = manualShowRec || Boolean(draggingImage) || Boolean(draggingFrameId);

  const handleDragFrame = (frameId, pos, e) => {
    if (!loadedPiece.baseMeta || !editState) return;
    setDraggingFrameId(frameId);
    const next = snapDraggedFrame(loadedPiece.baseMeta, editState, frameId, pos, {
      isShell,
      free: Boolean(e?.altKey),
    });
    setEditState(next);
  };

  const handleDragFrameEnd = () => {
    setDraggingFrameId(null);
  };

  const handleSelectSpot = (spot) => {
    if (!loadedPiece.baseMeta || !editState) return;
    if (selFrame) {
      // Dời khung đang chọn tới vị trí gợi ý
      setEditState((prev) => {
        const nextFrames = (prev?.frames || []).map((f) => {
          if (f.id !== selFrame) return f;
          if (spot.kind === 'wall' && !isShell) {
            const next = { ...f, wall: spot.wall, offset: spot.offset, w: spot.w, h: spot.h, y: spot.y };
            delete next.x;
            delete next.z;
            return next;
          }
          return {
            ...f,
            kind: spot.kind,
            x: spot.x,
            z: spot.z,
            rot: spot.rot,
            w: spot.w,
            h: spot.h,
            y: spot.y,
          };
        });
        return { ...prev, frames: nextFrames };
      });
    } else {
      // Thêm khung mới tại vị trí gợi ý
      let nextId = `khung${(editState.frames?.length || 0) + 1}`;
      let counter = 1;
      const ids = new Set((editState.frames || []).map((x) => x.id));
      while (ids.has(nextId)) {
        counter++;
        nextId = `khung${counter}`;
      }
      let newFrame;
      if (spot.kind === 'wall' && !isShell) {
        newFrame = { id: nextId, kind: 'wall', wall: spot.wall, offset: spot.offset, w: spot.w, h: spot.h, y: spot.y };
      } else {
        newFrame = { id: nextId, kind: spot.kind, x: spot.x, z: spot.z, rot: spot.rot, w: spot.w, h: spot.h, y: spot.y };
      }
      setEditState((prev) => ({ ...prev, frames: [...(prev?.frames || []), newFrame] }));
      setSelFrame(nextId);
    }
  };

  const handleDropOnSpot = (spot, imgId) => {
    if (!loadedPiece.baseMeta || !editState) return;
    const img = images[imgId];
    const dim = sizeForImage(img, spot.kind, isShell);
    let nextId = `khung${(editState.frames?.length || 0) + 1}`;
    let counter = 1;
    const ids = new Set((editState.frames || []).map((x) => x.id));
    while (ids.has(nextId)) {
      counter++;
      nextId = `khung${counter}`;
    }
    let newFrame;
    if (spot.kind === 'wall' && !isShell) {
      newFrame = { id: nextId, kind: 'wall', wall: spot.wall, offset: spot.offset, w: dim.w, h: dim.h, y: dim.y };
    } else {
      newFrame = { id: nextId, kind: spot.kind, x: spot.x, z: spot.z, rot: spot.rot, w: dim.w, h: dim.h, y: dim.y };
    }
    setEditState((prev) => ({ ...prev, frames: [...(prev?.frames || []), newFrame] }));
    assign(nextId, imgId);
  };

  const handleAddWallFrame = () => {
    if (!loadedPiece.baseMeta || !editState) return;
    const spot = recommendations.find((s) => s.kind === 'wall');
    if (spot) {
      handleSelectSpot(spot);
    } else if (!isShell) {
      const res = addFrame(loadedPiece.baseMeta, editState, 'N');
      if (res.edit) {
        setEditState(res.edit);
        setSelFrame(res.id);
      }
    } else {
      const res = addExplicitFrame(editState, { x: 0, z: 0 });
      if (res.edit) {
        setEditState(res.edit);
        setSelFrame(res.id);
      }
    }
  };

  const handleAddStandee = () => {
    if (!loadedPiece.baseMeta || !editState) return;
    const spot = recommendations.find((s) => s.kind === 'standee');
    if (spot) {
      handleSelectSpot(spot);
    } else {
      let nextId = `st${(editState.frames?.length || 0) + 1}`;
      let counter = 1;
      const ids = new Set((editState.frames || []).map((x) => x.id));
      while (ids.has(nextId)) {
        counter++;
        nextId = `st${counter}`;
      }
      const newFrame = { id: nextId, kind: 'standee', x: 0, z: 0, rot: 0, w: 0.8, h: 2.0, y: 1.3 };
      setEditState((prev) => ({ ...prev, frames: [...(prev?.frames || []), newFrame] }));
      setSelFrame(nextId);
    }
  };

  const rawCurrent = current ? editState?.frames?.find((f) => f.id === current.id) ?? null : null;
  const canRotateCurrent = Boolean(rawCurrent && (isShell || !isWallFrame(rawCurrent)));

  const handleRotateCurrent = () => {
    if (!current || !editState || !canRotateCurrent) return;
    const next = rotateExplicit(editState, current.id, 45);
    setEditState(next);
  };

  const handleResizeCurrent = (w, h) => {
    if (!current || !editState) return;
    setEditState((prev) => {
      const raw = prev?.frames?.find((f) => f.id === current.id);
      if (!raw) return prev;
      if (!isShell && isWallFrame(raw) && loadedPiece.baseMeta) {
        return moveItem(loadedPiece.baseMeta, prev, 'frame', current.id, { w, h }, { free: true });
      }
      return {
        ...prev,
        frames: prev.frames.map((f) => (f.id === current.id ? { ...f, w, h } : f)),
      };
    });
  };

  const handleDeleteCurrent = () => {
    if (!current || !editState || (editState.frames?.length || 0) <= 1) return;
    const res = removeItem(editState, 'frame', current.id);
    if (res.edit) {
      setEditState(res.edit);
      patchEntry(current.id, null);
      setSelFrame(null);
    }
  };

  async function saveMeta() {
    if (!curEntry?.imageId || !curImage) return true;
    const linkTrim = metaForm.link.trim();
    if (linkTrim && !safeExternalUrl(linkTrim)) {
      setMetaError('Liên kết phải bắt đầu bằng https:// hoặc http://');
      return false;
    }
    setMetaError('');
    try {
      const { image: next } = await updateImage(curEntry.imageId, { ...metaForm, link: linkTrim });
      setBoot((b) => (b ? { ...b, images: { ...b.images, [curEntry.imageId]: next } } : b));
      setMetaForm(toImageForm(next));
      setMetaSaved(true);
      return true;
    } catch (e) {
      setMetaError(e.message);
      return false;
    }
  }

  async function uploadToFrame(frameId, file) {
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const { large, small, w, h } = await prepareImage(file);
      const res = await uploadImage({ large, small, meta: { title: baseName(file.name), folder: pieceKey, w, h } });
      setBoot((b) => (b ? { ...b, images: { ...b.images, [res.imageId]: res.image } } : b));
      assign(frameId, res.imageId);
    } catch (e) {
      setUploadError(e instanceof ImageError || e.status ? e.message : `File ${file.name}: ${e.message}`);
    } finally {
      setUploading(false);
    }
  }

  async function applyCroppedToFrame({ large, small, w, h, sourceImage }) {
    if (!cropTarget?.frame) return;
    const targetFrameId = cropTarget.frame.id;
    setUploading(true);
    setUploadError('');
    try {
      const baseTitle = (sourceImage?.title || 'Ảnh trưng bày').trim();
      const title = baseTitle.includes('(đã cắt)') ? baseTitle : `${baseTitle} (đã cắt)`;
      const meta = {
        title: title.slice(0, 120),
        caption: sourceImage?.caption || '',
        author: sourceImage?.author || '',
        year: sourceImage?.year || '',
        link: sourceImage?.link || '',
        folder: pieceKey,
        w,
        h,
      };
      const res = await uploadImage({ large, small, meta });
      setBoot((b) => (b ? { ...b, images: { ...b.images, [res.imageId]: res.image } } : b));
      patchEntry(targetFrameId, { imageId: res.imageId, focusX: 0.5, focusY: 0.5 });
      setPreviewPickId('');
      setHoverPickId('');
      setCropTarget(null);
      setNotice('Đã cắt ghép ảnh vừa tỉ lệ và gắn vào khung. Nhớ bấm "Lưu" để xuất bản lên tour.');
    } catch (e) {
      setUploadError(e instanceof ImageError || e.status ? e.message : `Không thể lưu ảnh đã cắt: ${e.message}`);
      throw e;
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    setNotice('');
    try {
      if (metaDirty) {
        const ok = await saveMeta();
        if (!ok) {
          setBusy(false);
          return;
        }
      }

      if (layoutFrameDirty && loadedPiece.baseMeta && editState) {
        const latestDraft = await getDraft();
        const ov = overrideFromEdit(loadedPiece.baseMeta, editState, { shell: isShell });
        const nextLayout = { ...(latestDraft.layout || boot.layout) };
        if (isShell) {
          const map = { ...(nextLayout.shellOverrides || {}) };
          if (ov && Object.keys(ov).length) map[floorId] = ov;
          else delete map[floorId];
          if (Object.keys(map).length) nextLayout.shellOverrides = map;
          else delete nextLayout.shellOverrides;
        } else {
          const map = { ...(nextLayout.roomOverrides || {}) };
          if (ov && Object.keys(ov).length) map[sel] = ov;
          else delete map[sel];
          if (Object.keys(map).length) nextLayout.roomOverrides = map;
          else delete nextLayout.roomOverrides;
        }
        const savedDraft = await saveDraft({
          revision: latestDraft.revision ?? 0,
          site: latestDraft.site ?? boot.site,
          layout: nextLayout,
        });
        await publish(savedDraft.revision);
        setBoot((b) => (b ? { ...b, site: latestDraft.site ?? b.site, layout: nextLayout } : b));
        setInitialOverride(ov ?? null);
      }

      if (frameDirty) {
        const clean = stripEmptyPieces(frames);
        const res = await saveExhibits({ revision, frames: clean });
        setRevision(res.revision);
        setFrames(clean);
        setSaved(clean);
      }

      setNotice('Đã lưu. Ảnh đã hiện trong tour.');
    } catch (e) {
      setError({ message: e.message, conflict: e.status === 409 });
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <section>
        <p role="alert" className="font-semibold text-warning-foreground">{loadError}</p>
        <button type="button" onClick={load} className={`${btnSecondary} mt-3`}>Thử lại</button>
      </section>
    );
  }
  if (!boot) return <p role="status" className="text-fg-muted">Đang tải…</p>;

  const showFilter = list.length > FILTER_THRESHOLD || list.some((f) => f.kind === 'standee');
  const q = search.trim().toLowerCase();
  const visible = list.filter((f) => {
    const kindOk = filter === 'all' || (filter === 'standee' ? f.kind === 'standee' : f.kind !== 'standee');
    return kindOk && (!q || String(f.n) === q || f.id.toLowerCase().includes(q));
  });
  const label = 'block text-sm font-semibold text-fg';
  const changeMetaField = (k, value) => {
    setMetaSaved(false);
    setMetaError('');
    setMetaForm((f) => ({ ...f, [k]: value }));
  };

  return (
    <section aria-label="Treo ảnh" className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <label htmlFor="asg-floor" className={label}>Tầng</label>
          <select id="asg-floor" value={floorId} onChange={(e) => { const v = e.target.value; guardSwitch(() => { setFloorId(v); setSel('shell'); }); }} className={inputCls}>
            {floors.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="asg-piece" className={label}>Khu vực</label>
          <select id="asg-piece" value={sel} onChange={(e) => { const v = e.target.value; guardSwitch(() => setSel(v)); }} className={inputCls}>
            <option value="shell">Sảnh</option>
            {rooms.map((r) => <option key={r.id} value={r.id}>{ROOM_NAMES[r.id] ? `${ROOM_NAMES[r.id]} (${r.id})` : r.id}</option>)}
          </select>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {dirty && <span className="text-sm font-semibold text-fg-muted">Có thay đổi chưa lưu</span>}
          <button type="button" onClick={save} disabled={busy || !dirty} className={btnPrimary}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-control border border-warning bg-warning-soft p-3">
          <p className="font-semibold text-warning-foreground">{error.message}</p>
          {error.conflict && <button type="button" onClick={() => guard(load)} className={btnSecondary}>Tải lại</button>}
        </div>
      )}
      {notice && <p role="status" className="font-semibold text-brand">{notice}</p>}

      {loadedPiece.status === 'loading' && <p role="status" className="text-fg-muted">Đang tải khu vực…</p>}
      {loadedPiece.status === 'error' && (
        <div role="alert" className="space-y-1 rounded-control border border-warning bg-warning-soft p-3 text-warning-foreground">
          <p className="font-semibold">Không đọc được khu vực này, nên chưa vẽ được sơ đồ.</p>
          <ul className="list-disc pl-5 text-sm">{loadedPiece.errors?.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
      )}

      {plan && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-4">
            {/* Thanh công cụ thao tác sơ đồ & Gợi ý thông minh */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface p-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddWallFrame}
                  className="rounded-control border border-line bg-surface-muted px-2.5 py-1 text-xs font-bold text-fg hover:bg-surface-hover"
                >
                  + Khung tường
                </button>
                <button
                  type="button"
                  onClick={handleAddStandee}
                  className="rounded-control border border-line bg-surface-muted px-2.5 py-1 text-xs font-bold text-fg hover:bg-surface-hover"
                >
                  + Standee
                </button>
                <button
                  type="button"
                  onClick={() => setManualShowRec((v) => !v)}
                  className={`rounded-control border px-2.5 py-1 text-xs font-bold transition-colors ${
                    showRec ? 'border-brand bg-brand-subtle text-brand' : 'border-line bg-surface-muted text-fg hover:bg-surface-hover'
                  }`}
                >
                  {showRec ? '✓ Đang hiện gợi ý' : '💡 Gợi ý chỗ treo'}
                </button>
              </div>

              {current && (
                <div className="flex flex-wrap items-center gap-2">
                  {canRotateCurrent && (
                    <button
                      type="button"
                      onClick={handleRotateCurrent}
                      title="Xoay khung 45 độ"
                      className="rounded-control border border-line bg-surface-muted px-2 py-1 text-xs font-semibold text-fg hover:bg-surface-hover"
                    >
                      ⟳ Xoay 45°
                    </button>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleResizeCurrent(1.6, 1.1)}
                      className={`rounded-control border px-2 py-1 text-xs ${current.w === 1.6 && current.h === 1.1 ? 'border-success/50 bg-success/20 text-success font-bold' : 'border-line text-fg hover:bg-surface-hover'}`}
                    >
                      1.6×1.1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResizeCurrent(1.2, 1.2)}
                      className={`rounded-control border px-2 py-1 text-xs ${current.w === 1.2 && current.h === 1.2 ? 'border-success/50 bg-success/20 text-success font-bold' : 'border-line text-fg hover:bg-surface-hover'}`}
                    >
                      1.2×1.2
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResizeCurrent(1.0, 1.4)}
                      className={`rounded-control border px-2 py-1 text-xs ${current.w === 1.0 && current.h === 1.4 ? 'border-success/50 bg-success/20 text-success font-bold' : 'border-line text-fg hover:bg-surface-hover'}`}
                    >
                      1.0×1.4
                    </button>
                  </div>
                  {(editState?.frames?.length || 0) > 1 && (
                    <button
                      type="button"
                      onClick={handleDeleteCurrent}
                      className="rounded-control border border-line px-2 py-1 text-xs font-semibold text-warning-foreground hover:bg-surface-hover"
                    >
                      Xoá khung
                    </button>
                  )}
                </div>
              )}
            </div>

            <Plan
              plan={plan}
              entries={entries}
              images={images}
              selected={selFrame}
              recommendations={recommendations}
              showRecommendations={showRec}
              highlightFrames={highlightFrames}
              onSelect={selectFrame}
              onDropImage={assignGuarded}
              onDragFrame={handleDragFrame}
              onDragFrameEnd={handleDragFrameEnd}
              onSelectSpot={handleSelectSpot}
              onDropOnSpot={handleDropOnSpot}
            />

            {/* Dải "Kéo ảnh nhanh từ kho" */}
            <div className="space-y-2 rounded-panel border border-line bg-surface p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-fg">Kéo ảnh nhanh từ kho vào sơ đồ</h3>
                <span className="text-xs text-fg-muted">Nắm kéo ảnh thả vào ô số hoặc ô gợi ý +</span>
              </div>
              {imageList.length === 0 ? (
                <p className="text-xs text-fg-muted">Kho chưa có ảnh.</p>
              ) : (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {imageList.slice(0, 12).map(([id, img]) => (
                    <div
                      key={id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(DRAG_TYPE, id);
                        e.dataTransfer.effectAllowed = 'copy';
                        setDraggingImage(img);
                      }}
                      onDragEnd={() => {
                        setDraggingImage(null);
                        setDraggingFrameId(null);
                      }}
                      className="group flex w-20 shrink-0 cursor-grab flex-col items-center rounded-control border border-line bg-surface-muted p-1 transition-colors hover:border-brand active:cursor-grabbing"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumb(id)} alt="" draggable={false} className="h-12 w-12 rounded-control object-cover" />
                      <span className="mt-1 block w-full truncate text-center text-[10px] font-semibold text-fg">
                        {img.title || 'Ảnh'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {current ? (
              <div className="space-y-4 rounded-panel border border-line p-4" data-testid="frame-detail">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold text-fg">
                    Khung {current.n} ({current.id}){current.kind === 'standee' ? ' · Standee' : ''}
                  </h2>
                  <label className={`${btnSecondary} cursor-pointer ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
                    <span>{uploading ? 'Đang tải ảnh lên…' : 'Tải ảnh mới lên khung này'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      data-testid="frame-upload-input"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) guardMeta(() => uploadToFrame(current.id, file));
                      }}
                    />
                  </label>
                </div>
                {uploadError && <p role="alert" className="text-sm font-semibold text-warning-foreground">{uploadError}</p>}
                {(() => {
                  const activePreviewId = previewPickId || hoverPickId || '';
                  const isTempPreview = Boolean(activePreviewId && images[activePreviewId] && activePreviewId !== curImageId);
                  const shownImageId = isTempPreview ? activePreviewId : (curImage ? curImageId : '');
                  const shownImage = shownImageId ? images[shownImageId] : null;
                  return (
                    <Preview
                      frame={current}
                      image={shownImage}
                      imageId={shownImageId}
                      entry={curEntry}
                      isTempPreview={isTempPreview}
                      onFocus={(x, y) => patchEntry(current.id, { ...curEntry, focusX: x, focusY: y })}
                      onOpenCrop={(imgId, imgObj) => setCropTarget({ frame: current, imageId: imgId, image: imgObj })}
                      onAssignPreview={() => {
                        const targetId = activePreviewId;
                        setPreviewPickId('');
                        setHoverPickId('');
                        if (targetId) assignGuarded(current.id, targetId);
                      }}
                      onClearPreview={() => {
                        setPreviewPickId('');
                        setHoverPickId('');
                      }}
                    />
                  );
                })()}
                {curEntry && curImage && (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => guardMeta(() => patchEntry(current.id, null))} className={btnDanger}>Gỡ ảnh</button>
                    </div>

                    <div className="space-y-4 rounded-panel border border-line bg-surface-muted p-4" data-testid="frame-meta-form">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-fg">Thông tin hiển thị trên Popup</h3>
                        {metaDirty && <span className="text-xs font-semibold text-warning-foreground">Chưa lưu thông tin</span>}
                      </div>
                      <ImageConfigFields
                        idPrefix="asg-meta"
                        form={metaForm}
                        onChangeField={changeMetaField}
                        imageId={curEntry.imageId}
                        showThumb={false}
                        showLivePreview
                      />
                      {metaError && <p role="alert" className="text-sm font-semibold text-warning-foreground">{metaError}</p>}
                      {metaSaved && <p role="status" className="text-sm font-semibold text-brand">Đã lưu thông tin popup.</p>}
                      <button type="button" onClick={save} disabled={busy || !dirty} className={btnSecondary}>
                        {busy ? 'Đang lưu…' : 'Lưu cấu hình & khung treo'}
                      </button>
                    </div>
                  </>
                )}
                {curEntry && !curImage && (
                  <div className="space-y-2">
                    <p className="text-fg-muted">Ảnh của khung này đã bị xoá khỏi kho, nên khung đang trống.</p>
                    <button type="button" onClick={() => patchEntry(current.id, null)} className={btnDanger}>Gỡ ảnh</button>
                  </div>
                )}
                {!curEntry && <p className="text-fg-muted">Khung đang trống. Bấm tải ảnh mới ở trên, rê chuột / bấm “Xem thử” ảnh bên dưới để xem trước trong khung, hoặc kéo ảnh thả vào sơ đồ.</p>}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-fg">Chọn ảnh từ kho</h3>
                    {imageList.length > 0 && (
                      <select
                        aria-label="Lọc kho ảnh theo thư mục phòng"
                        data-testid="picker-folder-filter"
                        value={pickerFolder}
                        onChange={(e) => setPickerFolder(e.target.value)}
                        className={`${inputCls} w-auto max-w-[260px] py-1.5 text-sm`}
                      >
                        <option value={FOLDER_ALL}>Tất cả kho ảnh ({imageList.length})</option>
                        <option value={pieceKey}>
                          Thư mục hiện tại ({sel === 'shell' ? `Sảnh – ${floor?.name || `Tầng ${floorId}`}` : (ROOM_NAMES[sel] || sel)})
                        </option>
                        <option value={FOLDER_UNFILED}>Chưa phân loại</option>
                        {folderTree.map((fl) => (
                          <optgroup key={fl.floorId} label={fl.floorName}>
                            {fl.folders.map((fo) => (
                              <option key={fo.key} value={fo.key}>{fo.label}</option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    )}
                  </div>
                  {imageList.length === 0 ? (
                    <p className="text-fg-muted">Kho chưa có ảnh. Hãy tải ảnh lên ở nút phía trên hoặc thẻ Kho ảnh.</p>
                  ) : pickerImages.length === 0 ? (
                    <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-surface-muted p-3 text-sm text-fg-muted">
                      <span>Thư mục này chưa có ảnh nào.</span>
                      <button
                        type="button"
                        onClick={() => setPickerFolder(FOLDER_ALL)}
                        className={`${btnSecondary} px-3 py-1 text-xs`}
                      >
                        Xem tất cả kho ảnh
                      </button>
                    </div>
                  ) : (
                    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5" data-testid="picker-grid">
                      {pickerImages.map(([id, img]) => {
                        const isAssigned = curEntry?.imageId === id;
                        const isPreviewing = previewPickId === id;
                        return (
                          <li
                            key={id}
                            className={`flex flex-col overflow-hidden rounded-card border transition-colors duration-fast ${
                              isAssigned
                                ? 'border-success ring-1 ring-success/40'
                                : isPreviewing
                                  ? 'border-brand ring-1 ring-brand/40'
                                  : 'border-line'
                            }`}
                            onMouseEnter={() => { if (!previewPickId && id !== curImageId) setHoverPickId(id); }}
                            onMouseLeave={() => { if (hoverPickId === id) setHoverPickId(''); }}
                          >
                            <button
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(DRAG_TYPE, id);
                                e.dataTransfer.effectAllowed = 'copy';
                                setDraggingImage(img);
                              }}
                              onDragEnd={() => {
                                setDraggingImage(null);
                                setDraggingFrameId(null);
                              }}
                              onClick={() => {
                                setPreviewPickId('');
                                setHoverPickId('');
                                assignGuarded(current.id, id);
                              }}
                              aria-pressed={isAssigned}
                              aria-label={`Chọn ảnh ${img.title || 'chưa có tiêu đề'}`}
                              data-image-id={id}
                              className={`block min-h-touch w-full text-left transition-colors duration-fast hover:bg-surface-hover ${focusRing}`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={thumb(id)} alt="" loading="lazy" draggable={false} className="aspect-square w-full bg-surface-muted object-cover" />
                              <span className="block truncate px-2 pt-2 text-sm font-semibold text-fg">{img.title || 'Chưa có tiêu đề'}</span>
                            </button>
                            <div className="flex items-center gap-1 px-2 pb-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setPreviewPickId((cur) => (cur === id ? '' : id))}
                                data-preview-image-id={id}
                                className={`flex-1 rounded-control border px-1.5 py-1 text-[11px] font-semibold transition-colors ${focusRing} ${
                                  isPreviewing
                                    ? 'border-brand bg-brand-subtle text-brand'
                                    : 'border-line bg-surface-muted text-fg-muted hover:bg-surface-hover hover:text-fg'
                                }`}
                              >
                                {isPreviewing ? 'Đang xem' : 'Xem thử'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setCropTarget({ frame: current, imageId: id, image: img })}
                                title="Cắt ghép ảnh này cho vừa tỉ lệ khung"
                                data-crop-image-id={id}
                                className={`rounded-control border border-line bg-surface-muted px-1.5 py-1 text-[11px] font-semibold text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg ${focusRing}`}
                              >
                                ✂ Cắt
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-fg-muted">Bấm một ô số trên sơ đồ (hoặc một dòng trong danh sách) để treo ảnh.</p>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-fg">Danh sách khung ({list.length})</h2>
            {showFilter && (
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <label htmlFor="asg-filter" className={label}>Loại khung</label>
                  <select id="asg-filter" value={filter} onChange={(e) => setFilter(e.target.value)} className={inputCls}>
                    <option value="all">Tất cả</option>
                    <option value="wall">Khung tường</option>
                    <option value="standee">Standee</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="asg-search" className={label}>Tìm theo số</label>
                  <input id="asg-search" inputMode="numeric" value={search} onChange={(e) => setSearch(e.target.value)} className={inputCls} />
                </div>
              </div>
            )}
            {visible.length === 0 ? (
              <p className="text-fg-muted">Không có khung nào khớp.</p>
            ) : (
              <ul className="space-y-2" data-testid="frame-list">
                {visible.map((f) => {
                  const en = entries[f.id];
                  const img = en ? images[en.imageId] : null;
                  return (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => selectFrame(f.id)}
                        aria-pressed={selFrame === f.id}
                        data-frame-row={f.id}
                        onDragOver={(e) => { if (acceptsImage(e)) e.preventDefault(); }}
                        onDrop={(e) => {
                          const id = e.dataTransfer.getData(DRAG_TYPE);
                          if (id) {
                            e.preventDefault();
                            assignGuarded(f.id, id);
                          }
                        }}
                        className={`flex min-h-touch w-full items-center gap-3 rounded-control border p-2 text-left transition-colors duration-fast hover:bg-surface-hover ${focusRing} ${selFrame === f.id ? 'border-success bg-success/10' : 'border-line'}`}
                      >
                        <span className="w-8 shrink-0 text-center font-extrabold text-fg">{f.n}</span>
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={thumb(en.imageId)} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-control bg-surface-muted object-cover" />
                        ) : (
                          <span aria-hidden="true" className="h-11 w-11 shrink-0 rounded-control border border-dashed border-line-strong bg-surface-muted" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-fg">{f.id}{f.kind === 'standee' ? ' · Standee' : ''}</span>
                          <span className="block truncate text-sm text-fg-muted">{img ? img.title || 'Chưa có tiêu đề' : en ? 'Ảnh đã bị xoá' : 'Trống'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {cropTarget && (
        <FrameCropModal
          frame={cropTarget.frame}
          imageId={cropTarget.imageId}
          image={cropTarget.image}
          onClose={() => setCropTarget(null)}
          onApply={applyCroppedToFrame}
        />
      )}

      {pending && (
        <ConfirmDialog title="Bỏ các thay đổi chưa lưu?" confirmLabel="Bỏ thay đổi" cancelLabel="Tiếp tục sửa" onConfirm={() => { const a = pending; setPending(null); a(); }} onCancel={cancelPending}>
          <p>{metaDirty ? 'Thông tin popup hoặc việc treo ảnh có thay đổi chưa bấm Lưu. Nếu tiếp tục, các thay đổi sẽ mất.' : 'Việc treo ảnh có thay đổi chưa bấm Lưu. Nếu tiếp tục, các thay đổi sẽ mất.'}</p>
        </ConfirmDialog>
      )}
    </section>
  );
}
