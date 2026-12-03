import { describe, expect, it } from 'vitest';
import { framePlanShapes, nearestFrame, stripEmptyPieces } from '../../lib/admin/framePlan.js';
import { meta as sample } from '../../public/rooms/_sample.js';

describe('framePlanShapes', () => {
  it('phòng mẫu: đường bao, cửa, 6 khung', () => {
    const p = framePlanShapes(sample);
    expect(p.outline).toEqual({ w: 9, d: 8 });
    expect(p.frames).toHaveLength(6);
    expect(p.doors).toHaveLength(2);
    expect(p.doors[0]).toMatchObject({ x: 0, z: 4, width: 2, wall: 'S' });
  });

  it('khung trên tường N nằm ở z = -d/2 ', () => {
    const p = framePlanShapes(sample);
    const f2 = p.frames.find((f) => f.id === 'f2');
    expect(f2.wall).toBe('N');
    expect(f2.z).toBe(-4);
    expect(f2.kind).toBe('wall');
    expect(f2.w).toBe(1.6);
    expect(f2.rot).toBe(0);
    expect(typeof f2.y).toBe('number');
    expect(typeof f2.offset).toBe('number');
    expect(f2.explicit).toBe(false);
  });

  it('standee: số khung standee bằng số phần tử kind standee', () => {
    const meta = {
      ...sample,
      frames: [...sample.frames, { id: 'st1', kind: 'standee', x: 1, z: -1, w: 0.8, h: 1.8, rot: 0 }, { id: 'st2', kind: 'standee', x: -1, z: 1, w: 0.8, h: 1.8 }],
    };
    const p = framePlanShapes(meta);
    const st = p.frames.filter((f) => f.kind === 'standee');
    expect(st).toHaveLength(meta.frames.filter((f) => f.kind === 'standee').length);
    expect(st[0]).toMatchObject({ id: 'st1', x: 1, z: -1 });
    expect(st[0].wall).toBeUndefined();
  });

  it('khung tầng (không có size): bao theo walkable, khung dùng x, z có sẵn', () => {
    const meta = {
      id: 'floor1',
      walkable: [[-10, -5], [10, -5], [10, 7], [-10, 7]],
      frames: [{ id: 's1', x: -9, z: -5, w: 1.2, h: 0.9, rot: 0 }],
    };
    const p = framePlanShapes(meta);
    expect(p.outline).toEqual({ w: 20, d: 12 });
    expect(p.polygon).toEqual(meta.walkable);
    expect(p.doors).toEqual([]);
    expect(p.frames[0]).toMatchObject({ id: 's1', kind: 'wall', x: -9, z: -5, w: 1.2 });
  });

  it('bảo vệ phòng thủ trên khung tầng (không có size): bỏ qua khung hỏng thiếu z hoặc z = NaN thay vì văng TypeError', () => {
    const brokenShellMeta = {
      id: 'floor1',
      walkable: [[-10, -5], [10, -5], [10, 7], [-10, 7]],
      frames: [
        { id: 's1', x: -9, z: -5, w: 1.2, h: 0.9, rot: 0 },
        { id: 'bad-nan', x: 2, z: Number.NaN, w: 1.2, h: 0.9, rot: 0 },
        { id: 'bad-undef', x: 2, z: undefined, w: 1.2, h: 0.9, rot: 0 },
      ],
    };
    expect(() => framePlanShapes(brokenShellMeta)).not.toThrow();
    const p = framePlanShapes(brokenShellMeta);
    expect(p.frames).toHaveLength(1);
    expect(p.frames[0].id).toBe('s1');
  });
});

describe('stripEmptyPieces', () => {
  it('bỏ khu rỗng, giữ khu còn khung', () => {
    const a = { x: {}, y: { s1: { imageId: 'a' } } };
    expect(stripEmptyPieces(a)).toEqual({ y: { s1: { imageId: 'a' } } });
    expect(stripEmptyPieces({ p: {} })).toEqual({});
    expect(stripEmptyPieces(undefined)).toEqual({});
  });
});

describe('nearestFrame', () => {
  const fr = [{ id: 'a', x: 0, z: 0 }, { id: 'b', x: 1, z: 0 }];
  it('chọn khung gần hơn giữa hai ô chồng nhau', () => {
    expect(nearestFrame(fr, 0.4, 0, 2).id).toBe('a');
    expect(nearestFrame(fr, 0.6, 0, 2).id).toBe('b');
  });
  it('hoà thì lấy khung đứng trước; quá maxDist thì null', () => {
    expect(nearestFrame(fr, 0.5, 0, 2).id).toBe('a');
    expect(nearestFrame(fr, 5, 5, 1)).toBeNull();
    expect(nearestFrame([], 0, 0, 1)).toBeNull();
  });
});
