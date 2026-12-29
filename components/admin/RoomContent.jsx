'use client';

/*
 * MỤC "NỘI DUNG" CỦA MÀN "SỬA PHÒNG": chữ của điểm thông tin (tiêu đề, nhãn, mô tả, thông số, ẩn điểm) và chữ vẽ
 * trong phòng / sảnh (bảng, băng rôn, biển, vòng quay…). Mỗi lần gõ là một bản sửa mới (onChange) – màn chính lưu vào
 * bản nháp như mọi chỉnh sửa khác. Logic thuần ở lib/admin/roomEdit.js (setPoint, setText, …).
 */

import React, { useEffect, useState } from 'react';
import { CONTENT_LIMITS } from '@/lib/rooms/text';
import {
  addCustomPoint, allPointsView, contentCounts, movePoint, pointView, removeCustomPoint,
  resetPoint, resetText, setPoint, setText, textView,
} from '@/lib/admin/roomEdit';
import { btnDanger, btnSecondary, focusRing, inputCls } from './ui';

// Ô nhập giữ chữ đang gõ ở chỗ riêng (bản sửa lưu chữ đã cắt khoảng trắng). Màn chính đổi `key` khi cần nạp lại
// (về mặc định, khôi phục, tải lại) nên ô chỉ đọc `value` lúc mới dựng.
function TextField({ id, label, value, onChange, maxLength, multiline = false, rows = 3, hint, placeholder, testId }) {
  const [local, setLocal] = useState(value);
  const Tag = multiline ? 'textarea' : 'input';
  const near = local.length >= maxLength * 0.9;
  return (
    <div className="space-y-1" data-testid={testId}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-fg">{label}</label>
        <span className={`text-xs tabular-nums ${near ? 'font-bold text-warning-foreground' : 'text-fg-muted'}`} aria-live="polite">
          {local.length}/{maxLength}
        </span>
      </div>
      <Tag
        id={id}
        {...(multiline ? { rows } : { type: 'text' })}
        value={local}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => { setLocal(e.target.value); onChange(e.target.value); }}
        className={`${inputCls} ${multiline ? 'resize-y leading-relaxed' : ''}`}
      />
      {hint && <p className="text-xs text-fg-muted">{hint}</p>}
    </div>
  );
}

