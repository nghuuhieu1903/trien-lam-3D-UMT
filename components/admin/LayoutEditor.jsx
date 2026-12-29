'use client';

import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { getDraft, listPieces, publish, saveDraft } from '@/lib/admin/api';
import { editFromMeta, minSafeRoomSize, setRoomSize } from '@/lib/admin/roomEdit';
import { ID_RE, ROOM_SIZE_RANGE, normalizeLayout, normalizeSite } from '@/lib/data/schema';
import { rectCorners } from '@/lib/geometry/rect';
import {
  calibratePlan, createHistory, GRID, placeRoom, planToWorld, reconcileConnections, snapPosition, snapRotation, worldDoors, worldToPlan,
} from '@/lib/layout/editor';
import { validateFloor } from '@/lib/layout/validate';
import { doorLocal, frameLocal, isWallFrameOnOpenWall, isWallOpen, wallSegments } from '@/lib/rooms/contract';
import { createRoomCtx } from '@/lib/rooms/ctx';
import { applyOverride, instantiatePiece, loadPiece, roomUrl } from '@/lib/rooms/loader';
import { disposeGroup, loadShell } from '@/lib/admin/pieceLoad';
import { placeholderMeta } from '@/lib/rooms/placeholder';
import ConfirmDialog from './ConfirmDialog';
import { btnPrimary, btnSecondary, focusRing, inputCls } from './ui';

const MISSING_PREFIX = 'Không tải được';
const DRAG_PX = 3; // chuột dời dưới mức này (px) thì coi là bấm, không phải kéo
const NS = { vectorEffect: 'non-scaling-stroke' };
const round3 = (n) => Math.round(n * 1000) / 1000 + 0;
const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const stripSnap = ({ snapped, ...floor }) => floor; // eslint-disable-line no-unused-vars
const inRect = (r, e) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;

function shapesOf(meta) {
  const safe = (fn) => {
    try {
      return fn();
    } catch {
      return [];
    }
  };
  return {
    walls: safe(() => wallSegments(meta)),
    doors: safe(() => (meta.doors ?? []).map((d) => doorLocal(meta, d))),
    frames: safe(() => (meta.frames ?? []).filter((f) => !isWallFrameOnOpenWall(meta, f)).map((f) => frameLocal(meta, f))),
  };
}

function buildRoomPieceState(id, rawPiece, override, baseColliders = []) {
  const r = applyOverride(rawPiece, override, { expectedId: id });
  if (r.ok) return { status: 'ok', meta: r.meta, errors: [], shapes: shapesOf(r.meta), basePiece: rawPiece, baseColliders };
  const missing = String(r.errors[0] ?? '').startsWith(MISSING_PREFIX);
  const meta = placeholderMeta(id, r.meta?.name ?? id);
  return { status: missing ? 'missing' : 'bad', meta, errors: r.errors, shapes: shapesOf(meta), basePiece: rawPiece, baseColliders };
}

// override: chỉnh sửa phòng trong bản nháp (layout.roomOverrides[id]) – cửa mới / bỏ cửa / đổi cỡ / mở tường ảnh hưởng tới bố cục.
async function loadRoom(id, override) {
  const rawPiece = await loadPiece(roomUrl(id), { expectedId: id });
  let baseColliders = [];
  if (rawPiece.ok) {
    const THREE = await import('three');
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), rawPiece, { id });
    baseColliders = inst.isPlaceholder ? [] : inst.colliders;
    disposeGroup(inst.group);
  }
  return buildRoomPieceState(id, rawPiece, override, baseColliders);
}

function floorIssues(floor, shell, pieces) {
  if (!floor || !shell?.ok) return [];
  return validateFloor({
    walkable: shell.walkable,
    shellObstacles: shell.obstacles,
    rooms: floor.rooms.map((r) => ({ ...r, meta: (pieces[r.id] ?? {}).meta ?? placeholderMeta(r.id) })),
    connections: floor.connections,
  });
}

// Nhãn cho phòng có vấn đề về file. "lỗi khuôn" bấm được để xem lỗi và mở trang xem thử phòng.
function PieceBadge({ id, piece }) {
  const [open, setOpen] = useState(false);
  if (!piece || piece.status === 'ok') return null;
  if (piece.status === 'missing') return <span className="shrink-0 rounded-control bg-warning-soft px-2 text-sm font-semibold text-warning-foreground">thiếu file</span>;
  return (
    <span className="shrink-0">
      <button type="button" aria-expanded={open} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }} className={`rounded-control bg-warning-soft px-2 text-sm font-semibold text-warning-foreground ${focusRing}`}>lỗi khuôn</button>
      {open && (
        <div className="mt-1 space-y-1 text-sm text-fg-secondary">
          <ul className="list-disc pl-5">{piece.errors.map((m, i) => <li key={i}>{m}</li>)}</ul>
          <a href={`/admin/room-preview?id=${encodeURIComponent(id)}`} target="_blank" rel="noopener noreferrer" className={`font-semibold text-brand underline ${focusRing}`}>Mở trang xem thử phòng</a>
        </div>
      )}
    </span>
  );
}

