// Logic thuần của màn "Sửa phòng": kéo / thêm / xoá cửa và khung, bám lưới 0,05 m, giữ trong tường, không chồng nhau
// (luật lấy từ lib/rooms/contract.js), chỉnh sửa tối thiểu gửi vào layout.roomOverrides, kiểm tra trực tiếp.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import {
  SNAP, snap, editFromMeta, editMeta, overrideFromEdit, fits, moveItem, addFrame, addDoor, removeItem,
  moveExplicit, rotateExplicit, setWall, validateEdit, WALL_PALETTE, isWallFrame,
  minSafeRoomSize, setRoomSize, addProp,
} from '../../lib/admin/roomEdit.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

// Phòng 10 × 8 × 3 m, một cửa ở tường S, hai khung ở tường N.
const base = {
  id: 'r', name: 'Phòng thử', size: { w: 10, d: 8, h: 3 },
  doors: [{ id: 'main', wall: 'S', offset: 0, width: 2, height: 2.6 }],
  frames: [
    { id: 'a', wall: 'N', offset: -2, y: 1.6, w: 1, h: 0.8 },
    { id: 'b', wall: 'N', offset: 2, y: 1.6, w: 1, h: 0.8 },
    { id: 'st', kind: 'standee', x: 1, z: 1, rot: 0, w: 0.8, h: 2 },
  ],
  spawn: { x: 0, z: 0, facing: 'N' },
};
const frame = (edit, id) => edit.frames.find((f) => f.id === id);
const door = (edit, id) => edit.doors.find((d) => d.id === id);

describe('bám lưới', () => {
  it('0,05 m, giữ Alt (free) thì không bám', () => {
    expect(SNAP).toBe(0.05);
    expect(snap(1.234)).toBe(1.25);
    expect(snap(-0.026)).toBe(-0.05);
    expect(snap(1.234, true)).toBe(1.234);
  });
});