// Danh sách thông số { label, value } (≤ 8 dòng); dòng trống vẫn giữ ở đây cho tới khi gõ.
function SpecsField({ idPrefix, specs, onChange }) {
  const [rows, setRows] = useState(specs.length ? specs : []);
  const update = (next) => { setRows(next); onChange(next); };
  const max = CONTENT_LIMITS.specs;
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-fg">Thông số ({rows.length}/{max})</legend>
      {rows.length === 0 && <p className="text-sm text-fg-muted">Chưa có thông số.</p>}
      {rows.map((r, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2" data-testid="spec-row">
          <input
            aria-label={`Tên thông số ${i + 1}`}
            id={`${idPrefix}-l${i}`}
            type="text"
            value={r.label}
            maxLength={CONTENT_LIMITS.spec}
            placeholder="Tên (vd. Thiết bị)"
            onChange={(e) => update(rows.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
            className={`${inputCls} min-w-0 flex-1 basis-32`}
          />
          <input
            aria-label={`Giá trị thông số ${i + 1}`}
            type="text"
            value={r.value}
            maxLength={CONTENT_LIMITS.spec}
            placeholder="Giá trị"
            onChange={(e) => update(rows.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
            className={`${inputCls} min-w-0 flex-[2] basis-40`}
          />
          <button type="button" onClick={() => update(rows.filter((_, j) => j !== i))} className={btnSecondary} aria-label={`Xoá thông số ${i + 1}`}>Xoá</button>
        </div>
      ))}
      <button type="button" disabled={rows.length >= max} onClick={() => setRows([...rows, { label: '', value: '' }])} className={btnSecondary}>Thêm dòng</button>
    </fieldset>
  );
}

function CoordField({ id, label, value, placeholder, onChangeNum }) {
  const [local, setLocal] = useState(value !== undefined && value !== null ? String(value) : '');
  useEffect(() => {
    const nextStr = value !== undefined && value !== null ? String(value) : '';
    const parsed = local === '' ? null : Number(local);
    if (value !== parsed) setLocal(nextStr);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold text-fg-secondary">{label}</label>
      <input
        id={id}
        type="number"
        step="0.05"
        value={local}
        placeholder={placeholder}
        onChange={(e) => {
          const v = e.target.value;
          setLocal(v);
          const n = Number(v);
          if (v !== '' && Number.isFinite(n)) onChangeNum(n);
        }}
        className={inputCls}
      />
    </div>
  );
}

function Badge({ children, tone = 'muted' }) {
  const cls = tone === 'brand' ? 'bg-brand-subtle text-brand' : 'bg-surface-muted text-fg-secondary';
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${cls}`}>{children}</span>;
}

export default function RoomContent({ base, edit, isShell, ver, selectedPoint, onSelectPoint, onChange, onReset, onError, showTexts = false, planNode = null }) {
  const counts = contentCounts(base, edit);
  const points = allPointsView(base, edit);
  const textKeys = Object.keys(base.texts ?? {});
  const sel = selectedPoint && points.some((p) => p.id === selectedPoint) ? selectedPoint : null;
  const pv = sel ? pointView(base, edit, sel) : null;
  const where = isShell ? 'sảnh' : 'phòng';

  const handleAddPoint = () => {
    const pos = base.anchors?.hall ?? base.anchors?.center ?? { x: 0, z: 0 };
    const r = addCustomPoint(base, edit, pos);
    if (r.error) {
      onError?.(r.error);
      return;
    }
    onChange(r.edit);
    onSelectPoint(r.id);
  };

  return (
    <div className="space-y-6" data-testid="room-content">
      <p className="text-sm text-fg-muted">
        {showTexts
          ? `Sửa chữ, vị trí điểm thông tin và chữ vẽ trong ${where}; xem trước 3D bên phải cập nhật ngay. Bấm Lưu nháp rồi Xuất bản như các chỉnh sửa khác.`
          : `Sửa tiêu đề, mô tả, vị trí hoặc ẩn/hiện các điểm thông tin 3D trong ${where}; xem trước 3D bên phải cập nhật ngay. Bấm Lưu nháp rồi Xuất bản như các chỉnh sửa khác.`}
      </p>

      <section aria-labelledby="rc-points-h" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 id="rc-points-h" className="font-extrabold text-fg">Điểm thông tin ({counts.points})</h2>
            {counts.editedPoints > 0 && <Badge tone="brand">{counts.editedPoints} đã sửa</Badge>}
            {counts.hiddenPoints > 0 && <Badge>{counts.hiddenPoints} đang ẩn</Badge>}
          </div>
          <button type="button" data-testid="add-info-point" onClick={handleAddPoint} className={btnSecondary}>
            Thêm điểm thông tin
          </button>
        </div>
        {points.length === 0 ? (
          <p className="text-sm text-fg-muted">{isShell ? 'Sảnh' : 'Phòng'} này chưa có điểm thông tin. Bấm “Thêm điểm thông tin” để tạo mới.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <ul className="max-h-[28rem] space-y-1 overflow-y-auto" aria-label="Chọn điểm thông tin để sửa">
              {points.map((v) => {
                const on = sel === v.id;
                return (
                  <li key={v.id}>
                    <button
                      type="button"
                      data-point={v.id}
                      aria-pressed={on}
                      onClick={() => onSelectPoint(on ? null : v.id)}
                      className={`w-full rounded-control border p-2 text-left text-sm transition-colors duration-fast ${focusRing} ${on ? 'border-brand bg-brand-subtle' : 'border-line hover:bg-surface-hover'}`}
                    >
                      <span className={`block font-semibold ${v.hidden ? 'text-fg-muted line-through' : 'text-fg'}`}>{v.title || v.id}</span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {v.isCustom && <Badge tone="brand">tự thêm</Badge>}
                        {!v.isCustom && v.edited && !v.hidden && <Badge tone="brand">đã sửa</Badge>}
                        {v.hidden && <Badge>đang ẩn</Badge>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {pv ? (
              <div key={`${sel}:${ver}`} className="space-y-4 rounded-panel border border-line bg-surface p-4" data-testid="point-form">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-extrabold text-fg">
                    {pv.isCustom ? `Sửa điểm tự thêm “${pv.title || pv.id}”` : `Sửa điểm “${pointView(base, { points: {} }, sel).title}”`}
                  </h3>
                  {pv.isCustom ? (
                    <button
                      type="button"
                      data-testid="remove-info-point"
                      onClick={() => { onChange(removeCustomPoint(edit, sel)); onSelectPoint(null); }}
                      className={btnDanger}
                    >
                      Xoá điểm
                    </button>
                  ) : (
                    <button type="button" disabled={!pv.edited} onClick={() => onReset(resetPoint(edit, sel))} className={btnSecondary}>Về mặc định</button>
                  )}
                </div>
                <label className="flex min-h-touch cursor-pointer items-center gap-3 text-fg">
                  <input id="rc-hidden" type="checkbox" checked={pv.hidden} onChange={(e) => onChange(setPoint(base, edit, sel, { hidden: e.target.checked }))} className={`h-5 w-5 accent-brand ${focusRing}`} />
                  <span className="font-semibold">Ẩn điểm này</span>
                  <span className="text-sm text-fg-muted">(khách không thấy nhãn và quả cầu)</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <CoordField id="rc-x" label="Toạ độ X (m)" value={pv.x} placeholder="0" onChangeNum={(n) => onChange(movePoint(base, edit, sel, { x: n }, { free: true }))} />
                  <CoordField id="rc-y" label="Độ cao Y (m)" value={pv.y} placeholder="1.4" onChangeNum={(n) => onChange(movePoint(base, edit, sel, { y: n }, { free: true }))} />
                  <CoordField id="rc-z" label="Toạ độ Z (m)" value={pv.z} placeholder="0" onChangeNum={(n) => onChange(movePoint(base, edit, sel, { z: n }, { free: true }))} />
                </div>
                <TextField id="rc-title" label="Tiêu đề" value={pv.title} maxLength={CONTENT_LIMITS.title} hint={pv.isCustom ? 'Bắt buộc nhập tiêu đề.' : 'Để trống: dùng tiêu đề mặc định.'} onChange={(v) => onChange(setPoint(base, edit, sel, { title: v }))} />
                <TextField id="rc-tag" label="Nhãn danh mục" value={pv.tag} maxLength={CONTENT_LIMITS.tag} onChange={(v) => onChange(setPoint(base, edit, sel, { tag: v }))} />
                <TextField id="rc-desc" label="Mô tả" value={pv.desc} multiline rows={6} maxLength={CONTENT_LIMITS.desc} onChange={(v) => onChange(setPoint(base, edit, sel, { desc: v }))} />
                <SpecsField idPrefix="rc-spec" specs={pv.specs} onChange={(rows) => onChange(setPoint(base, edit, sel, { specs: rows }))} />
              </div>
            ) : (
              <p className="self-center text-sm text-fg-muted">Chọn một điểm bên trái hoặc trên sơ đồ để sửa.</p>
            )}
          </div>
        )}
        {planNode}
      </section>

      {showTexts && (
        <section aria-labelledby="rc-texts-h" className="space-y-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 id="rc-texts-h" className="font-extrabold text-fg">Chữ trong {where} ({counts.texts})</h2>
            {counts.editedTexts > 0 && <Badge tone="brand">{counts.editedTexts} đã sửa</Badge>}
          </div>
          {textKeys.length === 0 ? (
            <p className="text-sm text-fg-muted">{isShell ? 'Sảnh' : 'Phòng'} này không có chữ sửa được.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {textKeys.map((k) => {
                const t = textView(base, edit, k);
                return (
                  <li key={`${k}:${ver}`} data-text-key={k} className={`space-y-2 rounded-panel border bg-surface p-3 ${t.edited ? 'border-brand' : 'border-line'}`}>
                    <TextField
                      id={`rc-text-${k.replace(/[^A-Za-z0-9_-]/g, '_')}`}
                      label={t.label}
                      value={t.value}
                      multiline={t.multiline}
                      rows={2}
                      maxLength={t.maxLength}
                      onChange={(v) => onChange(setText(base, edit, k, v))}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
                      <span className="min-w-0 break-words">Mặc định: {t.default}</span>
                      <button type="button" disabled={!t.edited} onClick={() => onReset(resetText(edit, k))} className="font-semibold text-brand underline disabled:text-fg-subtle disabled:no-underline">Về mặc định</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
