'use client';

import React, { useState } from 'react';
import { login } from '@/lib/admin/api';
import { btnPrimary, inputCls } from './ui';

export default function LoginForm({ notice, onSuccess }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(password);
      setPassword('');
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-muted p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-panel bg-surface p-6 shadow-xl">
        <h1 className="text-2xl font-extrabold text-fg">Quản trị tham quan UMT</h1>
        {notice && <p role="status" className="text-sm text-fg-secondary">{notice}</p>}
        <div className="space-y-1">
          <label htmlFor="admin-password" className="block text-sm font-semibold text-fg">Mật khẩu</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-warning-foreground">{error}</p>}
        <button type="submit" disabled={busy || !password} className={`${btnPrimary} w-full`}>
          {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </main>
  );
}
