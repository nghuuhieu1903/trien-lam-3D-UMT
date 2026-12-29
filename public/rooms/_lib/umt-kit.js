// Bộ hàm dùng chung cho các phòng tách từ bản HTML của Gemini (umt_3d_virtual_campus_tour…html).
// Không import gì và không dùng biến toàn cục: three.js đến qua tham số THREE, tiện ích phòng qua ctx
// (ctx.toon, ctx.mat, ctx.palette, ctx.createCanvas). Tên `g` luôn là CanvasRenderingContext2D.
//
// Quy ước toạ độ giống lib/rooms/contract.js: gốc ở giữa sàn, +X Đông, -Z Bắc; tường dày 0.2 m,
// tâm tường nằm trên đường biên; offset dọc tường dương = sang phải khi đứng trong phòng nhìn vào tường.

export const WALL_T = 0.2;
export const FLOOR_H = 5.0;
export const CEILING_COLOR = '#F1F5F9';
const FRAME_INSET = 0.02;
const EPS = 1e-6;
const WALL_IDS = ['N', 'E', 'S', 'W'];

// ------------------------------------------------------------------ hình học tường

export function wallLength(meta, wall) {
  return wall === 'N' || wall === 'S' ? meta.size.w : meta.size.d;
}

// s: vị trí dọc tường (quy ước offset), t: khoảng cách vào trong tính từ đường biên.
export function wallPoint(meta, wall, s, t = 0) {
  const { w, d } = meta.size;
  switch (wall) {
    case 'N': return [s, -d / 2 + t];
    case 'E': return [w / 2 - t, s];
    case 'S': return [-s, d / 2 - t];
    case 'W': return [-w / 2 + t, -s];
    default: throw new Error(`Tường không hợp lệ: ${wall}`);
  }
}

// rotation.y quay mặt phẳng hướng +Z thành hướng vào trong phòng từ tường này
export const FACING_ROT = { N: 0, E: -Math.PI / 2, S: Math.PI, W: Math.PI / 2 };

const alongX = (wall) => wall === 'N' || wall === 'S';

// Các đoạn tường liền [a, b] (toạ độ offset) sau khi khoét mọi cửa – cùng ý nghĩa với
// wallIntervals(meta, wall) trong lib/rooms/contract.js (mảnh phòng không import được từ /lib).
export function wallIntervals(meta, wall) {
  if (meta?.walls?.[wall]?.kind === 'open') return [];
  const half = wallLength(meta, wall) / 2;
  const holes = (meta.doors || [])
    .filter((dr) => dr.wall === wall)
    .map((dr) => [(dr.offset || 0) - dr.width / 2, (dr.offset || 0) + dr.width / 2])
    .sort((p, q) => p[0] - q[0]);
  const out = [];
  let cur = -half;
  for (const [a, b] of holes) {
    if (a > cur + EPS) out.push([cur, Math.min(a, half)]);
    cur = Math.max(cur, b);
  }
  if (half > cur + EPS) out.push([cur, half]);
  return out;
}

// Mảnh tường cần dựng: các đoạn liền cao hết phòng (y0 = 0) theo thứ tự N, E, S, W rồi lanh tô trên mỗi cửa.
export function wallPieces(meta) {
  const h = meta.size.h;
  const pieces = [];
  for (const wall of WALL_IDS) {
    for (const [a, b] of wallIntervals(meta, wall)) pieces.push({ wall, a, b, y0: 0, y1: h });
  }
  for (const dr of meta.doors || []) {
    if (meta?.walls?.[dr.wall]?.kind === 'open') continue;
    if (h - dr.height > EPS) {
      const off = dr.offset || 0;
      pieces.push({ wall: dr.wall, a: off - dr.width / 2, b: off + dr.width / 2, y0: dr.height, y1: h, door: dr.id });
    }
  }
  return pieces;
}

