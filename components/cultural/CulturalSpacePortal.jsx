'use client';

// Bảng Kính Mờ Trung Tâm (Glassy Bento Portal) cho Không gian Văn hóa Hồ Chí Minh – UMT.
// Thiết kế theo mẫu Glassy Dashboard v58 (CodeXr UI) với yêu cầu KHÔNG sử dụng thanh menu điều hướng trên cùng.
// Chỉ dùng semantic Design Tokens (glass-*, primary*, brand*), không chứa mã màu hex cứng.
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  ExternalLink,
  Film,
  FileText,
  Layers,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  CULTURAL_READ_STORAGE_KEY,
  CULTURAL_SPACE_DATA,
} from '@/data/culturalSpaceData';
import { safeExternalUrl } from '@/lib/data/schema';
import { LICENSE_INFO, copyrightLine } from '@/lib/license';
import CulturalDetailModal from './CulturalDetailModal';
import {
  GlassArcGauge,
  LotusUncleHoBadge,
  YouthUnionBadge,
} from './CulturalIcons';

function loadSavedReadIds() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return ['treasure-di-chuc', 'book-11'];
    }
    const raw = window.localStorage.getItem(CULTURAL_READ_STORAGE_KEY);
    if (!raw) return ['treasure-di-chuc', 'book-11'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : ['treasure-di-chuc', 'book-11'];
  } catch {
    return ['treasure-di-chuc', 'book-11'];
  }
}

function saveReadIds(ids) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CULTURAL_READ_STORAGE_KEY, JSON.stringify(ids));
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

