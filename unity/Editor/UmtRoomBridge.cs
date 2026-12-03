#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace UmtVirtualTour.Editor
{
    [InitializeOnLoad]
    public static class UmtRoomBridge
    {
        private const int MaxRoomTriangles = 40000;
        private const int MaxRoomMeshes = 150;
        private const string DefaultCampusManifestPath = "c:/Users/itdlocadm/Desktop/TrienLam_gop/Trienlam/unity-export/project-campus.unity.json";
        private const string UnityCampusAssetsRoot = "Assets/UMT_Campus";
        private const string AutoSyncTriggerRelPath = "Temp/umt-auto-sync-trigger.json";
        private const string AutoSyncReceiptRelPath = "Temp/umt-auto-sync-receipt.json";
        private static double _nextAutoSyncPollTime;
        private static bool _isRunningAutoSync;

        static UmtRoomBridge()
        {
            EditorApplication.delayCall += TryProcessPendingAutoSync;
            EditorApplication.update += PollAutoSyncTrigger;
        }

        private static void PollAutoSyncTrigger()
        {
            if (_isRunningAutoSync || EditorApplication.isCompiling || EditorApplication.isUpdating || EditorApplication.isPlayingOrWillChangePlaymode)
            {
                return;
            }
            if (EditorApplication.timeSinceStartup < _nextAutoSyncPollTime)
            {
                return;
            }
            _nextAutoSyncPollTime = EditorApplication.timeSinceStartup + 1.5;

            string unityProjectRoot = Directory.GetParent(Application.dataPath)?.FullName;
            if (string.IsNullOrEmpty(unityProjectRoot)) return;
            string triggerPath = Path.Combine(unityProjectRoot, AutoSyncTriggerRelPath);
            if (File.Exists(triggerPath))
            {
                TryProcessPendingAutoSync();
            }
        }

        private static void TryProcessPendingAutoSync()
        {
            if (_isRunningAutoSync || EditorApplication.isCompiling || EditorApplication.isUpdating || EditorApplication.isPlayingOrWillChangePlaymode)
            {
                return;
            }
            string unityProjectRoot = Directory.GetParent(Application.dataPath)?.FullName;
            if (string.IsNullOrEmpty(unityProjectRoot)) return;
            string triggerPath = Path.Combine(unityProjectRoot, AutoSyncTriggerRelPath);
            string receiptPath = Path.Combine(unityProjectRoot, AutoSyncReceiptRelPath);
            if (!File.Exists(triggerPath)) return;

            _isRunningAutoSync = true;
            try
            {
                File.Delete(triggerPath);
                int builtShells;
                int builtRooms;
                bool builtExterior;
                bool ok = BuildFullCampusCore(DefaultCampusManifestPath, false, out builtShells, out builtRooms, out builtExterior);
                if (ok)
                {
                    EditorSceneManager.MarkSceneDirty(SceneManager.GetActiveScene());
                    EditorSceneManager.SaveOpenScenes();
                    SceneView.RepaintAll();
                    Debug.Log("[UMT Bridge] Đã tự động đồng bộ & dựng lại UMT_Campus_Full từ dữ liệu website.");
                }
                string receipt = $"{{\"ok\":{(ok ? "true" : "false")},\"builtShells\":{builtShells},\"builtRooms\":{builtRooms},\"builtExterior\":{(builtExterior ? "true" : "false")},\"timestamp\":\"{DateTime.UtcNow:o}\"}}";
                Directory.CreateDirectory(Path.GetDirectoryName(receiptPath));
                File.WriteAllText(receiptPath, receipt);
            }
            catch (Exception ex)
            {
                Debug.LogError($"[UMT Bridge] Tự động đồng bộ thất bại: {ex}");
                string errReceipt = $"{{\"ok\":false,\"error\":\"{ex.Message.Replace("\\", "\\\\").Replace("\"", "\\\"")}\",\"timestamp\":\"{DateTime.UtcNow:o}\"}}";
                Directory.CreateDirectory(Path.GetDirectoryName(receiptPath));
                File.WriteAllText(receiptPath, errReceipt);
            }
            finally
            {
                _isRunningAutoSync = false;
            }
        }

        [Serializable]
        private class UmtRoomSize
        {
            public float w;
            public float d;
            public float h;
        }

        [Serializable]
        private class UmtSpawn
        {
            public float x;
            public float z;
            public string facing;
        }

        [Serializable]
        private class UmtDoor
        {
            public string id;
            public string wall;
            public float offset;
            public float width;
            public float height;
        }

        [Serializable]
        private class UmtFrame
        {
            public string id;
            public string meshName;
            public string kind;
            public float x;
            public float y;
            public float z;
            public float rotDeg;
            public float w;
            public float h;
        }

        [Serializable]
        private class UmtPoint
        {
            public string id;
            public string title;
            public float x;
            public float y;
            public float z;
            public float standX;
            public float standZ;
        }

        [Serializable]
        private class UmtManifest
        {
            public int schemaVersion;
            public string kind;
            public string id;
            public string name;
            public string targetOverridePath;
            public UmtRoomSize size;
            public UmtSpawn spawn;
            public UmtDoor[] doors;
            public UmtFrame[] frames;
            public UmtPoint[] points;
        }

        [Serializable]
        private class CampusRoomPlacement
        {
            public string id;
            public string name;
            public string glb;
            public float x;
            public float z;
            public float rot;
        }

        [Serializable]
        private class CampusFloor
        {
            public string id;
            public string label;
            public string name;
            public float elevationY;
            public string shellGlb;
            public float shellScale;
            public CampusRoomPlacement[] rooms;
        }

        [Serializable]
        private class CampusManifest
        {
            public int schemaVersion;
            public string projectRoot;
            public string roomOverridesDir;
            public string shellOverridesDir;
            public float verticalSpacingMeters;
            public string exteriorGlb;
            public CampusFloor[] floors;
            public string[] characters;
        }

        private static Vector3 ThreeToUnityLocal(float x, float y, float z)
        {
            // glTF (+X right, +Y up, +Z forward) -> Unity left-handed (-X, +Y, +Z)
            return new Vector3(-x, y, z);
        }

        private static Transform ResolveRoomRoot()
        {
            if (Selection.activeTransform != null)
            {
                return Selection.activeTransform;
            }
            return null;
        }

        [MenuItem("UMT Bridge/0. Dựng TOÀN BỘ Tòa Nhà UMT Thực Tế (9 Tầng + Mặt Đứng + Cổng UMT)")]
        public static void BuildFullCampusInScene()
        {
            string manifestPath = File.Exists(DefaultCampusManifestPath)
                ? DefaultCampusManifestPath
                : EditorUtility.OpenFilePanel("Chọn file project-campus.unity.json", "", "json");

            int builtShells;
            int builtRooms;
            bool builtExterior;
            BuildFullCampusCore(manifestPath, true, out builtShells, out builtRooms, out builtExterior);
        }

        private static bool BuildFullCampusCore(string manifestPath, bool showDialog, out int builtShells, out int builtRooms, out bool builtExterior)
        {
            builtShells = 0;
            builtRooms = 0;
            builtExterior = false;

            if (string.IsNullOrEmpty(manifestPath) || !File.Exists(manifestPath))
            {
                if (showDialog) EditorUtility.DisplayDialog("UMT Bridge", "Không tìm thấy file project-campus.unity.json.", "Đóng");
                else Debug.LogWarning("[UMT Bridge] Không tìm thấy file project-campus.unity.json.");
                return false;
            }

            CampusManifest campus = JsonUtility.FromJson<CampusManifest>(File.ReadAllText(manifestPath));
            if (campus == null || campus.floors == null || campus.floors.Length == 0)
            {
                if (showDialog) EditorUtility.DisplayDialog("UMT Bridge", "File project-campus.unity.json không hợp lệ.", "Đóng");
                else Debug.LogWarning("[UMT Bridge] File project-campus.unity.json không hợp lệ.");
                return false;
            }

            string exportDir = Path.GetDirectoryName(manifestPath);
            string projectRoot = string.IsNullOrEmpty(campus.projectRoot)
                ? Path.GetDirectoryName(exportDir)
                : campus.projectRoot;

            string unityProjectRoot = Directory.GetParent(Application.dataPath).FullName;
            string destExteriorDir = Path.Combine(unityProjectRoot, UnityCampusAssetsRoot, "Exterior");
            string destShellsDir = Path.Combine(unityProjectRoot, UnityCampusAssetsRoot, "Shells");
            string destRoomsDir = Path.Combine(unityProjectRoot, UnityCampusAssetsRoot, "Rooms");
            string destCharsDir = Path.Combine(unityProjectRoot, UnityCampusAssetsRoot, "Characters");

            Directory.CreateDirectory(destExteriorDir);
            Directory.CreateDirectory(destShellsDir);
            Directory.CreateDirectory(destRoomsDir);
            Directory.CreateDirectory(destCharsDir);

            List<string> copiedAssetPaths = new List<string>();
            copiedAssetPaths.AddRange(CopyDirectoryGlbs(Path.Combine(exportDir, "exterior"), destExteriorDir, $"{UnityCampusAssetsRoot}/Exterior"));
            copiedAssetPaths.AddRange(CopyDirectoryGlbs(Path.Combine(exportDir, "shells"), destShellsDir, $"{UnityCampusAssetsRoot}/Shells"));
            copiedAssetPaths.AddRange(CopyDirectoryGlbs(Path.Combine(exportDir, "rooms"), destRoomsDir, $"{UnityCampusAssetsRoot}/Rooms"));
            int copiedGlbs = copiedAssetPaths.Count;
            File.Copy(manifestPath, Path.Combine(unityProjectRoot, UnityCampusAssetsRoot, "project-campus.unity.json"), true);

            if (campus.characters != null && !string.IsNullOrEmpty(projectRoot))
            {
                foreach (string relChar in campus.characters)
                {
                    string src = Path.Combine(projectRoot, relChar.Replace('/', Path.DirectorySeparatorChar));
                    if (File.Exists(src))
                    {
                        File.Copy(src, Path.Combine(destCharsDir, Path.GetFileName(src)), true);
                    }
                }
            }

            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
            foreach (string assetPath in copiedAssetPaths)
            {
                AssetDatabase.ImportAsset(assetPath, ImportAssetOptions.ForceUpdate | ImportAssetOptions.ForceSynchronousImport);
            }
            EnableTexturesReadableInFolder(UnityCampusAssetsRoot);

            RemoveHdrpSampleClutter();
            DeactivateLooseCampusRoomRoots(campus);

            GameObject existing = GameObject.Find("UMT_Campus_Full");
            if (existing != null)
            {
                Undo.DestroyObjectImmediate(existing);
            }

            GameObject campusRoot = new GameObject("UMT_Campus_Full");
            Undo.RegisterCreatedObjectUndo(campusRoot, "Build Full UMT Campus");

            if (!string.IsNullOrEmpty(campus.exteriorGlb))
            {
                string exteriorAssetPath = $"{UnityCampusAssetsRoot}/Exterior/{Path.GetFileName(campus.exteriorGlb)}";
                GameObject extInstance = InstantiateAndUnpack(exteriorAssetPath, campusRoot.transform, "UMT_Exterior_Architecture", Vector3.zero, Quaternion.identity);
                builtExterior = extInstance != null;
            }

            foreach (CampusFloor fl in campus.floors)
            {
                GameObject floorObj = new GameObject($"Floor_{fl.id}_{SanitizeName(fl.name)}");
                floorObj.transform.SetParent(campusRoot.transform, false);
                floorObj.transform.localPosition = new Vector3(0f, fl.elevationY, 0f);
                floorObj.transform.localRotation = Quaternion.identity;

                string shellAssetPath = $"{UnityCampusAssetsRoot}/Shells/{Path.GetFileName(fl.shellGlb)}";
                GameObject shellInstance = InstantiateAndUnpack(shellAssetPath, floorObj.transform, $"Shell_Floor_{fl.id}", Vector3.zero, Quaternion.identity);
                if (shellInstance != null) builtShells++;

                if (fl.rooms != null)
                {
                    foreach (CampusRoomPlacement rm in fl.rooms)
                    {
                        string roomAssetPath = $"{UnityCampusAssetsRoot}/Rooms/{Path.GetFileName(rm.glb)}";
                        Vector3 localPos = ThreeToUnityLocal(rm.x, 0f, rm.z);
                        Quaternion localRot = Quaternion.Euler(0f, rm.rot, 0f);
                        GameObject roomInstance = InstantiateAndUnpack(roomAssetPath, floorObj.transform, rm.id, localPos, localRot);
                        if (roomInstance != null) builtRooms++;
                    }
                }
            }

            int adjustedFloors;
            int adjustedCeilings;
            ApplyAntiZFightFloorOffsets(campusRoot.transform, out adjustedFloors, out adjustedCeilings);

            Selection.activeGameObject = campusRoot;
            FocusPhotoViewCamera();

            if (showDialog)
            {
                string doneMsg =
                    $"Đã dựng xong toàn bộ Tòa nhà UMT thực tế vào Scene!\n\n" +
                    $"- Mặt đứng 9 tầng, mái UMT & cổng trường: {(builtExterior ? "Đã dựng" : "Không có")}\n" +
                    $"- Số vỏ tầng nội thất: {builtShells} (xếp khít Tầng 1, 2, 3 & Lầu 9)\n" +
                    $"- Số phòng nội thất rời: {builtRooms}\n" +
                    $"- Số file .glb đã chép & mở Textures Readable: {copiedGlbs}\n\n" +
                    $"MẸO SỬA NHANH:\n" +
                    $"• Muốn vào bên trong sửa bàn ghế: bấm UMT Bridge > 5. Ẩn - Hiện Vỏ Ngoài & Tách Tầng.\n" +
                    $"• Muốn quay lại các góc ảnh chụp thực tế: chọn UMT Bridge > 4A / 4B / 4C.\n" +
                    $"• Khi xuất 1 phòng về web: chọn object phòng -> GameObject > Export glTF > glTF-Binary (.glb)... -> lưu đè vào public/models/rooms/<mã-phòng>.glb.";

                EditorUtility.DisplayDialog("UMT Bridge — Đã dựng tòa nhà thực tế", doneMsg, "Tuyệt vời");
            }

            return true;
        }

        [MenuItem("UMT Bridge/1. Gắn mốc cửa, điểm đứng && kiểm tra khung tranh (.unity.json)")]
        public static void LoadManifestGuides()
        {
            string path = EditorUtility.OpenFilePanel("Chọn file .unity.json của phòng", "", "json");
            if (string.IsNullOrEmpty(path)) return;

            string raw = File.ReadAllText(path);
            UmtManifest manifest = JsonUtility.FromJson<UmtManifest>(raw);
            if (manifest == null || string.IsNullOrEmpty(manifest.id))
            {
                EditorUtility.DisplayDialog("UMT Bridge", "File JSON không đúng định dạng .unity.json.", "Đóng");
                return;
            }

            Transform root = ResolveRoomRoot();
            if (root == null)
            {
                GameObject holder = new GameObject($"Room_{manifest.id}");
                root = holder.transform;
            }

            Transform oldGuides = root.Find("_UMT_Guides");
            if (oldGuides != null)
            {
                Undo.DestroyObjectImmediate(oldGuides.gameObject);
            }

            GameObject guides = new GameObject("_UMT_Guides");
            guides.tag = "EditorOnly";
            Undo.RegisterCreatedObjectUndo(guides, "Create UMT Guides");
            guides.transform.SetParent(root, false);

            if (manifest.spawn != null)
            {
                CreateGuide(guides.transform, "Spawn", ThreeToUnityLocal(manifest.spawn.x, 0.9f, manifest.spawn.z), PrimitiveType.Capsule, new Vector3(0.45f, 0.9f, 0.45f));
            }

            if (manifest.doors != null && manifest.size != null)
            {
                foreach (UmtDoor door in manifest.doors)
                {
                    Vector3 pos = DoorLocalPosition(manifest.size, door);
                    Vector3 scale = (door.wall == "E" || door.wall == "W")
                        ? new Vector3(0.3f, door.height > 0 ? door.height : 2.6f, door.width > 0 ? door.width : 1.8f)
                        : new Vector3(door.width > 0 ? door.width : 1.8f, door.height > 0 ? door.height : 2.6f, 0.3f);
                    CreateGuide(guides.transform, $"Door_{door.id}_{door.wall}", pos, PrimitiveType.Cube, scale);
                }
            }

            if (manifest.points != null)
            {
                foreach (UmtPoint pt in manifest.points)
                {
                    CreateGuide(guides.transform, $"Point_{pt.id}", ThreeToUnityLocal(pt.x, pt.y, pt.z), PrimitiveType.Sphere, Vector3.one * 0.35f);
                }
            }

            int matchedFrames = 0;
            List<string> missingFrames = new List<string>();
            if (manifest.frames != null)
            {
                foreach (UmtFrame f in manifest.frames)
                {
                    if (FindFrameTransform(root, f.id) != null)
                    {
                        matchedFrames++;
                    }
                    else
                    {
                        missingFrames.Add(f.id);
                    }
                }
            }

            string msg =
                $"Phòng: {manifest.name} ({manifest.id})\n" +
                $"Khung tranh khớp tên: {matchedFrames}/{(manifest.frames != null ? manifest.frames.Length : 0)}\n" +
                (missingFrames.Count > 0 ? $"Thiếu khung: {string.Join(", ", missingFrames)}\n" : "") +
                $"Đích lưu khi xuất lại web: {manifest.targetOverridePath}";

            Selection.activeGameObject = guides;
            EditorUtility.DisplayDialog("UMT Bridge — Đã gắn mốc tham chiếu", msg, "OK");
        }

        [MenuItem("UMT Bridge/2. Kiểm tra hợp đồng phòng trước khi xuất .glb")]
        public static void ValidateSelectedRoom()
        {
            Transform root = ResolveRoomRoot();
            if (root == null)
            {
                EditorUtility.DisplayDialog("UMT Bridge", "Hãy chọn GameObject gốc của phòng trong Hierarchy trước khi kiểm tra.", "OK");
                return;
            }

            int triangles = 0;
            int meshCount = 0;
            int frameCount = 0;
            int strayCameras = 0;
            int strayDirectionalOrSpotLights = 0;
            int pointLights = 0;
            bool hasEditorGuides = false;

            foreach (Transform t in root.GetComponentsInChildren<Transform>(true))
            {
                if (t.name == "_UMT_Guides")
                {
                    hasEditorGuides = true;
                    continue;
                }
                if (t.GetComponent<Camera>() != null) strayCameras++;

                Light light = t.GetComponent<Light>();
                if (light != null)
                {
                    if (light.type == LightType.Point) pointLights++;
                    else strayDirectionalOrSpotLights++;
                }

                MeshFilter mf = t.GetComponent<MeshFilter>();
                MeshRenderer mr = t.GetComponent<MeshRenderer>();
                if (mf != null && mf.sharedMesh != null && mr != null)
                {
                    meshCount++;
                    triangles += mf.sharedMesh.triangles.Length / 3;
                    if (t.name.StartsWith("frame:", StringComparison.OrdinalIgnoreCase) ||
                        t.name.StartsWith("frame_", StringComparison.OrdinalIgnoreCase))
                    {
                        frameCount++;
                    }
                }
            }

            List<string> warnings = new List<string>();
            if (triangles >= MaxRoomTriangles) warnings.Add($"Vượt ngưỡng tam giác: {triangles:N0} / {MaxRoomTriangles:N0}");
            if (meshCount > MaxRoomMeshes) warnings.Add($"Số Mesh rời hơi cao ({meshCount} > {MaxRoomMeshes}) — web sẽ tự gom lại các mesh giống nhau");
            if (strayCameras > 0) warnings.Add($"Có {strayCameras} Camera bên trong phòng (hãy xoá bớt trước khi xuất)");
            if (strayDirectionalOrSpotLights > 0) warnings.Add($"Có {strayDirectionalOrSpotLights} đèn không phải PointLight (tour đã có mặt trời chung)");
            if (pointLights > 2) warnings.Add($"Có {pointLights} PointLight (khuyến nghị tối đa 2)");
            if (hasEditorGuides) warnings.Add("Đang còn nhóm _UMT_Guides — hãy xoá _UMT_Guides trước khi xuất .glb");

            string summary =
                $"Object đang chọn: {root.name}\n" +
                $"Tổng tam giác: {triangles:N0} / {MaxRoomTriangles:N0}\n" +
                $"Số Mesh: {meshCount}\n" +
                $"Số khung tranh (frame:*): {frameCount}\n\n" +
                (warnings.Count == 0
                    ? "ĐẠT CHUẨN! Có thể xuất .glb vào thư mục public/models/rooms/<mã-phòng>.glb."
                    : "CẦN LƯU Ý:\n- " + string.Join("\n- ", warnings));

            EditorUtility.DisplayDialog("UMT Bridge — Kết quả kiểm tra", summary, "OK");
        }

        [MenuItem("UMT Bridge/3. Dọn sạch vật thể mẫu HDRP (Khối đen ShadowProxy + Hộp xanh)")]
        public static void CleanHdrpSampleClutterMenu()
        {
            int removed = RemoveHdrpSampleClutter();
            EditorUtility.DisplayDialog(
                "UMT Bridge — Đã dọn sạch SampleScene",
                $"Đã xoá {removed} vật thể mẫu HDRP (khối đen ShadowProxy, hộp xanh Volume Room, Reflection/Probe Volumes & dữ liệu bóng tối nướng sẵn).\n\nGiữ nguyên ánh nắng mặt trời (Directional Light Sun), bầu trời (Volume Global) và toàn bộ UMT_Campus_Full!",
                "OK"
            );
        }

        private static void FocusSceneCamera(Vector3 threeEye, Vector3 threeTarget, float distanceHint)
        {
            SceneView view = SceneView.lastActiveSceneView;
            if (view == null && SceneView.sceneViews.Count > 0)
            {
                view = SceneView.sceneViews[0] as SceneView;
            }
            if (view == null) return;

            Vector3 eye = ThreeToUnityLocal(threeEye.x, threeEye.y, threeEye.z);
            Vector3 target = ThreeToUnityLocal(threeTarget.x, threeTarget.y, threeTarget.z);
            Quaternion rot = Quaternion.LookRotation((target - eye).normalized, Vector3.up);
            view.orthographic = false;
            view.LookAtDirect(target, rot, distanceHint);
            view.Repaint();
        }

        [MenuItem("UMT Bridge/4A. Góc nhìn 1 — Cổng Trường UMT (Ảnh 1 && 3)")]
        public static void FocusPhotoViewCamera()
        {
            FocusSceneCamera(new Vector3(-58f, 1.8f, 86f), new Vector3(-14f, 19.0f, 14f), 38f);
        }

        [MenuItem("UMT Bridge/4B. Góc nhìn 2 — Góc Kính Cong && Bậc Tam Cấp Sảnh Chính (Ảnh 4)")]
        public static void FocusPodiumCornerCamera()
        {
            FocusSceneCamera(new Vector3(-54f, 0.2f, 46f), new Vector3(-14f, 14.5f, 16f), 28f);
        }

        [MenuItem("UMT Bridge/4C. Góc nhìn 3 — Lối Xuống Tầng Hầm && Bờ Kè Đá Giật Cấp (Ảnh 2)")]
        public static void FocusBasementTerraceCamera()
        {
            FocusSceneCamera(new Vector3(41.5f, -0.2f, 41.5f), new Vector3(21.0f, 1.8f, 33.5f), 16f);
        }

        [MenuItem("UMT Bridge/5. Ẩn - Hiện Vỏ Ngoài && Tách Tầng (Chế độ sửa nội thất)")]
        public static void ToggleInteriorEditMode()
        {
            GameObject campusRoot = GameObject.Find("UMT_Campus_Full");
            if (campusRoot == null)
            {
                EditorUtility.DisplayDialog("UMT Bridge", "Chưa tìm thấy UMT_Campus_Full trong Scene. Hãy bấm mục 0 để dựng trước.", "OK");
                return;
            }

            Transform exterior = campusRoot.transform.Find("UMT_Exterior_Architecture");
            if (exterior == null)
            {
                EditorUtility.DisplayDialog("UMT Bridge", "Không tìm thấy UMT_Exterior_Architecture bên trong UMT_Campus_Full.", "OK");
                return;
            }

            bool showExterior = !exterior.gameObject.activeSelf;
            Undo.RecordObject(exterior.gameObject, "Toggle UMT Exterior");
            exterior.gameObject.SetActive(showExterior);

            var contiguousY = new Dictionary<string, float>
            {
                { "Floor_1_", 0f },
                { "Floor_2_", 5f },
                { "Floor_3_", 10f },
                { "Floor_9_", 40f }
            };
            var spacedY = new Dictionary<string, float>
            {
                { "Floor_1_", 0f },
                { "Floor_2_", 12f },
                { "Floor_3_", 24f },
                { "Floor_9_", 36f }
            };
            Dictionary<string, float> map = showExterior ? contiguousY : spacedY;

            foreach (Transform child in campusRoot.transform)
            {
                foreach (var kv in map)
                {
                    if (child.name.StartsWith(kv.Key, StringComparison.OrdinalIgnoreCase))
                    {
                        Undo.RecordObject(child, "Reposition UMT Floor");
                        Vector3 p = child.localPosition;
                        p.y = kv.Value;
                        child.localPosition = p;
                        break;
                    }
                }
            }

            if (showExterior)
            {
                FocusPhotoViewCamera();
            }
            else if (SceneView.lastActiveSceneView != null)
            {
                Selection.activeGameObject = campusRoot;
                SceneView.lastActiveSceneView.FrameSelected();
            }
            SceneView.RepaintAll();
        }

        [MenuItem("UMT Bridge/6. Sửa Chồng Sàn (Tách shell-floor -0.08m && trần -0.05m)")]
        public static void FixFloorZFightingInScene()
        {
            GameObject campusRoot = GameObject.Find("UMT_Campus_Full");
            if (campusRoot == null)
            {
                EditorUtility.DisplayDialog("UMT Bridge", "Chưa tìm thấy UMT_Campus_Full trong Scene. Hãy bấm mục 0 để dựng trước.", "OK");
                return;
            }

            int floorsAdjusted;
            int ceilingsAdjusted;
            ApplyAntiZFightFloorOffsets(campusRoot.transform, out floorsAdjusted, out ceilingsAdjusted);
            UnityEditor.SceneManagement.EditorSceneManager.MarkSceneDirty(campusRoot.scene);
            SceneView.RepaintAll();

            EditorUtility.DisplayDialog(
                "UMT Bridge — Đã tách mặt sàn chống nhấp nháy",
                $"Đã tách xong độ cao chống Z-fighting trong Scene:\n" +
                $"• Số shell-floor hạ xuống -0.08 m: {floorsAdjusted}\n" +
                $"• Số trần auto-ceiling/đèn hạ cách 0.05 m: {ceilingsAdjusted}\n\n" +
                $"Hãy nhấn Ctrl+S để lưu Scene.",
                "OK");
        }

        private static void ApplyAntiZFightFloorOffsets(Transform root, out int floorsAdjusted, out int ceilingsAdjusted)
        {
            floorsAdjusted = 0;
            ceilingsAdjusted = 0;
            if (root == null) return;

            foreach (Transform t in root.GetComponentsInChildren<Transform>(true))
            {
                if (string.Equals(t.name, "shell-floor", StringComparison.OrdinalIgnoreCase))
                {
                    if (t.localPosition.y > -0.075f)
                    {
                        Undo.RecordObject(t, "Separate Shell Floor");
                        t.localPosition = new Vector3(t.localPosition.x, -0.08f, t.localPosition.z);
                        floorsAdjusted++;
                    }
                }
                else if (string.Equals(t.name, "auto-ceiling", StringComparison.OrdinalIgnoreCase))
                {
                    if (t.localPosition.y > 4.97f)
                    {
                        Undo.RecordObject(t, "Lower Shell Auto Ceiling");
                        t.localPosition = new Vector3(t.localPosition.x, 4.95f, t.localPosition.z);
                        ceilingsAdjusted++;
                    }
                }
                else if (string.Equals(t.name, "auto-ceiling-lights", StringComparison.OrdinalIgnoreCase))
                {
                    if (t.localPosition.y > -0.03f)
                    {
                        Undo.RecordObject(t, "Lower Shell Auto Ceiling Lights");
                        t.localPosition = new Vector3(t.localPosition.x, -0.05f, t.localPosition.z);
                        ceilingsAdjusted++;
                    }
                }
            }
        }

        private static List<string> CopyDirectoryGlbs(string srcDir, string destDir, string assetBasePath)
        {
            List<string> paths = new List<string>();
            if (!Directory.Exists(srcDir)) return paths;
            foreach (string srcFile in Directory.GetFiles(srcDir, "*.glb"))
            {
                string name = Path.GetFileName(srcFile);
                if (name.StartsWith("_", StringComparison.Ordinal)) continue;
                File.Copy(srcFile, Path.Combine(destDir, name), true);
                paths.Add($"{assetBasePath}/{name}");
            }
            return paths;
        }

        private static void EnableTexturesReadableInFolder(string assetFolder)
        {
            string absFolder = Path.Combine(Directory.GetParent(Application.dataPath).FullName, assetFolder);
            if (!Directory.Exists(absFolder)) return;
            foreach (string absFile in Directory.GetFiles(absFolder, "*.glb", SearchOption.AllDirectories))
            {
                string rel = absFile.Replace(Directory.GetParent(Application.dataPath).FullName + Path.DirectorySeparatorChar, "")
                    .Replace('\\', '/');
                AssetImporter importer = AssetImporter.GetAtPath(rel);
                if (importer == null) continue;
                SerializedObject so = new SerializedObject(importer);
                SerializedProperty it = so.GetIterator();
                bool changed = false;
                while (it.NextVisible(true))
                {
                    if (it.propertyType == SerializedPropertyType.Boolean &&
                        string.Equals(it.name, "texturesReadable", StringComparison.OrdinalIgnoreCase) &&
                        !it.boolValue)
                    {
                        it.boolValue = true;
                        changed = true;
                    }
                }
                if (changed)
                {
                    so.ApplyModifiedPropertiesWithoutUndo();
                    importer.SaveAndReimport();
                }
            }
        }

        private static int RemoveHdrpSampleClutter()
        {
            HashSet<string> rootClutter = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "Props", "Structure", "VFX", "Controllers", "Marketing", "Ocean",
                "ShadowProxy", "Reflection Probes", "Probe Volumes", "Local Volumetric Fog"
            };
            string[] lightingChildPrefixes =
            {
                "ShadowProxy",
                "Reflection Probes",
                "ReflectionProbe",
                "Reflection Probe",
                "Probe Volumes",
                "Probe Volume",
                "Probe Adjustment",
                "Local Volumetric Fog",
                "Local Volumetric"
            };

            Scene active = SceneManager.GetActiveScene();
            if (!active.IsValid()) return 0;

            int removed = 0;
            foreach (GameObject go in active.GetRootGameObjects())
            {
                if (string.Equals(go.name, "ProbeVolumePerSceneData", StringComparison.OrdinalIgnoreCase))
                {
                    foreach (MonoBehaviour mb in go.GetComponents<MonoBehaviour>())
                    {
                        if (mb != null && mb.GetType().Name == "ProbeVolumePerSceneData")
                        {
                            if (mb.enabled)
                            {
                                mb.enabled = false;
                            }
                            SerializedObject so = new SerializedObject(mb);
                            SerializedProperty bakingSetProp = so.FindProperty("serializedBakingSet");
                            if (bakingSetProp != null && bakingSetProp.objectReferenceValue != null)
                            {
                                bakingSetProp.objectReferenceValue = null;
                                so.ApplyModifiedPropertiesWithoutUndo();
                                removed++;
                            }
                        }
                    }
                    continue;
                }

                if ((go.hideFlags & HideFlags.HideInHierarchy) != 0)
                {
                    continue;
                }

                if (rootClutter.Contains(go.name) ||
                    go.name.StartsWith("Controllers ", StringComparison.OrdinalIgnoreCase) ||
                    go.name.StartsWith("ShadowProxy ", StringComparison.OrdinalIgnoreCase))
                {
                    Undo.DestroyObjectImmediate(go);
                    removed++;
                    continue;
                }

                if (string.Equals(go.name, "Lighting", StringComparison.OrdinalIgnoreCase))
                {
                    List<GameObject> children = new List<GameObject>();
                    foreach (Transform child in go.transform)
                    {
                        children.Add(child.gameObject);
                    }

                    foreach (GameObject c in children)
                    {
                        if (HasAnyPrefix(c.name, lightingChildPrefixes))
                        {
                            Undo.DestroyObjectImmediate(c);
                            removed++;
                        }
                        else if (string.Equals(c.name, "Volumes", StringComparison.OrdinalIgnoreCase))
                        {
                            List<GameObject> volumeChildren = new List<GameObject>();
                            foreach (Transform vc in c.transform)
                            {
                                volumeChildren.Add(vc.gameObject);
                            }

                            foreach (GameObject vc in volumeChildren)
                            {
                                if (vc.name.StartsWith("Volume Room", StringComparison.OrdinalIgnoreCase) ||
                                    vc.name.StartsWith("Local Volumetric", StringComparison.OrdinalIgnoreCase))
                                {
                                    Undo.DestroyObjectImmediate(vc);
                                    removed++;
                                }
                            }
                        }
                    }
                }
            }

            if (Lightmapping.lightingDataAsset != null)
            {
                Lightmapping.lightingDataAsset = null;
                removed++;
            }

            SceneView.RepaintAll();
            return removed;
        }

        private static void DeactivateLooseCampusRoomRoots(CampusManifest campus)
        {
            if (campus?.floors == null) return;
            HashSet<string> roomIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (CampusFloor fl in campus.floors)
            {
                if (fl?.rooms == null) continue;
                foreach (CampusRoomPlacement rm in fl.rooms)
                {
                    if (!string.IsNullOrEmpty(rm?.id)) roomIds.Add(rm.id);
                }
            }
            Scene active = SceneManager.GetActiveScene();
            if (!active.IsValid()) return;
            foreach (GameObject go in active.GetRootGameObjects())
            {
                if (go.activeSelf && roomIds.Contains(go.name))
                {
                    Undo.RecordObject(go, "Hide duplicate root room");
                    go.SetActive(false);
                }
            }
        }

        private static bool HasAnyPrefix(string value, string[] prefixes)
        {
            if (string.IsNullOrEmpty(value)) return false;
            foreach (string prefix in prefixes)
            {
                if (value.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }
            return false;
        }

        private static GameObject InstantiateAndUnpack(string assetPath, Transform parent, string objectName, Vector3 localPos, Quaternion localRot)
        {
            GameObject prefab = AssetDatabase.LoadAssetAtPath<GameObject>(assetPath);
            if (prefab == null)
            {
                Debug.LogWarning($"[UMT Bridge] Không tìm thấy asset: {assetPath}");
                return null;
            }
            try
            {
                GameObject instance = PrefabUtility.InstantiatePrefab(prefab, parent) as GameObject;
                if (instance == null) return null;
                instance.name = objectName;
                instance.transform.localPosition = localPos;
                instance.transform.localRotation = localRot;
                instance.transform.localScale = Vector3.one;
                if (PrefabUtility.IsAnyPrefabInstanceRoot(instance))
                {
                    PrefabUtility.UnpackPrefabInstance(instance, PrefabUnpackMode.Completely, InteractionMode.AutomatedAction);
                }
                return instance;
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[UMT Bridge] Lỗi khi dựng {assetPath}: {ex.Message}");
                return null;
            }
        }

        private static string SanitizeName(string raw)
        {
            if (string.IsNullOrEmpty(raw)) return "Floor";
            return raw.Replace("/", "_").Replace("\\", "_").Trim();
        }

        private static Transform FindFrameTransform(Transform root, string frameId)
        {
            string colon = $"frame:{frameId}";
            string under = $"frame_{frameId}";
            foreach (Transform t in root.GetComponentsInChildren<Transform>(true))
            {
                if (string.Equals(t.name, colon, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(t.name, under, StringComparison.OrdinalIgnoreCase))
                {
                    return t;
                }
            }
            return null;
        }

        private static Vector3 DoorLocalPosition(UmtRoomSize size, UmtDoor door)
        {
            float hw = size.w * 0.5f;
            float hd = size.d * 0.5f;
            float y = (door.height > 0 ? door.height : 2.6f) * 0.5f;
            switch (door.wall)
            {
                case "N": return ThreeToUnityLocal(door.offset, y, -hd);
                case "S": return ThreeToUnityLocal(-door.offset, y, hd);
                case "E": return ThreeToUnityLocal(hw, y, door.offset);
                case "W": return ThreeToUnityLocal(-hw, y, -door.offset);
                default: return ThreeToUnityLocal(0, y, 0);
            }
        }

        private static void CreateGuide(Transform parent, string name, Vector3 localPos, PrimitiveType primitive, Vector3 scale)
        {
            GameObject go = GameObject.CreatePrimitive(primitive);
            go.name = name;
            go.tag = "EditorOnly";
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = scale;
            Collider col = go.GetComponent<Collider>();
            if (col != null) UnityEngine.Object.DestroyImmediate(col);
        }
    }
}
#endif
