'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { deleteImage, getPublic, updateImage, uploadImage } from '@/lib/admin/api';
import { ImageError, prepareImage } from '@/lib/admin/resizeImage';
import { imageUsage } from '@/lib/admin/usage';
import { TEXT_LIMITS } from '@/lib/data/schema';
import { isDirty } from '@/lib/admin/dirty';
import ConfirmDialog from './ConfirmDialog';
import { btnDanger, btnPrimary, btnSecondary, focusRing, inputCls } from './ui';

const CONCURRENCY = 2;
const STATUS_TEXT = {
  pending: 'Đang chờ',
  resizing: 'Đang thu nhỏ',
  uploading: 'Đang tải lên',
  done: 'Xong',
  error: 'Lỗi',
};
const STATUS_PERCENT = { pending: 0, resizing: 35, uploading: 70, done: 100, error: 100 };

const baseName = (name) => name.replace(/\.[^.]+$/, '');

function UploadRow({ item }) {
  return (
    <li className="rounded-control border border-line p-3" data-testid="upload-row">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-semibold text-fg">{item.name}</span>
        <span className={item.status === 'error' ? 'font-semibold text-warning-foreground' : 'text-fg-muted'}>{STATUS_TEXT[item.status]}</span>
      </div>
      <div
        role="progressbar"
        aria-label={`Tiến độ ${item.name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={STATUS_PERCENT[item.status]}
        className="mt-2 h-2 overflow-hidden rounded-control bg-surface-muted"
      >
        <div
          className={`h-full transition-all duration-normal ${item.status === 'error' ? 'bg-warning' : 'bg-primary'}`}
          style={{ width: `${STATUS_PERCENT[item.status]}%` }}
        />
      </div>
      {item.error && <p role="alert" className="mt-2 text-sm font-semibold text-warning-foreground">{item.error}</p>}
    </li>
  );
}

function Counter({ value, max }) {
  return <span className={`text-xs ${value >= max ? 'font-semibold text-warning-foreground' : 'text-fg-muted'}`}>{value}/{max}</span>;
}

function EditPanel({ id, image, usedAt, onSaved, onAskDelete, onClose, onDirtyChange }) {
  const [form, setForm] = useState({
    title: image.title ?? '',
    caption: image.caption ?? '',
    credit: image.credit ?? '',
    achievement: image.achievement ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const dirty = isDirty(form, image);
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
  const set = (k) => (e) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { image: next } = await updateImage(id, form);
      onSaved(id, next);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const label = 'block text-sm font-semibold text-fg';
  return (
    <form onSubmit={submit} aria-label="Sửa thông tin ảnh" className="space-y-4 rounded-panel border border-line p-4" data-testid="edit-panel">
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/uploads/${id}-512.webp`} alt="" className="h-24 w-24 shrink-0 rounded-control bg-surface-muted object-cover" />
        <div className="min-w-0 flex-1 space-y-1">
          <label htmlFor="img-title" className={label}>Tiêu đề</label>
          <input id="img-title" value={form.title} onChange={set('title')} maxLength={200} className={inputCls} />
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label htmlFor="img-caption" className={label}>Mô tả ngắn</label>
          <Counter value={form.caption.length} max={TEXT_LIMITS.caption} />
        </div>
        <textarea id="img-caption" rows={3} maxLength={TEXT_LIMITS.caption} value={form.caption} onChange={set('caption')} className={inputCls} />
      </div>
      <div className="space-y-1">
        <label htmlFor="img-credit" className={label}>Người cung cấp</label>
        <input id="img-credit" value={form.credit} onChange={set('credit')} className={inputCls} />
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label htmlFor="img-achievement" className={label}>Thành tích</label>
          <Counter value={form.achievement.length} max={TEXT_LIMITS.achievement} />
        </div>
        <textarea id="img-achievement" rows={6} maxLength={TEXT_LIMITS.achievement} value={form.achievement} onChange={set('achievement')} className={inputCls} />
      </div>
      <p className="text-sm text-fg-muted">
        {usedAt?.length ? `Đang treo ở: ${usedAt.join(', ')}` : 'Chưa treo ở đâu.'}
      </p>
      {error && <p role="alert" className="text-sm font-semibold text-warning-foreground">{error}</p>}
      {saved && <p role="status" className="text-sm font-semibold text-brand">Đã lưu.</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
        <button type="button" onClick={onClose} className={btnSecondary}>Đóng</button>
        <button type="button" onClick={onAskDelete} className={`${btnDanger} ml-auto`}>Xoá ảnh</button>
      </div>
    </form>
  );
}

export default function ImageLibrary({ onDirtyChange }) {
  const [data, setData] = useState(null); // { images, exhibits }
  const [loadError, setLoadError] = useState('');
  const [uploads, setUploads] = useState([]);
  const [selected, setSelected] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(null); // việc chờ xác nhận bỏ thay đổi
  const markDirty = useCallback((v) => {
    setDirty(v);
    onDirtyChange?.(v);
  }, [onDirtyChange]);
  const guard = (action) => (dirty ? setPending(() => action) : action());
  const cancelDiscard = useCallback(() => setPending(null), []);
  const confirmDiscard = () => {
    const action = pending;
    setPending(null);
    action();
  };

  const load = useCallback(async () => {
    try {
      const { images, exhibits } = await getPublic();
      setData({ images, exhibits });
      setLoadError('');
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const usage = useMemo(() => imageUsage(data?.exhibits), [data]);
  const list = useMemo(
    () => Object.entries(data?.images?.items ?? {}).sort((a, b) => String(b[1].createdAt).localeCompare(String(a[1].createdAt))),
    [data],
  );

  const patchUpload = (key, patch) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  async function processOne(key, file) {
    try {
      patchUpload(key, { status: 'resizing' });
      const { large, small, w, h } = await prepareImage(file);
      patchUpload(key, { status: 'uploading' });
      const res = await uploadImage({ large, small, meta: { title: baseName(file.name), w, h } });
      setData((d) => ({ ...d, images: { ...d.images, items: { ...d.images.items, [res.imageId]: res.image } } }));
      patchUpload(key, { status: 'done' });
    } catch (e) {
      patchUpload(key, { status: 'error', error: e instanceof ImageError || e.status ? e.message : `File ${file.name}: ${e.message}` });
    }
  }

  function addFiles(fileList) {
    const files = [...fileList];
    if (!files.length || !data) return;
    const stamp = Date.now();
    const items = files.map((f, i) => ({ key: `${stamp}-${i}`, name: f.name, status: 'pending', error: '' }));
    setUploads((u) => [...items, ...u]);
    let next = 0;
    const worker = async () => {
      while (next < files.length) {
        const i = next++;
        await processOne(items[i].key, files[i]);
      }
    };
    for (let n = 0; n < Math.min(CONCURRENCY, files.length); n++) worker();
  }

  const onSaved = useCallback((id, image) => {
    setData((d) => ({ ...d, images: { ...d.images, items: { ...d.images.items, [id]: image } } }));
  }, []);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteImage(toDelete);
      setData((d) => {
        const items = { ...d.images.items };
        delete items[toDelete];
        return { ...d, images: { ...d.images, items } };
      });
      if (selected === toDelete) setSelected(null);
      setToDelete(null);
    } catch (e) {
      setDeleteError(e.message);
    } finally {
      setDeleting(false);
    }
  }

  const cancelDelete = useCallback(() => {
    setToDelete(null);
    setDeleteError('');
  }, []);

  if (loadError) {
    return (
      <section>
        <p role="alert" className="font-semibold text-warning-foreground">{loadError}</p>
        <button type="button" onClick={load} className={`${btnSecondary} mt-3`}>Thử lại</button>
      </section>
    );
  }
  if (!data) return <p role="status" className="text-fg-muted">Đang tải kho ảnh…</p>;

  const deleteUsage = toDelete ? usage[toDelete] ?? [] : [];

  return (
    <section aria-labelledby="library-title" className="space-y-6">
      <h1 id="library-title" className="text-2xl font-extrabold text-fg">Kho ảnh</h1>

      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        className={`relative flex min-h-touch cursor-pointer flex-col items-center justify-center gap-1 rounded-panel border-2 border-dashed p-8 text-center transition-colors duration-fast focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${
          dragging ? 'border-primary bg-primary-soft' : 'border-line-strong bg-surface-muted hover:bg-surface-hover'
        }`}
      >
        <span className="font-bold text-fg">Kéo ảnh vào đây hoặc bấm để chọn</span>
        <span className="text-sm text-fg-muted">Chọn được nhiều ảnh, mỗi ảnh tối đa 10 MB</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*"
          data-testid="image-input"
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </label>

      {uploads.length > 0 && (
        <ul className="space-y-2" aria-label="Tiến độ tải lên">
          {uploads.map((u) => <UploadRow key={u.key} item={u} />)}
        </ul>
      )}

      {selected && data.images.items[selected] && (
        <EditPanel
          key={selected}
          id={selected}
          image={data.images.items[selected]}
          usedAt={usage[selected]}
          onSaved={onSaved}
          onAskDelete={() => guard(() => setToDelete(selected))}
          onClose={() => guard(() => setSelected(null))}
          onDirtyChange={markDirty}
        />
      )}

      {list.length === 0 ? (
        <p className="text-fg-muted">Chưa có ảnh nào. Hãy tải ảnh đầu tiên lên.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" data-testid="image-grid">
          {list.map(([id, img]) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => (id === selected ? null : guard(() => setSelected(id)))}
                aria-pressed={selected === id}
                data-image-id={id}
                className={`block w-full overflow-hidden rounded-card border text-left transition-colors duration-fast hover:bg-surface-hover ${focusRing} ${
                  selected === id ? 'border-primary' : 'border-line'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/uploads/${id}-512.webp`} alt="" loading="lazy" className="aspect-square w-full bg-surface-muted object-cover" />
                <span className="block p-3">
                  <span className="block truncate font-semibold text-fg">{img.title || 'Chưa có tiêu đề'}</span>
                  <span className="block text-sm text-fg-muted">{usage[id]?.length ? `Đang treo (${usage[id].length})` : 'Chưa treo'}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {pending && (
        <ConfirmDialog title="Bỏ các thay đổi chưa lưu?" confirmLabel="Bỏ thay đổi" cancelLabel="Tiếp tục sửa" onConfirm={confirmDiscard} onCancel={cancelDiscard}>
          <p>Ảnh này có chỉnh sửa chưa bấm Lưu. Nếu tiếp tục, các chỉnh sửa sẽ mất.</p>
        </ConfirmDialog>
      )}

      {toDelete && (
        <ConfirmDialog title="Xoá ảnh này?" confirmLabel="Xoá ảnh" busy={deleting} onConfirm={confirmDelete} onCancel={cancelDelete}>
          {deleteUsage.length > 0 ? (
            <>
              <p>Ảnh đang được treo ở:</p>
              <ul className="mt-2 list-disc pl-5">
                {deleteUsage.map((u) => <li key={u}>{u}</li>)}
              </ul>
              <p className="mt-2">Xoá xong, các khung này sẽ trống.</p>
            </>
          ) : (
            <p>Ảnh chưa được treo ở đâu. Việc xoá không hoàn tác được.</p>
          )}
          {deleteError && <p role="alert" className="mt-2 font-semibold text-warning-foreground">{deleteError}</p>}
        </ConfirmDialog>
      )}
    </section>
  );
}
