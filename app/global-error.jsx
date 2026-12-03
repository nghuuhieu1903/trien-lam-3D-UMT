'use client';

import React, { useEffect } from 'react';
import { isStaleChunkError } from './error';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error('Lỗi toàn cục phía trình duyệt:', error);
    if (!isStaleChunkError(error) || typeof window === 'undefined') return;
    try {
      const key = 'umt_chunk_reload_at';
      const last = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  }, [error]);

  return (
    <html lang="vi">
      <body className="m-0 flex min-h-screen items-center justify-center bg-surface-muted p-6 font-sans text-fg">
        <div role="alert" className="w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-6 shadow-xl">
          <h1 className="text-xl font-extrabold">Cần tải lại trang để đồng bộ bản mới</h1>
          <p className="text-sm text-fg-secondary">
            {error?.message ? String(error.message) : 'Trình duyệt đang giữ gói mã cũ sau khi máy chủ build lại.'}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') window.location.reload();
              }}
              className="min-h-touch rounded-control bg-brand px-4 py-2 text-sm font-bold text-brand-foreground"
            >
              Tải lại ngay
            </button>
            {typeof reset === 'function' && (
              <button
                type="button"
                onClick={() => reset()}
                className="min-h-touch rounded-control border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-fg"
              >
                Thử lại
              </button>
            )}
          </div>
        </div>
      </body>
    </html>
  );
}
