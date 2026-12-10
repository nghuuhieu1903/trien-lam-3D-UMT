# Dual-Space Sa Bàn (`campus` + `interior`) & 2-Way Unity `.glb` Round-Trip

## 1. Dual-Space Architecture (`kind: "campus"` vs `kind: "interior"`)

Projects with an outdoor **sa bàn** (masterplan / campus scale-model / architectural site aerial view) combine two spatial modes inside the same Vanilla Three.js runtime and `storage-seed/data/site.json` + `layout.json` schema, configured centrally via `data/projectConfig.js`:

1. **Outdoor Masterplan / Scale-Model Space (`kind: "campus"`):**
   - Registered as a floor entry in `site.json` (`floors[]`) with `kind: "campus"` (for example `{ "id": "campus", "name": "Sa bàn tổng thể", "label": "Sa bàn", "kind": "campus", "status": "open" }`).
   - **No cutaway plane:** Renders full-height architectural massing, roofs, towers, gates, roads, trees, and water bodies without `CUT_MARGIN` ceiling clipping.
   - **Camera & Navigation:** Defaults to orbital / bird's-eye overview with smooth zoom-to-portal transitions and optional ground-level walking along campus footpaths (`meta.walkable`).
   - **Exterior Builder Module (`public/floors/_lib/campus-exterior.js`):**
     Exports `buildCampusExterior(THREE, ctx)` returning `{ group, colliders }` (or loads a hand-authored override from `public/models/exterior/campus.glb`). Also reusable as the surrounding window backdrop when viewing `kind: "interior"` floors.
   - **Portal Points (`targetFloorId` / `targetNode360`):**
     Interactive portal pins declared in `shell.js` `meta.points` (or `meta.portals`) allow one-click entry from a building block on the sa bàn directly into an indoor 3D floor or a 360° panoramic station:
     ```js
     points: [
       {
         id: 'portal-block-a',
         x: -12.5,
         y: 6.0,
         z: 8.4,
         standX: -12.5,
         standZ: 14.0,
         tag: 'Khối A',
         title: 'Tòa Nhà Trung Tâm',
         desc: 'Nhấn để vào không gian 3D Tầng 1 hoặc trạm 360° Sảnh Chính.',
         targetFloorId: '1',
         targetNode360: 'main-lobby',
       },
     ]
     ```

2. **Indoor Cutaway Floor Space (`kind: "interior"`):**
   - Registered in `site.json` with `kind: "interior"` (default when `kind` is omitted).
   - **Dollhouse Cutaway:** Clips walls and columns at `H - CUT_MARGIN` (`H - 0.25m`, `CAMERA_FOV = 55`) with full-height structural columns capped at `H - 0.255m` and auto-generated ceiling cutouts over rooms.
   - **Return to Sa Bàn:** Elevator panel / floor switcher includes the `kind: "campus"` entry so visitors can jump back out to the masterplan overview at any time.

---

## 2. Digitizing an Ảnh Sa Bàn with `calc-tour-coords.mjs`

Given a top-down or orthographic masterplan image (**ảnh sa bàn**, e.g. `public/panos/campus-masterplan.jpg` of size `imageW × imageH`):

1. **Establish Scale (`pxPerMeterRaw` & `originPx`):**
   - Pick `[cx, cy]` near the center of the site (`originPx`).
   - Measure one known real-world dimension on the image (e.g., a `24m` road/facade spanning `240px` → `pxPerMeterRaw = 10`). For outdoor masterplans, keep `shellScale = 1.0` (1:1 metric world meters).
2. **Trace Masterplan Layers in `campus-spec.json`:**
   - `outlinePx`: Outer walkable boundary polygon of roads, plazas, and footpaths (`[[px, py], ...]`).
   - `roomsPx`: Anchor centers & clockwise `rot` (`°`) for each **building footprint**, **water body / landscape island**, and **portal pin** you want converted into world `(x, z)` meters.
   - `nodes360`: Outdoor & entrance 360° stations placed on the masterplan image (`px, py, heading, targets`).
3. **Run the Deterministic Calculator:**
   ```bash
   node .agents/skills/floorplan-flow-360-builder/scripts/calc-tour-coords.mjs campus-spec.json
   ```
   *(Supports UTF-8 and UTF-8 BOM JSON files on Windows PowerShell.)*
4. **Author `public/floors/campus/shell.js` & `public/floors/_lib/campus-exterior.js`:**
   - Paste `shellWalkableUnscaled` into `public/floors/campus/shell.js` `meta.walkable`.
   - Use the computed `(x, z, rot)` coordinates to extrude:
     - **Building footprints:** Podiums, facade curtain-wall mullions, and roof cornices in `buildCampusExterior(THREE, ctx)` (plus `colliders` matching each building footprint so players walk around buildings, never through them).
     - **Footpaths & roads:** Low-relief slabs (`y = -0.04..0.02`) using `ctx.mat('floorTile')` or `CanvasTexture` asphalt markings.
     - **Water & greenery:** Pond/canal planes (`ctx.mat('glass', { roughness: 0.08 })`) with perimeter colliders, and instanced tree clusters (`THREE.InstancedMesh`) to keep draw calls minimal.
     - **Portal coordinates:** Populate `meta.points` with `targetFloorId` and `targetNode360` at each building entrance.

