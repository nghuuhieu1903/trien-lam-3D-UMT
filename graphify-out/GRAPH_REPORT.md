# Graph Report - Trienlam  (2026-12-03)

## Corpus Check
- 343 files · ~542,872 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 64 file(s) not represented in the graph (top: .csv 53, (none) 4, .glb 3)

## Summary
- 3360 nodes · 8527 edges · 162 communities (135 shown, 27 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 251 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `867adf2f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- contract.js
- Shadcn Component Installer CLI
- shell1.test.js
- scripts/core.py
- store.js
- Design Catalog Quality Validator
- json
- LayoutEditor.jsx
- roomEdit.js
- Unified Design & Token Guides
- engagement.test.js
- Primitive Color Palette Tokens
- vitest
- TourSettings.jsx
- test_design_system_mode.py
- Standalone 3D Tour HTML Prototype
- roomEdit.js
- DesignSystemGenerator
- Icon, Logo & CIP Generators
- slide_search_core.py
- json
- vitest
- TestSearchDomains
- cip/core.py
- loader.js
- http.js
- Tour360Editor.jsx
- schema.js
- Library & Admissions 360 Panoramas
- viewMode.js
- csv
- UMT Creative Tower Architectural PDF
- Ground Lobby 360 Panoramas (Sanh 1-3)
- UI Styling & Accessibility Guides
- design_system.py
- HTML Design Token Validator
- ctx.js
- Coffee & OneHub 360 Panoramas
- assets.test.js
- test_style_taxonomy.py
- validate.js
- three
- exhibits.js
- CampusWorld3D.jsx
- upload/route.node.js
- building.js
- Design Token Spacing Scale
- TestTailwindConfigGenerator
- api.js
- HTML Slide Deck Generator
- UMT Brand Palette Token Maths
- TestDomainDetection
- frameRecommend.js
- Architectural PBR Surface Textures
- Slide Presentation Guides & Templates
- enclosedCeilings.test.js
- next
- Semantic Theme Color Tokens
- unittest
- umt-kit.js
- FrameAssigner.jsx
- wallOverridesSync.test.js
- Brand Asset Governance & Checklists
- Design Token Typography Scale
- data/[name]/route.node.js
- package.json
- RoomEditor.jsx
- TestWebStackFreshness
- Procedural & GLB Prop Builders
- Campus Floor Blueprints & Site Map
- Font & Icon Catalog Refresh Tests
- buildFrames
- ctx.js
- CSS Hex Brand Compliance Scanner
- Brand Asset Filename & Size Validator
- radius
- build
- roomEdit.test.js
- Starter Design Token Schema Root
- decals.test.js
- input
- start.mjs
- perfStats.js
- roomOverrides.test.js
- CSS Token Extractor & Embedder
- Hardcoded Style Token Scanner
- card
- Floor 1 Ground Shell & Signage
- TailwindConfigGenerator
- build
- Brand Guideline Context Extractor
- Brand Markdown-to-Token Sync
- UmtRoomBridge.cs
- elevator.js
- logo/search.py
- HttpError
- Skill Design Token CSS/Tailwind Compiler
- button
- Motion Duration Design Tokens
- .test_node_check_parses_generated_config
- Project Design Token Compiler
- $type
- End-to-End API Contract Tests
- Banner Design & AI Prompt Guides
- radius
- canvasTexture
- build
- build
- Vanilla Three.js Architecture Guide
- Spatial 3D Web & GSAP Patterns
- lg
- sm
- seats.js
- auditorium.js
- createElevatorMachine
- UMT Official Logos & Screen Assets
- Brand Guidelines Sync Templates
- react
- AdminApp.jsx
- Brand Color Ratio & Logo Rules
- Component Matrix & Slide Decisions
- none
- 16
- 1
- UmtManifest
- 3
- text.js
- 8
- resizeImage.js
- FloorSettings.jsx
- JSConfig Module Path Aliases
- destructive
- destructive-foreground
- muted
- primary-foreground
- ring
- secondary-foreground
- padding-y
- 40m Hall Floor Test Fixture
- Elevator Hall Floor Test Fixture
- Broken Metadata Room Test Fixture
- Throwing Build Room Test Fixture
- Legacy Tour Data Snapshot
- xl
- DESIGN.md — UMT 360° Design System
- sceneItems.js
- parts
- FloorMap.jsx
- UmtRoomBridge
- propsEdit.test.js

## God Nodes (most connected - your core abstractions)
1. `vitest` - 71 edges
2. `CampusWorld3D()` - 67 edges
3. `RoomEditor()` - 66 edges
4. `createRoomCtx()` - 65 edges
5. `loadPiece()` - 63 edges
6. `instantiatePiece()` - 59 edges
7. `TailwindConfigGenerator` - 58 edges
8. `three` - 54 edges
9. `json()` - 51 edges
10. `FrameAssigner()` - 43 edges

## Surprising Connections (you probably didn't know these)
- `Subagent: ui-hud-developer` --references--> `safeExternalUrl()`  [EXTRACTED]
  .agents/subagents/ui-hud-developer.md → lib/data/schema.js
- `Guardrail 4: Pure React Text & safeExternalUrl XSS Safety` --references--> `safeExternalUrl()`  [EXTRACTED]
  GEMINI.md → lib/data/schema.js
- `doSave()` --calls--> `saveDraft()`  [EXTRACTED]
  components/admin/LayoutEditor.jsx → lib/admin/api.js
- `makeCtx()` --calls--> `createRoomCtx()`  [EXTRACTED]
  tests/world/shell1.test.js → lib/rooms/ctx.js
- `loadStudio()` --calls--> `loadPiece()`  [EXTRACTED]
  tests/rooms/overrides.test.js → lib/rooms/loader.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **AI-Assisted Brand-Compliant HTML Banner Creation & PNG Export Pipeline** — agents_skills_banner_design_skill_banner_design_skill, agents_skills_banner_design_skill_gemini_banner_image_generation, agents_skills_banner_design_skill_banner_safe_zone_and_cta_rules, agents_skills_banner_design_skill_chrome_devtools_banner_export, agents_skills_brand_skill_inject_brand_context_script [EXTRACTED 1.00]
- **Brand Guidelines to Three-Layer Design Tokens Synchronization Pipeline** — agents_skills_brand_references_brand_guideline_template_extractable_brand_fields, agents_skills_brand_skill_sync_brand_to_tokens_script, agents_skills_brand_skill_inject_brand_context_script, agents_skills_design_system_skill_three_layer_token_architecture [EXTRACTED 1.00]
- **UMT Campus Coffee 360° Cubemap Panorama Set (6 Cubemap Faces + Thumbnail)** — public_panos_coffee_pano_f_coffee_panorama_scene, public_panos_coffee_pano_f_cubemap_front, public_panos_coffee_pano_b_cubemap_back, public_panos_coffee_pano_l_cubemap_left, public_panos_coffee_pano_r_cubemap_right, public_panos_coffee_pano_u_cubemap_up, public_panos_coffee_pano_d_cubemap_down, public_panos_coffee_thumb_thumbnail [EXTRACTED 1.00]
- **Complete Brand Package Workflow (Logo -> CIP Mockups -> HTML Pitch Deck)** — agents_skills_design_skill_subskill_orchestrator, agents_skills_design_references_logo_design_logo_pipeline_scripts, agents_skills_design_references_cip_design_cip_pipeline_scripts, agents_skills_design_references_slides_create_slides_skill_invocation, agents_skills_design_references_slides_html_template_responsive_16_9_slide_deck [EXTRACTED 1.00]
- **Floor 9 286-Seat Auditorium, Stage, Foyer & Technical Complex** — public_panos_lau_9_hoi_truong_286_cho, public_panos_lau_9_giang_duong_stage, public_panos_lau_9_sanh_lon_130m2, public_panos_lau_9_projection_and_storage [EXTRACTED 1.00]
- **Strategic HTML & Chart.js Slide Presentation System (slides & design skills)** — agents_skills_slides_skill_doc, agents_skills_design_references_slides_doc, agents_skills_slides_references_html_template_doc, agents_skills_slides_references_layout_patterns_doc, agents_skills_slides_references_copywriting_formulas_doc, agents_skills_slides_references_slide_strategies_doc [EXTRACTED 1.00]
- **ONE UMT Student Support Hub 360° Cubemap Panorama Set (6 Cubemap Faces + Thumbnail)** — public_panos_hub_pano_f_hub_panorama_scene, public_panos_hub_pano_f_cubemap_front, public_panos_hub_pano_b_cubemap_back, public_panos_hub_pano_l_cubemap_left, public_panos_hub_pano_r_cubemap_right, public_panos_hub_pano_u_cubemap_up, public_panos_hub_pano_d_cubemap_down, public_panos_hub_thumb_thumbnail [EXTRACTED 1.00]
- **Sanh 1 360° Cubemap Faces & Thumbnail Forming Admissions & One UMT Hub Corridor Panorama** — public_panos_sanh1_pano_b_cubemap_back, public_panos_sanh1_pano_d_cubemap_down, public_panos_sanh1_pano_f_cubemap_front, public_panos_sanh1_pano_l_cubemap_left, public_panos_sanh1_pano_r_cubemap_right, public_panos_sanh1_pano_u_cubemap_up, public_panos_sanh1_thumb_scene_thumbnail, public_panos_sanh1_thumb_scene_sanh1 [EXTRACTED 1.00]
- **Sanh 2 360° Cubemap Faces & Thumbnail Forming Central Atrium, Library Stairs & Exhibition Panorama** — public_panos_sanh2_pano_b_cubemap_back, public_panos_sanh2_pano_d_cubemap_down, public_panos_sanh2_pano_f_cubemap_front, public_panos_sanh2_pano_l_cubemap_left, public_panos_sanh2_pano_r_cubemap_right, public_panos_sanh2_pano_u_cubemap_up, public_panos_sanh2_thumb_scene_thumbnail, public_panos_sanh2_thumb_scene_sanh2 [EXTRACTED 1.00]
- **7 cubemap faces and thumbnail forming the UMT Library Mezzanine Zone 2 (thuvien2) 360° panorama scene** — public_panos_thuvien2_pano_f_thuvien2_panorama_scene, public_panos_thuvien2_pano_b_cubemap_back, public_panos_thuvien2_pano_d_cubemap_down, public_panos_thuvien2_pano_f_cubemap_front, public_panos_thuvien2_pano_l_cubemap_left, public_panos_thuvien2_pano_r_cubemap_right, public_panos_thuvien2_pano_u_cubemap_up, public_panos_thuvien2_thumb_scene_thumbnail [EXTRACTED 1.00]
- **7 cubemap faces and thumbnail forming the UMT Library Zone 1 (thuvien) 360° panorama scene** — public_panos_thuvien_pano_f_thuvien_panorama_scene, public_panos_thuvien_pano_b_cubemap_back, public_panos_thuvien_pano_d_cubemap_down, public_panos_thuvien_pano_f_cubemap_front, public_panos_thuvien_pano_l_cubemap_left, public_panos_thuvien_pano_r_cubemap_right, public_panos_thuvien_pano_u_cubemap_up, public_panos_thuvien_thumb_scene_thumbnail [EXTRACTED 1.00]
- **7 cubemap faces and thumbnail forming the UMT Admissions Consulting Room (tuyensinh) 360° panorama scene** — public_panos_tuyensinh_pano_f_tuyensinh_panorama_scene, public_panos_tuyensinh_pano_b_cubemap_back, public_panos_tuyensinh_pano_d_cubemap_down, public_panos_tuyensinh_pano_f_cubemap_front, public_panos_tuyensinh_pano_l_cubemap_left, public_panos_tuyensinh_pano_r_cubemap_right, public_panos_tuyensinh_pano_u_cubemap_up, public_panos_tuyensinh_thumb_scene_thumbnail [EXTRACTED 1.00]
- **UI Styling Three-Layer Ecosystem (shadcn/ui, Tailwind CSS, Canvas Design System)** — agents_skills_ui_styling_skill_doc, agents_skills_ui_styling_references_shadcn_components_doc, agents_skills_ui_styling_references_shadcn_theming_doc, agents_skills_ui_styling_references_shadcn_accessibility_doc, agents_skills_ui_styling_references_tailwind_utilities_doc, agents_skills_ui_styling_references_tailwind_responsive_doc, agents_skills_ui_styling_references_tailwind_customization_doc, agents_skills_ui_styling_references_canvas_design_system_doc [EXTRACTED 1.00]
- **Upper Academic Classrooms, 850m2 Library, Operable-Partition Labs & 675m2 Auditorium (Floors 3-9)** — umt_layout_floors_3_4_classrooms, umt_layout_floors_5_6_classrooms, umt_layout_floor_7_library, umt_layout_floor_8_lecture_lab, umt_layout_floor_9_auditorium [EXTRACTED 1.00]
- **Five Inviolable Global Guardrails of UMT Virtual Tour** — gemini_guardrail_server_isolation, gemini_guardrail_zero_raw_hex, gemini_guardrail_room_contract_vram, gemini_guardrail_xss_url_safety, gemini_guardrail_powershell_compat [EXTRACTED 1.00]
- **Ground Floor Double-Height Public Atrium, Exhibition & Mezzanine Lounge Program** — umt_layout_ground_floor, umt_layout_ground_upper_mezzanine, umt_layout_ground_west_lobby_scale_model, umt_layout_ground_cafe_shop, umt_layout_ground_open_exhibition, umt_layout_ground_student_retail_hub, umt_layout_ground_admission_community [EXTRACTED 1.00]
- **Ground Floor & Library Connected Campus Spaces on Master Architectural Blueprint (sơ đồ.jpg)** — umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildatriumscene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildlibraryhallscene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildlibraryscene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildcoffee1scene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildadmissionsofficescene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildonehubinteriorscene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildlobby1scene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildauditoriumscene [EXTRACTED 1.00]
- **Multi-Modal 3D Player Locomotion, Spherical Camera & Minimap Teleportation Pipeline** — umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_player_state, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_cam_ctrl, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_setupinputlisteners, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_updateplayerandcamera, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_getfloorheightat, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_teleportplayer, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_settourmode, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_drawminimap [EXTRACTED 1.00]
- **12-Room Polymorphic Lighting/Show Effect & Dynamic Canvas Media Switcher** — umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_room_config, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_switchcampusroom, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_toggleshoworprojector, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_nextmediaslide, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_top_nav_header [EXTRACTED 1.00]
- **UMT Virtual Tour Multi-Agent Orchestration Pipeline** — gemini_master_orchestrator, agents_subagents_3d_scene_architect_subagent, agents_subagents_ui_hud_developer_subagent, agents_subagents_perf_auditor_subagent [EXTRACTED 1.00]
- **Creative Tower Vertical Stacking & Dual-Core Circulation (Basement to Floor 9)** — umt_layout_east_service_elevator_core, umt_layout_west_staircase_core, umt_layout_basement_floor, umt_layout_ground_floor, umt_layout_floor_2, umt_layout_floors_3_4, umt_layout_floors_5_6, umt_layout_floor_7_library, umt_layout_floor_8_lecture_lab, umt_layout_floor_9_auditorium [EXTRACTED 1.00]
- **Vanilla Three.js Production Scene Lifecycle (Setup, Raycasting, r183 Timer, PBR Polish & Dispose)** — agents_skills_antigravity_threejs_skills_references_detailed_guide_core_scene_setup, agents_skills_antigravity_threejs_skills_references_detailed_guide_raycasting_and_camera_controls, agents_skills_antigravity_threejs_skills_references_detailed_guide_visual_polish_pbr, agents_skills_antigravity_threejs_skills_references_detailed_guide_modern_threejs_r183_timer_webgpu, agents_skills_antigravity_threejs_skills_references_detailed_guide_production_optimization_and_dispose [EXTRACTED 1.00]
- **Cross-Skill Semantic Design Tokens & WCAG AA Visual Accessibility Governance** — agents_skills_design_references_social_photos_design_art_direction, agents_skills_ui_styling_references_shadcn_accessibility_wcag_a11y, agents_skills_ui_styling_references_shadcn_theming_hsl_css_variables, agents_skills_ui_ux_pro_max_skill_professional_ui_rules [INFERRED 0.85]
- **Cross-Medium WCAG Contrast & Legibility Guardrails (UI States, Logos, Banners)** — agents_skills_design_system_references_states_and_variants_wcag_aria_state_accessibility, agents_skills_design_references_logo_color_psychology_brand_color_psychology_harmonies, agents_skills_design_references_banner_sizes_and_styles_banner_hierarchy_safe_zone_rules [INFERRED 0.85]
- **Seamless Multi-Channel Room Surface PBR Texture Sets (Carpet, Fabric, Tile, Wood-Floor)** — public_textures_carpet_color_texture, public_textures_carpet_normal_texture, public_textures_carpet_roughness_texture, public_textures_fabric_color_texture, public_textures_fabric_roughness_texture, public_textures_tile_normal_texture, public_textures_tile_roughness_texture, public_textures_wood_floor_color_texture, public_textures_wood_floor_normal_texture, public_textures_wood_floor_roughness_texture [INFERRED 0.95]
- **UMT Virtual Tour Architectural Room Surface PBR Material Library** — public_textures_carpet_color_carpet_pbr_material, public_textures_fabric_color_fabric_pbr_material, public_textures_metal_roughness_metal_pbr_material, public_textures_plaster_roughness_plaster_pbr_material, public_textures_tile_normal_tile_pbr_material, public_textures_wood_floor_color_wood_floor_pbr_material, public_textures_wood_color_wood_pbr_material, public_textures_wood_floor_color_room_surface_pbr_library [INFERRED 0.95]
- **Three-Layer Design Token Cascade (Primitive -> Semantic -> Component -> Tailwind)** — agents_skills_design_system_references_token_architecture_three_layer_token_system, agents_skills_design_system_references_primitive_tokens_primitive_color_scales, agents_skills_design_system_references_semantic_tokens_semantic_color_aliases, agents_skills_design_system_references_component_tokens_interactive_control_tokens, agents_skills_design_system_references_tailwind_integration_tailwind_theme_extension [INFERRED 0.95]
- **UMT Visual Brand Identity & Logo Asset Family (#002D74, #ED1B30, #53C8E9)** — public_panos_logo_primary_brand_slide, public_panos_logo_secondary_transparent_logo, public_panos_umt_logo_brand_mark, public_rooms__assets_umt_screen_wallpaper_texture, public_panos_logo_primary_color_palette [INFERRED 0.95]
- **UMT Multi-Floor Architectural & Exhibition Floor Plans (Ground, Floor 2, Floor 9)** — public_panos_so_do_floor_map, public_panos_lau_2_floor_plan, public_panos_lau_9_floor_plan [INFERRED 0.95]

## Communities (162 total, 27 thin omitted)

### Community 0 - "contract.js"
Cohesion: 0.09
Nodes (43): shapesOf(), checkDoors(), checkFrames(), checkIdList(), checkPoints(), checkSeats(), checkShell(), checkSize() (+35 more)

### Community 1 - "Shadcn Component Installer CLI"
Cohesion: 0.05
Nodes (3): main(), ShadcnInstaller, TestShadcnInstaller

### Community 2 - "shell1.test.js"
Cohesion: 0.14
Nodes (17): CAM_INSET, CAMERA_FOV, cameraFits(), crossings(), CUT_MARGIN, cutConstant(), cutHeightOf(), floorCuts() (+9 more)

### Community 3 - "scripts/core.py"
Cohesion: 0.06
Nodes (31): BM25, _contains_phrase(), detect_domain(), _domain_keywords(), _exact_match_diagnostic(), _exact_row_identity(), _exact_stack_identifier(), _file_signature() (+23 more)

### Community 4 - "store.js"
Cohesion: 0.27
Nodes (19): assertName(), createStore(), atomicWrite(), backupCurrent(), backupFilesOf(), ensureSeeded(), listBackups(), nextStamp() (+11 more)

### Community 5 - "Design Catalog Quality Validator"
Cohesion: 0.06
Nodes (44): read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors, TestGeneratedCatalogContract, _catalog_date(), _check_app_interface_contract() (+36 more)

### Community 6 - "json"
Cohesion: 0.07
Nodes (16): test_sync_parses_bundled_starter_template(), build_cip_prompt(), check_logo_required(), generate_cip_set(), generate_with_nano_banana(), load_env(), load_logo_image(), main() (+8 more)

### Community 7 - "LayoutEditor.jsx"
Cohesion: 0.14
Nodes (30): firstChangedFloor(), floorIssues(), FloorWorkspace(), fmt(), inRect(), LayoutEditor(), doSave(), NS (+22 more)

### Community 8 - "roomEdit.js"
Cohesion: 0.18
Nodes (21): Badge(), CoordField(), RoomContent(), SpecsField(), TextField(), allPointsView(), basePoint(), contentCounts() (+13 more)

### Community 9 - "Unified Design & Token Guides"
Cohesion: 0.05
Nodes (47): Banner Sizes & Art Direction Styles Reference, Multi-Platform Banner Dimensions (Social, Google Display, Web, Print), 22 Banner Art Direction Styles, CIP Physical & Digital Deliverable Specifications, CIP Deliverable Guide, CIP Automation Pipeline (scripts/cip/search.py, generate.py, render-html.py), CIP Design Reference, CIP Mockup Prompt Engineering (+39 more)

### Community 10 - "engagement.test.js"
Cohesion: 0.16
Nodes (31): dynamic, GET, getDirSize(), dynamic, POST, dynamic, GET, POST (+23 more)

### Community 11 - "Primitive Color Palette Tokens"
Cohesion: 0.05
Nodes (53): $type, $value, $type, $value, $type, $value, $type, $value (+45 more)

### Community 12 - "vitest"
Cohesion: 0.09
Nodes (38): axes(), pointInPolygon(), pointSegDist(), polygonContainsRect(), project(), rectCorners(), rectEdges(), rectGap() (+30 more)

### Community 13 - "TourSettings.jsx"
Cohesion: 0.13
Nodes (26): doSave(), doSave(), CARDINAL_LABELS, clamp(), dirFromYawPitch(), nextNodeId(), PanoPreview360(), round1() (+18 more)

### Community 14 - "test_design_system_mode.py"
Cohesion: 0.09
Nodes (10): _contrast_ratio(), _derive_dark_palette(), _filter_anti_patterns_for_mode(), _palette_is_dark(), _relative_luminance(), _select_palette_for_mode(), TestAntiPatternGating, TestEndToEndCoherence (+2 more)

### Community 15 - "Standalone 3D Tour HTML Prototype"
Cohesion: 0.08
Nodes (46): addCartoonEdge, animate (Main RequestAnimationFrame Render & NPC Loop), Full-Screen Interactive Architectural Blueprint Modal (#blueprint-modal), build3DCharacterAvatar, buildAdmissionsOfficeScene (Admissions Office, Teddy Bear Tree & Lucky Spin Wheel), buildAtriumScene (Grand Atrium, UMT+ Library Stairs, Bookstore & 6 Exhibition Pods), buildAuditoriumScene (Grand Auditorium, LED Stage & 14 Truss Spotlights), buildClassroom8Scene (8th Floor Lecture Classroom & Projector Stage) (+38 more)

### Community 16 - "roomEdit.js"
Cohesion: 0.17
Nodes (33): addCustomPoint(), addDoor(), addExplicitFrame(), addFrame(), addProp(), applyTargetTransform(), clamp(), clampItem() (+25 more)

### Community 17 - "DesignSystemGenerator"
Cohesion: 0.06
Nodes (12): DesignSystemGenerator, apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), _validate_action(), TestReasoningMatch, read_rows(), split_values() (+4 more)

### Community 18 - "Icon, Logo & CIP Generators"
Cohesion: 0.07
Nodes (17): generate_html(), get_deliverable_info(), get_image_base64(), main(), apply_color(), apply_viewbox_size(), extract_svgs(), generate_batch() (+9 more)

### Community 19 - "slide_search_core.py"
Cohesion: 0.08
Nodes (17): format_context(), format_result(), main(), BM25, calculate_pattern_break(), detect_domain(), get_background_config(), get_color_for_emotion() (+9 more)

### Community 20 - "json"
Cohesion: 0.19
Nodes (25): PATCH, POST, dynamic, GET, PUT, POST, dynamic, GET (+17 more)

### Community 21 - "vitest"
Cohesion: 0.07
Nodes (23): EXTERIOR_MAX_TRIANGLES, COMPACT_NAMES, ConflictError, formatStamp(), NAMES, pad(), SEED_NAMES, byNatural() (+15 more)

### Community 23 - "cip/core.py"
Cohesion: 0.06
Nodes (13): BM25, detect_domain(), get_cip_brief(), _load_csv(), search(), search_all(), _search_csv(), BM25 (+5 more)

### Community 24 - "loader.js"
Cohesion: 0.08
Nodes (57): buildRoomPieceState(), loadRoom(), floorRooms(), loadRoomData(), loadShellData(), box3FromPlain(), RoomView3D(), syncDummyBox() (+49 more)

### Community 25 - "http.js"
Cohesion: 0.15
Nodes (29): POST, POST, POST, dynamic, GET, createLimiter(), ensureAuth(), hashPassword() (+21 more)

### Community 26 - "Tour360Editor.jsx"
Cohesion: 0.15
Nodes (26): loadTourData(), dirFromYawPitch(), lookAt(), VirtualTour(), loadSite(), yawPitchFromDir(), bearingOnMap(), getNode() (+18 more)

### Community 27 - "schema.js"
Cohesion: 0.05
Nodes (81): inflightByFetch, load(), angle(), ASSET_PREFIXES, CARDINAL, clampRange(), cleanStr(), CONNECTION_RE (+73 more)

### Community 28 - "Library & Admissions 360 Panoramas"
Cohesion: 0.09
Nodes (36): thuvien2/pano_b.jpg — Library Mezzanine Back Face (Concrete Column, Newspaper Rack & Study Desks), Newspaper Periodical Rack, Cylindrical Concrete Column & Mezzanine Study Counters, thuvien2/pano_d.jpg — Library Mezzanine Down Face (Grey & Circular Royal-Blue Carpet with Floor Power Box), Library Circulation Reception Desk & Blue Glass LIBRARY / UMT Mezzanine Balustrade, thuvien2/pano_f.jpg — Library Mezzanine Front Face (Circulation Desk, Red Bonsai & Blue LIBRARY Balustrade), UMT Library Mezzanine Zone 2 360 Panorama Scene (thuvien2), thuvien2/pano_l.jpg — Library Mezzanine Left Face (Curved Low Bookshelves, UMT Sailboat Model & Study Booths), Curved Low Wooden Bookshelves with UMT Sailboat Model & Enclosed Study Booths (+28 more)

### Community 29 - "viewMode.js"
Cohesion: 0.10
Nodes (29): TOUR_DATA, applyCutaway(), cameraMode(), CEILING_CAM_CLEARANCE, clampLookPitch(), clampThirdCamY(), dragLook(), EYE_HEIGHT (+21 more)

### Community 30 - "csv"
Cohesion: 0.07
Nodes (11): generate_css_for_background(), get_background_image(), get_curated_images(), get_overlay_css(), get_pexels_search_url(), load_backgrounds_config(), load_brand_colors(), main() (+3 more)

### Community 31 - "UMT Creative Tower Architectural PDF"
Cohesion: 0.11
Nodes (33): Basement Canteen (420m2, 300 Chỗ) & Kitchen Complex (Bếp 80m2, Dãy Soạn 30m2, Kho Bếp 20m2), Tầng Hầm - UMT (Basement Floor Plan, FFL -3.350 / 0.000 / +0.150), Basement Phòng Gym (300m2), Yoga Zone & Locker/Shower Block, Basement MEP & Water Tanks (Bể PCCC, Bể Sinh Hoạt, P.Bơm, Phòng XLNT, P.Máy Phát Điện, P.MBA+RMU, P.MSB, P.MDF), Basement Storage Rooms (Kho 4 180m2, Kho 3 72m2, Kho 3 110m2, Kho 2 115m2) & Photocopy (35m2), UMT Creative Tower Layout Design (KIEN A JSC, September 2021), East Vertical Circulation & MEP Core (Axes 6-7: Elevators, SE Stair, WC, P. Kỹ Thuật, Phòng Máy Chủ), Tầng 2 (Executive Rectorate, Administration & Student Services Floor) (+25 more)

### Community 32 - "Ground Lobby 360 Panoramas (Sanh 1-3)"
Cohesion: 0.10
Nodes (22): Sanh 1 Cubemap Back Face (One UMT Hub Entrance & Standee Poster), One UMT Hub Student Support Center (Glass Office, Curved Wood Column & Standee Poster), Sanh 1 Cubemap Down Face (Diagonal Terrazzo Corridor Floor Tiles), Phòng Tiếp Đón Phụ Huynh - Học Sinh (Glass Consultation Room, Framed Campus Render & Brochure Rack), Sanh 1 Cubemap Front Face (Admissions Parent-Student Reception Lounge), Sanh 1 Cubemap Left Face (One UMT Hub Workspace & Corridor Toward Elevator Hall), Sanh 1 Cubemap Right Face (Wood Louver Partition & Corridor Toward Main Entrance), Sanh 1 Cubemap Up Face (Terracotta Textured Plaster Ceiling & Linear HVAC Diffusers) (+14 more)

### Community 33 - "UI Styling & Accessibility Guides"
Cohesion: 0.08
Nodes (30): Social Media Art Direction Styles & Visual QA, Social Photos Design Guide, HTML-to-PNG Headless Screenshot Export Pipeline, Multi-Platform Social Media Viewport Specifications, Apache License Version 2.0 (ui-styling), Canvas Aesthetic Movements (Concrete Poetry, Chromatic Language, Analog Meditation, Organic Systems, Geometric Silence), Canvas Design System Reference, Two-Phase Canvas Design Philosophy (Manifesto + 90/10 Visual Expression) (+22 more)

### Community 34 - "design_system.py"
Cohesion: 0.04
Nodes (19): ansi_ljust(), _detect_page_type(), format_ascii_box(), format_markdown(), format_master_md(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides() (+11 more)

### Community 35 - "HTML Design Token Validator"
Cohesion: 0.13
Nodes (12): get_context(), is_allowed_exception(), is_allowed_rgba(), is_inside_block(), load_css_variables(), main(), print_result(), print_summary() (+4 more)

### Community 36 - "ctx.js"
Cohesion: 0.14
Nodes (23): detectQuality(), hasDom(), KIND_PARAMS, liveStores, PBR_ONLY, setSurfaceAnisotropy(), setSurfaceQuality(), SOFTWARE_GL_RE (+15 more)

### Community 37 - "Coffee & OneHub 360 Panoramas"
Cohesion: 0.10
Nodes (28): Coffee Cubemap Back Face (Lounge Sofas, Fluted Wall & UMT Campus Aerial Mural), Modular Grey Lounge Sofas & Cylindrical Wood-Slatted Ceiling Light Drum, Framed UMT Campus Aerial Rendering & You Make Tomorrow Standee, Coffee Cubemap Down Face (Square Beige Porcelain Floor Tiles), Marble Bistro Tables with Colorful Perforated Chairs (Yellow, Lime Green, Orange), UMT Campus Coffee Panorama Scene (360° Cubemap), Coffee Cubemap Front Face (Main Café Bistro Seating & Cylindrical Concrete Column), Suspended Curved Bronze-Trimmed LED Ring Chandelier (+20 more)

### Community 38 - "assets.test.js"
Cohesion: 0.17
Nodes (18): isFile(), POST, dynamic, GET, notFound(), ASSET_CONTENT_TYPES, ASSET_FILE_RE, ASSET_ID_RE (+10 more)

### Community 39 - "test_style_taxonomy.py"
Cohesion: 0.10
Nodes (6): _query_wants_dark(), _resolve_color_mode(), _style_is_dark_primary(), TestModeResolution, read_rows(), TestStyleTaxonomy

### Community 40 - "validate.js"
Cohesion: 0.17
Nodes (19): PlanView(), svgPoint(), WallElevation(), floorMessages(), doorZone(), elevatorIssues(), isNum(), LOCAL_WALL_NORMALS (+11 more)

### Community 41 - "three"
Cohesion: 0.08
Nodes (41): ALL_ROOM_IDS, arrayBufferToBase64(), formatBytes(), triggerDownload(), UnityBridge(), countTriangles(), disposeMaterial(), disposeTree() (+33 more)

### Community 42 - "exhibits.js"
Cohesion: 0.08
Nodes (27): Subagent: 3d-scene-architect, Subagent: perf-auditor, applyExhibitTexturesToGroup(), loadBrowserImage(), GEMINI.md — Master Orchestrator, CHECK_INTERVAL_MS, chooseLevel(), coverFit() (+19 more)

### Community 43 - "CampusWorld3D.jsx"
Cohesion: 0.11
Nodes (39): buildEnvironment(), buildInfoPoints(), buildPlayer(), buildPreviewShell(), buildSpots(), CampusWorld3D(), COLORS, FACING_ROT (+31 more)

### Community 44 - "upload/route.node.js"
Cohesion: 0.15
Nodes (25): DELETE, imageId(), notFound(), PUT, TEXT_FIELDS, isFile(), POST, sizeField() (+17 more)

### Community 45 - "building.js"
Cohesion: 0.05
Nodes (70): BOARD_Z, build(), CENTER, CLUSTERS, GATE, HALL_WALLS, meta, NW (+62 more)

### Community 46 - "Design Token Spacing Scale"
Cohesion: 0.09
Nodes (22): $type, $value, $type, $value, $type, $value, $type, $value (+14 more)

### Community 48 - "api.js"
Cohesion: 0.20
Nodes (16): Subagent: ui-hud-developer, CampusWorld3D, PreviewBody(), RoomPreviewPage(), AdminGate(), LoginForm(), submit(), ApiError (+8 more)

### Community 49 - "HTML Slide Deck Generator"
Cohesion: 0.13
Nodes (11): _e(), generate_chart_slide(), generate_cta_slide(), generate_deck(), generate_metrics_slide(), generate_problem_slide(), generate_solution_slide(), generate_testimonial_slide() (+3 more)

### Community 50 - "UMT Brand Palette Token Maths"
Cohesion: 0.11
Nodes (20): BRAND, cyan, file, fs, hex(), K, lum(), mix() (+12 more)

### Community 52 - "frameRecommend.js"
Cohesion: 0.28
Nodes (15): clamp(), pointRectDist(), pointSegDist(), pointSegProject(), r3(), rankFramesForImage(), recommendSpots(), sizeForImage() (+7 more)

### Community 53 - "Architectural PBR Surface Textures"
Cohesion: 0.13
Nodes (21): Architectural Carpet Surface PBR Material, Carpet PBR Albedo/Color Map (Neutral Speckled Loop-Pile Base), Carpet PBR Tangent-Space Normal Map (Fine Woven Pile), Carpet PBR Roughness Map (Matte Woven Carpet Pile), Architectural Fabric / Upholstery Surface PBR Material, Fabric PBR Albedo/Color Map (Neutral Ribbed Textile Weave), Fabric PBR Roughness Map (Horizontal Ribbed Textile Weave), Architectural Brushed Metal Surface PBR Material (+13 more)

### Community 54 - "Slide Presentation Guides & Templates"
Cohesion: 0.12
Nodes (20): Design Skill Slides Reference Hub, Design Slides Layout Patterns Reference, Slide Layout Decision Flow & CSV Logic, 25 Responsive Slide Layout Templates & CSS Grids, 15 Presentation Deck Structures & Emotion Arcs, Design Slide Strategies Reference, Nancy Duarte Sparkline Narrative Pattern, Design Slides 6-Step Presentation Workflow (+12 more)

### Community 55 - "enclosedCeilings.test.js"
Cohesion: 0.25
Nodes (7): findSkyLeaks(), FLOOR_IDS, isVisibleMeshHit(), ROOM_IDS, seedLayout, SKY_DIRS, url()

### Community 56 - "next"
Cohesion: 0.17
Nodes (11): beVietnam, metadata, CampusWorld3D, HomePage(), Tour(), VirtualTour, UnityBridge, UnityBridgeBody() (+3 more)

### Community 57 - "Semantic Theme Color Tokens"
Cohesion: 0.11
Nodes (19): $type, $value, background, foreground, muted-foreground, primary, primary-hover, secondary (+11 more)

### Community 58 - "unittest"
Cohesion: 0.07
Nodes (6): TestFixtureValidation, TestMetricMath, TestThresholdGate, read_rows(), TestTextLayoutDataContracts, TestTextLayoutRetrieval

### Community 59 - "umt-kit.js"
Cohesion: 0.11
Nodes (21): addOutline(), alongX(), box(), buildWalls(), CEILING_COLOR, ceilingLedGrid(), createLinearGrilleTexture(), createStylizedBox (+13 more)

### Community 60 - "FrameAssigner.jsx"
Cohesion: 0.11
Nodes (39): acceptsImage(), FrameAssigner(), save(), saveMeta(), Plan(), Preview(), round2(), sameOverrides() (+31 more)

### Community 61 - "wallOverridesSync.test.js"
Cohesion: 0.20
Nodes (8): buildReport(), fmt(), List(), RoomPreview(), checkWalkability(), COFFEE_SITE_OVERRIDE, loadRoom(), url()

### Community 63 - "Brand Asset Governance & Checklists"
Cohesion: 0.15
Nodes (11): Marketing Asset Approval Checklist, Central Asset Registry Schema (.assets/manifest.json & Version History), Asset Organization Guide, Brand Consistency & Channel Audit Checklist, Multi-Channel Brand Audit Cadence (Monthly Web, Quarterly Social/Email, Annual Full), Brand Messaging Framework, Brand Typography Specifications, Brand Voice Framework (+3 more)

### Community 64 - "Design Token Typography Scale"
Cohesion: 0.12
Nodes (16): $type, $value, $type, $value, $type, $value, $type, $value (+8 more)

### Community 65 - "data/[name]/route.node.js"
Cohesion: 0.32
Nodes (4): dynamic, etagMatches(), GET, PUBLIC_FILES

### Community 67 - "package.json"
Cohesion: 0.07
Nodes (42): ExhibitPanel(), formatCommentTime(), getInitial(), fetchExhibitEngagement(), generateRandomId(), getSavedAuthorName(), getSessionId(), getStorage() (+34 more)

### Community 68 - "RoomEditor.jsx"
Cohesion: 0.11
Nodes (41): fmt(), keyOf(), NS, overrideIn(), RoomEditor(), thumbUrl(), WALL_NAMES, withOverride() (+33 more)

### Community 70 - "Procedural & GLB Prop Builders"
Cohesion: 0.23
Nodes (21): addBox(), blockMaterial(), buildBench(), buildCustomBlock(), buildDivider(), buildGlassCase(), buildGlbBase(), buildInfoDesk() (+13 more)

### Community 71 - "Campus Floor Blueprints & Site Map"
Cohesion: 0.16
Nodes (16): Floor 2 Architectural Blueprint (lau_2.jpg), Naturally Ventilated Perimeter Corridors (HÀNH LANG THÔNG THOÁNG TỰ NHIÊN), 8 Multi-Purpose Rooms Grid (PHÒNG ĐA NĂNG), Floor 2 Vertical Circulation & Service Core (Elevators, Stairs, WC NAM/NỮ, P. KỸ THUẬT, TẠP VỤ, KHO), Floor 9 Auditorium Architectural Blueprint (lau_9.jpg), Adjustable-Height Auditorium Stage (GIẢNG ĐƯỜNG ±1m), 286-Seat Tiered Auditorium (HỘI TRƯỜNG 286 CHỖ), Projector Control Booth & Under-Tier Equipment Storage (PHÒNG KỸ THUẬT MÁY CHIẾU & KHO DỤNG CỤ) (+8 more)

### Community 73 - "buildFrames"
Cohesion: 0.23
Nodes (10): addStation(), build(), createScreenTexture(), meta, buildFrames(), wallPoint(), addStation(), build() (+2 more)

### Community 74 - "ctx.js"
Cohesion: 0.22
Nodes (8): createCanvas(), createStub2D(), createStubCanvas(), canvas, noop(), PALETTE, PLAYER_CLEARANCE, PLAYER_RADIUS

### Community 75 - "CSS Hex Brand Compliance Scanner"
Cohesion: 0.22
Nodes (11): calculateCompliance(), colorDistance(), displayPalette(), extractHexColors(), findNearestBrandColor(), fs, generateImageMagickCommand(), hexToRgb() (+3 more)

### Community 76 - "Brand Asset Filename & Size Validator"
Cohesion: 0.25
Nodes (13): checkManifest(), formatBytes(), formatOutput(), fs, main(), parseFilename(), path, RULES (+5 more)

### Community 77 - "radius"
Cohesion: 0.19
Nodes (14): $type, $value, $type, $value, $type, $value, primitive, radius (+6 more)

### Community 78 - "build"
Cohesion: 0.33
Nodes (9): addBookshelfBay(), createDoorSignTexture(), drawRoundedRect(), addEamesChair(), addMeshOfficeChair(), build(), createMonitorSignTexture(), createOpacScreenTexture() (+1 more)

### Community 79 - "roomEdit.test.js"
Cohesion: 0.21
Nodes (9): overrideFromEdit(), SNAP, uniq(), validateEdit(), WALL_PALETTE, normalizePieceOverride(), base, hall2() (+1 more)

### Community 80 - "Starter Design Token Schema Root"
Cohesion: 0.15
Nodes (12): component, $type, $value, dark, semantic, $schema, $type, $value (+4 more)

### Community 81 - "decals.test.js"
Cohesion: 0.27
Nodes (6): DECAL_MAX_LIFT, DECAL_MAX_THICK, DECAL_MIN_LIFT, DECAL_OFFSET, isFloorDecalBox(), markFloorDecals()

### Community 82 - "input"
Cohesion: 0.29
Nodes (8): padding-x, input, $type, $value, focus-ring, padding-x, $type, $value

### Community 83 - "start.mjs"
Cohesion: 0.14
Nodes (8): child, next, buildId, changed, newestMtime(), next, root, SOURCES

### Community 84 - "perfStats.js"
Cohesion: 0.21
Nodes (9): PerfOverlay(), createPerfStats(), FPS_WINDOW_MS, FRAME_WINDOW_MS, isTypingTarget(), PERF_STORAGE_KEY, perfForcedByUrl(), readPerfPref() (+1 more)

### Community 86 - "roomOverrides.test.js"
Cohesion: 0.36
Nodes (4): seed(), floor3(), loadRoom(), url()

### Community 87 - "CSS Token Extractor & Embedder"
Cohesion: 0.17
Nodes (8): args, fs, minimal, MINIMAL_TOKENS, path, projectRoot, tokensPath, wrapStyle

### Community 88 - "Hardcoded Style Token Scanner"
Cohesion: 0.24
Nodes (11): extensions, formatReport(), fs, getFiles(), main(), parseArgs(), path, patterns (+3 more)

### Community 89 - "card"
Cohesion: 0.20
Nodes (12): $type, $value, bg, bg, padding, shadow, card, bg (+4 more)

### Community 90 - "Floor 1 Ground Shell & Signage"
Cohesion: 0.29
Nodes (10): build(), canvasTexture(), COLUMNS, ELEVATOR_PX, frame(), meta, OUTLINE, P() (+2 more)

### Community 92 - "build"
Cohesion: 0.36
Nodes (8): addTeddy(), build(), createAdmissionsArtTexture(), createCertificateFrameTexture(), createLuckyWheelTexture(), createPinkCeilingBow(), meta, rotCollider()

### Community 93 - "Brand Guideline Context Extractor"
Cohesion: 0.31
Nodes (10): extractColorsFromTable(), extractCoreAttributes(), extractHexColors(), extractImageStyle(), extractTypography(), extractVoice(), fs, generatePromptAddition() (+2 more)

### Community 94 - "Brand Markdown-to-Token Sync"
Cohesion: 0.25
Nodes (8): adjustBrightness(), { execFileSync }, extractColorsFromMarkdown(), fs, generateColorScale(), main(), path, updateDesignTokens()

### Community 95 - "UmtRoomBridge.cs"
Cohesion: 0.15
Nodes (4): UmtVirtualTour.Editor, Cầu nối Unity <-> UMT Virtual Tour, Dựng toàn bộ tòa nhà vào Unity chỉ với 1 nút bấm, Xuất ngược lại Web sau khi sửa tay

### Community 96 - "elevator.js"
Cohesion: 0.24
Nodes (13): applyWorldUVs(), boxProjectUV(), CURVED_TYPES, curvedProjectUV(), hasOtherTexture(), usesWorldUV(), buildElevatorCabin(), CABIN (+5 more)

### Community 98 - "HttpError"
Cohesion: 0.47
Nodes (4): readBody(), readJsonBody(), publishDraft(), HttpError

### Community 99 - "Skill Design Token CSS/Tailwind Compiler"
Cohesion: 0.36
Nodes (9): flattenTokens(), fs, generateCSS(), generateTailwind(), main(), parseArgs(), path, resolveReference() (+1 more)

### Community 100 - "button"
Cohesion: 0.20
Nodes (10): fg, font-size, hover-bg, button, $type, $value, $type, $value (+2 more)

### Community 101 - "Motion Duration Design Tokens"
Cohesion: 0.20
Nodes (10): fast, normal, slow, $type, $value, $type, $value, duration (+2 more)

### Community 103 - "Project Design Token Compiler"
Cohesion: 0.36
Nodes (9): flattenTokens(), fs, generateCSS(), generateTailwind(), main(), parseArgs(), path, resolveReference() (+1 more)

### Community 104 - "$type"
Cohesion: 0.60
Nodes (5): $type, $value, border, border, border

### Community 105 - "End-to-End API Contract Tests"
Cohesion: 0.31
Nodes (7): call(), getJson(), images(), login(), PNG, upload(), uploadForm()

### Community 106 - "Banner Design & AI Prompt Guides"
Cohesion: 0.22
Nodes (6): Banner Sizes & 22 Art Direction Styles Reference, Multi-Platform Banner Dimensions (Social, GDN Display, Web & Print), Banner Design Skill, HTML-to-PNG Banner Export & Sharp Compression Workflow, Brand AI Image Generation Base Prompt & Style Keywords Template, Brand Guidelines v1.0 Starter Template

### Community 107 - "radius"
Cohesion: 0.60
Nodes (5): radius, radius, radius, $type, $value

### Community 108 - "canvasTexture"
Cohesion: 0.21
Nodes (19): build(), createAtriumPosterTexture(), createLibraryRailingTexture(), createStudentCommunityColumnTexture(), createVnprStageTexture(), meta, canvasTexture(), circleColliders() (+11 more)

### Community 109 - "build"
Cohesion: 0.29
Nodes (11): addCafeChair(), addIcedCup(), addLoungeSofa(), build(), createCampusArtTexture(), createDiagonalCreamTileTexture(), createFlutedGreyWhiteWallTexture(), createMenuTvTexture() (+3 more)

### Community 110 - "build"
Cohesion: 0.33
Nodes (8): addColumnCap(), createOneHubCarpetTexture(), addBluePartition(), addSageGreenChair(), build(), createOneHubStandeeTexture(), createOneHubTealWallTexture(), meta

### Community 111 - "Vanilla Three.js Architecture Guide"
Cohesion: 0.29
Nodes (3): Vanilla Three.js OrbitControls, Pointer Controls & Raycasting, Three.js Skills Detailed Guide, Antigravity Three.js Skills

### Community 112 - "Spatial 3D Web & GSAP Patterns"
Cohesion: 0.25
Nodes (3): 3D Web Experience Skill, Antigravity Design Expert Skill, 22 Banner Art Direction Styles Catalog

### Community 113 - "lg"
Cohesion: 0.60
Nodes (5): lg, $type, $value, lg, lg

### Community 114 - "sm"
Cohesion: 0.60
Nodes (5): sm, sm, sm, $type, $value

### Community 115 - "seats.js"
Cohesion: 0.48
Nodes (4): nearestSeat(), SEAT_RANGE, SEATED_EYE, seatView()

### Community 116 - "auditorium.js"
Cohesion: 0.27
Nodes (8): build(), createLedTexture(), LED, meta, rowX(), SEAT_ENDS, SEATS, tierTop()

### Community 119 - "UMT Official Logos & Screen Assets"
Cohesion: 0.43
Nodes (7): UMT Primary Logo Brand Guideline Slide 03 (logo-primary.png), UMT Wordmark & Converging Red/Cyan Chevron Emblem, UMT Official Brand Color Palette (#002D74 Pantone 288C, #ED1B30 Pantone 185 CP, #53C8E9 Pantone 2198 CP), UMT Horizontal Positive Logo Transparent Asset (logo-secondary.png), UMT Horizontal Brand Logo Overlay Asset (umt-logo.png), 3D Room Monitor Wallpaper Texture (umt-screen-wallpaper.png), UMT UNIVERSITY Vertical Monitor Screen Lockup

### Community 120 - "Brand Guidelines Sync Templates"
Cohesion: 0.40
Nodes (6): Brand Guidelines Reference Template, Machine-Extractable Brand Guidelines Schema (docs/brand-guidelines.md), Brand Theme Color Presets (Ocean Professional, Electric Creative, Forest Calm, Midnight Purple, Sunset Warm), Brand Update & Three-File Token Sync Workflow (/brand:update), inject-brand-context.cjs Brand Prompt Injector, sync-brand-to-tokens.cjs Brand Sync Pipeline

### Community 122 - "react"
Cohesion: 0.15
Nodes (19): AppError(), isStaleChunkError(), GlobalError(), buildChartPaths(), DashboardPanel(), exportDashboardCsv(), formatBytes(), formatRelativeTime() (+11 more)

### Community 123 - "AdminApp.jsx"
Cohesion: 0.17
Nodes (17): AdminPage(), metadata, AdminApp(), ALL_SCREENS, GROUPS, Shell(), TABS, BackupsPanel() (+9 more)

### Community 124 - "Brand Color Ratio & Logo Rules"
Cohesion: 0.40
Nodes (3): Color Palette Management Guide, Logo Usage Rules, Visual Identity Basics

### Community 125 - "Component Matrix & Slide Decisions"
Cohesion: 0.60
Nodes (3): Core UI Component Specifications, 7 Core UI Primitives Variant/Size/State Matrix (Button, Input, Card, Badge, Alert, Dialog, Table), Design System Skill

### Community 126 - "none"
Cohesion: 0.67
Nodes (4): $type, $value, none, none

### Community 127 - "16"
Cohesion: 0.67
Nodes (3): $type, $value, 16

### Community 128 - "1"
Cohesion: 0.67
Nodes (3): $type, $value, 1

### Community 132 - "3"
Cohesion: 0.67
Nodes (3): $type, $value, 3

### Community 133 - "text.js"
Cohesion: 0.30
Nodes (9): applyContent(), cleanText(), cut(), fitText(), resolvedTexts(), resolveText(), TEXT_KEY_RE, textMax() (+1 more)

### Community 134 - "8"
Cohesion: 0.67
Nodes (3): $type, $value, 8

### Community 135 - "resizeImage.js"
Cohesion: 0.45
Nodes (9): decode(), ImageError, MAX_FILE_BYTES, MAX_PANO_BYTES, planResize(), preparePair(), preparePanoImage(), resizeToWebp() (+1 more)

### Community 136 - "FloorSettings.jsx"
Cohesion: 0.11
Nodes (27): ExhibitsScreen(), emptyFloor(), Field(), FloorSettings(), addFloor(), firstInvalid(), runTask(), uploadPlan() (+19 more)

### Community 137 - "JSConfig Module Path Aliases"
Cohesion: 0.50
Nodes (3): compilerOptions, baseUrl, paths

### Community 139 - "destructive"
Cohesion: 0.67
Nodes (3): destructive, $type, $value

### Community 141 - "destructive-foreground"
Cohesion: 0.67
Nodes (3): destructive-foreground, $type, $value

### Community 142 - "muted"
Cohesion: 0.67
Nodes (3): muted, $type, $value

### Community 143 - "primary-foreground"
Cohesion: 0.67
Nodes (3): primary-foreground, $type, $value

### Community 144 - "ring"
Cohesion: 0.67
Nodes (3): ring, $type, $value

### Community 145 - "secondary-foreground"
Cohesion: 0.67
Nodes (3): secondary-foreground, $type, $value

### Community 147 - "padding-y"
Cohesion: 0.67
Nodes (4): padding-y, padding-y, $type, $value

### Community 155 - "xl"
Cohesion: 0.67
Nodes (4): xl, xl, $type, $value

### Community 160 - "DESIGN.md — UMT 360° Design System"
Cohesion: 0.22
Nodes (4): DESIGN.md — UMT 360° Design System, UMT Brand Palette (#1E376C Navy, #ED1B30 Red, #53C8E9 Cyan), public/textures/LICENSE.md — ambientCG CC0 1.0 PBR Texture Sources, SEMANTIC_COLORS

### Community 187 - "sceneItems.js"
Cohesion: 0.18
Nodes (23): applyFrameTransformOverrides(), applyIslandEdits(), applyRootTransformToObject(), boxCenter(), boxInRoot(), boxToPlain(), buildIslandTransformMatrices(), copyAttrFiltered() (+15 more)

### Community 246 - "parts"
Cohesion: 0.29
Nodes (9): createCartoonPersonNPC(), createCeiling(), createLushPottedPlant(), parts(), build(), createLobbyEaselPosterTexture(), meta, build() (+1 more)

### Community 255 - "FloorMap.jsx"
Cohesion: 0.32
Nodes (7): buildFloorMapData(), clampedPct(), clampPct(), FloorMap(), makeMapProjection(), worldToPlan(), MAP_BACKDROP

### Community 419 - "UmtRoomBridge"
Cohesion: 0.13
Nodes (9): UmtRoomBridge, CampusFloor, CampusManifest, CampusRoomPlacement, UmtDoor, UmtFrame, UmtPoint, UmtRoomSize (+1 more)

### Community 2428 - "propsEdit.test.js"
Cohesion: 0.15
Nodes (19): fmt(), PropLabelInput(), RoomPropsPanel(), checkGlbBudget(), inspectGlbFile(), MAX_GLB_BYTES, MAX_PROP_TRIS, CEILING_PALETTE (+11 more)

## Knowledge Gaps
- **72 isolated node(s):** `Basement MEP & Water Tanks (Bể PCCC, Bể Sinh Hoạt, P.Bơm, Phòng XLNT, P.Máy Phát Điện, P.MBA+RMU, P.MSB, P.MDF)`, `Basement Storage Rooms (Kho 4 180m2, Kho 3 72m2, Kho 3 110m2, Kho 2 115m2) & Photocopy (35m2)`, `Floor 2 Central Open-Plan Office, Phòng IT (25m2), Họp Lớn (48m2), 2x Họp Nhỏ (20m2) & P. Đa Năng`, `Floor 2 NW Lounge (100m2), Trung Tâm 1 & 2 (24m2 each), Pha Chế (15m2), Pantry (10m2) & Hồ Sơ Lưu (25m2)`, `Floor 8 Vách Ngăn Di Động (Operable Partitions Between Paired Lecture/Lab Bays)` (+67 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1024 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GEMINI.md — Master Orchestrator` connect `exhibits.js` to `DESIGN.md — UMT 360° Design System`, `shell1.test.js`, `umt-kit.js`, `CampusWorld3D.jsx`, `vitest`, `building.js`, `api.js`, `start.mjs`, `vitest`, `loader.js`, `Tour360Editor.jsx`, `schema.js`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `createRoomCtx()` (e.g. with `createCanvas()` and `mat()`) actually correct?**
  _`createRoomCtx()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Basement MEP & Water Tanks (Bể PCCC, Bể Sinh Hoạt, P.Bơm, Phòng XLNT, P.Máy Phát Điện, P.MBA+RMU, P.MSB, P.MDF)`, `Basement Storage Rooms (Kho 4 180m2, Kho 3 72m2, Kho 3 110m2, Kho 2 115m2) & Photocopy (35m2)`, `Floor 2 Central Open-Plan Office, Phòng IT (25m2), Họp Lớn (48m2), 2x Họp Nhỏ (20m2) & P. Đa Năng` to the rest of the system?**
  _72 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `contract.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09294199860237597 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `contract.js`, `shell1.test.js`, `text.js`, `resizeImage.js`, `roomEdit.js`, `FloorSettings.jsx`, `LayoutEditor.jsx`, `engagement.test.js`, `vitest`, `loader.js`, `http.js`, `Tour360Editor.jsx`, `schema.js`, `viewMode.js`, `ctx.js`, `assets.test.js`, `validate.js`, `three`, `exhibits.js`, `CampusWorld3D.jsx`, `upload/route.node.js`, `frameRecommend.js`, `enclosedCeilings.test.js`, `FrameAssigner.jsx`, `wallOverridesSync.test.js`, `data/[name]/route.node.js`, `package.json`, `RoomEditor.jsx`, `ctx.js`, `roomEdit.test.js`, `decals.test.js`, `perfStats.js`, `roomOverrides.test.js`, `End-to-End API Contract Tests`, `seats.js`, `react`, `propsEdit.test.js`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `Shadcn Component Installer CLI` be split into smaller, more focused modules?**
  _Cohesion score 0.053555750658472345 - nodes in this community are weakly interconnected._
- **Why does `DESIGN.md — UMT 360° Design System` connect `DESIGN.md — UMT 360° Design System` to `api.js`, `UMT Brand Palette Token Maths`, `Project Design Token Compiler`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._