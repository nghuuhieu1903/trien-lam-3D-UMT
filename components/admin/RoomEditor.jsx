'use client';

/*
 * MÀN "SỬA PHÒNG": cửa, khung treo ảnh và tường của từng phòng / khung ảnh của sảnh tầng; mục "Nội dung": chữ của điểm
 * thông tin và chữ vẽ trong phòng / sảnh (components/admin/RoomContent.jsx).
 * Chỉnh sửa lưu trong bản nháp bố cục (layout.roomOverrides / layout.shellOverrides), lưu nháp / xuất bản như màn
 * "Bố cục tầng". Kiểm tra trực tiếp bằng luật khuôn phòng (lib/admin/roomEdit.js validateEdit): còn lỗi thì không lưu.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getDraft, getPublic, listPieces, publish, saveDraft } from '@/lib/admin/api';
import { loadShell, disposeGroup, shellColliders } from '@/lib/admin/pieceLoad';
import {
  addDoor, addExplicitFrame, addFrame, BIG_STEP, editFromMeta, editMeta, isWallFrame, moveExplicit, moveItem, overrideFromEdit,
  removeItem, rotateExplicit, setWall, STEP, validateEdit, WALL_PALETTE,
} from '@/lib/admin/roomEdit';
import { ID_RE, normalizeLayout, normalizeSite } from '@/lib/data/schema';
import { doorLocal, frameLocal, wallLength, wallSegments, WALL_T } from '@/lib/rooms/contract';
import { createRoomCtx } from '@/lib/rooms/ctx';
import { applyOverride, effectiveMeta, instantiatePiece, loadPiece, roomUrl, shellUrl } from '@/lib/rooms/loader';
import { placeholderMeta } from '@/lib/rooms/placeholder';
import ConfirmDialog from './ConfirmDialog';
import RoomContent from './RoomContent';
import RoomView3D from './RoomView3D';
import { btnPrimary, btnSecondary, focusRing, inputCls } from './ui';

const WALL_NAMES = { N: 'Bắc', E: 'Đông', S: 'Nam', W: 'Tây' };
const NS = { vectorEffect: 'non-scaling-stroke' };
const DRAG_PX = 3;
const thumbUrl = (imageId) => `/uploads/${encodeURIComponent(imageId)}-512.webp`;
const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

// ------------------------------------------------------------------ dữ liệu

const keyOf = (sel) => sel.split(':');
function overrideIn(layout, sel) {
  const [type, id] = keyOf(sel);
  return (type === 'shell' ? layout.shellOverrides?.[id] : layout.roomOverrides?.[id]) ?? null;
}
function withOverride(layout, sel, override) {
  const [type, id] = keyOf(sel);
  const field = type === 'shell' ? 'shellOverrides' : 'roomOverrides';
  const map = { ...(layout[field] ?? {}) };
  if (override && Object.keys(override).length) map[id] = override;
  else delete map[id];
  const out = { ...layout, [field]: map };
  if (!Object.keys(map).length) delete out[field];
  return out;
}

// Phòng trên một tầng (trừ `exceptId`) với meta hiệu lực theo chỉnh sửa trong bản nháp.
function floorRooms(fl, doc, exceptId) {
  return Promise.all(fl.rooms.filter((r) => r.id !== exceptId).map(async (r) => {
    const p = applyOverride(await loadPiece(roomUrl(r.id), { expectedId: r.id }), doc.layout.roomOverrides?.[r.id], { expectedId: r.id });
    return { ...r, meta: p.ok ? p.meta : placeholderMeta(r.id) };
  }));
}

// Phòng: mảnh gốc + collider (không đổi theo chỉnh sửa) + kiểu tường mặc định do code phòng + ngữ cảnh tầng để kiểm tra.
async function loadRoomData(id, doc) {
  const piece = await loadPiece(roomUrl(id), { expectedId: id });
  if (!piece.ok) return { status: 'error', errors: piece.errors };
  const THREE = await import('three');
  const inst = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id });
  const defaultKinds = {};
  inst.group.traverse((o) => {
    const w = o.userData.wallPiece;
    if (w) defaultKinds[w.wall] = w.glass ? 'glass' : 'solid';
  });
  const colliders = inst.colliders;
  disposeGroup(inst.group);
  if (inst.isPlaceholder) return { status: 'error', errors: inst.errors };

  let floor = null;
  let floorId = null;
  for (const [fid, fl] of Object.entries(doc.layout.floors)) {
    const placement = fl.rooms.find((r) => r.id === id);
    if (!placement) continue;
    floorId = fid;
    const siteFloor = doc.site.floors.find((f) => f.id === fid) ?? { id: fid };
    const shell = await loadShell(siteFloor, fl.shellScale ?? 1, doc.layout.shellOverrides?.[fid]);
    if (!shell.ok) break;
    const rooms = await floorRooms(fl, doc, id);
    floor = { walkable: shell.walkable, obstacles: shell.obstacles, rooms, placement, connections: fl.connections };
    break;
  }
  return { status: 'ok', piece, base: piece.meta, colliders, defaultKinds, floor, floorId, isShell: false };
}

async function loadShellData(floorId, doc) {
  const f = doc.site.floors.find((x) => x.id === floorId);
  const piece = await loadPiece(shellUrl(f?.shell || floorId), { isShell: true });
  if (!piece.ok) return { status: 'error', errors: piece.errors };
  const THREE = await import('three');
  const fl = doc.layout.floors[floorId] ?? { rooms: [], connections: [], shellScale: 1 };
  const shellScale = fl.shellScale ?? 1;
  const built = shellColliders(THREE, piece, undefined, shellScale);
  // ngữ cảnh tầng để kiểm tra standee / khung kéo trên sơ đồ: cửa các phòng, lối trước thang máy (toạ độ thế giới)
  const floor = built.ok ? {
    walkable: (piece.meta.walkable || []).map(([x, z]) => [x * shellScale, z * shellScale]),
    elevators: (piece.meta.elevators || []).map((e) => ({ x: e.x * shellScale, z: e.z * shellScale, rot: e.rot || 0 })),
    rooms: await floorRooms(fl, doc),
    connections: fl.connections ?? [],
    baseObstacles: built.obstacles,
  } : null;
  return { status: 'ok', piece, base: piece.meta, colliders: [], defaultKinds: {}, floor, floorId, isShell: true, shellScale, THREE };
}

// ------------------------------------------------------------------ toạ độ SVG

function svgPoint(svg, e) {
  const m = svg?.getScreenCTM();
  if (!svg || !m) return { x: 0, y: 0 };
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

// ------------------------------------------------------------------ mặt đứng một tường

function WallElevation({ meta, wall, glass, selected, thumbs, onSelect, onDrag }) {
  const svgRef = useRef(null);
  const gesture = useRef(null);
  const L = wallLength(meta, wall);
  const H = meta.size.h;
  const m = 0.4;
  const toM = (e) => {
    const p = svgPoint(svgRef.current, e);
    return { s: p.x, y: H - p.y };
  };
  const doors = meta.doors.filter((d) => d.wall === wall);
  const frames = meta.frames.filter((f) => isWallFrame(f) && f.wall === wall);
  const isSel = (kind, id) => selected?.kind === kind && selected.id === id;

  const down = (e, kind, item, mode) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    svgRef.current.setPointerCapture(e.pointerId);
    onSelect({ kind, id: item.id });
    gesture.current = { kind, id: item.id, mode, item, start: toM(e), client: { x: e.clientX, y: e.clientY }, moved: false };
  };
  const patchOf = (g, e) => {
    const p = toM(e);
    const ds = p.s - g.start.s;
    const dy = p.y - g.start.y;
    const it = g.item;
    if (g.kind === 'door') {
      return g.mode === 'resize' ? { width: it.width + ds, offset: (it.offset || 0) + ds / 2 } : { offset: (it.offset || 0) + ds };
    }
    if (g.mode === 'resize') return { w: it.w + ds, h: it.h + dy, offset: (it.offset || 0) + ds / 2, y: it.y + dy / 2 };
    return { offset: (it.offset || 0) + ds, y: it.y + dy };
  };
  const move = (e) => {
    const g = gesture.current;
    if (!g) return;
    if (!g.moved && Math.hypot(e.clientX - g.client.x, e.clientY - g.client.y) < DRAG_PX) return;
    g.moved = true;
    onDrag(g.kind, g.id, patchOf(g, e), { free: e.altKey, phase: 'move' });
  };
  const up = (e) => {
    const g = gesture.current;
    gesture.current = null;
    if (g?.moved) onDrag(g.kind, g.id, patchOf(g, e), { free: e.altKey, phase: 'end' });
  };
  const cancel = () => {
    if (gesture.current?.moved) onDrag(gesture.current.kind, gesture.current.id, null, { phase: 'cancel' });
    gesture.current = null;
  };
  const Y = (y) => H - y;
  const handle = 0.22;

  return (
    <svg
      ref={svgRef}
      data-testid="wall-elevation"
      data-wall={wall}
      role="group"
      aria-label={`Mặt đứng tường ${WALL_NAMES[wall]}, nhìn từ trong phòng. Kéo khung / cửa để dời, kéo góc để đổi cỡ.`}
      viewBox={`${-L / 2 - m} ${-m} ${L + 2 * m} ${H + 2 * m}`}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      onPointerDown={() => onSelect(null)}
      className="h-[40vh] min-h-[260px] w-full touch-none select-none rounded-card border border-line bg-surface-muted"
    >
      <rect x={-L / 2} y={0} width={L} height={H} {...NS} strokeWidth={1.5} className={glass ? 'fill-sky stroke-accent' : 'fill-surface stroke-fg-muted'} fillOpacity={glass ? 0.35 : 1} />
      {glass && <text x={-L / 2 + WALL_T + 0.15} y={0.35} fontSize={0.24} fontWeight="700" pointerEvents="none" className="fill-fg-muted">Tường kính</text>}
      <rect x={-L / 2} y={0} width={WALL_T} height={H} className="fill-fg-subtle" opacity={0.5} />
      <rect x={L / 2 - WALL_T} y={0} width={WALL_T} height={H} className="fill-fg-subtle" opacity={0.5} />
      {doors.map((d) => {
        const x0 = (d.offset || 0) - d.width / 2;
        const sel = isSel('door', d.id);
        return (
          <g key={d.id} data-item={`door:${d.id}`} data-offset={d.offset || 0} data-width={d.width} className="cursor-ew-resize">
            <rect x={x0} y={Y(d.height)} width={d.width} height={d.height} {...NS} strokeWidth={sel ? 3 : 1.5} strokeDasharray="6 4" onPointerDown={(e) => down(e, 'door', d, 'move')} className={`fill-surface-muted ${sel ? 'stroke-primary' : 'stroke-accent'}`} />
            <text x={d.offset || 0} y={Y(d.height / 2)} textAnchor="middle" dominantBaseline="central" fontSize={0.28} fontWeight="700" pointerEvents="none" className="fill-fg-secondary">Cửa {d.id}</text>
            {sel && <rect data-handle="door-width" x={x0 + d.width - handle / 2} y={Y(d.height / 2) - handle} width={handle} height={handle * 2} onPointerDown={(e) => down(e, 'door', d, 'resize')} className="cursor-ew-resize fill-primary" />}
          </g>
        );
      })}
      {frames.map((f) => {
        const x0 = (f.offset || 0) - f.w / 2;
        const sel = isSel('frame', f.id);
        return (
          <g key={f.id} data-item={`frame:${f.id}`} data-offset={f.offset || 0} data-y={f.y} data-w={f.w} data-h={f.h} className="cursor-move">
            <rect x={x0} y={Y(f.y + f.h / 2)} width={f.w} height={f.h} {...NS} strokeWidth={sel ? 3 : 1.5} onPointerDown={(e) => down(e, 'frame', f, 'move')} className={`fill-brand-subtle ${sel ? 'stroke-primary' : 'stroke-brand'}`} />
            {thumbs[f.id] && <image href={thumbs[f.id]} x={x0} y={Y(f.y + f.h / 2)} width={f.w} height={f.h} preserveAspectRatio="xMidYMid slice" pointerEvents="none" />}
            <text x={f.offset || 0} y={Y(f.y - f.h / 2) + 0.22} textAnchor="middle" fontSize={0.2} fontWeight="700" pointerEvents="none" className="fill-fg">{f.id}</text>
            {sel && <rect data-handle="frame-corner" x={x0 + f.w - handle / 2} y={Y(f.y + f.h / 2) - handle / 2} width={handle} height={handle} onPointerDown={(e) => down(e, 'frame', f, 'resize')} className="cursor-nesw-resize fill-primary" />}
          </g>
        );
      })}
    </svg>
  );
}

// ------------------------------------------------------------------ sơ đồ nhìn từ trên (khung đặt tự do)

function PlanView({ meta, isShell, selected, onSelect, onMove }) {
  const svgRef = useRef(null);
  const gesture = useRef(null);
  const { box, outline } = useMemo(() => {
    if (!isShell) {
      const { w, d } = meta.size;
      return { box: [-w / 2, -d / 2, w, d], outline: null };
    }
    const pts = meta.walkable ?? [];
    const xs = pts.map((p) => p[0]);
    const zs = pts.map((p) => p[1]);
    const x0 = Math.min(...xs, ...meta.frames.map((f) => f.x ?? 0));
    const x1 = Math.max(...xs, ...meta.frames.map((f) => f.x ?? 0));
    const z0 = Math.min(...zs, ...meta.frames.map((f) => f.z ?? 0));
    const z1 = Math.max(...zs, ...meta.frames.map((f) => f.z ?? 0));
    return { box: [x0, z0, x1 - x0, z1 - z0], outline: pts };
  }, [meta, isShell]);
  const pad = Math.max(box[2], box[3]) * 0.05 + 0.5;
  const walls = useMemo(() => (isShell ? [] : wallSegments(meta)), [meta, isShell]);
  const explicit = meta.frames.filter((f) => !isWallFrame(f));
  const k = Math.max(box[2], box[3]) / 60; // cỡ dấu theo cỡ sơ đồ

  const down = (e, f) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    svgRef.current.setPointerCapture(e.pointerId);
    onSelect({ kind: 'frame', id: f.id });
    gesture.current = { f, start: svgPoint(svgRef.current, e), client: { x: e.clientX, y: e.clientY }, moved: false };
  };
  const posOf = (g, e) => {
    const p = svgPoint(svgRef.current, e);
    return { x: g.f.x + p.x - g.start.x, z: g.f.z + p.y - g.start.y };
  };
  const move = (e) => {
    const g = gesture.current;
    if (!g) return;
    if (!g.moved && Math.hypot(e.clientX - g.client.x, e.clientY - g.client.y) < DRAG_PX) return;
    g.moved = true;
    onMove(g.f.id, posOf(g, e), { free: e.altKey, phase: 'move' });
  };
  const up = (e) => {
    const g = gesture.current;
    gesture.current = null;
    if (g?.moved) onMove(g.f.id, posOf(g, e), { free: e.altKey, phase: 'end' });
  };

  return (
    <svg
      ref={svgRef}
      data-testid="room-plan"
      role="group"
      aria-label="Sơ đồ nhìn từ trên, phía Bắc ở trên. Kéo khung đặt tự do để dời, R xoay 45°."
      viewBox={`${box[0] - pad} ${box[1] - pad} ${box[2] + 2 * pad} ${box[3] + 2 * pad}`}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => { if (gesture.current?.moved) onMove(gesture.current.f.id, null, { phase: 'cancel' }); gesture.current = null; }}
      className={`${isShell ? 'h-[60vh] min-h-[320px]' : 'h-64'} w-full touch-none select-none rounded-card border border-line bg-surface-muted`}
    >
      {outline && <polygon points={outline.map((p) => p.join(',')).join(' ')} {...NS} strokeWidth={1.5} className="fill-surface stroke-fg-muted" />}
      {!isShell && <rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} className="fill-surface" />}
      {walls.map(([ax, az, bx, bz], i) => <line key={i} x1={ax} y1={az} x2={bx} y2={bz} {...NS} strokeWidth={2} className="stroke-brand" />)}
      {!isShell && meta.doors.map((d) => {
        const dl = doorLocal(meta, d);
        const along = dl.nz !== 0;
        const h = d.width / 2;
        return <line key={d.id} x1={dl.x - (along ? h : 0)} y1={dl.z - (along ? 0 : h)} x2={dl.x + (along ? h : 0)} y2={dl.z + (along ? 0 : h)} {...NS} strokeWidth={2} strokeDasharray="3 3" className="stroke-accent" />;
      })}
      {!isShell && meta.frames.filter(isWallFrame).map((f) => {
        const l = frameLocal(meta, f);
        const sel = selected?.kind === 'frame' && selected.id === f.id;
        return <circle key={f.id} cx={l.x} cy={l.z} r={k * 1.2} onPointerDown={(e) => { e.stopPropagation(); onSelect({ kind: 'frame', id: f.id, wall: f.wall }); }} className={`cursor-pointer ${sel ? 'fill-primary' : 'fill-brand'}`} />;
      })}
      {explicit.map((f) => {
        const sel = selected?.kind === 'frame' && selected.id === f.id;
        return (
          <g key={f.id} data-item={`frame:${f.id}`} data-x={f.x} data-z={f.z} data-rot={f.rot || 0} transform={`translate(${f.x} ${f.z}) rotate(${f.rot || 0})`} className="cursor-move" onPointerDown={(e) => down(e, f)}>
            <rect x={-f.w / 2} y={-k * 0.6} width={f.w} height={k * 1.2} {...NS} strokeWidth={sel ? 3 : 1.5} className={sel ? 'fill-primary stroke-primary' : 'fill-brand-subtle stroke-brand'} />
            <line x1={0} y1={0} x2={0} y2={k * 2.5} {...NS} strokeWidth={1.5} className={sel ? 'stroke-primary' : 'stroke-brand'} />
            <circle r={Math.max(f.w / 2, k * 2)} className="fill-transparent" />
          </g>
        );
      })}
    </svg>
  );
}

// ------------------------------------------------------------------ màn chính

export default function RoomEditor({ onDirtyChange }) {
  const [boot, setBoot] = useState(null); // { rooms, exhibits, images }
  const [doc, setDoc] = useState(null);
  const [saved, setSaved] = useState(null);
  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [sel, setSel] = useState('');
  const [data, setData] = useState(null); // dữ liệu của mảnh đang sửa (loadRoomData / loadShellData)
  const [wall, setWallTab] = useState('N');
  const [item, setItem] = useState(null); // { kind, id }
  const [live, setLive] = useState(null); // bản sửa tạm khi đang kéo
  const [pieceErrors, setPieceErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [mode, setMode] = useState('layout'); // 'layout': tường, cửa, khung · 'content': chữ
  const [pointSel, setPointSel] = useState(null); // điểm thông tin đang sửa (mục Nội dung)
  const [contentVer, setContentVer] = useState(0); // đổi để ô nhập của mục Nội dung đọc lại chữ (về mặc định, tải lại)

  const dirty = useMemo(() => !!doc && !!saved && JSON.stringify(doc) !== JSON.stringify(saved), [doc, saved]);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const load = useCallback(async () => {
    try {
      const [draft, listing, pub] = await Promise.all([getDraft(), listPieces(), getPublic()]);
      const initial = { site: normalizeSite(draft.site), layout: normalizeLayout(draft.layout) };
      const rooms = (listing.rooms ?? []).map((r) => r.id).filter((id) => ID_RE.test(id));
      setBoot({ rooms, exhibits: pub.exhibits?.frames ?? {}, images: pub.images?.items ?? {} });
      setDoc(initial);
      setSaved(initial);
      setRevision(draft.revision ?? 0);
      setSel((cur) => cur || (rooms[0] ? `room:${rooms[0]}` : ''));
      setData(null);
      setLoadError('');
      setError(null);
      setNotice('');
      setContentVer((v) => v + 1);
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  // nạp mảnh khi đổi lựa chọn (hoặc sau khi tải lại bản nháp)
  const docRef = useRef(doc);
  docRef.current = doc;
  useEffect(() => {
    if (!sel || !saved) return undefined;
    let cancelled = false;
    setData({ status: 'loading' });
    setItem(null);
    setLive(null);
    setPointSel(null);
    const [type, id] = keyOf(sel);
    (type === 'shell' ? loadShellData(id, docRef.current) : loadRoomData(id, docRef.current))
      .then((d) => { if (!cancelled) setData({ ...d, sel }); })
      .catch((e) => { if (!cancelled) setData({ status: 'error', errors: [e.message], sel }); });
    return () => { cancelled = true; };
  }, [sel, saved]);

  const ready = data?.status === 'ok' && data.sel === sel && doc;
  const base = ready ? data.base : null;
  const override = ready ? overrideIn(doc.layout, sel) : null;
  const edit = useMemo(() => (base ? editFromMeta(effectiveMeta(base, override), override) : null), [base, override]);
  const shown = live ?? edit;
  const meta = useMemo(() => (base && shown ? editMeta(base, shown) : null), [base, shown]);
  // sảnh: vật cản của khung tầng dựng theo chỉnh sửa đã lưu trong bản nháp (standee có chân đế)
  const floorCtx = useMemo(() => {
    if (!base || !data.floor || !data.isShell) return data?.floor ?? null;
    const built = shellColliders(data.THREE, data.piece, override ?? undefined, data.shellScale);
    return { ...data.floor, obstacles: built.ok ? built.obstacles : data.floor.baseObstacles };
  }, [base, data, override]);
  const check = useMemo(
    () => (base && edit ? validateEdit({ base, edit, isShell: data.isShell, colliders: data.colliders, floor: floorCtx }) : null),
    [base, edit, data, floorCtx],
  );
  useEffect(() => {
    if (check) setPieceErrors((m) => (JSON.stringify(m[sel]) === JSON.stringify(check.errors) ? m : { ...m, [sel]: check.errors }));
  }, [check, sel]);

  // còn lỗi ở mảnh nào có chỉnh sửa chưa lưu thì không cho lưu / xuất bản
  const blocked = useMemo(() => {
    if (!doc || !saved) return [];
    return Object.entries(pieceErrors).filter(([k, errs]) => errs.length && JSON.stringify(overrideIn(doc.layout, k)) !== JSON.stringify(overrideIn(saved.layout, k))).map(([k]) => k);
  }, [pieceErrors, doc, saved]);

  const commit = (next) => {
    setNotice('');
    setLive(null);
    setDoc((d) => ({ ...d, layout: withOverride(d.layout, sel, overrideFromEdit(base, next, { shell: data.isShell })) }));
  };
  const flash = (msg) => { setError({ message: msg }); setNotice(''); };

  const exhibitKey = data?.isShell ? `shell-${data.floorId}` : keyOf(sel)[1];
  const thumbs = useMemo(() => {
    const out = {};
    for (const [fid, ex] of Object.entries(boot?.exhibits?.[exhibitKey] ?? {})) {
      if (ex?.imageId && boot.images[ex.imageId]) out[fid] = thumbUrl(ex.imageId);
    }
    return out;
  }, [boot, exhibitKey]);

  const onDrag = (kind, id, patch, { free, phase }) => {
    if (phase === 'cancel' || !patch) { setLive(null); return; }
    const next = moveItem(base, edit, kind, id, patch, { free });
    if (phase === 'end') commit(next);
    else setLive(next);
  };
  const onPlanMove = (id, pos, { free, phase }) => {
    if (phase === 'cancel' || !pos) { setLive(null); return; }
    const next = moveExplicit(base, edit, id, pos, { free });
    if (phase === 'end') commit(next);
    else setLive(next);
  };
  const onSelect = (it) => {
    setItem(it ? { kind: it.kind, id: it.id } : null);
    if (it?.wall) setWallTab(it.wall);
  };

  const doRemove = (it) => {
    const r = removeItem(edit, it.kind, it.id);
    if (r.error) return flash(r.error);
    setError(null);
    commit(r.edit);
    setItem(null);
    return null;
  };
  const askRemove = (it = item) => {
    if (!it) return;
    if (it.kind === 'frame' && thumbs[it.id]) setConfirmDelete(it);
    else doRemove(it);
  };
  const add = (kind) => {
    const r = kind === 'door' ? addDoor(base, edit, wall)
      : data.isShell ? addExplicitFrame(edit, data.base.anchors?.hall ?? data.base.anchors?.center ?? { x: 0, z: 0 })
        : addFrame(base, edit, wall);
    if (r.error) return flash(r.error);
    setError(null);
    commit(r.edit);
    setItem({ kind, id: r.id });
    return null;
  };

  const keyRef = useRef(null);
  keyRef.current = (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && (t.matches('input, textarea, select') || t.isContentEditable)) return;
    if (document.querySelector('[role=dialog]') || !item || !edit) return;
    const key = e.key.toLowerCase();
    const cur = (item.kind === 'door' ? edit.doors : edit.frames).find((x) => x.id === item.id);
    if (!cur) return;
    const st = e.shiftKey ? BIG_STEP : STEP;
    const dir = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1] }[key];
    if (dir) {
      e.preventDefault();
      if (item.kind === 'frame' && !isWallFrame(cur)) {
        commit(moveExplicit(base, edit, cur.id, { x: cur.x + dir[0] * st, z: cur.z - dir[1] * st }, { free: true }));
      } else if (item.kind === 'door') {
        commit(moveItem(base, edit, 'door', cur.id, { offset: (cur.offset || 0) + dir[0] * st }, { free: true }));
      } else {
        commit(moveItem(base, edit, 'frame', cur.id, { offset: (cur.offset || 0) + dir[0] * st, y: cur.y + dir[1] * st }, { free: true }));
      }
    } else if (key === 'delete' || key === 'backspace') {
      e.preventDefault();
      askRemove();
    } else if (key === 'r' && item.kind === 'frame' && !isWallFrame(cur)) {
      commit(rotateExplicit(edit, cur.id));
    } else if (key === 'escape') {
      setItem(null);
    }
  };
  useEffect(() => {
    const onKey = (e) => keyRef.current?.(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---- lưu / xuất bản (giống màn Bố cục tầng: cùng bản nháp, revision, 409)
  async function doSave() {
    const snapshot = doc;
    const res = await saveDraft({ revision, site: snapshot.site, layout: snapshot.layout });
    setRevision(res.revision);
    setSaved(snapshot);
    return res.revision;
  }
  async function runTask(task, doneText) {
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
  }, 'Đã xuất bản. Người xem sẽ thấy phòng đã sửa.');
  const guard = (action) => (dirty ? setPending(() => action) : action());
  const cancelPending = useCallback(() => setPending(null), []);
  const cancelDelete = useCallback(() => setConfirmDelete(null), []);

  if (loadError) {
    return (
      <section>
        <p role="alert" className="font-semibold text-warning-foreground">{loadError}</p>
        <button type="button" onClick={load} className={`${btnSecondary} mt-3`}>Thử lại</button>
      </section>
    );
  }
  if (!boot || !doc) return <p role="status" className="text-fg-muted">Đang tải…</p>;

  const pieceName = (s) => {
    const [type, id] = keyOf(s);
    if (type === 'shell') return `Sảnh tầng ${doc.site.floors.find((f) => f.id === id)?.label ?? id}`;
    return id;
  };
  const selItem = item && shown ? (item.kind === 'door' ? shown.doors : shown.frames).find((x) => x.id === item.id) : null;
  const wallSetting = shown?.walls?.[wall];
  const wallKind = wallSetting?.kind ?? data?.defaultKinds?.[wall] ?? 'solid';
  const floorForPreview = data?.floorId;
  const pill = (on) => `inline-flex min-h-touch items-center justify-center rounded-control border px-4 font-semibold transition-colors duration-fast ${focusRing} ${on ? 'border-brand bg-brand-subtle text-brand' : 'border-line-strong bg-surface text-fg hover:bg-surface-hover'}`;
  const hasExplicit = meta && (data.isShell || meta.frames.some((f) => !isWallFrame(f)));

  return (
    <section aria-label="Sửa phòng" className="space-y-4" data-testid="room-editor">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor="re-piece" className="block text-sm font-semibold text-fg">Phòng / sảnh</label>
          <select id="re-piece" value={sel} onChange={(e) => setSel(e.target.value)} className={inputCls}>
            <optgroup label="Phòng">
              {boot.rooms.map((id) => <option key={id} value={`room:${id}`}>{id}{overrideIn(doc.layout, `room:${id}`) ? ' (đã sửa)' : ''}</option>)}
            </optgroup>
            <optgroup label="Sảnh tầng (khung ảnh)">
              {doc.site.floors.map((f) => <option key={f.id} value={`shell:${f.id}`}>Sảnh tầng {f.label ?? f.id}{overrideIn(doc.layout, `shell:${f.id}`) ? ' (đã sửa)' : ''}</option>)}
            </optgroup>
          </select>
        </div>
        <button type="button" disabled={!ready || !override} onClick={() => { commit(editFromMeta(base)); setItem(null); setContentVer((v) => v + 1); }} className={btnSecondary}>Khôi phục mặc định</button>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {dirty && <span className="text-sm font-semibold text-fg-muted">Có thay đổi chưa lưu</span>}
          {floorForPreview && (dirty ? (
            <button type="button" onClick={() => { setError(null); setNotice('Hãy bấm Lưu nháp trước khi xem trong tour.'); }} className={btnSecondary}>Xem trong tour</button>
          ) : (
            <a href={`/?draft=1&floor=${encodeURIComponent(floorForPreview)}`} target="_blank" rel="noopener noreferrer" className={btnSecondary}>Xem trong tour</a>
          ))}
          <button type="button" onClick={save} disabled={busy || !dirty || blocked.length > 0} className={btnSecondary}>{busy ? 'Đang lưu…' : 'Lưu nháp'}</button>
          <button type="button" onClick={publishNow} disabled={busy || blocked.length > 0} className={btnPrimary}>Xuất bản</button>
        </div>
      </div>

      {blocked.length > 0 && (
        <p role="alert" className="font-semibold text-warning-foreground" data-testid="room-blocked">
          Còn lỗi ở {blocked.map(pieceName).join(', ')} – sửa hết lỗi rồi mới lưu được.
        </p>
      )}
      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-control border border-warning bg-warning-soft p-3">
          <p className="font-semibold text-warning-foreground">{error.message}</p>
          {error.conflict && <button type="button" onClick={() => guard(load)} className={btnSecondary}>Tải lại bản mới nhất</button>}
        </div>
      )}
      {notice && <p role="status" className="font-semibold text-brand">{notice}</p>}

      {data?.status === 'loading' && <p role="status" className="text-fg-muted">Đang dựng phòng…</p>}
      {data?.status === 'error' && (
        <div role="alert" className="rounded-control border border-warning bg-warning-soft p-3 text-warning-foreground">
          <p className="font-semibold">Không đọc được file của {pieceName(sel)}, chưa sửa được.</p>
          <ul className="list-disc pl-5 text-sm">{data.errors.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
      )}

      {ready && meta && (
        <div role="tablist" aria-label="Phần cần sửa" className="flex flex-wrap gap-1">
          {[['layout', data.isShell ? 'Khung ảnh' : 'Tường, cửa & khung ảnh'], ['content', 'Nội dung']].map(([m, label]) => (
            <button key={m} type="button" role="tab" data-mode={m} aria-selected={mode === m} onClick={() => { setMode(m); setItem(null); }} className={pill(mode === m)}>
              {label}
            </button>
          ))}
        </div>
      )}

      {ready && meta && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
          {mode === 'content' && (
            <div className="min-w-0" role="tabpanel" aria-label="Nội dung">
              <RoomContent
                base={base}
                edit={edit}
                isShell={data.isShell}
                ver={`${sel}:${contentVer}`}
                selectedPoint={pointSel}
                onSelectPoint={setPointSel}
                onChange={commit}
                onReset={(next) => { commit(next); setContentVer((v) => v + 1); }}
              />
            </div>
          )}
          <div className={`min-w-0 space-y-3 ${mode === 'content' ? 'hidden' : ''}`}>
            {!data.isShell && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <div role="tablist" aria-label="Chọn tường" className="flex gap-1">
                    {['N', 'E', 'S', 'W'].map((w) => (
                      <button key={w} type="button" role="tab" data-wall={w} aria-selected={wall === w} onClick={() => { setWallTab(w); setItem(null); }} className={pill(wall === w)}>
                        Tường {WALL_NAMES[w]}
                      </button>
                    ))}
                  </div>
                  <span className="text-sm text-fg-muted">dài {fmt(wallLength(meta, wall))} m · cao {fmt(meta.size.h)} m</span>
                </div>
                <WallElevation meta={meta} wall={wall} glass={wallKind === 'glass'} selected={item} thumbs={thumbs} onSelect={onSelect} onDrag={onDrag} />
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => add('frame')} className={btnSecondary}>Thêm khung ảnh</button>
                  <button type="button" onClick={() => add('door')} className={btnSecondary}>Thêm cửa</button>
                  <button type="button" onClick={() => askRemove()} disabled={!selItem} className={btnSecondary}>Xoá</button>
                  <span className="mx-2 h-8 w-px bg-line" aria-hidden="true" />
                  <div role="group" aria-label={`Kiểu tường ${WALL_NAMES[wall]}`} className="flex gap-1">
                    <button type="button" aria-pressed={wallKind === 'solid'} onClick={() => commit(setWall(edit, wall, { kind: 'solid' }))} className={pill(wallKind === 'solid')}>Tường kín</button>
                    <button type="button" aria-pressed={wallKind === 'glass'} onClick={() => commit(setWall(edit, wall, { kind: 'glass' }))} className={pill(wallKind === 'glass')}>Tường kính</button>
                  </div>
                </div>
                <div role="group" aria-label={`Màu tường ${WALL_NAMES[wall]}`} className="flex flex-wrap items-center gap-2" data-testid="wall-colors">
                  <span className="text-sm font-semibold text-fg">Màu:</span>
                  <button type="button" aria-pressed={!wallSetting?.color} onClick={() => commit(setWall(edit, wall, wallSetting ? { color: null } : null))} className={pill(!wallSetting?.color)}>Như thiết kế</button>
                  {WALL_PALETTE.map((p) => (
                    <button
                      key={p.hex}
                      type="button"
                      title={p.label}
                      aria-label={p.label}
                      aria-pressed={wallSetting?.color === p.hex}
                      onClick={() => commit(setWall(edit, wall, { kind: wallKind, color: p.hex }))}
                      className={`h-touch w-touch rounded-control border-2 ${wallSetting?.color === p.hex ? 'border-primary' : 'border-line-strong'} ${focusRing}`}
                      style={{ backgroundColor: p.hex }}
                    />
                  ))}
                  {wallSetting && <button type="button" onClick={() => commit(setWall(edit, wall, null))} className="text-sm font-semibold text-brand underline">Tường này về như thiết kế</button>}
                </div>
              </>
            )}
            {data.isShell && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => add('frame')} className={btnSecondary}>Thêm khung ảnh</button>
                <button type="button" onClick={() => askRemove()} disabled={!selItem} className={btnSecondary}>Xoá</button>
              </div>
            )}
            {hasExplicit && (
              <div className="space-y-1">
                <h2 className="font-extrabold text-fg">{data.isShell ? 'Khung ảnh của sảnh (nhìn từ trên)' : 'Sơ đồ phòng · standee'}</h2>
                <PlanView meta={meta} isShell={data.isShell} selected={item} onSelect={onSelect} onMove={onPlanMove} />
              </div>
            )}
            <p className="text-sm text-fg-muted">
              Kéo để dời (giữ Alt: không bám lưới 0,05 m) · kéo ô đỏ ở góc khung / mép cửa để đổi cỡ · mũi tên dời 0,05 m (Shift: 0,25 m) · Delete xoá · R xoay khung đặt tự do 45°.
            </p>
          </div>

          <aside className="min-w-0 space-y-4" aria-label="Chi tiết và kiểm tra">
            <div className="h-72">
              <RoomView3D
                id={data.isShell ? `shell-${data.floorId}` : keyOf(sel)[1]}
                piece={data.piece}
                override={overrideFromEdit(base, shown, { shell: data.isShell })}
                isShell={data.isShell}
                shellScale={data.shellScale ?? 1}
                focus={mode === 'content' && pointSel ? base.points?.find((p) => p.id === pointSel) ?? null : null}
              />
            </div>
            {mode === 'layout' && selItem && (
              <section className="space-y-1 rounded-panel border border-line p-3" data-testid="item-detail">
                <h2 className="font-extrabold text-fg">{item.kind === 'door' ? 'Cửa' : 'Khung'} {selItem.id}</h2>
                {item.kind === 'door' && <p className="text-sm text-fg-secondary">Tường {WALL_NAMES[selItem.wall]} · lệch {fmt(selItem.offset || 0)} m · rộng {fmt(selItem.width)} m · cao {fmt(selItem.height)} m</p>}
                {item.kind === 'frame' && isWallFrame(selItem) && <p className="text-sm text-fg-secondary">Tường {WALL_NAMES[selItem.wall]} · lệch {fmt(selItem.offset || 0)} m · tâm cao {fmt(selItem.y)} m · {fmt(selItem.w)} × {fmt(selItem.h)} m</p>}
                {item.kind === 'frame' && !isWallFrame(selItem) && <p className="text-sm text-fg-secondary">x {fmt(selItem.x)} · z {fmt(selItem.z)} · xoay {selItem.rot || 0}° · {fmt(selItem.w)} × {fmt(selItem.h)} m</p>}
                {item.kind === 'frame' && (thumbs[selItem.id] ? (
                  <img src={thumbs[selItem.id]} alt={`Ảnh đang treo ở khung ${selItem.id}`} className="mt-2 max-h-32 rounded-control" />
                ) : <p className="text-sm text-fg-muted">Chưa treo ảnh.</p>)}
              </section>
            )}
            <section>
              <h2 className={`font-extrabold ${check.errors.length ? 'text-primary-strong' : 'text-fg'}`}>{check.errors.length} lỗi</h2>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-primary-strong" data-testid="room-errors">{check.errors.map((m, i) => <li key={i}>{m}</li>)}</ul>
              <h2 className={`mt-3 font-extrabold ${check.warnings.length ? 'text-warning-foreground' : 'text-fg'}`}>{check.warnings.length} cảnh báo</h2>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-warning-foreground" data-testid="room-warnings">{check.warnings.map((m, i) => <li key={i}>{m}</li>)}</ul>
              {!data.isShell && !data.floor && <p className="mt-2 text-sm text-fg-muted">Phòng chưa đặt lên tầng nào, chưa kiểm tra được lối ra hành lang.</p>}
            </section>
            <section className={mode === 'content' ? 'hidden' : ''}>
              <h2 className="mb-1 font-extrabold text-fg">Khung ảnh ({meta.frames.length})</h2>
              <ul className="max-h-48 space-y-1 overflow-y-auto" data-testid="frame-list">
                {meta.frames.map((f) => (
                  <li key={f.id}>
                    <button type="button" onClick={() => onSelect({ kind: 'frame', id: f.id, wall: isWallFrame(f) ? f.wall : undefined })} className={`flex w-full items-center gap-2 rounded-control p-1 text-left text-sm hover:bg-surface-hover ${item?.id === f.id && item.kind === 'frame' ? 'bg-surface-hover' : ''} ${focusRing}`}>
                      {thumbs[f.id] ? <img src={thumbs[f.id]} alt="" className="h-8 w-8 rounded-control object-cover" /> : <span className="h-8 w-8 rounded-control bg-surface-muted" aria-hidden="true" />}
                      <span className="font-semibold text-fg">{f.id}</span>
                      <span className="text-fg-muted">{isWallFrame(f) ? `tường ${WALL_NAMES[f.wall]}` : f.kind === 'standee' ? 'standee' : 'đặt tự do'}{thumbs[f.id] ? ' · có ảnh' : ''}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      )}

      {pending && (
        <ConfirmDialog title="Bỏ các thay đổi chưa lưu?" confirmLabel="Bỏ thay đổi" cancelLabel="Tiếp tục sửa" onConfirm={() => { const a = pending; setPending(null); a(); }} onCancel={cancelPending}>
          <p>Phòng có thay đổi chưa lưu. Nếu tiếp tục, các thay đổi sẽ mất.</p>
        </ConfirmDialog>
      )}
      {confirmDelete && (
        <ConfirmDialog title="Xoá khung đang treo ảnh?" confirmLabel="Xoá khung" cancelLabel="Giữ lại" onConfirm={() => { const it = confirmDelete; setConfirmDelete(null); doRemove(it); }} onCancel={cancelDelete}>
          <p>Khung {confirmDelete.id} đang treo ảnh. Xoá khung thì ảnh không còn hiện trong tour (ảnh vẫn ở trong Kho ảnh; thêm lại khung cùng mã thì ảnh hiện lại).</p>
        </ConfirmDialog>
      )}
    </section>
  );
}