// Dựng 4 tường đặt giữa đường biên, chừa lỗ cửa. Tường trong glassWalls dùng kính trong + nẹp khung.
// meta.walls (chỉnh sửa trong trang quản trị, { N|E|S|W: { kind: 'solid'|'glass', color? } }) thắng opts cho tường
// được nhắc tới: kind đổi kính / đặc, color là màu tường đặc hoặc màu kính.
// Trả về { group, pieces } – mỗi mảnh có mesh gắn userData.wallPiece ({ wall, a, b, y0, y1, glass }).
export function buildWalls(THREE, ctx, meta, opts = {}) {
  const {
    color = ctx.palette.wall,
    glassWalls = [],
    glassColor = '#CFE8F5',
    glassOpacity = 0.28,
    mullionColor = '#475569',
    mullionStep = 2.4,
  } = opts;
  const T = WALL_T;
  const group = new THREE.Group();
  group.name = 'walls';
  const over = meta.walls || {};
  const isOpen = (wall) => over[wall]?.kind === 'open';
  const CORNERS = { N: ['W', 'E'], S: ['E', 'W'], E: ['N', 'S'], W: ['S', 'N'] };
  const glassOf = (wall) => (over[wall] ? over[wall].kind === 'glass' : glassWalls.includes(wall));
  const mats = {};
  const matOf = (wall) => {
    const glass = glassOf(wall);
    const c = over[wall]?.color ?? (glass ? glassColor : color);
    const key = `${glass}:${c}`;
    // tường đặc: sơn nước (vân vữa nhẹ, uv theo mét); kính: trong, phản chiếu môi trường
    mats[key] ??= glass ? ctx.mat('glass', { color: c, opacity: glassOpacity }) : ctx.mat('wallPaint', { color: c });
    return mats[key];
  };
  const pieces = wallPieces(meta);
  const trim = parts(THREE);

  for (const p of pieces) {
    const half = wallLength(meta, p.wall) / 2;
    // N/S dài thêm nửa bề dày ở hai đầu để kín góc khi tường kế bên đóng; E/W nằm gọn giữa mặt trong của N/S.
    let a = p.a;
    let b = p.b;
    const [cA, cB] = CORNERS[p.wall];
    if (alongX(p.wall)) {
      if (a <= -half + EPS && !isOpen(cA)) a -= T / 2;
      if (b >= half - EPS && !isOpen(cB)) b += T / 2;
    } else {
      if (a <= -half + EPS && !isOpen(cA)) a += T / 2;
      if (b >= half - EPS && !isOpen(cB)) b -= T / 2;
    }
    const len = b - a;
    if (len <= EPS) continue;
    const isGlass = glassOf(p.wall);
    const [x, z] = wallPoint(meta, p.wall, (a + b) / 2, 0);
    const sy = p.y1 - p.y0;
    const thick = isGlass ? 0.06 : T;
    const geo = alongX(p.wall) ? new THREE.BoxGeometry(len, sy, thick) : new THREE.BoxGeometry(thick, sy, len);
    const mesh = new THREE.Mesh(geo, matOf(p.wall));
    mesh.position.set(x, (p.y0 + p.y1) / 2, z);
    mesh.userData.wallPiece = { wall: p.wall, a: p.a, b: p.b, y0: p.y0, y1: p.y1, glass: isGlass };
    group.add(mesh);

    if (isGlass) {
      // nẹp dưới, nẹp trên và các đố đứng
      const rail = (yc, hh) => {
        const g = alongX(p.wall) ? [len, hh, T] : [T, hh, len];
        trim.box(g[0], g[1], g[2], mullionColor, { pos: [x, yc, z] });
      };
      if (p.y0 === 0) rail(0.06, 0.12);
      rail(p.y1 - 0.06, 0.12);
      const n = Math.max(1, Math.round(len / mullionStep));
      for (let i = 0; i <= n; i++) {
        const s = a + (len * i) / n;
        const [mx, mz] = wallPoint(meta, p.wall, s, 0);
        trim.box(alongX(p.wall) ? 0.08 : T, sy, alongX(p.wall) ? T : 0.08, mullionColor, {
          pos: [mx, (p.y0 + p.y1) / 2, mz],
        });
      }
    }
  }
  if (!trim.empty) group.add(trim.mesh(ctx, { outline: false, material: ctx.mat('metal', { color: '#ffffff', vertexColors: true }) }));
  return { group, pieces };
}

// Khung treo ảnh & standee: viền + tấm phẳng tên 'frame:<id>' áp sát mặt trong tường hoặc đứng trên sàn.
export function buildFrames(THREE, ctx, meta, opts = {}) {
  const { border = ctx.palette.navy, blank = '#DADADA' } = opts;
  const group = new THREE.Group();
  group.name = 'frames';
  const borderMat = ctx.toon(border);
  const blankMat = ctx.toon(blank);
  const darkMat = ctx.toon('#3b4252');
  const redMat = ctx.toon(ctx.palette.red);

  for (const f of meta.frames || []) {
    const isStandee = f.kind === 'standee' || (typeof f.x === 'number' && typeof f.z === 'number' && !f.wall);
    if (isStandee) {
      const w = f.w || 0.8;
      const h = f.h || 2;
      const footW = Math.max(0.6, w + 0.2);
      const footD = 0.45;
      const rot = f.rot || 0;
      const y = typeof f.y === 'number' && Number.isFinite(f.y) ? f.y : 0.3 + h / 2;
      const legH = Math.max(0.1, y - h / 2);

      const holder = new THREE.Group();
      holder.position.set(f.x, 0, f.z);
      holder.rotation.y = -((rot * Math.PI) / 180);

      const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(footW, 0.06, footD), borderMat);
      baseMesh.position.set(0, 0.03, 0);
      holder.add(baseMesh);

      const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, legH, 0.06), darkMat);
      legMesh.position.set(0, legH / 2, -0.03);
      holder.add(legMesh);

      const backMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), borderMat);
      backMesh.position.set(0, y, -0.03);
      holder.add(backMesh);

      const topMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, 0.06), redMat);
      topMesh.position.set(0, y + h / 2 + 0.08, -0.03);
      holder.add(topMesh);

      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), blankMat);
      plane.name = `frame:${f.id}`;
      plane.position.set(0, y, 0);
      holder.add(plane);

      group.add(holder);
    } else {
      if ((f.kind || 'wall') !== 'wall') continue;
      if (!(typeof f.x === 'number' && typeof f.z === 'number') && meta?.walls?.[f.wall]?.kind === 'open') continue;
      const [x, z] = wallPoint(meta, f.wall, f.offset || 0, WALL_T / 2 + FRAME_INSET);
      const holder = new THREE.Group();
      holder.position.set(x, f.y, z);
      holder.rotation.y = FACING_ROT[f.wall];
      const rim = new THREE.Mesh(new THREE.BoxGeometry(f.w + 0.1, f.h + 0.1, 0.014), borderMat);
      rim.position.z = -0.009;
      holder.add(rim);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), blankMat);
      plane.name = `frame:${f.id}`;
      holder.add(plane);
      group.add(holder);
    }
  }
  return group;
}

// Collider cho vật xoay quanh trục Y một góc rotY (radian, như object.rotation.y).
// Khuôn dùng rot theo độ, chiều kim đồng hồ nhìn từ trên → rot = -rotY·180/π.
export function rotCollider(x, z, w, d, rotY = 0) {
  const c = { x, z, w, d };
  if (rotY) c.rot = (-rotY * 180) / Math.PI;
  return c;
}