function RoomShape({ room, piece, selected, issues, px, onSelect }) {
  const { size } = piece.meta;
  const { walls, doors, frames } = piece.shapes;
  const bad = issues.length > 0;
  const name = piece.meta.name ?? room.id;
  const handleZ = -size.d / 2 - 26 * px;
  const hw = size.w / 2;
  const hd = size.d / 2;
  const wallEdges = {
    N: [-hw, -hd, hw, -hd],
    S: [-hw, hd, hw, hd],
    E: [hw, -hd, hw, hd],
    W: [-hw, -hd, -hw, hd],
  };
  const openWalls = ['N', 'E', 'S', 'W'].filter((w) => isWallOpen(piece.meta, w));
  return (
    <g
      data-room-id={room.id}
      data-x={room.x}
      data-z={room.z}
      data-rot={room.rot || 0}
      data-issue={bad ? 'true' : undefined}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onFocus={() => onSelect?.(room.id)}
      aria-label={`${name}${bad ? `. Cảnh báo: ${issues.join('; ')}` : ''}`}
      transform={`translate(${room.x} ${room.z}) rotate(${room.rot || 0})`}
      className="group cursor-move outline-none"
    >
      <title>{bad ? issues.join('\n') : name}</title>
      <rect x={-size.w / 2} y={-size.d / 2} width={size.w} height={size.d} fillOpacity={selected ? 0.9 : 0.7} className={selected ? 'fill-brand-subtle' : 'fill-surface'} />
      <rect x={-size.w / 2 - 3 * px} y={-size.d / 2 - 3 * px} width={size.w + 6 * px} height={size.d + 6 * px} {...NS} strokeWidth={2} strokeDasharray="6 4" className="fill-none stroke-brand opacity-0 group-focus-visible:opacity-100" />
      {walls.map(([ax, az, bx, bz], i) => (
        <line key={i} x1={ax} y1={az} x2={bx} y2={bz} {...NS} strokeWidth={bad ? 3 : 1.5} strokeLinecap="square" className={bad ? 'stroke-primary' : 'stroke-brand'} />
      ))}
      {openWalls.map((w) => {
        const [ax, az, bx, bz] = wallEdges[w];
        return (
          <line
            key={`open-${w}`}
            x1={ax}
            y1={az}
            x2={bx}
            y2={bz}
            {...NS}
            strokeWidth={bad ? 2.5 : 1.5}
            strokeDasharray="4 4"
            className={bad ? 'stroke-primary' : 'stroke-fg-muted'}
          />
        );
      })}
      {doors.map((d, i) => {
        const along = d.nz !== 0;
        const h = d.width / 2;
        return <line key={i} x1={d.x - (along ? h : 0)} y1={d.z - (along ? 0 : h)} x2={d.x + (along ? h : 0)} y2={d.z + (along ? 0 : h)} {...NS} strokeWidth={1.5} strokeDasharray="3 3" className="stroke-accent" />;
      })}
      {frames.map((f, i) => <circle key={i} cx={f.x} cy={f.z} r={2.5 * px} className="fill-brand" />)}
      {selected && (
        <g data-rot-handle="1" className="cursor-grab">
          <line x1={0} y1={-size.d / 2} x2={0} y2={handleZ} {...NS} strokeWidth={1.5} className="stroke-brand" />
          <circle cx={0} cy={handleZ} r={14 * px} className="fill-transparent" />
          <circle cx={0} cy={handleZ} r={7 * px} {...NS} strokeWidth={2} className="fill-surface stroke-brand" />
        </g>
      )}
    </g>
  );
}

