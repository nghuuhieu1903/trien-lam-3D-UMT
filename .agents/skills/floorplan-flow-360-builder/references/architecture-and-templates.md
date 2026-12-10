# Architecture Blueprint & Code Templates (Update & New Web)

## 1. Mode B Blueprint — Bootstrapping a Brand-New Virtual Tour Website

When starting a **new** virtual tour web project based on this architecture:

1. **Stack & Hard Constraints:**
   - `next@^15.3` (App Router) + `react@^19` + **Vanilla `three@^0.170.0`** + `gsap@^3.12` + `tailwindcss@^3.4` + `lucide-react` + `vitest` (tests).
   - Load 3D/360 client canvases via `next/dynamic(..., { ssr: false })`. Never install `@react-three/fiber` or `@react-three/drei`.
   - Separate Next build dirs in `next.config.mjs`: `.next` (prod), `.next-dev` (dev), `.next-test` (isolated test port `3130`).
2. **Core Modules to Carry Over or Implement:**
   - **Project Identity & Config (`data/projectConfig.js`):** Centralize project title, subtitle, default floor (`campus` or `1`), logo paths, exterior model options, and tour metadata in `data/projectConfig.js` (never hardcode brand strings across UI components).
   - **Design Tokens:** `design/tokens.json` → `design/generate-tokens.cjs` → `app/tokens.css` + `tailwind.config.js` semantic colors (`canvas`, `surface`, `surface-muted`, `surface-hover`, `overlay`, `fg`, `fg-secondary`, `fg-muted`, `on-overlay`, `primary`, `primary-foreground`, `brand`, `brand-foreground`, `brand-subtle`, `accent`, `line`, `line-strong`) + `lib/tokens.js` (`tokenHex` for Three.js).
   - **Room & Unity GLB Runtime (`lib/rooms/`):** `contract.js` (`validateMeta`, `validateBuild`, `checkWalkability`, `LIMITS`), `ctx.js` (`createRoomCtx`), `surfaces.js` (procedural PBR `ctx.mat`), `text.js` (`ctx.text`, `ctx.fitText`), `loader.js` (`loadPiece`, `applyOverride`, `instantiatePiece`, `withUnityGlbOverride`), `unityGlb.js` (`exportGroupToGlb`, `buildUnityManifest`, `EXTERIOR_MAX_TRIANGLES = 150000`), `sceneItems.js` (`applyFrameTransformOverrides`, `discoverAndApplySceneItems`), `dispose.js` (`disposeTree`).
   - **World & Dual-Space Layout (`lib/world/`, `lib/layout/`, `lib/geometry/`):** `assembleFloor.js` (supports `kind: "campus"` outdoor masterplan without cutaway + `kind: "interior"` cutaway floors, scales `shell.meta` by `shellScale`, generates auto-ceiling with room cutouts), `cutaway.js` (`CUT_MARGIN = 0.25`, `CAMERA_FOV = 55`), `exhibits.js`, `elevator.js`, `player.js`, `renderLook.js`, `validate.js` (`validateFloor`), `rect.js`.
   - **Public Scene Assets & CLI Slicer (`public/`, `.agents/skills/`):** `floors/_lib/building.js`, `floors/_lib/campus-exterior.js` (`buildCampusExterior(THREE, ctx)`), `floors/<floorId>/shell.js`, `rooms/_lib/room-kit.js` (or project `*-kit.js`), `rooms/<roomId>.js`, `models/{exterior,shells,rooms}/*.glb` (optional 2-way Unity overrides — see [sa-ban-and-unity-roundtrip.md](sa-ban-and-unity-roundtrip.md)), and `panos/<nodeId>/pano_{f,r,b,l,u,d}.jpg` + `thumb.jpg` generated via `scripts/slice-equirect-360.mjs`.
   - **Seed Data (`storage-seed/data/`):** `site.json` (with `kind: "campus" | "interior"` floors), `layout.json`, `exhibits.json`, `images.json`, plus `data/tourData.js` for default 360° stations.