// Vật cản cho khối tròn (trụ, cột) bán kính r: hình chữ thập 2 hộp phủ kín hình tròn,
// đỡ chắn lối hơn một hộp vuông 2r × 2r.
export function circleColliders(x, z, r) {
  const a = r * Math.SQRT1_2;
  return [
    { x, z, w: 2 * r, d: 2 * a },
    { x, z, w: 2 * a, d: 2 * r },
  ];
}

// ------------------------------------------------------------------ vật liệu & viền hoạt hình

const lineMats = new WeakMap(); // ctx -> Map(key -> LineBasicMaterial)
const vcMats = new WeakMap(); // ctx -> vật liệu sơn ctx.toon (vertexColors)

function lineMaterial(THREE, ctx, color, opacity) {
  let m = lineMats.get(ctx);
  if (!m) lineMats.set(ctx, (m = new Map()));
  const key = `${new THREE.Color(color).getHexString()}:${opacity}`;
  let mat = m.get(key);
  if (!mat) {
    mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    m.set(key, mat);
  }
  return mat;
}

// Viền hoạt hình (thay addCartoonEdge của bản gốc, không còn mảng cartoonOutlines toàn cục).
// Từ khi chuyển sang vật liệu PBR, viền chỉ còn mờ (OUTLINE_FADE × độ đục) để giữ nét khối mà không ra kiểu hoạt hình.
export const OUTLINE_FADE = 0.24;
export function addOutline(THREE, ctx, mesh, color = 0x1e293b, opacity = 0.42) {
  if (!mesh || !mesh.geometry) return mesh;
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 50), lineMaterial(THREE, ctx, color, opacity * OUTLINE_FADE));
  line.userData.outline = true;
  mesh.add(line);
  return mesh;
}

// Nắp đặc bên trong cột trụ cao kịch trần (đặt ngay dưới mặt cắt nhà búp bê H - 0.25) để khi cắt trần,
// cột tròn nhìn từ trên xuống là mặt cắt đặc phẳng thay vì ống rỗng tối.
export function addColumnCap(THREE, mesh, r, capLocalY, seg = 36) {
  if (!mesh) return mesh;
  const cap = new THREE.Mesh(new THREE.CircleGeometry(Math.max(0.01, r - 0.004), seg), mesh.material);
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = capLocalY;
  mesh.add(cap);
  return mesh;
}

// Vật liệu sơn (ctx.toon) dùng màu theo đỉnh (cho khối gộp) – một bản cho mỗi ctx.
export function vertexColorMaterial(THREE, ctx) {
  let m = vcMats.get(ctx);
  if (!m) {
    m = ctx.toon('#ffffff', { vertexColors: true });
    vcMats.set(ctx, m);
  }
  return m;
}

function surfaceMaterial(ctx, color, opts) {
  if (opts.map || opts.transparent) {
    const o = {};
    if (opts.map) o.map = opts.map;
    if (opts.transparent) {
      o.transparent = true;
      o.opacity = opts.opacity !== undefined ? opts.opacity : 0.5;
      o.depthWrite = false;
    }
    return ctx.toon(color, o);
  }
  return ctx.toon(color);
}

// createStylizedBox: hộp có viền hoạt hình. opts: map, transparent, opacity, outline (mặc định true),
// outlineColor, outlineOpacity.
export function box(THREE, ctx, w, h, d, color, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), surfaceMaterial(ctx, color, opts));
  if (opts.outline !== false) addOutline(THREE, ctx, mesh, opts.outlineColor ?? 0x1e293b, opts.outlineOpacity ?? 0.38);
  return mesh;
}
export const createStylizedBox = box;

// ------------------------------------------------------------------ gộp khối (giảm số mesh)

// Gom nhiều hình (box, trụ, cầu…) mỗi hình một màu thành MỘT mesh màu theo đỉnh.
//   const p = kit.parts(THREE); p.box(1, 2, 1, 0xff0000, { pos: [0, 1, 0] }); group.add(p.mesh(ctx));
// push(matrix)/pop() đặt khung toạ độ cha (như một THREE.Group) cho các hình thêm sau.
export function parts(THREE) {
  const list = [];
  const stack = [new THREE.Matrix4()];
  const scopeStack = [0];
  let nextScope = 0;
  const tmpColor = new THREE.Color();
  const api = {
    get empty() {
      return list.length === 0;
    },
    get count() {
      return list.length;
    },
    push(matrix) {
      stack.push(stack[stack.length - 1].clone().multiply(matrix));
      scopeStack.push(++nextScope);
      return api;
    },
    pushTRS(pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
      return api.push(trs(THREE, pos, rot, scale));
    },
    pop() {
      if (stack.length > 1) stack.pop();
      if (scopeStack.length > 1) scopeStack.pop();
      return api;
    },
    add(geo, color, { pos, rot, scale } = {}) {
      const m = stack[stack.length - 1].clone().multiply(trs(THREE, pos, rot, scale));
      tmpColor.set(color);
      list.push({ geo, m, r: tmpColor.r, g: tmpColor.g, b: tmpColor.b, scopePath: [...scopeStack] });
      return api;
    },
    box(w, h, d, color, o) {
      return api.add(new THREE.BoxGeometry(w, h, d), color, o);
    },
    cyl(rt, rb, h, seg = 16, color, o) {
      const s = Math.max(rt, rb) >= 0.1 && seg >= 12 ? Math.max(seg, 28) : (seg >= 8 ? Math.max(seg, 14) : seg);
      return api.add(new THREE.CylinderGeometry(rt, rb, h, s), color, o);
    },
    sphere(r, ws = 16, hs = 12, color, o) {
      const wSeg = r >= 0.08 && ws >= 10 ? Math.max(ws, 24) : (ws >= 10 ? Math.max(ws, 16) : ws);
      const hSeg = r >= 0.08 && hs >= 8 ? Math.max(hs, 16) : (hs >= 8 ? Math.max(hs, 12) : hs);
      return api.add(new THREE.SphereGeometry(r, wSeg, hSeg), color, o);
    },
    geometry() {
      return mergeColored(THREE, list);
    },
    // opts: outline (mặc định true), outlineColor, outlineOpacity, map (texture dùng chung uv của từng hình),
    // material (vật liệu riêng có vertexColors, vd. ctx.mat('fabric', { color: '#fff', vertexColors: true }))
    mesh(ctx, opts = {}) {
      const mat = opts.material ?? (opts.map ? ctx.toon('#ffffff', { map: opts.map, vertexColors: true }) : vertexColorMaterial(THREE, ctx));
      const mesh = new THREE.Mesh(api.geometry(), mat);
      if (opts.outline !== false) addOutline(THREE, ctx, mesh, opts.outlineColor ?? 0x1e293b, opts.outlineOpacity ?? 0.38);
      return mesh;
    },
  };
  return api;
}