function FloorWorkspace({ floor, shell, pieces, metas, listing, placedElsewhere, roomOverrides, onCommit, onResizeRoom, onUndo, onRedo }) {
  const svgRef = useRef(null);
  const sideRef = useRef(null);
  const gesture = useRef(null);
  const raf = useRef(null);
  const floorRef = useRef(floor);
  floorRef.current = floor;
  const [box, setBox] = useState({ w: 800, h: 600 });
  const [view, setView] = useState(null); // { cx, cz, w } hoặc null = vừa khung
  const [sel, setSel] = useState(null);
  const [live, setLive] = useState(null); // { floor, snapped, overSide } khi đang kéo
  const [calib, setCalib] = useState(null); // { points: [[px,py]...], meters }
  const plan = floor.plan;
  const hasImage = !!(plan.image && plan.imageW > 0 && plan.imageH > 0 && plan.pxPerMeter > 0);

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

  const initialRooms = useRef(floor.rooms).current;
  const fit = useMemo(() => {
    const pts = [...shell.walkable];
    for (const r of initialRooms) {
      const m = pieces[r.id]?.meta;
      if (m) pts.push(...rectCorners({ x: r.x, z: r.z, w: m.size.w, d: m.size.d, rot: r.rot || 0 }));
    }
    const xs = pts.map((p) => p[0]);
    const zs = pts.map((p) => p[1]);
    const [x0, x1, z0, z1] = xs.length ? [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] : [-20, 20, -20, 20];
    return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: Math.max(x1 - x0, ((z1 - z0) * box.w) / box.h) * 1.12 };
  }, [shell, pieces, initialRooms, box]);

  const v = view ?? fit;
  const vh = (v.w * box.h) / box.w;
  const px = v.w / box.w; // mét cho 1 px màn hình
  const shown = live?.floor ?? floor;

  const toWorldPt = useCallback((e) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return { x: 0, z: 0 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, z: p.y };
  }, []);

  const zoomBy = (f, e) => {
    if (gesture.current) return;
    const nw = Math.min(400, Math.max(6, v.w * f));
    const p = e ? toWorldPt(e) : { x: v.cx, z: v.cz };
    const k = nw / v.w;
    setView({ cx: p.x + (v.cx - p.x) * k, cz: p.z + (v.cz - p.z) * k, w: nw });
  };
  const zoomRef = useRef(zoomBy);
  zoomRef.current = zoomBy;
  useEffect(() => {
    const el = svgRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      zoomRef.current(e.deltaY > 0 ? 1.15 : 1 / 1.15, e);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const overSide = (e) => !!sideRef.current && inRect(sideRef.current.getBoundingClientRect(), e);
  const overSvg = (e) => !!svgRef.current && inRect(svgRef.current.getBoundingClientRect(), e);

  // Tính bố cục tạm cho con trỏ hiện tại. Dùng cả khi kéo và lúc thả, nên hai bên luôn khớp nhau.
  const computeLive = (g, e) => {
    const cur = floorRef.current;
    const p = toWorldPt(e);
    if (g.type === 'rotate') {
      const c = cur.rooms.find((r) => r.id === g.id);
      const deg = (Math.atan2(p.x - c.x, -(p.z - c.z)) * 180) / Math.PI;
      const f = placeRoom(cur, g.id, { rot: snapRotation(deg, e.altKey) }, metas, { snap: false });
      return { floor: stripSnap(f), snapped: null, overSide: false };
    }
    const pos = (x, z) => (e.altKey ? { x: round3(x), z: round3(z) } : { x: snapPosition(x), z: snapPosition(z) });
    if (g.type === 'add') {
      if (!overSvg(e)) return { floor: cur, snapped: null, overSide: false, outside: true };
      const base = { ...cur, rooms: [...cur.rooms, { id: g.id, x: 0, z: 0, rot: 0 }] };
      const f = placeRoom(base, g.id, pos(p.x, p.z), metas);
      return { floor: stripSnap(f), snapped: f.snapped, overSide: false };
    }
    const f = placeRoom(cur, g.id, pos(g.room.x + p.x - g.start.x, g.room.z + p.z - g.start.z), metas);
    return { floor: stripSnap(f), snapped: f.snapped, overSide: overSide(e) };
  };

  const applyGesture = (e) => {
    const g = gesture.current;
    if (!g) return;
    if (g.type === 'pan') {
      const m = g.view.w / box.w;
      setView({ cx: g.view.cx - (e.clientX - g.client.x) * m, cz: g.view.cz - (e.clientY - g.client.y) * m, w: g.view.w });
    } else {
      setLive(computeLive(g, e));
    }
  };

  const cancelFrame = () => {
    if (raf.current != null) cancelAnimationFrame(raf.current);
    raf.current = null;
  };

  const abortGesture = () => {
    cancelFrame();
    gesture.current = null;
    setLive(null);
  };
  useEffect(() => () => cancelFrame(), []);

  const removeRoom = (id) => {
    const cur = floorRef.current;
    const rooms = cur.rooms.filter((r) => r.id !== id);
    onCommit({ ...cur, rooms, connections: reconcileConnections(rooms, metas, cur.connections) });
    setSel((s) => (s === id ? null : s));
  };

  const onMovePointer = (e) => {
    const g = gesture.current;
    if (!g) return;
    g.last = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
    if (!g.moved && Math.hypot(e.clientX - g.client.x, e.clientY - g.client.y) < DRAG_PX) return;
    g.moved = true;
    if (raf.current == null) {
      raf.current = requestAnimationFrame(() => {
        raf.current = null;
        if (gesture.current?.last) applyGesture(gesture.current.last);
      });
    }
  };

  const onUpPointer = (e) => {
    const g = gesture.current;
    if (!g) return;
    cancelFrame();
    gesture.current = null;
    if (g.type === 'pan') {
      if (g.moved) return;
      if (calib && hasImage) {
        const p = toWorldPt(e);
        const point = worldToPlan([p.x, p.z], plan).map((n) => Math.round(n * 10) / 10);
        setCalib((c) => (c ? { ...c, points: c.points.length >= 2 ? [point] : [...c.points, point] } : c));
      } else {
        setSel(null);
      }
      return;
    }
    if (!g.moved) {
      setLive(null);
      return;
    }
    const res = computeLive(g, e);
    setLive(null);
    if (g.type === 'move' && res.overSide) {
      removeRoom(g.id);
      return;
    }
    if (res.outside) return;
    onCommit(res.floor);
    if (g.type === 'add') setSel(g.id);
  };

  const onDownSvg = (e) => {
    if (e.button !== 0) return;
    svgRef.current.setPointerCapture(e.pointerId);
    const client = { x: e.clientX, y: e.clientY };
    const handle = !calib && e.target.closest?.('[data-rot-handle]');
    const roomEl = !calib && e.target.closest?.('[data-room-id]');
    if (handle && roomEl) {
      gesture.current = { type: 'rotate', id: roomEl.dataset.roomId, client };
    } else if (roomEl) {
      const id = roomEl.dataset.roomId;
      const room = floorRef.current.rooms.find((r) => r.id === id);
      setSel(id);
      gesture.current = { type: 'move', id, client, room, start: toWorldPt(e) };
    } else {
      gesture.current = { type: 'pan', client, view: v };
    }
  };

  const onDownRow = (e, id) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { type: 'add', id, client: { x: e.clientX, y: e.clientY } };
  };

  const addAtCentre = (id) => {
    const cur = floorRef.current;
    const base = { ...cur, rooms: [...cur.rooms, { id, x: snapPosition(v.cx), z: snapPosition(v.cz), rot: 0 }] };
    onCommit(stripSnap(placeRoom(base, id, {}, metas, { snap: false })));
    setSel(id);
  };

  const moveSelected = (dx, dz) => {
    const cur = floorRef.current;
    const r = cur.rooms.find((x) => x.id === sel);
    if (r) onCommit(stripSnap(placeRoom(cur, r.id, { x: round3(r.x + dx), z: round3(r.z + dz) }, metas, { snap: false })));
  };
  const rotateSelected = () => {
    const cur = floorRef.current;
    const r = cur.rooms.find((x) => x.id === sel);
    if (r) onCommit(stripSnap(placeRoom(cur, r.id, { rot: snapRotation((r.rot || 0) + 45, true) }, metas, { snap: false })));
  };

  const keyRef = useRef(null);
  keyRef.current = (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && (t.matches('input, textarea, select') || t.isContentEditable)) return;
    if (document.querySelector('[role=dialog]')) return;
    if (gesture.current) {
      if (e.key === 'Escape') abortGesture();
      if (e.key === 'Alt') e.preventDefault(); // Alt khi đang kéo không được mở menu trình duyệt
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && key === 'z') {
      e.preventDefault();
      if (e.shiftKey) onRedo();
      else onUndo();
      return;
    }
    if (mod && key === 'y') {
      e.preventDefault();
      onRedo();
      return;
    }
    if (mod || !sel) return;
    const step = { arrowleft: [-GRID, 0], arrowright: [GRID, 0], arrowup: [0, -GRID], arrowdown: [0, GRID] }[key];
    if (step) {
      e.preventDefault();
      moveSelected(...step);
    } else if (key === 'r') {
      rotateSelected();
    } else if (key === 'delete' || key === 'backspace') {
      e.preventDefault();
      removeRoom(sel);
    } else if (key === 'escape') {
      setSel(null);
    }
  };
  useEffect(() => {
    const onKey = (e) => keyRef.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const issues = useMemo(() => floorIssues(shown, shell, pieces), [shown, shell, pieces]);
  const byRoom = useMemo(() => {
    const m = {};
    for (const it of issues) (m[it.roomId] ??= []).push(it.message);
    return m;
  }, [issues]);

  const patchPlan = (patch) => onCommit({ ...floor, plan: { ...plan, ...patch } });
  const applyCalibration = () => {
    const ppm = calib && calib.points.length === 2 ? calibratePlan(calib.points[0], calib.points[1], Number(calib.meters)) : null;
    if (!ppm) return;
    patchPlan({ pxPerMeter: Math.round(ppm * 1000) / 1000 });
    setCalib(null);
  };

  const unplaced = listing.filter((id) => !placedElsewhere.has(id) && !floor.rooms.some((r) => r.id === id));
  const dragging = live && gesture.current?.type === 'move';
  const selRoom = floor.rooms.find((r) => r.id === sel);
  const connectionDots = shown.connections.flatMap((c) => {
    const [rid] = c.a.split('.');
    const r = shown.rooms.find((x) => x.id === rid);
    const m = r && metas[rid];
    const d = m ? worldDoors({ ...r, meta: m }).find((x) => x.key === c.a) : null;
    return d ? [d] : [];
  });
  const label = 'block text-sm font-semibold text-fg';
  const pill = `inline-flex min-h-touch min-w-touch items-center justify-center rounded-control border border-line-strong bg-surface px-3 font-semibold text-fg hover:bg-surface-hover ${focusRing}`;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={pill} aria-label="Phóng to" onClick={() => zoomBy(1 / 1.3)}>+</button>
          <button type="button" className={pill} aria-label="Thu nhỏ" onClick={() => zoomBy(1.3)}>−</button>
          <button type="button" className={pill} onClick={() => setView(null)}>Vừa khung</button>
          <button type="button" className={pill} disabled={!hasImage} aria-pressed={!!calib} onClick={() => setCalib((c) => (c ? null : { points: [], meters: '' }))}>Chỉnh tỉ lệ sa bàn</button>
          {!plan.image && <span className="text-sm text-fg-muted">Tầng này chưa có ảnh sa bàn.</span>}
          {plan.image && !hasImage && <span className="text-sm text-fg-muted">Ảnh sa bàn chưa có kích thước, chưa vẽ được.</span>}
        </div>

        {calib && (
          <div className="space-y-3 rounded-panel border border-line p-3" data-testid="calibration">
            <p className="text-sm text-fg-secondary">
              {calib.points.length < 2
                ? `Bấm điểm ${calib.points.length === 0 ? 'thứ nhất' : 'thứ hai'} trên ảnh sa bàn (bấm, không kéo).`
                : 'Nhập khoảng cách thật giữa hai điểm vừa chọn.'}
              {' '}Tỉ lệ hiện tại: {plan.pxPerMeter} px/m.
            </p>
            {calib.points.length === 2 && (
              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                  <label htmlFor="cal-m" className={label}>Khoảng cách (m)</label>
                  <input id="cal-m" type="number" min="0" step="0.01" value={calib.meters} onChange={(e) => setCalib((c) => ({ ...c, meters: e.target.value }))} className={inputCls} />
                </div>
                <button type="button" onClick={applyCalibration} disabled={!(Number(calib.meters) > 0)} className={btnSecondary}>Áp dụng tỉ lệ</button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-fg">Căn ảnh:</span>
              <button type="button" className={pill} aria-label="Dời ảnh sang trái" onClick={() => patchPlan({ offsetX: round3(plan.offsetX - GRID) })}>←</button>
              <button type="button" className={pill} aria-label="Dời ảnh sang phải" onClick={() => patchPlan({ offsetX: round3(plan.offsetX + GRID) })}>→</button>
              <button type="button" className={pill} aria-label="Dời ảnh lên" onClick={() => patchPlan({ offsetZ: round3(plan.offsetZ - GRID) })}>↑</button>
              <button type="button" className={pill} aria-label="Dời ảnh xuống" onClick={() => patchPlan({ offsetZ: round3(plan.offsetZ + GRID) })}>↓</button>
              <button type="button" className={pill} aria-label="Xoay ảnh ngược chiều kim đồng hồ 1 độ" onClick={() => patchPlan({ rotation: snapRotation(plan.rotation - 1, true) })}>−1°</button>
              <button type="button" className={pill} aria-label="Xoay ảnh theo chiều kim đồng hồ 1 độ" onClick={() => patchPlan({ rotation: snapRotation(plan.rotation + 1, true) })}>+1°</button>
              <span className="text-sm text-fg-muted">x {plan.offsetX} · z {plan.offsetZ} · {plan.rotation}°</span>
            </div>
          </div>
        )}

        <svg
          ref={svgRef}
          data-testid="layout-plan"
          role="group"
          aria-label="Sơ đồ tầng nhìn từ trên xuống, phía Bắc ở trên. Kéo nền để dời khung nhìn, cuộn để phóng to."
          viewBox={`${v.cx - v.w / 2} ${v.cz - vh / 2} ${v.w} ${vh}`}
          onPointerDown={onDownSvg}
          onPointerMove={onMovePointer}
          onPointerUp={onUpPointer}
          onPointerCancel={abortGesture}
          onLostPointerCapture={() => { if (gesture.current && gesture.current.type !== 'add') abortGesture(); }}
          className={`h-[70vh] min-h-[420px] w-full touch-none select-none rounded-card border border-line bg-surface-muted ${calib ? 'cursor-crosshair' : 'cursor-grab'}`}
        >
          {hasImage && (
            <image
              href={plan.image}
              x={plan.offsetX}
              y={plan.offsetZ}
              width={plan.imageW / plan.pxPerMeter}
              height={plan.imageH / plan.pxPerMeter}
              preserveAspectRatio="none"
              opacity={0.55}
              transform={`rotate(${plan.rotation || 0} ${plan.offsetX} ${plan.offsetZ})`}
            />
          )}
          <polygon points={shell.walkable.map((p) => p.join(',')).join(' ')} {...NS} strokeWidth={2} fillOpacity={0.35} className="fill-surface stroke-fg-muted" />
          {shell.obstacles.map((o, i) => <rect key={i} x={o.x - o.w / 2} y={o.z - o.d / 2} width={o.w} height={o.d} transform={o.rot ? `rotate(${o.rot} ${o.x} ${o.z})` : undefined} className="fill-fg-subtle" />)}
          {shell.elevators.map((el, i) => (
            <g key={i} transform={`translate(${el.x} ${el.z}) rotate(${el.rot})`}>
              <rect x={-1.6} y={-1.2} width={3.2} height={2.4} {...NS} strokeWidth={1.5} fillOpacity={0.3} className="fill-brand stroke-brand" />
              <text textAnchor="middle" dominantBaseline="central" fontSize={Math.min(0.9, 11 * px)} fontWeight="700" className="fill-brand">TM</text>
            </g>
          ))}
          {shown.rooms.map((r) => (
            <RoomShape key={r.id} room={r} piece={pieces[r.id]} selected={r.id === sel} issues={byRoom[r.id] ?? []} px={px} onSelect={calib ? undefined : setSel} />
          ))}
          {shown.rooms.map((r) => (
            <text key={r.id} x={r.x} y={r.z} textAnchor="middle" dominantBaseline="central" fontSize={12 * px} fontWeight="700" pointerEvents="none" {...NS} strokeWidth={3} style={{ paintOrder: 'stroke' }} className="fill-fg stroke-surface">
              {pieces[r.id]?.meta?.name ?? r.id}{pieces[r.id]?.status === 'missing' ? ' (thiếu file)' : pieces[r.id]?.status === 'bad' ? ' (lỗi khuôn)' : ''}
            </text>
          ))}
          {connectionDots.map((d) => <circle key={d.key} data-testid="connection-dot" cx={d.x} cy={d.z} r={4 * px} className="fill-accent" />)}
          {calib?.points.map((p, i) => {
            const [x, z] = planToWorld(p, plan);
            return <circle key={i} cx={x} cy={z} r={5 * px} {...NS} strokeWidth={2} className="fill-accent stroke-brand" />;
          })}
        </svg>
        <p className="text-sm text-fg-muted">Kéo phòng để dời (giữ Alt: không bám lưới) · tay nắm tròn để xoay (giữ Alt: xoay tự do) · R xoay 45° · mũi tên dời 0,25 m · Delete bỏ khỏi tầng · Ctrl+Z / Ctrl+Y hoàn tác.</p>
      </div>

      <aside ref={sideRef} aria-label="Danh sách phòng" className={`min-w-0 space-y-5 rounded-panel border p-3 transition-colors duration-fast ${live?.overSide ? 'border-primary bg-primary-soft/20' : 'border-line bg-surface'}`} data-testid="layout-side">
        {dragging && <p className="font-semibold text-fg">Thả vào đây để bỏ phòng khỏi tầng</p>}
        {selRoom && (() => {
          const selPiece = pieces[selRoom.id];
          const selBaseMeta = selPiece?.status === 'ok' ? selPiece.basePiece?.meta : null;
          const selBaseColliders = selPiece?.baseColliders ?? [];
          const selRoomOv = roomOverrides?.[selRoom.id] ?? null;
          const selRoomEdit = selBaseMeta && selPiece?.meta ? editFromMeta(selPiece.meta, selRoomOv, selBaseMeta) : null;
          const selSizeBounds = selBaseMeta?.size && selRoomEdit ? minSafeRoomSize(selBaseMeta, selBaseColliders, selRoomEdit) : null;
          return (
            <section className="space-y-2" data-testid="room-detail">
              <div>
                <h2 className="font-extrabold text-fg">{selPiece?.meta?.name ?? selRoom.id}</h2>
                <p className="text-sm text-fg-secondary">x {selRoom.x} · z {selRoom.z} · {selRoom.rot || 0}°</p>
              </div>
              {selBaseMeta?.size && selPiece?.meta?.size && selRoomEdit && selSizeBounds && onResizeRoom && (
                <div className="space-y-2 rounded-control border border-line bg-surface-muted p-2.5" data-testid="layout-room-size">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-fg">Kích thước sàn phòng (Hướng B)</span>
                    {selRoomOv?.size && (
                      <button
                        type="button"
                        onClick={() => onResizeRoom(selRoom.id, null)}
                        className={`text-xs font-semibold text-brand underline ${focusRing}`}
                      >
                        Về kích thước gốc
                      </button>
                    )}
                  </div>
                  <label className="block space-y-1 text-xs font-semibold text-fg-secondary">
                    <span>Rộng (W): {fmt(selPiece.meta.size.w)} m (tối thiểu {fmt(selSizeBounds.minW)} m)</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={selSizeBounds.minW}
                        max={ROOM_SIZE_RANGE.max}
                        step="0.2"
                        value={selPiece.meta.size.w}
                        onChange={(e) => {
                          const nextEdit = setRoomSize(selBaseMeta, selRoomEdit, { w: Number(e.target.value) }, selBaseColliders);
                          onResizeRoom(selRoom.id, nextEdit.size);
                        }}
                        className="flex-1 accent-brand"
                      />
                      <input
                        type="number"
                        min={selSizeBounds.minW}
                        max={ROOM_SIZE_RANGE.max}
                        step="0.05"
                        value={selPiece.meta.size.w}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isFinite(val)) return;
                          const nextEdit = setRoomSize(selBaseMeta, selRoomEdit, { w: val }, selBaseColliders);
                          onResizeRoom(selRoom.id, nextEdit.size);
                        }}
                        className={`${inputCls} w-20 py-1 text-xs`}
                      />
                    </div>
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-fg-secondary">
                    <span>Sâu (D): {fmt(selPiece.meta.size.d)} m (tối thiểu {fmt(selSizeBounds.minD)} m)</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={selSizeBounds.minD}
                        max={ROOM_SIZE_RANGE.max}
                        step="0.2"
                        value={selPiece.meta.size.d}
                        onChange={(e) => {
                          const nextEdit = setRoomSize(selBaseMeta, selRoomEdit, { d: Number(e.target.value) }, selBaseColliders);
                          onResizeRoom(selRoom.id, nextEdit.size);
                        }}
                        className="flex-1 accent-brand"
                      />
                      <input
                        type="number"
                        min={selSizeBounds.minD}
                        max={ROOM_SIZE_RANGE.max}
                        step="0.05"
                        value={selPiece.meta.size.d}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isFinite(val)) return;
                          const nextEdit = setRoomSize(selBaseMeta, selRoomEdit, { d: val }, selBaseColliders);
                          onResizeRoom(selRoom.id, nextEdit.size);
                        }}
                        className={`${inputCls} w-20 py-1 text-xs`}
                      />
                    </div>
                  </label>
                  <p className="text-[11px] text-fg-muted">
                    Tối thiểu {fmt(selSizeBounds.minW)} × {fmt(selSizeBounds.minD)} m để bảo vệ cụm nội thất trong phòng.
                  </p>
                </div>
              )}
            </section>
          );
        })()}
        <section>
          <h2 className="mb-2 font-extrabold text-fg">Cảnh báo ({issues.length})</h2>
          {issues.length === 0 ? (
            <p className="text-sm text-fg-muted">Bố cục ổn.</p>
          ) : (
            <ul className="max-h-48 space-y-1 overflow-y-auto" data-testid="layout-issues">
              {issues.map((it, i) => (
                <li key={i}>
                  <button type="button" onClick={() => setSel(it.roomId)} className={`w-full rounded-control p-1 text-left text-sm text-fg-secondary hover:bg-surface-hover ${focusRing}`}>{it.message}</button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-2 font-extrabold text-fg">Phòng chưa đặt ({unplaced.length})</h2>
          {unplaced.length === 0 ? (
            <p className="text-sm text-fg-muted">Mọi phòng đã có trên một tầng.</p>
          ) : (
            <ul className="space-y-2" data-testid="unplaced-list">
              {unplaced.map((id) => (
                <li
                  key={id}
                  data-unplaced={id}
                  onPointerDown={(e) => onDownRow(e, id)}
                  onPointerMove={onMovePointer}
                  onPointerUp={onUpPointer}
                  onPointerCancel={abortGesture}
                  className="flex touch-none cursor-grab flex-wrap items-center gap-2 rounded-control border border-line p-2"
                >
                  <span className="min-w-0 flex-1 truncate font-semibold text-fg">{pieces[id]?.meta?.name ?? id}</span>
                  <PieceBadge id={id} piece={pieces[id]} />
                  <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => addAtCentre(id)} className={`${pill} text-sm`}>Thêm</button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-2 font-extrabold text-fg">Phòng trên tầng ({floor.rooms.length})</h2>
          <p className="mb-2 text-sm text-fg-muted" data-testid="connection-count">Cửa đã nối: {shown.connections.length}</p>
          <ul className="space-y-1" data-testid="placed-list">
            {floor.rooms.map((r) => (
              <li key={r.id} data-placed={r.id} className={`flex flex-wrap items-center gap-2 rounded-control p-1 ${r.id === sel ? 'bg-surface-hover' : ''}`}>
                <button type="button" onClick={() => setSel(r.id)} className={`min-w-0 flex-1 truncate rounded-control text-left font-semibold text-fg ${focusRing}`}>{pieces[r.id]?.meta?.name ?? r.id}</button>
                <PieceBadge id={r.id} piece={pieces[r.id]} />
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}

function firstChangedFloor(a, b) {
  if (!a || !b) return null;
  for (const id of new Set([...Object.keys(a.layout.floors), ...Object.keys(b.layout.floors)])) {
    if (JSON.stringify(a.layout.floors[id]) !== JSON.stringify(b.layout.floors[id])) return id;
  }
  return null;
}

export default function LayoutEditor({ onDirtyChange }) {
  const histRef = useRef(null);
  const [, bump] = useReducer((x) => x + 1, 0);
  const [boot, setBoot] = useState(null); // { pieces, shells, listing }
  const [saved, setSaved] = useState(null); // bản đã lưu lần cuối
  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [floorId, setFloorId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null); // { message, conflict }
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(null);
  const [confirmPublish, setConfirmPublish] = useState(null);
  const doc = histRef.current?.state ?? null;
  const hist = histRef.current;

  const dirty = useMemo(() => !!doc && !!saved && JSON.stringify(doc) !== JSON.stringify(saved), [doc, saved]);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const load = useCallback(async () => {
    try {
      const [draft, listing] = await Promise.all([getDraft(), listPieces()]);
      const site = normalizeSite(draft.site);
      const layout = normalizeLayout(draft.layout);
      const onServer = (listing.rooms ?? []).map((r) => r.id).filter((id) => ID_RE.test(id));
      const ids = [...new Set([...onServer, ...Object.values(layout.floors).flatMap((f) => f.rooms.map((r) => r.id))])];
      const [pieceEntries, shellEntries] = await Promise.all([
        Promise.all(ids.map(async (id) => [id, await loadRoom(id, layout.roomOverrides?.[id])])),
        Promise.all(site.floors.map(async (f) => [f.id, await loadShell(f, layout.floors[f.id]?.shellScale ?? 1, layout.shellOverrides?.[f.id])])),
      ]);
      const initial = { site, layout };
      histRef.current = createHistory(initial);
      setSaved(initial);
      setRevision(draft.revision ?? 0);
      setBoot({ pieces: Object.fromEntries(pieceEntries), shells: Object.fromEntries(shellEntries), listing: onServer });
      setFloorId((cur) => (site.floors.some((f) => f.id === cur) ? cur : site.floors[0]?.id ?? ''));
      setLoadError('');
      setError(null);
      setNotice('');
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const guard = (action) => (dirty ? setPending(() => action) : action());
  const cancelPending = useCallback(() => setPending(null), []);
  const cancelPublish = useCallback(() => setConfirmPublish(null), []);

  const roomOverrides = doc?.layout?.roomOverrides ?? null;
  const pieces = useMemo(() => {
    if (!boot?.pieces) return {};
    const out = {};
    for (const [id, entry] of Object.entries(boot.pieces)) {
      if (entry?.basePiece) out[id] = buildRoomPieceState(id, entry.basePiece, roomOverrides?.[id], entry.baseColliders ?? []);
      else out[id] = entry;
    }
    return out;
  }, [boot, roomOverrides]);

  const metas = useMemo(() => {
    const m = {};
    for (const [id, p] of Object.entries(pieces)) if (p.status === 'ok') m[id] = p.meta;
    return m;
  }, [pieces]);

  const commitFloor = (id, next) => {
    const cur = histRef.current.state;
    setNotice('');
    histRef.current.push({ ...cur, layout: { ...cur.layout, floors: { ...cur.layout.floors, [id]: next } } });
    bump();
  };
  const handleResizeRoom = (roomId, nextSize) => {
    const cur = histRef.current.state;
    const nextMap = { ...(cur.layout.roomOverrides ?? {}) };
    const curRoomOv = { ...(nextMap[roomId] ?? {}) };
    if (nextSize && typeof nextSize.w === 'number' && typeof nextSize.d === 'number') {
      curRoomOv.size = { w: round3(nextSize.w), d: round3(nextSize.d) };
    } else {
      delete curRoomOv.size;
    }
    if (Object.keys(curRoomOv).length > 0) nextMap[roomId] = curRoomOv;
    else delete nextMap[roomId];

    const nextLayout = { ...cur.layout };
    if (Object.keys(nextMap).length > 0) nextLayout.roomOverrides = nextMap;
    else delete nextLayout.roomOverrides;

    const entry = boot?.pieces?.[roomId];
    if (entry?.basePiece) {
      const updatedPiece = buildRoomPieceState(roomId, entry.basePiece, nextMap[roomId], entry.baseColliders ?? []);
      const nextMetas = { ...metas };
      if (updatedPiece.status === 'ok') nextMetas[roomId] = updatedPiece.meta;
      const nextFloors = { ...nextLayout.floors };
      for (const [fid, fl] of Object.entries(nextFloors)) {
        if (fl.rooms.some((r) => r.id === roomId)) {
          nextFloors[fid] = { ...fl, connections: reconcileConnections(fl.rooms, nextMetas, fl.connections) };
        }
      }
      nextLayout.floors = nextFloors;
    }

    if (JSON.stringify(nextLayout) === JSON.stringify(cur.layout)) return;
    setNotice('');
    histRef.current.push({ ...cur, layout: nextLayout });
    bump();
  };
  const step = (dir) => {
    if (!histRef.current) return;
    const before = histRef.current.state;
    const after = dir === 'undo' ? histRef.current.undo() : histRef.current.redo();
    if (after === before) return;
    setNotice('');
    bump();
    const changed = firstChangedFloor(before, after);
    if (changed && changed !== floorId) setFloorId(changed);
  };

  async function doSave() {
    const snapshot = histRef.current.state;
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
  }, 'Đã xuất bản. Người xem sẽ thấy bố cục mới.');

  const startPublish = () => {
    const floors = boot.shells;
    const list = Object.keys(histRef.current.state.layout.floors).flatMap((id) => {
      const name = doc.site.floors.find((f) => f.id === id)?.name ?? id;
      return floorIssues(doc.layout.floors[id], floors[id], pieces).map((it) => `${name}: ${it.message}`);
    });
    if (list.length) setConfirmPublish(list);
    else publishNow();
  };

  if (loadError) {
    return (
      <section>
        <p role="alert" className="font-semibold text-warning-foreground">{loadError}</p>
        <button type="button" onClick={load} className={`${btnSecondary} mt-3`}>Thử lại</button>
      </section>
    );
  }
  if (!boot || !doc) return <p role="status" className="text-fg-muted">Đang tải bố cục…</p>;

  const floors = doc.site.floors;
  const floor = floors.find((f) => f.id === floorId);
  const floorLayout = doc.layout.floors[floorId];
  const shell = boot.shells[floorId];
  const previewUrl = `/?draft=1&floor=${encodeURIComponent(floorId)}`;
  const placedElsewhere = new Set(
    Object.entries(doc.layout.floors).filter(([id]) => id !== floorId).flatMap(([, f]) => f.rooms.map((r) => r.id)),
  );

  return (
    <section aria-label="Bố cục tầng" className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor="lay-floor" className="block text-sm font-semibold text-fg">Tầng</label>
          <select id="lay-floor" value={floorId} onChange={(e) => setFloorId(e.target.value)} className={inputCls}>
            {floors.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <button type="button" onClick={() => step('undo')} disabled={!hist.canUndo} className={btnSecondary}>Hoàn tác</button>
        <button type="button" onClick={() => step('redo')} disabled={!hist.canRedo} className={btnSecondary}>Làm lại</button>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {dirty && <span className="text-sm font-semibold text-fg-muted">Có thay đổi chưa lưu</span>}
          {dirty ? (
            <button type="button" onClick={() => { setError(null); setNotice('Hãy bấm Lưu nháp trước khi xem thử 3D.'); }} className={btnSecondary}>Xem thử 3D</button>
          ) : (
            <a href={previewUrl} target="_blank" rel="noopener noreferrer" className={btnSecondary}>Xem thử 3D</a>
          )}
          <button type="button" onClick={save} disabled={busy || !dirty} className={btnSecondary}>{busy ? 'Đang lưu…' : 'Lưu nháp'}</button>
          <button type="button" onClick={startPublish} disabled={busy} className={btnPrimary}>Xuất bản</button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-control border border-warning bg-warning-soft p-3">
          <p className="font-semibold text-warning-foreground">{error.message}</p>
          {error.conflict && <button type="button" onClick={() => guard(load)} className={btnSecondary}>Tải lại</button>}
        </div>
      )}
      {notice && <p role="status" className="font-semibold text-brand">{notice}</p>}

      {shell?.ok && floorLayout ? (
        <FloorWorkspace
          key={floorId}
          floor={floorLayout}
          shell={shell}
          pieces={pieces}
          metas={metas}
          listing={boot.listing}
          placedElsewhere={placedElsewhere}
          roomOverrides={doc.layout.roomOverrides ?? {}}
          onCommit={(next) => commitFloor(floorId, next)}
          onResizeRoom={handleResizeRoom}
          onUndo={() => step('undo')}
          onRedo={() => step('redo')}
        />
      ) : (
        <div role="alert" className="space-y-1 rounded-control border border-warning bg-warning-soft p-3 text-warning-foreground" data-testid="shell-error">
          <p className="font-semibold">Không đọc được khung tầng của {floor?.name ?? floorId}, nên chưa sửa được tầng này.</p>
          <ul className="list-disc pl-5 text-sm">{(shell?.errors ?? ['Tầng này chưa có dữ liệu bố cục']).map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
      )}

      {pending && (
        <ConfirmDialog title="Bỏ các thay đổi chưa lưu?" confirmLabel="Bỏ thay đổi" cancelLabel="Tiếp tục sửa" onConfirm={() => { const a = pending; setPending(null); a(); }} onCancel={cancelPending}>
          <p>Bố cục có thay đổi chưa lưu. Nếu tiếp tục, các thay đổi sẽ mất.</p>
        </ConfirmDialog>
      )}
      {confirmPublish && (
        <ConfirmDialog title="Bố cục còn cảnh báo" confirmLabel="Vẫn xuất bản" cancelLabel="Quay lại sửa" onConfirm={() => { setConfirmPublish(null); publishNow(); }} onCancel={cancelPublish}>
          <p>Nếu xuất bản bây giờ, người xem sẽ gặp các vấn đề sau:</p>
          <ul className="mt-2 max-h-60 list-disc space-y-1 overflow-y-auto pl-5 text-sm">{confirmPublish.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </ConfirmDialog>
      )}
    </section>
  );
}
