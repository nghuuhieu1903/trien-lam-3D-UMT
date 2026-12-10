---
name: floorplan-flow-360-builder
description: Use when building a new 3D/360 virtual tour website or updating an existing tour from masterplan scale-model images (ảnh sa bàn), 2D floorplan images (sơ đồ mặt bằng), navigation flowcharts (lưu đồ di chuyển), equirectangular or cubemap 360° photos (ảnh 360), or 2-way Unity .glb overrides.
---

# Sa Bàn, Floorplan, Flow & 360° Virtual Tour Builder

## Overview

Transforms real-world architectural inputs — **masterplan / scale-model views (`ảnh sa bàn`)**, **2D floorplans (`sơ đồ`)**, **navigation flowcharts (`lưu đồ`)**, and **360° panoramic photos (`ảnh 360`)** — into contract-compliant **Vanilla Three.js 3D spaces (`campus` + `interior`) + 360° cubemap tours + CMS-ready JSON + 2-way Unity `.glb` scenes**, either when **updating an existing tour** or **bootstrapping a brand-new virtual tour website**.

**Core principle:** Centralize project identity and branding in `data/projectConfig.js`, separate unscaled shell coordinates from world-scaled layout coordinates, slice 2:1 equirectangular 360° photos deterministically into 6 rectilinear cubemap faces, and validate every room, doorway, portal, `.glb` override, and hotspot mathematically before rendering.

## Mode Selection

1. **Mode A — Update Existing Project (`public/floors/`, `public/rooms/`, `data/tourData.js` already exist):**
   - Update `data/projectConfig.js` (if present) → calibrate sa bàn / floorplan & `shell.js` → place rooms, portals & flow in `storage-seed/data/layout.json` and `site.json` → slice 360° panoramas & build `public/rooms/<id>.js` (or import Unity `.glb` overrides) → wire `data/tourData.js` → run `npm test`.
2. **Mode B — Bootstrap New Virtual Tour Website (empty repo or starter template):**
   - Scaffold the Vanilla Three.js + Next.js App Router architecture in [references/architecture-and-templates.md](references/architecture-and-templates.md) (never `@react-three/fiber` or `@react-three/drei`), configure `data/projectConfig.js` and semantic Design Tokens (`design/tokens.json` → `app/tokens.css`), configure dual `kind: "campus"` + `kind: "interior"` spaces per [references/sa-ban-and-unity-roundtrip.md](references/sa-ban-and-unity-roundtrip.md), then run the 5-step pipeline below.

## Required 5-Step Pipeline

1. **Calibrate Sa Bàn & 2D Floorplans (`ảnh sa bàn` / `sơ đồ`):** Measure `imageW`, `imageH`, origin pixel `(cx, cy)`, base scale `pxPerMeterRaw`, and `shellScale`. Run `node .agents/skills/floorplan-flow-360-builder/scripts/calc-tour-coords.mjs <spec.json>` (or `--help`) to compute exact unscaled `shell.js` `P(px, py)`, world-scaled `layout.json` `plan` & `rooms`, and `%` `mapPos`. For outdoor masterplans (`kind: "campus"`), digitize building footprints, paths, greenery/water, and portal pins per [references/sa-ban-and-unity-roundtrip.md](references/sa-ban-and-unity-roundtrip.md). Math spec: [references/coordinate-flow-360-spec.md](references/coordinate-flow-360-spec.md).
2. **Encode Navigation Flowchart (`lưu đồ`):** Map every transition arrow to one of five primitives:
   - **Sa Bàn ↔ Indoor Floor / 360°:** Portal point on `kind: "campus"` floor with `targetFloorId` and/or `targetNode360`.
   - **Room ↔ Hallway:** Door in `room.meta.doors` (`>= 1.8m × 2.6m`) with `>= 1.5m` unobstructed `walkable` front zone (do **not** add to `connections`).
   - **Room ↔ Room (doorway):** Pair in `layout.floors[fid].connections` using dot notation `{ "a": "roomA.doorId", "b": "roomB.doorId" }`.
   - **Room ↔ Room (open-wall fusion):** Set `walls.<N|E|S|W>: { "kind": "open" }` on both facing walls (opposing world normals dot product `> 0.7`).
   - **Floor ↔ Floor:** Register floor in `site.json` (`status: "open"`, `kind: "campus" | "interior"`) and place `elevators: [{ x, z, rot }]` in interior `shell.js` with `2.2m` clear cabin front.
