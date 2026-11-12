'use client';

import React, { useCallback, useRef, useState } from 'react';
import AdminGate from './AdminGate';
import BackupsPanel from './BackupsPanel';
import ConfirmDialog from './ConfirmDialog';
import FloorSettings from './FloorSettings';
import FrameAssigner from './FrameAssigner';
import ImageLibrary from './ImageLibrary';
import LayoutEditor from './LayoutEditor';
import PasswordForm from './PasswordForm';
import RoomEditor from './RoomEditor';
import { focusRing } from './ui';

// Màn "Ảnh trưng bày": thẻ Kho ảnh / Treo ảnh. Chỉ thẻ đang mở được gắn vào, nên chỉ có một nguồn "chưa lưu" tại một lúc.
const TABS = [
  { id: 'library', label: 'Kho ảnh' },
  { id: 'assign', label: 'Treo ảnh' },
];

function ExhibitsScreen({ onDirtyChange }) {
  const [tab, setTab] = useState('library');
  const [pending, setPending] = useState(null);
  const dirtyRef = useRef(false);
  const report = useCallback((v) => {
    dirtyRef.current = v;
    onDirtyChange(v);
  }, [onDirtyChange]);
  const cancel = useCallback(() => setPending(null), []);
  const goto = (id) => {
    if (id === tab) return;
    if (dirtyRef.current) setPending(id);
    else setTab(id);
  };
  const tabBtn = (selected) =>
    `inline-flex min-h-touch items-center rounded-control px-5 font-semibold transition-colors duration-fast ${focusRing} ${
      selected ? 'bg-primary-soft text-primary-strong' : 'text-fg-secondary hover:bg-surface-hover'
    }`;
  return (
    <div className="space-y-5">
      <div role="group" aria-label="Chọn thẻ" className="flex gap-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => goto(t.id)} className={tabBtn(tab === t.id)}>{t.label}</button>
        ))}
      </div>
      {tab === 'library' ? <ImageLibrary onDirtyChange={report} /> : <FrameAssigner onDirtyChange={report} />}
      {pending && (
        <ConfirmDialog title="Bỏ các thay đổi chưa lưu?" confirmLabel="Bỏ thay đổi" cancelLabel="Tiếp tục sửa" onConfirm={() => { const id = pending; setPending(null); setTab(id); }} onCancel={cancel}>
          <p>Thẻ này có chỉnh sửa chưa bấm Lưu. Nếu chuyển thẻ, các chỉnh sửa sẽ mất.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

const SCREENS = [
  { id: 'exhibits', label: 'Ảnh trưng bày', render: ({ onDirtyChange }) => <ExhibitsScreen onDirtyChange={onDirtyChange} /> },
  { id: 'layout', label: 'Bố cục tầng', render: ({ onDirtyChange }) => <LayoutEditor onDirtyChange={onDirtyChange} /> },
  { id: 'rooms', label: 'Sửa phòng', render: ({ onDirtyChange }) => <RoomEditor onDirtyChange={onDirtyChange} /> },
  { id: 'floors', label: 'Tầng & thang máy', render: ({ onDirtyChange }) => <FloorSettings onDirtyChange={onDirtyChange} /> },
  { id: 'backups', label: 'Sao lưu', render: () => <BackupsPanel /> },
  { id: 'password', label: 'Đổi mật khẩu', render: () => <PasswordForm /> },
];

function Shell({ logout }) {
  const [active, setActive] = useState('exhibits');
  const screen = SCREENS.find((s) => s.id === active);
  const dirtyRef = useRef(false);
  const [pending, setPending] = useState(null);
  const onDirtyChange = useCallback((v) => {
    dirtyRef.current = v;
  }, []);
  const leave = (action) => (dirtyRef.current ? setPending(() => action) : action());
  const cancelLeave = useCallback(() => setPending(null), []);
  const navBtn = (selected) =>
    `flex min-h-touch w-full items-center rounded-control px-4 text-left font-semibold transition-colors duration-fast ${focusRing} ${
      selected ? 'bg-primary-soft text-primary-strong' : 'text-fg-secondary hover:bg-surface-hover'
    }`;
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface text-fg md:flex-row">
      <nav aria-label="Menu quản trị" className="shrink-0 space-y-1 border-b border-line p-3 md:w-64 md:overflow-y-auto md:border-b-0 md:border-r">
        <p className="px-4 py-2 text-sm font-extrabold uppercase tracking-wider text-brand">Quản trị UMT</p>
        {SCREENS.map((s) => (
          <button key={s.id} type="button" onClick={() => (s.id === active ? null : leave(() => setActive(s.id)))} aria-current={active === s.id ? 'page' : undefined} className={navBtn(active === s.id)}>
            {s.label}
          </button>
        ))}
        <button type="button" onClick={() => leave(logout)} className={navBtn(false)}>Đăng xuất</button>
      </nav>
      <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-8">{screen.render({ onDirtyChange })}</main>
      {pending && (
        <ConfirmDialog title="Bỏ các thay đổi chưa lưu?" confirmLabel="Bỏ thay đổi" cancelLabel="Tiếp tục sửa" onConfirm={() => { const a = pending; setPending(null); a(); }} onCancel={cancelLeave}>
          <p>Màn hình này có chỉnh sửa chưa bấm Lưu. Nếu rời màn hình này, các chỉnh sửa sẽ mất.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

export default function AdminApp() {
  return <AdminGate>{({ logout }) => <Shell logout={logout} />}</AdminGate>;
}
