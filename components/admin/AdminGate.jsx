'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getSession, logout as apiLogout, setUnauthorizedHandler } from '@/lib/admin/api';
import LoginForm from './LoginForm';

// Cổng đăng nhập: chỉ vẽ `children` khi đã có phiên. children có thể là hàm nhận { logout }.
export default function AdminGate({ children }) {
  const [state, setState] = useState('loading'); // loading | login | in | error
  const [message, setMessage] = useState('');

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
      // dù lỗi vẫn quay về form đăng nhập
    }
    setMessage('');
    setState('login');
  }, []);

  if (state === 'loading') {
    return <main className="flex min-h-screen items-center justify-center bg-surface-muted text-fg-muted" role="status">Đang tải…</main>;
  }
  if (state === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface-muted p-6">
        <p role="alert" className="rounded-panel bg-surface px-6 py-4 font-semibold text-fg shadow-xl">{message}</p>
      </main>
    );
  }
  if (state === 'login') {
    return <LoginForm notice={message} onSuccess={() => { setMessage(''); setState('in'); }} />;
  }
  return typeof children === 'function' ? children({ logout }) : children;
}
