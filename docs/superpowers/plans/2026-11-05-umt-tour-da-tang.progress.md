# SDD ledger — plan: docs/superpowers/plans/2026-11-05-umt-tour-da-tang.md

Spec: docs/superpowers/specs/2026-11-05-umt-tour-da-tang-design.md (mục 10 thay thế phần mâu thuẫn phía trên)
Branch: feat/tour-da-tang · MERGE_BASE: 12b461d (snapshot trên main)

## Pre-flight scan

| Cặp / Task | Sản xuất ↔ Tiêu thụ | Kết quả |
|---|---|---|
| T1 → T2,T5,T6,T13,T16 | rect.js: toWorld, rectCorners, rectEdges, rectsOverlap, rectGap, pointInPolygon, polygonContainsRect | khớp tên/kiểu |
| T2 → T3, T3A, T6 | wallSegments(meta, openDoorIds=all), placeholderMeta, checkWalkability, points, update | khớp |
| T2 → T3A | build trong Node test cần canvas cho texture (kit dùng document.createElement) | XUNG ĐỘT → R4 |
| T3 → T3A | loadPiece với import tương đối `./_lib/umt-kit.js` | ổn (trình duyệt + file URL) |
| T3A ↔ T9 | T3A Step 4 yêu cầu mở room-preview, nhưng preview làm ở T9 | XUNG ĐỘT thứ tự → R6 |
| T4 → T7, T16 | vị trí phòng trong layout seed dựa vào khung tầng chưa tồn tại lúc T4 | XUNG ĐỘT → R5 |
| T4 → T14, T15 | site.floors 1,2,3,9; status open/soon (bỏ pano) | khớp |
| T5 → T6, T13 | validateFloor({walkable, shellObstacles, rooms:[{id,meta,x,z,rot}], connections}) | khớp |
| T6 → T7, T8, T15 | segments, frames, points, updaters, anchors (đã nhân shellScale), elevators | khớp |
| T7 → T8, T12, T15 | khung `s1`…, anchors entrance/hall/elevator | khớp |
| T10 → T11–T14, T17 | API 7.2 + /api/session, /api/password, GET /api/layout/draft; /api/rooms bỏ file `_*` | khớp; `_lib/` là thư mục → cũng bỏ |
| T13 ↔ T14 | cùng bản nháp {site, layout} | khớp |
| T1 (tự thân) | vitest.config exclude tests/contract **và** script test:contract chạy tests/contract → bị exclude chặn | XUNG ĐỘT → R3 |
| T1 Step 1 | git init + snapshot commit | controller đã làm → R1 |
| T2..T17 (tự thân) | test ↔ code ↔ file tạo/sửa | không thấy mâu thuẫn khác |

## Rulings (pre-flight)

- R1 Ruling: Controller đã `git init`, commit snapshot `12b461d` trên `main` và tạo nhánh `feat/tour-da-tang`; implementer Task 1 bỏ phần git init/snapshot, chỉ làm phần còn lại và commit — vì cần git trước khi chạy script SDD — sai thì: không mất gì (lịch sử vẫn đúng).
- R2 Ruling: Làm trên nhánh `feat/tour-da-tang` ngay trong thư mục dự án, không tạo git worktree — vì node_modules, ảnh pano (28 MB) và GLB nằm sẵn tại chỗ, worktree phải cài lại và người đặt hàng đang mở dự án trong VS Code — sai thì: các sửa tay của người đặt hàng trong lúc chạy có thể lẫn vào commit (kiểm `git status` trước mỗi task).
- R3 Ruling: `vitest.config.mjs` KHÔNG exclude `tests/contract`; test hợp đồng tự bỏ qua bằng `describe.skipIf(!process.env.API_BASE)` (đã có ở T10) — vì exclude trong config chặn luôn `vitest run tests/contract` — sai thì: không đáng kể.
- R4 Ruling: `createRoomCtx(THREE)` (T2) cung cấp thêm `ctx.createCanvas(w, h)`: trình duyệt dùng `document.createElement('canvas')`, Node (test) trả canvas giả có `getContext('2d')` là đối tượng no-op; `_sample.js`, `umt-kit.js`, các phòng tách (T3A) và khung tầng phải dùng `ctx.createCanvas`, không gọi `document` trực tiếp. T2 cập nhật thêm 1 dòng trong `prompts/GEMINI_PROMPT_PHONG_TANG_1.md` (mục 6) hướng dẫn dùng `ctx.createCanvas` — vì test Node phải dựng được phòng có texture canvas — sai thì: phòng Gemini dùng `document` vẫn chạy trong trình duyệt, chỉ không test được trong Node.
- R5 Ruling: Vị trí phòng trong `storage-seed/data/layout.json` ở T4 là tạm; T7 sở hữu việc chỉnh vị trí tầng 1, T16 chỉnh tầng 3 và 9, sao cho test của chính task đó (validateFloor không OUTSIDE/OVERLAP) qua — vì khung tầng chưa tồn tại lúc T4 — sai thì: phải chỉnh lại seed, không ảnh hưởng dữ liệu admin.
- R6 Ruling: T3A không mở room-preview (chưa có); T9 thêm vào kịch bản smoke `preview` việc mở `?id=atrium` và `?id=onehub` (phòng tách từ HTML) kiểm "0 lỗi" — vì preview chỉ có từ T9 — sai thì: lỗi hiển thị của phòng tách được phát hiện muộn hơn một chút.

