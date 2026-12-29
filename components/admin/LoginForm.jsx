'use client';

import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { login } from '@/lib/admin/api';
import HelpCenter from '@/components/help/HelpCenter';
import { ADMIN_LOGIN_HELP } from '@/data/helpContent';
import { btnPrimary, focusRing, inputCls } from './ui';

export default function LoginForm({ notice, onSuccess, embedded = false }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);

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
    : 'flex min-h-screen items-center justify-center admin-backdrop p-4 md:p-8';

  return (
    <Wrapper className={wrapperCls}>
      <div className="w-full max-w-md rounded-panel border border-line bg-surface p-6 shadow-2xl md:p-8">
        <div className="mb-6 border-b border-line pb-5 text-center">
          <div className="mx-auto mb-3 w-fit rounded-card bg-on-overlay px-2">
            <img src="/panos/umt-logo.png" alt="Logo UMT" className="h-20 w-auto" />
          </div>
          <h1 className="text-xl font-bold text-fg">Quản trị không gian trưng bày 3D</h1>
        </div>

        {notice && (
          <div role="status" className="mb-5 flex items-start gap-2.5 rounded-control border border-line bg-surface-muted p-3 text-sm text-fg-secondary">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brand mt-0.5" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="admin-password" className="block text-sm font-semibold text-fg">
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
            <div role="alert" className="rounded-control border border-warning/40 bg-warning-soft p-3 text-sm font-semibold text-warning-foreground">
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

        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          aria-haspopup="dialog"
          className={`mx-auto mt-3 flex min-h-touch items-center rounded-control px-3 text-sm font-semibold text-brand hover:underline ${focusRing}`}
        >
          Không đăng nhập được?
        </button>
        {helpOpen && <HelpCenter title="Trợ giúp đăng nhập" topics={[ADMIN_LOGIN_HELP]} onClose={() => setHelpOpen(false)} />}

        <div className="mt-6 border-t border-line pt-4 text-center text-xs text-fg-subtle">
          Đại học Quản lý và Công nghệ TP.HCM · UMT
        </div>
      </div>
    </Wrapper>
  );
}
