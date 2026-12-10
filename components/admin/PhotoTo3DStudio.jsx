'use client';

/*
 * STUDIO DỰNG 3D TỪ ẢNH -> PAGE & UNITY:
 * - Tải lên ảnh sa bàn / mặt bằng 2D, ảnh 360° (tự cắt cubemap) và ảnh chụp nội thất tham chiếu.
 * - Dựng ngay phòng 3D hợp chuẩn (0 lỗi, 0 cảnh báo) đưa lên trang Tour (Page).
 * - Xuất trực tiếp .glb + manifest sang thư mục unity-export/ và kích hoạt Unity Editor dựng lại cảnh 1 chạm.
 * - Lưu trọn bộ ảnh gốc + blueprint.json để AI đọc và vẽ chi tiết kiến trúc tinh xảo hơn khi cần.
 */

import React, { useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import {
  Box,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FolderSync,
  ImagePlus,
  Layers,
  Map as MapIcon,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  buildStudio3DRoom,
  getPublic,
  listStudioBlueprints,
  syncStudio3DToUnity,
} from '@/lib/admin/api';
import { studioDirty } from '@/lib/admin/dirty';
import { createRoomCtx } from '@/lib/rooms/ctx';
import { disposeTree } from '@/lib/rooms/dispose';
import { instantiatePiece, loadPiece, roomUrl } from '@/lib/rooms/loader';
import { buildUnityManifest, exportGroupToGlb } from '@/lib/rooms/unityGlb';
import { btnPrimary, btnSecondary, inputCls } from './ui';

const fieldLabel = 'mb-1 block text-xs font-semibold text-fg-secondary';

const UNITY_PATH_KEY = 'umt_studio_unity_project_path';

function slugifyId(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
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

export default function PhotoTo3DStudio({ onDirtyChange }) {
  const [floors, setFloors] = useState([{ id: '1', name: 'Tầng 1' }]);
  const [blueprints, setBlueprints] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const [roomName, setRoomName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [idEdited, setIdEdited] = useState(false);
  const [floorId, setFloorId] = useState('1');
  const [w, setW] = useState('12');
  const [d, setD] = useState('9');
  const [h, setH] = useState('4.2');
  const [posX, setPosX] = useState('0');
  const [posZ, setPosZ] = useState('0');
  const [rot, setRot] = useState('0');
  const [doorWall, setDoorWall] = useState('S');
  const [theme, setTheme] = useState('sang-hien-dai');
  const [summary, setSummary] = useState('');

  const [publishNow, setPublishNow] = useState(true);
  const [overwrite, setOverwrite] = useState(false);
  const [applyPlanToFloor, setApplyPlanToFloor] = useState(false);
  const [pad360, setPad360] = useState(true);

  const [planFile, setPlanFile] = useState(null);
  const [panoFile, setPanoFile] = useState(null);
  const [refFiles, setRefFiles] = useState([]);
  const [planPreview, setPlanPreview] = useState('');
  const [panoPreview, setPanoPreview] = useState('');

  const [unityProjectPath, setUnityProjectPath] = useState('');
  const [busyBuild, setBusyBuild] = useState(false);
  const [busyUnityId, setBusyUnityId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [result, setResult] = useState(null);
  const [copiedId, setCopiedId] = useState('');

  const refreshData = useCallback(async () => {
    setLoadingList(true);
    try {
      const [pub, bp] = await Promise.all([getPublic(), listStudioBlueprints()]);
      const list = Array.isArray(pub?.site?.floors) && pub.site.floors.length > 0
        ? pub.site.floors
        : [{ id: '1', name: 'Tầng 1' }];
      setFloors(list);
      setFloorId((prev) => (list.some((f) => String(f.id) === String(prev)) ? prev : String(list.find((f) => f.kind !== 'campus')?.id || list[0].id)));
      setBlueprints(Array.isArray(bp?.jobs) ? bp.jobs : []);
    } catch (e) {
      setErrorMsg(e?.message || 'Không tải được dữ liệu Studio 3D.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
    try {
      const saved = window.localStorage.getItem(UNITY_PATH_KEY);
      if (saved) setUnityProjectPath(saved);
    } catch {
      // ignore storage errors
    }
  }, [refreshData]);

  useEffect(() => {
    onDirtyChange?.(studioDirty({ roomName, planFile, panoFile, refFiles }));
    return () => onDirtyChange?.(false);
  }, [roomName, planFile, panoFile, refFiles, onDirtyChange]);

  useEffect(() => {
    if (!planFile) {
      setPlanPreview('');
      return;
    }
    const url = URL.createObjectURL(planFile);
    setPlanPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [planFile]);

  useEffect(() => {
    if (!panoFile) {
      setPanoPreview('');
      return;
    }
    const url = URL.createObjectURL(panoFile);
    setPanoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [panoFile]);

  const handleNameChange = (val) => {
    setRoomName(val);
    if (!idEdited) setRoomId(slugifyId(val));
  };

  const handleUnityPathChange = (val) => {
    setUnityProjectPath(val);
    try {
      window.localStorage.setItem(UNITY_PATH_KEY, val);
    } catch {
      // ignore
    }
  };

  const handleCopyPrompt = async (id, promptText) => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? '' : prev)), 2200);
    } catch {
      setStatusMsg('Không copy tự động được — bạn hãy bôi đen sao chép câu lệnh bên dưới.');
    }
  };

  const handleBuild = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    const cleanId = slugifyId(roomId || roomName);
    if (!cleanId) {
      setErrorMsg('Hãy nhập Tên phòng hoặc Mã phòng hợp lệ.');
      return;
    }
    if (!planFile && !panoFile && refFiles.length === 0) {
      setErrorMsg('Hãy chọn ít nhất 1 ảnh (ảnh sa bàn / mặt bằng, ảnh 360° hoặc ảnh nội thất tham chiếu).');
      return;
    }

    setBusyBuild(true);
    try {
      const form = new FormData();
      form.append('roomId', cleanId);
      form.append('roomName', roomName.trim() || cleanId);
      form.append('floorId', String(floorId));
      form.append('w', String(w));
      form.append('d', String(d));
      form.append('h', String(h));
      form.append('x', String(posX));
      form.append('z', String(posZ));
      form.append('rot', String(rot));
      form.append('doorWall', doorWall);
      form.append('theme', theme);
      form.append('summary', summary);
      form.append('publishNow', publishNow ? '1' : '0');
      form.append('overwrite', overwrite ? '1' : '0');
      form.append('applyPlanToFloor', applyPlanToFloor ? '1' : '0');
      form.append('pad360', pad360 ? '1' : '0');
      if (planFile) form.append('planImage', planFile, planFile.name);
      if (panoFile) form.append('pano360Image', panoFile, panoFile.name);
      for (const rf of refFiles.slice(0, 8)) {
        form.append('refImages', rf, rf.name);
      }

      const res = await buildStudio3DRoom(form);
      setResult(res);
      setStatusMsg(
        `Đã dựng phòng "${res.roomName}" (${res.roomId}) lên ${res.published ? 'Page công khai' : 'Bản nháp'}`
        + (res.cubemap ? ' và cắt xong 6 mặt ảnh 360°.' : '.'),
      );
      onDirtyChange?.(false);
      await refreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Dựng phòng 3D thất bại.');
    } finally {
      setBusyBuild(false);
    }
  };

  const handleSyncUnity = async (targetRoomId, targetFloorId, placement = { x: 0, z: 0, rot: 0 }, downloadGlb = false) => {
    setErrorMsg('');
    setStatusMsg('');
    setBusyUnityId(targetRoomId);
    let builtGroup = null;
    try {
      const ctx = createRoomCtx(THREE);
      const piece = await loadPiece(`${roomUrl(targetRoomId)}?t=${Date.now()}`);
      const inst = instantiatePiece(THREE, ctx, piece, { id: targetRoomId });
      if (inst.isPlaceholder) {
        throw new Error(inst.errors?.join('; ') || `Không dựng được phòng ${targetRoomId}`);
      }
      builtGroup = inst.group;
      const glbBuffer = await exportGroupToGlb(THREE, builtGroup, {
        includeOutlines: false,
        includeSprites: false,
        expandInstances: true,
        splitIslands: true,
      });
      const manifest = buildUnityManifest(inst.meta, { id: targetRoomId, kind: 'room', floorId: targetFloorId });

      if (downloadGlb) {
        triggerDownload(new Blob([glbBuffer], { type: 'model/gltf-binary' }), `${targetRoomId}.glb`);
      }

      const syncRes = await syncStudio3DToUnity({
        roomId: targetRoomId,
        floorId: String(targetFloorId || '1'),
        glbBase64: arrayBufferToBase64(glbBuffer),
        manifest,
        placement,
        unityProjectPath: unityProjectPath.trim(),
      });

      setStatusMsg(
        `Đã xuất ${syncRes.glbRelPath} (${Math.max(1, Math.round(syncRes.bytes / 1024))} KB)`
        + (syncRes.triggeredUnity
          ? ' và gửi tín hiệu tự động dựng lại cảnh sang Unity Editor!'
          : ' vào thư mục unity-export/. Mở Unity bấm Menu Bridge để nạp ngay.'),
      );
      await refreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Xuất và đồng bộ Unity thất bại.');
    } finally {
      if (builtGroup) disposeTree(builtGroup);
      setBusyUnityId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-panel border border-line bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-bold text-fg">
              <Sparkles className="h-5 w-5 text-primary" />
              Studio Dựng 3D Từ Ảnh → Page & Unity
            </h2>
            <p className="text-sm text-fg-secondary">
              Tải lên ảnh sa bàn / mặt bằng, ảnh 360° và ảnh nội thất để tự động cắt cubemap, sinh không gian 3D chuẩn hợp đồng đưa lên Page, xuất gói .glb sang Unity và lưu sẵn gói ảnh để AI vẽ chi tiết thêm.
            </p>
          </div>
          <a
            href="/unity-bridge"
            target="_blank"
            rel="noopener noreferrer"
            className={`${btnSecondary} gap-2 text-sm`}
          >
            <Box className="h-4 w-4" />
            Mở Cầu nối Unity
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {errorMsg && (
          <div role="alert" className="mt-4 rounded-card border border-warning bg-warning-soft px-4 py-3 text-sm font-medium text-warning-foreground">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div role="status" className="mt-4 rounded-card border border-success/40 bg-success/15 px-4 py-3 text-sm font-medium text-success">
            {statusMsg}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* CỘT TRÁI: FORM ADD ẢNH & THÔNG SỐ */}
        <form onSubmit={handleBuild} className="space-y-5 rounded-panel border border-line bg-surface p-5 shadow-sm lg:col-span-7">
          <h3 className="text-base font-bold text-fg">1. Thêm ảnh nguồn & thông số không gian</h3>

          {/* 3 Vùng Upload Ảnh */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col gap-2 rounded-card border border-dashed border-line-strong bg-surface-muted p-4 transition hover:border-primary">
              <span className="flex items-center gap-2 text-sm font-semibold text-fg">
                <MapIcon className="h-4 w-4 text-primary" />
                Ảnh sa bàn / sơ đồ mặt bằng
              </span>
              <span className="text-xs text-fg-muted">JPG, PNG, WebP (tối đa 20 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="text-xs text-fg-secondary"
                onChange={(e) => setPlanFile(e.target.files?.[0] || null)}
              />
              {planPreview && (
                <img src={planPreview} alt="Xem trước ảnh sa bàn" className="mt-1 h-28 w-full rounded-control object-cover border border-line" />
              )}
              <span className="mt-1 flex items-center gap-2 text-xs text-fg-secondary" onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  checked={applyPlanToFloor}
                  onChange={(e) => setApplyPlanToFloor(e.target.checked)}
                />
                Cập nhật làm ảnh sơ đồ nền tầng này
              </span>
            </label>

            <label className="flex cursor-pointer flex-col gap-2 rounded-card border border-dashed border-line-strong bg-surface-muted p-4 transition hover:border-primary">
              <span className="flex items-center gap-2 text-sm font-semibold text-fg">
                <Compass className="h-4 w-4 text-primary" />
                Ảnh 360° (Equirectangular / Pano)
              </span>
              <span className="text-xs text-fg-muted">Tự cắt 6 mặt cubemap + gắn trạm 360°</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="text-xs text-fg-secondary"
                onChange={(e) => setPanoFile(e.target.files?.[0] || null)}
              />
              {panoPreview && (
                <img src={panoPreview} alt="Xem trước ảnh 360" className="mt-1 h-28 w-full rounded-control object-cover border border-line" />
              )}
              <span className="mt-1 flex items-center gap-2 text-xs text-fg-secondary" onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  checked={pad360}
                  onChange={(e) => setPad360(e.target.checked)}
                />
                Tự bù cực trên/dưới nếu là ảnh panorama điện thoại
              </span>
            </label>
          </div>

          <label className="flex cursor-pointer flex-col gap-2 rounded-card border border-dashed border-line-strong bg-surface-muted p-4 transition hover:border-primary">
            <span className="flex items-center gap-2 text-sm font-semibold text-fg">
              <ImagePlus className="h-4 w-4 text-primary" />
              Ảnh chụp nội thất / phối cảnh bổ sung (tối đa 8 ảnh cho AI vẽ chi tiết)
            </span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="text-xs text-fg-secondary"
              onChange={(e) => setRefFiles(Array.from(e.target.files || []).slice(0, 8))}
            />
            {refFiles.length > 0 && (
              <p className="text-xs font-medium text-primary">
                Đã chọn {refFiles.length} ảnh: {refFiles.map((f) => f.name).join(', ')}
              </p>
            )}
          </label>

          {/* Thông số phòng */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="studio-room-name" className={fieldLabel}>Tên phòng / khu vực</label>
              <input
                id="studio-room-name"
                type="text"
                value={roomName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="VD: Phòng Triển Lãm AI"
                className={inputCls}
                required
              />
            </div>
            <div>
              <label htmlFor="studio-room-id" className={fieldLabel}>Mã phòng (slug không dấu)</label>
              <input
                id="studio-room-id"
                type="text"
                value={roomId}
                onChange={(e) => {
                  setIdEdited(true);
                  setRoomId(e.target.value);
                }}
                placeholder="vd: phong-trien-lam-ai"
                className={inputCls}
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="studio-floor" className={fieldLabel}>Tầng đặt phòng</label>
              <select
                id="studio-floor"
                value={floorId}
                onChange={(e) => setFloorId(e.target.value)}
                className={inputCls}
              >
                {floors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name || `Tầng ${f.id}`} ({f.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="studio-door" className={fieldLabel}>Hướng cửa chính</label>
              <select
                id="studio-door"
                value={doorWall}
                onChange={(e) => setDoorWall(e.target.value)}
                className={inputCls}
              >
                <option value="S">Nam (S)</option>
                <option value="N">Bắc (N)</option>
                <option value="E">Đông (E)</option>
                <option value="W">Tây (W)</option>
              </select>
            </div>
            <div>
              <label htmlFor="studio-theme" className={fieldLabel}>Chủ đề vật liệu</label>
              <select
                id="studio-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className={inputCls}
              >
                <option value="sang-hien-dai">Sáng hiện đại</option>
                <option value="go-am">Gỗ ấm triển lãm</option>
                <option value="cong-nghe">Công nghệ</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            <div>
              <label htmlFor="studio-w" className={fieldLabel}>Rộng (m)</label>
              <input id="studio-w" type="number" step="0.5" min="6" max="30" value={w} onChange={(e) => setW(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="studio-d" className={fieldLabel}>Sâu (m)</label>
              <input id="studio-d" type="number" step="0.5" min="6" max="30" value={d} onChange={(e) => setD(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="studio-h" className={fieldLabel}>Cao (m)</label>
              <input id="studio-h" type="number" step="0.2" min="3.2" max="8" value={h} onChange={(e) => setH(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="studio-x" className={fieldLabel}>Vị trí X</label>
              <input id="studio-x" type="number" step="0.5" value={posX} onChange={(e) => setPosX(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="studio-z" className={fieldLabel}>Vị trí Z</label>
              <input id="studio-z" type="number" step="0.5" value={posZ} onChange={(e) => setPosZ(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="studio-rot" className={fieldLabel}>Xoay (°)</label>
              <input id="studio-rot" type="number" step="15" value={rot} onChange={(e) => setRot(e.target.value)} className={inputCls} />
            </div>
          </div>

          <div>
            <label htmlFor="studio-summary" className={fieldLabel}>Mô tả ngắn / ghi chú cho AI vẽ chi tiết</label>
            <textarea
              id="studio-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="VD: Không gian có quầy lễ tân gỗ sồi ở giữa, 2 kệ trưng bày màn hình lớn và vách kính mặt Nam..."
              className={`${inputCls} min-h-touch py-2`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm text-fg-secondary">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
              Xuất bản lên Page ngay
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />
              Cho phép ghi đè nếu mã phòng đã tồn tại
            </label>
          </div>

          <button type="submit" disabled={busyBuild} className={`${btnPrimary} w-full gap-2`}>
            <Upload className="h-4 w-4" />
            {busyBuild ? 'Đang cắt ảnh 360° & dựng mô hình 3D...' : 'Dựng 3D & Đưa lên Page ngay'}
          </button>
        </form>

        {/* CỘT PHẢI: KẾT QUẢ, ĐỒNG BỘ UNITY & LỊCH SỬ BLUEPRINTS */}
        <div className="space-y-5 lg:col-span-5">
          {/* Cấu hình đường dẫn Unity tự động */}
          <div className="space-y-3 rounded-panel border border-line bg-surface p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-fg">
              <FolderSync className="h-4 w-4 text-primary" />
              2. Đẩy trực tiếp sang Unity Editor
            </h3>
            <div>
              <label htmlFor="studio-unity-path" className={fieldLabel}>
                Đường dẫn thư mục Unity Project (tùy chọn — để kích hoạt Unity dựng cảnh tự động)
              </label>
              <input
                id="studio-unity-path"
                type="text"
                value={unityProjectPath}
                onChange={(e) => handleUnityPathChange(e.target.value)}
                placeholder="VD: C:\Users\...\MyUnityProject (chứa Assets & ProjectSettings)"
                className={inputCls}
              />
            </div>

            {result && (
              <div className="space-y-3 rounded-card border border-primary/30 bg-surface-muted p-4">
                <div className="text-sm font-bold text-fg">
                  Vừa dựng xong: {result.roomName} ({result.roomId})
                </div>
                <div className="text-xs text-fg-secondary">
                  File phòng: <code>{result.roomFile}</code>
                  {result.cubemap ? ` · Đã cắt ${result.cubemap.files.length} file 360°` : ''}
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={result.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${btnPrimary} gap-1.5 text-xs`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Mở xem trên Page
                  </a>
                  <button
                    type="button"
                    disabled={busyUnityId === result.roomId}
                    onClick={() => handleSyncUnity(result.roomId, result.floorId, result.placement, false)}
                    className={`${btnSecondary} gap-1.5 text-xs`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    {busyUnityId === result.roomId ? 'Đang xuất .glb...' : 'Xuất .glb & Đẩy Unity'}
                  </button>
                  <button
                    type="button"
                    disabled={busyUnityId === result.roomId}
                    onClick={() => handleSyncUnity(result.roomId, result.floorId, result.placement, true)}
                    className={`${btnSecondary} gap-1.5 text-xs`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tải .glb
                  </button>
                </div>

                {result.blueprint?.aiPrompt && (
                  <div className="space-y-1.5 border-t border-line pt-3">
                    <div className="text-xs font-semibold text-fg-secondary">
                      Muốn AI vẽ chi tiết kiến trúc tinh xảo từ ảnh gốc này?
                    </div>
                    <div className="rounded-control border border-line bg-surface p-2 text-xs text-fg-muted">
                      {result.blueprint.aiPrompt}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(result.blueprint.jobId, result.blueprint.aiPrompt)}
                      className={`${btnSecondary} gap-1.5 text-xs`}
                    >
                      {copiedId === result.blueprint.jobId ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedId === result.blueprint.jobId ? 'Đã sao chép lệnh AI' : 'Copy lệnh nhờ AI vẽ chi tiết'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Danh sách AI Blueprints */}
          <div className="space-y-3 rounded-panel border border-line bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-fg">Gói ảnh đã nạp ({blueprints.length})</h3>
              <button type="button" onClick={refreshData} className={`${btnSecondary} gap-1.5 text-xs`}>
                <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                Làm mới
              </button>
            </div>

            {blueprints.length === 0 ? (
              <p className="text-sm text-fg-muted">
                Chưa có gói ảnh nào. Hãy tải ảnh ở cột bên trái để dựng không gian 3D đầu tiên.
              </p>
            ) : (
              <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {blueprints.map((bp) => (
                  <div key={bp.jobId} className="space-y-2 rounded-card border border-line bg-surface-muted p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-fg">{bp.roomName}</div>
                        <div className="text-xs text-fg-muted">
                          Mã: <code>{bp.roomId}</code> · Tầng {bp.floorId}
                          {bp.hasPlan ? ' · Sa bàn' : ''}
                          {bp.has360 ? ' · 360°' : ''}
                          {bp.refCount ? ` · ${bp.refCount} ảnh phụ` : ''}
                        </div>
                      </div>
                      {bp.unitySyncedAt && (
                        <span className="rounded-control border border-success/40 bg-success/15 px-2 py-0.5 text-xs font-semibold text-success">
                          Đã đẩy Unity
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`/?floor=${encodeURIComponent(bp.floorId)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${btnSecondary} gap-1 text-xs`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Page
                      </a>
                      <button
                        type="button"
                        disabled={busyUnityId === bp.roomId}
                        onClick={() => handleSyncUnity(bp.roomId, bp.floorId, { x: 0, z: 0, rot: 0 }, false)}
                        className={`${btnSecondary} gap-1 text-xs`}
                      >
                        <FolderSync className="h-3.5 w-3.5" />
                        {busyUnityId === bp.roomId ? 'Đang đẩy...' : 'Đẩy Unity'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(bp.jobId, bp.aiPrompt)}
                        className={`${btnSecondary} gap-1 text-xs`}
                      >
                        {copiedId === bp.jobId ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedId === bp.jobId ? 'Đã copy' : 'Prompt AI'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
