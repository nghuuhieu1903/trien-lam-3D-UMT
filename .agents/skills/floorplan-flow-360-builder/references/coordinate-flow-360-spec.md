# Coordinate, Flowchart & 360° Mathematical Specification

## 1. 2D Floorplan (`sơ đồ`) → 3D Floor Coordinate System

### Axis & Rotation Convention
- **3D World Axes:** `+X` = East (right on 2D floorplan), `-X` = West (left), `-Z` = North (up on 2D floorplan), `+Z` = South (down), `+Y` = Up (vertical height in meters).
- **2D Image Pixel Axes:** `(0, 0)` is top-left of the floorplan image `(imageW × imageH)`, `+px` goes right (`+X`), `+py` goes down (`+Z`).
- **Rotation (`rot` in degrees):** Clockwise when viewed from above (`rot = 0` means local North `-Z` points to world North `-Z`; `rot = 90` means local North points East `+X`; Three.js `group.rotation.y = -rot * Math.PI / 180`).

### Unscaled Shell Coordinates vs. World-Scaled Layout Coordinates
Given:
- Floorplan image dimensions: `imageW × imageH` (pixels), `aspect = imageW / imageH`
- Chosen origin pixel on image: `(cx, cy)` (typically near building center)
- Base drawing scale on the shell image: `pxPerM` (pixels per unscaled meter, e.g., `40`)
- Playable world multiplier: `shellScale` (e.g., `1.75` for wide lobby gameplay, or `1.0` for 1:1 floors)

1. **Inside `public/floors/<floorId>/shell.js`:**
   - Helper: `const P = (px, py) => [(px - cx) / pxPerM, (py - cy) / pxPerM];`
   - `export const meta` stores **UNSCALED** `P(px, py)` values in `walkable`, `elevators`, `anchors`, and `frames` (because `assembleFloor.js` multiplies `shell.meta` by `shellScale` at assembly time).
   - `export function build(THREE, ctx)` reads `const S = ctx.shellScale ?? 1;` and multiplies **horizontal positions** `(x * S, z * S)` and wall segment lengths, while keeping structural thicknesses (`WALL_T = 0.3`), heights (`CEILING_H = 5.0`), and elevator/prop heights **unscaled**. `colliders` returned by `build()` MUST already be in scaled world coordinates `(x * S, z * S)`.

2. **Inside `storage-seed/data/layout.json` (`floors[floorId]`):**
   - `shellScale`: `S`
   - `plan` (maps world meters `(X, Z)` back onto the 2D floorplan image):
     - `pxPerMeter = round4(pxPerM / S)`
     - `offsetX = round4(-(cx / pxPerM) * S)`  *(world X of image left edge `px = 0`)*
     - `offsetZ = round4(-(cy / pxPerM) * S)`  *(world Z of image top edge `py = 0`)*
     - Inverse check: `px = (worldX - offsetX) * pxPerMeter`, `py = (worldZ - offsetZ) * pxPerMeter`.
   - `rooms`: Each placed room `{ "id": "<roomId>", "x": worldX, "z": worldZ, "rot": rotDeg }` uses **world-scaled** coordinates:
     - `worldX = ((roomCenterPx.x - cx) / pxPerM) * S`
     - `worldZ = ((roomCenterPx.y - cy) / pxPerM) * S`
   - Every placed room rectangle `{ x, z, w: meta.size.w, d: meta.size.d, rot }` MUST lie inside the scaled `walkable` polygon (`polygonContainsRect`) and keep `>= 1.5m` (`LIMITS.minWalkway`) gap from other rooms unless connected by a door or open wall.

---

## 2. Navigation Flowchart (`lưu đồ`) → Spatial & Hotspot Graph

Translate every node and edge in the user's flowchart into both **3D walkability** and **360° hotspot transitions**:

### A. Four 3D Spatial Transition Primitives

| Flowchart Edge | Where to Declare | Validation Contract |
| :--- | :--- | :--- |
| **Hallway ↔ Room** | `meta.doors` in `public/rooms/<id>.js`: `{ id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 }` | `width >= 1.8`, `height >= 2.6`. Outside the door must be unobstructed `walkable` hall space `width × 1.5m` (`doorZone`). **Do NOT add to `layout.json` `connections`.** |
| **Room A ↔ Room B (Door)** | Matching doors on facing walls of Room A & Room B + entry in `layout.floors[fid].connections`: `{ "a": "roomA.east", "b": "roomB.west" }` | Dot separator `<roomId>.<doorId>`. World positions of both doors must align so players walk seamlessly across the threshold. |
| **Room A ↔ Room B (Open / Merged Space)** | `roomOverrides` (or default `meta.walls`): `walls: { E: { kind: 'open' } }` on Room A and facing wall `{ kind: 'open' }` on Room B | Facing open walls bypass the `1.5m` room-gap warning (`openWallsFaceEachOther`: outward wall normal dot product `> 0.7`). Auto-ceiling covers open zones without sky leaks. |
| **Floor A ↔ Floor B (Elevator)** | `site.json` `floors[]` (`{ id, name, label, status: 'open' }`) + `shell.js` `meta.elevators: [{ x, z, rot }]` + `anchors.elevator` | `2.2m` clear rectangle directly in front of elevator door inside `walkable` and free of rooms/shell obstacles (`elevatorIssues`). |

