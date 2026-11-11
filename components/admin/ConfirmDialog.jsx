'use client';

import React, { useEffect, useRef } from 'react';
import { btnDanger, btnSecondary } from './ui';

export default function ConfirmDialog({ title, children, confirmLabel, cancelLabel = 'Huỷ', busy, busyLabel = 'Đang xoá…', onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md space-y-4 rounded-panel bg-surface p-6 shadow-xl">
        <h2 id="confirm-title" className="text-xl font-extrabold text-fg">{title}</h2>
        <div className="text-fg-secondary">{children}</div>
        <div className="flex justify-end gap-3">
          <button ref={cancelRef} type="button" onClick={onCancel} className={btnSecondary}>{cancelLabel}</button>
          <button type="button" onClick={onConfirm} disabled={busy} className={btnDanger}>{busy ? busyLabel : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
