'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getSession, logout as apiLogout, setUnauthorizedHandler } from '@/lib/admin/api';
import LoginForm from './LoginForm';

// Cổng đăng nhập Gentelella v4: chỉ vẽ `children` khi đã có phiên.
export default function AdminGate({ children }) {
  const [state, setState] = useState('loading'); // loading | login | in | error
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
      .then(({ loggedIn }) => alive && setState(loggedIn ? 'in' : 'login'))
      .catch((e) => {
        if (!alive) return;
        setMessage(e.message);
        setState('error');
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setMessage('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.');
      setState('login');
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
    setState('login');
  }, []);

  const wrapperCls = `admin-gentelella ${theme === 'dark' ? 'dark' : ''}`;

  if (state === 'loading') {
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

  if (state === 'error') {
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

  if (state === 'login') {
    return (
      <div className={wrapperCls}>
        <LoginForm notice={message} onSuccess={() => { setMessage(''); setState('in'); }} />
      </div>
    );
  }

  return typeof children === 'function' ? children({ logout }) : children;
}
