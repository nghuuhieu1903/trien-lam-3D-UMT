'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getDraft, getPublic, saveExhibits } from '@/lib/admin/api';
import { framePlanShapes, nearestFrame, stripEmptyPieces } from '@/lib/admin/framePlan';
import { applyOverride, loadPiece, roomUrl, shellUrl } from '@/lib/rooms/loader';
import ConfirmDialog from './ConfirmDialog';
import { btnDanger, btnPrimary, btnSecondary, focusRing, inputCls } from './ui';

const FILTER_THRESHOLD = 30;
const DRAG_TYPE = 'application/x-umt-image';
const thumb = (id) => `/uploads/${id}-512.webp`;
const round2 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;

function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}
const samePieces = (a, b) => JSON.stringify(sortKeys(stripEmptyPieces(a))) === JSON.stringify(sortKeys(stripEmptyPieces(b)));
const acceptsImage = (e) => e.dataTransfer.types.includes(DRAG_TYPE);

function Plan({ plan, entries, images, selected, onSelect, onDropImage }) {
  const { outline, centre, frames, doors, polygon } = plan;
  const svgRef = useRef(null);
  const [box, setBox] = useState({ w: 600, h: 600 });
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
  // Số px trên màn hình cho mỗi mét (ước theo cạnh lớn nhất); đổi kích thước theo px sang mét để ô luôn dễ bấm.
  const ppm0 = Math.max(1, Math.min(box.w, box.h) / big);
  const unit = 1 / ppm0; // mét cho 1 px (gần đúng)
  const margin = Math.max(big * 0.03, 30 * unit);
  const vbW = outline.w + margin * 2;
  const vbH = outline.d + margin * 2;
  const ppm = Math.min(box.w / vbW, box.h / vbH);
  const px = 1 / ppm; // mét cho 1 px màn hình
  const side = 28 * px;
  const hit = 44 * px;
  const vb = [centre.x - outline.w / 2 - margin, centre.z - outline.d / 2 - margin, vbW, vbH];
  const sw = px;
  const order = frames.map((f, i) => ({ f, i })).sort((p, q) => (p.f.id === selected) - (q.f.id === selected));
  // Đổi toạ độ con trỏ sang toạ độ sơ đồ rồi chọn khung gần nhất (các ô có thể chồng nhau).
  const frameAt = (e) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(m.inverse());
    return nearestFrame(frames, p.x, p.y, hit / 2);
  };
  return (
    <svg
      ref={svgRef}
      onClick={(e) => { const f = frameAt(e); if (f) onSelect(f.id); }}
      onDragOver={(e) => { if (acceptsImage(e) && frameAt(e)) e.preventDefault(); }}
      onDrop={(e) => {
        const id = e.dataTransfer.getData(DRAG_TYPE);
        const f = id ? frameAt(e) : null;
        if (f) {
          e.preventDefault();
          onDropImage(f.id, id);
        }
      }}
      viewBox={vb.join(' ')} role="group" aria-label="Sơ đồ khung ảnh nhìn từ trên xuống, phía Bắc ở trên" className="h-auto max-h-[70vh] w-full rounded-card border border-line bg-surface-muted" data-testid="frame-plan">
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
      {order.map(({ f, i }) => {
        const entry = entries[f.id];
        const has = !!(entry && images[entry.imageId]);
        const isSel = selected === f.id;
        const s = side;
        const label = `Khung ${i + 1}, ${f.id}${f.kind === 'standee' ? ', standee' : ''}${has ? ', đã có ảnh' : ', trống'}`;
        return (
          <g
            key={f.id}
            role="button"
            tabIndex={0}
            aria-label={label}
            aria-pressed={isSel}
            data-frame-id={f.id}
            className="group cursor-pointer outline-none"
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
            <rect
              x={f.x - s / 2}
              y={f.z - s / 2}
              width={s}
              height={s}
              rx={f.kind === 'standee' ? s / 2 : s * 0.15}
              strokeWidth={isSel ? sw * 3 : sw * 1.5}
              className={`${has ? 'fill-primary' : 'fill-surface'} ${isSel ? 'stroke-brand' : 'stroke-line-strong'}`}
            />
            <text x={f.x} y={f.z} textAnchor="middle" dominantBaseline="central" fontSize={s * (i + 1 >= 10 ? 0.4 : 0.5)} fontWeight="700" className={has ? 'fill-primary-foreground' : 'fill-fg'}>{i + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Preview({ frame, image, entry, onFocus }) {
  const aspect = frame.w && frame.h ? frame.w / frame.h : 1;
  const fx = entry.focusX ?? 0.5;
  const fy = entry.focusY ?? 0.5;
  const setFrom = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    onFocus(round2((e.clientX - r.left) / r.width), round2((e.clientY - r.top) / r.height));
  };
  const onKey = (e) => {
    const step = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
    if (!step) return;
    e.preventDefault();
    onFocus(round2(fx + step[0]), round2(fy + step[1]));
  };
  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={0}
        aria-label="Xem trước khung. Bấm vào ảnh hoặc dùng phím mũi tên để chọn điểm giữ lại"
        onClick={setFrom}
        onKeyDown={onKey}
        data-testid="frame-preview"
        style={{ aspectRatio: String(aspect) }}
        className={`relative max-h-72 w-full max-w-md cursor-crosshair overflow-hidden rounded-control border border-line-strong bg-surface-muted ${focusRing}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb(entry.imageId)} alt="" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }} />
        <span aria-hidden="true" className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary-foreground bg-primary" style={{ left: `${fx * 100}%`, top: `${fy * 100}%` }} />
      </div>
      <p className="text-sm text-fg-muted">
        Điểm giữ lại: {Math.round(fx * 100)}% ngang, {Math.round(fy * 100)}% dọc{image?.title ? ` · ${image.title}` : ''}
      </p>
    </div>
  );
}

export default function FrameAssigner({ onDirtyChange }) {
  const [boot, setBoot] = useState(null); // { site, layout, images }
  const [loadError, setLoadError] = useState('');
  const [frames, setFrames] = useState({}); // bản đang sửa
  const [saved, setSaved] = useState({}); // bản đã lưu
  const [revision, setRevision] = useState(0);
  const [floorId, setFloorId] = useState('');
  const [sel, setSel] = useState('shell');
  const [piece, setPiece] = useState({ status: 'loading', meta: null, errors: [] });
  const [selFrame, setSelFrame] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null); // { message, conflict }
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(null);

  const dirty = useMemo(() => !samePieces(frames, saved), [frames, saved]);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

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
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const floors = boot?.site?.floors ?? [];
  const floor = floors.find((f) => f.id === floorId);
  const rooms = boot?.layout?.floors?.[floorId]?.rooms ?? [];
  const pieceKey = sel === 'shell' ? `shell-${floorId}` : sel;

  useEffect(() => {
    if (!floor) return undefined;
    let cancelled = false;
    setPiece({ status: 'loading', meta: null, errors: [] });
    setSelFrame(null);
    setSearch('');
    setFilter('all');
    const url = sel === 'shell' ? shellUrl(floor.shell || floor.id) : roomUrl(sel);
    const opts = sel === 'shell' ? { isShell: true } : { expectedId: sel };
    // danh sách khung hiệu lực: chỉnh sửa phòng / sảnh trong bản nháp (khung thêm hiện ra, khung đã xoá biến mất)
    const override = sel === 'shell' ? boot?.layout?.shellOverrides?.[floorId] : boot?.layout?.roomOverrides?.[sel];
    loadPiece(url, opts).then((loaded) => {
      if (cancelled) return;
      const r = applyOverride(loaded, override, opts);
      setPiece(r.ok ? { status: 'ok', meta: r.meta, errors: [] } : { status: 'error', meta: null, errors: r.errors });
    });
    return () => { cancelled = true; };
  }, [floor, sel, floorId, boot]);

  const plan = useMemo(() => (piece.status === 'ok' ? framePlanShapes(piece.meta) : null), [piece]);
  const entries = frames[pieceKey] ?? {};
  const images = boot?.images ?? {};
  const imageList = useMemo(
    () => Object.entries(images).sort((a, b) => String(b[1].createdAt).localeCompare(String(a[1].createdAt))),
    [images],
  );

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
  const cancelPending = useCallback(() => setPending(null), []);

  async function save() {
    setBusy(true);
    setError(null);
    setNotice('');
    try {
      const clean = stripEmptyPieces(frames);
      const res = await saveExhibits({ revision, frames: clean });
      setRevision(res.revision);
      setFrames(clean);
      setSaved(clean);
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

  const list = plan ? plan.frames.map((f, i) => ({ ...f, n: i + 1 })) : [];
  const showFilter = list.length > FILTER_THRESHOLD || list.some((f) => f.kind === 'standee');
  const q = search.trim().toLowerCase();
  const visible = list.filter((f) => {
    const kindOk = filter === 'all' || (filter === 'standee' ? f.kind === 'standee' : f.kind !== 'standee');
    return kindOk && (!q || String(f.n) === q || f.id.toLowerCase().includes(q));
  });
  const current = list.find((f) => f.id === selFrame);
  const curEntry = current ? entries[current.id] : null;
  const curImage = curEntry ? images[curEntry.imageId] : null;
  const label = 'block text-sm font-semibold text-fg';

  return (
    <section aria-label="Treo ảnh" className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <label htmlFor="asg-floor" className={label}>Tầng</label>
          <select id="asg-floor" value={floorId} onChange={(e) => { setFloorId(e.target.value); setSel('shell'); }} className={inputCls}>
            {floors.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="asg-piece" className={label}>Khu vực</label>
          <select id="asg-piece" value={sel} onChange={(e) => setSel(e.target.value)} className={inputCls}>
            <option value="shell">Sảnh</option>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.id}</option>)}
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

      {piece.status === 'loading' && <p role="status" className="text-fg-muted">Đang tải khu vực…</p>}
      {piece.status === 'error' && (
        <div role="alert" className="space-y-1 rounded-control border border-warning bg-warning-soft p-3 text-warning-foreground">
          <p className="font-semibold">Không đọc được khu vực này, nên chưa vẽ được sơ đồ.</p>
          <ul className="list-disc pl-5 text-sm">{piece.errors.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
      )}

      {plan && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-4">
            <Plan plan={plan} entries={entries} images={images} selected={selFrame} onSelect={setSelFrame} onDropImage={assign} />
            {current ? (
              <div className="space-y-4 rounded-panel border border-line p-4" data-testid="frame-detail">
                <h2 className="text-lg font-extrabold text-fg">Khung {current.n} ({current.id}){current.kind === 'standee' ? ' · Standee' : ''}</h2>
                {curEntry && curImage && (
                  <>
                    <Preview frame={current} image={curImage} entry={curEntry} onFocus={(x, y) => patchEntry(current.id, { ...curEntry, focusX: x, focusY: y })} />
                    <button type="button" onClick={() => patchEntry(current.id, null)} className={btnDanger}>Gỡ ảnh</button>
                  </>
                )}
                {curEntry && !curImage && (
                  <div className="space-y-2">
                    <p className="text-fg-muted">Ảnh của khung này đã bị xoá khỏi kho, nên khung đang trống.</p>
                    <button type="button" onClick={() => patchEntry(current.id, null)} className={btnDanger}>Gỡ ảnh</button>
                  </div>
                )}
                {!curEntry && <p className="text-fg-muted">Khung đang trống. Chọn một ảnh bên dưới, hoặc kéo ảnh thả vào khung trên sơ đồ.</p>}
                <div>
                  <h3 className="mb-2 font-bold text-fg">Chọn ảnh từ kho</h3>
                  {imageList.length === 0 ? (
                    <p className="text-fg-muted">Kho chưa có ảnh. Hãy tải ảnh lên ở thẻ Kho ảnh.</p>
                  ) : (
                    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5" data-testid="picker-grid">
                      {imageList.map(([id, img]) => (
                        <li key={id}>
                          <button
                            type="button"
                            draggable
                            onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, id); e.dataTransfer.effectAllowed = 'copy'; }}
                            onClick={() => assign(current.id, id)}
                            aria-pressed={curEntry?.imageId === id}
                            aria-label={`Chọn ảnh ${img.title || 'chưa có tiêu đề'}`}
                            data-image-id={id}
                            className={`block min-h-touch w-full overflow-hidden rounded-card border text-left transition-colors duration-fast hover:bg-surface-hover ${focusRing} ${curEntry?.imageId === id ? 'border-primary' : 'border-line'}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={thumb(id)} alt="" loading="lazy" draggable={false} className="aspect-square w-full bg-surface-muted object-cover" />
                            <span className="block truncate p-2 text-sm font-semibold text-fg">{img.title || 'Chưa có tiêu đề'}</span>
                          </button>
                        </li>
                      ))}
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
                        onClick={() => setSelFrame(f.id)}
                        aria-pressed={selFrame === f.id}
                        data-frame-row={f.id}
                        onDragOver={(e) => { if (acceptsImage(e)) e.preventDefault(); }}
                        onDrop={(e) => {
                          const id = e.dataTransfer.getData(DRAG_TYPE);
                          if (id) {
                            e.preventDefault();
                            assign(f.id, id);
                          }
                        }}
                        className={`flex min-h-touch w-full items-center gap-3 rounded-control border p-2 text-left transition-colors duration-fast hover:bg-surface-hover ${focusRing} ${selFrame === f.id ? 'border-primary bg-surface-hover' : 'border-line'}`}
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

      {pending && (
        <ConfirmDialog title="Bỏ các thay đổi chưa lưu?" confirmLabel="Bỏ thay đổi" cancelLabel="Tiếp tục sửa" onConfirm={() => { const a = pending; setPending(null); a(); }} onCancel={cancelPending}>
          <p>Việc treo ảnh có thay đổi chưa bấm Lưu. Nếu tiếp tục, các thay đổi sẽ mất.</p>
        </ConfirmDialog>
      )}
    </section>
  );
}
