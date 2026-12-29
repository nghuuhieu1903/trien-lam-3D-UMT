'use client';

import React, { useState } from 'react';
import { changePassword } from '@/lib/admin/api';
import { btnPrimary, inputCls } from './ui';

const MIN = 8;

export default function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setDone(false);
    if (next.length < MIN) return setError(`Mật khẩu mới phải có ít nhất ${MIN} ký tự`);
    if (next !== confirm) return setError('Mật khẩu nhập lại không khớp');
    setBusy(true);
    setError('');
    try {
      await changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const field = (id, label, value, set, auto) => (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-semibold text-fg">{label}</label>
      <input id={id} type="password" autoComplete={auto} required value={value} onChange={(e) => set(e.target.value)} className={inputCls} />
    </div>
  );

  return (
    <section>
      <h1 className="text-2xl font-extrabold text-fg">Đổi mật khẩu</h1>
      <form onSubmit={submit} className="mt-4 max-w-md space-y-4 rounded-panel border border-line bg-surface p-5">
        {field('pw-current', 'Mật khẩu hiện tại', current, setCurrent, 'current-password')}
        {field('pw-next', `Mật khẩu mới (ít nhất ${MIN} ký tự)`, next, setNext, 'new-password')}
        {field('pw-confirm', 'Nhập lại mật khẩu mới', confirm, setConfirm, 'new-password')}
        {error && <p role="alert" className="text-sm font-semibold text-warning-foreground">{error}</p>}
        {done && <p role="status" className="text-sm font-semibold text-brand">Đã đổi mật khẩu.</p>}
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Đang lưu…' : 'Đổi mật khẩu'}</button>
      </form>
    </section>
  );
}
