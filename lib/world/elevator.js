// Thang máy: cabin 3D (cửa đôi, bảng số tầng) + máy trạng thái cửa / chuyến đi. Không phụ thuộc React.
import { toWorld } from '../geometry/rect.js';
import { applyWorldUVs } from '../rooms/worldUV.js';

/* ---------------- Cabin ---------------- */

// Cửa rộng 1,8 m, cao 2,6 m; dầm + bảng số tầng phía trên cửa, cabin cao 3 m (dưới mặt cắt 3,2 m của tour).
export const CABIN = { w: 2.4, d: 2.4, h: 3.0, wall: 0.1, door: 1.8, doorH: 2.6 };

// Điểm (x, z) có nằm trong hình chữ nhật xoay { x, z, w, d, rot } (rot độ, chiều kim đồng hồ) không.
export function inRect(x, z, r) {
  const t = ((r.rot || 0) * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const dx = x - r.x;
  const dz = z - r.z;
  const lx = dx * c + dz * s;
  const lz = -dx * s + dz * c;
  return Math.abs(lx) <= r.w / 2 && Math.abs(lz) <= r.d / 2;
}

// Dải 2,4 × 2,2 m ngay ngoài cửa cabin (toạ độ thế giới): người chờ đứng đây, cửa giữ mở khi có người. Không được
// có vật cản (trang quản trị kiểm tra khi kéo standee của sảnh – lib/layout/validate.js elevatorIssues).
export function cabinFrontRect({ x, z, rot = 0 }) {
  const [cx, cz] = toWorld([0, -CABIN.d / 2 - 1.1], { x, z, rot });
  return { x: cx, z: cz, w: CABIN.w, d: 2.2, rot };
}

// Hướng nhìn ra cửa (góc quay của người chơi, cùng quy ước atan2(dx, dz) với vòng lặp di chuyển).
export function facingOut(rot = 0) {
  const t = (rot * Math.PI) / 180;
  return Math.atan2(Math.sin(t), -Math.cos(t));
}

function panelTexture(THREE, ctx, label) {
  const c = ctx.createCanvas(512, 128);
  const g = c.getContext('2d');
  g.fillStyle = '#1b1f27';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#ffffff';
  g.font = '800 46px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('THANG MÁY', 28, 66);
  g.fillStyle = ctx.palette.red;
  g.font = '800 84px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'right';
  g.fillText(String(label ?? ''), 484, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Cabin 2,4 × 2,4 m, cửa đôi rộng 1,8 m ở phía -z cục bộ (rot 0 → cửa nhìn về phía Bắc), không mái
 * để camera nhìn từ trên xuống thấy người chơi. Toạ độ trả về đều là toạ độ thế giới.
 */
export function buildElevatorCabin(THREE, ctx, { x, z, rot = 0, label = '' }) {
  const { w, d, h, wall, door, doorH } = CABIN;
  const group = new THREE.Group();
  group.name = 'elevator-cabin';
  group.position.set(x, 0, z);
  group.rotation.y = (-rot * Math.PI) / 180;

  const steel = ctx.mat('metal', { color: '#c9ced6' }); // inox xước
  const dark = ctx.mat('metal', { color: '#2b2f36' });
  const box = (bw, bh, bd, mat, px, py, pz, name) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    if (name) m.name = name;
    group.add(m);
    return m;
  };

  // Sàn, vách sau, hai vách bên, hai mảng vách trước hai bên cửa, dầm trên cửa
  box(w, 0.04, d, ctx.mat('metal', { color: '#8d939c' }), 0, 0.02, 0);
  box(w, h, wall, steel, 0, h / 2, d / 2 - wall / 2);
  box(wall, h, d - wall, steel, -w / 2 + wall / 2, h / 2, -wall / 2);
  box(wall, h, d - wall, steel, w / 2 - wall / 2, h / 2, -wall / 2);
  const side = (w - door) / 2;
  box(side, h, wall, steel, -(door / 2 + side / 2), h / 2, -d / 2 + wall / 2);
  box(side, h, wall, steel, door / 2 + side / 2, h / 2, -d / 2 + wall / 2);
  box(door, h - doorH, wall, steel, 0, doorH + (h - doorH) / 2, -d / 2 + wall / 2);

  // Bảng số tầng phía trên cửa (nhìn ra ngoài)
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.44, 0.36),
    new THREE.MeshBasicMaterial({ map: panelTexture(THREE, ctx, label), toneMapped: false }), // bảng chữ: đúng màu
  );
  panel.name = 'floor-panel';
  panel.rotation.y = Math.PI;
  panel.position.set(0, doorH + (h - doorH) / 2, -d / 2 - 0.01);
  group.add(panel);

  // Hai cánh cửa, mỗi cánh 0,9 m; mở thì trượt sang hai bên và thu lại sau mảng vách trước
  const leafW = door / 2;
  const leafZ = -d / 2 + wall + 0.03;
  const left = box(leafW, doorH, 0.04, dark, -leafW / 2, doorH / 2, leafZ, 'door-left');
  const right = box(leafW, doorH, 0.04, dark, leafW / 2, doorH / 2, leafZ, 'door-right');
  const setDoors = (t) => {
    const k = Math.min(1, Math.max(0, t));
    const wNow = leafW * (1 - k) + Math.min(side, leafW) * k; // cánh thu hẹp dần khi trượt vào hốc
    const sx = wNow / leafW;
    left.scale.x = sx;
    right.scale.x = sx;
    // mép trong của cánh đi từ 0 ra ±door/2
    left.position.x = -(k * door) / 2 - wNow / 2;
    right.position.x = (k * door) / 2 + wNow / 2;
  };
  setDoors(0);

  const at = (lx, lz) => toWorld([lx, lz], { x, z, rot });
  const seg = (a, b) => {
    const p = at(...a);
    const q = at(...b);
    return [p[0], p[1], q[0], q[1]];
  };
  const hw = w / 2;
  const hd = d / 2;
  const colliders = [
    seg([-hw, hd], [hw, hd]),
    seg([-hw, -hd], [-hw, hd]),
    seg([hw, -hd], [hw, hd]),
    seg([-hw, -hd], [-door / 2, -hd]),
    seg([door / 2, -hd], [hw, -hd]),
  ];
  const doorSegment = seg([-door / 2, -hd], [door / 2, -hd]);
  const rectAt = (lz, rd) => {
    const [cx, cz] = at(0, lz);
    return { x: cx, z: cz, w, d: rd, rot };
  };
  // Trong cabin: cả lòng cabin tính từ ngưỡng cửa. Trước cửa: dải sâu 2,2 m ngay ngoài cửa (liền với
  // lòng cabin, để người đứng giữa ngưỡng cửa vẫn giữ cửa mở).
  const insideRect = rectAt(0, d);
  const frontRect = cabinFrontRect({ x, z, rot });
  const [standX, standZ] = at(0, 0.15);
  applyWorldUVs(group);

  return { group, setDoors, insideRect, frontRect, colliders, doorSegment, stand: { x: standX, z: standZ, rot: facingOut(rot) } };
}

