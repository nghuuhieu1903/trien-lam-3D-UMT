'use client';

/*
 * XEM THỬ 3D MỘT PHÒNG / SẢNH TẦNG TRONG MÀN "SỬA PHÒNG"
 * Dựng mảnh bằng đúng đường của tour (applyOverride + instantiatePiece) với chỉnh sửa chưa lưu, xoay / phóng bằng chuột.
 * Đổi chỉnh sửa thì dựng lại (gom 250 ms), mảnh cũ được giải phóng. Mặt cắt ngang ngay dưới trần để nhìn vào trong.
 * focus { x, y?, z }: đưa camera tới đó và đánh dấu bằng một quả cầu đỏ.
 * exhibits + images: nạp và hiển thị trực tiếp ảnh trưng bày / phông sự kiện (createExhibitManager).
 * onPick + selectedTarget: raycast click chọn trực tiếp vật thể 3D (khung ảnh, phông bảng, quả cầu điểm thông tin) và vẽ viền sáng.
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { createRoomCtx, PALETTE } from '@/lib/rooms/ctx';
import { applyOverride, fetchUnityOverrides, instantiatePiece, resolveUnityPieceOverride, withUnityGlbOverride } from '@/lib/rooms/loader';
import { disposeGroup } from '@/lib/admin/pieceLoad';
import { applyCutaway } from '@/lib/world/cutaway';
import { applyRenderLook, lookLights } from '@/lib/world/renderLook';
import { createExhibitManager } from '@/lib/world/exhibits';
import { tokenHex } from '@/lib/tokens';

function box3FromPlain(plain) {
  if (!plain?.min || !plain?.max) return null;
  return new THREE.Box3(
    new THREE.Vector3(plain.min.x, plain.min.y, plain.min.z),
    new THREE.Vector3(plain.max.x, plain.max.y, plain.max.z),
  );
}

function syncDummyBox(dummyMesh, box3) {
  const center = box3.getCenter(new THREE.Vector3());
  const size = box3.getSize(new THREE.Vector3());
  dummyMesh.position.copy(center);
  dummyMesh.rotation.set(0, 0, 0);
  dummyMesh.scale.set(Math.max(0.05, size.x) / 0.1, Math.max(0.05, size.y) / 0.1, Math.max(0.05, size.z) / 0.1);
  dummyMesh.updateMatrixWorld(true);
}

export default function RoomView3D({
  id,
  piece,
  override,
  isShell = false,
  shellScale = 1,
  focus = null,
  exhibits = null,
  images = null,
  selectedTarget = null,
  onPick = null,
  onTransformTarget = null,
  onResetTarget = null,
  onDeleteTarget = null,
  onSceneItemsChange = null,
  className = 'h-full min-h-[260px] w-full',
}) {
  const mountRef = useRef(null);
  const viewRef = useRef(null);
  const focusRef = useRef(null);
  const targetApplyRef = useRef(null);
  const onPickRef = useRef(onPick);
  const onTransformRef = useRef(onTransformTarget);
  const onSceneItemsRef = useRef(onSceneItemsChange);
  const selectedTargetRef = useRef(selectedTarget);
  const prevTargetKeyRef = useRef(null);
  const [problem, setProblem] = useState('');
  const [resolvedPiece, setResolvedPiece] = useState(null);
  const [gizmoMode, setGizmoMode] = useState('translate');
  const [canRotateTarget, setCanRotateTarget] = useState(true);
  const gizmoModeRef = useRef(gizmoMode);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    onTransformRef.current = onTransformTarget;
  }, [onTransformTarget]);

  useEffect(() => {
    onSceneItemsRef.current = onSceneItemsChange;
  }, [onSceneItemsChange]);

  useEffect(() => {
    selectedTargetRef.current = selectedTarget;
  }, [selectedTarget]);

  useEffect(() => {
    gizmoModeRef.current = gizmoMode;
    const v = viewRef.current;
    if (v?.tc) {
      v.tc.setMode(gizmoMode);
      v.tc.showX = gizmoMode === 'translate';
      v.tc.showZ = gizmoMode === 'translate';
      v.tc.showY = true;
    }
  }, [gizmoMode]);

  useEffect(() => {
    if (!piece) {
      setResolvedPiece(null);
      return undefined;
    }
    let cancelled = false;
    let disposeTemplate = null;
    (async () => {
      let next = piece;
      if (piece.ok && id) {
        const overrides = await fetchUnityOverrides();
        if (cancelled) return;
        const entry = resolveUnityPieceOverride(overrides, { id, isShell });
        if (entry?.url) {
          next = await withUnityGlbOverride(THREE, piece, entry.url, {
            keepTemplate: true,
            allowShell: isShell,
            shellScale,
          });
          if (cancelled) {
            next.disposeUnityTemplate?.();
            return;
          }
          disposeTemplate = next.disposeUnityTemplate ?? null;
        }
      }
      setResolvedPiece(next);
    })();
    return () => {
      cancelled = true;
      disposeTemplate?.();
    };
  }, [id, piece, isShell, shellScale]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setProblem('Trình duyệt không hỗ trợ WebGL, không xem thử 3D được.');
      return undefined;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.localClippingEnabled = true;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const disposeLook = applyRenderLook(THREE, renderer, scene);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, lookLights().previewHemi));
    const sun = new THREE.DirectionalLight(0xffffff, lookLights().previewSun);
    sun.position.set(-8, 20, -6);
    scene.add(sun);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 12),
      new THREE.MeshBasicMaterial({ color: PALETTE.red, depthTest: false, toneMapped: false }),
    );
    marker.renderOrder = 10;
    marker.visible = false;
    scene.add(marker);

    const helperColor = new THREE.Color(tokenHex('success', PALETTE.cyan));
    const dummyBoxMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
    const boxHelper = new THREE.BoxHelper(dummyBoxMesh, helperColor);
    boxHelper.renderOrder = 11;
    boxHelper.material.depthTest = false;
    boxHelper.visible = false;
    scene.add(boxHelper);

    const gizmoAnchor = new THREE.Object3D();
    gizmoAnchor.name = 'umt-gizmo-anchor';
    scene.add(gizmoAnchor);
    const tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(0.85);
    tc.setMode(gizmoModeRef.current);
    tc.showX = gizmoModeRef.current === 'translate';
    tc.showZ = gizmoModeRef.current === 'translate';
    tc.showY = true;
    const tcHelper = tc.getHelper();
    scene.add(tcHelper);

    const dragState = { active: false, session: null, altKey: false, blockClickUntil: 0 };
    const onTcDraggingChanged = (ev) => {
      controls.enabled = !ev.value;
      if (ev.value) {
        dragState.active = true;
        const curSession = viewRef.current?.gizmoSession;
        dragState.session = curSession
          ? {
              ...curSession,
              anchorStartPos: gizmoAnchor.position.clone(),
              anchorStartQuat: gizmoAnchor.quaternion.clone(),
              objStartPos: curSession.liveObj ? curSession.liveObj.position.clone() : null,
              objStartQuat: curSession.liveObj ? curSession.liveObj.quaternion.clone() : null,
              startBox: curSession.box3 ? curSession.box3.clone() : null,
            }
          : null;
      } else {
        dragState.blockClickUntil = performance.now() + 200;
        const s = dragState.session;
        dragState.active = false;
        dragState.session = null;
        if (s && onTransformRef.current) {
          const dx = gizmoAnchor.position.x - s.anchorStartPos.x;
          const dy = gizmoAnchor.position.y - s.anchorStartPos.y;
          const dz = gizmoAnchor.position.z - s.anchorStartPos.z;
          const eul = new THREE.Euler().setFromQuaternion(gizmoAnchor.quaternion, 'YXZ');
          const dRotDeg = (-eul.y * 180) / Math.PI;
          if (Math.hypot(dx, dy, dz) > 0.005 || Math.abs(dRotDeg) > 0.25) {
            onTransformRef.current(s.target, {
              dx,
              dy,
              dz,
              dRotDeg,
              free: dragState.altKey,
            });
          }
        }
      }
    };

    const onTcObjectChange = () => {
      if (!dragState.active || !dragState.session) return;
      const s = dragState.session;
      const dx = gizmoAnchor.position.x - s.anchorStartPos.x;
      const dy = gizmoAnchor.position.y - s.anchorStartPos.y;
      const dz = gizmoAnchor.position.z - s.anchorStartPos.z;
      const eul = new THREE.Euler().setFromQuaternion(gizmoAnchor.quaternion, 'YXZ');
      if (s.liveObj && s.objStartPos) {
        s.liveObj.position.set(s.objStartPos.x + dx, s.objStartPos.y + dy, s.objStartPos.z + dz);
        if (s.objStartQuat && Math.abs(eul.y) > 1e-4) {
          const qRot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), eul.y);
          s.liveObj.quaternion.copy(qRot).multiply(s.objStartQuat);
        }
        s.liveObj.updateMatrixWorld(true);
        if (s.canDirectBox) {
          boxHelper.setFromObject(s.liveObj);
          boxHelper.visible = true;
          return;
        }
      }
      if (s.startBox) {
        const preview = s.startBox.clone().translate(new THREE.Vector3(dx, dy, dz));
        syncDummyBox(dummyBoxMesh, preview);
        boxHelper.setFromObject(dummyBoxMesh);
        boxHelper.visible = true;
      }
    };

    tc.addEventListener('dragging-changed', onTcDraggingChanged);
    tc.addEventListener('objectChange', onTcObjectChange);

    const resolveHitTarget = (hit) => {
      if (!hit?.object) return null;
      const obj = hit.object;
      if (typeof obj.name === 'string') {
        if (obj.name.startsWith('point:') && obj.userData?.pickTarget) return obj.userData.pickTarget;
        if (obj.name.startsWith('frame:') && obj.userData?.pickTarget) return obj.userData.pickTarget;
      }
      if (typeof hit.faceIndex === 'number' && obj.userData?.triToSceneItemId) {
        const itemId = obj.userData.triToSceneItemId[hit.faceIndex];
        if (itemId) return { kind: 'item', id: itemId };
      }
      if (typeof hit.instanceId === 'number' && obj.isInstancedMesh && obj.userData?.instanceToSceneItemId) {
        const itemId = obj.userData.instanceToSceneItemId[hit.instanceId];
        if (itemId) return { kind: 'item', id: itemId };
      }
      const v = viewRef.current;
      let cur = obj;
      while (cur && cur !== v?.group && cur !== scene) {
        if (cur.userData?.pickTarget) return cur.userData.pickTarget;
        if (cur.userData?.sceneItemId) return { kind: 'item', id: cur.userData.sceneItemId };
        cur = cur.parent;
      }
      return null;
    };

    const raycaster = new THREE.Raycaster();
    let downPos = { x: 0, y: 0 };
    let downTime = 0;

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
      downTime = performance.now();
      dragState.altKey = Boolean(e.altKey);
    };

    const onPointerUp = (e) => {
      dragState.altKey = Boolean(e.altKey);
      if (dragState.active || performance.now() < dragState.blockClickUntil || tc.axis !== null) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      const dt = performance.now() - downTime;
      if (dist < 6 && dt < 800) {
        const v = viewRef.current;
        if (!v || !onPickRef.current || !v.pickMeshes || !v.pickMeshes.length) return;
        const rect = renderer.domElement.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(v.pickMeshes, true);
        for (const h of hits) {
          const target = resolveHitTarget(h);
          if (target) {
            onPickRef.current(target);
            return;
          }
        }
      }
    };

    const onPointerMove = (e) => {
      dragState.altKey = Boolean(e.altKey);
      if (e.buttons !== 0 || dragState.active) return;
      if (tc.axis !== null) {
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      const v = viewRef.current;
      if (!v || !onPickRef.current || !v.pickMeshes || !v.pickMeshes.length) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(v.pickMeshes, true);
      renderer.domElement.style.cursor = hits.some((h) => Boolean(resolveHitTarget(h))) ? 'pointer' : '';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      controls.update();
      if (viewRef.current?.exhibitMgr) {
        viewRef.current.exhibitMgr.update(camera.position.x, camera.position.z);
      }
      renderer.render(scene, camera);
    };
    loop();

    viewRef.current = {
      renderer,
      scene,
      camera,
      controls,
      tc,
      gizmoAnchor,
      gizmoSession: null,
      clipMap: new WeakMap(),
      group: null,
      fitted: null,
      marker,
      boxHelper,
      dummyBoxMesh,
      exhibitMgr: null,
      pickMeshes: [],
      targetMap: new Map(),
      ptGeo: null,
      ptMat: null,
    };

    return () => {
      tc.removeEventListener('dragging-changed', onTcDraggingChanged);
      tc.removeEventListener('objectChange', onTcObjectChange);
      tc.detach();
      scene.remove(tcHelper);
      scene.remove(gizmoAnchor);
      tc.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(raf);
      ro?.disconnect();
      controls.dispose();
      marker.geometry.dispose();
      marker.material.dispose();
      boxHelper.geometry.dispose();
      boxHelper.material.dispose();
      dummyBoxMesh.geometry.dispose();
      const v = viewRef.current;
      if (v) {
        v.exhibitMgr?.dispose();
        v.ptGeo?.dispose();
        v.ptMat?.dispose();
        if (v.group) disposeGroup(v.group);
      }
      disposeLook();
      renderer.dispose();
      renderer.domElement.remove();
      viewRef.current = null;
    };
  }, []);

  const overrideKey = JSON.stringify(override ?? null);
  const exhibitsKey = JSON.stringify(exhibits ?? null);
  const imagesKey = images ? Object.keys(images.items ?? images).length : 0;

  useEffect(() => {
    if (!resolvedPiece) return undefined;
    const t = setTimeout(() => {
      const v = viewRef.current;
      if (!v) return;
      const opts = isShell ? { isShell: true } : { expectedId: id };
      const eff = applyOverride(resolvedPiece, JSON.parse(overrideKey), opts);
      const inst = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale }, eff, { id });

      if (v.exhibitMgr) {
        v.exhibitMgr.dispose();
        v.exhibitMgr = null;
      }
      if (v.ptGeo) {
        v.ptGeo.dispose();
        v.ptGeo = null;
      }
      if (v.ptMat) {
        v.ptMat.dispose();
        v.ptMat = null;
      }
      if (v.group) {
        v.scene.remove(v.group);
        disposeGroup(v.group);
      }
      v.group = inst.group;

      const frameRecs = [];
      const pickMeshes = [];
      const pickSet = new Set();
      const addPickMesh = (m) => {
        if (m && !pickSet.has(m)) {
          pickSet.add(m);
          pickMeshes.push(m);
        }
      };
      const targetMap = new Map();

      inst.group.traverse((o) => {
        if (o.isMesh && typeof o.name === 'string' && o.name.startsWith('frame:')) {
          const frameId = o.name.slice(6);
          const wp = o.getWorldPosition(new THREE.Vector3());
          const fMeta = (eff.meta?.frames || []).find((f) => f.id === frameId);
          const w = fMeta?.w || o.geometry?.parameters?.width || 1;
          const h = fMeta?.h || o.geometry?.parameters?.height || 1;
          frameRecs.push({
            key: id,
            frameId,
            mesh: o,
            world: { x: wp.x, z: wp.z },
            w,
            h,
          });
          o.userData.pickTarget = { kind: 'frame', id: frameId };
          addPickMesh(o);
          const zoneGroup = inst.group.getObjectByName(`zone-group:${frameId}`);
          const canRotateFrame = typeof fMeta?.x === 'number' && typeof fMeta?.z === 'number';
          targetMap.set(`frame:${frameId}`, { kind: 'frame', obj: zoneGroup || o, frameObj: o, canRotate: canRotateFrame });
        } else if (!o.isMesh && typeof o.name === 'string' && o.name.startsWith('prop:')) {
          const propId = o.name.slice(5);
          o.userData.pickTarget = { kind: 'prop', id: propId };
          addPickMesh(o);
          targetMap.set(`prop:${propId}`, { kind: 'prop', obj: o });
        }
      });

      const sceneItems = Array.isArray(inst.group.userData?.sceneItems) ? inst.group.userData.sceneItems : [];
      for (const item of sceneItems) {
        if (item.hidden) continue;
        targetMap.set(`item:${item.id}`, { kind: 'item', item });
        if (item.kind === 'object' && item.object) {
          addPickMesh(item.object);
        } else if (item.kind === 'island' && item.mesh) {
          addPickMesh(item.mesh);
        } else if (item.kind === 'instance' && item.mesh) {
          if (!item.mesh.userData.instanceToSceneItemId) item.mesh.userData.instanceToSceneItemId = {};
          item.mesh.userData.instanceToSceneItemId[item.instanceId] = item.id;
          addPickMesh(item.mesh);
        }
      }
      onSceneItemsRef.current?.(sceneItems);

      const pointsGroup = new THREE.Group();
      pointsGroup.name = 'info-points-pickers';
      const ptGeo = new THREE.SphereGeometry(0.22, 16, 12);
      const ptMat = new THREE.MeshBasicMaterial({
        color: tokenHex('accent', PALETTE.cyan),
        depthTest: false,
        toneMapped: false,
      });
      v.ptGeo = ptGeo;
      v.ptMat = ptMat;

      const allPts = eff.meta?.points || [];
      for (const pt of allPts) {
        if (typeof pt.x === 'number' && typeof pt.z === 'number') {
          const py = typeof pt.y === 'number' ? pt.y : 1.5;
          const s = isShell ? shellScale : 1;
          const sphere = new THREE.Mesh(ptGeo, ptMat);
          sphere.position.set(pt.x * s, py, pt.z * s);
          sphere.renderOrder = 9;
          sphere.name = `point:${pt.id}`;
          sphere.userData.pickTarget = { kind: 'point', id: pt.id, x: pt.x, y: py, z: pt.z };
          pointsGroup.add(sphere);
          addPickMesh(sphere);
          targetMap.set(`point:${pt.id}`, { kind: 'point', obj: sphere });
        }
      }
      inst.group.add(pointsGroup);

      if (exhibits && images && frameRecs.length) {
        const exhibitsObj = exhibits.frames ? exhibits : { frames: exhibits };
        const imagesObj = images.items ? images : { items: images };
        v.exhibitMgr = createExhibitManager(THREE, {
          frames: frameRecs,
          exhibits: exhibitsObj,
          images: imagesObj,
        });
      }

      v.pickMeshes = pickMeshes;
      v.targetMap = targetMap;

      v.scene.add(inst.group);

      const top = isShell ? (piece.meta.height ?? 4.5) - 0.3 : (eff.meta.size?.h ?? piece.meta.size.h) - 0.08;
      applyCutaway(inst.group, new THREE.Plane(new THREE.Vector3(0, -1, 0), top), v.clipMap);

      if (v.fitted !== id) {
        const box = new THREE.Box3().setFromObject(inst.group);
        const c = box.getCenter(new THREE.Vector3());
        const r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
        v.controls.target.set(c.x, 0.8, c.z);
        v.camera.position.set(c.x + r * 0.15, r * 0.95, c.z + r * 0.75);
        v.fitted = id;
        focusRef.current?.();
      }

      targetApplyRef.current?.();

      if (inst.isPlaceholder) setProblem(inst.errors.join('; '));
      else setProblem(eff.overrideErrors ? 'Xem trước đang hiện bản gốc vì còn lỗi.' : '');
    }, 60);
    return () => clearTimeout(t);
  }, [id, resolvedPiece, overrideKey, exhibitsKey, imagesKey, isShell, shellScale]);

  // Highlight selectedTarget & gắn Gizmo TransformControls
  useEffect(() => {
    const apply = () => {
      const v = viewRef.current;
      if (!v || !v.boxHelper) return;
      if (!selectedTarget) {
        v.boxHelper.visible = false;
        v.gizmoSession = null;
        v.tc?.detach();
        prevTargetKeyRef.current = null;
        setCanRotateTarget(false);
        return;
      }
      const key = `${selectedTarget.kind}:${selectedTarget.id}`;
      const rec = v.targetMap?.get(key);
      if (!rec) {
        v.boxHelper.visible = false;
        v.gizmoSession = null;
        v.tc?.detach();
        setCanRotateTarget(false);
        return;
      }

      let box3 = null;
      let liveObj = null;
      let canDirectBox = false;
      if (rec.kind === 'item') {
        box3 = box3FromPlain(rec.item?.box);
        if (rec.item?.kind === 'object' && rec.item.object) {
          liveObj = rec.item.object;
          canDirectBox = true;
        }
      } else if (rec.obj) {
        rec.obj.updateMatrixWorld(true);
        box3 = new THREE.Box3().setFromObject(rec.obj);
        if (rec.kind === 'point' || rec.kind === 'prop') {
          liveObj = rec.obj;
          canDirectBox = true;
        } else if (rec.obj.name?.startsWith('zone-group:')) {
          liveObj = rec.obj;
          canDirectBox = true;
        }
      }

      if (!box3 || box3.isEmpty()) {
        v.boxHelper.visible = false;
        v.gizmoSession = null;
        v.tc?.detach();
        return;
      }

      if (liveObj && canDirectBox) {
        v.boxHelper.setFromObject(liveObj);
      } else {
        syncDummyBox(v.dummyBoxMesh, box3);
        v.boxHelper.setFromObject(v.dummyBoxMesh);
      }
      v.boxHelper.visible = true;

      const center = box3.getCenter(new THREE.Vector3());
      if (prevTargetKeyRef.current !== key) {
        prevTargetKeyRef.current = key;
        v.controls.target.lerp(center, 0.35);
      }

      if (onTransformRef.current && v.tc && v.gizmoAnchor) {
        v.gizmoAnchor.position.copy(center);
        v.gizmoAnchor.rotation.set(0, 0, 0);
        v.gizmoAnchor.scale.set(1, 1, 1);
        v.gizmoAnchor.updateMatrixWorld(true);
        v.gizmoSession = { target: selectedTarget, box3, liveObj, canDirectBox };
        v.tc.attach(v.gizmoAnchor);
        const canRotate = rec.kind === 'frame' ? Boolean(rec.canRotate) : selectedTarget.kind !== 'point';
        setCanRotateTarget(canRotate);
        const effectiveMode = canRotate ? gizmoModeRef.current : 'translate';
        v.tc.setMode(effectiveMode);
        v.tc.showX = effectiveMode === 'translate';
        v.tc.showZ = effectiveMode === 'translate';
        v.tc.showY = true;
      } else {
        v.gizmoSession = null;
        v.tc?.detach();
        setCanRotateTarget(false);
      }
    };
    targetApplyRef.current = apply;
    apply();
  }, [selectedTarget]);

  // focus point marker (quả cầu đỏ)
  const fx = focus?.x;
  const fy = focus?.y ?? 1.4;
  const fz = focus?.z;
  useEffect(() => {
    const apply = () => {
      const v = viewRef.current;
      if (!v) return;
      if (typeof fx !== 'number' || typeof fz !== 'number') {
        v.marker.visible = false;
        return;
      }
      const s = isShell ? shellScale : 1;
      v.marker.position.set(fx * s, fy, fz * s);
      v.marker.visible = true;
      v.controls.target.set(fx * s, fy, fz * s);
      v.camera.position.set(fx * s + 2.6, fy + 3.2, fz * s + 3.4);
    };
    focusRef.current = apply;
    apply();
  }, [fx, fy, fz, isShell, shellScale]);

  return (
    <div
      className={`relative ${className} overflow-hidden rounded-card border border-line bg-surface-muted`}
      data-testid="room-3d"
    >
      <div
        ref={mountRef}
        className="absolute inset-0"
        aria-label="Xem thử 3D: kéo để xoay, cuộn để phóng to, bấm vào vật thể rồi kéo mũi tên để di chuyển hoặc xoay"
        role="img"
      />
      {onTransformTarget && selectedTarget && (
        <div
          className="absolute left-2 top-2 z-10 flex flex-wrap items-center gap-1 rounded-panel border border-line bg-surface p-1 shadow-sm"
          data-testid="gizmo-toolbar"
        >
          <button
            type="button"
            onClick={() => setGizmoMode('translate')}
            className={`rounded-control px-2.5 py-1 text-xs font-semibold ${
              gizmoMode === 'translate' ? 'bg-brand text-brand-foreground' : 'text-fg hover:bg-surface-hover'
            }`}
          >
            Dời 3D
          </button>
          {canRotateTarget && (
            <button
              type="button"
              onClick={() => setGizmoMode('rotate')}
              className={`rounded-control px-2.5 py-1 text-xs font-semibold ${
                gizmoMode === 'rotate' ? 'bg-brand text-brand-foreground' : 'text-fg hover:bg-surface-hover'
              }`}
            >
              Xoay Y
            </button>
          )}
          {onResetTarget && (
            <button
              type="button"
              onClick={() => onResetTarget(selectedTarget)}
              className="rounded-control px-2 py-1 text-xs font-semibold text-fg-secondary hover:bg-surface-hover"
            >
              Về gốc
            </button>
          )}
          {onDeleteTarget && (
            <button
              type="button"
              onClick={() => onDeleteTarget(selectedTarget)}
              className="rounded-control px-2 py-1 text-xs font-semibold text-primary-strong hover:bg-surface-hover"
            >
              {selectedTarget.kind === 'item' ? 'Ẩn' : 'Xoá'}
            </button>
          )}
        </div>
      )}
      {problem && (
        <p
          role="status"
          data-testid="room-3d-note"
          className="absolute inset-x-2 bottom-2 rounded-control bg-surface p-2 text-sm text-warning-foreground"
        >
          {problem}
        </p>
      )}
    </div>
  );
}