function trs(THREE, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(pos[0], pos[1], pos[2]),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])),
    new THREE.Vector3(s[0], s[1], s[2]),
  );
}

function mergeColored(THREE, list) {
  let vCount = 0;
  let iCount = 0;
  const prepared = list.map(({ geo, m, r, g, b, scopePath }) => {
    const gg = geo.clone();
    if (!gg.attributes.normal) gg.computeVertexNormals();
    gg.applyMatrix4(m);
    geo.dispose();
    const posAttr = gg.attributes.position;
    const n = posAttr.count;
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      if (x < box[0]) box[0] = x;
      if (y < box[1]) box[1] = y;
      if (z < box[2]) box[2] = z;
      if (x > box[3]) box[3] = x;
      if (y > box[4]) box[4] = y;
      if (z > box[5]) box[5] = z;
    }
    const idx = gg.index ? gg.index.array : Array.from({ length: n }, (_, i) => i);
    vCount += n;
    iCount += idx.length;
    return { gg, idx, r, g, b, scopePath: scopePath || [0], box };
  });
  const pos = new Float32Array(vCount * 3);
  const nor = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const col = new Float32Array(vCount * 3);
  const index = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  const partRecords = [];
  let vo = 0;
  let io = 0;
  for (const { gg, idx, r, g, b, scopePath, box } of prepared) {
    const n = gg.attributes.position.count;
    pos.set(gg.attributes.position.array, vo * 3);
    if (gg.attributes.normal) nor.set(gg.attributes.normal.array, vo * 3);
    if (gg.attributes.uv) uv.set(gg.attributes.uv.array, vo * 2);
    for (let i = 0; i < n; i++) {
      col[(vo + i) * 3] = r;
      col[(vo + i) * 3 + 1] = g;
      col[(vo + i) * 3 + 2] = b;
    }
    for (let i = 0; i < idx.length; i++) index[io + i] = idx[i] + vo;
    partRecords.push({ triStart: io / 3, triCount: idx.length / 3, scopePath, box });
    vo += n;
    io += idx.length;
    gg.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.computeBoundingSphere();
  out.userData.partRecords = partRecords;
  return out;
}

// ------------------------------------------------------------------ canvas & texture

// Bọc canvas thành texture đúng chuẩn màu three 0.170.
export function canvasTexture(THREE, canvas, repeat) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

// Hình chữ nhật bo góc vẽ bằng quadraticCurveTo (tránh lỗi roundRect trên vài trình duyệt).
export function drawRoundedRect(g, x, y, w, h, r, fillStyle, strokeStyle, lineWidth = 2) {
  const radius = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + radius, y);
  g.lineTo(x + w - radius, y);
  g.quadraticCurveTo(x + w, y, x + w, y + radius);
  g.lineTo(x + w, y + h - radius);
  g.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  g.lineTo(x + radius, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - radius);
  g.lineTo(x, y + radius);
  g.quadraticCurveTo(x, y, x + radius, y);
  g.closePath();
  if (fillStyle) {
    g.fillStyle = fillStyle;
    g.fill();
  }
  if (strokeStyle) {
    g.strokeStyle = strokeStyle;
    g.lineWidth = lineWidth;
    g.stroke();
  }
}

