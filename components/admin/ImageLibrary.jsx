'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Folder, FolderOpen, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { deleteImage, deleteImagesBulk, getPublic, updateImage, uploadImage } from '@/lib/admin/api';
import { hasImageContent, isDirty, toImageForm } from '@/lib/admin/dirty';
import {
  FOLDER_ALL,
  FOLDER_UNFILED,
  buildFolderTree,
  countByFolder,
  effectiveFolder,
  folderLabels,
  matchesFolder,
  uploadFolderFor,
} from '@/lib/admin/imageFolders';
import { ImageError, prepareImage } from '@/lib/admin/resizeImage';
import { ROOM_NAMES } from '@/lib/admin/roomEdit';
import { imageUsage } from '@/lib/admin/usage';
import { TEXT_LIMITS, safeExternalUrl } from '@/lib/data/schema';
import ConfirmDialog from './ConfirmDialog';
import ImageConfigFields from './ImageConfigFields';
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

const EMPTY_BATCH_META = {
  folder: '',
  tag: '',
  author: '',
  year: '',
  caption: '',
  description: '',
  credit: '',
};

const baseName = (name) => name.replace(/\.[^.]+$/, '');
const LIB_DRAG_TYPE = 'application/x-umt-library-image';

// Danh sách <option> thư mục dùng chung cho ô chọn "Thư mục phòng" và "Chuyển vào thư mục".
function FolderOptions({ tree, extraKeys = [] }) {
  return (
    <>
      {tree.map((fl) => (
        <optgroup key={fl.floorId} label={fl.floorName}>
          {fl.folders.map((fo) => (
            <option key={fo.key} value={fo.key}>{fo.label}</option>
          ))}
        </optgroup>
      ))}
      {extraKeys.length > 0 && (
        <optgroup label="Thư mục khác">
          {extraKeys.map((k) => <option key={k} value={k}>{k}</option>)}
        </optgroup>
      )}
    </>
  );
}

