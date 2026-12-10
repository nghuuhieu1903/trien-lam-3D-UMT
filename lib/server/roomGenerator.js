// Sinh mã nguồn phòng 3D chuẩn Vanilla Three.js (đạt 0 lỗi, 0 cảnh báo với contract.js) từ thông số Studio 3D.
import { ID_RE } from '../data/schema.js';

const RESERVED_IDS = new Set(['_sample', '_lib', 'index', 'shell', 'campus', 'exterior']);
const VALID_WALLS = new Set(['N', 'E', 'S', 'W']);

const THEMES = {
  'sang-hien-dai': {
    label: 'Sáng hiện đại',
    wallColor: 0xf4f6f9,
    accentColor: 0x1e3a8a,
    woodColor: 0xc29563,
    trimColor: 0x1e293b,
    frameBg: '#1E3A8A',
  },
  'go-am': {
    label: 'Gỗ ấm triển lãm',
    wallColor: 0xf7f2ea,
    accentColor: 0x8b4513,
    woodColor: 0xa66a38,
    trimColor: 0x3b2f2f,
    frameBg: '#6B3A1E',
  },
  'cong-nghe': {
    label: 'Công nghệ tương lai',
    wallColor: 0xeef2f7,
    accentColor: 0x0f766e,
    woodColor: 0x475569,
    trimColor: 0x0f172a,
    frameBg: '#0F766E',
  },
};

function clamp(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.max(lo, Math.min(hi, n)) * 100) / 100;
}

export function normalizeStudioRoomSpec(raw = {}) {
  const roomId = typeof raw.roomId === 'string' ? raw.roomId.trim() : '';
  if (!roomId || !ID_RE.test(roomId) || roomId.startsWith('_') || RESERVED_IDS.has(roomId.toLowerCase())) {
    throw new Error('Mã phòng không hợp lệ (chỉ dùng chữ không dấu, số, gạch ngang/gạch dưới, không trùng tên hệ thống)');
  }
  // Tên đi vào mã nguồn JS sinh ra: bỏ mọi ký tự điều khiển / ngắt dòng Unicode, gộp khoảng trắng.
  const roomName = (typeof raw.roomName === 'string'
    ? raw.roomName.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim()
    : '').slice(0, 80).trim() || roomId;
  const w = clamp(raw.w, 6, 30, 12);
  const d = clamp(raw.d, 6, 30, 9);
  const h = clamp(raw.h, 3.2, 8, 4.2);
  const doorWall = VALID_WALLS.has(String(raw.doorWall || 'S').toUpperCase())
    ? String(raw.doorWall || 'S').toUpperCase()
    : 'S';
  const theme = Object.prototype.hasOwnProperty.call(THEMES, raw.theme) ? raw.theme : 'sang-hien-dai';
  const targetNode360 = typeof raw.targetNode360 === 'string' && ID_RE.test(raw.targetNode360.trim())
    ? raw.targetNode360.trim()
    : '';
  const summary = (typeof raw.summary === 'string' ? raw.summary.trim() : '').slice(0, 300)
    || `Không gian 3D ${roomName} được dựng tự động từ bộ ảnh tham chiếu, sẵn sàng chỉnh sửa trên Web CMS và Unity.`;

  return { roomId, roomName, w, d, h, doorWall, theme, targetNode360, summary };
}

function oppositeWall(w) {
  return { N: 'S', S: 'N', E: 'W', W: 'E' }[w];
}

function sideWalls(w) {
  return w === 'N' || w === 'S' ? ['W', 'E'] : ['N', 'S'];
}