function sourceInitials(source) {
  const words = String(source || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'VH';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function CulturalSpacePortal({ onEnter3D, onOpen360 }) {
  // Mốc lịch sử đang chọn trên biểu đồ 6 cột capsule (mặc định chặng 1930 - 1945 hoặc 1954 - 1969)
  const [activeStageIdx, setActiveStageIdx] = useState(5);
  // Bảo vật đang chọn trên thẻ 5 cột mốc năm
  const [activeTreasureIdx, setActiveTreasureIdx] = useState(4);
  // Mục đang mở trong thẻ Accordion Giới thiệu
  const [openAccordionId, setOpenAccordionId] = useState(CULTURAL_SPACE_DATA.introAccordion[0].id);
  // Bộ lọc trên thẻ ngang đôi Tư liệu & Thước phim
  const [mediaFilter, setMediaFilter] = useState('all');
  // Danh sách ID tác phẩm sinh viên đã đánh dấu đọc
  const [readIds, setReadIds] = useState(['treasure-di-chuc', 'book-11']);
  // Trạng thái Modal xem chuyên sâu: { section, focusId } | null
  const [modalState, setModalState] = useState(null);

  useEffect(() => {
    setReadIds(loadSavedReadIds());
  }, []);

  const toggleReadItem = (itemId) => {
    setReadIds((prev) => {
      const exists = prev.includes(itemId);
      const next = exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      saveReadIds(next);
      return next;
    });
  };

  const openModal = (section, focusId = null) => {
    setModalState({ section, focusId });
  };

  const stages = CULTURAL_SPACE_DATA.biographyStages;
  const currentStage = stages[activeStageIdx] ?? stages[0];
  const treasures = CULTURAL_SPACE_DATA.nationalTreasures;
  const currentTreasure = treasures[activeTreasureIdx] ?? treasures[4];

  // Tổng số tác phẩm cốt lõi (05 bảo vật + 12 đầu sách)
  const totalTrackedWorks = treasures.length + CULTURAL_SPACE_DATA.bookCollection.length;
  const trackedWorkIds = useMemo(
    () => new Set([...treasures.map((t) => t.id), ...CULTURAL_SPACE_DATA.bookCollection.map((b) => b.id)]),
    [treasures],
  );
  const readWorksCount = useMemo(
    () => readIds.filter((id) => trackedWorkIds.has(id)).length,
    [readIds, trackedWorkIds],
  );
  const progressPct = Math.min(100, Math.round((readWorksCount / totalTrackedWorks) * 100));

  // 5 mục tiêu biểu hiển thị trong khối thẻ tối xếp lớp 3D (Cột 4)
  const featuredStackItems = useMemo(
    () => [
      {
        id: 'treasure-duong-cach-menh',
        title: 'Đường cách mệnh (1927)',
        meta: 'Bảo vật Quốc gia · Lý luận cách mạng',
        icon: 'book',
      },
      {
        id: 'treasure-nhat-ky-trong-tu',
        title: 'Nhật ký trong tù (1942 – 1943)',
        meta: 'Bảo vật Quốc gia · 133 bài thơ chữ Hán',
        icon: 'book',
      },
      {
        id: 'treasure-di-chuc',
        title: 'Di chúc của Chủ tịch Hồ Chí Minh',
        meta: 'Bảo vật Quốc gia · Bồi dưỡng thế hệ trẻ',
        icon: 'spark',
      },
      {
        id: 'book-8',
        title: 'Sổ tay học tập và làm theo lời Bác',
        meta: 'Cẩm nang đoàn viên · Rèn luyện mỗi ngày',
        icon: 'doc',
      },
      {
        id: 'book-11',
        title: 'Sống – Học tập – Làm việc theo gương Bác',
        meta: 'Tủ sách thanh niên · Khát vọng cống hiến',
        icon: 'doc',
      },
    ],
    [],
  );

  // Dữ liệu hiển thị trên thẻ ngang đôi (Schedule-style Media & Lessons)
  const highlightedMedia = useMemo(() => {
    if (mediaFilter === 'video') {
      return CULTURAL_SPACE_DATA.youthMedia.filter((m) => m.kind === 'video').slice(0, 4);
    }
    if (mediaFilter === 'lessons') {
      return CULTURAL_SPACE_DATA.dailyLessons.slice(0, 4).map((l) => ({
        id: l.id,
        kind: 'lesson',
        badge: l.theme,
        source: 'HỌC BÁC MỖI NGÀY',
        title: l.title,
        summary: l.summary,
        targetSection: 'works',
      }));
    }
    return [
      CULTURAL_SPACE_DATA.youthMedia[4],
      CULTURAL_SPACE_DATA.youthMedia[0],
      CULTURAL_SPACE_DATA.youthMedia[3],
      {
        id: CULTURAL_SPACE_DATA.dailyLessons[0].id,
        kind: 'lesson',
        badge: CULTURAL_SPACE_DATA.dailyLessons[0].theme,
        source: 'CHUYÊN ĐỀ VĂN HÓA',
        title: CULTURAL_SPACE_DATA.dailyLessons[0].title,
        summary: CULTURAL_SPACE_DATA.dailyLessons[0].summary,
        targetSection: 'works',
      },
    ];
  }, [mediaFilter]);

  return (
    <div
      data-testid="cultural-portal"
      className="glass-portal-scope glass-scroll fixed inset-0 z-40 overflow-y-auto bg-glass-canvas/15 px-2.5 py-3 sm:px-5 sm:py-5 md:px-8 md:py-6"
    >
      <section
        aria-label="Không gian Văn hóa Hồ Chí Minh – Trường Đại học UMT"
        className="glass-shell-glow mx-auto w-full max-w-[1380px] rounded-[28px] md:rounded-[42px] border border-glass-border/80 p-4 sm:p-6 md:p-8 text-glass-ink backdrop-blur-md animate-[popIn_.28s_ease-out]"
      >
        {/* ================= TẦNG 1: HÀNG TIÊU ĐỀ & NHẬN DIỆN (KHÔNG SỬ DỤNG MENU) ================= */}
        <header className="flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-3.5">
            {/* Cụm Brand Pill kính mờ: Logo UMT + Đoàn TNCS + Hoa sen */}
            <div className="inline-flex w-fit flex-none items-center gap-2 rounded-full border border-glass-border/85 bg-glass-card/75 px-3 py-1.5 shadow-sm backdrop-blur-lg">
              <img
                src="/panos/umt-logo.png"
                alt="UMT"
                className="h-6 w-auto object-contain"
              />
              <span className="h-4 w-px bg-glass-ink/15" aria-hidden="true" />
              <YouthUnionBadge className="h-6 w-6 flex-none" />
              <LotusUncleHoBadge className="h-6 w-6 flex-none" />
              <span className="pr-1 text-xs font-bold text-glass-secondary hidden sm:inline whitespace-nowrap">
                Đoàn trường ĐH UMT
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl xl:text-[32px] font-normal tracking-[-0.03em] text-glass-ink leading-tight text-balance xl:whitespace-nowrap">
              {CULTURAL_SPACE_DATA.header.title}
            </h1>
          </div>

          {/* Cụm hành động chính kiểu pill than-vàng của Glassy Dashboard v58 */}
          <div className="flex flex-none flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="portal-enter-floor2"
              onClick={() => onEnter3D?.('2')}
              className="inline-flex min-h-touch items-center gap-2 whitespace-nowrap rounded-full border border-glass-border/85 bg-glass-card/75 px-4 py-2 text-xs font-extrabold text-glass-ink shadow-sm backdrop-blur-lg transition-all hover:bg-glass-card-warm"
            >
              <Building2 className="h-4 w-4 text-primary" />
              <span>{CULTURAL_SPACE_DATA.header.ctaSecondary}</span>
            </button>

            <button
              type="button"
              data-testid="portal-enter-3d"
              onClick={() => onEnter3D?.()}
              className="inline-flex min-h-touch items-center gap-2 whitespace-nowrap rounded-full bg-glass-dark pl-2 pr-4 py-2 text-xs font-extrabold text-glass-dark-fg shadow-lg transition-transform hover:scale-[1.02]"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-glass-gold text-glass-ink">
                <Plus className="h-4 w-4 stroke-[2.4]" />
              </span>
              <span>{CULTURAL_SPACE_DATA.header.ctaPrimary}</span>
            </button>
          </div>
        </header>

        {/* ================= TẦNG 2: DẢI TÓM TẮT HERO (4 VIÊN NANG TỈ LỆ + 3 KPI LỚN) ================= */}
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-end">
          {/* 4 thanh viên nang tương tác mở nhanh 4 chuyên mục */}
          <div className="xl:col-span-7 grid grid-cols-2 gap-2.5 sm:flex sm:items-end sm:gap-2.5">
            {CULTURAL_SPACE_DATA.heroPills.map((pill) => {
              const pillCls =
                pill.variant === 'dark'
                  ? 'bg-glass-dark text-glass-dark-fg border-transparent shadow-md'
                  : pill.variant === 'gold'
                    ? 'bg-glass-gold text-glass-ink border-transparent shadow-sm'
                    : pill.variant === 'hatch'
                      ? 'glass-hatch text-glass-ink border-glass-border/80'
                      : 'bg-glass-card/35 text-glass-ink border-glass-ink/25 hover:bg-glass-card/70';
              return (
                <div key={pill.id} className={`min-w-0 ${pill.weight}`}>
                  <span className="mb-1.5 block truncate px-1 text-xs font-medium text-glass-secondary">
                    {pill.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => openModal(pill.id)}
                    className={`flex h-10 w-full items-center justify-between gap-2 rounded-full border px-3.5 text-xs font-extrabold transition-transform hover:-translate-y-0.5 ${pillCls}`}
                  >
                    <span className="truncate tabular-nums">{pill.badge}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 flex-none opacity-80" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* 3 chỉ số KPI cỡ lớn bên phải */}
          <div className="xl:col-span-5 flex flex-wrap items-center justify-between gap-4 sm:justify-end sm:gap-7">
            {CULTURAL_SPACE_DATA.heroKpis.map((kpi, idx) => (
              <div key={kpi.id} className="flex items-center gap-2.5">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                    kpi.tone === 'gold'
                      ? 'bg-glass-gold text-glass-ink'
                      : 'border border-glass-border/80 bg-glass-card/65 text-glass-secondary'
                  }`}
                >
                  {idx === 0 ? (
                    <Compass className="h-3.5 w-3.5" />
                  ) : idx === 1 ? (
                    <BookOpen className="h-3.5 w-3.5" />
                  ) : (
                    <Layers className="h-3.5 w-3.5" />
                  )}
                </span>
                <div>
                  <p className="text-2xl sm:text-[32px] font-normal tracking-tight text-glass-ink leading-none tabular-nums">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-glass-muted">{kpi.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ================= TẦNG 3: LƯỚI BENTO KÍNH MỜ 4 CỘT (CHUẨN TỈ LỆ V58) ================= */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
          {/* -------- CỘT 1 (xl:col-span-3): HÀNH TRÌNH LỊCH SỬ + ACCORDION GIỚI THIỆU -------- */}
          <div className="md:col-span-2 xl:col-span-3 grid grid-cols-1 gap-4 md:grid-cols-2 xl:flex xl:flex-col">
            {/* Thẻ 1A: Cuộc đời & Sự nghiệp (mô phỏng Pipeline Stages 6 cột viên nang) */}
            <article
              data-testid="bento-biography"
              className="glass-bento-card relative overflow-hidden rounded-[28px] border border-glass-border/90 bg-gradient-to-br from-glass-card/85 to-glass-card-warm/70 p-5 backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-glass-secondary">Cuộc đời & Sự nghiệp</h2>
                  <p className="mt-1 text-2xl font-medium tracking-tight text-glass-ink tabular-nums">
                    {currentStage.period}
                  </p>
                </div>
                <span className="inline-flex items-center rounded-full bg-glass-sage/15 px-2.5 py-1 text-[11px] font-extrabold text-glass-sage">
                  6 giai đoạn
                </span>
              </div>

              {/* Biểu đồ 6 cột viên nang đứng */}
              <div
                role="tablist"
                aria-label="Chọn giai đoạn lịch sử"
                className="mt-4 grid grid-cols-6 gap-2 items-end h-32"
              >
                {stages.map((st, idx) => {
                  const selected = idx === activeStageIdx;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveStageIdx(idx)}
                      title={`${st.period}: ${st.title}`}
                      className="group flex h-full flex-col items-center justify-end gap-1.5 focus:outline-none"
                    >
                      <span className="relative flex w-full max-w-[30px] flex-1 items-end rounded-full bg-glass-ink/10 p-0.5 transition-transform group-hover:-translate-y-0.5">
                        <span
                          style={{ height: `${st.barPct}%` }}
                          className={` flex w-full items-end justify-center rounded-full pb-1 transition-all ${
                            selected
                              ? 'bg-glass-gold shadow-sm'
                              : idx % 2 === 1
                                ? 'bg-glass-dark'
                                : 'bg-glass-ink/35'
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              selected ? 'bg-glass-ink/25' : 'bg-glass-dark-fg/70'
                            }`}
                          />
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          selected ? 'text-glass-ink font-extrabold' : 'text-glass-muted'
                        }`}
                      >
                        {st.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Chân thẻ: tóm tắt mốc đang chọn + nút mở đọc đầy đủ */}
              <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-glass-ink/10">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-glass-ink">{currentStage.title}</p>
                  <p className="truncate text-[11px] text-glass-muted">{currentStage.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('biography', currentStage.id)}
                  className="flex-none min-h-touch rounded-full bg-glass-dark px-3.5 py-1.5 text-xs font-extrabold text-glass-dark-fg transition-colors hover:bg-glass-ink"
                >
                  Đọc tiểu sử
                </button>
              </div>
            </article>

            {/* Thẻ 1B: Accordion Giới thiệu & Lan tỏa */}
            <article className="glass-bento-card flex-1 rounded-[28px] border border-glass-border/75 bg-glass-card/45 p-4 backdrop-blur-xl">
              <div className="divide-y divide-dotted divide-glass-ink/20">
                {CULTURAL_SPACE_DATA.introAccordion.map((acc) => {
                  const isOpen = openAccordionId === acc.id;
                  const safeUrl = safeExternalUrl(acc.externalUrl);
                  return (
                    <div key={acc.id} className="py-2.5 first:pt-1 last:pb-1">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenAccordionId(isOpen ? '' : acc.id)}
                        className="flex w-full min-h-touch items-center justify-between gap-2 text-left"
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              acc.hot || isOpen
                                ? 'bg-glass-gold ring-4 ring-glass-gold/30'
                                : 'bg-glass-dark'
                            }`}
                          />
                          <span className="text-sm font-bold text-glass-ink">{acc.title}</span>
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-glass-muted transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="mt-2 space-y-2.5 pl-5 pr-1">
                          <p className="text-xs text-glass-secondary leading-relaxed">{acc.summary}</p>
                          {acc.actionSection && (
                            <button
                              type="button"
                              onClick={() => openModal(acc.actionSection)}
                              className="flex w-full items-center gap-2.5 rounded-[16px] bg-glass-card/75 p-2.5 text-left shadow-sm transition-colors hover:bg-glass-card-warm"
                            >
                              <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[12px] bg-glass-dark text-glass-gold">
                                <Sparkles className="h-4 w-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-extrabold text-glass-ink">
                                  {acc.actionLabel}
                                </span>
                                <span className="block truncate text-[11px] text-glass-muted">
                                  Bấm để xem chi tiết
                                </span>
                              </span>
                            </button>
                          )}

                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex w-full items-center gap-2.5 rounded-[16px] bg-glass-card/75 p-2.5 text-left shadow-sm transition-colors hover:bg-glass-card-warm"
                            >
                              <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[12px] bg-brand text-brand-foreground">
                                <ExternalLink className="h-4 w-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-extrabold text-glass-ink">
                                  {acc.externalLabel}
                                </span>
                                <span className="block truncate text-[11px] text-glass-muted">
                                  facebook.com/doantruongumt
                                </span>
                              </span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          </div>

          {/* -------- KHỐI GIỮA (xl:col-span-6): HÀNG 1 (2 THẺ ĐƠN) + HÀNG 2 (THẺ NGANG ĐÔI) -------- */}
          <div className="md:col-span-2 xl:col-span-6 flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Thẻ 2A: 05 Bảo vật Quốc gia (mô phỏng Deal Velocity 5 thanh mảnh) */}
              <article
                data-testid="bento-treasures"
                className="glass-bento-card flex flex-col justify-between rounded-[28px] border border-glass-border/80 bg-glass-card/55 p-5 backdrop-blur-xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-glass-ink">Tác phẩm & Di chúc</h2>
                  <button
                    type="button"
                    onClick={() => openModal('works', currentTreasure.id)}
                    aria-label="Mở Tủ sách Bảo vật Quốc gia"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-glass-border/90 bg-glass-card text-glass-ink shadow-sm transition-transform hover:scale-105"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="whitespace-nowrap text-2xl sm:text-[28px] font-normal tracking-tight text-glass-ink tabular-nums">
                    05 Bảo vật
                  </span>
                  <span className="truncate text-xs font-medium text-glass-muted">
                    Di sản tư liệu quốc gia
                  </span>
                </div>

                {/* 5 thanh dọc mảnh theo năm ra đời */}
                <div className="mt-4 grid grid-cols-5 gap-2 items-end h-28 px-1">
                  {treasures.map((tr, idx) => {
                    const active = idx === activeTreasureIdx;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          setActiveTreasureIdx(idx);
                          openModal('works', tr.id);
                        }}
                        onMouseEnter={() => setActiveTreasureIdx(idx)}
                        title={`${tr.title} (${tr.year})`}
                        className="group flex h-full flex-col items-center justify-end gap-1.5 focus:outline-none"
                      >
                        <span className="flex flex-1 items-end">
                          <span
                            style={{ height: `${tr.barPct}%` }}
                            className={`w-2.5 rounded-full transition-all group-hover:scale-y-105 ${
                              active
                                ? 'bg-glass-gold shadow-sm'
                                : idx % 2 === 1
                                  ? 'bg-glass-dark'
                                  : 'bg-glass-ink/35'
                            }`}
                          />
                        </span>
                        <span className="h-1.5 w-1.5 rounded-full bg-glass-dark" />
                        <span
                          className={`text-[10px] font-bold tabular-nums ${
                            active ? 'text-glass-ink font-extrabold' : 'text-glass-muted'
                          }`}
                        >
                          {tr.year}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 truncate text-xs font-bold text-glass-secondary">
                  {currentTreasure.title} ({currentTreasure.year})
                </p>
              </article>

              {/* Thẻ 2B: Triển lãm Mỹ thuật & 3D (mô phỏng Sales Dialer Arc Gauge) */}
              <article
                data-testid="bento-exhibition"
                className="glass-bento-card flex flex-col justify-between rounded-[28px] border border-glass-border/80 bg-glass-card/55 p-5 backdrop-blur-xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-glass-ink">Triển lãm Ảnh & 3D</h2>
                  <button
                    type="button"
                    onClick={() => openModal('exhibition')}
                    aria-label="Mở chi tiết Không gian Triển lãm 3D"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-glass-border/90 bg-glass-card text-glass-ink shadow-sm transition-transform hover:scale-105"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Vòng cung chia vạch SVG ở tâm thẻ */}
                <div className="relative my-1 flex items-center justify-center">
                  <GlassArcGauge filledTicks={18} totalTicks={24} className="h-36 w-40" />
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
                    <span className="text-2xl font-medium tracking-tight text-glass-ink tabular-nums">
                      Tầng 2
                    </span>
                    <span className="mt-0.5 text-[11px] font-semibold text-glass-muted">
                      Phòng Vinh Danh
                    </span>
                  </div>
                </div>

                {/* Cụm 3 nút tròn điều khiển ở chân thẻ đúng mẫu v58 */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEnter3D?.('2')}
                      title="Bước thẳng vào Phòng Vinh Danh 3D (Tầng 2)"
                      aria-label="Bước vào Phòng Vinh Danh 3D"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-glass-border/90 bg-glass-card text-glass-ink shadow-sm transition-transform hover:scale-105"
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openModal('exhibition')}
                      title="Xem các không gian trưng bày"
                      aria-label="Xem danh sách không gian trưng bày"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-glass-border/90 bg-glass-card text-glass-ink shadow-sm transition-transform hover:scale-105"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="portal-open-360"
                    onClick={() => onOpen360?.('sanh2')}
                    title="Mở chế độ ảnh thực tế Panorama 360°"
                    className="inline-flex h-11 items-center justify-center rounded-full bg-glass-dark/85 px-3.5 text-xs font-extrabold text-glass-dark-fg shadow-sm transition-transform hover:scale-105"
                  >
                    360°
                  </button>
                </div>
              </article>
            </div>

            {/* Thẻ 2C (Ngang đôi): Tư liệu, Thước phim & Học Bác mỗi ngày (mô phỏng Weekly Schedule Card) */}
            <article
              data-testid="bento-media"
              className="glass-bento-card flex-1 rounded-[28px] border border-glass-border/80 bg-glass-card/50 p-5 backdrop-blur-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {[
                    { id: 'all', label: 'Tiêu biểu' },
                    { id: 'video', label: 'Thước phim' },
                    { id: 'lessons', label: 'Học Bác' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMediaFilter(tab.id)}
                      className={`min-h-touch rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
                        mediaFilter === tab.id
                          ? 'bg-glass-card text-glass-ink shadow-sm border border-glass-border/90'
                          : 'text-glass-secondary hover:bg-glass-card/60'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => openModal(mediaFilter === 'lessons' ? 'works' : 'youth')}
                  className="inline-flex min-h-touch items-center gap-1.5 rounded-full border border-glass-border/85 bg-glass-card/85 px-4 py-1.5 text-xs font-extrabold text-glass-ink shadow-sm hover:bg-glass-card-warm"
                >
                  <span>Xem tất cả tư liệu</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Dải 6 mốc năm biểu tượng kiểu tiêu đề cột lịch của v58 */}
              <div className="mt-3.5 grid grid-cols-6 gap-1.5 text-center border-b border-glass-ink/10 pb-3">
                {[
                  { tag: 'Khởi nguồn', yr: '1890' },
                  { tag: 'Nhà Rồng', yr: '1911' },
                  { tag: 'Lập Đảng', yr: '1930' },
                  { tag: 'Độc lập', yr: '1945', hot: true },
                  { tag: 'Kháng chiến', yr: '1954' },
                  { tag: 'Di chúc', yr: '1969' },
                ].map((m) => (
                  <div key={m.yr} className="flex flex-col items-center gap-1">
                    <span className="truncate text-[10px] font-medium text-glass-muted">{m.tag}</span>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                        m.hot ? 'bg-glass-gold text-glass-ink shadow-sm' : 'text-glass-ink'
                      }`}
                    >
                      {m.yr}
                    </span>
                  </div>
                ))}
              </div>

              {/* Lưới các viên nang sự kiện / thước phim nổi tương phản cao (Than tối & Kính sáng) */}
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {highlightedMedia.map((item, idx) => {
                  const darkPill = idx % 2 === 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openModal(item.targetSection || 'youth', item.id)}
                      className={`flex items-center justify-between gap-3 rounded-[20px] p-3.5 text-left transition-transform hover:-translate-y-0.5 ${
                        darkPill
                          ? 'bg-glass-dark text-glass-dark-fg shadow-md'
                          : 'border border-glass-border/90 bg-glass-card/90 text-glass-ink shadow-sm'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold">{item.title}</p>
                        <p
                          className={`mt-0.5 truncate text-[11px] font-medium ${
                            darkPill ? 'text-glass-dark-fg/70' : 'text-glass-muted'
                          }`}
                        >
                          {item.badge} · {item.source}
                        </p>
                      </div>
                      <span
                        className={`inline-flex h-8 w-8 flex-none items-center justify-center rounded-full text-[11px] font-extrabold ${
                          darkPill
                            ? 'border border-glass-border/25 bg-glass-dark-card text-glass-gold'
                            : 'bg-glass-dark text-glass-dark-fg'
                        }`}
                      >
                        {item.kind === 'video' ? (
                          <Film className="h-3.5 w-3.5" />
                        ) : (
                          sourceInitials(item.source)
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>
          </div>

          {/* -------- CỘT 4 (xl:col-span-3): TỦ SÁCH TUỔI TRẺ + CỤM THẺ TỐI XẾP LỚP 3D -------- */}
          <aside
            data-testid="bento-youth-stack"
            className="md:col-span-2 xl:col-span-3 flex flex-col gap-4 rounded-[28px] border border-glass-border/80 bg-glass-card-warm/50 p-4 sm:p-5 backdrop-blur-xl"
          >
            {/* Phần trên: Tiến độ đọc tư liệu & Thanh 3 đoạn tỉ lệ ngang */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-glass-ink">Tuổi trẻ UMT học Bác</h2>
                <span className="text-2xl sm:text-3xl font-normal tracking-tight text-glass-ink tabular-nums">
                  {progressPct}%
                </span>
              </div>

              <div className="mt-3 grid grid-cols-12 gap-1.5 text-[11px] font-bold">
                <div className="col-span-5">
                  <span className="mb-1 block truncate text-glass-muted">05 Bảo vật</span>
                  <button
                    type="button"
                    onClick={() => openModal('works')}
                    className="flex h-9 w-full items-center whitespace-nowrap rounded-[12px] bg-glass-gold px-2.5 text-glass-ink shadow-sm"
                  >
                    Di sản
                  </button>
                </div>
                <div className="col-span-4">
                  <span className="mb-1 block truncate text-glass-muted">12 Sách</span>
                  <button
                    type="button"
                    onClick={() => openModal('works', 'book-1')}
                    className="flex h-9 w-full items-center justify-center whitespace-nowrap rounded-[12px] bg-glass-dark px-2 text-glass-dark-fg"
                  >
                    Tư liệu
                  </button>
                </div>
                <div className="col-span-3">
                  <span className="mb-1 block truncate text-glass-muted">07 Bài</span>
                  <button
                    type="button"
                    onClick={() => openModal('works', 'lesson-1')}
                    className="glass-hatch flex h-9 w-full items-center justify-center whitespace-nowrap rounded-[12px] border border-glass-border/80 px-2 text-glass-ink"
                  >
                    Học Bác
                  </button>
                </div>
              </div>
            </div>

            {/* Phần dưới: Cụm thẻ tối xếp lớp 3D (Stacked Dark Card chuẩn v58) */}
            <div className="flex flex-1 flex-col">
              {/* 2 lớp thẻ lót nhô phía trên tạo chiều sâu xếp lớp 3D */}
              <div className="mx-6 h-2 rounded-t-[16px] bg-glass-ink/20" aria-hidden="true" />
              <div className="mx-3 h-2.5 rounded-t-[20px] bg-glass-dark/70" aria-hidden="true" />

              <div className="glass-dark-stack flex flex-1 flex-col justify-between rounded-[26px] bg-glass-dark p-4 sm:p-5 text-glass-dark-fg">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold">Tủ sách & Cảm nghĩ</h3>
                  <span className="text-base font-semibold text-glass-gold tabular-nums">
                    {readWorksCount}/{totalTrackedWorks}
                  </span>
                </div>

                <ul className="mt-3.5 space-y-2.5">
                  {featuredStackItems.map((item) => {
                    const checked = readIds.includes(item.id);
                    return (
                      <li key={item.id} className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openModal('works', item.id)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left group"
                        >
                          <span
                            className={`inline-flex h-9 w-9 flex-none items-center justify-center rounded-full transition-colors ${
                              checked
                                ? 'bg-glass-gold/20 text-glass-gold'
                                : 'bg-glass-dark-card text-glass-dark-fg/80 group-hover:text-glass-gold'
                            }`}
                          >
                            {item.icon === 'spark' ? (
                              <Sparkles className="h-4 w-4" />
                            ) : item.icon === 'doc' ? (
                              <FileText className="h-4 w-4" />
                            ) : (
                              <BookOpen className="h-4 w-4" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block truncate text-xs font-bold transition-colors ${
                                checked
                                  ? 'line-through text-glass-dark-fg/55'
                                  : 'text-glass-dark-fg group-hover:text-glass-gold'
                              }`}
                            >
                              {item.title}
                            </span>
                            <span className="block truncate text-[11px] text-glass-dark-fg/55">
                              {item.meta}
                            </span>
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleReadItem(item.id)}
                          aria-pressed={checked}
                          aria-label={checked ? `Bỏ đánh dấu ${item.title}` : `Đánh dấu đã đọc ${item.title}`}
                          className={`inline-flex h-6 w-6 flex-none items-center justify-center rounded-full transition-colors ${
                            checked
                              ? 'bg-glass-gold text-glass-ink'
                              : 'border border-glass-border/25 bg-glass-dark-card text-transparent hover:border-glass-gold'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <button
                  type="button"
                  data-testid="open-reflection-btn"
                  onClick={() => openModal('reflection')}
                  className="mt-4 flex min-h-touch w-full items-center justify-center gap-2 rounded-[16px] bg-glass-dark-card px-4 py-2.5 text-xs font-extrabold text-glass-dark-fg transition-colors hover:bg-glass-gold hover:text-glass-ink"
                >
                  <Plus className="h-4 w-4" />
                  <span>Gửi cảm nghĩ đoàn viên UMT</span>
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* ================= CHÂN BẢNG KÍNH: BẢN QUYỀN UMT & TRUY CẬP NHANH ================= */}
        <footer className="mt-5 flex flex-col gap-2 pt-3 border-t border-glass-ink/10 text-xs text-glass-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="font-medium">
            Thực hiện: Đoàn TNCS Hồ Chí Minh – {LICENSE_INFO.owner}
          </p>
          <a
            href="/license"
            className="font-semibold text-glass-secondary hover:text-glass-ink hover:underline"
          >
            {copyrightLine()}
          </a>
        </footer>
      </section>

      {modalState && (
        <CulturalDetailModal
          section={modalState.section}
          focusId={modalState.focusId}
          readIds={readIds}
          onToggleRead={toggleReadItem}
          onSwitchSection={(nextSection) => setModalState({ section: nextSection, focusId: null })}
          onEnter3D={(targetFloor) => {
            setModalState(null);
            onEnter3D?.(targetFloor);
          }}
          onOpen360={(nodeId) => {
            setModalState(null);
            onOpen360?.(nodeId);
          }}
          onClose={() => setModalState(null)}
        />
      )}
    </div>
  );
}