### B. 3D ↔ 360° Bidirectional Binding
- Every 360° station in `data/tourData.js` (`TOUR_DATA.nodes[]`) that corresponds to a 3D room sets `roomId: '<3dRoomId>'`.
- When the visitor stands in a floor in `CampusWorld3D`, only 360° markers whose `roomId` belongs to a room placed on `currentFloor` (or floor-level nodes mapped to that floor) appear on the 3D floor and `FloorMap`.
- `startNodeId` in `TOUR_DATA` must reference an existing node `id`.

---

## 3. 360° Panoramic Photos (`ảnh 360`) → Hotspots & 3D Room Reconstruction

### A. Cubemap Asset Layout
Each station `<nodeId>` lives in `public/panos/<nodeId>/` with 7 JPEG files:
- `pano_f.jpg` (Front, `yaw = 0°`)
- `pano_r.jpg` (Right, `yaw = +90°`)
- `pano_b.jpg` (Back, `yaw = 180°`)
- `pano_l.jpg` (Left, `yaw = -90°`)
- `pano_u.jpg` (Up / Ceiling, `pitch = +90°`)
- `pano_d.jpg` (Down / Floor, `pitch = -90°`)
- `thumb.jpg` (Preview thumbnail for HUD & FloorMap)

*(If source 360° imagery is a 2:1 equirectangular panorama, convert it to 6 square cubemap faces `1024×1024` or `1536×1536` JPEG + `400×400` `thumb.jpg` before wiring `folder: '/panos/<nodeId>'`, or set `panoUrl` only if using single-image fallback in CMS `site.tour360`).*

### B. `mapPos`, `heading`, and Auto-`yaw` Trigonometry
1. **`mapPos` (% on floorplan image):**
   - `mapPos = { x: round1((px / imageW) * 100), y: round1((py / imageH) * 100) }`
2. **`heading` (0°..360° clockwise from top/North of 2D floorplan):**
   - The compass direction on the 2D floorplan that the center of `pano_f.jpg` looks toward (`0` = top/North, `90` = right/East, `180` = bottom/South, `270` = left/West; `null` if the station is on a different unmapped floor).
3. **Hotspot `yaw` & `pitch`:**
   - Given station `A` (`node.mapPos`, `node.heading`) and target station `B` (`target.mapPos`) on a floorplan with `aspect = imageW / imageH`:
     ```js
     const dx = (B.x - A.x) * aspect;
     const dy = B.y - A.y;
     const bearing = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0° = top, clockwise
     const normDeg = (d) => { const a = ((d % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
     const autoYaw = normDeg(bearing - A.heading);
     ```
   - Omit `yaw` on a hotspot `{ targetId: 'B', label: '...' }` whenever `A` and `B` sit on the same 2D floorplan and `A.heading != null` — `resolveHotspotsFrom()` computes `autoYaw` automatically!
   - Specify explicit `yaw` (and `pitch`, default `-8`) when transitioning through an angled doorway or to another floor; refine visually in browser using `VirtualTour`'s `⌖` measurement toggle.

### C. Reconstructing 3D Room Architecture from the 6 Cubemap Faces
To model `public/rooms/<roomId>.js` faithfully from `public/panos/<nodeId>/`:
1. **Align Cubemap Faces to Local Room Walls (`N, E, S, W`):**
   - World azimuth of each cubemap face:
     - `pano_f`: `Az_f = heading`
     - `pano_r`: `Az_r = (heading + 90) % 360`
     - `pano_b`: `Az_b = (heading + 180) % 360`
     - `pano_l`: `Az_l = (heading + 270) % 360`
   - Given the room's placement `rot` (° clockwise in `layout.json`), the room's local walls face outward toward world azimuths:
     - Local `N` (`-Z`): `(rot + 0) % 360`
     - Local `E` (`+X`): `(rot + 90) % 360`
     - Local `S` (`+Z`): `(rot + 180) % 360`
     - Local `W` (`-X`): `(rot + 270) % 360`
   - Match each cubemap face to the nearest local wall azimuth (`|Az_face - Az_wall| <= 45°`) so windows (`glassWalls`), doors (`meta.doors`), wall frames (`meta.frames`), and stage backdrops land on the exact matching local wall!
2. **Map Visual Surfaces to PBR Material Kinds (`ctx.mat(kind, opts)`):**
   - `pano_d.jpg` (Floor): ceramic/stone grid → `'floorTile'`; reflective marble/terrazzo → `'floorPolished'`; parquet/laminate → `'floorWood'`; carpet/rug → `'floorCarpet'` (use `polygonOffset` on thin rugs at `y = 0.015` to prevent z-fighting).
   - `pano_f/r/b/l.jpg` (Walls & Furniture): painted drywall → `'wallPaint'`; curtain wall / partition glass → `'glass'`; desks/shelves/slats → `'wood'`; chairs/sofas/curtains → `'fabric'`; mullions/legs/screens → `'metal'`.
   - `pano_u.jpg` (Ceiling): keep room interior fixtures below `H - 0.255m` (`CUT_MARGIN = 0.25m`) so top-down cutaway view sees cleanly into the room without floating ceiling clutter.
