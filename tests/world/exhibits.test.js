import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  resolveExhibit,
  chooseLevel,
  coverFit,
  createExhibitManager,
  isInFront,
  LEVEL_NEAR_M,
  LEVEL_FAR_M,
} from '../../lib/world/exhibits.js';

const exhibits = {
  frames: {
    'shell-1': { s1: { imageId: 'a', focusX: 0.25, focusY: 0.75 }, s2: { imageId: 'gone', focusX: 0.5, focusY: 0.5 } },
  },
};
const images = { items: { a: { title: 'Giải Nhất', caption: '', credit: '', achievement: '', w: 2000, h: 1000 } } };

describe('resolveExhibit', () => {
  it('trả ảnh và tiêu điểm khi đã gán', () => {
    const r = resolveExhibit(exhibits, images, 'shell-1', 's1');
    expect(r.imageId).toBe('a');
    expect(r.image.title).toBe('Giải Nhất');
    expect(r.focusX).toBe(0.25);
    expect(r.focusY).toBe(0.75);
  });
  it('null khi chưa gán', () => {
    expect(resolveExhibit(exhibits, images, 'shell-1', 's9')).toBeNull();
    expect(resolveExhibit(exhibits, images, 'nokey', 's1')).toBeNull();
  });
  it('null khi ảnh đã bị xoá khỏi images.items (Review Focus 1)', () => {
    expect(resolveExhibit(exhibits, images, 'shell-1', 's2')).toBeNull();
  });
  it('không bị khoá kiểu prototype đánh lừa', () => {
    expect(resolveExhibit(exhibits, images, 'constructor', 'toString')).toBeNull();
    expect(resolveExhibit({ frames: { k: { f: { imageId: 'constructor' } } } }, images, 'k', 'f')).toBeNull();
  });
  it('chịu được dữ liệu thiếu', () => {
    expect(resolveExhibit(null, null, 'k', 'f')).toBeNull();
    expect(resolveExhibit({}, {}, 'k', 'f')).toBeNull();
  });
});

describe('chooseLevel', () => {
  it('chọn bản ảnh theo khoảng cách', () => {
    expect(LEVEL_NEAR_M).toBe(12);
    expect(LEVEL_FAR_M).toBe(40);
    expect(chooseLevel(5)).toBe(1600);
    expect(chooseLevel(20)).toBe(512);
    expect(chooseLevel(50)).toBeNull();
    expect(chooseLevel(12)).toBe(512);
    expect(chooseLevel(40)).toBeNull();
  });
});

describe('coverFit', () => {
  it('ảnh rộng hơn khung: cắt hai bên theo focusX', () => {
    const c = coverFit(2, 1, 0, 0.5);
    expect(c.repeatX).toBeCloseTo(0.5);
    expect(c.repeatY).toBe(1);
    expect(c.offsetX).toBeCloseTo(0);
    expect(coverFit(2, 1, 1, 0.5).offsetX).toBeCloseTo(0.5);
  });
  it('ảnh cao hơn khung: cắt trên dưới, focusY=0 là mép trên', () => {
    const c = coverFit(0.5, 1, 0.5, 0);
    expect(c.repeatX).toBe(1);
    expect(c.repeatY).toBeCloseTo(0.5);
    expect(c.offsetY).toBeCloseTo(0.5);
    expect(coverFit(0.5, 1, 0.5, 1).offsetY).toBeCloseTo(0);
  });
  it('cùng tỉ lệ: không cắt', () => {
    expect(coverFit(1.5, 1.5, 0.3, 0.3)).toEqual({ repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 });
  });
});

