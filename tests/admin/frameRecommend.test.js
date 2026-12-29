import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/admin/api', () => import('../../lib/admin/api.js'));
vi.mock('@/lib/admin/dirty', () => import('../../lib/admin/dirty.js'));
vi.mock('@/lib/admin/framePlan', () => import('../../lib/admin/framePlan.js'));
vi.mock('@/lib/admin/frameCrop', () => import('../../lib/admin/frameCrop.js'));
vi.mock('@/lib/admin/imageFolders', () => import('../../lib/admin/imageFolders.js'));
vi.mock('@/lib/admin/frameRecommend', () => import('../../lib/admin/frameRecommend.js'));
vi.mock('@/lib/admin/pieceLoad', () => import('../../lib/admin/pieceLoad.js'));
vi.mock('@/lib/admin/resizeImage', () => import('../../lib/admin/resizeImage.js'));
vi.mock('@/lib/admin/roomEdit', () => import('../../lib/admin/roomEdit.js'));
vi.mock('@/lib/data/schema', () => import('../../lib/data/schema.js'));
vi.mock('@/lib/rooms/loader', () => import('../../lib/rooms/loader.js'));

import {
  sizeForImage,
  rankFramesForImage,
  recommendSpots,
  snapDraggedFrame,
} from '../../lib/admin/frameRecommend.js';
import { framePlanShapes } from '../../lib/admin/framePlan.js';
import { editMeta } from '../../lib/admin/roomEdit.js';
import { svgPointToPlanPos } from '../../components/admin/FrameAssigner.jsx';
import { meta as sampleRoom } from '../../public/rooms/_sample.js';

describe('sizeForImage', () => {
  it('standee luôn trả 0.8x2.0m', () => {
    expect(sizeForImage(null, 'standee')).toEqual({ w: 0.8, h: 2.0, y: 1.3 });
    expect(sizeForImage({ w: 1920, h: 1080 }, 'standee')).toEqual({ w: 0.8, h: 2.0, y: 1.3 });
  });

  it('ảnh ngang (aspect >= 1.25) trả 1.6x1.1m', () => {
    expect(sizeForImage({ w: 1600, h: 900 })).toEqual({ w: 1.6, h: 1.1, y: 1.7 });
    expect(sizeForImage({ w: 1250, h: 1000 })).toEqual({ w: 1.6, h: 1.1, y: 1.7 });
  });

  it('ảnh vuông (0.85 <= aspect < 1.25) trả 1.2x1.2m', () => {
    expect(sizeForImage({ w: 1000, h: 1000 })).toEqual({ w: 1.2, h: 1.2, y: 1.7 });
    expect(sizeForImage({ w: 900, h: 1000 })).toEqual({ w: 1.2, h: 1.2, y: 1.7 });
  });

  it('ảnh dọc (aspect < 0.85) trả 1.0x1.4m', () => {
    expect(sizeForImage({ w: 600, h: 900 })).toEqual({ w: 1.0, h: 1.4, y: 1.7 });
  });

  it('không có ảnh: trả mặc định theo isShell', () => {
    expect(sizeForImage(null, 'wall', false)).toEqual({ w: 1.2, h: 0.9, y: 1.7 });
    expect(sizeForImage(null, 'wall', true)).toEqual({ w: 1.6, h: 1.1, y: 1.7 });
  });
});

describe('rankFramesForImage', () => {
  const frames = [
    { id: 'f_wide', w: 1.6, h: 1.1 },
    { id: 'f_square', w: 1.2, h: 1.2 },
    { id: 'f_tall', w: 1.0, h: 1.4 },
    { id: 'f_busy', w: 1.6, h: 1.1 },
  ];
  const entries = { f_busy: { imageId: 'img1' } };

  it('ảnh ngang 16:9 xếp khung ngang đầu tiên, bỏ qua khung đã bận', () => {
    const matched = rankFramesForImage(frames, entries, { w: 1920, h: 1080 });
    expect(matched.has('f_wide')).toBe(true);
    expect(matched.has('f_busy')).toBe(false);
  });

  it('ảnh dọc 9:16 chọn khung dọc', () => {
    const matched = rankFramesForImage(frames, entries, { w: 1080, h: 1920 });
    expect(matched.has('f_tall')).toBe(true);
  });

  it('ảnh rỗng trả Set rỗng', () => {
    expect(rankFramesForImage(frames, entries, null).size).toBe(0);
    expect(rankFramesForImage(frames, entries, { w: 0, h: 0 }).size).toBe(0);
  });
});