describe('editFromMeta / overrideFromEdit', () => {
  it('chưa sửa gì thì không có chỉnh sửa; chỉ gửi danh sách đã đổi', () => {
    const e = editFromMeta(base);
    expect(e.frames).not.toBe(base.frames);
    expect(overrideFromEdit(base, e)).toEqual({});
    const moved = moveItem(base, e, 'frame', 'a', { offset: -1.5 });
    const o = overrideFromEdit(base, moved);
    expect(Object.keys(o)).toEqual(['frames']);
    expect(o.frames.find((f) => f.id === 'a').offset).toBe(-1.5);
    expect(base.frames[0].offset).toBe(-2); // meta gốc không bị sửa
    const glass = setWall(e, 'E', { kind: 'glass' });
    expect(overrideFromEdit(base, glass)).toEqual({ walls: { E: { kind: 'glass' } } });
    expect(editMeta(base, glass).walls).toEqual({ E: { kind: 'glass' } });
  });
  it('setWall: đổi màu giữ kiểu, null thì về như code phòng', () => {
    let e = setWall(editFromMeta(base), 'N', { kind: 'glass' });
    e = setWall(e, 'N', { color: WALL_PALETTE[1].hex });
    expect(e.walls.N).toEqual({ kind: 'glass', color: WALL_PALETTE[1].hex });
    e = setWall(e, 'N', { color: null });
    expect(e.walls.N).toEqual({ kind: 'glass' });
    expect(setWall(e, 'N', null).walls).toEqual({});
    expect(WALL_PALETTE.every((p) => /^#[0-9A-F]{6}$/.test(p.hex) && p.label)).toBe(true);
  });
  it('isWallFrame: khung có x, z là khung đặt tự do (sơ đồ), còn lại là khung tường', () => {
    expect(isWallFrame(base.frames[0])).toBe(true);
    expect(isWallFrame(base.frames[2])).toBe(false);
  });
});

describe('kéo khung / cửa trên tường', () => {
  const e0 = editFromMeta(base);
  it('kéo sang phải và lên, bám lưới', () => {
    const e = moveItem(base, e0, 'frame', 'a', { offset: -1.33, y: 1.92 });
    expect(frame(e, 'a')).toMatchObject({ offset: -1.35, y: 1.9 });
  });
  it('giữ trong tường: không vượt đầu tường (chừa bề dày tường), không xuyên sàn / trần', () => {
    const e = moveItem(base, e0, 'frame', 'a', { offset: -20, y: 10 });
    expect(frame(e, 'a').offset).toBeCloseTo(-(5 - 0.2 - 0.5), 6);
    expect(frame(e, 'a').y).toBeCloseTo(3 - 0.4, 6);
    const d = moveItem(base, e0, 'door', 'main', { offset: 99 });
    expect(door(d, 'main').offset).toBeCloseTo(5 - 0.2 - 1, 6);
  });
  it('không chồng khung khác: dừng sát khung bên cạnh', () => {
    const e = moveItem(base, e0, 'frame', 'a', { offset: 2 });
    const a = frame(e, 'a');
    expect(fits(editMeta(base, e), 'frame', a)).toBe(true);
    expect(a.offset).toBeLessThanOrEqual(1 + 1e-9);
    expect(a.offset).toBeGreaterThan(0.5);
  });
  it('khung không đè lên cửa; cửa không chồng cửa', () => {
    const withDoor = addDoor(base, e0, 'N');
    expect(withDoor.error).toBeUndefined();
    const nd = door(withDoor.edit, withDoor.id);
    expect(fits(editMeta(base, withDoor.edit), 'door', nd)).toBe(true);
    // cửa mới không đè lên khung a, b
    for (const id of ['a', 'b']) expect(fits(editMeta(base, withDoor.edit), 'frame', frame(withDoor.edit, id))).toBe(true);
    const two = addDoor(base, editFromMeta(base), 'S');
    const moved = moveItem(base, two.edit, 'door', two.id, { offset: 0 });
    const m = editMeta(base, moved);
    expect(m.doors.every((d) => fits(m, 'door', d))).toBe(true);
  });
  it('đổi bề rộng cửa: tối thiểu 1,8 m', () => {
    const e = moveItem(base, e0, 'door', 'main', { width: 1.2 });
    expect(door(e, 'main').width).toBe(1.8);
  });
  it('đổi cỡ khung (kéo góc): tối thiểu 0,2 m, không ra ngoài tường', () => {
    const e = moveItem(base, e0, 'frame', 'a', { w: 0.01, h: 0.01 });
    expect(frame(e, 'a')).toMatchObject({ w: 0.2, h: 0.2 });
  });
  it('khung đang sai luật (ví dụ do file phòng) vẫn kéo tự do được để sửa', () => {
    const bad = { ...base, frames: [{ id: 'x', wall: 'N', offset: 0, y: 1.6, w: 1, h: 0.8 }, { id: 'y', wall: 'N', offset: 0.2, y: 1.6, w: 1, h: 0.8 }] };
    const e = moveItem(bad, editFromMeta(bad), 'frame', 'y', { offset: 0.5 });
    expect(frame(e, 'y').offset).toBe(0.5);
  });
});

describe('thêm / xoá', () => {
  it('thêm khung: id mới không trùng, chỗ trống đầu tiên, hợp luật', () => {
    const r = addFrame(base, editFromMeta(base), 'N');
    expect(r.id).toBe('khung1');
    const f = frame(r.edit, 'khung1');
    expect(f.wall).toBe('N');
    expect(fits(editMeta(base, r.edit), 'frame', f)).toBe(true);
    const r2 = addFrame(base, r.edit, 'N');
    expect(r2.id).toBe('khung2');
  });
  it('tường hết chỗ thì báo lỗi', () => {
    const tiny = { ...base, size: { w: 10, d: 8, h: 3 }, frames: [{ id: 'full', wall: 'E', offset: 0, y: 1.5, w: 7.6, h: 3 }] };
    expect(addFrame(tiny, editFromMeta(tiny), 'E').error).toBe('Tường này không còn chỗ cho khung mới');
    expect(addDoor(tiny, editFromMeta(tiny), 'E').error).toBe('Tường này không còn chỗ cho cửa mới');
  });
  it('thêm cửa 1,8 × 2,6 m', () => {
    const r = addDoor(base, editFromMeta(base), 'W');
    expect(door(r.edit, r.id)).toMatchObject({ wall: 'W', width: 1.8, height: 2.6 });
    expect(r.id).toBe('cua1');
  });
  it('xoá: khung xoá được, cửa cuối cùng thì không', () => {
    const e = editFromMeta(base);
    expect(removeItem(e, 'frame', 'a').edit.frames.map((f) => f.id)).toEqual(['b', 'st']);
    expect(removeItem(e, 'door', 'main').error).toBe('Phòng cần ít nhất một cửa – không xoá được cửa cuối cùng');
    const two = addDoor(base, e, 'W');
    expect(removeItem(two.edit, 'door', 'main').edit.doors.map((d) => d.id)).toEqual([two.id]);
  });
});

describe('khung đặt tự do (standee, khung sảnh tầng)', () => {
  it('kéo trên sơ đồ bám lưới, giữ trong phòng; R xoay 45°', () => {
    const e = moveExplicit(base, editFromMeta(base), 'st', { x: 1.52, z: -30 });
    expect(frame(e, 'st').x).toBe(1.5);
    expect(frame(e, 'st').z).toBeCloseTo(-(4 - 0.2), 6);
    expect(frame(rotateExplicit(e, 'st'), 'st').rot).toBe(45);
    expect(frame(rotateExplicit({ ...e, frames: [{ ...frame(e, 'st'), rot: 315 }] }, 'st'), 'st').rot).toBe(0);
  });
  it('sảnh tầng (không có size): không giới hạn trong phòng', () => {
    const shell = { id: 'floor2', name: 'S', walkable: [[0, 0], [1, 0], [1, 1]], elevators: [], frames: [{ id: 'w1', x: 0, z: 0, rot: 0, y: 1.7, w: 1, h: 1.4 }] };
    expect(frame(moveExplicit(shell, editFromMeta(shell), 'w1', { x: 30, z: 4 }), 'w1')).toMatchObject({ x: 30, z: 4 });
  });
});

describe('validateEdit', () => {
  it('phòng thật: lỗi khuôn và lối đi chặn lưu, cảnh báo không chặn', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'studio.js'), { expectedId: 'studio' });
    const { colliders } = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'studio' });
    const e0 = editFromMeta(piece.meta);
    expect(validateEdit({ base: piece.meta, edit: e0, colliders }).errors).toEqual([]);
    // cửa sau tấm rèm
    const behind = { ...e0, doors: [...e0.doors, { id: 'cua1', wall: 'S', offset: 0, width: 1.8, height: 2.6 }] };
    expect(validateEdit({ base: piece.meta, edit: behind, colliders }).errors).toContain('Cửa cua1 bị chắn ngay lối vào');
    // cửa quá thấp (lỗi của validateMeta)
    const low = { ...e0, doors: [{ ...e0.doors[0], height: 2 }] };
    expect(validateEdit({ base: piece.meta, edit: low, colliders }).errors.some((m) => m.includes('tối thiểu 2.6 m'))).toBe(true);
  });
  it('vấn đề bố cục mới do chỉnh sửa gây ra là lỗi; vấn đề có sẵn trước đó chỉ là cảnh báo', () => {
    const floor = {
      walkable: [[-20, -20], [20, -20], [20, 20], [-20, 20]],
      obstacles: [],
      rooms: [{ id: 'other', x: 0, z: -9, rot: 0, meta: { ...base, id: 'other' } }],
      placement: { id: 'r', x: 0, z: 0, rot: 0 },
      connections: [],
    };
    const ok = validateEdit({ base, edit: editFromMeta(base), floor });
    expect(ok.errors).toEqual([]);
    // cửa mới ở tường N mở thẳng vào phòng "other" (sát ngay phía Bắc)
    const r = addDoor(base, editFromMeta(base), 'N');
    const v = validateEdit({ base, edit: r.edit, floor });
    expect(v.errors.some((m) => m.includes(`Cửa ${r.id}`) && m.includes('bị chắn'))).toBe(true);
    // vấn đề có sẵn (phòng chồng lên nhau trước khi sửa) không chặn lưu
    const overlap = { ...floor, rooms: [{ ...floor.rooms[0], z: -3 }] };
    const v2 = validateEdit({ base, edit: editFromMeta(base), floor: overlap });
    expect(v2.errors).toEqual([]);
    expect(v2.warnings.some((m) => m.includes('chồng lên'))).toBe(true);
  });
});

