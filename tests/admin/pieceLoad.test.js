import { describe, expect, it } from 'vitest';
import { pieceLoadKey, switchLosesEdits } from '../../lib/admin/pieceLoad.js';

const layout = (extra = {}) => ({
  roomOverrides: { r1: { frames: [{ id: 'khung1', x: 1 }] }, r2: { frames: [] } },
  shellOverrides: { f1: { frames: [{ id: 'a', x: 0 }] } },
  ...extra,
});

describe('pieceLoadKey', () => {
  it('ổn định khi chỉ boot.images / exhibits đổi (layout giống nhau)', () => {
    const a = pieceLoadKey({ floorId: 'f1', sel: 'r1', layout: layout(), isShell: false });
    const b = pieceLoadKey({ floorId: 'f1', sel: 'r1', layout: JSON.parse(JSON.stringify(layout())), isShell: false });
    expect(a).toBe(b);
  });

  it('không đổi khi override của mảnh khác đổi', () => {
    const a = pieceLoadKey({ floorId: 'f1', sel: 'r1', layout: layout(), isShell: false });
    const b = pieceLoadKey({
      floorId: 'f1', sel: 'r1', isShell: false,
      layout: layout({ roomOverrides: { r1: { frames: [{ id: 'khung1', x: 1 }] }, r2: { frames: [{ id: 'z' }] } } }),
    });
    expect(a).toBe(b);
  });

  it('đổi khi override đã lưu của mảnh đổi (phòng)', () => {
    const a = pieceLoadKey({ floorId: 'f1', sel: 'r1', layout: layout(), isShell: false });
    const b = pieceLoadKey({
      floorId: 'f1', sel: 'r1', isShell: false,
      layout: layout({ roomOverrides: { r1: { frames: [{ id: 'khung1', x: 2 }] } } }),
    });
    expect(a).not.toBe(b);
  });

  it('dùng shellOverrides[floorId] khi là vỏ tầng', () => {
    const a = pieceLoadKey({ floorId: 'f1', sel: 'shell', layout: layout(), isShell: true });
    const b = pieceLoadKey({
      floorId: 'f1', sel: 'shell', isShell: true,
      layout: layout({ shellOverrides: { f1: { frames: [{ id: 'a', x: 5 }] } } }),
    });
    expect(a).not.toBe(b);
  });

  it('đổi khi sel hoặc floorId đổi', () => {
    const base = pieceLoadKey({ floorId: 'f1', sel: 'r1', layout: layout(), isShell: false });
    expect(pieceLoadKey({ floorId: 'f1', sel: 'r2', layout: layout(), isShell: false })).not.toBe(base);
    expect(pieceLoadKey({ floorId: 'f2', sel: 'r1', layout: layout(), isShell: false })).not.toBe(base);
  });

  it('chịu được layout thiếu / không có override', () => {
    expect(pieceLoadKey({ floorId: 'f1', sel: 'r9', layout: null, isShell: false })).toBe(
      pieceLoadKey({ floorId: 'f1', sel: 'r9', layout: {}, isShell: false }),
    );
  });
});

describe('switchLosesEdits', () => {
  it('chỉ metaDirty hoặc layoutFrameDirty mới mất khi đổi tầng/khu vực', () => {
    expect(switchLosesEdits({ metaDirty: false, layoutFrameDirty: false })).toBe(false);
    expect(switchLosesEdits({ metaDirty: true, layoutFrameDirty: false })).toBe(true);
    expect(switchLosesEdits({ metaDirty: false, layoutFrameDirty: true })).toBe(true);
  });
  it('bỏ qua frameDirty (từ điển gán ảnh không bị reset khi đổi)', () => {
    expect(switchLosesEdits({ frameDirty: true, metaDirty: false, layoutFrameDirty: false })).toBe(false);
  });
});
