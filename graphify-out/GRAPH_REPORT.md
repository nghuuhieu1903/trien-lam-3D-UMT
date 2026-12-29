# Graph Report - Trienlam  (2026-12-29)

## Corpus Check
- 380 files · ~593,823 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 64 file(s) not represented in the graph (top: .csv 53, (none) 5, .glb 3)

## Summary
- 3728 nodes · 9164 edges · 192 communities (150 shown, 42 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 304 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `621acc14`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- resizeImage.js
- CulturalDetailModal.jsx
- design_system.py
- Floor Shells & Building Kit
- app/page.js
- shadcn/ui CLI & Tests
- Unity Room Bridge Editor
- scripts/core.py
- UI/UX Data Quality Validation
- loader.js
- ctx.js
- roomEdit.test.js
- Floor Layout Editor
- Starter Design Tokens JSON
- studio3d.js
- CampusWorld3D Main Scene
- Server HTTP & Backup APIs
- Standalone 3D Campus Prototype
- Design Skill References
- json
- Image Upload & Library API
- cip/core.py
- test_native_desktop_stack_freshness.py
- PBR Surface Materials
- unityGlb.js
- Reasoning Contract Validation
- Library Mezzanine 360° Panos
- contract.js
- Icon: Generate
- Design System: Component Specs
- Html Token Validator
- next.config.mjs
- Engagement & Dashboard API
- Static Asset Streaming API
- Coffee Lounge 360° Panos
- Floorplan, Flow & 360° Virtual Tour Builder
- 3D Web & Agent Guidelines
- Tailwind & shadcn Styling Docs
- VisualRoomInspector.jsx
- VirtualTour.jsx
- react
- shell1.test.js
- Atomic JSON Storage Engine
- isObj
- normalizeLayout
- Design System Token Docs
- json
- 3D Exhibit Frame Manager
- search-slides.py
- Design Tokens Starter Schema
- TailwindConfigGenerator
- roomEdit.js
- Room Custom Props Builder
- vitest
- Ground Lobby 360° Panos
- UMT Brand Palette Generator
- umt-kit.js
- CC0 PBR Floor Textures
- Slide Search & Theme Core
- TestNativeDesktopStackFreshness
- csv
- Templates: Design Tokens Starter
- Ui Styling SKILL
- visitorJourney.test.js
- ExhibitPanel.jsx
- Templates: Design Tokens Starter
- TestStyleTaxonomy
- props.test.js
- findInvalidOverrides
- scripts
- dependencies
- build_umt_doc.py
- Tests: Test Catalog Refresh
- FrameAssigner.jsx
- perfStats.js
- api.js
- logo/search.py
- Panos: Lau 9
- Brand: Extract Colors
- Brand: Validate Asset
- Templates: Design Tokens Starter
- unity-bridge/page.js
- TestBm25CoreBehavior
- design_system.py
- skillTools.test.js
- Templates: Design Tokens Starter
- Slides: Copywriting Formulas
- Ui Styling: Shadcn Accessibility
- createElevatorMachine
- Tests: Test Core
- Tests: Test Core
- sceneItems.js
- HTML Slide Template
- Design System: Embed Tokens
- Design System: Validate Tokens
- Templates: Design Tokens Starter
- schema.js
- _load_csv
- license.test.js
- Rooms: Coffee1
- http.js
- Banner Design SKILL
- Brand: Approval Checklist
- Inject Brand Context
- Sync Brand To Tokens
- package.json
- 1 Shell
- TestWebStackFreshness
- Design System: Generate Tokens
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Design: Generate Tokens
- loader.js
- roomGenerator.js
- enclosedCeilings.test.js
- Viết tài liệu theo chuẩn UMT
- Slide Search Core
- build
- parts
- Brand: Asset Organization
- Templates: Design Tokens Starter
- calc-tour-coords.mjs
- wallOverridesSync.test.js
- DESIGN
- Brand: Update
- room-preview/page.js
- World: Seats
- Panos: Logo Primary
- Brand: Logo Usage Rules
- Brand: Visual Identity
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Banner Sizes And Styles
- Brand: Messaging Framework
- Brand: Typography Specifications
- Brand: Voice Framework
- FrameAssigner
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Ui Styling: Shadcn Accessibility
- auditorium.js
- Jsconfig
- Tailwind.Config
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Templates: Design Tokens Starter
- Floors: Hall40
- Floors: Hall Elevator
- Rooms: Broken Meta
- Rooms: Broken Throws
- Design System: Primitive Tokens
- Design System: Primitive Tokens
- Ui Styling: Shadcn Components
- Ui Styling: Shadcn Theming
- Img: Not Image
- 3D Web Experience SKILL
- 3D Web Experience SKILL
- Detailed Guide
- Detailed Guide
- Detailed Guide
- Antigravity Threejs Skills SKILL
- Design System: Primitive Tokens
- Design System: Token Architecture
- Ui Styling: LICENSE
- Ui Styling: Shadcn Components
- Ui Styling: Shadcn Theming
- GEMINI
- README
- README
- README
- data/[name]/route.node.js
- smoke.mjs
- admissions.js
- atrium.js
- library.js
- onehub.js
- lobby1.js

## God Nodes (most connected - your core abstractions)
1. `vitest` - 86 edges
2. `CampusWorld3D()` - 70 edges
3. `createRoomCtx()` - 69 edges
4. `loadPiece()` - 66 edges
5. `RoomEditor()` - 65 edges
6. `instantiatePiece()` - 62 edges
7. `TailwindConfigGenerator` - 58 edges
8. `json()` - 55 edges
9. `three` - 55 edges
10. `FrameAssigner()` - 49 edges

## Surprising Connections (you probably didn't know these)
- `Unscaled Shell Coordinates vs. World-Scaled Layout Coordinates` --references--> `polygonContainsRect()`  [INFERRED]
  .agents/skills/floorplan-flow-360-builder/references/coordinate-flow-360-spec.md → lib/geometry/rect.js
- `Common Mistakes & Red Flags` --references--> `assembleFloor()`  [INFERRED]
  .agents/skills/floorplan-flow-360-builder/SKILL.md → lib/world/assembleFloor.js
- `B. `mapPos`, `heading`, and Auto-`yaw` Trigonometry` --references--> `resolveHotspotsFrom()`  [INFERRED]
  .agents/skills/floorplan-flow-360-builder/references/coordinate-flow-360-spec.md → data/tourData.js
- `Required 5-Step Pipeline` --references--> `dispose()`  [INFERRED]
  .agents/skills/floorplan-flow-360-builder/SKILL.md → lib/world/exhibits.js
- `1. Mode B Blueprint — Bootstrapping a Brand-New Virtual Tour Website` --references--> `tokenHex()`  [INFERRED]
  .agents/skills/floorplan-flow-360-builder/references/architecture-and-templates.md → lib/tokens.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Brand Guidelines to Design Tokens Sync Pipeline** — agents_skills_brand_skill_brand_sync_workflow, agents_skills_brand_skill_sync_brand_to_tokens, agents_skills_brand_skill_inject_brand_context, agents_skills_brand_references_update_five_step_sync, agents_skills_brand_references_brand_guideline_template_extractable_fields, agents_skills_brand_templates_brand_guidelines_starter_doc [EXTRACTED 1.00]
- **UMT Campus Coffee 360° Cubemap Panorama Set (6 Cubemap Faces + Thumbnail)** — public_panos_coffee_pano_f_coffee_panorama_scene, public_panos_coffee_pano_f_cubemap_front, public_panos_coffee_pano_b_cubemap_back, public_panos_coffee_pano_l_cubemap_left, public_panos_coffee_pano_r_cubemap_right, public_panos_coffee_pano_u_cubemap_up, public_panos_coffee_pano_d_cubemap_down, public_panos_coffee_thumb_thumbnail [EXTRACTED 1.00]
- **Complete Brand Package Pipeline (Logo -> CIP -> Pitch Deck)** — agents_skills_design_skill_complete_brand_package_workflow, agents_skills_design_references_logo_design_reference, agents_skills_design_references_cip_design_reference, agents_skills_design_references_slides_reference [EXTRACTED 1.00]
- **Core UI Component Specifications & Tokens** — _agents_skills_design_system_references_component_specs_button_spec, _agents_skills_design_system_references_component_specs_input_spec, _agents_skills_design_system_references_component_specs_card_spec, _agents_skills_design_system_references_component_specs_badge_spec, _agents_skills_design_system_references_component_specs_alert_spec, _agents_skills_design_system_references_component_specs_dialog_spec, _agents_skills_design_system_references_component_specs_table_spec [EXTRACTED 1.00]
- **Floor 9 286-Seat Auditorium, Stage, Foyer & Technical Complex** — public_panos_lau_9_hoi_truong_286_cho, public_panos_lau_9_giang_duong_stage, public_panos_lau_9_sanh_lon_130m2, public_panos_lau_9_projection_and_storage [EXTRACTED 1.00]
- **HTML/CSS to Chrome Screenshot Visual Export Pipeline** — agents_skills_design_skill_design_skill, agents_skills_design_references_banner_sizes_and_styles_guide, agents_skills_design_references_social_photos_8_step_pipeline [EXTRACTED 1.00]
- **ONE UMT Student Support Hub 360° Cubemap Panorama Set (6 Cubemap Faces + Thumbnail)** — public_panos_hub_pano_f_hub_panorama_scene, public_panos_hub_pano_f_cubemap_front, public_panos_hub_pano_b_cubemap_back, public_panos_hub_pano_l_cubemap_left, public_panos_hub_pano_r_cubemap_right, public_panos_hub_pano_u_cubemap_up, public_panos_hub_pano_d_cubemap_down, public_panos_hub_thumb_thumbnail [EXTRACTED 1.00]
- **Sanh 1 360° Cubemap Faces & Thumbnail Forming Admissions & One UMT Hub Corridor Panorama** — public_panos_sanh1_pano_b_cubemap_back, public_panos_sanh1_pano_d_cubemap_down, public_panos_sanh1_pano_f_cubemap_front, public_panos_sanh1_pano_l_cubemap_left, public_panos_sanh1_pano_r_cubemap_right, public_panos_sanh1_pano_u_cubemap_up, public_panos_sanh1_thumb_scene_thumbnail, public_panos_sanh1_thumb_scene_sanh1 [EXTRACTED 1.00]
- **Sanh 2 360° Cubemap Faces & Thumbnail Forming Central Atrium, Library Stairs & Exhibition Panorama** — public_panos_sanh2_pano_b_cubemap_back, public_panos_sanh2_pano_d_cubemap_down, public_panos_sanh2_pano_f_cubemap_front, public_panos_sanh2_pano_l_cubemap_left, public_panos_sanh2_pano_r_cubemap_right, public_panos_sanh2_pano_u_cubemap_up, public_panos_sanh2_thumb_scene_thumbnail, public_panos_sanh2_thumb_scene_sanh2 [EXTRACTED 1.00]
- **Brand-Compliant Slide Generation Pipeline** — _agents_skills_design_system_skill_slide_system, _agents_skills_design_system_skill_slide_search_bm25, _agents_skills_design_system_skill_contextual_decision_flow, _agents_skills_design_system_skill_duarte_sparkline_pattern_breaking, _agents_skills_design_system_skill_chartjs_integration, _agents_skills_design_system_skill_slide_token_validator [EXTRACTED 1.00]
- **Strategic HTML Slides Knowledge Base** — agents_skills_design_references_slides_reference, agents_skills_design_references_slides_create, agents_skills_design_references_slides_strategies, agents_skills_design_references_slides_copywriting_formulas, agents_skills_design_references_slides_layout_patterns, agents_skills_design_references_slides_html_template [EXTRACTED 1.00]
- **Slides Skill Knowledge Base Architecture** — agents_skills_slides_skill_slides_skill, agents_skills_slides_references_create_doc, agents_skills_slides_references_html_template_doc, agents_skills_slides_references_layout_patterns_doc, agents_skills_slides_references_copywriting_formulas_doc, agents_skills_slides_references_slide_strategies_doc [EXTRACTED 1.00]
- **Three-Layer Design Token Architecture** — _agents_skills_design_system_references_token_architecture_three_layer_system, _agents_skills_design_system_references_primitive_tokens_primitive_tokens, _agents_skills_design_system_references_semantic_tokens_semantic_tokens, _agents_skills_design_system_references_component_tokens_component_tokens [EXTRACTED 1.00]
- **7 cubemap faces and thumbnail forming the UMT Library Mezzanine Zone 2 (thuvien2) 360° panorama scene** — public_panos_thuvien2_pano_f_thuvien2_panorama_scene, public_panos_thuvien2_pano_b_cubemap_back, public_panos_thuvien2_pano_d_cubemap_down, public_panos_thuvien2_pano_f_cubemap_front, public_panos_thuvien2_pano_l_cubemap_left, public_panos_thuvien2_pano_r_cubemap_right, public_panos_thuvien2_pano_u_cubemap_up, public_panos_thuvien2_thumb_scene_thumbnail [EXTRACTED 1.00]
- **7 cubemap faces and thumbnail forming the UMT Library Zone 1 (thuvien) 360° panorama scene** — public_panos_thuvien_pano_f_thuvien_panorama_scene, public_panos_thuvien_pano_b_cubemap_back, public_panos_thuvien_pano_d_cubemap_down, public_panos_thuvien_pano_f_cubemap_front, public_panos_thuvien_pano_l_cubemap_left, public_panos_thuvien_pano_r_cubemap_right, public_panos_thuvien_pano_u_cubemap_up, public_panos_thuvien_thumb_scene_thumbnail [EXTRACTED 1.00]
- **7 cubemap faces and thumbnail forming the UMT Admissions Consulting Room (tuyensinh) 360° panorama scene** — public_panos_tuyensinh_pano_f_tuyensinh_panorama_scene, public_panos_tuyensinh_pano_b_cubemap_back, public_panos_tuyensinh_pano_d_cubemap_down, public_panos_tuyensinh_pano_f_cubemap_front, public_panos_tuyensinh_pano_l_cubemap_left, public_panos_tuyensinh_pano_r_cubemap_right, public_panos_tuyensinh_pano_u_cubemap_up, public_panos_tuyensinh_thumb_scene_thumbnail [EXTRACTED 1.00]
- **UI Styling Three-Layer Architecture** — agents_skills_ui_styling_skill_ui_styling_skill, agents_skills_ui_styling_skill_shadcn_ui_layer, agents_skills_ui_styling_skill_tailwind_css_layer, agents_skills_ui_styling_references_canvas_design_system_doc [EXTRACTED 1.00]
- **UI/UX Pro Max Design System Generation Pipeline** — agents_skills_ui_ux_pro_max_skill_search_py, agents_skills_ui_ux_pro_max_skill_query_contract, agents_skills_ui_ux_pro_max_skill_design_dials, agents_skills_ui_ux_pro_max_skill_master_overrides_pattern [EXTRACTED 1.00]
- **UMT Design Token & HUD Governance** — design_brand_palette, design_semantic_tokens_rule, design_hud_components, _agents_subagents_ui_hud_developer_agent [EXTRACTED 1.00]
- **Ground Floor & Library Connected Campus Spaces on Master Architectural Blueprint (sơ đồ.jpg)** — umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildatriumscene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildlibraryhallscene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildlibraryscene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildcoffee1scene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildadmissionsofficescene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildonehubinteriorscene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildlobby1scene, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_buildauditoriumscene [EXTRACTED 1.00]
- **Multi-Modal 3D Player Locomotion, Spherical Camera & Minimap Teleportation Pipeline** — umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_player_state, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_cam_ctrl, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_setupinputlisteners, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_updateplayerandcamera, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_getfloorheightat, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_teleportplayer, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_settourmode, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_drawminimap [EXTRACTED 1.00]
- **12-Room Polymorphic Lighting/Show Effect & Dynamic Canvas Media Switcher** — umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_room_config, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_switchcampusroom, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_toggleshoworprojector, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_nextmediaslide, umt_3d_virtual_campus_tour_a_kh_ng_gian_3d_top_nav_header [EXTRACTED 1.00]
- **UMT Subagent Orchestration Triad** — gemini_orchestration_protocol, _agents_subagents_3d_scene_architect_agent, _agents_subagents_ui_hud_developer_agent, _agents_subagents_perf_auditor_agent [EXTRACTED 1.00]
- **Adaptive and Accessible UI Design Principles** — agents_skills_ui_styling_references_shadcn_accessibility_focus_management_and_indicators, agents_skills_ui_styling_references_shadcn_accessibility_wcag_color_contrast, agents_skills_ui_styling_references_shadcn_accessibility_reduced_motion_support, agents_skills_ui_styling_references_tailwind_responsive_mobile_first_breakpoint_system [INFERRED 0.85]
- **Brand Asset Governance & Compliance Workflow** — agents_skills_brand_references_approval_checklist_asset_approval_checklist, agents_skills_brand_references_consistency_checklist_doc, agents_skills_brand_references_asset_organization_asset_organization_guide, agents_skills_brand_skill_validate_asset, agents_skills_brand_skill_extract_colors [INFERRED 0.85]
- **shadcn/ui Accessible Themeable Component Architecture** — agents_skills_ui_styling_references_shadcn_accessibility_radix_ui_primitives, agents_skills_ui_styling_references_shadcn_components_form_and_input_components, agents_skills_ui_styling_references_shadcn_components_overlays_and_dialogs, agents_skills_ui_styling_references_shadcn_theming_cva_component_variants, agents_skills_ui_styling_references_shadcn_theming_css_variable_system [INFERRED 0.85]
- **Vanilla Three.js VRAM & Contract Enforcement** — gemini_vanilla_threejs_architecture, gemini_room_contract_vram, _agents_subagents_3d_scene_architect_agent, _agents_subagents_perf_auditor_agent, _agents_skills_antigravity_threejs_skills_references_detailed_guide_production_optimization [INFERRED 0.85]
- **Seamless Multi-Channel Room Surface PBR Texture Sets (Carpet, Fabric, Tile, Wood-Floor)** — public_textures_carpet_color_texture, public_textures_carpet_normal_texture, public_textures_carpet_roughness_texture, public_textures_fabric_color_texture, public_textures_fabric_roughness_texture, public_textures_tile_normal_texture, public_textures_tile_roughness_texture, public_textures_wood_floor_color_texture, public_textures_wood_floor_normal_texture, public_textures_wood_floor_roughness_texture [INFERRED 0.95]
- **Brand Visual Identity Standards** — agents_skills_brand_references_visual_identity_doc, agents_skills_brand_references_color_palette_management_guide, agents_skills_brand_references_typography_specifications_doc, agents_skills_brand_references_logo_usage_rules_doc [INFERRED 0.95]
- **UMT Virtual Tour Architectural Room Surface PBR Material Library** — public_textures_carpet_color_carpet_pbr_material, public_textures_fabric_color_fabric_pbr_material, public_textures_metal_roughness_metal_pbr_material, public_textures_plaster_roughness_plaster_pbr_material, public_textures_tile_normal_tile_pbr_material, public_textures_wood_floor_color_wood_floor_pbr_material, public_textures_wood_color_wood_pbr_material, public_textures_wood_floor_color_room_surface_pbr_library [INFERRED 0.95]
- **CSS-Variable-to-Tailwind Design Token Pipeline** — agents_skills_ui_styling_references_shadcn_theming_css_variable_system, agents_skills_ui_styling_references_shadcn_theming_hsl_channel_color_format, agents_skills_ui_styling_references_tailwind_customization_theme_directive, agents_skills_ui_styling_references_tailwind_customization_tailwind_config_ts [INFERRED 0.95]
- **UMT Visual Brand Identity & Logo Asset Family (#002D74, #ED1B30, #53C8E9)** — public_panos_logo_primary_brand_slide, public_panos_logo_secondary_transparent_logo, public_panos_umt_logo_brand_mark, public_rooms__assets_umt_screen_wallpaper_texture, public_panos_logo_primary_color_palette [INFERRED 0.95]
- **UMT Multi-Floor Architectural & Exhibition Floor Plans (Ground, Floor 2, Floor 9)** — public_panos_so_do_floor_map, public_panos_lau_2_floor_plan, public_panos_lau_9_floor_plan [INFERRED 0.95]

## Communities (192 total, 42 thin omitted)

### Community 0 - "resizeImage.js"
Cohesion: 0.19
Nodes (23): FrameCropModal(), fullUrl(), thumbUrl(), aspectRatioStatus(), canvasToWebpBlob(), clamp(), computeCropOutputSize(), computeDrawTransform() (+15 more)

### Community 1 - "CulturalDetailModal.jsx"
Cohesion: 0.20
Nodes (18): CulturalDetailModal(), formatViDate(), readLocalReflections(), SECTION_TABS, writeLocalReflections(), BookCoverVector(), GlassArcGauge(), LotusUncleHoBadge() (+10 more)

### Community 2 - "design_system.py"
Cohesion: 0.07
Nodes (14): _contrast_ratio(), _derive_dark_palette(), _filter_anti_patterns_for_mode(), _palette_is_dark(), _query_wants_dark(), _relative_luminance(), _resolve_color_mode(), _select_palette_for_mode() (+6 more)

### Community 3 - "Floor Shells & Building Kit"
Cohesion: 0.05
Nodes (70): BOARD_Z, build(), CENTER, CLUSTERS, GATE, HALL_WALLS, meta, NW (+62 more)

### Community 4 - "app/page.js"
Cohesion: 0.20
Nodes (15): CampusWorld3D, HomePage(), Tour(), VirtualTour, loadCharacterFile(), shouldOpenPortalByDefault(), CHARACTER_STORAGE_KEY, clipRole() (+7 more)

### Community 5 - "shadcn/ui CLI & Tests"
Cohesion: 0.05
Nodes (3): main(), ShadcnInstaller, TestShadcnInstaller

### Community 6 - "Unity Room Bridge Editor"
Cohesion: 0.05
Nodes (11): UmtVirtualTour.Editor, UmtRoomBridge, CampusFloor, CampusManifest, CampusRoomPlacement, UmtDoor, UmtFrame, UmtManifest (+3 more)

### Community 7 - "scripts/core.py"
Cohesion: 0.06
Nodes (31): BM25, _contains_phrase(), detect_domain(), _domain_keywords(), _exact_match_diagnostic(), _exact_row_identity(), _exact_stack_identifier(), _file_signature() (+23 more)

### Community 8 - "UI/UX Data Quality Validation"
Cohesion: 0.07
Nodes (43): read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors, _catalog_date(), _check_app_interface_contract(), _check_catalog_contract() (+35 more)

### Community 9 - "loader.js"
Cohesion: 0.08
Nodes (60): 1. Mode B Blueprint — Bootstrapping a Brand-New Virtual Tour Website, loadRoom(), arrayBufferToBase64(), PhotoTo3DStudio(), slugifyId(), triggerDownload(), floorRooms(), loadRoomData() (+52 more)

### Community 10 - "ctx.js"
Cohesion: 0.18
Nodes (10): createCanvas(), createStub2D(), createStubCanvas(), canvas, noop(), PALETTE, seed(), floor3() (+2 more)

### Community 11 - "roomEdit.test.js"
Cohesion: 0.07
Nodes (53): A. Four 3D Spatial Transition Primitives, floorMessages(), axes(), pointInPolygon(), pointSegDist(), polygonContainsRect(), project(), rectCorners() (+45 more)

### Community 12 - "Floor Layout Editor"
Cohesion: 0.13
Nodes (32): buildRoomPieceState(), firstChangedFloor(), floorIssues(), FloorWorkspace(), fmt(), inRect(), LayoutEditor(), doSave() (+24 more)

### Community 13 - "Starter Design Tokens JSON"
Cohesion: 0.05
Nodes (53): $type, $value, $type, $value, $type, $value, $type, $value (+45 more)

### Community 14 - "studio3d.js"
Cohesion: 0.24
Nodes (16): dynamic, POST, HttpError, applyStudioPlacement(), assertRoomWritable(), buildAiPrompt(), createJobDir(), ensureInside() (+8 more)

### Community 15 - "CampusWorld3D Main Scene"
Cohesion: 0.10
Nodes (38): buildEnvironment(), buildInfoPoints(), buildPlayer(), buildPreviewShell(), buildSpots(), CampusWorld3D(), COLORS, FACING_ROT (+30 more)

### Community 16 - "Server HTTP & Backup APIs"
Cohesion: 0.16
Nodes (27): POST, POST, dynamic, GET, createLimiter(), attempt(), check(), fail() (+19 more)

### Community 17 - "Standalone 3D Campus Prototype"
Cohesion: 0.08
Nodes (46): addCartoonEdge, animate (Main RequestAnimationFrame Render & NPC Loop), Full-Screen Interactive Architectural Blueprint Modal (#blueprint-modal), build3DCharacterAvatar, buildAdmissionsOfficeScene (Admissions Office, Teddy Bear Tree & Lucky Spin Wheel), buildAtriumScene (Grand Atrium, UMT+ Library Stairs, Bookstore & 6 Exhibition Pods), buildAuditoriumScene (Grand Auditorium, LED Stage & 14 Truss Spotlights), buildClassroom8Scene (8th Floor Lecture Classroom & Projector Stage) (+38 more)

### Community 18 - "Design Skill References"
Cohesion: 0.05
Nodes (37): 22 Art Direction Styles, Banner Sizes & Art Direction Styles Reference, CIP Deliverable Guide, CIP Office, Apparel, Vehicle & Event Specs, CIP Stationery & Print Specifications, CIP Deliverable Categories, CIP Design Reference, CIP Base Mockup Prompt Structure (+29 more)

### Community 19 - "json"
Cohesion: 0.04
Nodes (30): test_sync_parses_bundled_starter_template(), build_cip_prompt(), check_logo_required(), generate_cip_set(), generate_with_nano_banana(), load_env(), load_logo_image(), main() (+22 more)

### Community 20 - "Image Upload & Library API"
Cohesion: 0.19
Nodes (19): isFile(), POST, sizeField(), textField(), dynamic, GET, notFound(), IMAGE_CONTENT_TYPES (+11 more)

### Community 21 - "cip/core.py"
Cohesion: 0.06
Nodes (13): BM25, detect_domain(), get_cip_brief(), _load_csv(), search(), search_all(), _search_csv(), BM25 (+5 more)

### Community 22 - "test_native_desktop_stack_freshness.py"
Cohesion: 0.08
Nodes (3): TestFixtureValidation, TestMetricMath, TestThresholdGate

### Community 23 - "PBR Surface Materials"
Cohesion: 0.10
Nodes (33): EnvironmentPreview3D(), makeSkyTexture(), detectQuality(), hasDom(), KIND_PARAMS, liveStores, PBR_ONLY, setSurfaceAnisotropy() (+25 more)

### Community 24 - "unityGlb.js"
Cohesion: 0.12
Nodes (30): 4. Complete 2-Way Unity `.glb` Round-Trip Workflow, Step-by-Step Round-Trip Rules, disposeMaterial(), applyUnityGlbMetaOverrides(), canUniteBoxes(), classifyOuterWallMesh(), compactRepeatedMeshes(), computeRootBox() (+22 more)

### Community 25 - "Reasoning Contract Validation"
Cohesion: 0.06
Nodes (13): DesignSystemGenerator, apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), _validate_action(), TestReasoningMatch, read_rows(), split_values() (+5 more)

### Community 26 - "Library Mezzanine 360° Panos"
Cohesion: 0.09
Nodes (36): thuvien2/pano_b.jpg — Library Mezzanine Back Face (Concrete Column, Newspaper Rack & Study Desks), Newspaper Periodical Rack, Cylindrical Concrete Column & Mezzanine Study Counters, thuvien2/pano_d.jpg — Library Mezzanine Down Face (Grey & Circular Royal-Blue Carpet with Floor Power Box), Library Circulation Reception Desk & Blue Glass LIBRARY / UMT Mezzanine Balustrade, thuvien2/pano_f.jpg — Library Mezzanine Front Face (Circulation Desk, Red Bonsai & Blue LIBRARY Balustrade), UMT Library Mezzanine Zone 2 360 Panorama Scene (thuvien2), thuvien2/pano_l.jpg — Library Mezzanine Left Face (Curved Low Bookshelves, UMT Sailboat Model & Study Booths), Curved Low Wooden Bookshelves with UMT Sailboat Model & Enclosed Study Booths (+28 more)

### Community 27 - "contract.js"
Cohesion: 0.09
Nodes (53): Required 5-Step Pipeline, shapesOf(), PlanView(), checkDoors(), checkFrames(), checkIdList(), checkPoints(), checkSeats() (+45 more)

### Community 28 - "Icon: Generate"
Cohesion: 0.11
Nodes (13): apply_color(), apply_viewbox_size(), extract_svgs(), generate_batch(), generate_icon(), generate_sizes(), load_env(), main() (+5 more)

### Community 29 - "Design System: Component Specs"
Cohesion: 0.06
Nodes (27): Alert Component Spec, Badge Component Spec, Button Component Spec, Card Component Spec, Dialog Component Spec, Input Component Spec, Table Component Spec, Alert Tokens (+19 more)

### Community 30 - "Html Token Validator"
Cohesion: 0.13
Nodes (12): get_context(), is_allowed_exception(), is_allowed_rgba(), is_inside_block(), load_css_variables(), main(), print_result(), print_summary() (+4 more)

### Community 32 - "Engagement & Dashboard API"
Cohesion: 0.24
Nodes (22): addImageComment(), badInput(), buildDashboardSummary(), cleanAuthorName(), cleanCommentContent(), ensureAnalytics(), ensureEngagement(), getDateStr() (+14 more)

### Community 33 - "Static Asset Streaming API"
Cohesion: 0.16
Nodes (20): isFile(), POST, dynamic, GET, notFound(), ASSET_CONTENT_TYPES, ASSET_FILE_RE, ASSET_ID_RE (+12 more)

### Community 34 - "Coffee Lounge 360° Panos"
Cohesion: 0.10
Nodes (28): Coffee Cubemap Back Face (Lounge Sofas, Fluted Wall & UMT Campus Aerial Mural), Modular Grey Lounge Sofas & Cylindrical Wood-Slatted Ceiling Light Drum, Framed UMT Campus Aerial Rendering & You Make Tomorrow Standee, Coffee Cubemap Down Face (Square Beige Porcelain Floor Tiles), Marble Bistro Tables with Colorful Perforated Chairs (Yellow, Lime Green, Orange), UMT Campus Coffee Panorama Scene (360° Cubemap), Coffee Cubemap Front Face (Main Café Bistro Seating & Cylindrical Concrete Column), Suspended Curved Bronze-Trimmed LED Ring Chandelier (+20 more)

### Community 35 - "Floorplan, Flow & 360° Virtual Tour Builder"
Cohesion: 0.08
Nodes (23): 2. Floor Shell Template (`public/floors/<floorId>/shell.js`), 3. 3D Room Template (`public/rooms/<roomId>.js`), 4. Verification Gate Checklist, Architecture Blueprint & Code Templates (Update & New Web), 1. 2D Floorplan (`sơ đồ`) → 3D Floor Coordinate System, 2. Navigation Flowchart (`lưu đồ`) → Spatial & Hotspot Graph, 3. 360° Panoramic Photos (`ảnh 360`) → Hotspots & 3D Room Reconstruction, A. Cubemap Asset Layout (+15 more)

### Community 36 - "3D Web & Agent Guidelines"
Cohesion: 0.09
Nodes (19): 3d-web-experience Skill, 3D Stack Selection (Spline, R3F, Vanilla Three.js, Babylon.js), antigravity-design-expert Skill, Three.js Skills Detailed Guide, LOD, InstancedMesh, GLTFLoader & Resource Disposal, antigravity-threejs-skills Skill, 3d-scene-architect Subagent, perf-auditor Subagent (+11 more)

### Community 37 - "Tailwind & shadcn Styling Docs"
Cohesion: 0.08
Nodes (21): WCAG Color Contrast, Global Border Radius Customization, Multi-Theme Data Attributes, Tailwind Custom Plugin API, @custom-variant Directive, Official Tailwind Plugins, tailwind.config.ts Configuration, Tailwind CSS Customization (+13 more)

### Community 38 - "VisualRoomInspector.jsx"
Cohesion: 0.10
Nodes (31): fmt(), PropLabelInput(), RoomPropsPanel(), assignFrameExhibit(), buildLibraryItems(), fmt(), QUICK_BLOCK_BUTTONS, removeFrameExhibit() (+23 more)

### Community 39 - "VirtualTour.jsx"
Cohesion: 0.15
Nodes (26): CARDINAL_LABELS, clamp(), dirFromYawPitch(), nextNodeId(), PanoPreview360(), round1(), Tour360Editor(), doSave() (+18 more)

### Community 40 - "react"
Cohesion: 0.07
Nodes (47): AdminPage(), metadata, AppError(), isStaleChunkError(), GlobalError(), AdminApp(), ALL_SCREENS, ExhibitsScreen() (+39 more)

### Community 41 - "shell1.test.js"
Cohesion: 0.14
Nodes (17): CAM_INSET, CAMERA_FOV, cameraFits(), crossings(), CUT_MARGIN, cutConstant(), cutHeightOf(), floorCuts() (+9 more)

### Community 42 - "Atomic JSON Storage Engine"
Cohesion: 0.13
Nodes (28): publishDraft(), assertName(), COMPACT_NAMES, ConflictError, createStore(), atomicWrite(), backupCurrent(), backupFilesOf() (+20 more)

### Community 43 - "isObj"
Cohesion: 0.27
Nodes (16): cleanStr(), isObj(), normalizeOverrides(), normCustomPoint(), normCustomPoints(), normList(), normOverride(), normPoint() (+8 more)

### Community 44 - "normalizeLayout"
Cohesion: 0.16
Nodes (15): loadTourData(), fetchPublicData(), inflightByFetch, load(), isEndpoint(), normalizeExhibits(), normalizeImages(), normalizeLayout() (+7 more)

### Community 45 - "Design System Token Docs"
Cohesion: 0.10
Nodes (16): Component Specifications, Component Tokens, Primitive Tokens, Semantic Tokens, States and Variants, Tailwind Integration, Token Architecture, W3C DTCG Token Format (+8 more)

### Community 46 - "json"
Cohesion: 0.13
Nodes (36): dynamic, GET, getDirSize(), PATCH, POST, dynamic, GET, GET (+28 more)

### Community 47 - "3D Exhibit Frame Manager"
Cohesion: 0.11
Nodes (23): loadSceneColors(), cssVar(), tokenHex(), CHECK_INTERVAL_MS, chooseLevel(), createExhibitManager(), dispose(), nearest() (+15 more)

### Community 48 - "search-slides.py"
Cohesion: 0.27
Nodes (5): format_context(), format_result(), main(), search(), search_all()

### Community 49 - "Design Tokens Starter Schema"
Cohesion: 0.09
Nodes (22): $type, $value, $type, $value, $type, $value, $type, $value (+14 more)

### Community 50 - "TailwindConfigGenerator"
Cohesion: 0.03
Nodes (5): main(), TailwindConfigGenerator, _strip_to_object(), TestGeneratedConfigIsValidJs, TestTailwindConfigGenerator

### Community 51 - "roomEdit.js"
Cohesion: 0.07
Nodes (92): Badge(), CoordField(), RoomContent(), SpecsField(), TextField(), fmt(), keyOf(), NS (+84 more)

### Community 52 - "Room Custom Props Builder"
Cohesion: 0.25
Nodes (20): addBox(), blockMaterial(), buildBench(), buildCustomBlock(), buildDivider(), buildGlassCase(), buildGlbBase(), buildInfoDesk() (+12 more)

### Community 53 - "vitest"
Cohesion: 0.06
Nodes (23): byNatural(), listUnityRoomOverrides(), readValidRoomIds(), readValidShellIds(), scanGlbDir(), PLAYER_CLEARANCE, PLAYER_RADIUS, three (+15 more)

### Community 54 - "Ground Lobby 360° Panos"
Cohesion: 0.10
Nodes (22): Sanh 1 Cubemap Back Face (One UMT Hub Entrance & Standee Poster), One UMT Hub Student Support Center (Glass Office, Curved Wood Column & Standee Poster), Sanh 1 Cubemap Down Face (Diagonal Terrazzo Corridor Floor Tiles), Phòng Tiếp Đón Phụ Huynh - Học Sinh (Glass Consultation Room, Framed Campus Render & Brochure Rack), Sanh 1 Cubemap Front Face (Admissions Parent-Student Reception Lounge), Sanh 1 Cubemap Left Face (One UMT Hub Workspace & Corridor Toward Elevator Hall), Sanh 1 Cubemap Right Face (Wood Louver Partition & Corridor Toward Main Entrance), Sanh 1 Cubemap Up Face (Terracotta Textured Plaster Ceiling & Linear HVAC Diffusers) (+14 more)

### Community 55 - "UMT Brand Palette Generator"
Cohesion: 0.11
Nodes (20): BRAND, cyan, file, fs, hex(), K, lum(), mix() (+12 more)

### Community 56 - "umt-kit.js"
Cohesion: 0.12
Nodes (20): addOutline(), alongX(), box(), buildWalls(), CEILING_COLOR, createLushPottedPlant(), createStylizedBox, FACING_ROT (+12 more)

### Community 57 - "CC0 PBR Floor Textures"
Cohesion: 0.13
Nodes (21): Architectural Carpet Surface PBR Material, Carpet PBR Albedo/Color Map (Neutral Speckled Loop-Pile Base), Carpet PBR Tangent-Space Normal Map (Fine Woven Pile), Carpet PBR Roughness Map (Matte Woven Carpet Pile), Architectural Fabric / Upholstery Surface PBR Material, Fabric PBR Albedo/Color Map (Neutral Ribbed Textile Weave), Fabric PBR Roughness Map (Horizontal Ribbed Textile Weave), Architectural Brushed Metal Surface PBR Material (+13 more)

### Community 58 - "Slide Search & Theme Core"
Cohesion: 0.16
Nodes (9): calculate_pattern_break(), detect_domain(), get_background_config(), get_color_for_emotion(), get_layout_for_goal(), get_typography_for_slide(), _load_decision_csv(), search_with_context() (+1 more)

### Community 60 - "csv"
Cohesion: 0.09
Nodes (12): generate_css_for_background(), get_background_image(), get_curated_images(), get_overlay_css(), get_pexels_search_url(), load_backgrounds_config(), load_brand_colors(), main() (+4 more)

### Community 61 - "Templates: Design Tokens Starter"
Cohesion: 0.11
Nodes (19): $type, $value, background, foreground, muted-foreground, primary, primary-hover, secondary (+11 more)

### Community 62 - "Ui Styling SKILL"
Cohesion: 0.12
Nodes (16): Canvas Design Movements, Canvas Design System, OKLCH Intentional Color System, UI Styling Scripts Requirements, UI Styling Test Requirements, React Hook Form + Zod Validation Pattern, shadcn_add.py, shadcn/ui Component Layer (+8 more)

### Community 63 - "visitorJourney.test.js"
Cohesion: 0.13
Nodes (26): cameraMode(), CEILING_CAM_CLEARANCE, clampLookPitch(), clampThirdCamY(), dragLook(), EYE_HEIGHT, FIRST_PERSON, FIRST_PERSON_NEAR (+18 more)

### Community 64 - "ExhibitPanel.jsx"
Cohesion: 0.36
Nodes (14): ExhibitPanel(), formatCommentTime(), getInitial(), fetchExhibitEngagement(), generateRandomId(), getSavedAuthorName(), getSessionId(), getStorage() (+6 more)

### Community 65 - "Templates: Design Tokens Starter"
Cohesion: 0.12
Nodes (16): $type, $value, $type, $value, $type, $value, $type, $value (+8 more)

### Community 67 - "props.test.js"
Cohesion: 0.20
Nodes (3): FakeLoader, SlowLoader, STUDIO

### Community 68 - "findInvalidOverrides"
Cohesion: 0.13
Nodes (16): findInvalidOverrides(), FLOOR_SURFACE_KINDS, OVERRIDE_LIMITS, PROP_KINDS, PROP_MATERIALS, ROOM_OVERRIDE_KEYS, SHELL_OVERRIDE_KEYS, CONTENT_LIMITS (+8 more)

### Community 69 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, dev:test, smoke, start, test, test:contract (+1 more)

### Community 70 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, gsap@^3.12.5, lucide-react@^0.460.0, react@^19.0.0, react-dom@^19.0.0, three@^0.170.0, gsap, react-dom

### Community 71 - "build_umt_doc.py"
Cohesion: 0.18
Nodes (15): add_content(), add_field(), borders_all(), build(), build_cover(), build_footer(), build_header(), cell_text() (+7 more)

### Community 73 - "FrameAssigner.jsx"
Cohesion: 0.11
Nodes (37): acceptsImage(), baseName(), FrameAssigner(), applyCroppedToFrame(), save(), Plan(), Preview(), round2() (+29 more)

### Community 74 - "perfStats.js"
Cohesion: 0.21
Nodes (9): PerfOverlay(), createPerfStats(), FPS_WINDOW_MS, FRAME_WINDOW_MS, isTypingTarget(), PERF_STORAGE_KEY, perfForcedByUrl(), readPerfPref() (+1 more)

### Community 75 - "api.js"
Cohesion: 0.09
Nodes (41): emptyFloor(), Field(), FloorSettings(), addFloor(), doSave(), firstInvalid(), runTask(), uploadPlan() (+33 more)

### Community 77 - "Panos: Lau 9"
Cohesion: 0.17
Nodes (15): Floor 2 Architectural Blueprint (lau_2.jpg), Naturally Ventilated Perimeter Corridors (HÀNH LANG THÔNG THOÁNG TỰ NHIÊN), 8 Multi-Purpose Rooms Grid (PHÒNG ĐA NĂNG), Floor 2 Vertical Circulation & Service Core (Elevators, Stairs, WC NAM/NỮ, P. KỸ THUẬT, TẠP VỤ, KHO), Floor 9 Auditorium Architectural Blueprint (lau_9.jpg), Adjustable-Height Auditorium Stage (GIẢNG ĐƯỜNG ±1m), 286-Seat Tiered Auditorium (HỘI TRƯỜNG 286 CHỖ), Projector Control Booth & Under-Tier Equipment Storage (PHÒNG KỸ THUẬT MÁY CHIẾU & KHO DỤNG CỤ) (+7 more)

### Community 78 - "Brand: Extract Colors"
Cohesion: 0.22
Nodes (11): calculateCompliance(), colorDistance(), displayPalette(), extractHexColors(), findNearestBrandColor(), fs, generateImageMagickCommand(), hexToRgb() (+3 more)

### Community 79 - "Brand: Validate Asset"
Cohesion: 0.25
Nodes (13): checkManifest(), formatBytes(), formatOutput(), fs, main(), parseFilename(), path, RULES (+5 more)

### Community 80 - "Templates: Design Tokens Starter"
Cohesion: 0.19
Nodes (14): $type, $value, $type, $value, $type, $value, primitive, radius (+6 more)

### Community 81 - "unity-bridge/page.js"
Cohesion: 0.47
Nodes (5): UnityBridge, UnityBridgeBody(), UnityBridgePage(), next@^15.3.0, next

### Community 83 - "design_system.py"
Cohesion: 0.05
Nodes (18): ansi_ljust(), _detect_page_type(), format_ascii_box(), format_markdown(), format_master_md(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides() (+10 more)

### Community 84 - "skillTools.test.js"
Cohesion: 0.05
Nodes (31): averageColRgba(), averageRowRgba(), FACE_DEFS, loadSharp(), padEquirectBuffer(), renderCubemapFace(), sliceEquirectToCubemap(), averageRowRgba() (+23 more)

### Community 85 - "Templates: Design Tokens Starter"
Cohesion: 0.15
Nodes (12): component, $type, $value, dark, semantic, $schema, $type, $value (+4 more)

### Community 86 - "Slides: Copywriting Formulas"
Cohesion: 0.15
Nodes (11): AIDA (Attention-Interest-Desire-Action), Before-After-Bridge (BAB), Cost of Inaction, Copywriting Formulas, FAB (Features-Advantages-Benefits), Headline Patterns, PAS (Problem-Agitate-Solution), Slide Strategies (+3 more)

### Community 87 - "Ui Styling: Shadcn Accessibility"
Cohesion: 0.15
Nodes (11): @axe-core/react, Keyboard Navigation, ARIA Live Regions and Toast Announcements, Radix UI Primitives, shadcn/ui Accessibility Patterns, WAI-ARIA Design Patterns, shadcn/ui Button Component, Date Picker (Calendar + Popover + date-fns) (+3 more)

### Community 91 - "sceneItems.js"
Cohesion: 0.21
Nodes (21): applyFrameTransformOverrides(), applyIslandEdits(), applyRootTransformToObject(), boxCenter(), boxInRoot(), boxToPlain(), buildIslandTransformMatrices(), copyAttrFiltered() (+13 more)

### Community 92 - "HTML Slide Template"
Cohesion: 0.20
Nodes (12): Slides Create Command, Slide Animation Classes, Chart.js Integration, Slide CSS Variables & Tokens, HTML Slide Template, 16:9 Slide Deck Container, Slide Navigation & Progress Bar, Slide Card & Metric Variants (+4 more)

### Community 93 - "Design System: Embed Tokens"
Cohesion: 0.17
Nodes (8): args, fs, minimal, MINIMAL_TOKENS, path, projectRoot, tokensPath, wrapStyle

### Community 94 - "Design System: Validate Tokens"
Cohesion: 0.24
Nodes (11): extensions, formatReport(), fs, getFiles(), main(), parseArgs(), path, patterns (+3 more)

### Community 95 - "Templates: Design Tokens Starter"
Cohesion: 0.20
Nodes (12): $type, $value, bg, bg, padding, shadow, card, bg (+4 more)

### Community 96 - "schema.js"
Cohesion: 0.10
Nodes (41): angle(), ASSET_PREFIXES, CARDINAL, clampRange(), CONNECTION_RE, coord(), CUSTOM_POINT_FIELDS, ENV_COLOR_KEYS (+33 more)

### Community 98 - "license.test.js"
Cohesion: 0.21
Nodes (10): beVietnam, metadata, LicensePage(), metadata, TOUR_DATA, copyrightLine(), LICENSE_INFO, THIRD_PARTY_NOTICES (+2 more)

### Community 99 - "Rooms: Coffee1"
Cohesion: 0.12
Nodes (33): addCarraraRoundTableToParts(), addIcedCup(), addLimbSegment(), addSeatedBodyToParts(), addSeatedHeadToParts(), build(), buildArchBackrestGeo(), buildChairFrameGeo() (+25 more)

### Community 100 - "http.js"
Cohesion: 0.21
Nodes (16): dynamic, POST, dynamic, POST, POST, checkRateBucket(), checkRateLimit(), clearSessionCookie() (+8 more)

### Community 101 - "Banner Design SKILL"
Cohesion: 0.22
Nodes (8): 22 Art Direction Styles, Platform Banner Size Specifications, Banner Creation Workflow (5-Step), inject-brand-context.cjs (Banner Integration), AI Image Generation Brand Prompt Template, Starter Brand Palette & Accessibility Baseline, Starter UI Component & Spacing Tokens, Brand Guidelines Starter Template

### Community 102 - "Brand: Approval Checklist"
Cohesion: 0.24
Nodes (9): Asset Approval Checklist, Multi-Area Review Sign-off Gate, Color System Hierarchy, Color Palette Management, WCAG 2.1 Contrast & Luminance Calculation, Multi-Channel Brand Audit, Brand Consistency Checklist, Brand Skill (+1 more)

### Community 103 - "Inject Brand Context"
Cohesion: 0.31
Nodes (10): extractColorsFromTable(), extractCoreAttributes(), extractHexColors(), extractImageStyle(), extractTypography(), extractVoice(), fs, generatePromptAddition() (+2 more)

### Community 104 - "Sync Brand To Tokens"
Cohesion: 0.25
Nodes (8): adjustBrightness(), { execFileSync }, extractColorsFromMarkdown(), fs, generateColorScale(), main(), path, updateDesignTokens()

### Community 105 - "package.json"
Cohesion: 0.17
Nodes (14): devDependencies, autoprefixer@^10.4.20, postcss@^8.4.49, puppeteer-core@^23.11.1, tailwindcss@^3.4.17, vitest@^2.1.9, license, name (+6 more)

### Community 107 - "1 Shell"
Cohesion: 0.29
Nodes (10): build(), canvasTexture(), COLUMNS, ELEVATOR_PX, frame(), meta, OUTLINE, P() (+2 more)

### Community 109 - "Design System: Generate Tokens"
Cohesion: 0.36
Nodes (9): flattenTokens(), fs, generateCSS(), generateTailwind(), main(), parseArgs(), path, resolveReference() (+1 more)

### Community 110 - "Templates: Design Tokens Starter"
Cohesion: 0.20
Nodes (10): fg, font-size, hover-bg, button, $type, $value, $type, $value (+2 more)

### Community 111 - "Templates: Design Tokens Starter"
Cohesion: 0.20
Nodes (10): fast, normal, slow, $type, $value, $type, $value, duration (+2 more)

### Community 113 - "Design: Generate Tokens"
Cohesion: 0.36
Nodes (9): flattenTokens(), fs, generateCSS(), generateTailwind(), main(), parseArgs(), path, resolveReference() (+1 more)

### Community 116 - "loader.js"
Cohesion: 0.07
Nodes (41): DECAL_MAX_LIFT, DECAL_MAX_THICK, DECAL_MIN_LIFT, DECAL_OFFSET, isFloorDecalBox(), markFloorDecals(), applyOverride(), applySurfaceOverride() (+33 more)

### Community 117 - "roomGenerator.js"
Cohesion: 0.29
Nodes (9): ID_RE, clamp(), generateRoomModuleSource(), normalizeStudioRoomSpec(), oppositeWall(), RESERVED_IDS, sideWalls(), THEMES (+1 more)

### Community 118 - "enclosedCeilings.test.js"
Cohesion: 0.20
Nodes (8): findSkyLeaks(), FLOOR1_ROOM_IDS, FLOOR_IDS, isVisibleMeshHit(), ROOM_IDS, seedLayout, SKY_DIRS, url()

### Community 119 - "Viết tài liệu theo chuẩn UMT"
Cohesion: 0.29
Nodes (6): Chuẩn trình bày (bắt buộc giữ nguyên), Cấu trúc `content.json`, Ghi chú quan trọng, Quy trình làm việc, Viết tài liệu theo chuẩn UMT, Định dạng chữ trong dòng (`runs`)

### Community 121 - "build"
Cohesion: 0.17
Nodes (19): addColumnCap(), canvasTexture(), circleColliders(), createBookshelfRowTexture(), createCreamTileTexture(), createDoorSignTexture(), createLinearGrilleTexture(), createOneHubCarpetTexture() (+11 more)

### Community 122 - "parts"
Cohesion: 0.16
Nodes (16): addStation(), build(), createScreenTexture(), meta, buildFrames(), ceilingLedGrid(), createCartoonPersonNPC(), createCeiling() (+8 more)

### Community 125 - "Brand: Asset Organization"
Cohesion: 0.25
Nodes (8): Banner Output Path Convention, Post-Approval Archival Workflow, Asset Naming Convention, Asset Organization Guide, Asset Tagging System, Asset Manifest & Version Schema, K-Means Color Extraction & Compliance Validation, extract-colors.cjs

### Community 126 - "Templates: Design Tokens Starter"
Cohesion: 0.29
Nodes (8): padding-x, input, $type, $value, focus-ring, padding-x, $type, $value

### Community 127 - "calc-tour-coords.mjs"
Cohesion: 0.60
Nodes (5): bearingOnMap(), computeTourCoordinates(), normDeg(), r2(), r4()

### Community 128 - "wallOverridesSync.test.js"
Cohesion: 0.29
Nodes (3): COFFEE_SITE_OVERRIDE, loadRoom(), url()

### Community 130 - "DESIGN"
Cohesion: 0.29
Nodes (4): Shadows, Environment Maps, Tone Mapping & sRGB, Gentelella v4 Admin Theme, Tour 3D HUD, 360° Viewer & ExhibitPanel Styling, HUD & Modal Z-Order Layering

### Community 131 - "Brand: Update"
Cohesion: 0.38
Nodes (7): Extractable Brand Fields, Brand Theme Color Presets, /brand:update Workflow, 5-Step Brand Update & Token Sync, Brand Sync Workflow, inject-brand-context.cjs, sync-brand-to-tokens.cjs

### Community 134 - "room-preview/page.js"
Cohesion: 0.43
Nodes (6): CampusWorld3D, PreviewBody(), RoomPreviewPage(), fmt(), List(), RoomPreview()

### Community 136 - "World: Seats"
Cohesion: 0.48
Nodes (4): nearestSeat(), SEAT_RANGE, SEATED_EYE, seatView()

### Community 137 - "Panos: Logo Primary"
Cohesion: 0.43
Nodes (7): UMT Primary Logo Brand Guideline Slide 03 (logo-primary.png), UMT Wordmark & Converging Red/Cyan Chevron Emblem, UMT Official Brand Color Palette (#002D74 Pantone 288C, #ED1B30 Pantone 185 CP, #53C8E9 Pantone 2198 CP), UMT Horizontal Positive Logo Transparent Asset (logo-secondary.png), UMT Horizontal Brand Logo Overlay Asset (umt-logo.png), 3D Room Monitor Wallpaper Texture (umt-screen-wallpaper.png), UMT UNIVERSITY Vertical Monitor Screen Lockup

### Community 138 - "Brand: Logo Usage Rules"
Cohesion: 0.33
Nodes (5): Asset Directory & Metadata Structure, Partner Co-branding Guidelines, Logo Usage Rules, Logo Layout & Color Variants, Platform & Format Logo Specifications

### Community 140 - "Brand: Visual Identity"
Cohesion: 0.40
Nodes (5): Brand Guidelines Template, Brand Guidelines Document Structure, Core Visual Identity Elements, Visual Identity Basics, Visual Guidelines Template

### Community 141 - "Templates: Design Tokens Starter"
Cohesion: 0.60
Nodes (5): $type, $value, border, border, border

### Community 142 - "Templates: Design Tokens Starter"
Cohesion: 0.60
Nodes (5): radius, radius, radius, $type, $value

### Community 143 - "Templates: Design Tokens Starter"
Cohesion: 0.60
Nodes (5): lg, $type, $value, lg, lg

### Community 144 - "Templates: Design Tokens Starter"
Cohesion: 0.60
Nodes (5): sm, sm, sm, $type, $value

### Community 146 - "Banner Sizes And Styles"
Cohesion: 0.50
Nodes (3): Print Banner Specifications, Banner Sizes & Art Direction Styles Reference, Banner Design Skill

### Community 147 - "Brand: Messaging Framework"
Cohesion: 0.50
Nodes (3): Messaging Framework, Layered Elevator Pitches & Audience Matrix, Messaging Hierarchy Cascade

### Community 148 - "Brand: Typography Specifications"
Cohesion: 0.50
Nodes (3): Typography CSS Variables & Tailwind Theme, Typography Specifications, Major Third Type Scale (1.25 Ratio)

### Community 149 - "Brand: Voice Framework"
Cohesion: 0.50
Nodes (3): 3-Step Voice Development Process, Brand Voice Framework, Four Voice Spectrums

### Community 150 - "FrameAssigner"
Cohesion: 0.10
Nodes (39): saveMeta(), EditPanel(), submit(), EMPTY_BATCH_META, FolderButton(), FolderOptions(), ImageLibrary(), addFiles() (+31 more)

### Community 151 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (4): padding-y, padding-y, $type, $value

### Community 152 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (4): xl, xl, $type, $value

### Community 153 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (4): $type, $value, none, none

### Community 154 - "Ui Styling: Shadcn Accessibility"
Cohesion: 0.50
Nodes (3): Accessible Form Patterns, Form and Input Components, React Hook Form and Zod Form Validation

### Community 155 - "auditorium.js"
Cohesion: 0.27
Nodes (8): build(), createLedTexture(), LED, meta, rowX(), SEAT_ENDS, SEATS, tierTop()

### Community 156 - "Jsconfig"
Cohesion: 0.50
Nodes (3): compilerOptions, baseUrl, paths

### Community 158 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): $type, $value, 16

### Community 159 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): $type, $value, 1

### Community 160 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): $type, $value, 3

### Community 161 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): $type, $value, 8

### Community 162 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): destructive, $type, $value

### Community 163 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): destructive-foreground, $type, $value

### Community 164 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): muted, $type, $value

### Community 165 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): primary-foreground, $type, $value

### Community 166 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): ring, $type, $value

### Community 167 - "Templates: Design Tokens Starter"
Cohesion: 0.67
Nodes (3): secondary-foreground, $type, $value

### Community 198 - "data/[name]/route.node.js"
Cohesion: 0.40
Nodes (4): dynamic, etagMatches(), GET, PUBLIC_FILES

### Community 199 - "smoke.mjs"
Cohesion: 0.25
Nodes (4): OUT_DIR, scenarios, sleep(), waitForCanvas()

### Community 200 - "admissions.js"
Cohesion: 0.43
Nodes (7): addTeddy(), build(), createAdmissionsArtTexture(), createCertificateFrameTexture(), createLuckyWheelTexture(), createPinkCeilingBow(), meta

### Community 201 - "atrium.js"
Cohesion: 0.48
Nodes (6): build(), createAtriumPosterTexture(), createLibraryRailingTexture(), createStudentCommunityColumnTexture(), createVnprStageTexture(), meta

### Community 202 - "library.js"
Cohesion: 0.48
Nodes (6): addEamesChair(), addMeshOfficeChair(), build(), createMonitorSignTexture(), createOpacScreenTexture(), meta

### Community 203 - "onehub.js"
Cohesion: 0.48
Nodes (6): addBluePartition(), addSageGreenChair(), build(), createOneHubStandeeTexture(), createOneHubTealWallTexture(), meta

### Community 204 - "lobby1.js"
Cohesion: 0.67
Nodes (3): build(), createLobbyEaselPosterTexture(), meta

## Knowledge Gaps
- **160 isolated node(s):** `Complete Brand Package Workflow`, `Sub-skill Routing Table`, `Chart.js Integration`, `Fetch Background (fetch-background.py)`, `Slide Search BM25 (search-slides.py)` (+155 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1200 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `resizeImage.js`, `wallOverridesSync.test.js`, `app/page.js`, `World: Seats`, `loader.js`, `ctx.js`, `roomEdit.test.js`, `Floor Layout Editor`, `CampusWorld3D Main Scene`, `Server HTTP & Backup APIs`, `Image Upload & Library API`, `FrameAssigner`, `PBR Surface Materials`, `contract.js`, `next.config.mjs`, `Engagement & Dashboard API`, `Static Asset Streaming API`, `VisualRoomInspector.jsx`, `VirtualTour.jsx`, `react`, `shell1.test.js`, `Atomic JSON Storage Engine`, `normalizeLayout`, `3D Exhibit Frame Manager`, `roomEdit.js`, `visitorJourney.test.js`, `ExhibitPanel.jsx`, `props.test.js`, `findInvalidOverrides`, `FrameAssigner.jsx`, `perfStats.js`, `api.js`, `skillTools.test.js`, `schema.js`, `license.test.js`, `http.js`, `package.json`, `loader.js`, `enclosedCeilings.test.js`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `createRoomCtx()` (e.g. with `1. Mode B Blueprint — Bootstrapping a Brand-New Virtual Tour Website` and `createCanvas()`) actually correct?**
  _`createRoomCtx()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Complete Brand Package Workflow`, `Sub-skill Routing Table`, `Chart.js Integration` to the rest of the system?**
  _160 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `design_system.py` be split into smaller, more focused modules?**
  _Cohesion score 0.06547619047619048 - nodes in this community are weakly interconnected._
- **Why does `three` connect `vitest` to `wallOverridesSync.test.js`, `loader.js`, `ctx.js`, `roomEdit.test.js`, `CampusWorld3D Main Scene`, `PBR Surface Materials`, `unityGlb.js`, `contract.js`, `VisualRoomInspector.jsx`, `VirtualTour.jsx`, `shell1.test.js`, `3D Exhibit Frame Manager`, `roomEdit.js`, `Room Custom Props Builder`, `props.test.js`, `dependencies`, `api.js`, `package.json`, `loader.js`, `enclosedCeilings.test.js`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `Floor Shells & Building Kit` be split into smaller, more focused modules?**
  _Cohesion score 0.053613053613053616 - nodes in this community are weakly interconnected._
- **Why does `loadPiece()` connect `loader.js` to `wallOverridesSync.test.js`, `props.test.js`, `VisualRoomInspector.jsx`, `FrameAssigner.jsx`, `shell1.test.js`, `roomEdit.test.js`, `Floor Layout Editor`, `ctx.js`, `CampusWorld3D Main Scene`, `roomEdit.js`, `loader.js`, `vitest`, `enclosedCeilings.test.js`, `contract.js`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._