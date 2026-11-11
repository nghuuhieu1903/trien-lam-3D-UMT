'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getDraft, listPieces, publish, saveDraft, uploadImage } from '@/lib/admin/api';
import { prepareImage } from '@/lib/admin/resizeImage';
import { ID_RE, normalizeLayout, normalizeSite } from '@/lib/data/schema';
import { btnPrimary, btnSecondary, inputCls } from './ui';

const NEW_FLOOR_SHELL = '3'; // khung sảnh chữ nhật kiểu tầng 3
const SCALE_MIN = 0.5;
const SCALE_MAX = 3;
const SCALE_STEP = 0.05;
const PLAN_SPAN_M = 80; // ảnh sa bàn mới tải lên trải khoảng 80 m
const STATUS = [
  { id: 'open', label: 'Mở' },
  { id: 'soon', label: 'Sắp mở' },
];

const emptyFloor = () => normalizeLayout({ floors: { x: {} } }).floors.x;
const round2 = (n) => Math.round(n * 100) / 100 + 0;

// Hợp lệ khi nằm trong 0,5–3 và là bội của 0,05.
function scaleError(text) {
  const t = String(text).trim().replace(',', '.');
  const n = Number(t);
  if (t === '' || !Number.isFinite(n) || n < SCALE_MIN || n > SCALE_MAX) return `Tỉ lệ khung phải từ ${SCALE_MIN} đến ${SCALE_MAX}`;
  const k = n / SCALE_STEP;
  if (Math.abs(k - Math.round(k)) > 1e-6) return `Tỉ lệ khung phải là bội của ${SCALE_STEP}`;
  return '';
}
const parseScale = (text) => round2(Number(String(text).trim().replace(',', '.')));

function Field({ id, label, children }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-semibold text-fg-secondary">{label}</label>
      {children}
    </div>
  );
}