// Logo UMT (GUIDE LOGO 2022): chữ U-M-T + hai mũi tên đỏ / cyan. palette = ctx.palette.
export function drawOfficialUMTLogo(g, palette, centerX, centerY, width, onDarkNavy = true) {
  g.save();
  const scale = width / 230;
  g.translate(centerX - width / 2, centerY - (80 * scale) / 2);
  g.scale(scale, scale);
  g.fillStyle = onDarkNavy ? '#FFFFFF' : palette.navy;

  // U
  g.beginPath();
  g.moveTo(12, 18);
  g.lineTo(26, 18);
  g.lineTo(26, 48);
  g.bezierCurveTo(26, 57, 31, 61.5, 39.5, 61.5);
  g.bezierCurveTo(48, 61.5, 53, 57, 53, 48);
  g.lineTo(53, 18);
  g.lineTo(67, 18);
  g.lineTo(67, 48.5);
  g.bezierCurveTo(67, 64.5, 56, 74, 39.5, 74);
  g.bezierCurveTo(23, 74, 12, 64.5, 12, 48.5);
  g.closePath();
  g.fill();

  // M
  g.beginPath();
  g.moveTo(82, 18);
  g.lineTo(97.5, 18);
  g.lineTo(113.5, 53);
  g.lineTo(129.5, 18);
  g.lineTo(145, 18);
  g.lineTo(145, 73);
  g.lineTo(131.5, 73);
  g.lineTo(131.5, 40.5);
  g.lineTo(117, 72);
  g.lineTo(110, 72);
  g.lineTo(95.5, 40.5);
  g.lineTo(95.5, 73);
  g.lineTo(82, 73);
  g.closePath();
  g.fill();

  // T
  g.beginPath();
  g.moveTo(156, 18);
  g.lineTo(202, 18);
  g.lineTo(202, 30);
  g.lineTo(186, 30);
  g.lineTo(186, 73);
  g.lineTo(172, 73);
  g.lineTo(172, 30);
  g.lineTo(156, 30);
  g.closePath();
  g.fill();

  // mũi tên đỏ dưới trái
  g.fillStyle = palette.red;
  g.fillRect(196, 29, 17, 5.5);
  g.fillRect(207.5, 29, 5.5, 17);
  g.fillRect(196, 36.5, 9.5, 5);
  g.fillRect(200.5, 36.5, 5, 9.5);

  // mũi tên cyan trên phải
  g.fillStyle = palette.cyan;
  g.fillRect(213, 12, 5.5, 17);
  g.fillRect(213, 23.5, 17, 5.5);
  g.fillRect(220.5, 12, 5, 9.5);
  g.fillRect(220.5, 16.5, 9.5, 5);

  g.restore();
}

// Tấm lưới miệng gió sọc ngang.
export function createLinearGrilleTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(256, 64);
  const g = canvas.getContext('2d');
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#cbd5e1';
  g.lineWidth = 4;
  g.strokeRect(2, 2, 252, 60);
  g.fillStyle = '#334155';
  for (let y = 12; y <= 48; y += 9) g.fillRect(12, y, 232, 4);
  return canvasTexture(THREE, canvas);
}

// Biển tên bo góc: chữ trắng trên nền màu (chữ đậm nếu nền trắng). Chữ dài thì thu nhỏ cho vừa biển (ctx.fitText);
// phòng truyền chữ admin sửa được qua ctx.text(key).
export function createDoorSignTexture(THREE, ctx, title, subtitle = '', bgHex = '#0284c7', titlePx = 44) {
  const canvas = ctx.createCanvas(512, 192);
  const g = canvas.getContext('2d');
  drawRoundedRect(g, 4, 4, 504, 184, 18, bgHex, '#e0f2fe', 4);
  g.fillStyle = String(bgHex).toLowerCase() === '#ffffff' ? '#0f172a' : '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `900 ${titlePx}px "Plus Jakarta Sans", sans-serif`;
  ctx.fitText(g, title, 256, subtitle ? 76 : 96, { maxWidth: 476 });
  if (subtitle) {
    g.font = '700 26px "Plus Jakarta Sans", sans-serif';
    g.fillStyle = '#bae6fd';
    ctx.fitText(g, subtitle, 256, 134, { maxWidth: 476 });
  }
  return canvasTexture(THREE, canvas);
}

// Hình nền màn hình máy tính logo UMT UNIVERSITY (cho các phòng Lab máy tính)
export function createUmtWallpaperTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(1024, 608);
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 1024, 608);
  drawOfficialUMTLogo(g, ctx.palette, 512, 255, 560, false);
  g.fillStyle = ctx.palette.navy;
  g.font = '700 40px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('U N I V E R S I T Y', 512, 435);

  const tex = canvasTexture(THREE, canvas);
  tex.anisotropy = 8;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 1024, 608);
      const scale = Math.min(1024 / (img.naturalWidth || 1024), 608 / (img.naturalHeight || 608));
      const dw = (img.naturalWidth || 1024) * scale;
      const dh = (img.naturalHeight || 608) * scale;
      g.drawImage(img, (1024 - dw) / 2, (608 - dh) / 2, dw, dh);
      tex.needsUpdate = true;
    };
    img.src = '/rooms/_assets/umt-screen-wallpaper.png';
  }

  return tex;
}

// Gạch kem 600×600 (createLibraryCreamTileTexture) – sàn atrium, library.
export function createCreamTileTexture(THREE, ctx, repeat = [5, 5]) {
  const canvas = ctx.createCanvas(512, 512);
  const g = canvas.getContext('2d');
  g.fillStyle = '#ece6d8';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(180,170,150,0.06)';
    g.fillRect((i * 53) % 512, (i * 79) % 512, 8, 8);
  }
  g.strokeStyle = '#cbd5e1';
  g.lineWidth = 1.5;
  for (let k = 0; k <= 512; k += 128) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k, 512);
    g.stroke();
    g.beginPath();
    g.moveTo(0, k);
    g.lineTo(512, k);
    g.stroke();
  }
  return canvasTexture(THREE, canvas, repeat);
}