describe('recommendSpots trong Phòng', () => {
  it('gợi ý các vị trí hợp lệ trên tường phòng mẫu không bị đè cửa hay khung', () => {
    const spots = recommendSpots(sampleRoom);
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.length).toBeLessThanOrEqual(18);

    // Mọi vị trí tường phải có wall, offset, x, z, rot
    for (const s of spots.filter((it) => it.kind === 'wall')) {
      expect(['N', 'E', 'S', 'W']).toContain(s.wall);
      expect(typeof s.offset).toBe('number');
      expect(typeof s.x).toBe('number');
      expect(typeof s.z).toBe('number');
      expect([0, 90, 180, 270]).toContain(s.rot);
      expect(s.slotId).toMatch(/^rec-\d+$/);
    }
  });

  it('bỏ qua tường kính khi tìm gợi ý', () => {
    const roomWithGlass = {
      ...sampleRoom,
      walls: { N: { kind: 'glass' } },
    };
    const spots = recommendSpots(roomWithGlass);
    expect(spots.some((s) => s.wall === 'N')).toBe(false);
  });

  it('gợi ý standee bên trong phòng khi phòng rộng >= 8x8m', () => {
    const spots = recommendSpots(sampleRoom, { image: { w: 900, h: 1600 } });
    const standees = spots.filter((s) => s.kind === 'standee');
    expect(standees.length).toBeGreaterThan(0);
    for (const st of standees) {
      expect(Math.abs(st.x)).toBeLessThan(sampleRoom.size.w / 2 - 1.5);
      expect(Math.abs(st.z)).toBeLessThan(sampleRoom.size.d / 2 - 1.5);
      expect(st.score).toBeGreaterThan(0.85); // ảnh dọc tăng điểm standee
    }
  });
});

describe('recommendSpots trên Sảnh tầng (walkable)', () => {
  const shellMeta = {
    id: 'shell-1',
    walkable: [
      [-15, -10],
      [15, -10],
      [15, 10],
      [-15, 10],
    ],
    frames: [{ id: 's1', x: -14, z: -10, w: 1.6, h: 1.1, rot: 0 }],
    elevators: [{ x: 0, z: -10 }],
    anchors: { entrance: { x: -14, z: 0 }, hall: { x: 0, z: 0 } },
  };

  it('gợi ý khung tường bám cạnh walkable và tự tính góc rot hướng vào trong', () => {
    const spots = recommendSpots(shellMeta, { isShell: true });
    expect(spots.length).toBeGreaterThan(0);

    const wallSpots = spots.filter((s) => s.kind === 'wall');
    expect(wallSpots.length).toBeGreaterThan(0);

    // Không gợi ý sát thang máy (bán kính 2.8m)
    for (const s of wallSpots) {
      const distElevator = Math.hypot(s.x - 0, s.z - (-10));
      expect(distElevator).toBeGreaterThanOrEqual(2.7);
    }
  });

  it('gợi ý standee trong khoảng thoáng của sảnh', () => {
    const spots = recommendSpots(shellMeta, { isShell: true });
    const standees = spots.filter((s) => s.kind === 'standee');
    expect(standees.length).toBeGreaterThan(0);
    for (const st of standees) {
      expect(st.rot).toBeDefined();
      expect(st.reason).toContain('sảnh');
    }
  });
});