describe('vòng sửa 1: kiểm tra trên dữ liệu máy chủ sẽ lưu, sảnh tầng kiểm tra bố cục', async () => {
  const { shellColliders } = await import('../../lib/admin/pieceLoad.js');
  const { doorLocal } = await import('../../lib/rooms/contract.js');
  const { toWorld } = await import('../../lib/geometry/rect.js');
  const { cabinFrontRect } = await import('../../lib/world/elevator.js');
  const { validateFloor } = await import('../../lib/layout/validate.js');

  it('hội trường: dời khung màn LED (có cả wall và x, z) không sinh lỗi; chỉnh sửa máy chủ sẽ từ chối thì báo lỗi', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'auditorium.js'), { expectedId: 'auditorium' });
    const { colliders } = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'auditorium' });
    const e = moveItem(piece.meta, editFromMeta(piece.meta), 'frame', 'f1', { y: 2.5 });
    const stored = overrideFromEdit(piece.meta, e);
    expect(stored.frames.find((f) => f.id === 'screen').wall).toBe('E');
    expect(validateEdit({ base: piece.meta, edit: e, colliders }).errors).toEqual([]);
    const huge = { ...e, frames: [...e.frames, { id: 'x', wall: 'N', offset: 0, y: 2, w: 500, h: 1 }] };
    expect(validateEdit({ base: piece.meta, edit: huge, colliders }).errors.some((m) => m.includes('không hợp lệ'))).toBe(true);
  });

  // Sảnh tầng 2 (không có phòng trong bố cục mẫu): đặt thử phòng mẫu _sample để có cửa phòng trên tầng.
  async function hall2() {
    const piece = await loadPiece(url('public', 'floors', '2', 'shell.js'), { isShell: true });
    const sample = await loadPiece(url('public', 'rooms', '_sample.js'), { expectedId: '_sample' });
    const baseObstacles = shellColliders(THREE, piece, undefined, 1).obstacles;
    // chỗ đặt đầu tiên (lưới 0,5 m) mà phòng mẫu không có vấn đề bố cục nào khi chưa sửa sảnh
    let placement = null;
    for (let x = -8; x <= 14 && !placement; x += 0.5) {
      for (let z = -15; z <= 15 && !placement; z += 0.5) {
        const p = { id: '_sample', x, z, rot: 0 };
        const issues = validateFloor({ walkable: piece.meta.walkable, shellObstacles: baseObstacles, rooms: [{ ...p, meta: sample.meta }] });
        if (!issues.length) placement = p;
      }
    }
    expect(placement).toBeTruthy();
    const floorFor = (edit) => ({
      walkable: piece.meta.walkable,
      elevators: piece.meta.elevators,
      rooms: [{ ...placement, meta: sample.meta }],
      connections: [],
      baseObstacles,
      obstacles: shellColliders(THREE, piece, overrideFromEdit(piece.meta, edit, { shell: true }), 1).obstacles,
    });
    return { piece, sample, placement, floorFor };
  }

  it('sảnh tầng 2: chưa sửa không có lỗi', async () => {
    const { piece, floorFor } = await hall2();
    const e = editFromMeta(piece.meta);
    expect(validateEdit({ base: piece.meta, edit: e, isShell: true, floor: floorFor(e) }).errors).toEqual([]);
  });

  it('sảnh tầng 2: kéo standee ra trước cửa phòng → lỗi', async () => {
    const { piece, sample, placement, floorFor } = await hall2();
    const dl = doorLocal(sample.meta, sample.meta.doors[0]);
    const [x, z] = toWorld([dl.x + dl.nx * 0.7, dl.z + dl.nz * 0.7], placement);
    const e = moveExplicit(piece.meta, editFromMeta(piece.meta), 't1', { x, z }, { free: true });
    const v = validateEdit({ base: piece.meta, edit: e, isShell: true, floor: floorFor(e) });
    expect(v.errors.some((m) => m.includes(`Cửa ${sample.meta.doors[0].id}`) && m.includes('bị chắn'))).toBe(true);
  });

  it('sảnh tầng 2: kéo standee ra trước cửa thang máy → lỗi', async () => {
    const { piece, floorFor } = await hall2();
    const front = cabinFrontRect(piece.meta.elevators[0]);
    const e = moveExplicit(piece.meta, editFromMeta(piece.meta), 't1', { x: front.x, z: front.z }, { free: true });
    const v = validateEdit({ base: piece.meta, edit: e, isShell: true, floor: floorFor(e) });
    expect(v.errors).toContain('Lối trước cửa thang máy bị chắn');
  });
});