// Thảm xám be dạng ô (createOneHubCarpetTexture) – sàn onehub, admissions.
export function createOneHubCarpetTexture(THREE, ctx, repeat = [5, 3]) {
  const canvas = ctx.createCanvas(512, 512);
  const g = canvas.getContext('2d');
  g.fillStyle = '#a39585';
  g.fillRect(0, 0, 512, 512);
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      g.fillStyle = (gx + gy) % 2 === 0 ? '#a89a8a' : '#9c8e7e';
      g.fillRect(gx * 128, gy * 128, 128, 128);
    }
  }
  for (let i = 0; i < 2800; i++) {
    g.fillStyle = i % 3 === 0 ? '#b5a898' : i % 2 === 0 ? '#8a7c6d' : '#c2b6a7';
    g.globalAlpha = 0.28;
    g.fillRect((i * 37) % 512, (i * 71) % 512, 4, 2);
  }
  g.globalAlpha = 1.0;
  return canvasTexture(THREE, canvas, repeat);
}

// Dãy gáy sách nhiều màu + tem số phân loại (createBookshelfRowTexture) – atrium, library.
export function createBookshelfRowTexture(THREE, ctx, seed = 0) {
  const canvas = ctx.createCanvas(512, 128);
  const g = canvas.getContext('2d');
  g.fillStyle = seed % 2 === 0 ? '#e5e0d5' : '#dbeafe';
  g.fillRect(0, 0, 512, 128);
  const bookColors = [
    '#0284c7', '#dc2626', '#f59e0b', '#1e3a8a', '#f8fafc', '#16a34a', '#0f172a',
    '#ea580c', '#7c3aed', '#0d9488', '#facc15', '#ffffff', '#2563eb', '#be123c',
  ];
  let x = 8;
  let idx = seed * 7;
  while (x < 496) {
    const bw = 10 + (idx % 9);
    const bh = 86 + (idx % 24);
    g.fillStyle = bookColors[idx % bookColors.length];
    g.fillRect(x, 128 - bh, bw - 1, bh);
    g.fillStyle = '#ffffff';
    g.fillRect(x + 1, 128 - 22, Math.max(4, bw - 3), 14);
    g.fillStyle = '#16a34a';
    g.fillRect(x + 1, 128 - 8, Math.max(4, bw - 3), 5);
    x += bw + (idx % 5 === 0 ? 6 : 1);
    idx++;
  }
  return canvasTexture(THREE, canvas);
}

// ------------------------------------------------------------------ đồ vật dùng chung

// Một khoang kệ sách gỗ 6 tầng (createWoodenBookshelfBay) thêm vào 3 khối gộp:
//   set.wood  – trụ đứng, ván kệ, nhãn số phân loại (và tấm lưng nếu set.backs không có)
//   set.backs – tấm lưng (vd. kính mờ trong suốt), set.books – khối gáy sách (dùng texture gáy sách).
// Khoang đứng giữa x, đáy ở y = 0, mặt trước hướng +Z. Tầng nào không vừa chiều cao h thì bỏ.
export function addBookshelfBay(set, { x = 0, w = 1.65, h = 3.45, d = 0.42, woodColor = 0xd6a86e, backColor = 0xe5e0d5 } = {}) {
  const { wood, books } = set;
  const backs = set.backs || wood;
  wood.pushTRS([0, 0, 0]);
  if (backs !== wood) backs.pushTRS([0, 0, 0]);
  books.pushTRS([0, 0, 0]);
  wood.box(0.05, h, d, woodColor, { pos: [x - w / 2 + 0.025, h / 2, 0] });
  wood.box(0.05, h, d, woodColor, { pos: [x + w / 2 - 0.025, h / 2, 0] });
  backs.box(w - 0.04, h - 0.08, 0.02, backColor, { pos: [x, h / 2, -d / 2 + 0.02] });
  const levels = [0.16, 0.72, 1.28, 1.84, 2.4, 2.96, h - 0.03].filter((sy) => sy <= h);
  levels.forEach((sy, k) => {
    wood.box(w - 0.04, 0.045, d, woodColor, { pos: [x, sy, 0] });
    if (k > 0 && k < levels.length - 1) wood.box(0.26, 0.035, 0.015, 0xffffff, { pos: [x, sy, d / 2 + 0.008] });
    if (k < levels.length - 1 && sy + 0.46 <= h) books.box(w - 0.14, 0.44, d * 0.68, 0xffffff, { pos: [x, sy + 0.24, -0.02] });
  });
  books.pop();
  if (backs !== wood) backs.pop();
  wood.pop();
}

// Lưới đèn LED âm trần cân đối theo diện tích W × L, giữ khoảng lề an toàn cách tường.
export function ceilingLedGrid(W, L, { stepX = 3.6, stepZ = 3.6, w = 0.22, d = 1.6, margin = 1.3 } = {}) {
  const pw = Math.min(w, Math.max(0.16, W - 0.8));
  const pd = Math.min(d, Math.max(0.4, L - 0.8));
  const spanX = Math.max(0, W - margin * 2 - pw);
  const spanZ = Math.max(0, L - margin * 2 - pd);
  const nx = spanX < Math.max(1.2, pw + 0.2) ? 1 : Math.max(2, Math.round(spanX / stepX) + 1);
  const nz = spanZ < Math.max(1.2, pd + 0.2) ? 1 : Math.max(2, Math.round(spanZ / stepZ) + 1);
  const xs = nx === 1 ? [0] : Array.from({ length: nx }, (_, i) => -spanX / 2 + (spanX * i) / (nx - 1));
  const zs = nz === 1 ? [0] : Array.from({ length: nz }, (_, j) => -spanZ / 2 + (spanZ * j) / (nz - 1));
  const out = [];
  for (const z of zs) {
    for (const x of xs) {
      out.push({ x, z, w: pw, d: pd });
    }
  }
  return out;
}

