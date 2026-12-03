'use client';

/*
 * TRÌNH CHỈNH SỬA TRỰC QUAN 3D & THAY HÌNH TẠI CHỖ
 * Cho phép quản trị viên bấm trực tiếp vào phông sân khấu, màn hình, bảng hiệu, standee,
 * khung tranh hoặc quả cầu điểm thông tin trong không gian 3D để tải ảnh thay thế ngay.
 */

import React, { useMemo, useRef, useState, useEffect } from 'react';
import RoomView3D from './RoomView3D';
import {
  addProp,
  allPointsView,
  applyTargetTransform,
  deleteTargetTransform,
  effectiveSize,
  isWallFrame,
  minSafeRoomSize,
  moveExplicit,
  moveItem,
  movePoint,
  moveProp,
  moveSceneItem,
  pointView,
  PROP_MATERIAL_OPTIONS,
  PROP_PALETTE,
  removeProp,
  resetPoint,
  resetSceneItem,
  resetTargetTransform,
  rotateExplicit,
  rotateProp,
  rotateSceneItem,
  setPoint,
  setRoomSize,
  setSceneItemHidden,
  setWall,
  updateProp,
  updateSceneItem,
} from '@/lib/admin/roomEdit';
import { prepareImage } from '@/lib/admin/resizeImage';
import { getPublic, saveExhibits, updateImage, uploadBinaryAsset, uploadImage } from '@/lib/admin/api';
import { stripEmptyPieces } from '@/lib/admin/framePlan';
import { EXTRA_OVERRIDE_LIMITS, ROOM_SIZE_RANGE, safeExternalUrl } from '@/lib/data/schema';
import { isWallFrameOnOpenWall, LIMITS } from '../../lib/rooms/contract.js';
import { PROP_CATALOG, propDimensions } from '../../lib/rooms/props.js';
import { inspectGlbFile, MAX_PROP_TRIS } from '../../lib/admin/glbCheck.js';
import { btnDanger, btnPrimary, btnSecondary, focusRing, inputCls } from './ui';

const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const WALL_NAMES = { N: 'Bắc', E: 'Đông', S: 'Nam', W: 'Tây' };
const QUICK_BLOCK_BUTTONS = [
  ['block-box', '+ Khối hộp'],
  ['block-wall', '+ Tường lửng'],
  ['block-cylinder', '+ Khối trụ'],
  ['block-sphere', '+ Khối cầu'],
  ['block-arch', '+ Cổng vòm'],
  ['glb-model', '+ Mô hình .glb'],
];

export function buildLibraryItems(bootImages, searchQuery = '', limit = 10) {
  if (!bootImages || typeof bootImages !== 'object') return [];
  const entries = Object.entries(bootImages)
    .filter(
      ([id, img]) =>
        typeof id === 'string' &&
        id.length > 0 &&
        id !== '__proto__' &&
        img !== null &&
        typeof img === 'object',
    )
    .map(([id, img]) => ({ ...img, id }))
    .sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')));

  const q = typeof searchQuery === 'string' ? searchQuery.trim().toLowerCase() : '';
  const filtered = !q
    ? entries
    : entries.filter((img) =>
        [img.title, img.tag, img.author, img.id].some(
          (val) => typeof val === 'string' && val.toLowerCase().includes(q),
        ),
      );

  return Number.isFinite(limit) && limit > 0 ? filtered.slice(0, limit) : filtered;
}

async function saveExhibitsWithRetry({
  applyChange,
  bootExhibits = {},
  exhibitsRevision = 0,
  saveExhibitsFn = saveExhibits,
  getPublicFn = getPublic,
}) {
  const firstClean = stripEmptyPieces(applyChange(bootExhibits));
  try {
    const res = await saveExhibitsFn({ revision: exhibitsRevision, frames: firstClean });
    return {
      frames: firstClean,
      revision: res?.revision ?? exhibitsRevision,
      syncedImages: null,
    };
  } catch (err) {
    if (err?.status !== 409 || typeof getPublicFn !== 'function') throw err;
    const pub = await getPublicFn();
    const latestFrames = pub?.exhibits?.frames ?? {};
    const latestRevision = pub?.exhibits?.revision ?? 0;
    const syncedImages = pub?.images?.items ?? null;
    const mergedClean = stripEmptyPieces(applyChange(latestFrames));
    const retryRes = await saveExhibitsFn({ revision: latestRevision, frames: mergedClean });
    return {
      frames: mergedClean,
      revision: retryRes?.revision ?? latestRevision,
      syncedImages,
    };
  }
}

export async function assignFrameExhibit({
  exhibitKey,
  frameId,
  imageId,
  focusX = 0.5,
  focusY = 0.5,
  bootExhibits = {},
  exhibitsRevision = 0,
  saveExhibitsFn = saveExhibits,
  getPublicFn = getPublic,
}) {
  if (typeof exhibitKey !== 'string' || !exhibitKey.trim() || typeof frameId !== 'string' || !frameId.trim()) {
    throw new Error('Thiếu mã khung cần gán ảnh');
  }
  const cleanId = typeof imageId === 'string' ? imageId.trim() : '';
  if (!cleanId || cleanId === 'undefined') {
    throw new Error('Thiếu mã ảnh hợp lệ để gán lên bảng');
  }
  const fx = typeof focusX === 'number' && Number.isFinite(focusX) ? focusX : 0.5;
  const fy = typeof focusY === 'number' && Number.isFinite(focusY) ? focusY : 0.5;

  return saveExhibitsWithRetry({
    bootExhibits,
    exhibitsRevision,
    saveExhibitsFn,
    getPublicFn,
    applyChange: (sourceExhibits) => {
      const next = { ...(sourceExhibits || {}) };
      const mine = { ...(next[exhibitKey] ?? {}) };
      mine[frameId] = { imageId: cleanId, focusX: fx, focusY: fy };
      next[exhibitKey] = mine;
      return next;
    },
  });
}

export async function removeFrameExhibit({
  exhibitKey,
  frameId,
  bootExhibits = {},
  exhibitsRevision = 0,
  saveExhibitsFn = saveExhibits,
  getPublicFn = getPublic,
}) {
  if (typeof exhibitKey !== 'string' || !exhibitKey.trim() || typeof frameId !== 'string' || !frameId.trim()) {
    throw new Error('Thiếu mã khung cần gỡ ảnh');
  }

  return saveExhibitsWithRetry({
    bootExhibits,
    exhibitsRevision,
    saveExhibitsFn,
    getPublicFn,
    applyChange: (sourceExhibits) => {
      const next = { ...(sourceExhibits || {}) };
      const mine = { ...(next[exhibitKey] ?? {}) };
      delete mine[frameId];
      if (Object.keys(mine).length > 0) next[exhibitKey] = mine;
      else delete next[exhibitKey];
      return next;
    },
  });
}