---

## 3. Slicing Equirectangular 360° Panoramas (`slice-equirect-360.mjs`)

When raw 360° photography arrives as single `2:1` equirectangular images (from Insta360, Ricoh Theta, DJI drone panoramas, or 3D renders), slice each station into the 7 required cubemap files before wiring `data/tourData.js`:

```bash
node .agents/skills/floorplan-flow-360-builder/scripts/slice-equirect-360.mjs \
  raw-360/gate-pano.jpg \
  --out public/panos/campus-gate \
  --size 1024 \
  --yaw-offset 0 \
  --quality 88
```

- **Non-2:1 cropped/drone panoramas:** Add `--pad` to automatically extend top/bottom sky & ground rows (or horizontal edges) to an exact `2:1` sphere before gnomonic rectilinear projection.
- **Outputs:** `pano_f.jpg` (`yaw 0°`), `pano_r.jpg` (`+90°`), `pano_b.jpg` (`180°`), `pano_l.jpg` (`-90°`), `pano_u.jpg` (`pitch +90°`), `pano_d.jpg` (`pitch -90°`), and `thumb.jpg` (`480×270` center-cropped from `pano_f.jpg`).

---

## 4. Complete 2-Way Unity `.glb` Round-Trip Workflow

Procedural Vanilla Three.js geometry and hand-edited Unity 3D meshes interoperate seamlessly in both directions without losing CMS picture frames, walkability colliders, or room contracts:

```
Web /unity-bridge
  ──► project-campus.unity.json + *.glb (expanded InstancedMesh + split object pivots)
  ──► Unity Editor (Assets/Editor/WebTourUnityBridge.cs)
  ──► Sculpt/edit meshes, UVs, lighting-baked PBR materials, buildings & props
  ──► Export glTF-Binary (.glb) to public/models/{exterior,shells,rooms}/
  ──► Web auto-detects .glb overrides, preserves frame:<id> / frame_<id> & collider_*
```

### Step-by-Step Round-Trip Rules

1. **Export from Web (`/unity-bridge`):**
   - Open `/unity-bridge` in the browser to export individual rooms, floor shells, the campus exterior, or the full assembled project bundle (`project-campus.unity.json` manifest + `.glb` binaries).
   - `prepareGroupForUnity()` automatically strips cartoon `LineSegments` outlines and 2D `Sprite` labels, expands `THREE.InstancedMesh` instances into selectable child meshes, and splits merged furniture islands with bottom-center pivots.
2. **Import & Assemble in Unity (`WebTourUnityBridge.cs`):**
   - Install `com.unity.cloud.gltfast` (and `com.unity.probuilder` if editing architecture) in Unity, add `GLTFAST_KEEP_MESH_DATA` to **Scripting Define Symbols**, and place `unity/Editor/WebTourUnityBridge.cs` in `Assets/Editor/`.
   - Run the bridge menu command to import `project-campus.unity.json` + `.glb` assets with `Textures Readable` enabled and assemble the full multi-floor + campus exterior hierarchy in world alignment.
3. **Edit & Re-Export `.glb` Overrides Back to Web:**
   - Export edited GameObjects as binary `.glb` directly into the matching override directory:
     - **Campus / Masterplan Exterior:** `public/models/exterior/campus.glb` (or configured exterior `.glb` path)
     - **Floor Shell:** `public/models/shells/<floorId>.glb`
     - **Individual Room:** `public/models/rooms/<roomId>.glb`
   - No code changes are required to activate an override — the loader checks `/api/unity-rooms` (and static manifest paths) and swaps in the `.glb` geometry while retaining `meta` doors, points, seats, and spawn data.
4. **Naming Conventions & Triangle Budgets (Mandatory):**
   - **CMS Picture Frames (`frame:<id>` / `frame_<id>`):** Keep mesh names `frame:<id>` or `frame_<id>` (Unity often sanitizes `:` to `_`; the web loader matches both `frame:<id>` and `frame_<id>`). `/admin` image assignments and 3D gizmo transforms continue working automatically.
   - **Walkability Colliders (`collider_*` / `collider_only_*`):**
     - Prefix visible solid obstacles with `collider_<name>` to auto-compute their oriented 2D bounding box collider from the edited mesh.
     - Prefix invisible barrier boxes with `collider_only_<name>` — the loader records their collision box and hides the helper mesh at runtime.
   - **Geometry & Performance Budgets:**
     - **Each Room or Floor Shell (`rooms/*.glb`, `shells/*.glb`):** `<= 40,000` triangles (`LIMITS.maxTriangles`) and `<= 150` meshes after static material batching.
     - **Campus Exterior / Sa Bàn (`exterior/*.glb`):** `<= 150,000` triangles (`EXTERIOR_MAX_TRIANGLES`), using shared PBR atlases/materials and clean `disposeTree()` lifecycle management.