---

## 2. Floor Shell Template (`public/floors/<floorId>/shell.js`)

```js
// Floor shell module: NO imports of 'three' or '/lib/*'.
// meta uses UNSCALED P(px, py); build() scales horizontal positions by ctx.shellScale.

const ORIGIN_PX = [850, 810];
const PX_PER_M = 40;
const P = (px, py) => [(px - ORIGIN_PX[0]) / PX_PER_M, (py - ORIGIN_PX[1]) / PX_PER_M];

// Perimeter vertices clockwise on floorplan image: 'g' = glass curtain wall, 'w' = solid wall
const OUTLINE = [
  [200, 100, 'g'],
  [1400, 100, 'g'],
  [1400, 1450, 'w'],
  [200, 1450, 'w'],
];

const WALL_H = 4.75;
const TRIM_H = 0.25;
const CEILING_H = WALL_H + TRIM_H; // 5.0 m
const WALL_T = 0.3;
const ELEVATOR_PX = [1360, 760];

export const meta = {
  id: 'floor1',
  name: 'Tầng 1',
  height: CEILING_H,
  ceilingHeight: CEILING_H,
  walkable: OUTLINE.map(([px, py]) => P(px, py)),
  elevators: [{ x: P(...ELEVATOR_PX)[0], z: P(...ELEVATOR_PX)[1], rot: 270 }],
  anchors: {
    entrance: { x: P(320, 1300)[0], z: P(320, 1300)[1] },
    hall: { x: P(800, 800)[0], z: P(800, 800)[1] },
    elevator: { x: P(1300, 760)[0], z: P(1300, 760)[1] },
  },
  frames: [
    { id: 's1', x: P(500, 1450)[0], z: P(500, 1450)[1], rot: 180, y: 1.7, w: 1.6, h: 1.1 },
  ],
  texts: {
    'entrance.sign': { label: 'Biển lối vào', default: 'LỐI VÀO', maxLength: 30 },
  },
};

export function build(THREE, ctx) {
  const S = ctx.shellScale ?? 1;
  const group = new THREE.Group();
  const colliders = [];

  // Floor slab placed slightly below room floors (y = -0.06) to prevent z-fighting
  const xs = meta.walkable.map(([x]) => x * S);
  const zs = meta.walkable.map(([, z]) => z * S);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const floorGeo = new THREE.BoxGeometry(maxX - minX, 0.08, maxZ - minZ);
  const floorMesh = new THREE.Mesh(floorGeo, ctx.mat('floorTile', { color: ctx.palette.floor }));
  floorMesh.position.set((minX + maxX) / 2, -0.06, (minZ + maxZ) / 2);
  group.add(floorMesh);

  // Perimeter segments
  for (let i = 0; i < OUTLINE.length; i++) {
    const [ax, az, kind] = OUTLINE[i];
    const [bx, bz] = OUTLINE[(i + 1) % OUTLINE.length];
    const [x1, z1] = P(ax, az).map((v) => v * S);
    const [x2, z2] = P(bx, bz).map((v) => v * S);
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.05) continue;
    const mat = kind === 'g'
      ? ctx.mat('glass', { color: '#CFE8F5', opacity: 0.28 })
      : ctx.mat('wallPaint', { color: ctx.palette.wall });
    const seg = new THREE.Mesh(new THREE.BoxGeometry(len, CEILING_H, WALL_T), mat);
    seg.position.set((x1 + x2) / 2, CEILING_H / 2, (z1 + z2) / 2);
    seg.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    group.add(seg);
  }

  // Shell frames (named 'frame:<id>' facing inward)
  for (const f of meta.frames) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(f.w, f.h),
      ctx.toon('#DADADA'),
    );
    plane.name = `frame:${f.id}`;
    plane.position.set(f.x * S, f.y ?? 1.7, f.z * S);
    plane.rotation.y = -((f.rot || 0) * Math.PI) / 180;
    group.add(plane);
  }

  return { group, colliders };
}
```

