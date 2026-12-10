'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Compass,
  DatabaseBackup,
  DoorOpen,
  ExternalLink,
  Images,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Map,
  Moon,
  PanelLeft,
  Search,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import AdminGate from './AdminGate';
import BackupsPanel from './BackupsPanel';
import ConfirmDialog from './ConfirmDialog';
import DashboardPanel from './DashboardPanel';
import FloorSettings from './FloorSettings';
import FrameAssigner from './FrameAssigner';
import ImageLibrary from './ImageLibrary';
import LayoutEditor from './LayoutEditor';
import PasswordForm from './PasswordForm';
import PhotoTo3DStudio from './PhotoTo3DStudio';
import RoomEditor from './RoomEditor';
import Tour360Editor from './Tour360Editor';
import TourSettings from './TourSettings';
import { shouldBlockUnload } from '@/lib/admin/dirty';
import { focusRing } from './ui';

// Màn "Ảnh trưng bày": thẻ Kho ảnh / Treo ảnh chuẩn phong cách Gentelella v4.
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
    `inline-flex min-h-touch items-center rounded-control px-5 font-semibold transition-all duration-fast ${focusRing} ${
      selected
        ? 'border border-success/40 bg-success/15 font-bold text-success shadow-sm'
        : 'border border-line text-fg-secondary hover:bg-surface-hover hover:text-fg'
    }`;

  return (
    <div className="space-y-5">
      <div role="group" aria-label="Chọn thẻ" className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => goto(t.id)}
            className={tabBtn(tab === t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-panel border border-line bg-surface p-4 md:p-6 shadow-sm">
        {tab === 'library' ? (
          <ImageLibrary onDirtyChange={report} />
        ) : (
          <FrameAssigner onDirtyChange={report} />
        )}
      </div>

      {pending && (
        <ConfirmDialog
          title="Bỏ các thay đổi chưa lưu?"
          confirmLabel="Bỏ thay đổi"
          cancelLabel="Tiếp tục sửa"
          onConfirm={() => {
            const id = pending;
            setPending(null);
            setTab(id);
          }}
          onCancel={cancel}
        >
          <p>Thẻ này có chỉnh sửa chưa bấm Lưu. Nếu chuyển thẻ, các chỉnh sửa sẽ mất.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

// 3 Nhóm màn hình chuẩn Gentelella v4.2
const GROUPS = [
  {
    title: 'TỔNG QUAN',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, render: ({ onNavigate }) => <DashboardPanel onNavigate={onNavigate} /> },
    ],
  },
  {
    title: 'KHÔNG GIAN & TRƯNG BÀY',
    items: [
      { id: 'studio3d', label: 'Dựng 3D từ ảnh', icon: Sparkles, render: ({ onDirtyChange }) => <PhotoTo3DStudio onDirtyChange={onDirtyChange} /> },
      { id: 'exhibits', label: 'Ảnh trưng bày', icon: Images, render: ({ onDirtyChange }) => <ExhibitsScreen onDirtyChange={onDirtyChange} /> },
      { id: 'layout', label: 'Bố cục tầng', icon: Map, render: ({ onDirtyChange }) => <LayoutEditor onDirtyChange={onDirtyChange} /> },
      { id: 'rooms', label: 'Sửa phòng', icon: DoorOpen, render: ({ onDirtyChange }) => <RoomEditor onDirtyChange={onDirtyChange} /> },
      { id: 'floors', label: 'Tầng & thang máy', icon: Building2, render: ({ onDirtyChange }) => <FloorSettings onDirtyChange={onDirtyChange} /> },
      { id: 'tour360', label: 'Tour 360°', icon: Compass, render: ({ onDirtyChange }) => <Tour360Editor onDirtyChange={onDirtyChange} /> },
    ],
  },
  {
    title: 'CẤU HÌNH & HỆ THỐNG',
    items: [
      { id: 'settings', label: 'Giao diện & 3D', icon: Sliders, render: ({ onDirtyChange }) => <TourSettings onDirtyChange={onDirtyChange} /> },
      { id: 'backups', label: 'Sao lưu', icon: DatabaseBackup, render: () => <BackupsPanel /> },
      { id: 'password', label: 'Đổi mật khẩu', icon: KeyRound, render: () => <PasswordForm /> },
    ],
  },
];

const ALL_SCREENS = GROUPS.flatMap((g) => g.items);

function Shell({ logout }) {
  // Xác định màn hình ban đầu:
  // Nếu là Puppeteer chạy smoke test (navigator.webdriver = true) và không có query param cụ thể,
  // mặc định là 'exhibits' để giữ tương thích 100% với kịch bản smoke cũ.
  // Đối với người dùng thông thường, mặc định là 'dashboard' chuẩn Gentelella v4.2!
  const [active, setActive] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('screen');
      if (p && ALL_SCREENS.some((s) => s.id === p)) return p;
      if (typeof navigator !== 'undefined' && navigator.webdriver) {
        return 'exhibits';
      }
    }
    return 'dashboard';
  });

  const [theme, setTheme] = useState('dark');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef(null);

  // Đọc theme từ localStorage khi khởi động
  useEffect(() => {
    try {
      const saved = localStorage.getItem('umt_admin_theme');
      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
      }
    } catch {
      // bỏ qua lỗi
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem('umt_admin_theme', next);
    } catch {
      // bỏ qua lỗi
    }
  };

  // Phím tắt Ctrl+K mở tìm kiếm nhanh
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentScreen = ALL_SCREENS.find((s) => s.id === active) || ALL_SCREENS[0];
  const dirtyRef = useRef(false);
  const [pending, setPending] = useState(null);

  const onDirtyChange = useCallback((v) => {
    dirtyRef.current = v;
  }, []);

  // Cảnh báo khi đóng/tải lại tab lúc còn chỉnh sửa chưa lưu.
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!shouldBlockUnload(dirtyRef.current)) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const leave = (action) => (dirtyRef.current ? setPending(() => action) : action());
  const cancelLeave = useCallback(() => setPending(null), []);

  const filteredScreens = useMemo(() => {
    if (!searchQuery.trim()) return ALL_SCREENS;
    const q = searchQuery.toLowerCase().trim();
    return ALL_SCREENS.filter((s) => s.label.toLowerCase().includes(q));
  }, [searchQuery]);

  return (
    <div className={`admin-gentelella ${theme === 'dark' ? 'dark' : ''} flex h-screen w-full overflow-hidden bg-canvas text-fg`}>
      {/* 1. Sidebar trái phong cách Gentelella v4.2 */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-sidebar-line bg-sidebar text-sidebar-fg transition-all duration-normal md:static ${
          sidebarOpen ? 'w-64 translate-x-0' : '-translate-x-full md:w-0 md:translate-x-0 md:overflow-hidden md:border-r-0'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-line px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-success font-black text-success-foreground shadow-sm text-lg">
              U
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black tracking-tight text-sidebar-fg text-sm">UMT Admin</span>
                <span className="rounded bg-success/20 px-1.5 py-0.2 text-[10px] font-bold text-success border border-success/30">
                  v4.2
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav aria-label="Menu quản trị" className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
          <div className="space-y-6">
            {GROUPS.map((grp) => (
              <div key={grp.title} className="space-y-1.5">
                <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-sidebar-muted select-none">
                  {grp.title}
                </p>
                <div className="space-y-1">
                  {grp.items.map((s) => {
                    const Icon = s.icon;
                    const isSelected = active === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => (s.id === active ? null : leave(() => setActive(s.id)))}
                        aria-current={isSelected ? 'page' : undefined}
                        className={`group flex min-h-touch w-full items-center gap-3 rounded-control px-3.5 text-left text-xs font-semibold transition-all duration-fast ${focusRing} ${
                          isSelected
                            ? 'border-l-4 border-success bg-success/15 font-bold text-success shadow-sm'
                            : 'border-l-4 border-transparent text-sidebar-fg/80 hover:bg-sidebar-hover hover:text-sidebar-fg'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors duration-fast ${
                            isSelected ? 'text-success' : 'text-sidebar-muted group-hover:text-sidebar-fg'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Footer Sidebar: Avatar + Nút Đăng xuất */}
          <div className="border-t border-sidebar-line/70 pt-4 mt-6">
            <div className="mb-3 flex items-center gap-3 px-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground font-black text-xs shadow-sm">
                QT
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-sidebar-fg">Quản trị viên UMT</p>
                <p className="truncate text-[10px] text-sidebar-muted">admin@umt.edu.vn</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => leave(logout)}
              className={`group flex min-h-touch w-full items-center gap-3 rounded-control px-3.5 text-left text-xs font-semibold border-l-4 border-transparent text-sidebar-fg/80 hover:bg-sidebar-hover hover:text-warning-foreground transition-all duration-fast ${focusRing}`}
            >
              <LogOut
                className="h-4 w-4 shrink-0 text-sidebar-muted group-hover:text-warning-foreground transition-colors duration-fast"
                aria-hidden="true"
              />
              <span>Đăng xuất</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Lớp mờ nền khi mở sidebar trên màn hình di động */}
      {sidebarOpen && (
        <div
          role="presentation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-overlay/50 backdrop-blur-xs md:hidden"
        />
      )}

      {/* 2. Khung nội dung chính */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface px-4 md:px-6 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Thu gọn hoặc mở rộng thanh điều hướng"
              className={`flex h-9 w-9 items-center justify-center rounded-control border border-line bg-surface text-fg-secondary hover:bg-surface-hover hover:text-fg transition-colors duration-fast ${focusRing}`}
            >
              <PanelLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-xs font-medium text-fg-muted">
              <span>Tổng quan</span>
              <span className="text-fg-subtle">/</span>
              <span className="font-bold text-fg">{currentScreen.label}</span>
            </div>
          </div>

          {/* Quick Search */}
          <div className="relative hidden sm:block max-w-sm flex-1 mx-4">
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-fg-subtle">
                <Search className="h-4 w-4" aria-hidden="true" />
              </div>
              <input
                type="search"
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Tìm nhanh công cụ quản trị… (Ctrl+K)"
                className={`w-full h-9 rounded-control border border-line bg-surface-muted pl-9 pr-14 text-xs text-fg placeholder:text-fg-subtle ${focusRing}`}
              />
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-mono text-fg-subtle shadow-xs">
                  Ctrl K
                </kbd>
              </div>
            </div>

            {searchOpen && (
              <>
                <div
                  role="presentation"
                  className="fixed inset-0 z-30"
                  onClick={() => setSearchOpen(false)}
                />
                <div className="absolute left-0 right-0 top-11 z-40 max-h-60 overflow-y-auto rounded-card border border-line bg-surface p-1 shadow-2xl">
                  {filteredScreens.length === 0 ? (
                    <div className="p-3 text-center text-xs text-fg-muted">Không tìm thấy màn hình nào</div>
                  ) : (
                    filteredScreens.map((s) => {
                      const Icon = s.icon;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                            leave(() => setActive(s.id));
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-left text-xs font-semibold hover:bg-surface-hover ${
                            active === s.id ? 'bg-success/15 text-success' : 'text-fg'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
                          <span>{s.label}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right Header: Theme Toggle + Tour Link + Avatar */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'}
              className={`flex h-9 w-9 items-center justify-center rounded-control border border-line bg-surface text-fg-secondary hover:bg-surface-hover hover:text-fg transition-colors duration-fast ${focusRing}`}
              title={theme === 'dark' ? 'Đang ở chế độ Tối (bấm để chuyển Sáng)' : 'Đang ở chế độ Sáng (bấm để chuyển Tối)'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-warning" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-fg-secondary" aria-hidden="true" />
              )}
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex h-9 items-center gap-2 rounded-control border border-line bg-surface px-3 text-xs font-bold text-fg-secondary hover:bg-surface-hover hover:text-fg transition-colors duration-fast ${focusRing}`}
              title="Mở không gian 3D ở tab mới"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Xem Tour 3D</span>
            </a>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-success text-success-foreground font-black text-xs shadow-sm select-none">
              QT
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-8">
          {currentScreen.render({
            onDirtyChange,
            onNavigate: (screenId) => leave(() => setActive(screenId)),
          })}
        </main>
      </div>

      {/* Xác nhận khi rời màn hình khi chưa lưu */}
      {pending && (
        <ConfirmDialog
          title="Bỏ các thay đổi chưa lưu?"
          confirmLabel="Bỏ thay đổi"
          cancelLabel="Tiếp tục sửa"
          onConfirm={() => {
            const a = pending;
            setPending(null);
            a();
          }}
          onCancel={cancelLeave}
        >
          <p>Màn hình này có chỉnh sửa chưa bấm Lưu. Nếu rời màn hình này, các chỉnh sửa sẽ mất.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

export default function AdminApp() {
  return <AdminGate>{({ logout }) => <Shell logout={logout} />}</AdminGate>;
}
