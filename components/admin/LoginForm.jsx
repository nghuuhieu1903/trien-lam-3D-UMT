'use client';

import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { login } from '@/lib/admin/api';
import { btnPrimary, inputCls } from './ui';

export default function LoginForm({ notice, onSuccess, embedded = false }) {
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

  const Wrapper = embedded ? 'div' : 'main';
  const wrapperCls = embedded
    ? 'flex w-full items-center justify-center p-4'
    : 'flex min-h-screen items-center justify-center bg-canvas p-4 md:p-8';

  return (
    <Wrapper className={wrapperCls}>
      <div className="w-full max-w-md rounded-panel border border-line bg-surface p-6 shadow-2xl md:p-8">
        <div className="mb-6 flex items-center gap-3 border-b border-line pb-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-card bg-success text-success-foreground shadow-sm font-black text-2xl">
            U
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-fg">UMT Admin</h1>
              <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success border border-success/30">
                v4.2
              </span>
            </div>
            <p className="text-xs text-fg-muted">Hệ thống Quản trị Không gian Trưng bày 3D</p>
          </div>
        </div>

        {notice && (
          <div role="status" className="mb-5 flex items-start gap-2.5 rounded-control border border-line bg-surface-muted p-3 text-xs text-fg-secondary">
            <ShieldCheck className="h-4 w-4 shrink-0 text-success mt-0.5" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="admin-password" className="block text-xs font-bold uppercase tracking-wider text-fg-secondary">
                Mật khẩu quản trị
              </label>
            </div>
            <div className="relative">
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu…"
                className={`${inputCls} pr-10`}
              />
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-fg-subtle">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-control border border-warning/40 bg-warning-soft/20 p-3 text-xs font-semibold text-warning-foreground">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !password}
            className={`${btnPrimary} w-full py-2.5 font-bold shadow-sm`}
          >
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-4 text-center text-[11px] text-fg-subtle">
          Đại học Quản lý và Công nghệ TP.HCM · UMT
        </div>
      </div>
    </Wrapper>
  );
}