---

## 3. 3D Room Template (`public/rooms/<roomId>.js`)

```js
// 3D Room module: uses shared helpers from ./_lib/room-kit.js (or the project's ./_lib/*-kit.js).
// Contract: 0 errors, 0 warnings, <= 40,000 triangles, <= 150 meshes, doors >= 1.8m x 2.6m.
import * as kit from './_lib/room-kit.js';

const W = 12;
const D = 10;
const H = kit.FLOOR_H; // 5.0 m (>= 2.6 m)

export const meta = {
  id: 'lab-ai',
  name: 'Phòng Lab AI',
  floor: 1,
  size: { w: W, d: D, h: H },
  doors: [
    { id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 },
  ],
  frames: [
    // Wall-mounted frame (has wall + offset + y)
    { id: 'f1', wall: 'W', offset: -2.0, y: 1.75, w: 1.8, h: 1.1 },
    { id: 'f2', wall: 'W', offset: 2.0, y: 1.75, w: 1.8, h: 1.1 },
    // Freestanding / 3D stage or standee zone (has explicit x, z, rot, y)
    { id: 'stage-main', x: 0, z: -3.8, rot: 0, y: 2.0, w: 4.2, h: 2.2, standX: 0, standZ: -1.6 },
  ],
  displayZones: {
    'stage-main': { label: 'Màn hình LED trung tâm', kind: 'screen' },
  },
  points: [
    {
      id: 'info-cluster',
      x: -2.8,
      y: 1.35,
      z: 0.5,
      standX: -1.6,
      standZ: 0.5,
      tag: 'Hạ tầng AI',
      title: 'Cụm Máy Trạm Nghiên Cứu',
      desc: 'Khu thực hành mô hình học sâu và thị giác máy tính.',
      specs: [{ label: 'Số trạm', value: '24 máy' }],
    },
  ],
  seats: [
    { id: 'seat-1', x: -2.2, y: 0.46, z: 1.4, facing: 0, standX: -2.2, standZ: 2.0 },
  ],
  texts: {
    'stage.banner': { label: 'Tiêu đề màn hình chính', default: 'AI RESEARCH LAB', maxLength: 40 },
  },
  spawn: { x: 0, z: 3.2, facing: 'N' },
};

export function build(THREE, ctx) {
  const group = new THREE.Group();
  const colliders = [];

  // 1. Floor & 4 Walls (respects admin overrides for size, open walls, glass walls, doors)
  const sz = meta.size;
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(sz.w, 0.1, sz.d),
    ctx.mat('floorPolished', { color: ctx.palette.floor }),
  );
  floor.position.set(0, -0.05, 0);
  group.add(floor);

  const walls = kit.buildWalls(THREE, ctx, meta, { glassWalls: ['S'] });
  group.add(walls.group);

  // 2. Wall-mounted frames
  for (const f of meta.frames) {
    if (typeof f.x === 'number' && typeof f.z === 'number') continue; // handled below as zone-group
    if (meta.walls?.[f.wall]?.kind === 'open') continue;
    const [fx, fz] = kit.wallPoint(meta, f.wall, f.offset || 0, kit.WALL_T / 2 + 0.02);
    const holder = new THREE.Group();
    holder.position.set(fx, f.y, fz);
    holder.rotation.y = kit.FACING_ROT[f.wall];
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), ctx.toon('#E2E8F0'));
    plane.name = `frame:${f.id}`;
    holder.add(plane);
    group.add(holder);
  }

  // 3. Movable 3D Display Zone ('zone-group:<id>' wraps backing + 'frame:<id>')
  const stageDef = meta.frames.find((f) => f.id === 'stage-main');
  if (stageDef) {
    const stageGroup = new THREE.Group();
    stageGroup.name = 'zone-group:stage-main';
    stageGroup.position.set(stageDef.x, 0, stageDef.z);
    stageGroup.rotation.y = -((stageDef.rot || 0) * Math.PI) / 180;

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(stageDef.w + 0.2, stageDef.h + 0.2, 0.14),
      ctx.mat('metal', { color: ctx.palette.navy }),
    );
    backing.position.set(0, stageDef.y, -0.08);
    stageGroup.add(backing);

    const screenCanvas = ctx.createCanvas(512, 256);
    const g = screenCanvas.getContext('2d');
    g.fillStyle = ctx.palette.navy;
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = ctx.palette.white;
    g.font = '800 44px "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    ctx.fitText(g, ctx.text('stage.banner', 'AI RESEARCH LAB'), 256, 128, { maxWidth: 460 });
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = 8;

    const screenPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(stageDef.w, stageDef.h),
      ctx.toon('#FFFFFF', { map: screenTex }),
    );
    screenPlane.name = 'frame:stage-main';
    screenPlane.position.set(0, stageDef.y, 0);
    stageGroup.add(screenPlane);

    group.add(stageGroup);
    colliders.push({ x: stageDef.x, z: stageDef.z, w: stageDef.w + 0.2, d: 0.3, rot: stageDef.rot || 0 });
  }

  // 4. Full-height structural column capped below cutaway (H - 0.255m)
  const col = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, H, 16),
    ctx.mat('wallPaint', { color: '#E2E8F0' }),
  );
  col.position.set(3.8, H / 2, -2.8);
  group.add(col);
  kit.addColumnCap?.(THREE, ctx, group, { x: 3.8, z: -2.8, r: 0.28, y: H - 0.255 });
  colliders.push({ x: 3.8, z: -2.8, w: 0.6, d: 0.6 });

  // 5. Worktable (named group so /admin 'Nội thất' gizmo can move/rotate/hide it)
  const desk = new THREE.Group();
  desk.name = 'item-desk-1';
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.9), ctx.mat('wood', { color: ctx.palette.wood }));
  top.position.set(0, 0.74, 0);
  desk.add(top);
  desk.position.set(-2.2, 0, 0.5);
  group.add(desk);
  colliders.push({ x: -2.2, z: 0.5, w: 2.2, d: 0.9 });

  return { group, colliders };
}
```