// Trần phẳng đồng bộ (kèm lưới tấm đèn LED phẳng hướng xuống gộp vào 1 BufferGeometry).
// leds: mảng { x, z, w, d } (bỏ qua → tự sinh theo W × L qua ceilingLedGrid; truyền [] → không đèn). Trả về Group.
export function createCeiling(THREE, ctx, W, L, H, { color = CEILING_COLOR, leds, ledColor = 0xffffff } = {}) {
  const group = new THREE.Group();
  group.name = 'ceiling';
  const list = leds === undefined ? ceilingLedGrid(W, L) : leds;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('ceiling', { color }));
  plane.rotation.x = Math.PI / 2;
  plane.position.y = H;
  group.add(plane);
  if (list && list.length > 0) {
    const strips = parts(THREE);
    for (const l of list) {
      strips.add(new THREE.PlaneGeometry(l.w, l.d), ledColor, {
        pos: [l.x, H - 0.008, l.z],
        rot: [Math.PI / 2, 0, 0],
      });
    }
    const ledMesh = new THREE.Mesh(
      strips.geometry(),
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    ledMesh.name = 'ceiling-leds';
    group.add(ledMesh);
  }
  return group;
}

// Chậu cây xanh: chậu + đất (1 mesh gộp) và 14 lá (1 InstancedMesh). Cao ≈ 1.4·scale m.
export function createLushPottedPlant(THREE, ctx, scale = 1.0) {
  const group = new THREE.Group();
  group.name = 'potted-plant';
  const pot = parts(THREE)
    .cyl(0.28 * scale, 0.2 * scale, 0.52 * scale, 24, 0xf8fafc, { pos: [0, 0.26 * scale, 0] })
    .cyl(0.26 * scale, 0.26 * scale, 0.04 * scale, 20, 0x451a03, { pos: [0, 0.51 * scale, 0] })
    .mesh(ctx, { outlineColor: 0x94a3b8, outlineOpacity: 0.35 });
  pot.name = 'plant-pot';
  pot.userData.unityKeepTogether = true;
  group.add(pot);

  const leafColors = [0x15803d, 0x16a34a, 0x22c55e, 0x166534];
  const leaves = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.26 * scale, 0.18 * scale, 0.22 * scale),
    ctx.toon('#ffffff'),
    14,
  );
  leaves.name = 'plant-leaves';
  const color = new THREE.Color();
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const rad = (0.08 + (i % 3) * 0.08) * scale;
    leaves.setMatrixAt(
      i,
      trs(THREE, [Math.cos(angle) * rad, (0.65 + (i % 5) * 0.16) * scale, Math.sin(angle) * rad], [(i % 3) * 0.2, angle, (i % 2) * 0.25]),
    );
    leaves.setColorAt(i, color.set(leafColors[i % leafColors.length]));
  }
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  group.add(leaves);
  return group;
}