export default function FloorSettings({ onDirtyChange }) {
  const [doc, setDoc] = useState(null); // { site, layout }
  const [saved, setSaved] = useState(null);
  const [revision, setRevision] = useState(0);
  const [shells, setShells] = useState([]);
  const [scaleText, setScaleText] = useState({});
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [newId, setNewId] = useState('');
  const [newError, setNewError] = useState('');
  const fileRefs = useRef({});

  const dirty = useMemo(() => !!doc && !!saved && JSON.stringify(doc) !== JSON.stringify(saved), [doc, saved]);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const load = useCallback(async () => {
    try {
      const [draft, pieces] = await Promise.all([getDraft(), listPieces()]);
      const next = { site: normalizeSite(draft.site), layout: normalizeLayout(draft.layout) };
      setDoc(next);
      setSaved(next);
      setRevision(draft.revision ?? 0);
      setShells((pieces.shells ?? []).map((s) => (typeof s === 'string' ? s : s.id)).filter(Boolean));
      setScaleText(Object.fromEntries(next.site.floors.map((f) => [f.id, String(next.layout.floors[f.id]?.shellScale ?? 1)])));
      setLoadError('');
      setError(null);
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const patchFloor = (id, patch) => {
    setNotice('');
    setDoc((d) => ({ ...d, site: { ...d.site, floors: d.site.floors.map((f) => (f.id === id ? { ...f, ...patch } : f)) } }));
  };
  const patchLayoutFloor = (id, patch) => {
    setNotice('');
    setDoc((d) => ({ ...d, layout: { ...d.layout, floors: { ...d.layout.floors, [id]: { ...(d.layout.floors[id] ?? emptyFloor()), ...patch } } } }));
  };

  const onScale = (id, text) => {
    setScaleText((s) => ({ ...s, [id]: text }));
    if (!scaleError(text)) patchLayoutFloor(id, { shellScale: parseScale(text) });
  };

  function addFloor() {
    const id = newId.trim();
    if (!ID_RE.test(id)) return setNewError('Mã tầng chỉ gồm chữ, số, gạch ngang và gạch dưới');
    if (doc.site.floors.some((f) => f.id === id)) return setNewError('Mã tầng này đã có');
    setNewError('');
    setNotice('');
    setDoc((d) => ({
      site: { ...d.site, floors: [...d.site.floors, { id, label: id, name: `Tầng ${id}`, status: 'soon', shell: NEW_FLOOR_SHELL }] },
      layout: { ...d.layout, floors: { ...d.layout.floors, [id]: emptyFloor() } },
    }));
    setScaleText((s) => ({ ...s, [id]: '1' }));
    setNewId('');
  }

  async function uploadPlan(id, file) {
    if (!file) return;
    setUploading(id);
    setError(null);
    try {
      const { large, small, w, h } = await prepareImage(file);
      const res = await uploadImage({ large, small, meta: { title: `Sa bàn tầng ${id}`, w, h } });
      const pxPerMeter = round2(w / PLAN_SPAN_M);
      setNotice('');
      setDoc((d) => ({
        ...d,
        layout: {
          ...d.layout,
          floors: {
            ...d.layout.floors,
            [id]: {
              ...(d.layout.floors[id] ?? emptyFloor()),
              plan: {
                ...(d.layout.floors[id]?.plan ?? emptyFloor().plan),
                image: `/uploads/${res.imageId}-1600.webp`,
                imageW: w,
                imageH: h,
                pxPerMeter,
                offsetX: round2(-w / pxPerMeter / 2),
                offsetZ: round2(-h / pxPerMeter / 2),
                rotation: 0,
              },
            },
          },
        },
      }));
    } catch (e) {
      setError({ message: e.message, conflict: false });
    } finally {
      setUploading('');
      if (fileRefs.current[id]) fileRefs.current[id].value = '';
    }
  }

  function firstInvalid() {
    for (const f of doc.site.floors) {
      if (!f.name.trim()) return `Tầng mã ${f.id}: tên tầng không được để trống`;
      if (!f.label.trim()) return `${f.name}: số trên nút không được để trống`;
      const msg = scaleError(scaleText[f.id] ?? '1');
      if (msg) return `${f.name}: ${msg}`;
    }
    return '';
  }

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
  }, 'Đã xuất bản. Người xem sẽ thấy các tầng mới.');

  if (loadError) {
    return (
      <section>
        <p role="alert" className="font-semibold text-warning-foreground">{loadError}</p>
        <button type="button" onClick={load} className={`${btnSecondary} mt-3`}>Thử lại</button>
      </section>
    );
  }
  if (!doc) return <p role="status" className="text-fg-muted">Đang tải danh sách tầng…</p>;

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-fg">Tầng & thang máy</h1>
        <div className="flex flex-wrap items-center gap-3">
          {dirty && <span className="font-semibold text-warning-foreground">Có thay đổi chưa lưu</span>}
          <button type="button" onClick={save} disabled={busy || !dirty} className={btnSecondary}>Lưu nháp</button>
          <button type="button" onClick={publishNow} disabled={busy} className={btnPrimary}>Xuất bản</button>
        </div>
      </header>

      {error && (
        <div role="alert" className="space-y-2 rounded-panel border border-warning bg-warning-soft p-4 text-warning-foreground">
          <p className="font-semibold">{error.message}</p>
          {error.conflict && <button type="button" onClick={load} className={btnSecondary}>Tải lại bản mới nhất</button>}
        </div>
      )}
      {notice && <p role="status" className="font-semibold text-fg">{notice}</p>}

      <ul className="space-y-4">
        {doc.site.floors.map((f) => {
          const lf = doc.layout.floors[f.id];
          const plan = lf?.plan;
          const rooms = lf?.rooms.length ?? 0;
          const shellOptions = shells.includes(f.shell) ? shells : [f.shell, ...shells];
          const scaleMsg = scaleError(scaleText[f.id] ?? '1');
          return (
            <li key={f.id} data-testid="floor-card" data-floor-id={f.id} className="space-y-4 rounded-panel border border-line bg-surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-extrabold text-fg">{f.name || `Tầng ${f.id}`} <span className="text-sm font-semibold text-fg-muted">(mã {f.id})</span></h2>
                <p data-testid="floor-rooms" className="text-sm font-semibold text-fg-secondary">{rooms === 0 ? 'Chưa có phòng' : `${rooms} phòng`}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                <Field id={`flr-name-${f.id}`} label="Tên tầng">
                  <input id={`flr-name-${f.id}`} value={f.name} onChange={(e) => patchFloor(f.id, { name: e.target.value })} className={inputCls} />
                </Field>
                <Field id={`flr-label-${f.id}`} label="Số trên nút">
                  <input id={`flr-label-${f.id}`} value={f.label} maxLength={4} onChange={(e) => patchFloor(f.id, { label: e.target.value })} className={inputCls} />
                </Field>
                <Field id={`flr-status-${f.id}`} label="Trạng thái">
                  <select id={`flr-status-${f.id}`} value={f.status} onChange={(e) => patchFloor(f.id, { status: e.target.value })} className={inputCls}>
                    {STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </Field>
                <Field id={`flr-shell-${f.id}`} label="Khung tầng">
                  <select id={`flr-shell-${f.id}`} value={f.shell} onChange={(e) => patchFloor(f.id, { shell: e.target.value })} className={inputCls}>
                    {shellOptions.map((s) => <option key={s} value={s}>{shells.includes(s) ? `Khung ${s}` : `Khung ${s} (thiếu file khung)`}</option>)}
                  </select>
                </Field>
                <Field id={`flr-scale-${f.id}`} label="Tỉ lệ khung (0,5–3)">
                  <input
                    id={`flr-scale-${f.id}`}
                    type="number"
                    inputMode="decimal"
                    min={SCALE_MIN}
                    max={SCALE_MAX}
                    step={SCALE_STEP}
                    value={scaleText[f.id] ?? '1'}
                    aria-invalid={scaleMsg ? 'true' : undefined}
                    aria-describedby={scaleMsg ? `flr-scale-err-${f.id}` : undefined}
                    onChange={(e) => onScale(f.id, e.target.value)}
                    className={inputCls}
                  />
                  {scaleMsg && <p id={`flr-scale-err-${f.id}`} className="text-sm font-semibold text-warning-foreground">{scaleMsg}</p>}
                </Field>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {plan?.image ? (
                  <img src={plan.image} alt={`Sa bàn ${f.name}`} data-testid="plan-preview" className="h-24 w-24 rounded-control bg-surface-muted object-contain" />
                ) : (
                  <p className="text-sm text-fg-muted">Chưa có ảnh sa bàn</p>
                )}
                <div>
                  <input
                    ref={(el) => { fileRefs.current[f.id] = el; }}
                    id={`flr-plan-${f.id}`}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={!!uploading}
                    onChange={(e) => uploadPlan(f.id, e.target.files?.[0])}
                    className="block text-sm text-fg-secondary"
                    aria-label={`${plan?.image ? 'Đổi' : 'Tải'} ảnh sa bàn ${f.name}`}
                  />
                  {uploading === f.id && <p role="status" className="text-sm text-fg-muted">Đang tải ảnh…</p>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="space-y-2 rounded-panel border border-line bg-surface-muted p-4">
        <h2 className="text-lg font-extrabold text-fg">Thêm tầng mới</h2>
        <p className="text-sm text-fg-secondary">Tầng mới dùng khung sảnh chữ nhật kiểu tầng 3, ở trạng thái Sắp mở.</p>
        <div className="flex flex-wrap items-end gap-3">
          <Field id="flr-new-id" label="Mã tầng">
            <input id="flr-new-id" value={newId} onChange={(e) => setNewId(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addFloor(); }} className={inputCls} />
          </Field>
          <button type="button" onClick={addFloor} className={btnSecondary}>Thêm tầng</button>
        </div>
        {newError && <p role="alert" className="text-sm font-semibold text-warning-foreground">{newError}</p>}
      </div>
    </section>
  );
}