export function generateRoomModuleSource(rawSpec, { kitImportPath = './_lib/kit.js' } = {}) {
  const spec = normalizeStudioRoomSpec(rawSpec);
  const t = THEMES[spec.theme];
  const heroWall = oppositeWall(spec.doorWall);
  const [sideA, sideB] = sideWalls(spec.doorWall);

  const heroSpan = heroWall === 'N' || heroWall === 'S' ? spec.w : spec.d;
  const sideSpan = sideA === 'N' || sideA === 'S' ? spec.w : spec.d;
  const heroW = Math.min(3.0, Math.max(1.4, Math.round((heroSpan - 3.0) * 10) / 10));
  const sideW = Math.min(2.2, Math.max(1.2, Math.round((sideSpan - 3.6) * 10) / 10));

  const standeeX = spec.doorWall === 'E' ? -Math.round((spec.w * 0.25) * 100) / 100 : Math.round((spec.w * 0.25) * 100) / 100;
  const standeeZ = spec.doorWall === 'S' ? -Math.round((spec.d * 0.2) * 100) / 100 : Math.round((spec.d * 0.2) * 100) / 100;
  // Mặt trước standee (rot theo chiều kim đồng hồ từ hướng Bắc -Z) luôn hướng vào tâm phòng (0, 0)
  const standeeRot = ((Math.round((Math.atan2(-standeeX, standeeZ) * 180) / Math.PI) % 360) + 360) % 360;

  const seatX = -standeeX;
  const seatZ = standeeZ;
  const seatRot = spec.doorWall === 'S' ? 180 : spec.doorWall === 'N' ? 0 : spec.doorWall === 'E' ? 90 : 270;
  // Điểm đứng trước ghế lùi về phía tâm phòng để luôn thông thoáng trên cả 4 hướng cửa N/E/S/W
  const standX = Math.round((seatX * 0.35) * 100) / 100;
  const standZ = Math.round((seatZ * 0.35) * 100) / 100;

  const pointObj = {
    id: 'overview',
    x: 0,
    z: 0,
    y: 1.5,
    title: spec.roomName,
    tag: 'Điểm tham quan 3D',
    desc: spec.summary,
    ...(spec.targetNode360 ? { targetNode360: spec.targetNode360 } : {}),
  };

  const frames = [
    { id: 'hero-main', wall: heroWall, offset: 0, y: 1.85, w: heroW, h: 1.45 },
    { id: 'side-1', wall: sideA, offset: 0, y: 1.85, w: sideW, h: 1.35 },
    { id: 'side-2', wall: sideB, offset: 0, y: 1.85, w: sideW, h: 1.35 },
    { id: 'standee-1', kind: 'standee', x: standeeX, z: standeeZ, rot: standeeRot, y: 1.35, w: 0.9, h: 1.5 },
  ];

  const metaJson = JSON.stringify(
    {
      id: spec.roomId,
      name: spec.roomName,
      size: { w: spec.w, d: spec.d, h: spec.h },
      doors: [{ id: 'main', wall: spec.doorWall, offset: 0, width: 2.2, height: 2.8 }],
      frames,
      displayZones: {
        'standee-1': { label: 'Standee Trưng Bày 3D', kind: 'standee' },
      },
      points: [pointObj],
      seats: [
        { id: 'bench-1', x: seatX, z: seatZ, y: 0, rot: seatRot, standX, standZ },
      ],
      texts: {
        title: { label: 'Tiêu đề phòng', default: spec.roomName.toUpperCase(), maxLength: 60 },
        subtitle: { label: 'Phụ đề phòng', default: 'KHÔNG GIAN TRƯNG BÀY 3D', maxLength: 60 },
      },
      spawn: { x: 0, z: 0, facing: heroWall },
    },
    null,
    2,
  );

  return `// Phòng 3D ${JSON.stringify(spec.roomName)} (tạo tự động từ Studio Dựng 3D từ ảnh).
// THREE và ctx được nạp qua tham số build(THREE, ctx).
import * as kit from '${kitImportPath}';

export const meta = ${metaJson};

export function build(THREE, ctx) {
  const group = new THREE.Group();
  group.name = 'room:${spec.roomId}';
  const colliders = [];
  const { w, d, h } = meta.size;

  // 1. Sàn gạch & trần phẳng đồng bộ có đèn LED âm trần
  const floorTex = kit.createCreamTileTexture(THREE, ctx, [Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(d / 2))]);
  const floorMat = ctx.mat('floorTile', { map: floorTex, repeat: [Math.max(1, w / 8), Math.max(1, d / 8)] });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
  floorMesh.name = 'floor';
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  group.add(kit.createCeiling(THREE, ctx, w, d, h));

  // 2. Bốn bức tường theo kích thước & cửa của meta
  const { group: wallsGroup } = kit.buildWalls(THREE, ctx, meta, { color: ${t.wallColor} });
  group.add(wallsGroup);

  // 3. Thảm trung tâm trang trí (không chắn lối đi)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(2.0, w * 0.36), 0.014, Math.max(1.6, d * 0.32)),
    ctx.mat('fabric', { color: ${t.accentColor} }),
  );
  rug.position.set(0, 0.007, 0);
  rug.receiveShadow = true;
  rug.name = 'decor:center-rug';
  group.add(rug);

  // 4. Hệ khung tranh tường + standee di động (zone-group:standee-1 bọc frame:standee-1)
  const framesGroup = kit.buildFrames(THREE, ctx, meta);
  const standeeFrame = framesGroup.getObjectByName('frame:standee-1');
  if (standeeFrame?.parent && standeeFrame.parent !== framesGroup && !standeeFrame.parent.name) {
    standeeFrame.parent.name = 'zone-group:standee-1';
  }
  group.add(framesGroup);
  for (const f of meta.frames || []) {
    const isStandee = f.kind === 'standee' || (typeof f.x === 'number' && typeof f.z === 'number' && !f.wall);
    if (isStandee) {
      const footW = Math.max(0.6, (f.w || 0.8) + 0.16);
      colliders.push({ x: f.x, z: f.z, w: footW, d: 0.32, rot: f.rot || 0 });
    }
  }

  // 5. Băng ghế thưởng lãm gọn gàng
  const seat = meta.seats[0];
  if (seat) {
    const bench = kit.parts(THREE)
      .box(1.5, 0.08, 0.48, ${t.woodColor}, { pos: [0, 0.44, 0] })
      .box(0.08, 0.4, 0.42, ${t.trimColor}, { pos: [-0.6, 0.2, 0] })
      .box(0.08, 0.4, 0.42, ${t.trimColor}, { pos: [0.6, 0.2, 0] })
      .mesh(ctx);
    bench.name = 'furniture:bench-1';
    bench.userData.unityKeepTogether = true;
    bench.position.set(seat.x, 0, seat.z);
    bench.rotation.y = (seat.rot * Math.PI) / 180;
    group.add(bench);
    colliders.push({ x: seat.x, z: seat.z, w: 1.55, d: 0.52, rot: seat.rot || 0 });
  }

  // 6. Biển tên phòng dùng ctx.text (chống tràn chữ)
  const signTex = kit.createDoorSignTexture(
    THREE,
    ctx,
    ctx.text?.('title') ?? meta.texts.title.default,
    ctx.text?.('subtitle') ?? meta.texts.subtitle.default,
    ${t.accentColor},
  );
  const signW = Math.min(3.2, Math.max(1.8, ${heroW}));
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(signW, 0.64),
    ctx.toon('#ffffff', { map: signTex }),
  );
  sign.name = 'room-title-sign';
  const signY = Math.min(h - 0.55, 3.15);
  if ('${heroWall}' === 'N') {
    sign.position.set(0, signY, -d / 2 + kit.WALL_T / 2 + 0.03);
  } else if ('${heroWall}' === 'S') {
    sign.position.set(0, signY, d / 2 - kit.WALL_T / 2 - 0.03);
    sign.rotation.y = Math.PI;
  } else if ('${heroWall}' === 'E') {
    sign.position.set(w / 2 - kit.WALL_T / 2 - 0.03, signY, 0);
    sign.rotation.y = -Math.PI / 2;
  } else {
    sign.position.set(-w / 2 + kit.WALL_T / 2 + 0.03, signY, 0);
    sign.rotation.y = Math.PI / 2;
  }
  group.add(sign);

  return { group, colliders };
}
`;
}