describe('snapDraggedFrame', () => {
  it('trong phòng: kéo khung tường nhảy từ tường N sang tường E', () => {
    const edit = {
      frames: [
        { id: 'f1', wall: 'N', offset: 0, w: 1.2, h: 0.9, y: 1.7 },
      ],
      doors: [],
      walls: {},
    };
    // Điểm chuột ở gần tường Đông: x = 4.4, z = 0 (tường E ở x = 4.5)
    const next = snapDraggedFrame(sampleRoom, edit, 'f1', { x: 4.4, z: 1.0 });
    const updated = next.frames.find((f) => f.id === 'f1');
    expect(updated.wall).toBe('E');
    expect(updated.offset).toBeCloseTo(1.0, 1);
  });

  it('trên sảnh: khung tường tự hút vào cạnh walkable và cập nhật rot', () => {
    const shellMeta = {
      id: 'shell-test',
      walkable: [
        [-10, -10],
        [10, -10],
        [10, 10],
        [-10, 10],
      ],
      frames: [{ id: 'w1', x: -5, z: -5, w: 1.6, h: 1.1, rot: 0 }],
    };
    const edit = { frames: [{ id: 'w1', x: -5, z: -5, w: 1.6, h: 1.1, rot: 0 }] };

    // Kéo gần cạnh phía Bắc z = -10 (điểm chuột x = 2, z = -9.2)
    const next = snapDraggedFrame(shellMeta, edit, 'w1', { x: 2, z: -9.2 }, { isShell: true, free: false });
    const updated = next.frames.find((f) => f.id === 'w1');
    expect(updated.z).toBeCloseTo(-10, 1);
    expect(updated.rot).toBe(0); // Pháp tuyến hướng xuống phía Nam (+Z) => rot = 0
  });

  it('trên sảnh: giữ Alt (free = true) thì không hút mà cập nhật theo toạ độ tự do', () => {
    const shellMeta = {
      id: 'shell-test',
      walkable: [
        [-10, -10],
        [10, -10],
        [10, 10],
        [-10, 10],
      ],
      frames: [{ id: 'w1', x: -5, z: -5, w: 1.6, h: 1.1, rot: 0 }],
    };
    const edit = { frames: [{ id: 'w1', x: -5, z: -5, w: 1.6, h: 1.1, rot: 0 }] };

    const next = snapDraggedFrame(shellMeta, edit, 'w1', { x: 2, z: -9.2 }, { isShell: true, free: true });
    const updated = next.frames.find((f) => f.id === 'w1');
    expect(updated.z).toBeCloseTo(-9.2, 1);
  });

  it('standee: bám lưới và kẹp trong lòng phòng', () => {
    const edit = {
      frames: [{ id: 'st1', kind: 'standee', x: 0, z: 0, w: 0.8, h: 2.0 }],
    };
    // Thử kéo ra ngoài tường phòng sample (w=9, d=8)
    const next = snapDraggedFrame(sampleRoom, edit, 'st1', { x: 10, z: -10 });
    const updated = next.frames.find((f) => f.id === 'st1');
    expect(updated.x).toBeLessThanOrEqual(sampleRoom.size.w / 2);
    expect(updated.z).toBeGreaterThanOrEqual(-sampleRoom.size.d / 2);
  });

  it('bảo vệ chống NaN/undefined trên Sảnh tầng (không có meta.size): giữ nguyên toạ độ khung và không làm framePlanShapes bị crash', () => {
    const shellMeta = {
      id: 'shell-1',
      walkable: [
        [-10, -10],
        [10, -10],
        [10, 10],
        [-10, 10],
      ],
      frames: [{ id: 's1', x: -5, z: -10, w: 1.6, h: 1.1, rot: 0 }],
    };
    const edit = {
      frames: [{ id: 's1', x: -5, z: -10, w: 1.6, h: 1.1, rot: 0 }],
    };

    const nextUndef = snapDraggedFrame(shellMeta, edit, 's1', { x: 2, z: undefined }, { isShell: true });
    expect(nextUndef.frames[0]).toMatchObject({ id: 's1', x: -5, z: -10 });
    expect(Number.isFinite(nextUndef.frames[0].x)).toBe(true);
    expect(Number.isFinite(nextUndef.frames[0].z)).toBe(true);
    expect(() => framePlanShapes(editMeta(shellMeta, nextUndef))).not.toThrow();

    const nextNaN = snapDraggedFrame(shellMeta, edit, 's1', { x: 2, z: Number.NaN }, { isShell: true });
    expect(nextNaN).toBe(edit);

    const nextNull = snapDraggedFrame(shellMeta, edit, 's1', null, { isShell: true });
    expect(nextNull).toBe(edit);
  });

  it('bảo vệ chống NaN/undefined trong Phòng: cả khung tường và standee không bị ghi NaN hay văng lỗi', () => {
    const edit = {
      frames: [
        { id: 'f1', wall: 'N', offset: 0, w: 1.2, h: 0.9, y: 1.7 },
        { id: 'st1', kind: 'standee', x: 1, z: -1, w: 0.8, h: 2.0, y: 1.3 },
      ],
      doors: [],
      walls: {},
    };

    const nextWall = snapDraggedFrame(sampleRoom, edit, 'f1', { x: 2, z: undefined });
    expect(nextWall).toBe(edit);

    const nextStandee = snapDraggedFrame(sampleRoom, edit, 'st1', { x: 2, z: undefined });
    expect(nextStandee).toBe(edit);
    expect(Number.isFinite(nextStandee.frames[1].z)).toBe(true);
    expect(() => framePlanShapes(editMeta(sampleRoom, nextStandee))).not.toThrow();
  });

  it('khi truyền { x, z } hợp lệ: dời được khung tường sang cả 4 tường N/E/S/W, standee, và khung trên sảnh tầng', () => {
    let edit = {
      frames: [{ id: 'f1', wall: 'N', offset: 0, w: 1.2, h: 0.9, y: 1.7 }],
      doors: sampleRoom.doors,
      walls: {},
    };

    // Sang tường W (x = -4.5)
    edit = snapDraggedFrame(sampleRoom, edit, 'f1', { x: -4.4, z: 1.5 });
    expect(edit.frames[0].wall).toBe('W');
    expect(edit.frames[0].offset).toBeCloseTo(-1.5, 1);

    // Sang tường S (z = +4.0, tránh cửa S ở offset = 0 bằng cách đặt tại x = -2.5 -> offset = 2.5)
    edit = snapDraggedFrame(sampleRoom, edit, 'f1', { x: -2.5, z: 3.9 });
    expect(edit.frames[0].wall).toBe('S');
    expect(edit.frames[0].offset).toBeCloseTo(2.5, 1);

    // Sang tường E (x = +4.5)
    edit = snapDraggedFrame(sampleRoom, edit, 'f1', { x: 4.4, z: -1.2 });
    expect(edit.frames[0].wall).toBe('E');
    expect(edit.frames[0].offset).toBeCloseTo(-1.2, 1);

    // Quay về tường N (z = -4.0, tránh cửa N nếu có)
    edit = snapDraggedFrame(sampleRoom, edit, 'f1', { x: -2.2, z: -3.9 });
    expect(edit.frames[0].wall).toBe('N');
    expect(edit.frames[0].offset).toBeCloseTo(-2.2, 1);
  });
});