3. **Slice & Align 360° Panoramas (`ảnh 360`):** When given equirectangular 360° photos, run `node .agents/skills/floorplan-flow-360-builder/scripts/slice-equirect-360.mjs <input> --out public/panos/<nodeId> [--size 1024] [--yaw-offset 0] [--pad]` to generate `pano_{f,r,b,l,u,d}.jpg` + `thumb.jpg` (`480×270`). Map `pano_f/r/b/l` world azimuths `(heading + 0°/90°/180°/-90°)` against room `rot` to assign local `N/E/S/W` walls, `glassWalls`, PBR `ctx.mat(kind)`, `frames`, `displayZones`, `points`, and `seats`.
4. **Author 3D Modules & 2-Way Unity `.glb` Round-Trip:** Follow templates in [references/architecture-and-templates.md](references/architecture-and-templates.md) and [references/sa-ban-and-unity-roundtrip.md](references/sa-ban-and-unity-roundtrip.md). Zero `import 'three'` inside `public/{rooms,floors}/**/*.js`. Wrap movable 3D displays in `zone-group:<frameId>` containing `frame:<frameId>`. Cap interior full-height columns at `H - 0.255m` (below cutaway `H - 0.25m`). When editing in Unity (`/unity-bridge` ↔ `WebTourUnityBridge.cs`), export `.glb` overrides to `public/models/{exterior,shells,rooms}/` while preserving `frame:<id>` (or `frame_<id>`) and `collider_*` / `collider_only_*` names.
5. **Verify Contracts:** Confirm `0` errors & `0` warnings in `validateMeta`, `validateBuild`, `checkWalkability`, and `validateFloor` (`<= 40,000` triangles & `<= 150` meshes per room/shell, `<= 150,000` triangles for campus exterior, full `dispose()`, and zero raw `#hex` / `bg-white` / `text-white` in `app/` or `components/`).

## Quick Reference

| Concept | Exact Formula / Rule |
| :--- | :--- |
| Dual space `kind` | `kind: "campus"` (full-height outdoor sa bàn + portals, no cutaway) vs `kind: "interior"` (cutaway at `H - 0.25m`) |
| `shell.js` `meta` vs `build()` | `meta` uses **unscaled** `P(px, py)`; `build()` scales horizontal positions & returned colliders by `S = ctx.shellScale ?? 1` |
| `layout.json` `rooms` & `plan` | **World-scaled**: `x = P_x * S`, `z = P_z * S`, `pxPerMeter = pxPerM / S`, `offsetX = -(cx / pxPerM) * S`, `offsetZ = -(cy / pxPerM) * S` |
| 360° slice & `mapPos` (%) | `slice-equirect-360.mjs` → `pano_{f,r,b,l,u,d}.jpg` + `thumb.jpg` (`480×270`); `mapPos`: `x = (px / imageW) * 100`, `y = (py / imageH) * 100` |
| Hotspot auto-`yaw` (°) | `bearing = atan2((bx - ax) * aspect, -(by - ay)) * 180 / PI`; `yaw = normDeg(bearing - node.heading)` |
| Unity `.glb` & Budgets | `public/models/{exterior,shells,rooms}/*.glb` · keep `frame:<id>`/`frame_<id>` & `collider_*` · `<= 40k` tris (room/shell), `<= 150k` tris (exterior) |

## Common Mistakes & Red Flags

| Mistake (Red Flag) | Required Fix |
| :--- | :--- |
| Scaling `shell.js` `meta.walkable` by `shellScale` | Keep `shell.js` `meta` unscaled; `assembleFloor` scales `meta`, while `shell.js` `build()` scales mesh positions by `ctx.shellScale`. |
| Using non-2:1 panoramas directly or equirectangular spheres | Run `slice-equirect-360.mjs` (add `--pad` if cropped/non-2:1) to output 6 rectilinear cubemap faces + `480×270` `thumb.jpg`. |
| Putting `doors` in `layout.json` or hallway doors in `connections` | Keep `floors[id].rooms[]` strictly `{ id, x, z, rot }`. Leave hallway doors out of `connections`; pair room-to-room doors as `"roomA.doorId"`. |
| Renaming `frame:<id>` meshes during Unity `.glb` editing | Preserve `frame:<id>` or `frame_<id>` so `/admin` exhibit images bind automatically, and prefix custom collision boxes with `collider_` or `collider_only_`. |
| Hardcoding brand colors/names or using `@react-three/fiber` | Put project metadata in `data/projectConfig.js`, use Vanilla Three.js (`ssr: false`), and style UI strictly with semantic Design Tokens. |
