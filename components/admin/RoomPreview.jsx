'use client';

/*
 * BÁO CÁO HỢP ĐỒNG CỦA MỘT PHÒNG
 * Tự nạp file phòng, dựng thử, kiểm tra lối đi rồi liệt kê lỗi, cảnh báo và số liệu.
 * Mọi thứ dựng ra chỉ để đo đều được giải phóng ngay.
 */

import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { createRoomCtx } from '@/lib/rooms/ctx';
import { loadPiece, instantiatePiece, roomUrl } from '@/lib/rooms/loader';
import { checkWalkability, countTriangles } from '@/lib/rooms/contract';

const fmt = (n) => String(Math.round(n * 100) / 100);

function disposeGroup(group) {
  group.traverse((o) => {
    o.geometry?.dispose?.();
    const m = o.material;
    (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => { if (!mm.map?.userData?.shared) mm.map?.dispose?.(); mm.dispose?.(); });
  });
}

async function buildReport(id) {
  const piece = await loadPiece(roomUrl(id), { expectedId: id });
  const inst = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id });
  const errors = [...inst.errors];
  const warnings = [...inst.warnings];
  if (!inst.isPlaceholder) {
    const w = checkWalkability(inst.meta, inst.colliders);
    errors.push(...w.errors);
    warnings.push(...w.warnings);
  }
  let meshes = 0;
  inst.group.traverse((o) => { if (o.isMesh) meshes += 1; });
  const report = {
    id,
    name: inst.meta.name,
    placeholder: inst.isPlaceholder,
    errors,
    warnings,
    triangles: inst.isPlaceholder ? null : countTriangles(inst.group),
    meshes: inst.isPlaceholder ? null : meshes,
    size: inst.meta.size,
    doors: inst.meta.doors || [],
    frames: (inst.meta.frames || []).length,
    points: (inst.meta.points || []).length,
  };
  disposeGroup(inst.group);
  return report;
}

function List({ items, tone }) {
  if (!items.length) return null;
  return (
    <ul className={`mt-2 space-y-1 text-sm list-disc pl-5 ${tone}`}>
      {items.map((t, i) => <li key={i} className="break-words">{t}</li>)}
    </ul>
  );
}

export default function RoomPreview({ id }) {
  const [report, setReport] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setReport(null);
    buildReport(id)
      .then((r) => { if (!cancelled) setReport(r); })
      .catch((e) => { if (!cancelled) setReport({ id, name: id, placeholder: true, errors: [`Lỗi kiểm tra: ${e?.message || e}`], warnings: [], triangles: null, meshes: null, size: null, doors: [], frames: 0, points: 0 }); });
    return () => { cancelled = true; };
  }, [id]);

  if (!report) return <p className="p-6 text-sm text-fg-muted" role="status">Đang kiểm tra phòng…</p>;

  const stat = (label, value) => (
    <div className="bg-surface-muted rounded-panel px-3 py-2">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="text-sm font-bold text-fg">{value}</dd>
    </div>
  );

  return (
    <section className="p-6 space-y-6" data-testid="room-report">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-fg-muted">Báo cáo phòng</p>
        <h1 className="text-2xl font-extrabold text-fg">{report.name} <span className="text-base font-semibold text-fg-muted">({report.id})</span></h1>
      </header>

      <div>
        <h2 className={`text-lg font-bold ${report.errors.length ? 'text-primary-strong' : 'text-fg'}`}>{report.errors.length} lỗi</h2>
        <List items={report.errors} tone="text-primary-strong" />
        {report.placeholder && <p className="mt-2 text-sm text-fg-muted">Tour đang hiện phòng giữ chỗ thay cho phòng này.</p>}
      </div>

      <div>
        <h2 className={`text-lg font-bold ${report.warnings.length ? 'text-warning' : 'text-fg'}`}>{report.warnings.length} cảnh báo</h2>
        <List items={report.warnings} tone="text-warning" />
      </div>

      <dl className="grid grid-cols-2 gap-3">
        {stat('Tam giác', report.triangles == null ? '—' : report.triangles.toLocaleString('vi-VN'))}
        {stat('Mesh', report.meshes == null ? '—' : report.meshes)}
        {stat('Kích thước', report.size ? `${fmt(report.size.w)} × ${fmt(report.size.d)} × ${fmt(report.size.h)} m` : '—')}
        {stat('Khung ảnh', report.frames)}
        {stat('Điểm thông tin', report.points)}
      </dl>

      <div>
        <h2 className="text-lg font-bold text-fg">Cửa ({report.doors.length})</h2>
        <ul className="mt-2 space-y-1 text-sm text-fg-secondary">
          {report.doors.map((d) => <li key={d.id}><b className="text-fg">{d.id}</b> · tường {d.wall} · rộng {fmt(d.width)} m</li>)}
        </ul>
      </div>
    </section>
  );
}