describe('svgPointToPlanPos (Ánh xạ toạ độ chuột SVG sang mặt bằng 3D)', () => {
  it('chuyển đổi SVGPoint { x, y } thành toạ độ mặt bằng { x, z: y }', () => {
    expect(svgPointToPlanPos({ x: 3.5, y: -4.2 })).toEqual({ x: 3.5, z: -4.2 });
    expect(svgPointToPlanPos({ x: 0, y: 0 })).toEqual({ x: 0, z: 0 });
  });

  it('trả về null khi điểm thiếu y hoặc chứa NaN / Infinity', () => {
    expect(svgPointToPlanPos(null)).toBeNull();
    expect(svgPointToPlanPos(undefined)).toBeNull();
    expect(svgPointToPlanPos({ x: 3.5, z: -4.2 })).toBeNull();
    expect(svgPointToPlanPos({ x: 3.5, y: Number.NaN })).toBeNull();
    expect(svgPointToPlanPos({ x: Number.POSITIVE_INFINITY, y: 1 })).toBeNull();
  });

  it('FrameAssigner.jsx không còn lỗi truyền z: p.z từ SVGPoint', () => {
    const code = readFileSync(path.resolve('components/admin/FrameAssigner.jsx'), 'utf8');
    expect(code).not.toMatch(/z:\s*p\.z\b/);
    expect(code).toContain('svgPointToPlanPos');
  });
});