export async function uploadAndAssignFrameImage({
  file,
  frameId,
  exhibitKey,
  bootImages = {},
  bootExhibits = {},
  exhibitsRevision = 0,
  prepareImageFn = prepareImage,
  uploadImageFn = uploadImage,
  saveExhibitsFn = saveExhibits,
  getPublicFn = getPublic,
  onUploadedImages,
}) {
  if (!file) throw new Error('Chưa chọn file ảnh cần tải lên');
  if (typeof frameId !== 'string' || !frameId.trim() || typeof exhibitKey !== 'string' || !exhibitKey.trim()) {
    throw new Error('Chưa chọn khung cần gán ảnh');
  }

  const { large, small, w, h } = await prepareImageFn(file);
  const title = String(file.name || '').replace(/\.[^.]+$/, '');
  const uploaded = await uploadImageFn({
    large,
    small,
    meta: { title, w, h },
  });

  const imageId = typeof uploaded?.imageId === 'string' ? uploaded.imageId.trim() : '';
  if (!imageId || imageId === 'undefined') {
    throw new Error('Máy chủ không trả về mã ảnh hợp lệ sau khi tải lên');
  }

  const imageRecord =
    uploaded?.image && typeof uploaded.image === 'object'
      ? { ...uploaded.image }
      : { title, w: w || 0, h: h || 0, createdAt: new Date().toISOString() };

  let nextImages = {
    ...(bootImages || {}),
    [imageId]: imageRecord,
  };
  onUploadedImages?.(nextImages);

  const assignRes = await assignFrameExhibit({
    exhibitKey,
    frameId,
    imageId,
    focusX: 0.5,
    focusY: 0.5,
    bootExhibits,
    exhibitsRevision,
    saveExhibitsFn,
    getPublicFn,
  });

  if (assignRes.syncedImages) {
    nextImages = {
      ...nextImages,
      ...assignRes.syncedImages,
      [imageId]: assignRes.syncedImages[imageId] ?? imageRecord,
    };
  }

  return {
    imageId,
    image: nextImages[imageId],
    images: nextImages,
    frames: assignRes.frames,
    revision: assignRes.revision,
  };
}

export async function savePopupMetadata({
  imageId,
  popupForm,
  bootImages = {},
  updateImageFn = updateImage,
}) {
  const cleanId = typeof imageId === 'string' ? imageId.trim() : '';
  if (!cleanId) throw new Error('Thiếu mã ảnh cần cập nhật');

  const linkTrim = typeof popupForm?.link === 'string' ? popupForm.link.trim() : '';
  if (linkTrim && !safeExternalUrl(linkTrim)) {
    throw new Error('Liên kết phải bắt đầu bằng https:// hoặc http://');
  }

  const payload = {
    title: popupForm?.title ?? '',
    description: popupForm?.description ?? '',
    author: popupForm?.author ?? '',
    year: popupForm?.year ?? '',
    link: linkTrim,
  };

  const res = await updateImageFn(cleanId, payload);
  const updatedRecord =
    res?.image && typeof res.image === 'object'
      ? res.image
      : { ...(bootImages?.[cleanId] || {}), ...payload };

  return {
    ...(bootImages || {}),
    [cleanId]: updatedRecord,
  };
}