## Progress
Task 1: dispatched (BASE 12b461d, implementer sonnet)
Task 1: implementer DONE b308772; review dispatched (sonnet)
Task 1: ⚠️ checked by controller — package-lock rewrite: `npm ls` shows next/three/react/gsap at expected versions; test evidence in report accepted.
Task 1: minor (deferred): no concave-polygon test for polygonContainsRect crossing branch
Task 1: minor (deferred): no rotated rectGap / corner-touch test
Task 1: minor (deferred): rectCorners(b) recomputed inside rectGap loop
Task 1: minor (deferred): zero/negative w,d unguarded (callers validate)
Task 1: Ruling: polygonContainsRect boundary instability (rect flush on polygon edge → arbitrary) is load-bearing for Task 5 OUTSIDE check (rooms flush against walls) — carry to Task 5 dispatch: Task 5 implementer makes on-edge points count as inside (EPS 1e-6) with a test — cost if wrong: flush rooms flagged OUTSIDE randomly.
Task 1: complete (commits 12b461d..b308772, review clean)
Task 2: dispatched (BASE b308772, implementer opus)
Task 2: implementer DONE_WITH_CONCERNS 83b20d6
Task 2: Ruling: checkWalkability requires every target reachable from EVERY door (stricter than "at least one") — accepted: a room fully connected from each door matches the "đi lại thoải mái" anti-goal — cost if wrong: extracted rooms (3A) need more careful door/furniture placement.
Task 2: Ruling: wall frames need meta.size, shells have none — carry to Task 7: extend frameLocal so a frame with explicit numeric x,z (and optional rot,y) is used as-is for any kind (shell frames use this form) — cost if wrong: shell lobby frames can't be placed.
Task 2: note: ids restricted to [A-Za-z0-9_-]; walls drawn inward from outline (inner face 0.2 m), frames 0.25 m in, collision wallSegments on outline — carry to 3A/8.
Task 2: review → Needs fixes (Important: shared toon cache mutable; plan-mandated: minWalkway 1.5 never enforced)
Task 2: Ruling: minWalkway — checkWalkability keeps hard errors at radius 0.42 and adds a warnings-only second pass at radius LIMITS.minWalkway/2 (0.75) returning `warnings` ("Lối đi tới <x> <id> hẹp hơn 1.5 m") — spec says lối đi ≥1.5 m but extracted Gemini rooms would all fail as hard errors — cost if wrong: narrow aisles only warned, not blocked.
Task 2: Ruling: wall convention = walls CENTERED on the outline (as the prompt text reads: "Tường 'N' nằm ở z = −D/2 … dày 0.2 m"); frames inset to just in front of the inner face (0.1 + 0.02 m); _sample and placeholder rebuilt centered — matches what Gemini will write and makes wallSegments (on outline) agree with visual walls at jambs — cost if wrong: frames 0.1 m off on rooms that build walls inward.
Task 2: Ruling: include Minor 1 (toon cache key via THREE.Color hex) in fix round — same function as the Important fix, wrong colours otherwise.
Task 2: minor (deferred): untested messages "(từ cửa …)" and "Cửa <id> bị chắn ngay lối vào"
Task 2: minor (deferred): standee test does not model standee collider
Task 2: minor (deferred): wallPoint/FACING_ROT duplicated in placeholder.js, pointSegDist duplicated from rect.js
Task 2: minor (deferred): validateBuild duck-typed group w/o traverse throws; checkWalkability assumes validateMeta passed; zero doors → no errors; NaN door width in wallIntervals
Task 2: minor (deferred): invalid size cascades "khung tường cần meta.size"; placeholder sign fallback may overlap; spawn tolerance 0.3 m
Task 2: fix round 1/5 (4 addressed, 0 open; commits 83b20d6..23059e3)
Task 2: minor (deferred): validateMeta keeps doors/frames WALL_T from wall ends (slightly strict with centred walls)
Task 2: complete (commits b308772..23059e3, review clean)
Task 3: dispatched (BASE 23059e3, implementer sonnet)
Task 3: implementer DONE 0473958; review dispatched (sonnet)
Task 3: ⚠️ webpackIgnore under Next.js unverified in tests — controller: verified later by Task 7/9 smoke (browser loads /rooms/*.js)
Task 3: minor (deferred): buildPlaceholder not wrapped in try/catch; pid undefined when no id; warnings array by reference
Task 3: complete (commits 23059e3..0473958, review clean)
Task 3A: Ruling: split into 3 sequential dispatches (3A-1 kit + atrium, lobby1, onehub · 3A-2 admissions, coffee1, library · 3A-3 libhall, winlab, imac, studio, auditorium), each with its own review — source is ~6000 lines of Gemini code, one context cannot hold all 11 rooms — cost if wrong: 3× review overhead.
Task 3A: part 1 dispatched (BASE 0473958, implementer opus; scope kit + atrium, lobby1, onehub)
Task 3A: part 1 implementer DONE_WITH_CONCERNS 316c623 (atrium warning narrow path to atr-coffee-link; onehub needs rotation to connect lobby1.hub(S) ↔ onehub.main(E) — fine, editor rotates)
Task 3A: Ruling: texture helpers needed by more than one room move into umt-kit.js in parts 2/3 (no copy-paste between room files) — DRY across 11 rooms — cost if wrong: none.
Task 3A: part 1 review → Needs fixes (Important: lobby1 core collider 2.6 square vs r 1.45 cylinder)
Task 3A: Ruling: fold part-1 minors 1,2,3,5 into fix round (floating hub-door handles/bows, easel leg through glass, buildWalls test compares endpoints, `??` for outlineOpacity) and minor 4: atrium atr-coffee-link standZ → about −2.5 to clear the 1.5 m warning — cheap, same files, kit test protects 8 later rooms; anti-goal "phòng chật" — cost if wrong: standPos 0.7 m off the source.
Task 3A: part 1 fix round 1/5 (6 addressed, 0 open; commits 316c623..42a074b)
Task 3A: part 1 complete (commits 0473958..42a074b, review clean)
Task 3A: part 2 dispatched (BASE 42a074b, implementer opus; admissions, coffee1, library)
User instruction (05/11): STOP after Task 3A complete (parts 2 and 3 reviewed); resume Task 4 next day on request.
Task 3A: part 2 implementer interrupted by API rate limit (05/11) with uncommitted work (admissions, coffee1, library; extracted tests 40/40 on 09/11); resumed same agent on 09/11 after user said 'làm tiếp'.
Task 3A: part 2 implementer DONE_WITH_CONCERNS e0c7b93 (88/88); review dispatched (opus)
Task 3A: part 2 ⚠️ rendering unverified — controller: Task 9 smoke/preview covers
Task 3A: part 2 minor (deferred): coffee1 f5 hidden partly by standee at x=4.85; f4 straddles fluted/grey boundary; admissions door plant closes a dead strip; adm-bear-tree stand 4.4 m from tree — check in Task 9 preview
Task 3A: part 2 complete (commits 42a074b..e0c7b93, review clean)
Task 3A: part 3 dispatched (BASE e0c7b93, implementer opus; libhall, winlab, imac, studio, auditorium)
Task 3A: part 3 implementer DONE 6d8c434 (118/118); review dispatched (opus)
Task 3A: part 3 ⚠️ rendering unverified — controller: Task 9 smoke/preview covers
Task 3A: Ruling: lh-sailboat-shelves desc "#002D74"→"#1E376C" accepted as the one exception to verbatim point text — brief's colour rule forbids the string and the sail is rendered in palette navy — cost if wrong: one hex in a description differs from Gemini's text.
Task 3A: part 3 minor (deferred): libhall study desk top no legs; winlab chair box pierces desk 0.13 m; libhall ceiling could use kit.createCeiling; `add` closure repeated across 9 rooms; auditorium stage solid (flat-floor contract); some point texts describe things the source never built (libhall 4 chairs, auditorium 8 rows/booth, studio octabox)
Task 3A: part 3 complete (commits e0c7b93..6d8c434, review clean)
Task 3A: complete (commits 0473958..6d8c434)
User said "làm tiếp" (09/11) → continue from Task 4 per plan.
Task 4: dispatched (BASE 6d8c434, implementer sonnet)
Task 4: implementer DONE 8a69bd0 (131/131); review dispatched (sonnet)
Task 4: review → Needs fixes (Important: __proto__ keys in copy loops; lone surrogate after truncation)
Task 4: ⚠️ seed JSON import under Next build — controller: verified when Task 7 builds and smokes the app
Task 4: minor (deferred): wrapRot redundant %; duplicate floor/room ids not deduped; startFloor not checked; no non-seed idempotence test
Task 4: fix round 1/5 (2 addressed, 0 open; commits 8a69bd0..f4e430c)
Task 4: minor (deferred): no direct test of 2000-char achievement truncation
Task 4: complete (commits 6d8c434..f4e430c, review clean)
Task 5: dispatched (BASE f4e430c, implementer sonnet; carries Task 1 ruling on polygonContainsRect boundary)
Task 5: implementer DONE d799139 (148/148); review dispatched (sonnet)
Task 5: minor (deferred): door.width not validated in validMeta (NaN zone → false DOOR_BLOCKED); shellObstacles not validated; obstacle list rebuilt per room; corner-to-corner concave edge degenerate; "1.5" with dot in message; 'shell' dedupe key vs room id "shell"
Task 5: complete (commits f4e430c..d799139, review clean)
Task 6: Ruling: shell wall collision = edges of scaled meta.walkable (union polygon) plus shell colliders; no extra `segments` field — keeps contract small — cost if wrong: interior shell walls must be expressed as colliders.
Task 6: Ruling: missingRooms = layout id with no piece, or placeholder whose first error starts "Không tải được" (import failed); other placeholders are "lỗi khuôn" for Task 13 — cost if wrong: label wording only.
Task 6: dispatched (BASE d799139, implementer sonnet)
Task 6: implementer DONE cff7196 (153/153); review dispatched (sonnet)
Task 6: minor (deferred): no test for collider own rot / 45° room / placeholder walls in segments; collectFrames toWorldPos param redundant
Task 6: complete (commits d799139..cff7196, review clean)
Task 7: Ruling: Tuyển sinh (`admissions`, 14×12) is placed in the south annex EAST of the elevator and `sanh3` WEST of it, per "thang máy nằm bên trái phòng Tuyển sinh" read as plan-west — cost if wrong: admin drags rooms; elevator position is in shell.js.
Task 7: dispatched (BASE cff7196, implementer opus; carries Task 2 ruling frameLocal explicit x,z; R5 seed positions; verifies ⚠️ webpackIgnore + seed JSON under Next build)
Task 7: implementer DONE d6f11dc, 03aa9ab (160/160, smoke floor1 OK); ⚠️ webpackIgnore + seed JSON confirmed in browser; review dispatched (opus)
Task 7: review → Approved by reviewer but 2 Important (pano_* refs in visitor text; camera above ceilings)
Task 7: Ruling: strip internal "(pano_…/thumb_…)" references from all point tag/title/desc in public/rooms/*.js at the data level, enforced by a test — second accepted exception to verbatim point text; these are file names, not content — cost if wrong: none visible.
Task 7: Ruling: dollhouse cutaway — one THREE.Plane (normal 0,-1,0) applied via material.clippingPlanes to every material inside assembly.group (renderer.localClippingEnabled), cutting at y=3.2 m while camera.y>3.2, disabled when the camera is lower (zoomed in under ceiling); sprites/player/sky/trees untouched — default third-person view needs ceilings gone, per-room ceiling tagging would touch 11 reviewed rooms — cost if wrong: decor above 3.2 m (top of atrium banners, oval ceiling) not visible in the default view.
Task 7: Ruling: fold minor "E prompt measured from orb" into fix: measure from stand point (cf-curved-bar's prompt never appears otherwise).
Task 7: minor (deferred): floorId change reuses saved coords → carry to Task 15; saved x/z not validated; validators r=0.42 vs game 0.60; pxPerMeter vs 40/shellScale; orb hits ignore occlusion; hit meshes still draw; label creation hitch; no retry button; no committed door-connectivity test; unused anchor-node branch
Task 7: fix round 1 implementer interrupted by API rate limit; resuming same agent after user said 'tiếp tục'.
Task 7: fix round 1/5 (3 addressed, 0 open; commits 03aa9ab..2e15e6b)
Task 7: minor (deferred): clipped columns show open caps (flat disc) at 3.2 m; clipped geometry still casts shadows; labels very large with low camera close by; walking through doors only simulated
Task 7: complete (commits cff7196..2e15e6b, review clean)
Task 8: Ruling: the sample image with "<script>" title is NOT placed in storage-seed (seed ships to visitors); the smoke scenario `exhibit` injects it with Puppeteer request interception on /data/*.json and /uploads/* — plan said seed, which would publish a fake award — cost if wrong: none.
Task 8: dispatched (BASE 2e15e6b, implementer sonnet)
Task 8: implementer DONE_WITH_CONCERNS 6b71109 (187/187, smoke exhibit OK); review dispatched (sonnet)
Task 8: review → Approved, 1 Important (E prompt offers frames through thin walls)
Task 8: minor (deferred): failed level never retried in session; panel always uses -1600 URL; replaced shared materials not disposed by traverse teardown; plate.clippingPlanes overwritten per frame; nearFrame reads ref during render; frame click not in smoke
Task 8: fix round 1/5 (1 addressed, 0 open; commits 6b71109..4e4b3ea)
Task 8: minor (deferred): click-through-wall on frames; no rotated-room test for isInFront
Task 8: complete (commits 2e15e6b..4e4b3ea, review clean)
Task 9: dispatched (BASE 4e4b3ea, implementer sonnet; R6: smoke also opens ?id=atrium and ?id=onehub)
Task 9: implementer DONE c9d2200 (190/190, smoke preview OK for all 11 rooms)
Task 9: review → Approved, no Important
Task 9: Ruling: controller-found visible defect (info-point labels near the camera cover the screen, seen in preview-winlab.png; also flagged minor in Task 7) goes through a fix round now, plus removing the smoke's mascot.glb 404 exclusion (file exists) — visitors would see it on every room — cost if wrong: small extra round.
Task 9: minor (deferred): text-warning tone class unverified visually; buildReport exception reports placeholder line; forceContextLoss not called on remount
User instruction: PAUSE after Task 10 is complete (reviewed). Do not start Task 11 until the user says so.
Task 9: fix round 1/5 (2 addressed, 0 open; commits c9d2200..b036562)
Task 9: complete (commits 4e4b3ea..b036562, review clean)
Task 10: Ruling: login limiter key = x-real-ip ?? last x-forwarded-for entry ?? 'direct', plus a global cap of 20 failures per 15 min — route handlers have no socket IP and the first XFF entries are spoofable — cost if wrong: a brute-forcer can lock the admin out for 15 min.
Task 10: Ruling: /uploads serves bytes with the content-type sniffed from the file (names stay -1600.webp/-512.webp) — plan accepts PNG/JPEG uploads but mandates .webp names — cost if wrong: none.
Task 10: dispatched (BASE b036562, implementer opus)
Task 10: implementer DONE_WITH_CONCERNS 663a390, 23462bc (230 pass, contract 39/39); review dispatched (opus)
Task 10: minor (deferred, PRIORITY before deploy): room id / floor shell not constrained server-side (layout/draft route, schema.js) — a room id like ../uploads/x flows into import('/rooms/'+id+'.js'); require ^[A-Za-z0-9_-]+$ on PUT /api/layout/draft
Task 10: minor (deferred, PRIORITY before Task 13 publish UI): publish not atomic across site + layout (write layout first, restore on failure); publish does not detect stale draft (optional revision → 409)
Task 10: minor (deferred): upload title/credit no practical limit; auth.json default perms + auth backups keep old hashes (use 0600, skip backups); backup pruning before write and no busy-retry on rm; burst writes push backup timestamps into future; limiter spoofable without a proxy (ruled)
Task 10: ⚠️ behaviour behind the real production proxy and Linux permissions unverified — controller: Task 17 / deploy
Task 10: complete (commits b036562..23462bc, review clean)
PAUSED per user instruction after Task 10 (project frozen ~1 month). Resume at Task 11. Do first: the two PRIORITY minors above (small fix dispatch + review), and carry to Task 15: floorId change reuses saved coords (Task 7 minor).
User instruction (10/11): do the next 2 tasks (11, 12) then STOP. Before Task 11: the 2 PRIORITY Task 10 minors as a fix round.
Task 10-hardening: dispatched (BASE b7c67c2, resume Task 10 implementer)
Task 10-hardening: implementer DONE c41f33b (243 pass, contract 42/42); re-review dispatched
Task 10-hardening: fix round (2 addressed, 0 open; commits b7c67c2..c41f33b) — PRIORITY minors closed
Task 11: Ruling: a file the browser cannot decode (not-image.jpg) shows the same Vietnamese "không phải ảnh" error client-side and is never uploaded; server 415 path stays covered by the contract tests — client must decode to resize, so the server can't be reached with it from the UI — cost if wrong: none.
Task 11: dispatched (BASE c41f33b, implementer sonnet)
Task 11: implementer DONE 6f862db (249 pass, smoke admin-images OK); review dispatched (sonnet)
Task 11: review → Approved, 1 Important (unsaved edits silently lost when switching tile/close/delete)
Task 11: minor (deferred): exhibits read once (usage may go stale); no pixel cap on decode; EXIF orientation not explicitly requested/tested; failed upload rows never cleared; dialog has no focus trap/restore; drop accepts non-images (fail at decode)
Task 11: fix round 1/5 (1 addressed, 0 open; commits 6f862db..5bca630)
Task 11: minor (deferred): smoke doesn't cover Save-then-switch no dialog; ConfirmDialog busy label delete-specific; beforeunload not guarded
Task 11: complete (commits c41f33b..5bca630, review clean)
Task 12: dispatched (BASE 5bca630, implementer sonnet)
Task 12: implementer DONE ce4bfc3 (256 pass, smoke assign OK); review dispatched (sonnet)
User instruction: also run Task 13, then STOP (after Task 12 review passes); listed remaining tasks to user.
Task 12: review → Approved, 2 Important (invisible keyboard focus on SVG frames; plan squares < 44 px, numbers crowded)
Task 12: Ruling: fold minor 1 (false dirty from empty {piece:{}} after assign+Gỡ) into the fix — same state code, causes needless prompts — cost: none.
Task 12: minor (deferred): preview click moves crop fraction rather than selecting a feature; orphan frame entries kept silently
Task 12: fix round 1/5 (2 addressed, 1 open — overlapping hit rects select the wrong neighbour; commits ce4bfc3..a2cd771)
Task 12: fix round 2/5 (1 addressed, 0 open; commits a2cd771..0d93558)
Task 12: complete (commits 5bca630..0d93558, review clean)
Task 13: Ruling: plan fields get defined semantics: pxPerMeter = natural image px per world metre, offsetX/offsetZ = world position of the image's top-left, rotation in degrees, plus imageW/imageH (natural size) added to normalizeLayout; floor-1 seed becomes imageW 1600, imageH 1590, pxPerMeter 22.82, offsetX -37.12, offsetZ -35.29 (derived from the map formula already used by the tour); CampusWorld map pins convert with this — seed had offset 0 with an undefined meaning and the editor must overlay the sa bàn exactly — cost if wrong: overlay/pins off by a small amount until recalibrated in the editor.
Task 13: dispatched (BASE 0d93558, implementer opus)
Task 13: implementer DONE 8453ced, ee1e2ee (291 pass, smoke layout+floor1 OK); review dispatched (opus)
Task 13: review → Approved, no Important
Task 13: minor (deferred): ?floor=constructor reaches layout.floors inherited name → use Object.hasOwn at CampusWorld3D.jsx:318 (carry to Task 15); jiggle drag pushes a history entry; stale `sel` after undo; "Vừa khung" fits only rooms at mount; selected room can render under later rooms; floor with no shell still offers "Xem thử 3D"
Task 13: carry to Task 14: plan.image is used directly as href, so upload must store a URL (or resolve the id) and write imageW/imageH plus a sensible starting pxPerMeter (default 1 makes the image exceed the 400 m max view)
Task 13: complete (commits 0d93558..ee1e2ee, review clean)
PAUSED per user instruction after Task 13. Resume at Task 14.
User said (11/11): continue, do the next 2 tasks (14, 15) then STOP.
Ruling: uncommitted hand-made character-picker feature (CampusWorld3D.jsx, tourData characters[], lib/world/characters.js, smoke `character`, 2 FBX) committed as its own commit d2c5752 before Task 14; model/ source assets left untracked — Task 15 rewrites CampusWorld3D.jsx and would otherwise mix or clobber it; npm test 304 pass before commit — cost if wrong: one local commit to reset/amend.
Task 14: dispatched (BASE d2c5752, implementer sonnet)
Task 14: Ruling: plan.image stores the usable URL of the uploaded sa bàn (the -1600 variant served under /uploads), not the bare id, plus imageW/imageH from the uploaded image and a starting pxPerMeter = imageW / 80 (image spans ~80 m), offsetX/offsetZ centring it on the origin — plan says "lưu id ảnh", Task 13 renders plan.image as href (carry line) — cost if wrong: a later migration from URL to id.
Task 14: Ruling: only floor-1 shell exists before Task 16; a new floor defaults to shell '3' (the rectangular-lobby shell Task 16 creates) and FloorSettings marks a chosen shell missing from listPieces().shells as "thiếu file khung" instead of hiding it — plan wording "kiểu tầng 3" — cost if wrong: one default value.
Task 14: note: "Đổi mật khẩu" (PasswordForm in AdminApp) already exists from Task 11 — only verify, do not rebuild.
Task 15: Ruling (pre-dispatch): plan order defect — T15 smoke `elevator` needs shells for floors 2/3/9 that T16 creates (T16 consumes T15). T15 smoke serves a test-only rectangular hall shell fixture (tests/fixtures/, elevator at floor-1 plan position ×1.75) for /floors/{2,3,9}/shell.js via Puppeteer request interception ONLY when the real file 404s on disk; it checks floor change, standing in cabin, and the 404 failure path (Review Focus 3). The "see libhall/winlab/imac/studio on 3, auditorium on 9" checks move to T16, which adds them to the `elevator` smoke once real shells exist — cost if wrong: room visibility on 3/9 checked one task later.
Task 14: implementer DONE_WITH_CONCERNS b3e0686 (304 pass, smoke floors OK; concern: restoring a site/layout backup leaves the draft stale so next publish overwrites it); review dispatched (sonnet)
Task 14: review → Needs fixes (Important: restoring site/layout backup leaves draft stale → next publish silently overwrites the restore)
Task 14: Ruling: restore of site or layout also replaces the matching part of the draft (server-side in the restore route, keeping the draft revision protocol), so screens reload restored values — recovery feature must not be undone by the next publish — cost if wrong: unpublished draft edits are dropped on restore (dialog says so).
Task 14: Ruling: fold minors stale-closure in uploadPlan (functional setDoc) and trace/explain the smoke 404 into the fix round; resolve the 2 ⚠️ items (upload w/h match the stored -1600 variant; store backs up current file before restore) — same code, cheap — cost: none.
Task 14: minor (deferred): orphaned sa bàn uploads when change discarded; scale error prints "0.5" vs label "0,5"; restore confirm styled btnDanger; no unit tests for scaleError/plan geometry; FloorSettings 286 lines
Task 14: fix round 1/5 (5 addressed, 0 open; commits b3e0686..52db4e0)
Task 14: minor (deferred): restore succeeds but draft write fails → throws with draft stale (retry redoes both); restored content carries old `revision` field into draft.site/draft.layout
Task 14: complete (commits d2c5752..52db4e0, review clean)
Task 15: dispatched (BASE 52db4e0, implementer opus)
Task 15: carries Task 7 minor (floor change must not reuse saved coords: apply saved state only when floorId matches) and Task 13 minor (Object.hasOwn for floor-id lookups); 'soon' floors not selectable.
Task 15: implementer DONE 429f804 (323 pass; smoke elevator, floor1, character, exhibit, preview, layout OK; added mute button; removed floor-1 placeholder elevator box from shell.js); review dispatched (opus)
Task 15: review → Needs fixes (Important: cabin door 2.1 m high < 2.6 m constraint; stalled floor load leaves player frozen in cabin forever)
Task 15: Ruling: fold minors 1 (mount new floor before unmounting old, in try/catch → failed()), 2 (pin open at exactly 0.8 s), 5 (log err.message) into the fix round, and resolve ⚠️ cabin fits inside floor-1 walls at ELEVATOR_PX ×1.75 — minor 1 is the same strand-the-player path as Important 2 — cost: none.
Task 15: minor (deferred): arrival always uses cabins[0]; smoke flag fail2 drives two scenarios; text-white instead of text-primary-foreground on new active buttons; CampusWorld3D 1279 lines (floor lifecycle could move to lib/world); data refetch per trip; smoke order affects results (layout smoke publishes overlap into shared temp storage)
Task 15: fix round 1/5 (6 addressed, 0 open; commits 429f804..277d786)
Task 15: minor (deferred): a loadFloor that resolves after the timeout is discarded without disposeTree (JS-heap only); build-failure-on-arrive path has no integration test
Task 15: complete (commits 52db4e0..277d786, review clean)
PAUSED per user instruction after Task 15. Resume at Task 16 (Task 16 must also add the floor-3/9 room checks to the `elevator` smoke — see Task 15 pre-dispatch ruling).
User instruction (11/11): do Task 16 from the new drawings public/panos/lau_2.jpg and lau_9.jpg; "bỏ hết bàn ghế ra, thêm các khung ảnh vào". Answers: Lầu 2 = remove partitions, one big hall; Lầu 9 = keep the hội trường, visitors can choose a seat and sit to watch the big screen like a cinema.
Task 16: Ruling: user instructions recorded in task-16-amendments.md override the plan text for Task 16 (real drawing sizes at shellScale 1 replace 60×60 m; elevator on 2/3/9 at the drawn east core, coinciding across 2/3/9, instead of floor-1 position ×1.75; floor 3 reuses the floor-2 building with a 4 m corridor since no drawing; floor 9 keeps the reviewed auditorium.js placed in the Hội trường area; new seat-sitting feature via meta.seats; LED screen becomes frame `screen`) — user gave explicit direction — cost if wrong: floor-1 ↔ upper-floor elevator positions differ on the map.
Task 16: Ruling: split into 16a (floors 2 + 3, shared building module, GEMINI_PROMPT_TANG_2, smoke floor2) and 16b (floor 9 + seats feature + elevator smoke room checks), each with its own review — too much for one context — cost: one extra review.
Task 16: part a dispatched (BASE b6480dc, implementer opus)
Task 16: part a implementer DONE 506a8a3 (345 pass; smoke floor2, elevator, floor1 OK; calibration 22.43 px/m; removed hall's east corridor wall; colliders keep rot in assembleFloor+LayoutEditor; live storage/ on 3011 still has old floor-3 positions — user must restore from seed); review dispatched (opus)
Task 16: part a review → Approved, no Important
Task 16: part a minor (deferred): smoke hall/eye-level shots framed on core wall; floor-3 dead slits libhall–core 0.24 m, studio–railing 0.71 m; negative frame/collider rot values (contract accepts)
Task 16: Ruling: carry part-a minors 1 (floor-2 shell comment chamfer coords vs code — file is Gemini reference), 2 (textTexture/standee instancing duplication with building.js) and 3 (floors 2/3 elevator coincidence asserted twice — keep one place when adding 9) into part b, which touches the same building module — cheap, avoids duplicating the pattern a third time — cost: none.
Task 16: part a complete (commits b6480dc..506a8a3, review clean)
Task 16: part b dispatched (BASE 506a8a3, implementer opus)
Task 16: part b implementer interrupted by API rate limit (uncommitted work in tree); resumed same agent after user said 'tiếp tục'.
Task 16: part b implementer DONE 6f783b9 (369 pass; smokes elevator, floor2, floor1, exhibit, preview, floors, layout OK; seated camera 2.0° off screen centre)
Task 16: Ruling: accept optional frame standX/standZ viewing spot in the contract (same pattern as points) so the `screen` frame's view spot is in the audience, not on the stage; and optional seat y/standX/standZ — needed for tiered seats and the screen frame — cost if wrong: a slightly larger contract.
Task 16: note: layout and floors smokes had been failing since 506a8a3 (floor 2 now has a shell); fixed in 6f783b9 by simulating a missing shell. Auditorium main door moved S→W to face the Sảnh lớn after 90° rotation.
Task 16: part b review dispatched (opus)
Task 16: part b review → Needs fixes (Important: frame standX/standZ validated but unused at runtime → screen frame never offers E; character picker while seated broken (no character, Esc stands up instead of closing); `character` smoke not run after camera restructure)
Task 16: Ruling: fold part-b minors 1 (stand-spot test collider margin 0.42 → 0.6 runtime value), 5 (floor-9 ceiling gap strip in front of auditorium door, visible), 6 (stale seated after failed reload) into the fix round, and have the implementer verify ⚠️ floor-9 outline vs lau_9 (reuses floor-2 outline) and the hard-coded north GATE against the drawing — visible defects/same code — cost: none.
Task 16: part b minor (deferred): shell meta seats validated but silently dropped; floors smoke interceptor lacks try/catch; prompt button class string copied 4× in CampusWorld3D
Task 16: note: part a's "D green" claim was false (layout/floors smokes red at 506a8a3), repaired in 6f783b9 without weakening them.
Task 16: part b fix round 1/5 (7 addressed, 0 open; commits 6f783b9..7e603b8)
Task 16: part b minor (deferred): Sảnh ceiling edge SANH_SOUTH_Z −7.8 hard-coded from seed auditorium placement (moving the room leaves a gap/overlap); screen vs aud-led prompt switches as you walk toward the stage
Task 16: part b complete (commits 506a8a3..7e603b8, review clean)
Task 16: complete (commits b6480dc..7e603b8)
PAUSED after Task 16 (user asked only for Task 16). Next: Task 17 (needs user's hosting decision PHP/cPanel vs VPS/Node), then final whole-branch review. User must restore floors 2, 3, 9 from the seed in live storage/ (port 3011).
User report (11/11): (1) ceiling sometimes cut, sometimes not (auditorium 6 m tall cut at 3.2 m when camera > 3.2 → LED/truss cut, sky visible); (2) studio has no entrance — cause: live storage/data/layout.json is the stale pre-Task-16 seed copy (studio rot 0 at z 12 → door S faces railing); user asked to arrange doors so rooms can be entered; (3) how to enter admin (no auth.json and no ADMIN_PASSWORD set).
Ruling: cutaway height per piece = that piece's own height (room meta.size.h, shell height) minus a small margin, applied only while camera.y is above it — replaces the global 3.2 m cut (Task 7 ruling) so tall rooms keep their screen/truss; plus a seed test that every room door on every floor is reachable from the elevator (and floor-1 entrance) — cost if wrong: low rooms seen from a camera just above 3 m still show a ceiling until camera clears it.
Fix "cutaway+doors" dispatched (BASE 7e603b8, implementer opus)
User request (11/11): add a first-person view ("góc nhìn thứ 3 này xấu quá"). Ruling: toggle button next to mute/character + key V, choice remembered (localStorage, try/catch); first-person camera at ~1.6 m eye height, own character hidden, drag (mouse/touch) to look with pitch, WASD/joystick move along view yaw, no cutaway in first person; seats/elevator/E prompts/map unchanged; default stays third-person (character picker needs it) — cost if wrong: user wants first-person default (one constant). Queued after the cutaway+doors fix (same file CampusWorld3D.jsx — never parallel).
Note: controller created .env.local (ADMIN_PASSWORD=admin, dev only) and added `.env*.local` to .gitignore at user's request for passwordless-dev admin access.
Fix cutaway+doors: implementer DONE_WITH_CONCERNS 15d9421 (393 pass; CUT_MARGIN 0.25; added camera sight-line pull-in; seed doors already correct; rooms built with own ctx; live storage also has layout.draft.json); review dispatched (opus)
Fix cutaway+doors: review → Needs fixes (Important: camera sight-line rule parks the camera just above a cut wall — coffee1 screenshot ~40% wall slab; near-wall check skipped when cut within 0.5 m below camera)
Ruling: fold minors 1 (camera dip to overhead on every door crossing), 3 (sight line ignores shell walls now 4.25 m) and 6 (floating wall stub/fragments in front of studio door) into the fix; and investigate ⚠️ why the user saw "studio chưa có lối vào" by rendering a COPY of the user's live layout in temp storage (read-only on storage/) — the user's complaint must be explained, not just "refresh from seed" — cost: none.
Fix cutaway+doors: minor (deferred): cameraFits uses target camY vs lerped camera y; rule applied in picking view (report claim wrong); exhibits pairs keyed by array identity; CUT_MARGIN 0.025 m from truss top
Fix cutaway+doors: fix round 1/5 (5 addressed, 0 open; commits b2f0c50..0627580)
Fix cutaway+doors: minor (deferred): shell columns/cores ignored by camera (can briefly hide player); VIEW_KEEP tuning; outline hairlines on cut objects; solidify mutates side on shared-in-piece materials; door-crossing camera only unit-tested
Fix cutaway+doors: complete (commits 7e603b8..0627580, review clean). Studio complaint = stale live storage (rev 1 door past south railing; admin revs 2–4 put libhall outside floor) → user refreshes from seed.
First-person view: dispatched (BASE 0627580, implementer opus)
Infra (11/11): Ruling: per-server distDir (.next prod, .next-dev for next dev, .next-test via npm run dev:test on 3130) + npm start auto-builds when BUILD_ID missing or sources newer — test dev servers were overwriting the user's production .next — cost if wrong: one extra build dir on disk. Committed by controller at user request ('sửa triệt để').
First-person view: implementer DONE 0f8ba6c (419 pass; smokes firstperson, floor1, exhibit, character, elevator OK via dev:test; added near-eye glow fade; reports floor-2 east service-core gap open to outside, visible in first person); review dispatched (opus)
First-person: Ruling: controller-found visible defect — floor-2 (shared building, also floors 3/9?) east service-core gap opens straight to the outside (smoke-out/firstperson-floor2-hall.png shows grass/sky) — goes into the first-person fix round (close it per the drawing: wall/glass between the core blocks) — first person makes it obvious to every visitor — cost: small extra work.
First-person: review → Needs fixes (Important: joystick uses e.touches[0] → oldest finger; with a look finger already down the player runs the wrong way)
First-person: Ruling: fold minors 1 (second canvas finger makes view jump — track drag pointerId), 2 (help text stale in first person) and 4 (touch-look smoke) plus the controller-found floor-2 east service-core gap open to outside into the fix round — same input code / visible in first person — cost: none.
First-person: minor (deferred): V toggles while a panel/map is open
First-person: Ruling: floor-1 shell ceiling = auto ceiling built by assembleFloor for shells that opt in (meta.ceilingHeight), polygon = scaled walkable minus each placed room's rotated footprint (holes), part of the shell piece for the cutaway — floor-1 shell is 3.4 m but rooms reach 5.4 m and positions are admin-editable, so a fixed ceiling can't work — cost if wrong: room tops above shell height poke through the roof (only visible from outside/above).
First-person: fix round 1/5 (7 addressed, 0 open — joystick finger, second finger, help text, touch smoke, lobby east closure 2/3/9, floor-3 ceiling, floor-1 auto ceiling; commits 0f8ba6c..ad78710)
First-person: minor (deferred): floor-1 auto ceiling flat olive under hemisphere light (could use buildCeiling light panels); smoke menu check uses `.z-30` (shared with picker) instead of data-testid; room lower than 3.25 m would leave gap at hole edge; auto ceiling degrades (no throw) on overlapping/outside rooms
First-person: complete (commits 0ddba19..ad78710, review clean)
User request (12/11): "tôi muốn chỉnh tường, thêm cửa, thêm/bớt vùng treo ảnh trong phòng"; "xem thông số tốc độ khung hình của website"; "chỉnh sửa khu vực treo ảnh theo phòng, theo vùng có thể tùy ý chỉnh sửa mang đi trái phải trên dưới". User skipped brainstorming questions ("bắt đầu làm đi").
Ruling: two sequential dispatches — (1) FPS/perf overlay; (2) admin room editor storing per-room overrides (doors, frames, per-wall solid/glass + colour) in layout.json, applied to the room's meta before build, validated with the room contract, draft→publish like the layout; shell hall frames editable the same way. Room size, furniture and code stay out of the editor (global constraint: no room code via admin) — cost if wrong: "chỉnh tường" meant something else (e.g. moving/adding partition walls).
Perf overlay: dispatched (BASE 296986d, implementer sonnet)
Perf overlay: implementer DONE f373ed4 (437 pass; smokes perf, floor1, character OK); review dispatched (sonnet)
Perf overlay: review → Approved, no Important
Perf overlay: minor (deferred): savePerfPref inside setState updater; dt spike after floor rebuild (stats.reset on new renderer); ?fps=1 one-frame delay; hang shows last frame's rate
Perf overlay: complete (commits 296986d..f373ed4, review clean)
Room editor: dispatched (BASE f373ed4, implementer opus; brief room-editor-brief.md)
Room editor: implementer interrupted by weekly API limit during step 2 tests; resumed same agent after user said 'tiếp tục'.
Room editor: implementer DONE_WITH_CONCERNS 7435da4..d43ba53 (478 pass, contract 43/43 on fresh server; smokes room-editor, layout, assign, preview OK; checkWalkability made stricter: door blocked by inner collider now reported; room props don't follow moved doors/frames; new mini 3D viewer; no undo); review dispatched (opus)
Room editor: review → Needs fixes (Important: schema normFrame drops wall/offset when x,z present → auditorium `screen` frame invalid after server normalisation; any auditorium frame edit silently discarded in the tour with its door/wall edits)
Room editor: Ruling: fold minors 2 (server numeric range caps), 3+6 (hall/shell edits: run walkability + floor check with draft context so standees can't block doors/elevator; LayoutEditor loadShell honours shellOverrides) and 4 (3D preview shows a visible hint when the unsaved override is invalid) into the fix — same code paths, 3 can block visitors — cost: none.
Room editor: minor (deferred): piece reload + selection cleared after every save
Room editor: fix round 1/5 (4 addressed, 0 open; commits d43ba53..24890dc)
Room editor: minor (deferred): room-code props (door signs, LED mesh) don't follow moved doors/frames; no undo; preview silently drops invalid items (editor still blocks save)
Room editor: complete (commits f373ed4..24890dc, review clean)
