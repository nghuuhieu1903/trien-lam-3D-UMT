'use client';

import React, { useCallback, useEffect, useReducer, useState } from 'react';
import { getSession, logout as apiLogout, setUnauthorizedHandler } from '@/lib/admin/api';
import { gateReducer, INITIAL_GATE } from '@/lib/admin/gate';
import LoginForm from './LoginForm';

// Cổng đăng nhập Gentelella v4: chỉ vẽ `children` khi đã có phiên.
export default function AdminGate({ children }) {
  const [gate, dispatch] = useReducer(gateReducer, INITIAL_GATE);
  const [fatal, setFatal] = useState(false); // lỗi khi đọc phiên
  const [message, setMessage] = useState('');
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('umt_admin_theme');
      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
      }
    } catch {
      // Bỏ qua lỗi truy cập localStorage
    }
  }, []);

  useEffect(() => {
    let alive = true;
    getSession()
      .then(({ loggedIn }) => alive && dispatch(loggedIn ? 'session-ok' : 'session-none'))
      .catch((e) => {
        if (!alive) return;
        setMessage(e.message);
        setFatal(true);
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      dispatch('unauthorized');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } catch {
      // Dù lỗi mạng vẫn quay về form đăng nhập
    }
    setMessage('');
    dispatch('logout');
  }, []);

  const wrapperCls = `admin-gentelella ${theme === 'dark' ? 'dark' : ''}`;

  if (fatal) {
    return (
      <div className={wrapperCls}>
        <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
          <div role="alert" className="w-full max-w-md rounded-panel border border-line bg-surface p-6 shadow-xl">
            <p className="font-semibold text-fg">{message}</p>
          </div>
        </main>
      </div>
    );
  }

  if (gate.phase === 'checking') {
    return (
      <div className={wrapperCls}>
        <main className="flex min-h-screen items-center justify-center bg-canvas text-fg-muted" role="status">
          <div className="flex items-center gap-3 font-medium">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-success border-t-transparent" aria-hidden="true" />
            <span>Đang tải thông tin phiên…</span>
          </div>
        </main>
      </div>
    );
  }

  if (gate.phase === 'login') {
    return (
      <div className={wrapperCls}>
        <LoginForm notice={message} onSuccess={() => { setMessage(''); dispatch('login-ok'); }} />
      </div>
    );
  }

  const content = typeof children === 'function' ? children({ logout }) : children;

  // Luôn cùng một cấu trúc để Shell không bị remount; hết phiên giữa chừng chỉ mount/unmount lớp phủ.
  // Giữ nguyên Shell (không mất chỉnh sửa), phủ form đăng nhập lên trên.
  return (
    <>
      {content}
      {gate.reauth && (
      <div className={wrapperCls}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đăng nhập lại"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-canvas/80 backdrop-blur-sm"
        >
          <LoginForm
            embedded
            notice="Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục — chỉnh sửa của bạn vẫn được giữ."
            onSuccess={() => { setMessage(''); dispatch('login-ok'); }}
          />
        </div>
      </div>
      )}
    </>
  );
}