function UploadRow({ item, canConfigure, onConfigure }) {
  return (
    <li className="rounded-control border border-line p-3" data-testid="upload-row">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-semibold text-fg">{item.name}</span>
        <div className="flex shrink-0 items-center gap-2">
          <span className={item.status === 'error' ? 'font-semibold text-warning-foreground' : 'text-fg-muted'}>
            {STATUS_TEXT[item.status]}
          </span>
          {item.status === 'done' && item.imageId && canConfigure && (
            <button
              type="button"
              onClick={() => onConfigure(item.imageId)}
              className={`${btnSecondary} px-3 text-xs`}
            >
              Cấu hình
            </button>
          )}
        </div>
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

function EditPanel({ id, image, usedAt, folderTree, extraFolderKeys, autoFolderLabel, onSaved, onAskDelete, onClose, onDirtyChange }) {
  const [form, setForm] = useState(() => toImageForm(image));
  const [folder, setFolder] = useState(() => image?.folder || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const dirty = isDirty(form, image) || folder !== (image?.folder || '');

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const changeField = useCallback((k, value) => {
    setSaved(false);
    setError('');
    setForm((f) => ({ ...f, [k]: value }));
  }, []);

  async function submit(e) {
    e.preventDefault();
    const linkTrim = form.link.trim();
    if (linkTrim && !safeExternalUrl(linkTrim)) {
      setError('Liên kết phải bắt đầu bằng https:// hoặc http://');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { image: next } = await updateImage(id, { ...form, link: linkTrim, folder });
      onSaved(id, next);
      setForm(toImageForm(next));
      setFolder(next?.folder || '');
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} aria-label="Sửa thông tin ảnh" className="space-y-4 rounded-panel border border-line p-4" data-testid="edit-panel">
      <ImageConfigFields
        idPrefix="img"
        form={form}
        onChangeField={changeField}
        imageId={id}
        showThumb
        showLivePreview
      />
      <div className="space-y-1">
        <label htmlFor="img-folder" className="block text-sm font-semibold text-fg">Thư mục phòng</label>
        <select
          id="img-folder"
          data-testid="edit-folder-select"
          value={folder}
          onChange={(e) => { setSaved(false); setFolder(e.target.value); }}
          className={inputCls}
        >
          <option value="">{autoFolderLabel ? `Tự động theo nơi treo (${autoFolderLabel})` : 'Chưa phân loại'}</option>
          <FolderOptions tree={folderTree} extraKeys={extraFolderKeys} />
        </select>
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

// Nút thư mục ở cột trái: bấm để lọc, thả ảnh vào để chuyển thư mục.
function FolderButton({ folderKey, label, count, active, dropActive, droppable, indent = false, onSelect, onDragState, onDropImage }) {
  const Icon = active ? FolderOpen : Folder;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      data-folder={folderKey}
      onDragOver={(e) => {
        if (!droppable || !e.dataTransfer.types.includes(LIB_DRAG_TYPE)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragState(true);
      }}
      onDragLeave={() => onDragState(false)}
      onDrop={(e) => droppable && onDropImage(e)}
      className={`flex min-h-touch w-full items-center gap-2 rounded-control border px-2.5 py-1.5 text-left text-sm transition-colors duration-fast ${focusRing} ${
        indent ? 'pl-4' : ''
      } ${
        dropActive
          ? 'border-brand bg-brand-subtle text-brand'
          : active
            ? 'border-brand bg-brand-subtle font-bold text-brand'
            : 'border-transparent text-fg hover:bg-surface-hover'
      }`}
    >
      <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${active || dropActive ? 'text-brand' : 'text-fg-muted'}`} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className={`shrink-0 rounded-control px-1.5 text-xs font-semibold ${count ? 'bg-surface-muted text-fg' : 'text-fg-subtle'}`}>{count}</span>
    </button>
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

  // Cấu hình chung cho đợt tải lên
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchMeta, setBatchMeta] = useState(EMPTY_BATCH_META);

  // Tìm kiếm, lọc & chọn hàng loạt
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [checkedIds, setCheckedIds] = useState([]);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkError, setBulkError] = useState('');
  const [bulkNotice, setBulkNotice] = useState('');
  const lastCheckedRef = useRef(null);
  const shiftPressedRef = useRef(false);

  // Thư mục theo phòng
  const [folderFilter, setFolderFilter] = useState(FOLDER_ALL);
  const [moveTarget, setMoveTarget] = useState('');
  const [moving, setMoving] = useState(false);
  const [dropFolder, setDropFolder] = useState(null);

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
      const { images, exhibits, site, layout } = await getPublic();
      setData({ images, exhibits, site, layout });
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
  const folderTree = useMemo(() => buildFolderTree(data?.site, data?.layout, ROOM_NAMES), [data?.site, data?.layout]);
  const labels = useMemo(() => folderLabels(folderTree), [folderTree]);
  const folderCounts = useMemo(() => countByFolder(list, data?.exhibits), [list, data?.exhibits]);
  // Thư mục còn ảnh nhưng không còn trong bố cục (phòng đã gỡ / đổi mã)
  const extraFolderKeys = useMemo(
    () => Object.keys(folderCounts).filter((k) => k && !labels[k]).sort(),
    [folderCounts, labels],
  );
  const folderName = useCallback((key) => (key ? labels[key] || key : 'Chưa phân loại'), [labels]);

  const visibleList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter(([id, img]) => {
      if (!matchesFolder(folderFilter, id, img, data?.exhibits)) return false;
      const isUsed = Boolean(usage[id]?.length);
      const hasContent = hasImageContent(img);
      if (statusFilter === 'no-desc' && hasContent) return false;
      if (statusFilter === 'has-desc' && !hasContent) return false;
      if (statusFilter === 'used' && !isUsed) return false;
      if (statusFilter === 'unused' && isUsed) return false;
      if (!q) return true;
      const haystack = [img.title, img.author, img.caption, img.description, img.tag]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [list, usage, search, statusFilter, folderFilter, data?.exhibits]);

  const patchUpload = (key, patch) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  async function processOne(key, file, metaDefaults) {
    try {
      patchUpload(key, { status: 'resizing' });
      const { large, small, w, h } = await prepareImage(file);
      patchUpload(key, { status: 'uploading' });
      const res = await uploadImage({
        large,
        small,
        meta: {
          title: baseName(file.name),
          tag: metaDefaults.tag,
          author: metaDefaults.author,
          year: metaDefaults.year,
          caption: metaDefaults.caption,
          description: metaDefaults.description,
          credit: metaDefaults.credit,
          folder: metaDefaults.folder,
          w,
          h,
        },
      });
      setData((d) => ({ ...d, images: { ...d.images, items: { ...d.images.items, [res.imageId]: res.image } } }));
      patchUpload(key, { status: 'done', imageId: res.imageId });
    } catch (e) {
      patchUpload(key, { status: 'error', error: e instanceof ImageError || e.status ? e.message : `File ${file.name}: ${e.message}` });
    }
  }

  function addFiles(fileList) {
    const files = [...fileList];
    if (!files.length || !data) return;
    setBulkNotice('');
    const targetFolder = batchMeta.folder || uploadFolderFor(folderFilter);
    const metaDefaults = { ...batchMeta, folder: targetFolder };
    const stamp = Date.now();
    const items = files.map((f, i) => ({ key: `${stamp}-${i}`, name: f.name, status: 'pending', error: '', imageId: '' }));
    setUploads((u) => [...items, ...u]);
    let next = 0;
    const worker = async () => {
      while (next < files.length) {
        const i = next++;
        await processOne(items[i].key, files[i], metaDefaults);
      }
    };
    for (let n = 0; n < Math.min(CONCURRENCY, files.length); n++) worker();
  }

  const onSaved = useCallback((id, image) => {
    setData((d) => ({ ...d, images: { ...d.images, items: { ...d.images.items, [id]: image } } }));
  }, []);

  // Chuyển nhiều ảnh vào một thư mục ('' = bỏ khỏi thư mục). Gọi tuần tự để không tranh khoá ghi.
  async function moveImages(ids, folder) {
    const targets = ids.filter((id) => data?.images?.items?.[id] && (data.images.items[id].folder || '') !== folder);
    if (!targets.length || moving) {
      if (ids.length && !targets.length) setBulkNotice(`Ảnh đã nằm trong thư mục “${folderName(folder)}”.`);
      return;
    }
    setMoving(true);
    setBulkError('');
    setBulkNotice('');
    let ok = 0;
    try {
      for (const id of targets) {
        const { image: next } = await updateImage(id, { folder });
        onSaved(id, next);
        ok++;
      }
      setBulkNotice(
        folder
          ? `Đã chuyển ${ok} ảnh vào thư mục “${folderName(folder)}”.`
          : `Đã bỏ ${ok} ảnh khỏi thư mục (tự xếp theo nơi treo nếu có).`,
      );
    } catch (e) {
      setBulkNotice(ok ? `Đã chuyển ${ok}/${targets.length} ảnh.` : '');
      setBulkError(`Không chuyển được thư mục: ${e.message}`);
    } finally {
      setMoving(false);
    }
  }

  function dropOnFolder(e, folderKey) {
    const id = e.dataTransfer.getData(LIB_DRAG_TYPE);
    setDropFolder(null);
    if (!id) return;
    e.preventDefault();
    const ids = checkedIds.includes(id) ? checkedIds : [id];
    moveImages(ids, folderKey);
  }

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
      setCheckedIds((prev) => prev.filter((x) => x !== toDelete));
      if (selected === toDelete) {
        setSelected(null);
        markDirty(false);
      }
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

  function toggleCheck(id, isShift) {
    setBulkNotice('');
    const visibleIds = visibleList.map(([imgId]) => imgId);
    setCheckedIds((prev) => {
      const nextSet = new Set(prev);
      const shouldCheck = !nextSet.has(id);
      if (isShift && lastCheckedRef.current && visibleIds.includes(lastCheckedRef.current)) {
        const a = visibleIds.indexOf(lastCheckedRef.current);
        const b = visibleIds.indexOf(id);
        const range = visibleIds.slice(Math.min(a, b), Math.max(a, b) + 1);
        for (const rId of range) {
          if (shouldCheck) nextSet.add(rId);
          else nextSet.delete(rId);
        }
      } else {
        if (shouldCheck) nextSet.add(id);
        else nextSet.delete(id);
      }
      return [...nextSet];
    });
    lastCheckedRef.current = id;
  }

  const selectAllVisible = () => {
    setBulkNotice('');
    setCheckedIds((prev) => {
      const next = new Set(prev);
      for (const [id] of visibleList) next.add(id);
      return [...next];
    });
  };

  const selectUnusedVisible = () => {
    setBulkNotice('');
    setCheckedIds((prev) => {
      const next = new Set(prev);
      for (const [id] of visibleList) {
        if (!usage[id]?.length) next.add(id);
      }
      return [...next];
    });
  };

  const clearSelection = () => {
    setCheckedIds([]);
    lastCheckedRef.current = null;
  };

  async function confirmBulkDelete() {
    if (checkedIds.length === 0) return;
    setBulkDeleting(true);
    setBulkError('');
    try {
      const res = await deleteImagesBulk(checkedIds);
      const deletedSet = new Set(res.deletedIds ?? checkedIds);
      setData((d) => {
        const items = { ...d.images.items };
        for (const id of deletedSet) delete items[id];
        return { ...d, images: { ...d.images, items } };
      });
      setCheckedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      if (selected && deletedSet.has(selected)) {
        setSelected(null);
        markDirty(false);
      }
      setBulkConfirm(false);
      setBulkNotice(`Đã xoá ${res.deletedCount ?? deletedSet.size} ảnh khỏi kho.`);
    } catch (e) {
      setBulkError(e.message);
    } finally {
      setBulkDeleting(false);
    }
  }

  const cancelBulkDelete = useCallback(() => {
    setBulkConfirm(false);
    setBulkError('');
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
  const checkedSet = new Set(checkedIds);
  const finishedUploads = uploads.filter((u) => u.status === 'done' || u.status === 'error').length;
  const doneUploads = uploads.filter((u) => u.status === 'done').length;
  const activeUploads = uploads.length - finishedUploads;

  const bulkUsedItems = checkedIds
    .filter((id) => (usage[id]?.length ?? 0) > 0)
    .map((id) => ({
      id,
      title: data.images.items[id]?.title || 'Chưa có tiêu đề',
      places: usage[id],
    }));

  const labelCls = 'block text-sm font-semibold text-fg';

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
        <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brand" data-testid="upload-folder-hint">
          <Folder aria-hidden="true" className="h-4 w-4" />
          {(batchMeta.folder || uploadFolderFor(folderFilter))
            ? `Ảnh tải lên sẽ vào thư mục: ${folderName(batchMeta.folder || uploadFolderFor(folderFilter))}`
            : 'Chọn một thư mục phòng bên dưới để ảnh tải lên vào thẳng phòng đó'}
        </span>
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

      {/* Cấu hình chung cho đợt tải lên */}
      <div className="rounded-panel border border-line bg-surface">
        <button
          type="button"
          data-testid="batch-config-toggle"
          aria-expanded={batchOpen}
          onClick={() => setBatchOpen((v) => !v)}
          className={`flex min-h-touch w-full items-center justify-between gap-3 rounded-panel px-4 py-3 text-left font-bold text-fg transition-colors duration-fast hover:bg-surface-hover ${focusRing}`}
        >
          <span className="inline-flex items-center gap-2 text-sm">
            <SlidersHorizontal className="h-4 w-4 text-brand" />
            <span>Cấu hình chung cho đợt tải lên (tuỳ chọn)</span>
          </span>
          {batchOpen ? <ChevronUp className="h-4 w-4 text-fg-muted" /> : <ChevronDown className="h-4 w-4 text-fg-muted" />}
        </button>

        {batchOpen && (
          <div className="space-y-4 border-t border-line p-4">
            <p className="text-xs text-fg-muted">
              Các thông tin dưới đây sẽ tự động gắn cho tất cả ảnh tải lên trong lần chọn tiếp theo (tiêu đề từng ảnh vẫn lấy theo tên file).
            </p>
            <div className="space-y-1">
              <label htmlFor="batch-folder" className={labelCls}>Thư mục phòng</label>
              <select
                id="batch-folder"
                data-testid="batch-folder-select"
                value={batchMeta.folder}
                onChange={(e) => setBatchMeta((m) => ({ ...m, folder: e.target.value }))}
                className={inputCls}
              >
                <option value="">Theo thư mục đang mở bên dưới</option>
                <FolderOptions tree={folderTree} extraKeys={extraFolderKeys} />
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <label htmlFor="batch-tag" className={labelCls}>Nhãn danh mục</label>
                <input
                  id="batch-tag"
                  value={batchMeta.tag}
                  maxLength={TEXT_LIMITS.tag}
                  onChange={(e) => setBatchMeta((m) => ({ ...m, tag: e.target.value }))}
                  placeholder="VD: Đồ án sinh viên"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="batch-author" className={labelCls}>Tác giả / Đơn vị</label>
                <input
                  id="batch-author"
                  value={batchMeta.author}
                  maxLength={TEXT_LIMITS.author}
                  onChange={(e) => setBatchMeta((m) => ({ ...m, author: e.target.value }))}
                  placeholder="VD: Khoa CNTT"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="batch-year" className={labelCls}>Năm / Thời gian</label>
                <input
                  id="batch-year"
                  value={batchMeta.year}
                  maxLength={TEXT_LIMITS.year}
                  onChange={(e) => setBatchMeta((m) => ({ ...m, year: e.target.value }))}
                  placeholder="VD: 2025"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="batch-caption" className={labelCls}>Mô tả ngắn</label>
                <textarea
                  id="batch-caption"
                  rows={2}
                  maxLength={TEXT_LIMITS.caption}
                  value={batchMeta.caption}
                  onChange={(e) => setBatchMeta((m) => ({ ...m, caption: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="batch-description" className={labelCls}>Nội dung mô tả chi tiết</label>
                <textarea
                  id="batch-description"
                  rows={2}
                  maxLength={TEXT_LIMITS.description}
                  value={batchMeta.description}
                  onChange={(e) => setBatchMeta((m) => ({ ...m, description: e.target.value }))}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <label htmlFor="batch-credit" className={labelCls}>Người cung cấp / Nguồn ảnh</label>
                <input
                  id="batch-credit"
                  value={batchMeta.credit}
                  maxLength={TEXT_LIMITS.credit}
                  onChange={(e) => setBatchMeta((m) => ({ ...m, credit: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <button
                type="button"
                onClick={() => setBatchMeta(EMPTY_BATCH_META)}
                className={btnSecondary}
              >
                Xoá cấu hình chung
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bảng tiến độ tải hàng loạt */}
      {uploads.length > 0 && (
        <div className="space-y-2 rounded-panel border border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-fg">
              {activeUploads > 0
                ? `Đang tải ${finishedUploads} / ${uploads.length} ảnh`
                : `Hoàn tất ${doneUploads}/${uploads.length} ảnh`}
            </p>
            {doneUploads > 0 && (
              <button
                type="button"
                onClick={() => setUploads((u) => u.filter((x) => x.status !== 'done'))}
                className={`${btnSecondary} px-3 text-xs`}
              >
                Ẩn mục đã xong
              </button>
            )}
          </div>
          <ul className="max-h-60 space-y-2 overflow-y-auto pr-1" aria-label="Tiến độ tải lên">
            {uploads.map((u) => (
              <UploadRow
                key={u.key}
                item={u}
                canConfigure={Boolean(u.imageId && data.images.items[u.imageId])}
                onConfigure={(imageId) => guard(() => setSelected(imageId))}
              />
            ))}
          </ul>
        </div>
      )}

      {selected && data.images.items[selected] && (
        <EditPanel
          key={selected}
          id={selected}
          image={data.images.items[selected]}
          usedAt={usage[selected]}
          folderTree={folderTree}
          extraFolderKeys={extraFolderKeys}
          autoFolderLabel={(() => {
            const ef = effectiveFolder(selected, { ...data.images.items[selected], folder: '' }, data.exhibits);
            return ef.key ? folderName(ef.key) : '';
          })()}
          onSaved={onSaved}
          onAskDelete={() => guard(() => setToDelete(selected))}
          onClose={() => guard(() => setSelected(null))}
          onDirtyChange={markDirty}
        />
      )}

      {/* Cây thư mục theo phòng + Danh sách ảnh */}
      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside
          aria-label="Thư mục theo phòng"
          data-testid="folder-sidebar"
          className="self-start space-y-2 rounded-panel border border-line bg-surface p-3"
        >
          <div className="px-1">
            <h2 className="text-sm font-extrabold text-fg">Thư mục theo phòng</h2>
            <p className="text-xs text-fg-muted">Bấm để lọc · Kéo ảnh thả vào phòng</p>
          </div>
          <div className="space-y-1">
            <FolderButton
              folderKey={FOLDER_ALL}
              label="Tất cả ảnh"
              count={list.length}
              active={folderFilter === FOLDER_ALL}
              dropActive={false}
              droppable={false}
              onSelect={() => setFolderFilter(FOLDER_ALL)}
              onDragState={() => {}}
              onDropImage={() => {}}
            />
            <FolderButton
              folderKey={FOLDER_UNFILED}
              label="Chưa phân loại"
              count={folderCounts[''] ?? 0}
              active={folderFilter === FOLDER_UNFILED}
              dropActive={dropFolder === FOLDER_UNFILED}
              droppable
              onSelect={() => setFolderFilter(FOLDER_UNFILED)}
              onDragState={(on) => setDropFolder(on ? FOLDER_UNFILED : null)}
              onDropImage={(e) => dropOnFolder(e, '')}
            />
          </div>
          {folderTree.map((fl) => (
            <div key={fl.floorId} className="space-y-0.5 pt-1">
              <p className="px-2 py-1 text-xs font-extrabold uppercase tracking-wider text-fg-muted">
                {fl.floorName}
              </p>
              {fl.folders.map((fo) => (
                <FolderButton
                  key={fo.key}
                  folderKey={fo.key}
                  label={fo.label}
                  count={folderCounts[fo.key] ?? 0}
                  active={folderFilter === fo.key}
                  dropActive={dropFolder === fo.key}
                  droppable
                  indent
                  onSelect={() => setFolderFilter(fo.key)}
                  onDragState={(on) => setDropFolder(on ? fo.key : null)}
                  onDropImage={(e) => dropOnFolder(e, fo.key)}
                />
              ))}
            </div>
          ))}
          {extraFolderKeys.length > 0 && (
            <div className="space-y-0.5 pt-1">
              <p className="px-2 py-1 text-xs font-extrabold uppercase tracking-wider text-fg-muted">
                Thư mục khác
              </p>
              {extraFolderKeys.map((k) => (
                <FolderButton
                  key={k}
                  folderKey={k}
                  label={k}
                  count={folderCounts[k] ?? 0}
                  active={folderFilter === k}
                  dropActive={dropFolder === k}
                  droppable
                  indent
                  onSelect={() => setFolderFilter(k)}
                  onDragState={(on) => setDropFolder(on ? k : null)}
                  onDropImage={(e) => dropOnFolder(e, k)}
                />
              ))}
            </div>
          )}
        </aside>

        <div className="min-w-0 space-y-4">
          {/* Thanh công cụ Lọc & Xoá hàng loạt */}
          {list.length > 0 && (
            <div
              data-testid="bulk-toolbar"
              className="space-y-3 rounded-panel border border-line bg-surface-muted p-4"
            >
              <div className="grid gap-3 md:grid-cols-[1fr_220px_190px]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
                  <input
                    type="search"
                    aria-label="Tìm nhanh ảnh"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm theo tiêu đề, tác giả, nhãn, mô tả…"
                    className={`${inputCls} pl-9`}
                  />
                </div>
                <select
                  aria-label="Lọc theo thư mục phòng"
                  data-testid="folder-filter-select"
                  value={folderFilter}
                  onChange={(e) => setFolderFilter(e.target.value)}
                  className={inputCls}
                >
                  <option value={FOLDER_ALL}>Tất cả thư mục ({list.length})</option>
                  <option value={FOLDER_UNFILED}>Chưa phân loại ({folderCounts[''] ?? 0})</option>
                  <FolderOptions tree={folderTree} extraKeys={extraFolderKeys} />
                </select>
                <select
                  aria-label="Lọc trạng thái ảnh"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={inputCls}
                >
                  <option value="all">Tất cả ({list.length})</option>
                  <option value="no-desc">Chưa có mô tả</option>
                  <option value="has-desc">Đã có mô tả</option>
                  <option value="used">Đang treo</option>
                  <option value="unused">Chưa treo</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={selectAllVisible} disabled={visibleList.length === 0} className={`${btnSecondary} px-3 text-sm`}>
                  Chọn tất cả
                </button>
                <button type="button" onClick={selectUnusedVisible} disabled={visibleList.length === 0} className={`${btnSecondary} px-3 text-sm`}>
                  Chọn ảnh chưa treo
                </button>
                {checkedIds.length >= 1 && (
                  <button type="button" onClick={clearSelection} className={`${btnSecondary} px-3 text-sm`}>
                    Bỏ chọn
                  </button>
                )}
                <span className="text-sm font-semibold text-fg">
                  Đã chọn {checkedIds.length} ảnh
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Thư mục đích để chuyển ảnh"
                    data-testid="bulk-move-select"
                    value={moveTarget}
                    onChange={(e) => setMoveTarget(e.target.value)}
                    disabled={checkedIds.length === 0 || moving}
                    className={`${inputCls} w-auto max-w-[220px]`}
                  >
                    <option value="">-- Chuyển vào phòng --</option>
                    <option value="__clear__">Bỏ khỏi thư mục</option>
                    <FolderOptions tree={folderTree} extraKeys={extraFolderKeys} />
                  </select>
                  <button
                    type="button"
                    data-testid="bulk-move-btn"
                    disabled={checkedIds.length === 0 || !moveTarget || moving}
                    onClick={() => moveImages(checkedIds, moveTarget === '__clear__' ? '' : moveTarget)}
                    className={`${btnSecondary} px-3 text-sm`}
                  >
                    {moving ? 'Đang chuyển…' : 'Chuyển'}
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="bulk-delete-btn"
                  disabled={checkedIds.length === 0 || bulkDeleting}
                  onClick={() => { setBulkError(''); setBulkConfirm(true); }}
                  className={`${btnDanger} ml-auto gap-1.5 px-4 text-sm`}
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                  <span>Xoá {checkedIds.length} ảnh đã chọn</span>
                </button>
              </div>
            </div>
          )}

          {folderFilter !== FOLDER_ALL && (
            <div
              data-testid="active-folder-bar"
              className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface px-4 py-2.5"
            >
              <span className="inline-flex items-center gap-2 text-sm font-bold text-fg">
                <FolderOpen aria-hidden="true" className="h-4 w-4 text-brand" />
                <span>
                  {folderFilter === FOLDER_UNFILED ? 'Chưa phân loại' : folderName(folderFilter)} ({visibleList.length})
                </span>
              </span>
              <button
                type="button"
                onClick={() => setFolderFilter(FOLDER_ALL)}
                className={`${btnSecondary} px-3 py-1 text-xs`}
              >
                Xem tất cả ảnh
              </button>
            </div>
          )}

          {bulkNotice && (
            <p role="status" className="rounded-control border border-line bg-brand-subtle px-4 py-2 text-sm font-semibold text-brand">
              {bulkNotice}
            </p>
          )}
          {!bulkConfirm && bulkError && (
            <p role="alert" className="rounded-control border border-warning bg-warning-soft px-4 py-2 text-sm font-semibold text-warning-foreground">
              {bulkError}
            </p>
          )}

          {list.length === 0 ? (
            <p className="text-fg-muted">Chưa có ảnh nào. Hãy tải ảnh đầu tiên lên.</p>
          ) : visibleList.length === 0 ? (
            <p className="text-fg-muted">
              {folderFilter !== FOLDER_ALL
                ? `Thư mục “${folderFilter === FOLDER_UNFILED ? 'Chưa phân loại' : folderName(folderFilter)}” chưa có ảnh khớp bộ lọc. Bạn có thể kéo thả ảnh vào khung tải lên phía trên để thêm thẳng vào thư mục này.`
                : 'Không tìm thấy ảnh nào khớp bộ lọc.'}
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" data-testid="image-grid">
              {visibleList.map(([id, img]) => {
                const isChecked = checkedSet.has(id);
                const hasDesc = hasImageContent(img);
                const ef = effectiveFolder(id, img, data.exhibits);
                return (
                  <li key={id} className="relative">
                    <label className="absolute left-2 top-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-control border border-line bg-surface/90 shadow-sm">
                      <input
                        type="checkbox"
                        data-testid={`select-image-${id}`}
                        aria-label={`Chọn ảnh ${img.title || 'chưa có tiêu đề'}`}
                        checked={isChecked}
                        onClick={(e) => { shiftPressedRef.current = e.shiftKey; }}
                        onChange={() => {
                          const shift = shiftPressedRef.current;
                          shiftPressedRef.current = false;
                          toggleCheck(id, shift);
                        }}
                        className="h-4 w-4 accent-primary"
                      />
                    </label>
                    <button
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(LIB_DRAG_TYPE, id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => setDropFolder(null)}
                      onClick={() => (id === selected ? null : guard(() => setSelected(id)))}
                      aria-pressed={selected === id}
                      data-image-id={id}
                      className={`block w-full overflow-hidden rounded-card border text-left transition-colors duration-fast hover:bg-surface-hover ${focusRing} ${
                        selected === id ? 'border-primary' : isChecked ? 'border-brand' : 'border-line'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/uploads/${id}-512.webp`} alt="" loading="lazy" draggable={false} className="aspect-square w-full bg-surface-muted object-cover" />
                      <span className="block space-y-0.5 p-3">
                        <span className="block truncate font-semibold text-fg">{img.title || 'Chưa có tiêu đề'}</span>
                        <span className="inline-flex max-w-full items-center gap-1 text-xs font-medium text-fg-secondary">
                          <Folder aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand" />
                          <span className="truncate">
                            {ef.key ? `${folderName(ef.key)}${ef.auto ? ' · tự động' : ''}` : 'Chưa phân loại'}
                          </span>
                        </span>
                        <span className="block text-sm text-fg-muted">
                          {usage[id]?.length ? `Đang treo (${usage[id].length})` : 'Chưa treo'}
                        </span>
                        <span className={`block text-xs font-semibold ${hasDesc ? 'text-brand' : 'text-fg-muted'}`}>
                          {hasDesc ? 'Đã có mô tả' : 'Chưa có mô tả'}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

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

      {bulkConfirm && (
        <ConfirmDialog
          title={`Xoá ${checkedIds.length} ảnh đã chọn?`}
          confirmLabel="Xoá ảnh"
          busy={bulkDeleting}
          onConfirm={confirmBulkDelete}
          onCancel={cancelBulkDelete}
        >
          {bulkUsedItems.length > 0 ? (
            <>
              <p>Một số ảnh đang được treo trên khung:</p>
              <ul className="mt-2 max-h-40 list-disc overflow-y-auto pl-5 text-sm">
                {bulkUsedItems.map((item) => (
                  <li key={item.id}>
                    <span className="font-semibold text-fg">{item.title}</span>: {item.places.join(', ')}
                  </li>
                ))}
              </ul>
              <p className="mt-2">Các khung này sẽ trống sau khi xoá. Việc xoá không hoàn tác được.</p>
            </>
          ) : (
            <p>Tất cả ảnh đã chọn đều chưa treo ở đâu. Việc xoá không hoàn tác được.</p>
          )}
          {bulkError && <p role="alert" className="mt-2 font-semibold text-warning-foreground">{bulkError}</p>}
        </ConfirmDialog>
      )}
    </section>
  );
}
