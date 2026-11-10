'use client';

import React, { useState } from 'react';
import AdminGate from './AdminGate';
import ImageLibrary from './ImageLibrary';
import PasswordForm from './PasswordForm';
import { focusRing } from './ui';

// Màn "Ảnh trưng bày": ở bước sau sẽ thêm thẻ Kho ảnh / Treo ảnh tại đây.
function ExhibitsScreen() {
  return <ImageLibrary />;
}

function Placeholder({ title }) {
  return (
    <section>
      <h1 className="text-2xl font-extrabold text-fg">{title}</h1>
      <p className="mt-3 text-fg-muted">Sẽ có ở bước sau.</p>
    </section>
  );
}

const SCREENS = [
  { id: 'exhibits', label: 'Ảnh trưng bày', render: () => <ExhibitsScreen /> },
  { id: 'layout', label: 'Bố cục tầng', render: () => <Placeholder title="Bố cục tầng" /> },
  { id: 'floors', label: 'Tầng & thang máy', render: () => <Placeholder title="Tầng & thang máy" /> },
  { id: 'backups', label: 'Sao lưu', render: () => <Placeholder title="Sao lưu" /> },
  { id: 'password', label: 'Đổi mật khẩu', render: () => <PasswordForm /> },
];

function Shell({ logout }) {
  const [active, setActive] = useState('exhibits');
  const screen = SCREENS.find((s) => s.id === active);
  const navBtn = (selected) =>
    `flex min-h-touch w-full items-center rounded-control px-4 text-left font-semibold transition-colors duration-fast ${focusRing} ${
      selected ? 'bg-primary-soft text-primary-strong' : 'text-fg-secondary hover:bg-surface-hover'
    }`;
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface text-fg md:flex-row">
      <nav aria-label="Menu quản trị" className="shrink-0 space-y-1 border-b border-line p-3 md:w-64 md:overflow-y-auto md:border-b-0 md:border-r">
        <p className="px-4 py-2 text-sm font-extrabold uppercase tracking-wider text-brand">Quản trị UMT</p>
        {SCREENS.map((s) => (
          <button key={s.id} type="button" onClick={() => setActive(s.id)} aria-current={active === s.id ? 'page' : undefined} className={navBtn(active === s.id)}>
            {s.label}
          </button>
        ))}
        <button type="button" onClick={logout} className={navBtn(false)}>Đăng xuất</button>
      </nav>
      <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-8">{screen.render()}</main>
    </div>
  );
}

export default function AdminApp() {
  return <AdminGate>{({ logout }) => <Shell logout={logout} />}</AdminGate>;
}