// Nhân vật PBR bo tròn mềm mại (đứng cao ≈ 1.65 m hoặc ngồi tự nhiên trên seatY, mặt hướng +Z).
// Trả về group có userData.headGroup / leftArm / rightArm xoay đúng khớp cổ & khớp vai để update() hoạt cảnh.
// opts: shirtColor, pantsColor, hairColor, collarColor, shoeColor, longHair, glasses, seated, seatY, lean,
// leftArmRot, rightArmRot, merge (true → gộp cả người thành 1 mesh, userData.unityKeepTogether = true).
export function createCartoonPersonNPC(THREE, ctx, opts = {}) {
  const npc = new THREE.Group();
  npc.name = 'npc-person';
  const shirt = opts.shirtColor !== undefined ? opts.shirtColor : 0x0d47a1;
  const pants = opts.pantsColor !== undefined ? opts.pantsColor : 0x1e293b;
  const hairC = opts.hairColor !== undefined ? opts.hairColor : 0x1a1715;
  const shoeC = opts.shoeColor !== undefined ? opts.shoeColor : 0xf1f5f9;
  const skin = 0xf0c7a5;
  const seated = Boolean(opts.seated);
  const seatY = opts.seatY !== undefined ? opts.seatY : 0.44;
  const lean = opts.lean !== undefined ? opts.lean : (seated ? 0.14 : 0.02);

  const upY = new THREE.Vector3(0, 1, 0);
  const addLimb = (p, p0, p1, rTop, rBot, col) => {
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = Math.max(0.02, dir.length());
    const mid = p0.clone().addScaledVector(dir, 0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(upY, dir.clone().normalize());
    const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
    const geo = new THREE.CylinderGeometry(rTop, rBot, len + rTop * 0.45, 6);
    geo.applyMatrix4(m);
    p.add(geo, col);
  };

  const addHeadParts = (p) => {
    p.add(new THREE.SphereGeometry(0.114, 9, 7), skin, { scale: [0.94, 1.06, 0.98] });
    p.add(new THREE.SphereGeometry(0.122, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.62), hairC, {
      pos: [0, 0.012, -0.012],
      rot: [-0.18, 0, 0],
      scale: [0.96, 1.04, 1.02],
    });
    if (opts.longHair) {
      p.add(new THREE.CapsuleGeometry(0.088, 0.16, 1, 5), hairC, { pos: [0, -0.095, -0.072], scale: [1.12, 1, 0.65] });
    }
    if (opts.glasses) {
      p.box(0.055, 0.036, 0.014, 0x0f172a, { pos: [-0.044, 0.006, 0.108] });
      p.box(0.055, 0.036, 0.014, 0x0f172a, { pos: [0.044, 0.006, 0.108] });
      p.box(0.032, 0.008, 0.012, 0x0f172a, { pos: [0, 0.008, 0.110] });
    }
    return p;
  };

  const addArmParts = (p, side) => {
    const pSh = new THREE.Vector3(0, 0, 0);
    const pElb = new THREE.Vector3(side * 0.02, -0.22, 0.02);
    const pHand = new THREE.Vector3(side * 0.01, -0.42, 0.08);
    p.add(new THREE.SphereGeometry(0.052, 6, 4), shirt, { pos: [0, 0, 0] });
    addLimb(p, pSh, pElb, 0.048, 0.043, shirt);
    addLimb(p, pElb, pHand, 0.038, 0.033, skin);
    p.add(new THREE.SphereGeometry(0.034, 6, 4), skin, { pos: [side * 0.01, -0.43, 0.085] });
    return p;
  };

  const body = parts(THREE);
  let shY;
  let shZ;
  let headY;
  let headZ;

  if (seated) {
    const hipY = seatY + 0.068;
    body.add(new THREE.SphereGeometry(0.116, 7, 5), pants, { pos: [0, hipY, -0.04], scale: [1.32, 0.84, 0.95] });
    for (const side of [-1, 1]) {
      const hip = new THREE.Vector3(side * 0.094, hipY, -0.02);
      const knee = new THREE.Vector3(side * 0.112, hipY - 0.01, 0.29);
      const ankle = new THREE.Vector3(side * 0.108, 0.055, 0.26);
      addLimb(body, hip, knee, 0.062, 0.054, pants);
      addLimb(body, knee, ankle, 0.052, 0.042, pants);
      body.add(new THREE.SphereGeometry(0.052, 6, 4), shoeC, { pos: [side * 0.108, 0.04, 0.305], scale: [0.85, 0.65, 1.65] });
    }
    const pivotY = hipY + 0.04;
    const pivotZ = -0.05;
    body.pushTRS([0, pivotY, pivotZ], [lean, 0, 0]);
    body.add(new THREE.CapsuleGeometry(0.15, 0.24, 2, 7), shirt, { pos: [0, 0.235, 0], scale: [1.12, 1, 0.78] });
    if (opts.collarColor !== undefined) body.cyl(0.095, 0.106, 0.048, 8, opts.collarColor, { pos: [0, 0.435, 0.01] });
    body.cyl(0.05, 0.056, 0.085, 6, skin, { pos: [0, 0.465, 0.01] });
    body.pop();
    shY = pivotY + 0.38 * Math.cos(lean);
    shZ = pivotZ + 0.38 * Math.sin(lean);
    headY = pivotY + 0.58 * Math.cos(lean) - 0.015 * Math.sin(lean);
    headZ = pivotZ + 0.58 * Math.sin(lean) + 0.015 * Math.cos(lean);
  } else {
    for (const side of [-1, 1]) {
      body.add(new THREE.SphereGeometry(0.054, 6, 4), shoeC, { pos: [side * 0.096, 0.04, 0.03], scale: [0.86, 0.65, 1.65] });
      addLimb(body, new THREE.Vector3(side * 0.096, 0.74, 0), new THREE.Vector3(side * 0.096, 0.06, 0), 0.068, 0.050, pants);
    }
    body.add(new THREE.SphereGeometry(0.12, 7, 5), pants, { pos: [0, 0.75, 0], scale: [1.32, 0.85, 0.92] });
    body.pushTRS([0, 0.79, 0], [lean, 0, 0]);
    body.add(new THREE.CapsuleGeometry(0.152, 0.26, 2, 7), shirt, { pos: [0, 0.24, 0], scale: [1.14, 1, 0.78] });
    if (opts.collarColor !== undefined) body.cyl(0.096, 0.106, 0.048, 8, opts.collarColor, { pos: [0, 0.44, 0.01] });
    body.cyl(0.05, 0.056, 0.085, 6, skin, { pos: [0, 0.475, 0.01] });
    body.pop();
    shY = 1.18;
    shZ = 0.01;
    headY = 1.39;
    headZ = 0.02;
  }

  const leftRot = opts.leftArmRot ?? (seated ? [-0.62, 0.12, 0] : [0, 0, 0]);
  const rightRot = opts.rightArmRot ?? (seated ? [-0.62, -0.12, 0] : [0, 0, 0]);

  if (opts.merge) {
    body.pushTRS([0, headY, headZ], [lean * 0.4, 0, 0]);
    addHeadParts(body);
    body.pop();
    body.pushTRS([-0.20, shY, shZ], leftRot);
    addArmParts(body, -1);
    body.pop();
    body.pushTRS([0.20, shY, shZ], rightRot);
    addArmParts(body, 1);
    body.pop();
    const mergedNpc = body.mesh(ctx, { outline: false });
    mergedNpc.name = 'npc-person';
    mergedNpc.userData.unityKeepTogether = true;
    npc.add(mergedNpc);
    return npc;
  }

  const bodyMesh = body.mesh(ctx, { outline: false });
  npc.add(bodyMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, headY, headZ);
  headGroup.add(addHeadParts(parts(THREE)).mesh(ctx, { outline: false }));
  npc.add(headGroup);
  npc.userData.headGroup = headGroup;

  const leftArm = addArmParts(parts(THREE), -1).mesh(ctx, { outline: false });
  leftArm.position.set(-0.20, shY, shZ);
  leftArm.rotation.set(...leftRot);

  const rightArm = addArmParts(parts(THREE), 1).mesh(ctx, { outline: false });
  rightArm.position.set(0.20, shY, shZ);
  rightArm.rotation.set(...rightRot);

  npc.add(leftArm, rightArm);
  npc.userData.leftArm = leftArm;
  npc.userData.rightArm = rightArm;
  npc.traverse((o) => {
    if (o.isMesh) o.userData.unityKeepTogether = true;
  });
  return npc;
}
