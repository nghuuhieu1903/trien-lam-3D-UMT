'use client';

import React, { useEffect } from 'react';

export function isStaleChunkError(err) {
  const msg = String(err?.message || err?.name || '');
  return (
    err?.name === 'ChunkLoadError' ||
    /Loading chunk [\w-]+ failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg)
  );
}

export default function AppError({ error, reset }) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error('Lỗi ứng dụng phía trình duyệt:', error);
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

  const stale = isStaleChunkError(error);

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-surface-muted p-6 text-fg">
      <div
        role="alert"
        className="w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-6 shadow-xl"
      >
        <h1 className="text-xl font-extrabold text-fg">
          {stale ? 'Phiên bản mới vừa được cập nhật' : 'Đã xảy ra sự cố hiển thị trên trình duyệt'}
        </h1>
        <p className="text-sm leading-relaxed text-fg-secondary">
          {stale
            ? 'Máy chủ vừa cập nhật gói giao diện mới. Hãy bấm tải lại hoàn toàn để nhận bản mới nhất.'
            : 'Trình duyệt gặp lỗi khi khởi tạo trang (ví dụ bộ nhớ đệm cũ hoặc trình duyệt đang tắt tăng tốc phần cứng WebGL).'}
        </p>
        {error?.message && (
          <p className="break-words rounded-control border border-line bg-surface-muted p-3 font-mono text-xs text-fg-muted">
            {String(error.message)}
          </p>
        )}
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') window.location.reload();
            }}
            className="min-h-touch flex-1 rounded-control bg-brand px-4 py-2 text-sm font-bold text-brand-foreground transition-colors hover:opacity-90"
          >
            Tải lại trang
          </button>
          {typeof reset === 'function' && (
            <button
              type="button"
              onClick={() => reset()}
              className="min-h-touch rounded-control border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-fg transition-colors hover:bg-surface-hover"
            >
              Thử lại
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