function fakeFrame(frameId, x, w = 1.6, h = 1.1) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial());
  mesh.name = 'frame:' + frameId;
  mesh.material.clippingPlanes = [new THREE.Plane()];
  return { key: 'shell-1', frameId, mesh, kind: 'wall', world: { x, y: 1.7, z: 0 }, w, h };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('createExhibitManager', () => {
  const setup = () => {
    const shared = new THREE.MeshBasicMaterial();
    shared.clippingPlanes = [new THREE.Plane()]; // tour gắn mặt cắt cho mọi vật liệu của mảnh (lib/world/cutaway.js)
    const filled = fakeFrame('s1', 0);
    const gone = fakeFrame('s2', 5);
    const empty = fakeFrame('s3', 10);
    filled.mesh.material = shared;
    empty.mesh.material = shared;
    const requested = [];
    let t = 0;
    const loadTexture = (url) => {
      requested.push(url);
      return Promise.resolve(new THREE.Texture({ width: 2000, height: 1000 }));
    };
    const m = createExhibitManager(THREE, {
      frames: [filled, gone, empty],
      exhibits,
      images,
      loadTexture,
      logoUrl: null,
      now: () => t,
    });
    return { m, filled, gone, empty, shared, requested, tick: (ms) => (t += ms) };
  };

  it('pick chỉ trả khung có ảnh; khung trống và ảnh đã xoá trả null; list trả danh sách theo khu vực', () => {
    const { m, filled, gone, empty } = setup();
    expect(m.pick(filled.mesh)).toBe(filled);
    expect(m.pick(gone.mesh)).toBeNull();
    expect(m.pick(empty.mesh)).toBeNull();
    expect(m.pick(new THREE.Object3D())).toBeNull();
    expect(m.list('shell-1')).toHaveLength(1);
    expect(m.list('shell-1')[0]).toMatchObject({ key: 'shell-1', frameId: 's1', imageId: 'a', url: '/uploads/a-1600.webp' });
    expect(m.list('other')).toEqual([]);
    m.dispose();
  });

  it('tải bản 1600 khi ở gần, không dùng chung vật liệu và giữ clippingPlanes', async () => {
    const { m, filled, shared, requested } = setup();
    const planes = filled.mesh.material.clippingPlanes;
    m.update(0, 0);
    await flush();
    expect(requested).toContain('/uploads/a-1600.webp');
    expect(filled.mesh.material).not.toBe(shared);
    expect(filled.mesh.material.map).toBeTruthy();
    expect(filled.mesh.material.map.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(filled.mesh.material.clippingPlanes).toEqual(planes);
    expect(shared.map).toBeNull();
    m.dispose();
  });

  it('khung trống có userData.keepWhenEmpty (màn LED hội trường) giữ nguyên hình của phòng', () => {
    const led = fakeFrame('screen', 0, 8.5, 3.7);
    const ledMat = led.mesh.material;
    led.mesh.userData.keepWhenEmpty = true;
    const m = createExhibitManager(THREE, { frames: [led], exhibits, images, logoUrl: null, now: () => 0 });
    expect(led.mesh.material).toBe(ledMat);
    expect(led.mesh.children.filter((c) => c.name === 'frame-logo')).toEqual([]);
    expect(m.pick(led.mesh)).toBeNull();
    m.dispose();
    expect(led.mesh.material).toBe(ledMat);
  });

  it('khung keepWhenEmpty đã gán ảnh thì vẫn hiện ảnh', async () => {
    const led = fakeFrame('s1', 0, 8.5, 3.7);
    const ledMat = led.mesh.material;
    led.mesh.userData.keepWhenEmpty = true;
    const loadTexture = () => Promise.resolve(new THREE.Texture({ width: 2000, height: 1000 }));
    const m = createExhibitManager(THREE, { frames: [led], exhibits, images, loadTexture, logoUrl: null, now: () => 0 });
    m.update(0, 0);
    await flush();
    expect(led.mesh.material).not.toBe(ledMat);
    expect(led.mesh.material.map).toBeTruthy();
    m.dispose();
  });

  it('khung trống của hai mảnh có mặt cắt khác nhau: mỗi khung giữ mặt cắt của mảnh mình (tấm + logo)', async () => {
    const a = fakeFrame('e1', 0);
    const b = { ...fakeFrame('e2', 4), key: 'auditorium' };
    const pa = new THREE.Plane(new THREE.Vector3(0, -1, 0), 4.42);
    const pb = new THREE.Plane(new THREE.Vector3(0, -1, 0), 5.92);
    a.mesh.material.clippingPlanes = [pa];
    b.mesh.material.clippingPlanes = [pb];
    const loadTexture = () => Promise.resolve(new THREE.Texture({ width: 100, height: 100 }));
    const m = createExhibitManager(THREE, { frames: [a, b], exhibits: { frames: {} }, images: { items: {} }, loadTexture, logoUrl: '/logo.png', now: () => 0 });
    await flush();
    await flush();
    expect(a.mesh.material.clippingPlanes[0]).toBe(pa);
    expect(b.mesh.material.clippingPlanes[0]).toBe(pb);
    const logo = (r) => r.mesh.getObjectByName('frame-logo');
    expect(logo(a).material.clippingPlanes[0]).toBe(pa);
    expect(logo(b).material.clippingPlanes[0]).toBe(pb);
    expect(logo(a).material.map).toBeTruthy();
    expect(logo(b).material.map).toBe(logo(a).material.map);
    m.dispose();
  });

  it('khung trống dùng tấm riêng, không đụng vật liệu dùng chung', () => {
    const { m, empty, shared } = setup();
    expect(empty.mesh.material).not.toBe(shared);
    expect(empty.mesh.material.clippingPlanes).toBeTruthy();
    m.dispose();
  });

  it('xa 20 m dùng 512, rồi lại gần thì nâng lên 1600 và huỷ ảnh cũ', async () => {
    const { m, filled, requested, tick } = setup();
    m.update(0, 20);
    await flush();
    expect(requested).toEqual(['/uploads/a-512.webp']);
    const old = filled.mesh.material.map;
    let disposed = false;
    old.addEventListener('dispose', () => (disposed = true));
    tick(1000);
    m.update(0, 3);
    await flush();
    expect(requested).toEqual(['/uploads/a-512.webp', '/uploads/a-1600.webp']);
    expect(disposed).toBe(true);
    m.dispose();
  });

  it('xa 50 m không tải; kiểm tra bị giới hạn nhịp và không tải lại mức đã có', async () => {
    const { m, requested, tick } = setup();
    m.update(0, 50);
    await flush();
    expect(requested).toEqual([]);
    tick(1000);
    m.update(0, 0);
    await flush();
    const n = requested.length;
    m.update(0, 0); // chưa tới nhịp
    tick(1000);
    m.update(0, 0); // đã có bản 1600
    await flush();
    expect(requested.length).toBe(n);
    m.dispose();
  });

  it('tải lỗi: khung giữ nguyên, không ném lỗi, cảnh báo một lần', async () => {
    const f = fakeFrame('s1', 0);
    let calls = 0;
    const warns = [];
    const orig = console.warn;
    console.warn = (...a) => warns.push(a);
    let t = 0;
    const m = createExhibitManager(THREE, {
      frames: [f],
      exhibits,
      images,
      loadTexture: () => { calls++; return Promise.reject(new Error('404')); },
      logoUrl: null,
      now: () => t,
    });
    try {
      m.update(0, 0);
      await flush();
      t += 1000;
      m.update(0, 0);
      await flush();
      expect(f.mesh.material.map ?? null).toBeNull();
      expect(warns.length).toBe(1);
      expect(calls).toBe(2); // 1600 lỗi rồi lùi về 512 (cũng lỗi); chưa tới 30 s nên không thử lại
    } finally {
      console.warn = orig;
      m.dispose();
    }
  });

  it('bản 1600 lỗi thì lùi về 512; sau 30 s thử lại 1600, tối đa 2 lần thử lại', async () => {
    const f = fakeFrame('s1', 0);
    const requested = [];
    const orig = console.warn;
    console.warn = () => {};
    let t = 0;
    const m = createExhibitManager(THREE, {
      frames: [f],
      exhibits,
      images,
      loadTexture: (url) => {
        requested.push(url);
        return url.includes('-1600') ? Promise.reject(new Error('404')) : Promise.resolve(new THREE.Texture({ width: 2000, height: 1000 }));
      },
      logoUrl: null,
      now: () => t,
    });
    const step = async (ms) => { t += ms; m.update(5, 0); await flush(); };
    const count1600 = () => requested.filter((u) => u.includes('-1600')).length;
    try {
      await step(0); // thử 1600, lỗi
      await step(1000); // lùi về 512
      expect(requested).toContain('/uploads/a-512.webp');
      expect(f.mesh.material.map).not.toBeNull();
      expect(count1600()).toBe(1);
      await step(10000); // chưa đủ 30 s
      expect(count1600()).toBe(1);
      await step(30000); // thử lại lần 1
      expect(count1600()).toBe(2);
      await step(31000); // thử lại lần 2
      expect(count1600()).toBe(3);
      await step(31000); // hết lượt
      await step(31000);
      expect(count1600()).toBe(3);
    } finally {
      console.warn = orig;
      m.dispose();
    }
  });

  it('chỉ tải tối đa 4 ảnh cùng lúc', async () => {
    const frames = [];
    const ex = { frames: { 'shell-1': {} } };
    const im = { items: {} };
    for (let i = 0; i < 8; i++) {
      frames.push(fakeFrame('f' + i, i));
      ex.frames['shell-1']['f' + i] = { imageId: 'i' + i, focusX: 0.5, focusY: 0.5 };
      im.items['i' + i] = { title: 't', caption: '', credit: '', achievement: '', w: 100, h: 100 };
    }
    let active = 0;
    let peak = 0;
    const resolvers = [];
    const m = createExhibitManager(THREE, {
      frames,
      exhibits: ex,
      images: im,
      logoUrl: null,
      now: () => 0,
      loadTexture: () =>
        new Promise((res) => {
          active++;
          peak = Math.max(peak, active);
          resolvers.push(() => {
            active--;
            res(new THREE.Texture({ width: 100, height: 100 }));
          });
        }),
    });
    m.update(0, 0);
    await flush();
    expect(peak).toBe(4);
    expect(resolvers.length).toBe(4);
    resolvers.splice(0).forEach((r) => r());
    await flush();
    m.dispose();
  });
});

describe('isInFront và nearest theo phía mặt trước', () => {
  it('isInFront phân biệt trước và sau tấm', () => {
    const w = { x: 0, z: 0 };
    expect(isInFront(w, { x: 0, z: 1 }, 0, 2)).toBe(true);
    expect(isInFront(w, { x: 0, z: 1 }, 0, -2)).toBe(false);
    expect(isInFront(w, { x: 0, z: 1 }, 2, 0)).toBe(false);
  });

  const build = (kind) => {
    const f = fakeFrame('s1', 0);
    f.kind = kind;
    f.mesh.updateMatrixWorld(true); // PlaneGeometry nhìn về +Z
    return createExhibitManager(THREE, { frames: [f], exhibits, images, logoUrl: null, now: () => 0 });
  };

  it('đứng phía trước trong 3 m thì đủ điều kiện, cùng khoảng cách phía sau thì không', () => {
    const m = build('wall');
    expect(m.nearest(0, 2)).toBeTruthy();
    expect(m.nearest(0, -2)).toBeNull();
    m.dispose();
  });

  it('khung có chỗ đứng xem (stand, màn hình trên sân khấu): đo từ chỗ đứng, không xét phía trước tấm', () => {
    const f = fakeFrame('s1', 0);
    f.stand = { x: 0, z: -7 }; // chỗ đứng ở sau mặt phẳng tấm, cách tấm 7 m
    f.mesh.updateMatrixWorld(true);
    const m = createExhibitManager(THREE, { frames: [f], exhibits, images, logoUrl: null, now: () => 0 });
    const n = m.nearest(0.5, -7);
    expect(n?.rec).toBe(f);
    expect(n.distance).toBeCloseTo(0.5, 9);
    expect(m.nearest(0, 2)).toBeNull(); // ngay trước tấm nhưng xa chỗ đứng
    expect(m.nearest(0, -10.5)).toBeNull();
    m.dispose();
  });

  it('standee (tấm một mặt) dùng cùng phép kiểm tra', () => {
    const m = build('standee');
    expect(m.nearest(0, 2)).toBeTruthy();
    expect(m.nearest(0, -2)).toBeNull();
    m.dispose();
  });
});