describe('Upgrade B: Mở thông tường (kind: "open") & Đổi kích thước sàn phòng Hướng B (size)', () => {
  it('setWall kind: "open" cho phép xoá cửa cuối cùng và validateEdit đạt errors = []', () => {
    let e = setWall(editFromMeta(base), 'N', { kind: 'open' });
    const removed = removeItem(e, 'door', 'main');
    expect(removed.error).toBeUndefined();
    expect(removed.edit.doors).toEqual([]);
    const v = validateEdit({ base, edit: removed.edit });
    expect(v.errors).toEqual([]);
    expect(overrideFromEdit(base, removed.edit)).toEqual({
      doors: [],
      walls: { N: { kind: 'open' } },
    });
  });

  it('minSafeRoomSize không bao giờ đòi lớn hơn base.size trên phòng thật (studio, coffee1) và setRoomSize kẹp [minSafe, 40], làm tròn r3, khôi phục null khi về gốc', async () => {
    for (const roomId of ['studio', 'coffee1', 'admissions', 'library']) {
      const piece = await loadPiece(url('public', 'rooms', `${roomId}.js`), { expectedId: roomId });
      const { colliders } = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: roomId });
      const { minW, minD } = minSafeRoomSize(piece.meta, colliders, editFromMeta(piece.meta));
      expect(minW, `${roomId} minW`).toBeLessThanOrEqual(piece.meta.size.w);
      expect(minD, `${roomId} minD`).toBeLessThanOrEqual(piece.meta.size.d);

      // Mở rộng rồi trả lại kích thước gốc -> edit.size = null
      const expanded = setRoomSize(piece.meta, editFromMeta(piece.meta), { w: 22.1234, d: 24.5678 }, colliders);
      expect(expanded.size).toEqual({ w: 22.123, d: 24.568 });
      const reset1 = setRoomSize(piece.meta, expanded, { w: piece.meta.size.w, d: piece.meta.size.d }, colliders);
      expect(reset1.size).toBeNull();
      const reset2 = setRoomSize(piece.meta, expanded, null, colliders);
      expect(reset2.size).toBeNull();
    }

    // Kẹp trên ở 40 m và giữ bao trọn đạo cụ mới đặt ở vùng mở rộng
    let e = setRoomSize(base, editFromMeta(base), { w: 60, d: 55 });
    expect(e.size).toEqual({ w: 40, d: 40 });
    e = addProp(base, e, 'block-box', { x: 11, z: 0 }).edit;
    const { minW } = minSafeRoomSize(base, [], e);
    expect(minW).toBeGreaterThan(22);
    const shrunk = setRoomSize(base, e, { w: 8, d: 8 });
    expect(shrunk.size.w).toBeGreaterThanOrEqual(minW);
  });

  it('validateEdit đưa vấn đề bố cục tầng phát sinh do đổi edit.size vào warnings (không khoá Lưu nháp), còn thêm cửa chắn vào phòng bên cạnh vẫn là errors', () => {
    const floor = {
      walkable: [[-20, -20], [20, -20], [20, 20], [-20, 20]],
      obstacles: [],
      rooms: [{ id: 'other', x: 0, z: -10, rot: 0, meta: { ...base, id: 'other' } }],
      placement: { id: 'r', x: 0, z: 0, rot: 0 },
      connections: [],
    };
    // Khi chưa sửa (d = 8, other ở z = -10, d = 8 => khoảng cách biên = 2 m >= 1.5 m): 0 lỗi, 0 cảnh báo
    const clean = validateEdit({ base, edit: editFromMeta(base), floor });
    expect(clean.errors).toEqual([]);
    expect(clean.warnings).toEqual([]);

    // Nới sâu d từ 8 lên 14 m khiến mép Bắc đè vào phòng "other": phải vào warnings (errors = []) để admin Lưu nháp được
    const resized = setRoomSize(base, editFromMeta(base), { w: 10, d: 14 });
    const vResize = validateEdit({ base, edit: resized, floor });
    expect(vResize.errors).toEqual([]);
    expect(vResize.warnings.some((m) => m.includes('chồng lên') || m.includes('quá sát'))).toBe(true);

    // Ngược lại, thêm cửa mới ở tường Bắc sát sát phòng "other" (z = -9) vẫn là errors
    const tightFloor = { ...floor, rooms: [{ ...floor.rooms[0], z: -9 }] };
    const addedDoor = addDoor(base, editFromMeta(base), 'N').edit;
    const vDoor = validateEdit({ base, edit: addedDoor, floor: tightFloor });
    expect(vDoor.errors.some((m) => m.includes('bị chắn'))).toBe(true);
  });
});