/* ---------------- Máy trạng thái ---------------- */

const EPS = 1e-6;

/**
 * closed → opening → open → closing → travelling → arriving → open.
 * update(dt, { inside, near }): đứng gần cửa / trong cabin thì mở, ra xa thì đóng.
 * select(floorId) chỉ có tác dụng khi lần update gần nhất báo inside. Tầng mới tải xong gọi arrived(),
 * lỗi (hoặc quá giờ, xem withTimeout) thì failed(): cửa mở lại ở tầng cũ. events: mảng tên sự kiện ('travel', 'arrive', 'loadFailed')
 * để bên dùng đọc rồi xoá (events.splice(0)).
 */
export function createElevatorMachine({ doorTime = 0.8, minTravel = 1.5 } = {}) {
  let state = 'closed';
  let doorT = 0;
  let target = null;
  let loaded = false;
  let travelT = 0;
  let inside = false;
  const events = [];

  const reopen = () => {
    target = null;
    loaded = false;
    state = 'opening';
  };

  function update(dt, where = {}) {
    inside = !!where.inside;
    const want = inside || !!where.near;
    const k = dt / doorTime;
    if (state === 'closed' && want) state = 'opening';
    switch (state) {
      case 'opening':
        if (!want) { state = 'closing'; break; }
        doorT += k;
        if (doorT >= 1 - EPS) { doorT = 1; state = 'open'; }
        break;
      case 'open':
        if (!want) state = 'closing';
        break;
      case 'closing':
        if (!target && want) { state = 'opening'; break; }
        doorT -= k;
        if (doorT <= EPS) {
          doorT = 0;
          if (target) { state = 'travelling'; travelT = 0; events.push('travel'); } else state = 'closed';
        }
        break;
      case 'travelling':
        travelT += dt;
        if (loaded && travelT >= minTravel - EPS) { state = 'arriving'; events.push('arrive'); }
        break;
      case 'arriving':
        doorT += k;
        if (doorT >= 1 - EPS) { doorT = 1; state = 'open'; target = null; loaded = false; }
        break;
      default:
        break;
    }
  }

  function select(floorId) {
    if (!inside || target != null) return false;
    if (state === 'travelling' || state === 'arriving') return false;
    target = String(floorId);
    loaded = false;
    state = 'closing';
    return true;
  }

  function arrived() {
    if (target != null && (state === 'closing' || state === 'travelling')) loaded = true;
  }

  // Lỗi trong lúc đóng cửa / đang đi, hoặc lúc dựng tầng mới ngay khi tới nơi ('arriving').
  function failed() {
    if (target == null || !(state === 'closing' || state === 'travelling' || state === 'arriving')) return;
    reopen();
    events.push('loadFailed');
  }

  return {
    get state() { return state; },
    get doorT() { return doorT; },
    get target() { return target; },
    events,
    update,
    select,
    arrived,
    failed,
  };
}

/**
 * Chờ promise tối đa ms mili giây; quá giờ thì reject Error('Quá thời gian…'). Dùng cho việc nạp tầng mới:
 * một request treo không được giữ người xem trong cabin mãi.
 */
export function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Quá thời gian ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
