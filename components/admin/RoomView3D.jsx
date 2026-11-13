'use client';

/*
 * XEM THỬ 3D MỘT PHÒNG / SẢNH TẦNG TRONG MÀN "SỬA PHÒNG"
 * Dựng mảnh bằng đúng đường của tour (applyOverride + instantiatePiece) với chỉnh sửa chưa lưu, xoay / phóng bằng chuột.
 * Đổi chỉnh sửa thì dựng lại (gom 250 ms), mảnh cũ được giải phóng. Mặt cắt ngang ngay dưới trần để nhìn vào trong.
 * focus { x, y?, z } (toạ độ trong mảnh): đưa camera tới đó và đánh dấu bằng một quả cầu đỏ (điểm thông tin đang sửa).
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRoomCtx, PALETTE } from '@/lib/rooms/ctx';
import { applyOverride, instantiatePiece } from '@/lib/rooms/loader';
import { disposeGroup } from '@/lib/admin/pieceLoad';
import { applyRenderLook, lookLights } from '@/lib/world/renderLook';

export default function RoomView3D({ id, piece, override, isShell = false, shellScale = 1, focus = null }) {
  const mountRef = useRef(null);
  const viewRef = useRef(null);
  const focusRef = useRef(null); // áp lại điểm đang chọn sau lần dựng đầu
  const [problem, setProblem] = useState('');

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // nền trong suốt: thấy nền token của khung
    } catch {
      setProblem('Trình duyệt không hỗ trợ WebGL, không xem thử 3D được.');
      return undefined;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const disposeLook = applyRenderLook(THREE, renderer, scene); // cùng tone mapping / phản chiếu với tour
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
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      controls.update();
      renderer.render(scene, camera);
    };
    loop();
    const marker = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshBasicMaterial({ color: PALETTE.red, depthTest: false, toneMapped: false }));
    marker.renderOrder = 10;
    marker.visible = false;
    scene.add(marker);
    viewRef.current = { renderer, scene, camera, controls, group: null, fitted: null, marker };
    return () => {
      marker.geometry.dispose();
      marker.material.dispose();
      cancelAnimationFrame(raf);
      ro?.disconnect();
      controls.dispose();
      if (viewRef.current?.group) disposeGroup(viewRef.current.group);
      disposeLook();
      renderer.dispose();
      renderer.domElement.remove();
      viewRef.current = null;
    };
  }, []);

  const overrideKey = JSON.stringify(override ?? null);
  useEffect(() => {
    if (!piece) return undefined;
    const t = setTimeout(() => {
      const v = viewRef.current;
      if (!v) return;
      const opts = isShell ? { isShell: true } : { expectedId: id };
      const eff = applyOverride(piece, JSON.parse(overrideKey), opts);
      const inst = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale }, eff, { id });
      if (v.group) {
        v.scene.remove(v.group);
        disposeGroup(v.group);
      }
      v.group = inst.group;
      v.scene.add(inst.group);
      // cắt ngang ngay dưới trần (phòng) / dưới mặt cắt khung tầng (sảnh) để nhìn từ trên xuống thấy bên trong
      const top = isShell ? (piece.meta.height ?? 4.5) - 0.3 : piece.meta.size.h - 0.08;
      v.renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), top)];
      if (v.fitted !== id) {
        const box = new THREE.Box3().setFromObject(inst.group);
        const c = box.getCenter(new THREE.Vector3());
        const r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
        v.controls.target.set(c.x, 0.8, c.z);
        v.camera.position.set(c.x + r * 0.15, r * 0.95, c.z + r * 0.75);
        v.fitted = id;
        focusRef.current?.(); // đã chọn điểm trước khi dựng xong lần đầu: vẫn nhìn vào điểm đó
      }
      if (inst.isPlaceholder) setProblem(inst.errors.join('; '));
      // chỉnh sửa sai luật: tour sẽ bỏ qua và dựng bản gốc – xem trước cũng vậy, nói rõ để không tưởng là đã áp
      else setProblem(eff.overrideErrors ? 'Xem trước đang hiện bản gốc vì còn lỗi.' : '');
    }, 250);
    return () => clearTimeout(t);
  }, [id, piece, overrideKey, isShell, shellScale]);

  // điểm thông tin đang sửa: quả cầu đỏ + camera nhìn vào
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
    <div className="relative h-full min-h-[260px] w-full overflow-hidden rounded-card border border-line bg-surface-muted" data-testid="room-3d">
      <div ref={mountRef} className="absolute inset-0" aria-label="Xem thử 3D: kéo để xoay, cuộn để phóng to" role="img" />
      {problem && <p role="status" data-testid="room-3d-note" className="absolute inset-x-2 bottom-2 rounded-control bg-surface p-2 text-sm text-warning-foreground">{problem}</p>}
    </div>
  );
}