---

## 4. Verification Gate Checklist

Before finishing any new or updated floor/room/360° station:
- [ ] `validateMeta(meta)` and `validateBuild(meta, inst, THREE)` return `{ errors: [], warnings: [] }`.
- [ ] `checkWalkability(meta, inst.colliders)` confirms `spawn`, every door threshold, every frame viewing spot (`standX, standZ`), every info point, and every seat are reachable on foot.
- [ ] `validateFloor({ walkable, shellObstacles, rooms, connections })` reports zero new errors (`OUTSIDE`, `OVERLAP`, `BLOCKED`, `ELEVATOR`).
- [ ] Triangle count `<= 40,000` and mesh count `<= 150` per room/shell (`<= 150,000` triangles for `campus` exterior `.glb` / `buildCampusExterior`); merge repeated static geometry or use `THREE.InstancedMesh`.
- [ ] Unity `.glb` overrides in `public/models/{exterior,shells,rooms}/` preserve `frame:<id>` / `frame_<id>` and `collider_*` / `collider_only_*` conventions (see [sa-ban-and-unity-roundtrip.md](sa-ban-and-unity-roundtrip.md)).
- [ ] `disposeTree(inst.group)` frees 100% of geometries, materials, and `CanvasTexture` instances without mutating shared `ctx` materials.
- [ ] Every `TOUR_DATA.nodes[]` entry has existing `pano_{f,r,b,l,u,d}.jpg` + `thumb.jpg` (`480×270`) files in `public/panos/<folder>/` (sliced via `scripts/slice-equirect-360.mjs`), valid `mapPos`, and valid `targetId` links.
- [ ] Project identity lives in `data/projectConfig.js`, and UI components in `app/` and `components/` use semantic Design Tokens exclusively (`0` raw `#hex` or `bg-white`/`text-white`/`bg-slate-*` classes).
