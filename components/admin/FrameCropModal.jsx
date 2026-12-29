'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CROP_BG_OPTIONS,
  clamp,
  computeCropOutputSize,
  computeDrawTransform,
  exportCroppedPair,
  loadHtmlImage,
  normalizeRotation,
  renderCroppedToCanvas,
} from '@/lib/admin/frameCrop';
import { btnPrimary, btnSecondary, focusRing } from './ui';

const fullUrl = (id) => `/uploads/${encodeURIComponent(id)}-1600.webp`;
const thumbUrl = (id) => `/uploads/${encodeURIComponent(id)}-512.webp`;

export default function FrameCropModal({ frame, imageId, image, onClose, onApply }) {
  const frameW = frame?.w > 0 ? frame.w : 1.2;
  const frameH = frame?.h > 0 ? frame.h : 1.2;
  const aspect = frameW / frameH;

  const [mode, setMode] = useState('cover');
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [bgId, setBgId] = useState('surface');
  const [showGrid, setShowGrid] = useState(true);
  const [imgEl, setImgEl] = useState(null);
  const [loadErr, setLoadErr] = useState('');
  const [saving, setSaving] = useState(false);

  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  const outputSize = useMemo(() => computeCropOutputSize(frameW, frameH, 1600), [frameW, frameH]);
  const previewSize = useMemo(() => computeCropOutputSize(frameW, frameH, 560), [frameW, frameH]);

  useEffect(() => {
    let cancelled = false;
    setImgEl(null);
    setLoadErr('');
    loadHtmlImage(fullUrl(imageId))
      .catch(() => loadHtmlImage(thumbUrl(imageId)))
      .then((el) => {
        if (!cancelled) setImgEl(el);
      })
      .catch((e) => {
        if (!cancelled) setLoadErr(e.message || 'Không tải được ảnh gốc.');
      });
    return () => {
      cancelled = true;
    };
  }, [imageId]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    canvas.width = previewSize.w;
    canvas.height = previewSize.h;
    renderCroppedToCanvas(canvas, imgEl, { mode, zoom, panX, panY, rotation, bgId });
  }, [imgEl, previewSize, mode, zoom, panX, panY, rotation, bgId]);

  const minZoom = mode === 'contain' ? 0.5 : 1;

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    if (nextMode === 'cover' && zoom < 1) setZoom(1);
    setPanX(0);
    setPanY(0);
  };

  const handleReset = () => {
    setMode('cover');
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotation(0);
    setBgId('surface');
  };

  const handlePointerDown = (e) => {
    if (!imgEl || (e.button !== undefined && e.button !== 0)) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPanX: panX,
      startPanY: panY,
      rectW: rect.width || 1,
      rectH: rect.height || 1,
    };
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d || !imgEl) return;
    const dxCss = e.clientX - d.startX;
    const dyCss = e.clientY - d.startY;
    const tr = computeDrawTransform({
      srcW: imgEl.naturalWidth || imgEl.width,
      srcH: imgEl.naturalHeight || imgEl.height,
      dstW: previewSize.w,
      dstH: previewSize.h,
      mode,
      zoom,
      panX: 0,
      panY: 0,
      rotation,
    });
    const dxCanvas = (dxCss / d.rectW) * previewSize.w;
    const dyCanvas = (dyCss / d.rectH) * previewSize.h;
    if (tr.maxShiftX > 0.5) {
      setPanX(clamp(d.startPanX + dxCanvas / tr.maxShiftX, -1, 1));
    }
    if (tr.maxShiftY > 0.5) {
      setPanY(clamp(d.startPanY + dyCanvas / tr.maxShiftY, -1, 1));
    }
  };

  const handlePointerUp = (e) => {
    if (dragRef.current) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleWheel = (e) => {
    if (!imgEl) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => Math.round(clamp(z + delta, minZoom, 3) * 100) / 100);
  };

  const handleApply = async () => {
    if (!imgEl || saving) return;
    setSaving(true);
    setLoadErr('');
    try {
      const pair = await exportCroppedPair(imgEl, {
        frameW,
        frameH,
        mode,
        zoom,
        panX,
        panY,
        rotation,
        bgId,
      });
      await onApply({ ...pair, sourceImageId: imageId, sourceImage: image });
    } catch (e) {
      setLoadErr(e.message || 'Không thể cắt ghép ảnh.');
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
      data-testid="frame-crop-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-panel border border-line-strong bg-surface shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <h2 id="crop-modal-title" className="text-base font-extrabold text-fg">
              Cắt ghép ảnh vừa tỉ lệ · Khung {frame?.n ?? ''} ({frame?.id})
            </h2>
            <p className="text-xs text-fg-muted">
              Kích thước khung: {frameW.toFixed(2)}m × {frameH.toFixed(2)}m (tỉ lệ {aspect.toFixed(2)}:1) · Ảnh xuất: {outputSize.w} × {outputSize.h} px
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Đóng trình cắt ghép"
            className={`${btnSecondary} px-3 py-1.5 text-sm`}
          >
            Đóng
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-5 lg:grid-cols-[minmax(0,1fr)_240px]">
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="flex w-full items-center justify-center rounded-card border border-line bg-surface-muted p-4">
              {loadErr ? (
                <p role="alert" className="py-12 text-center text-sm font-semibold text-warning-foreground">
                  {loadErr}
                </p>
              ) : !imgEl ? (
                <p role="status" className="py-12 text-center text-sm text-fg-muted">
                  Đang tải ảnh gốc độ phân giải cao…
                </p>
              ) : (
                <div
                  className="relative max-h-[52vh] w-full cursor-grab select-none overflow-hidden rounded-control border-4 border-line-strong bg-surface shadow-lg active:cursor-grabbing"
                  style={{ aspectRatio: String(aspect), maxWidth: aspect >= 1 ? '100%' : `${Math.round(aspect * 52)}vh` }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onWheel={handleWheel}
                  data-testid="crop-canvas-stage"
                >
                  <canvas ref={canvasRef} className="block h-full w-full touch-none" />
                  {showGrid && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }).map((_, idx) => (
                        <div key={idx} className="border border-on-overlay/30" />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <p className="text-center text-xs text-fg-muted">
              Kéo trực tiếp trên ảnh để căn vị trí · Lăn chuột hoặc dùng thanh trượt để phóng to/thu nhỏ.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-bold uppercase tracking-wide text-fg-muted">Chế độ khớp khung</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleModeChange('cover')}
                  className={`min-h-touch rounded-control border px-2.5 py-2 text-xs font-bold transition-colors ${focusRing} ${
                    mode === 'cover'
                      ? 'border-brand bg-brand-subtle text-brand'
                      : 'border-line bg-surface-muted text-fg hover:bg-surface-hover'
                  }`}
                >
                  Phủ kín (Cắt thừa)
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('contain')}
                  className={`min-h-touch rounded-control border px-2.5 py-2 text-xs font-bold transition-colors ${focusRing} ${
                    mode === 'contain'
                      ? 'border-brand bg-brand-subtle text-brand'
                      : 'border-line bg-surface-muted text-fg hover:bg-surface-hover'
                  }`}
                >
                  Trọn ảnh (Ghép viền)
                </button>
              </div>
            </div>

            {mode === 'contain' && (
              <div className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wide text-fg-muted">Màu nền viền ghép</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {CROP_BG_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBgId(opt.id)}
                      className={`min-h-touch rounded-control border px-2 py-1.5 text-xs font-semibold transition-colors ${focusRing} ${
                        bgId === opt.id
                          ? 'border-brand bg-brand-subtle text-brand'
                          : 'border-line bg-surface-muted text-fg hover:bg-surface-hover'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-fg">
                <label htmlFor="crop-zoom-range">Phóng to / Thu nhỏ</label>
                <span>{Math.round(zoom * 100)}%</span>
              </div>
              <input
                id="crop-zoom-range"
                type="range"
                min={minZoom}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-brand"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold uppercase tracking-wide text-fg-muted">Xoay & căn lưới</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setRotation((r) => normalizeRotation(r - 90))}
                  className={`${btnSecondary} py-1.5 text-xs`}
                >
                  ↺ Xoay trái 90°
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => normalizeRotation(r + 90))}
                  className={`${btnSecondary} py-1.5 text-xs`}
                >
                  ↻ Xoay phải 90°
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-fg">
                  <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />
                  Hiện lưới 1/3
                </label>
                <button type="button" onClick={handleReset} className="text-xs font-semibold text-brand underline">
                  Đặt lại
                </button>
              </div>
            </div>

            <p className="rounded-control border border-line bg-surface-muted p-2.5 text-xs text-fg-muted">
              Hệ thống sẽ lưu bản ảnh đã cắt ghép thành ảnh mới trong kho và gắn ngay vào khung này (ảnh gốc không bị thay đổi).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
          <button type="button" onClick={onClose} disabled={saving} className={btnSecondary}>
            Hủy
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!imgEl || saving}
            data-testid="crop-apply-btn"
            className={btnPrimary}
          >
            {saving ? 'Đang cắt & tải lên…' : 'Cắt & gắn vào khung'}
          </button>
        </div>
      </div>
    </div>
  );
}