export default function VisualRoomInspector({
  pieceId,
  piece,
  base,
  edit,
  override,
  isShell = false,
  shellScale = 1,
  baseColliders = [],
  defaultWallKinds = {},
  baseTris = 0,
  bootExhibits = {},
  bootImages = {},
  exhibitsRevision = 0,
  onUpdateExhibits,
  onUpdateImages,
  onCommit,
  onFlash,
  onNotice,
}) {
  const fileInputRef = useRef(null);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [sceneItems, setSceneItems] = useState([]);
  const [showFurnitureChips, setShowFurnitureChips] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingGlb, setUploadingGlb] = useState(false);
  const [savingPopup, setSavingPopup] = useState(false);
  const [showPopupEdit, setShowPopupEdit] = useState(false);
  const [popupForm, setPopupForm] = useState({ title: '', description: '', author: '', year: '', link: '' });
  const [searchImage, setSearchImage] = useState('');

  const displayZones = useMemo(() => base?.displayZones ?? {}, [base]);
  const displayZoneKeys = useMemo(() => Object.keys(displayZones), [displayZones]);
  const exhibitKey = isShell && !String(pieceId).startsWith('shell-') ? `shell-${pieceId}` : pieceId;
  const currentExhibits = useMemo(() => bootExhibits?.[exhibitKey] ?? {}, [bootExhibits, exhibitKey]);

  const frames = useMemo(() => edit?.frames ?? [], [edit]);
  const propsList = useMemo(() => edit?.props ?? [], [edit]);
  const metaWithWalls = useMemo(() => ({ ...base, walls: edit?.walls ?? base?.walls ?? {} }), [base, edit]);
  const visibleFrames = useMemo(
    () => frames.filter((f) => !isWallFrameOnOpenWall(metaWithWalls, f)),
    [frames, metaWithWalls],
  );
  const visibleZoneKeys = useMemo(
    () => displayZoneKeys.filter((zid) => visibleFrames.some((f) => f.id === zid)),
    [displayZoneKeys, visibleFrames],
  );
  const hiddenOpenWallFrameCount = frames.length - visibleFrames.length;
  const points = useMemo(() => (base && edit ? allPointsView(base, edit) : []), [base, edit]);
  const roomSize = useMemo(() => (!isShell && base?.size ? effectiveSize(base, edit) : null), [isShell, base, edit]);
  const safeBounds = useMemo(
    () => (!isShell && base?.size ? minSafeRoomSize(base, baseColliders, edit) : { minW: 7, minD: 7 }),
    [isShell, base, baseColliders, edit],
  );

  // Tự động chọn bề mặt nổi bật đầu tiên trong displayZones hoặc khung đầu tiên
  useEffect(() => {
    if (!selectedTarget) {
      if (visibleZoneKeys.length > 0) {
        setSelectedTarget({ kind: 'frame', id: visibleZoneKeys[0] });
      } else if (visibleFrames.length > 0) {
        setSelectedTarget({ kind: 'frame', id: visibleFrames[0].id });
      } else if (points.length > 0) {
        setSelectedTarget({ kind: 'point', id: points[0].id });
      } else if (propsList.length > 0) {
        setSelectedTarget({ kind: 'prop', id: propsList[0].id });
      }
    }
  }, [pieceId, visibleZoneKeys, visibleFrames, points, propsList, selectedTarget]);

  // Đổi mục tiêu khi chọn phòng khác
  useEffect(() => {
    if (visibleZoneKeys.length > 0) {
      setSelectedTarget({ kind: 'frame', id: visibleZoneKeys[0] });
    } else if (visibleFrames.length > 0) {
      setSelectedTarget({ kind: 'frame', id: visibleFrames[0].id });
    } else {
      setSelectedTarget(null);
    }
  }, [pieceId]); // eslint-disable-line react-hooks/exhaustive-deps

  const selFrameId = selectedTarget?.kind === 'frame' ? selectedTarget.id : null;
  const selFrame = useMemo(() => frames.find((f) => f.id === selFrameId) ?? null, [frames, selFrameId]);
  const selZone = useMemo(() => (selFrameId ? displayZones[selFrameId] ?? null : null), [displayZones, selFrameId]);
  const selExhibit = useMemo(() => (selFrameId ? currentExhibits[selFrameId] ?? null : null), [currentExhibits, selFrameId]);
  const selImage = useMemo(
    () => (selExhibit?.imageId ? bootImages[selExhibit.imageId] ?? null : null),
    [bootImages, selExhibit],
  );

  useEffect(() => {
    if (selImage) {
      setPopupForm({
        title: selImage.title || '',
        description: selImage.description || '',
        author: selImage.author || '',
        year: selImage.year || '',
        link: selImage.link || '',
      });
    }
  }, [selImage]);

  // Gán hoặc thay đổi ảnh trên khung
  const applyImageToFrame = async (frameId, imageId, focusX = 0.5, focusY = 0.5) => {
    try {
      const res = await assignFrameExhibit({
        exhibitKey,
        frameId,
        imageId,
        focusX,
        focusY,
        bootExhibits,
        exhibitsRevision,
      });
      if (res.syncedImages) {
        onUpdateImages?.({ ...bootImages, ...res.syncedImages });
      }
      onUpdateExhibits?.(res.frames, res.revision);
      onNotice?.('Đã lưu ảnh cho bảng thành công! Mô hình 3D đã hiển thị hình mới.');
    } catch (err) {
      onFlash?.(err.message || 'Lỗi lưu ảnh');
    }
  };

  // Tải ảnh từ máy tính lên
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selFrameId) return;
    setUploading(true);
    try {
      const res = await uploadAndAssignFrameImage({
        file,
        frameId: selFrameId,
        exhibitKey,
        bootImages,
        bootExhibits,
        exhibitsRevision,
        onUploadedImages: (imgs) => onUpdateImages?.(imgs),
      });
      onUpdateImages?.(res.images);
      onUpdateExhibits?.(res.frames, res.revision);
      onNotice?.('Đã lưu ảnh cho bảng thành công! Mô hình 3D đã hiển thị hình mới.');
    } catch (err) {
      onFlash?.(err.message || 'Không thể tải ảnh lên');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Gỡ ảnh khỏi bảng
  const handleRemoveExhibit = async () => {
    if (!selFrameId) return;
    try {
      const res = await removeFrameExhibit({
        exhibitKey,
        frameId: selFrameId,
        bootExhibits,
        exhibitsRevision,
      });
      if (res.syncedImages) {
        onUpdateImages?.({ ...bootImages, ...res.syncedImages });
      }
      onUpdateExhibits?.(res.frames, res.revision);
      onNotice?.('Đã gỡ ảnh. Bảng đã trở lại thiết kế chữ 3D gốc.');
    } catch (err) {
      onFlash?.(err.message || 'Lỗi gỡ ảnh');
    }
  };

  // Cập nhật tâm cắt ảnh (focusX, focusY)
  const handleFocusChange = async (fx, fy) => {
    if (!selFrameId || !selExhibit?.imageId) return;
    await applyImageToFrame(selFrameId, selExhibit.imageId, fx, fy);
  };

  // Lưu thông tin popup khi khách bấm xem ảnh
  const handleSavePopupMeta = async () => {
    if (!selExhibit?.imageId) return;
    const linkTrim = (popupForm.link || '').trim();
    if (linkTrim && !safeExternalUrl(linkTrim)) {
      onFlash?.('Liên kết phải bắt đầu bằng https:// hoặc http://');
      return;
    }
    setSavingPopup(true);
    try {
      const nextImages = await savePopupMetadata({
        imageId: selExhibit.imageId,
        popupForm,
        bootImages,
      });
      onUpdateImages?.(nextImages);
      onNotice?.('Đã cập nhật thông tin Popup khi bấm vào ảnh.');
      setShowPopupEdit(false);
    } catch (err) {
      onFlash?.(err.message || 'Lỗi cập nhật thông tin ảnh');
    } finally {
      setSavingPopup(false);
    }
  };

  // Lọc kho ảnh có sẵn
  const libraryList = useMemo(
    () => buildLibraryItems(bootImages, searchImage, 10),
    [bootImages, searchImage],
  );

  // Quản lý điểm thông tin & khối 3D đang chọn
  const selPointId = selectedTarget?.kind === 'point' ? selectedTarget.id : null;
  const pv = useMemo(() => (selPointId ? pointView(base, edit, selPointId) : null), [base, edit, selPointId]);
  const selPropId = selectedTarget?.kind === 'prop' ? selectedTarget.id : null;
  const selProp = useMemo(() => (selPropId ? propsList.find((p) => p.id === selPropId) ?? null : null), [propsList, selPropId]);
  const selPropDef = selProp ? PROP_CATALOG[selProp.kind] : null;
  const selPropDims = selProp ? propDimensions(selProp) : null;
  const selItemId = selectedTarget?.kind === 'item' ? selectedTarget.id : null;
  const selSceneItem = useMemo(
    () => (selItemId ? sceneItems.find((it) => it.id === selItemId) ?? null : null),
    [sceneItems, selItemId],
  );
  const selItemOverride = (selItemId ? edit?.items?.[selItemId] : null) ?? {};
  const hiddenItemIds = useMemo(
    () => Object.entries(edit?.items ?? {}).filter(([, v]) => v?.hidden === true).map(([k]) => k),
    [edit?.items],
  );

  const pickPropSpot = () => {
    const cx = base?.anchors?.hall?.x ?? base?.anchors?.center?.x ?? 0;
    const cz = base?.anchors?.hall?.z ?? base?.anchors?.center?.z ?? 0;
    const halfW = roomSize ? Math.max(0.5, roomSize.w / 2 - 0.8) : Infinity;
    const halfD = roomSize ? Math.max(0.5, roomSize.d / 2 - 0.8) : Infinity;
    const freeSpot = (x, z) => {
      if (Math.abs(x) > halfW || Math.abs(z) > halfD) return false;
      if (base?.spawn && Math.hypot(x - base.spawn.x, z - base.spawn.z) < 1.35) return false;
      return !propsList.some((p) => Math.hypot(p.x - x, p.z - z) < 0.85);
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

  const handleQuickAddBlock = (kind) => {
    const r = addProp(base, edit, kind, pickPropSpot());
    if (r.error) {
      onFlash?.(r.error);
      return;
    }
    onCommit(r.edit);
    setSelectedTarget({ kind: 'prop', id: r.id });
  };

  const handlePropGlbUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selProp) return;
    setUploadingGlb(true);
    try {
      const otherPropsTris = propsList
        .filter((p) => p.id !== selProp.id)
        .reduce((sum) => sum + 200, 0);
      const check = await inspectGlbFile(file, {
        baseTris,
        otherPropsTris,
        maxRoomTris: LIMITS.maxTriangles,
      });
      if (!check.ok) {
        onFlash?.(check.error);
        return;
      }
      const res = await uploadBinaryAsset(file);
      onCommit(updateProp(edit, selProp.id, { modelUrl: res.url }));
      onNotice?.(`Đã tải lên mô hình 3D (${check.tris} tam giác).`);
    } catch (err) {
      onFlash?.(err?.message || 'Không tải lên được file .glb.');
    } finally {
      setUploadingGlb(false);
    }
  };

  return (
    <div
      className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.55fr)_minmax(22rem,1fr)] gap-5"
      data-testid="visual-room-inspector"
    >
      {/* CỘT TRÁI: KHÔNG GIAN 3D TƯƠNG TÁC LỚN & THANH CHỌN NHANH */}
      <div className="space-y-3">
        {/* Thanh tuỳ biến không gian & thêm khối 3D nhanh */}
        <div className="space-y-2.5 rounded-card border border-line bg-surface p-3">
          {!isShell && base?.size && roomSize && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-fg-muted">Phá / Đổi tường:</span>
                {['N', 'E', 'S', 'W'].map((w) => {
                  const wk = edit?.walls?.[w]?.kind ?? defaultWallKinds?.[w] ?? base?.walls?.[w]?.kind ?? 'solid';
                  return (
                    <div key={w} className="inline-flex items-center gap-1 rounded-control border border-line bg-surface-muted px-2 py-1">
                      <span className="text-xs font-bold text-fg mr-0.5">{WALL_NAMES[w]}:</span>
                      {[
                        ['solid', 'Kín'],
                        ['glass', 'Kính'],
                        ['open', 'Mở'],
                      ].map(([kind, lbl]) => (
                        <button
                          key={kind}
                          type="button"
                          data-testid={`visual-wall-${w}-${kind}`}
                          aria-pressed={wk === kind}
                          onClick={() => onCommit(setWall(edit, w, { kind }))}
                          className={`rounded-control px-2 py-0.5 text-xs font-semibold transition-colors ${
                            wk === kind
                              ? 'bg-brand text-brand-foreground'
                              : 'bg-surface text-fg hover:bg-surface-hover'
                          } ${focusRing}`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>

              {hiddenOpenWallFrameCount > 0 && (
                <p className="text-xs text-fg-muted">
                  Đang tạm ẩn <strong>{hiddenOpenWallFrameCount}</strong> khung tranh trên tường mở (bấm lại Kín / Kính sẽ hiện lại nguyên trạng).
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-line pt-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-fg-muted">
                  Cỡ sàn phòng ({fmt(roomSize.w)} × {fmt(roomSize.d)} m):
                </span>
                <label className="inline-flex items-center gap-1.5 font-semibold text-fg">
                  <span>Rộng W</span>
                  <input
                    aria-label="Thanh kéo Rộng phòng W"
                    type="range"
                    min={safeBounds.minW}
                    max={ROOM_SIZE_RANGE.max}
                    step={0.2}
                    value={roomSize.w}
                    onChange={(e) =>
                      onCommit(setRoomSize(base, edit, { w: Number(e.target.value), d: roomSize.d }, baseColliders))
                    }
                    className="w-24 accent-brand"
                  />
                  <input
                    aria-label="Rộng phòng W (m)"
                    type="number"
                    min={safeBounds.minW}
                    max={ROOM_SIZE_RANGE.max}
                    step={0.05}
                    value={roomSize.w}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        onCommit(setRoomSize(base, edit, { w: v, d: roomSize.d }, baseColliders));
                      }
                    }}
                    className="w-20 rounded-control border border-line-strong bg-surface px-2 py-1 text-xs text-fg"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold text-fg">
                  <span>Sâu D</span>
                  <input
                    aria-label="Thanh kéo Sâu phòng D"
                    type="range"
                    min={safeBounds.minD}
                    max={ROOM_SIZE_RANGE.max}
                    step={0.2}
                    value={roomSize.d}
                    onChange={(e) =>
                      onCommit(setRoomSize(base, edit, { w: roomSize.w, d: Number(e.target.value) }, baseColliders))
                    }
                    className="w-24 accent-brand"
                  />
                  <input
                    aria-label="Sâu phòng D (m)"
                    type="number"
                    min={safeBounds.minD}
                    max={ROOM_SIZE_RANGE.max}
                    step={0.05}
                    value={roomSize.d}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        onCommit(setRoomSize(base, edit, { w: roomSize.w, d: v }, baseColliders));
                      }
                    }}
                    className="w-20 rounded-control border border-line-strong bg-surface px-2 py-1 text-xs text-fg"
                  />
                </label>
                <span className="text-fg-muted">
                  (Tối thiểu {fmt(safeBounds.minW)} × {fmt(safeBounds.minD)} m để giữ trọn nội thất)
                </span>
                {edit?.size && (
                  <button
                    type="button"
                    onClick={() => onCommit(setRoomSize(base, edit, null, baseColliders))}
                    className="font-semibold text-brand underline"
                  >
                    Về cỡ gốc ({fmt(base.size.w)} × {fmt(base.size.d)} m)
                  </button>
                )}
              </div>
            </>
          )}

          <div className={`flex flex-wrap items-center gap-1.5 ${!isShell && base?.size ? 'border-t border-line pt-2' : ''}`}>
            <span className="text-xs font-bold uppercase tracking-wider text-fg-muted mr-1">Thêm khối 3D:</span>
            {QUICK_BLOCK_BUTTONS.map(([kind, lbl]) => (
              <button
                key={kind}
                type="button"
                data-testid={`visual-add-${kind}`}
                disabled={propsList.length >= EXTRA_OVERRIDE_LIMITS.props}
                onClick={() => handleQuickAddBlock(kind)}
                className={`rounded-control border border-line-strong bg-surface-muted px-2.5 py-1 text-xs font-semibold text-fg hover:bg-surface-hover disabled:opacity-50 ${focusRing}`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Jump Chips */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-card border border-line bg-surface p-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-fg-muted mr-1">Vật thể:</span>

          {/* Nhóm displayZones nổi bật */}
          {visibleZoneKeys.map((zid) => {
            const z = displayZones[zid];
            const isAssigned = !!currentExhibits[zid]?.imageId;
            const isSelected = selectedTarget?.kind === 'frame' && selectedTarget.id === zid;
            return (
              <button
                key={zid}
                type="button"
                onClick={() => setSelectedTarget({ kind: 'frame', id: zid })}
                className={`inline-flex items-center rounded-control px-3 py-1.5 text-xs font-bold transition-colors ${
                  isSelected
                    ? 'bg-brand text-brand-foreground shadow-sm'
                    : 'bg-surface-muted text-fg hover:bg-surface-hover'
                } ${focusRing}`}
              >
                <span
                  className={`mr-1.5 h-2 w-2 rounded-full ${isAssigned ? 'bg-success' : 'bg-fg-muted'}`}
                  title={isAssigned ? 'Đã up ảnh riêng' : 'Dùng chữ 3D gốc'}
                />
                ✨ {z.label || zid}
              </button>
            );
          })}

          {/* Nhóm Khung ảnh thông thường */}
          {visibleFrames
            .filter((f) => !displayZones[f.id])
            .map((f) => {
              const isAssigned = !!currentExhibits[f.id]?.imageId;
              const isSelected = selectedTarget?.kind === 'frame' && selectedTarget.id === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedTarget({ kind: 'frame', id: f.id })}
                  className={`inline-flex items-center rounded-control px-2.5 py-1 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-brand text-brand-foreground shadow-sm'
                      : 'bg-surface-muted text-fg hover:bg-surface-hover'
                  } ${focusRing}`}
                >
                  <span
                    className={`mr-1.5 h-2 w-2 rounded-full ${isAssigned ? 'bg-success' : 'bg-fg-muted'}`}
                    title={isAssigned ? 'Có ảnh' : 'Khung trống'}
                  />
                  Khung {f.id}
                </button>
              );
            })}

          {/* Nhóm Điểm thông tin */}
          {points.map((p) => {
            const isSelected = selectedTarget?.kind === 'point' && selectedTarget.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedTarget({ kind: 'point', id: p.id })}
                className={`inline-flex items-center rounded-control px-2.5 py-1 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-accent text-brand shadow-sm'
                    : 'bg-surface-muted text-fg-secondary hover:bg-surface-hover'
                } ${focusRing}`}
              >
                📍 {p.title || p.id}
              </button>
            );
          })}

          {/* Nhóm Khối 3D & Đạo cụ */}
          {propsList.map((p) => {
            const isSelected = selectedTarget?.kind === 'prop' && selectedTarget.id === p.id;
            return (
              <button
                key={`prop-chip-${p.id}`}
                type="button"
                onClick={() => setSelectedTarget({ kind: 'prop', id: p.id })}
                className={`inline-flex items-center rounded-control px-2.5 py-1 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-brand text-brand-foreground shadow-sm'
                    : 'bg-surface-muted text-fg-secondary hover:bg-surface-hover'
                } ${focusRing}`}
              >
                🧊 {p.label || PROP_CATALOG[p.kind]?.label || p.id}
              </button>
            );
          })}

          {/* Nút mở rộng danh sách nội thất & vật thể có sẵn trong phòng */}
          {(sceneItems.length > 0 || hiddenItemIds.length > 0) && (
            <button
              type="button"
              onClick={() => setShowFurnitureChips((prev) => !prev)}
              aria-expanded={showFurnitureChips}
              className={`inline-flex items-center rounded-control border px-2.5 py-1 text-xs font-semibold transition-colors ${
                showFurnitureChips || selectedTarget?.kind === 'item'
                  ? 'border-brand bg-brand-subtle text-brand'
                  : 'border-line-strong bg-surface-muted text-fg-secondary hover:bg-surface-hover'
              } ${focusRing}`}
            >
              🪑 Nội thất ({sceneItems.filter((it) => !it.hidden).length}
              {hiddenItemIds.length > 0 ? ` · ${hiddenItemIds.length} ẩn` : ''})
            </button>
          )}
        </div>

        {showFurnitureChips && (sceneItems.length > 0 || hiddenItemIds.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-card border border-line bg-surface-muted p-2.5">
            {sceneItems
              .filter((it) => !it.hidden)
              .map((it) => {
                const isSelected = selectedTarget?.kind === 'item' && selectedTarget.id === it.id;
                const moved = Boolean(edit?.items?.[it.id]);
                return (
                  <button
                    key={`item-chip-${it.id}`}
                    type="button"
                    onClick={() => setSelectedTarget({ kind: 'item', id: it.id })}
                    className={`inline-flex items-center rounded-control px-2.5 py-1 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-brand text-brand-foreground shadow-sm'
                        : 'bg-surface text-fg-secondary hover:bg-surface-hover'
                    } ${focusRing}`}
                  >
                    {moved && <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-primary" title="Đã chỉnh vị trí/xoay" />}
                    🪑 {it.label || it.id}
                  </button>
                );
              })}
            {hiddenItemIds.map((hid) => (
              <button
                key={`item-hidden-${hid}`}
                type="button"
                onClick={() => {
                  onCommit(setSceneItemHidden(edit, hid, false));
                  setSelectedTarget({ kind: 'item', id: hid });
                }}
                className={`inline-flex items-center rounded-control border border-dashed border-line-strong bg-surface px-2.5 py-1 text-xs font-semibold text-fg-muted hover:bg-surface-hover ${focusRing}`}
                title="Bấm để hiện lại vật thể này"
              >
                ↺ Hiện {hid}
              </button>
            ))}
          </div>
        )}

        {/* Khung 3D tương tác lớn */}
        <div className="relative">
          <RoomView3D
            id={pieceId}
            piece={piece}
            override={override}
            isShell={isShell}
            shellScale={shellScale}
            exhibits={bootExhibits}
            images={bootImages}
            selectedTarget={selectedTarget}
            onPick={(target) => setSelectedTarget(target)}
            onSceneItemsChange={setSceneItems}
            onTransformTarget={(target, delta) => onCommit(applyTargetTransform(base, edit, target, delta))}
            onResetTarget={(target) => onCommit(resetTargetTransform(base, edit, target))}
            onDeleteTarget={(target) => {
              const r = deleteTargetTransform(base, edit, target);
              if (r?.error) {
                onFlash?.(r.error);
              } else if (r?.edit) {
                onCommit(r.edit);
                if (r.deleted || r.hidden) setSelectedTarget(null);
              }
            }}
            className="h-[64vh] min-h-[460px] w-full"
          />
        </div>

        <p className="text-xs text-fg-muted">
          💡 Bấm trực tiếp vào bất kỳ phông sân khấu, màn hình, bảng hiệu, standee, khung tranh hoặc quả cầu điểm thông tin trong 3D để tải ảnh thay thế ngay. Cũng có thể bấm vào bàn ghế nội thất rồi kéo mũi tên để dời / xoay tại chỗ (giữ Alt để bỏ bám lưới).
        </p>
      </div>

      {/* CỘT PHẢI: BẢNG CHỈNH SỬA TẠI CHỖ (UNIFIED INSPECTOR CARD) */}
      <div className="min-w-0 space-y-4">
        {selectedTarget?.kind === 'frame' && (
          <div className="space-y-4 rounded-panel border border-line bg-surface p-4">
            {/* Tiêu đề & Thông số bề mặt */}
            <div className="border-b border-line pb-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-extrabold text-fg">
                  {selZone?.label || `Khung ảnh ${selFrameId}`}
                </h3>
                {selZone && (
                  <span className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-xs font-bold text-brand">
                    Bảng 3D đặc biệt
                  </span>
                )}
              </div>
              {selFrame && (
                <p className="mt-1 text-xs text-fg-secondary">
                  Kích thước: <strong>{fmt(selFrame.w)} × {fmt(selFrame.h)} m</strong> · Vị trí:{' '}
                  {isWallFrame(selFrame) ? `Tường ${WALL_NAMES[selFrame.wall] || selFrame.wall}` : 'Standee / Đặt tự do'}
                </p>
              )}
            </div>

            {selFrame && (
              <section className="space-y-2.5 rounded-control border border-line bg-surface-muted p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase tracking-wider text-fg-muted">Vị trí & Góc xoay 3D</span>
                  <button
                    type="button"
                    onClick={() => onCommit(resetTargetTransform(base, edit, { kind: 'frame', id: selFrame.id }))}
                    className="font-semibold text-brand underline"
                  >
                    Về vị trí gốc
                  </button>
                </div>
                {isWallFrame(selFrame) ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="vf-offset" className="block font-semibold text-fg-secondary">Vị trí ngang (m)</label>
                      <input
                        id="vf-offset"
                        type="number"
                        step={0.05}
                        value={selFrame.offset ?? 0}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) onCommit(moveItem(base, edit, 'frame', selFrame.id, { offset: v }, { free: true }));
                        }}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="vf-y" className="block font-semibold text-fg-secondary">Độ cao tâm Y (m)</label>
                      <input
                        id="vf-y"
                        type="number"
                        step={0.05}
                        value={selFrame.y ?? 1.6}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) onCommit(moveItem(base, edit, 'frame', selFrame.id, { y: v }, { free: true }));
                        }}
                        className={inputCls}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="vf-x" className="block font-semibold text-fg-secondary">Toạ độ X (m)</label>
                        <input
                          id="vf-x"
                          type="number"
                          step={0.05}
                          value={selFrame.x ?? 0}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v)) onCommit(moveExplicit(base, edit, selFrame.id, { x: v }, { free: true }));
                          }}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label htmlFor="vf-z" className="block font-semibold text-fg-secondary">Toạ độ Z (m)</label>
                        <input
                          id="vf-z"
                          type="number"
                          step={0.05}
                          value={selFrame.z ?? 0}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v)) onCommit(moveExplicit(base, edit, selFrame.id, { z: v }, { free: true }));
                          }}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label htmlFor="vf-ey" className="block font-semibold text-fg-secondary">Độ cao Y (m)</label>
                        <input
                          id="vf-ey"
                          type="number"
                          step={0.05}
                          value={selFrame.y ?? 1.5}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v)) onCommit(moveExplicit(base, edit, selFrame.id, { y: v }, { free: true }));
                          }}
                          className={inputCls}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-fg-secondary">Góc xoay:</span>
                      <button type="button" onClick={() => onCommit(rotateExplicit(edit, selFrame.id, -45))} className={btnSecondary}>
                        -45°
                      </button>
                      <button type="button" onClick={() => onCommit(rotateExplicit(edit, selFrame.id, 45))} className={btnSecondary}>
                        +45°
                      </button>
                      <input
                        aria-label="Góc xoay bảng (độ)"
                        type="number"
                        step={15}
                        value={selFrame.rot ?? 0}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) onCommit(rotateExplicit(edit, selFrame.id, v - (selFrame.rot || 0)));
                        }}
                        className={`${inputCls} w-24`}
                      />
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* KHỐI 1: HÌNH ẢNH HIỂN THỊ TRÊN BẢNG (UP HÌNH THAY THẾ TẠI CHỖ) */}
            <section className="space-y-3 rounded-control border border-line bg-surface-muted p-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-fg">Hình ảnh hiển thị trên bảng này</h4>
                {selExhibit?.imageId && selImage && (
                  <span className="text-xs font-semibold text-success">Đang phủ ảnh riêng</span>
                )}
              </div>

              {selExhibit?.imageId && selImage ? (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-control border border-line bg-surface">
                    <img
                      src={`/uploads/${encodeURIComponent(selExhibit.imageId)}-512.webp`}
                      alt={selImage.title || ''}
                      className="max-h-48 w-full object-contain"
                    />
                  </div>

                  {/* Chỉnh tâm cắt ảnh */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label htmlFor="fx-range" className="block font-semibold text-fg-secondary">
                        Tâm ngang (X): {Math.round((selExhibit.focusX ?? 0.5) * 100)}%
                      </label>
                      <input
                        id="fx-range"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={selExhibit.focusX ?? 0.5}
                        onChange={(e) => handleFocusChange(Number(e.target.value), selExhibit.focusY ?? 0.5)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label htmlFor="fy-range" className="block font-semibold text-fg-secondary">
                        Tâm dọc (Y): {Math.round((selExhibit.focusY ?? 0.5) * 100)}%
                      </label>
                      <input
                        id="fy-range"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={selExhibit.focusY ?? 0.5}
                        onChange={(e) => handleFocusChange(selExhibit.focusX ?? 0.5, Number(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  </div>

                  {/* Nút hành động ảnh */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className={btnSecondary}
                    >
                      {uploading ? 'Đang tải…' : 'Tải ảnh khác thay thế'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveExhibit}
                      className={btnDanger}
                    >
                      Gỡ ảnh (dùng chữ 3D gốc)
                    </button>
                  </div>

                  {/* Phần mở rộng sửa Popup khi khách bấm vào */}
                  <div className="border-t border-line pt-2">
                    <button
                      type="button"
                      onClick={() => setShowPopupEdit(!showPopupEdit)}
                      className="text-xs font-bold text-brand underline"
                    >
                      {showPopupEdit ? '▲ Thu gọn thông tin Popup' : '▼ Sửa tiêu đề & mô tả Popup khi khách bấm vào ảnh'}
                    </button>

                    {showPopupEdit && (
                      <div className="mt-3 space-y-2 rounded-control border border-line bg-surface p-3 text-xs">
                        <div>
                          <label htmlFor="pop-title" className="block font-semibold text-fg">Tiêu đề tác phẩm</label>
                          <input
                            id="pop-title"
                            type="text"
                            value={popupForm.title}
                            onChange={(e) => setPopupForm({ ...popupForm, title: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label htmlFor="pop-desc" className="block font-semibold text-fg">Mô tả chi tiết</label>
                          <textarea
                            id="pop-desc"
                            rows={2}
                            value={popupForm.description}
                            onChange={(e) => setPopupForm({ ...popupForm, description: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label htmlFor="pop-auth" className="block font-semibold text-fg">Tác giả</label>
                            <input
                              id="pop-auth"
                              type="text"
                              value={popupForm.author}
                              onChange={(e) => setPopupForm({ ...popupForm, author: e.target.value })}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label htmlFor="pop-year" className="block font-semibold text-fg">Năm</label>
                            <input
                              id="pop-year"
                              type="text"
                              value={popupForm.year}
                              onChange={(e) => setPopupForm({ ...popupForm, year: e.target.value })}
                              className={inputCls}
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor="pop-link" className="block font-semibold text-fg">Liên kết (https://...)</label>
                          <input
                            id="pop-link"
                            type="url"
                            placeholder="https://..."
                            value={popupForm.link}
                            onChange={(e) => setPopupForm({ ...popupForm, link: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <button
                          type="button"
                          disabled={savingPopup}
                          onClick={handleSavePopupMeta}
                          className={`${btnPrimary} mt-1 w-full`}
                        >
                          {savingPopup ? 'Đang lưu…' : 'Lưu thông tin Popup'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-fg-muted leading-relaxed">
                    {selZone
                      ? 'Đang hiển thị thiết kế chữ 3D mặc định. Tải ảnh lên bên dưới nếu bạn muốn phủ hình thiết kế riêng lên bảng này.'
                      : 'Khung chưa có ảnh. Tải ảnh mới từ máy hoặc chọn ảnh có sẵn trong Kho ảnh.'}
                  </p>

                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className={`${btnPrimary} w-full`}
                  >
                    {uploading ? 'Đang tải lên…' : '+ Tải ảnh từ máy lên bảng này'}
                  </button>

                  {/* Lưới chọn nhanh ảnh từ Kho ảnh */}
                  <div className="border-t border-line pt-2">
                    <div className="flex items-center justify-between pb-1.5">
                      <span className="text-xs font-bold text-fg-secondary">Hoặc chọn nhanh từ Kho ảnh</span>
                      <input
                        type="text"
                        placeholder="Tìm ảnh…"
                        value={searchImage}
                        onChange={(e) => setSearchImage(e.target.value)}
                        className="rounded-control border border-line bg-surface px-2 py-0.5 text-xs text-fg"
                      />
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 max-h-36 overflow-y-auto p-1">
                      {libraryList.map((img) => (
                        <button
                          key={img.id}
                          type="button"
                          title={img.title || img.id}
                          aria-label={img.title || `Chọn ảnh ${img.id}`}
                          onClick={() => applyImageToFrame(selFrameId, img.id)}
                          className={`relative aspect-square overflow-hidden rounded-control border border-line bg-surface hover:border-brand ${focusRing}`}
                        >
                          <img
                            src={`/uploads/${encodeURIComponent(img.id)}-512.webp`}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                      {libraryList.length === 0 && (
                        <p className="col-span-5 py-2 text-center text-xs text-fg-muted">
                          Chưa có ảnh phù hợp trong Kho ảnh.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Input file ẩn */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </section>

            {/* KHỐI 2: NHÃN ĐIỂM THÔNG TIN LIÊN KẾT (pointId) */}
            {selZone?.pointId && (
              <section className="space-y-3 rounded-control border border-line bg-surface-muted p-3">
                {(() => {
                  const linkedPt = pointView(base, edit, selZone.pointId);
                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-extrabold text-fg">Viên thuốc nổi 3D liên kết</h4>
                        <span className="rounded-full bg-brand-subtle px-2 py-0.5 text-[11px] font-bold text-brand">
                          {selZone.pointId}
                        </span>
                      </div>
                      <p className="text-xs text-fg-muted">
                        Dòng chữ viên thuốc trắng viền xanh trôi lơ lửng bên cạnh bảng trong không gian 3D.
                      </p>

                      <div className="space-y-2">
                        <div>
                          <label htmlFor="lp-title" className="block text-xs font-semibold text-fg">Tiêu đề nhãn nổi</label>
                          <input
                            id="lp-title"
                            type="text"
                            value={linkedPt.title}
                            onChange={(e) => onCommit(setPoint(base, edit, selZone.pointId, { title: e.target.value }))}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label htmlFor="lp-tag" className="block text-xs font-semibold text-fg">Nhãn danh mục</label>
                          <input
                            id="lp-tag"
                            type="text"
                            value={linkedPt.tag}
                            onChange={(e) => onCommit(setPoint(base, edit, selZone.pointId, { tag: e.target.value }))}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label htmlFor="lp-desc" className="block text-xs font-semibold text-fg">Mô tả khi bấm</label>
                          <textarea
                            id="lp-desc"
                            rows={2}
                            value={linkedPt.desc}
                            onChange={(e) => onCommit(setPoint(base, edit, selZone.pointId, { desc: e.target.value }))}
                            className={inputCls}
                          />
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            id="lp-hidden"
                            type="checkbox"
                            checked={linkedPt.hidden}
                            onChange={(e) => onCommit(setPoint(base, edit, selZone.pointId, { hidden: e.target.checked }))}
                            className="h-4 w-4 rounded-control border-line"
                          />
                          <label htmlFor="lp-hidden" className="text-xs font-semibold text-fg">
                            Ẩn nhãn nổi này trong tour
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </section>
            )}
          </div>
        )}

        {/* KHI CHỌN QUẢ CẦU ĐIỂM THÔNG TIN */}
        {selectedTarget?.kind === 'point' && pv && (
          <div className="space-y-4 rounded-panel border border-line bg-surface p-4">
            <div className="border-b border-line pb-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-extrabold text-fg">Điểm thông tin 📍 {pv.id}</h3>
                {pv.edited && (
                  <button
                    type="button"
                    onClick={() => onCommit(resetPoint(edit, pv.id))}
                    className="text-xs text-brand underline"
                  >
                    Về mặc định
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-fg-muted">
                Toạ độ trong phòng: X {fmt(pv.x)} m · Y {fmt(pv.y)} m · Z {fmt(pv.z)} m
              </p>
            </div>

            {typeof pv.x === 'number' && typeof pv.z === 'number' && (
              <div className="grid grid-cols-3 gap-2 rounded-control border border-line bg-surface-muted p-3 text-xs">
                <div>
                  <label htmlFor="vpt-x" className="block font-semibold text-fg-secondary">Toạ độ X (m)</label>
                  <input
                    id="vpt-x"
                    type="number"
                    step={0.05}
                    value={pv.x}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCommit(movePoint(base, edit, pv.id, { x: v }, { free: true }));
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="vpt-y" className="block font-semibold text-fg-secondary">Độ cao Y (m)</label>
                  <input
                    id="vpt-y"
                    type="number"
                    step={0.05}
                    value={pv.y ?? 1.5}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCommit(movePoint(base, edit, pv.id, { y: v }, { free: true }));
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="vpt-z" className="block font-semibold text-fg-secondary">Toạ độ Z (m)</label>
                  <input
                    id="vpt-z"
                    type="number"
                    step={0.05}
                    value={pv.z}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCommit(movePoint(base, edit, pv.id, { z: v }, { free: true }));
                    }}
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label htmlFor="pt-title" className="block text-xs font-semibold text-fg">Tiêu đề viên thuốc nổi</label>
                <input
                  id="pt-title"
                  type="text"
                  value={pv.title}
                  onChange={(e) => onCommit(setPoint(base, edit, pv.id, { title: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="pt-tag" className="block text-xs font-semibold text-fg">Nhãn danh mục</label>
                <input
                  id="pt-tag"
                  type="text"
                  value={pv.tag}
                  onChange={(e) => onCommit(setPoint(base, edit, pv.id, { tag: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="pt-desc" className="block text-xs font-semibold text-fg">Mô tả khi bấm</label>
                <textarea
                  id="pt-desc"
                  rows={3}
                  value={pv.desc}
                  onChange={(e) => onCommit(setPoint(base, edit, pv.id, { desc: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  id="pt-hidden"
                  type="checkbox"
                  checked={pv.hidden}
                  onChange={(e) => onCommit(setPoint(base, edit, pv.id, { hidden: e.target.checked }))}
                  className="h-4 w-4 rounded-control border-line"
                />
                <label htmlFor="pt-hidden" className="text-xs font-semibold text-fg">
                  Ẩn điểm thông tin này trong tour
                </label>
              </div>
            </div>
          </div>
        )}

        {/* KHI CHỌN KHỐI HÌNH HỌC 3D / ĐẠO CỤ */}
        {selectedTarget?.kind === 'prop' && selProp && selPropDims && (
          <div className="space-y-4 rounded-panel border border-line bg-surface p-4" data-testid="visual-prop-inspector">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-fg">
                  🧊 {selPropDef?.label ?? selProp.kind} ({selProp.id})
                </h3>
                <p className="mt-0.5 text-xs text-fg-muted">
                  X {fmt(selProp.x)} m · Z {fmt(selProp.z)} m · Y {fmt(selPropDims.y)} m · xoay {selProp.rot || 0}°
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCommit(removeProp(edit, selProp.id));
                  setSelectedTarget(null);
                }}
                className={btnDanger}
              >
                Xoá khối
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="vp-label" className="block font-semibold text-fg">Nhãn gợi nhớ (tối đa 80 ký tự)</label>
                <input
                  id="vp-label"
                  type="text"
                  maxLength={80}
                  value={selProp.label ?? ''}
                  onChange={(e) => onCommit(updateProp(edit, selProp.id, { label: e.target.value }))}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="vp-x" className="block font-semibold text-fg-secondary">Toạ độ X (m)</label>
                  <input
                    id="vp-x"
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
                <div>
                  <label htmlFor="vp-z" className="block font-semibold text-fg-secondary">Toạ độ Z (m)</label>
                  <input
                    id="vp-z"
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
                <div>
                  <label htmlFor="vp-y" className="block font-semibold text-fg-secondary">Độ cao Y (m)</label>
                  <input
                    id="vp-y"
                    type="number"
                    min={0}
                    max={6}
                    step={0.1}
                    value={selPropDims.y}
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

              {selPropDef?.isCustomBlock ? (
                <div className="space-y-2.5 rounded-control border border-line bg-surface-muted p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-fg">
                      Kích thước ({fmt(selPropDims.w)} × {fmt(selPropDims.d)} × {fmt(selPropDims.h)} m)
                    </span>
                    {(selProp.w !== undefined || selProp.d !== undefined || selProp.h !== undefined) && (
                      <button
                        type="button"
                        onClick={() => onCommit(updateProp(edit, selProp.id, { w: null, d: null, h: null }))}
                        className="font-semibold text-brand underline"
                      >
                        Mặc định
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="vp-w" className="block font-semibold text-fg">Rộng W</label>
                      <input
                        id="vp-w"
                        type="number"
                        min={0.2}
                        max={20}
                        step={0.05}
                        value={selPropDims.w}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) onCommit(updateProp(edit, selProp.id, { w: Math.min(20, Math.max(0.2, v)) }));
                        }}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="vp-d" className="block font-semibold text-fg">Sâu D</label>
                      <input
                        id="vp-d"
                        type="number"
                        min={0.2}
                        max={20}
                        step={0.05}
                        value={selPropDims.d}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) onCommit(updateProp(edit, selProp.id, { d: Math.min(20, Math.max(0.2, v)) }));
                        }}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="vp-h" className="block font-semibold text-fg">Cao H</label>
                      <input
                        id="vp-h"
                        type="number"
                        min={0.1}
                        max={8}
                        step={0.05}
                        value={selPropDims.h}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) onCommit(updateProp(edit, selProp.id, { h: Math.min(8, Math.max(0.1, v)) }));
                        }}
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="font-semibold text-fg mr-1">Chất liệu:</span>
                    {PROP_MATERIAL_OPTIONS.map((m) => {
                      const activeMat = selProp.material ?? selPropDef.defaultMaterial ?? 'wallPaint';
                      return (
                        <button
                          key={m.kind}
                          type="button"
                          aria-pressed={activeMat === m.kind}
                          onClick={() => onCommit(updateProp(edit, selProp.id, { material: m.kind }))}
                          className={`rounded-control border px-2.5 py-1 text-xs font-semibold ${
                            activeMat === m.kind
                              ? 'border-brand bg-brand-subtle text-brand'
                              : 'border-line-strong bg-surface text-fg hover:bg-surface-hover'
                          } ${focusRing}`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 rounded-control border border-line bg-surface-muted p-3">
                  <label htmlFor="vp-scale" className="block font-semibold text-fg">
                    Tỉ lệ phóng ({fmt(selProp.scale ?? (selProp.kind === 'glb-model' ? 1.6 : 0.75))})
                  </label>
                  <input
                    id="vp-scale"
                    type="range"
                    min={0.3}
                    max={4}
                    step={0.05}
                    value={selProp.scale ?? (selProp.kind === 'glb-model' ? 1.6 : 0.75)}
                    onChange={(e) => onCommit(updateProp(edit, selProp.id, { scale: Number(e.target.value) }))}
                    className="w-full accent-brand"
                  />
                  {selPropDef?.supportsModel && (
                    <div className="space-y-1.5 border-t border-line pt-2">
                      <label htmlFor="vp-glb" className="block font-semibold text-fg">
                        Tải mô hình .glb (tối đa {MAX_PROP_TRIS} tam giác)
                      </label>
                      <input
                        id="vp-glb"
                        type="file"
                        accept=".glb,model/gltf-binary"
                        disabled={uploadingGlb}
                        onChange={handlePropGlbUpload}
                        className="block w-full text-xs text-fg-secondary"
                      />
                      {selProp.modelUrl && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-fg-muted">{selProp.modelUrl}</span>
                          <button
                            type="button"
                            onClick={() => onCommit(updateProp(edit, selProp.id, { modelUrl: null }))}
                            className="font-semibold text-primary-strong underline"
                          >
                            Gỡ
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-fg">Góc xoay:</span>
                <button type="button" onClick={() => onCommit(rotateProp(edit, selProp.id, -45))} className={btnSecondary}>
                  -45°
                </button>
                <button type="button" onClick={() => onCommit(rotateProp(edit, selProp.id, 45))} className={btnSecondary}>
                  +45°
                </button>
                <input
                  aria-label="Góc xoay khối (độ)"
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

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-fg">Màu sắc:</span>
                <button
                  type="button"
                  onClick={() => onCommit(updateProp(edit, selProp.id, { color: null }))}
                  className={`rounded-control border px-2.5 py-1 text-xs font-semibold ${
                    !selProp.color
                      ? 'border-brand bg-brand-subtle text-brand'
                      : 'border-line-strong bg-surface text-fg hover:bg-surface-hover'
                  } ${focusRing}`}
                >
                  Mặc định
                </button>
                {PROP_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    aria-label={c.label}
                    onClick={() => onCommit(updateProp(edit, selProp.id, { color: c.hex }))}
                    className={`h-touch w-touch rounded-control border-2 ${
                      selProp.color === c.hex ? 'border-primary' : 'border-line-strong'
                    } ${focusRing}`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Chọn màu khối tuỳ ý"
                  title="Chọn màu khối tuỳ ý"
                  value={selProp.color ?? PROP_CATALOG[selProp.kind]?.defaultColor ?? PROP_PALETTE[0].hex}
                  onChange={(e) => onCommit(updateProp(edit, selProp.id, { color: e.target.value.toUpperCase() }))}
                  className={`h-touch w-touch cursor-pointer rounded-control border border-line-strong bg-surface p-0.5 ${focusRing}`}
                />
              </div>

              <label className="flex min-h-touch cursor-pointer items-center gap-2 text-xs text-fg">
                <input
                  type="checkbox"
                  checked={selProp.collidable !== false}
                  onChange={(e) =>
                    onCommit(updateProp(edit, selProp.id, { collidable: e.target.checked ? null : false }))
                  }
                  className={`h-4 w-4 rounded-control accent-brand ${focusRing}`}
                />
                <span className="font-semibold">Chặn lối đi (va chạm người đi)</span>
              </label>
            </div>
          </div>
        )}

        {/* KHI CHỌN VẬT THỂ NỘI THẤT CÓ SẴN TRONG PHÒNG */}
        {selectedTarget?.kind === 'item' && (
          <div className="space-y-4 rounded-panel border border-line bg-surface p-4" data-testid="visual-item-inspector">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-fg">
                  🪑 {selSceneItem?.label || selItemId}
                </h3>
                <p className="mt-0.5 text-xs text-fg-muted">
                  Mã: <code>{selItemId}</code>
                  {selSceneItem?.currentCenter && (
                    <> · Tâm X {fmt(selSceneItem.currentCenter.x)} · Y {fmt(selSceneItem.currentCenter.y)} · Z {fmt(selSceneItem.currentCenter.z)} m</>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCommit(resetSceneItem(edit, selItemId))}
                disabled={!edit?.items?.[selItemId]}
                className={`${btnSecondary} disabled:opacity-50`}
              >
                Về vị trí gốc
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="vi-dx" className="block font-semibold text-fg-secondary">Dịch X (dx m)</label>
                  <input
                    id="vi-dx"
                    type="number"
                    step={0.05}
                    value={selItemOverride.dx ?? 0}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCommit(moveSceneItem(base, edit, selItemId, { dx: v }, { free: true }));
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="vi-dz" className="block font-semibold text-fg-secondary">Dịch Z (dz m)</label>
                  <input
                    id="vi-dz"
                    type="number"
                    step={0.05}
                    value={selItemOverride.dz ?? 0}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCommit(moveSceneItem(base, edit, selItemId, { dz: v }, { free: true }));
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="vi-dy" className="block font-semibold text-fg-secondary">Dịch Y (dy m)</label>
                  <input
                    id="vi-dy"
                    type="number"
                    step={0.05}
                    value={selItemOverride.dy ?? 0}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCommit(moveSceneItem(base, edit, selItemId, { dy: v }, { free: true }));
                    }}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-fg">Góc xoay:</span>
                <button type="button" onClick={() => onCommit(rotateSceneItem(edit, selItemId, -45))} className={btnSecondary}>
                  -45°
                </button>
                <button type="button" onClick={() => onCommit(rotateSceneItem(edit, selItemId, 45))} className={btnSecondary}>
                  +45°
                </button>
                <input
                  aria-label="Góc xoay vật thể (độ)"
                  type="number"
                  min={-360}
                  max={360}
                  step={15}
                  value={selItemOverride.rot ?? 0}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v) && v >= -360 && v <= 360) {
                      onCommit(updateSceneItem(edit, selItemId, { rot: v }));
                    }
                  }}
                  className={`${inputCls} w-24`}
                />
              </div>

              <label className="flex min-h-touch cursor-pointer items-center gap-2 text-xs text-fg">
                <input
                  type="checkbox"
                  checked={selItemOverride.hidden === true}
                  onChange={(e) => onCommit(setSceneItemHidden(edit, selItemId, e.target.checked))}
                  className={`h-4 w-4 rounded-control accent-brand ${focusRing}`}
                />
                <span className="font-semibold">Ẩn vật thể này khỏi phòng (cũng bỏ vùng va chạm)</span>
              </label>
            </div>
          </div>
        )}

        {/* HỘP HƯỚNG DẪN KHI CHƯA CHỌN MỤC TIÊU */}
        {!selectedTarget && (
          <div className="space-y-2 rounded-panel border border-line bg-surface p-4 text-sm text-fg-muted">
            <h3 className="font-extrabold text-fg">Chọn vật thể trong không gian 3D</h3>
            <p>
              Bấm trực tiếp vào bất kỳ khung tranh, phông bảng, điểm thông tin 📍 hoặc khối 3D 🧊 ở khung nhìn bên trái để chỉnh sửa ngay tại chỗ.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
