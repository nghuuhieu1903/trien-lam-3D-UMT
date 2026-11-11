'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { listBackups, restoreBackup } from '@/lib/admin/api';
import ConfirmDialog from './ConfirmDialog';
import { btnSecondary } from './ui';

const KINDS = [
  { id: 'site', label: 'Danh sách tầng đã xuất bản' },
  { id: 'layout', label: 'Bố cục đã xuất bản' },
  { id: 'layout.draft', label: 'Bản nháp (tầng và bố cục)' },
  { id: 'exhibits', label: 'Ảnh treo trên khung' },
  { id: 'images', label: 'Kho ảnh' },
];

// "20261105083000" (giờ UTC) -> giờ địa phương dễ đọc.
function formatStamp(s) {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(s);
  if (!m) return s;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
  return d.toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'medium' });
}

export default function BackupsPanel() {
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await listBackups();
      setItems(res.backups ?? []);
      setLoadError('');
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const cancel = useCallback(() => setPending(null), []);

  async function confirmRestore() {
    const b = pending;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await restoreBackup(b.file);
      setNotice(`Đã khôi phục bản ${formatStamp(b.time)}.`);
      setPending(null);
      await load();
    } catch (e) {
      setError(e.message);
      setPending(null);
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <section>
        <p role="alert" className="font-semibold text-warning-foreground">{loadError}</p>
        <button type="button" onClick={load} className={`${btnSecondary} mt-3`}>Thử lại</button>
      </section>
    );
  }
  if (!items) return <p role="status" className="text-fg-muted">Đang tải danh sách sao lưu…</p>;

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-extrabold text-fg">Sao lưu</h1>
      <p className="text-fg-secondary">Mỗi lần dữ liệu thay đổi, bản cũ được giữ lại (tối đa 10 bản cho mỗi loại). Khôi phục sẽ thay dữ liệu hiện tại bằng bản đã chọn.</p>
      {error && <p role="alert" className="font-semibold text-warning-foreground">{error}</p>}
      {notice && <p role="status" className="font-semibold text-fg">{notice}</p>}
      {KINDS.map((k) => {
        const rows = items.filter((b) => b.name === k.id);
        return (
          <div key={k.id} data-testid="backup-group" data-kind={k.id} className="space-y-2">
            <h2 className="text-lg font-extrabold text-fg">{k.label}</h2>
            {rows.length === 0 ? (
              <p className="text-fg-muted">Chưa có bản sao lưu.</p>
            ) : (
              <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
                {rows.map((b) => (
                  <li key={b.file} data-backup-file={b.file} className="flex flex-wrap items-center justify-between gap-3 p-3">
                    <span className="text-fg">{formatStamp(b.time)}</span>
                    <button type="button" onClick={() => setPending(b)} className={btnSecondary}>Khôi phục</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {pending && (
        <ConfirmDialog title="Khôi phục bản sao lưu?" confirmLabel="Khôi phục" cancelLabel="Giữ nguyên" busy={busy} busyLabel="Đang khôi phục…" onConfirm={confirmRestore} onCancel={cancel}>
          <p>Dữ liệu &quot;{KINDS.find((k) => k.id === pending.name)?.label}&quot; sẽ được thay bằng bản lúc {formatStamp(pending.time)}. Bản hiện tại vẫn được giữ lại trong danh sách sao lưu.</p>
          {(pending.name === 'site' || pending.name === 'layout') && (
            <p className="mt-2 font-semibold">Các chỉnh sửa chưa xuất bản trong bản nháp ở phần này sẽ bị bỏ.</p>
          )}
        </ConfirmDialog>
      )}
    </section>
  );
}
