'use client';

// Modal kính mờ xem chi tiết 4 chuyên mục Không gian Văn hóa Hồ Chí Minh & Sổ vàng Cảm nghĩ Đoàn viên UMT.
// Mọi dữ liệu người dùng nhập chỉ render qua React text node; mọi liên kết ngoài lọc qua safeExternalUrl().
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Check,
  Compass,
  ExternalLink,
  Film,
  Heart,
  MessageSquarePlus,
  Search,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CULTURAL_ENGAGEMENT_ID,
  CULTURAL_LOCAL_COMMENTS_KEY,
  CULTURAL_SPACE_DATA,
} from '@/data/culturalSpaceData';
import { safeExternalUrl } from '@/lib/data/schema';
import {
  fetchExhibitEngagement,
  getSavedAuthorName,
  saveAuthorName,
  submitExhibitComment,
  toggleExhibitLike,
} from '@/lib/data/visitorClient';
import { BookCoverVector, LotusUncleHoBadge } from './CulturalIcons';

function formatViDate(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function readLocalReflections() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(CULTURAL_LOCAL_COMMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalReflections(items) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CULTURAL_LOCAL_COMMENTS_KEY, JSON.stringify(items.slice(0, 50)));
    }
  } catch {
    // Bỏ qua khi trình duyệt chặn storage
  }
}

const SECTION_TABS = [
  { id: 'biography', label: 'Cuộc đời & Sự nghiệp' },
  { id: 'works', label: 'Tác phẩm & Di chúc' },
  { id: 'exhibition', label: 'Triển lãm 3D & 360°' },
  { id: 'youth', label: 'Bác Hồ với Thanh niên' },
  { id: 'reflection', label: 'Sổ vàng Cảm nghĩ' },
];

export default function CulturalDetailModal({
  section = 'biography',
  focusId = null,
  readIds = [],
  onToggleRead,
  onSwitchSection,
  onEnter3D,
  onOpen360,
  onClose,
}) {
  const [selectedStageId, setSelectedStageId] = useState(
    () =>
      CULTURAL_SPACE_DATA.biographyStages.find((s) => s.id === focusId)?.id ??
      CULTURAL_SPACE_DATA.biographyStages[0].id,
  );
  const [worksFilter, setWorksFilter] = useState('treasures');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorkId, setSelectedWorkId] = useState(focusId);

  // Trạng thái Sổ vàng Cảm nghĩ Đoàn viên
  const [likesCount, setLikesCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [serverComments, setServerComments] = useState([]);
  const [localComments, setLocalComments] = useState([]);
  const [authorInput, setAuthorInput] = useState('');
  const [contentInput, setContentInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formNotice, setFormNotice] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!focusId) return;
    if (CULTURAL_SPACE_DATA.biographyStages.some((s) => s.id === focusId)) {
      setSelectedStageId(focusId);
    }
    if (CULTURAL_SPACE_DATA.nationalTreasures.some((t) => t.id === focusId)) {
      setWorksFilter('treasures');
      setSelectedWorkId(focusId);
    } else if (CULTURAL_SPACE_DATA.bookCollection.some((b) => b.id === focusId)) {
      setWorksFilter('books');
      setSelectedWorkId(focusId);
    } else if (CULTURAL_SPACE_DATA.dailyLessons.some((l) => l.id === focusId)) {
      setWorksFilter('lessons');
      setSelectedWorkId(focusId);
    }
  }, [focusId]);

  useEffect(() => {
    setAuthorInput(getSavedAuthorName());
    setLocalComments(readLocalReflections());
    let active = true;
    fetchExhibitEngagement(CULTURAL_ENGAGEMENT_ID).then((res) => {
      if (!active || !res) return;
      if (typeof res.likesCount === 'number') setLikesCount(res.likesCount);
      setLiked(Boolean(res.liked));
      if (Array.isArray(res.comments)) setServerComments(res.comments);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const activeStage = useMemo(
    () =>
      CULTURAL_SPACE_DATA.biographyStages.find((s) => s.id === selectedStageId) ??
      CULTURAL_SPACE_DATA.biographyStages[0],
    [selectedStageId],
  );

  const allWorks = useMemo(() => {
    const treasures = CULTURAL_SPACE_DATA.nationalTreasures.map((t) => ({
      id: t.id,
      group: 'treasures',
      badge: `Bảo vật Quốc gia · ${t.year}`,
      year: t.year,
      title: t.title,
      subtitle: t.subtitle,
      summary: t.summary,
      extra: t.significance,
      accent: 'gold',
      externalUrl: '',
    }));
    const books = CULTURAL_SPACE_DATA.bookCollection.map((b) => ({
      id: b.id,
      group: 'books',
      badge: b.category,
      year: '',
      title: b.title,
      subtitle: 'Tủ sách tư liệu Hồ Chí Minh',
      summary: b.summary,
      extra: '',
      accent: 'dark',
      externalUrl: '',
    }));
    const lessons = CULTURAL_SPACE_DATA.dailyLessons.map((l) => ({
      id: l.id,
      group: 'lessons',
      badge: l.theme,
      year: '',
      title: l.title,
      subtitle: 'Học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh',
      summary: l.summary,
      extra: '',
      accent: 'red',
      externalUrl: l.externalUrl || '',
    }));
    return [...treasures, ...books, ...lessons];
  }, []);

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allWorks.filter((item) => {
      if (worksFilter !== 'all' && item.group !== worksFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
      );
    });
  }, [allWorks, worksFilter, searchQuery]);

  const activeWork = useMemo(
    () => filteredWorks.find((w) => w.id === selectedWorkId) ?? filteredWorks[0] ?? null,
    [filteredWorks, selectedWorkId],
  );

  const mergedReflections = useMemo(() => {
    const fromServer = serverComments.map((c) => ({
      id: c.id,
      author: c.authorName || 'Đoàn viên UMT',
      content: c.content,
      createdAt: c.createdAt,
    }));
    const seen = new Set(fromServer.map((c) => `${c.author}::${c.content}`));
    const fromLocal = localComments.filter((c) => !seen.has(`${c.author}::${c.content}`));
    const combined = [...fromServer, ...fromLocal];
    return combined.length > 0 ? combined : CULTURAL_SPACE_DATA.defaultReflections;
  }, [serverComments, localComments]);

  const handleToggleLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => (nextLiked ? c + 1 : Math.max(0, c - 1)));
    try {
      const res = await toggleExhibitLike(CULTURAL_ENGAGEMENT_ID, authorInput || 'Đoàn viên UMT');
      if (res && typeof res.likesCount === 'number') {
        setLiked(Boolean(res.liked));
        setLikesCount(res.likesCount);
      }
    } catch {
      // Giữ trạng thái phản hồi tức thì khi chạy chế độ tĩnh
    }
  };

  const handleSubmitReflection = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormNotice('');
    const trimmedContent = contentInput.trim();
    if (!trimmedContent) {
      setFormError('Vui lòng nhập cảm nhận hoặc quyết tâm học tập của bạn.');
      return;
    }
    const cleanAuthor = saveAuthorName(authorInput.trim() || 'Đoàn viên UMT') || 'Đoàn viên UMT';
    setSubmitting(true);
    try {
      const res = await submitExhibitComment(CULTURAL_ENGAGEMENT_ID, cleanAuthor, trimmedContent);
      if (res?.comment) {
        setServerComments((prev) => [res.comment, ...prev]);
        setContentInput('');
        setFormNotice('Đã ghi nhận cảm nghĩ của bạn vào Sổ vàng Không gian Văn hóa.');
      } else {
        throw new Error('fallback-local');
      }
    } catch {
      const localEntry = {
        id: `local_${Date.now()}`,
        author: cleanAuthor,
        content: trimmedContent.slice(0, 500),
        createdAt: new Date().toISOString(),
      };
      const updated = [localEntry, ...localComments];
      setLocalComments(updated);
      writeLocalReflections(updated);
      setContentInput('');
      setFormNotice('Đã lưu cảm nghĩ của bạn trên trình duyệt này.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết Không gian Văn hóa Hồ Chí Minh"
      data-testid="cultural-detail-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/55 p-3 sm:p-5 md:p-8 backdrop-blur-md animate-[popIn_.22s_ease-out]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="glass-shell-glow glass-scroll relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] md:rounded-[36px] border border-glass-border/85 bg-glass-card/90 text-glass-ink backdrop-blur-xl">
        {/* Thanh đầu Modal: nút quay lại + chuyển nhanh chuyên mục + nút đóng */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-glass-ink/10 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-touch items-center gap-2 rounded-full border border-glass-border/90 bg-glass-card px-4 py-2 text-sm font-bold text-glass-ink shadow-sm transition-colors hover:bg-glass-card-warm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại bảng chính</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {SECTION_TABS.map((tab) => {
              const active = tab.id === section;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSwitchSection?.(tab.id)}
                  className={`min-h-touch rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-glass-dark text-glass-dark-fg shadow-sm'
                      : 'bg-glass-card/70 text-glass-secondary hover:bg-glass-card-warm'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-glass-border/85 bg-glass-card text-glass-ink shadow-sm transition-transform hover:scale-105"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Thân nội dung cuộn mượt */}
        <div className="glass-scroll flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          {/* 1. CUỘC ĐỜI & SỰ NGHIỆP */}
          {section === 'biography' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-2">
                <h2 className="text-xl font-extrabold text-glass-ink mb-3">
                  Chủ tịch Hồ Chí Minh (1890 – 1969)
                </h2>
                {CULTURAL_SPACE_DATA.biographyStages.map((st) => {
                  const active = st.id === activeStage.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStageId(st.id)}
                      className={`w-full rounded-[20px] border p-3.5 text-left transition-all ${
                        active
                          ? 'border-glass-dark bg-glass-dark text-glass-dark-fg shadow-md'
                          : 'border-glass-border/85 bg-glass-card/75 text-glass-ink hover:bg-glass-card-warm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                            active ? 'bg-glass-gold text-glass-ink' : 'bg-glass-card-warm text-glass-secondary'
                          }`}
                        >
                          {st.period}
                        </span>
                      </div>
                      <p className={`mt-1.5 text-sm font-bold ${active ? 'text-glass-dark-fg' : 'text-glass-ink'}`}>
                        {st.title}
                      </p>
                    </button>
                  );
                })}
              </div>

              <article className="glass-bento-card lg:col-span-8 rounded-[26px] border border-glass-border/90 bg-glass-card/85 p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-glass-ink/10">
                  <span className="inline-flex items-center gap-2 rounded-full bg-glass-gold px-3.5 py-1 text-xs font-extrabold text-glass-ink tabular-nums">
                    Giai đoạn {activeStage.period}
                  </span>
                  <LotusUncleHoBadge className="h-9 w-9" />
                </div>
                <h3 className="mt-4 text-2xl sm:text-3xl font-extrabold text-glass-ink leading-tight">
                  {activeStage.title}
                </h3>
                <p className="mt-3 rounded-[18px] bg-glass-card-warm/80 p-4 text-sm font-semibold text-glass-secondary leading-relaxed">
                  {activeStage.summary}
                </p>
                <div className="mt-5 space-y-4 text-base text-glass-secondary leading-relaxed">
                  {activeStage.paragraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </article>
            </div>
          )}

          {/* 2. TÁC PHẨM, BẢO VẬT QUỐC GIA & HỌC BÁC MỖI NGÀY */}
          {section === 'works' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'treasures', label: '05 Bảo vật Quốc gia' },
                    { id: 'books', label: '12 Tác phẩm & Tư liệu' },
                    { id: 'lessons', label: '07 Chuyên đề Học Bác' },
                    { id: 'all', label: 'Tất cả (24)' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setWorksFilter(f.id)}
                      className={`min-h-touch rounded-full px-4 py-2 text-xs font-extrabold transition-colors ${
                        worksFilter === f.id
                          ? 'bg-glass-gold text-glass-ink shadow-sm'
                          : 'border border-glass-border/85 bg-glass-card/75 text-glass-secondary hover:bg-glass-card-warm'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <label className="relative block w-full md:w-72">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-glass-muted" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên sách, bảo vật, chuyên đề…"
                    className="min-h-touch w-full rounded-full border border-glass-border/90 bg-glass-card pl-10 pr-4 text-sm text-glass-ink placeholder:text-glass-muted focus:outline-none focus:ring-2 focus:ring-glass-dark"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="glass-scroll lg:col-span-5 max-h-[52vh] space-y-2.5 overflow-y-auto pr-1">
                  {filteredWorks.length === 0 ? (
                    <p className="rounded-[20px] bg-glass-card/75 p-5 text-sm text-glass-muted">
                      Không tìm thấy tư liệu phù hợp với từ khóa trên.
                    </p>
                  ) : (
                    filteredWorks.map((item) => {
                      const active = activeWork?.id === item.id;
                      const isRead = readIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedWorkId(item.id)}
                          className={`flex w-full items-center gap-3.5 rounded-[20px] border p-3 text-left transition-all ${
                            active
                              ? 'border-glass-dark bg-glass-dark text-glass-dark-fg shadow-md'
                              : 'border-glass-border/85 bg-glass-card/75 text-glass-ink hover:bg-glass-card-warm'
                          }`}
                        >
                          <BookCoverVector accent={item.accent} year={item.year} className="h-14 w-11 flex-none" />
                          <div className="min-w-0 flex-1">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                active ? 'bg-glass-gold text-glass-ink' : 'bg-glass-card-warm text-glass-muted'
                              }`}
                            >
                              {item.badge}
                            </span>
                            <p className="mt-1 line-clamp-2 text-sm font-bold">{item.title}</p>
                          </div>
                          {isRead && (
                            <span
                              title="Đã đánh dấu đọc"
                              className="inline-flex h-6 w-6 flex-none items-center justify-center rounded-full bg-glass-gold text-glass-ink"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="lg:col-span-7">
                  {activeWork && (
                    <article className="glass-bento-card rounded-[26px] border border-glass-border/90 bg-glass-card/85 p-5 sm:p-7">
                      <div className="flex items-start gap-4">
                        <BookCoverVector accent={activeWork.accent} year={activeWork.year} className="h-20 w-16 flex-none" />
                        <div className="min-w-0 flex-1">
                          <span className="inline-block rounded-full bg-glass-gold px-3 py-1 text-xs font-extrabold text-glass-ink">
                            {activeWork.badge}
                          </span>
                          <h3 className="mt-2 text-xl sm:text-2xl font-extrabold text-glass-ink leading-snug">
                            {activeWork.title}
                          </h3>
                          <p className="mt-1 text-xs font-semibold text-glass-muted">{activeWork.subtitle}</p>
                        </div>
                      </div>

                      <p className="mt-5 text-base text-glass-secondary leading-relaxed">{activeWork.summary}</p>
                      {activeWork.extra && (
                        <div className="mt-4 rounded-[18px] bg-glass-card-warm/80 p-4 text-sm text-glass-ink leading-relaxed">
                          <strong className="font-extrabold">Giá trị lịch sử & tư tưởng: </strong>
                          {activeWork.extra}
                        </div>
                      )}

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleRead?.(activeWork.id)}
                          className={`inline-flex min-h-touch items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold transition-colors ${
                            readIds.includes(activeWork.id)
                              ? 'bg-glass-gold text-glass-ink'
                              : 'bg-glass-dark text-glass-dark-fg hover:bg-glass-ink'
                          }`}
                        >
                          <BookOpen className="h-4 w-4" />
                          <span>
                            {readIds.includes(activeWork.id) ? 'Đã đánh dấu đọc' : 'Đánh dấu đã đọc tư liệu'}
                          </span>
                        </button>

                        {safeExternalUrl(activeWork.externalUrl) && (
                          <a
                            href={safeExternalUrl(activeWork.externalUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-touch items-center gap-2 rounded-full border border-glass-border/90 bg-glass-card px-5 py-2.5 text-xs font-extrabold text-glass-ink hover:bg-glass-card-warm"
                          >
                            <span>Đọc thêm trên Cổng TTĐT Hồ Chí Minh</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </article>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. TRIỂN LÃM MỸ THUẬT & KHÔNG GIAN 3D / 360° */}
          {section === 'exhibition' && (
            <div className="space-y-6">
              <div className="max-w-3xl">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-glass-ink">
                  Không gian Mỹ thuật, Tư liệu & Triển lãm 3D UMT
                </h2>
                <p className="mt-2 text-base text-glass-secondary leading-relaxed">
                  Khắc phục hoàn toàn trang triển lãm tĩnh trước đây, chuyên mục kết nối trực tiếp với mô hình kiến trúc
                  3D đa tầng của Trường Đại học UMT — nơi trưng bày 70 khung tranh & standee tại Phòng Vinh Danh (Tầng 2)
                  cùng hệ thống ảnh Panorama 360° thực tế.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="glass-dark-stack flex flex-col justify-between rounded-[26px] bg-glass-dark p-6 text-glass-dark-fg">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-glass-gold px-3 py-1 text-xs font-extrabold text-glass-ink">
                      <Sparkles className="h-3.5 w-3.5" />
                      Tầng 2 · 70 khung trưng bày
                    </span>
                    <h3 className="mt-4 text-xl font-extrabold">Phòng Vinh Danh 3D</h3>
                    <p className="mt-2 text-sm text-glass-dark-fg/80 leading-relaxed">
                      Sảnh triển lãm chuyên biệt với 40 khung tranh tường và 6 cụm standee xoay tròn, cho phép đứng gần
                      xem chi tiết từng bức ảnh, phóng to Lightbox, thả tim và bình luận.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnter3D?.('2')}
                    className="mt-6 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-full bg-glass-gold px-5 py-3 text-xs font-extrabold text-glass-ink transition-transform hover:scale-[1.02]"
                  >
                    <Building2 className="h-4 w-4" />
                    <span>Vào Phòng Vinh Danh (Tầng 2)</span>
                  </button>
                </div>

                <div className="glass-bento-card flex flex-col justify-between rounded-[26px] border border-glass-border/90 bg-glass-card/85 p-6">
                  <div>
                    <span className="inline-flex rounded-full bg-glass-card-warm px-3 py-1 text-xs font-extrabold text-glass-secondary">
                      4 Tầng kiến trúc PBR
                    </span>
                    <h3 className="mt-4 text-xl font-extrabold text-glass-ink">Dạo bước Khuôn viên 3D</h3>
                    <p className="mt-2 text-sm text-glass-secondary leading-relaxed">
                      Điều khiển nhân vật tham quan Sảnh chính, Thư viện, ONE UMT Hub, Phòng Lab, Studio (Lầu 3) và Hội
                      trường 286 chỗ (Lầu 9) qua hệ thống thang máy tương tác.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnter3D?.('1')}
                    className="mt-6 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-full bg-glass-dark px-5 py-3 text-xs font-extrabold text-glass-dark-fg transition-transform hover:scale-[1.02]"
                  >
                    <Compass className="h-4 w-4" />
                    <span>Tham quan từ Sảnh Tầng 1</span>
                  </button>
                </div>

                <div className="glass-bento-card flex flex-col justify-between rounded-[26px] border border-glass-border/90 bg-glass-card/85 p-6">
                  <div>
                    <span className="inline-flex rounded-full bg-glass-card-warm px-3 py-1 text-xs font-extrabold text-glass-secondary">
                      Ảnh thực tế 360°
                    </span>
                    <h3 className="mt-4 text-xl font-extrabold text-glass-ink">Trải nghiệm Panorama 360°</h3>
                    <p className="mt-2 text-sm text-glass-secondary leading-relaxed">
                      Xoay góc nhìn 360° sắc nét qua các không gian học tập và sinh hoạt sinh viên thực tế tại Trường
                      Đại học Quản lý và Công nghệ TP.HCM.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpen360?.('sanh2')}
                    className="mt-6 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-full border border-glass-dark/25 bg-glass-card-warm px-5 py-3 text-xs font-extrabold text-glass-ink transition-transform hover:scale-[1.02]"
                  >
                    <span>Mở Không gian 360°</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. BÁC HỒ VỚI THANH NIÊN */}
          {section === 'youth' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-2xl font-extrabold text-glass-ink">Bác Hồ với Thanh niên Việt Nam</h2>
                  <p className="mt-1 text-sm text-glass-secondary">
                    Tuyển tập bài viết, công trình nghiên cứu và thước phim tư liệu lịch sử về niềm tin, lời căn dặn của
                    Người dành cho thế hệ trẻ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchSection?.('reflection')}
                  className="inline-flex min-h-touch items-center gap-2 rounded-full bg-glass-dark px-5 py-2.5 text-xs font-extrabold text-glass-dark-fg shadow-md hover:bg-glass-ink"
                >
                  <MessageSquarePlus className="h-4 w-4 text-glass-gold" />
                  <span>Gửi cảm nghĩ đoàn viên</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {CULTURAL_SPACE_DATA.youthMedia.map((item) => {
                  const safeUrl = safeExternalUrl(item.externalUrl);
                  const isVideo = item.kind === 'video';
                  return (
                    <article
                      key={item.id}
                      className="glass-bento-card flex flex-col justify-between rounded-[22px] border border-glass-border/90 bg-glass-card/85 p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                              isVideo ? 'bg-glass-dark text-glass-gold' : 'bg-glass-gold text-glass-ink'
                            }`}
                          >
                            {isVideo && <Film className="h-3 w-3" />}
                            {item.badge}
                          </span>
                          <span className="truncate text-[11px] font-bold text-glass-muted">{item.source}</span>
                        </div>
                        <h3 className="mt-3 text-base font-extrabold text-glass-ink leading-snug">{item.title}</h3>
                        <p className="mt-2 text-sm text-glass-secondary leading-relaxed">{item.summary}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-glass-ink/10 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleRead?.(item.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-glass-secondary hover:text-glass-ink"
                        >
                          {readIds.includes(item.id) && <Check className="h-3.5 w-3.5 text-glass-gold-strong" />}
                          <span>{readIds.includes(item.id) ? 'Đã xem tư liệu' : 'Đánh dấu đã xem'}</span>
                        </button>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-primary-strong hover:underline"
                          >
                            <span>Xem nguồn</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. SỔ VÀNG CẢM NGHĨ ĐOÀN VIÊN – SINH VIÊN UMT */}
          {section === 'reflection' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleSubmitReflection}
                  data-testid="reflection-form"
                  className="glass-dark-stack rounded-[26px] bg-glass-dark p-6 text-glass-dark-fg"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-xl font-extrabold">Gửi cảm nghĩ đoàn viên</h2>
                    <button
                      type="button"
                      onClick={handleToggleLike}
                      aria-pressed={liked}
                      className={`inline-flex min-h-touch items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
                        liked
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-glass-dark-card text-glass-dark-fg hover:bg-glass-gold hover:text-glass-ink'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
                      <span className="tabular-nums">{likesCount}</span>
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-glass-dark-fg/75 leading-relaxed">
                    Chia sẻ cảm nhận, suy nghĩ và quyết tâm học tập, rèn luyện làm theo tư tưởng, đạo đức, phong cách Hồ
                    Chí Minh của bạn tại Trường Đại học UMT.
                  </p>

                  <div className="mt-4 space-y-3.5">
                    <div>
                      <label htmlFor="kgvh-author" className="block text-xs font-bold text-glass-dark-fg/85 mb-1.5">
                        Họ tên & Khoa / Chi đoàn (tối đa 50 ký tự)
                      </label>
                      <input
                        id="kgvh-author"
                        type="text"
                        maxLength={50}
                        value={authorInput}
                        onChange={(e) => setAuthorInput(e.target.value)}
                        placeholder="Ví dụ: Trần Minh Anh – CNTT K24"
                        className="min-h-touch w-full rounded-[14px] border border-glass-border/20 bg-glass-dark-card px-3.5 py-2.5 text-sm text-glass-dark-fg placeholder:text-glass-dark-fg/45 focus:outline-none focus:ring-2 focus:ring-glass-gold"
                      />
                    </div>

                    <div>
                      <label htmlFor="kgvh-content" className="block text-xs font-bold text-glass-dark-fg/85 mb-1.5">
                        Cảm nhận & quyết tâm của bạn
                      </label>
                      <textarea
                        id="kgvh-content"
                        rows={4}
                        maxLength={500}
                        value={contentInput}
                        onChange={(e) => setContentInput(e.target.value)}
                        placeholder="Viết suy nghĩ và hành động thiết thực của bạn khi học tập theo gương Bác…"
                        className="w-full rounded-[14px] border border-glass-border/20 bg-glass-dark-card p-3.5 text-sm text-glass-dark-fg placeholder:text-glass-dark-fg/45 focus:outline-none focus:ring-2 focus:ring-glass-gold"
                      />
                      <p className="mt-1 text-right text-[11px] text-glass-dark-fg/55 tabular-nums">
                        {contentInput.length}/500
                      </p>
                    </div>
                  </div>

                  {formError && (
                    <p role="alert" className="mt-2 text-xs font-bold text-primary-soft">
                      {formError}
                    </p>
                  )}
                  {formNotice && (
                    <p role="status" className="mt-2 text-xs font-bold text-glass-gold">
                      {formNotice}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    data-testid="submit-reflection-btn"
                    className="mt-4 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-full bg-glass-gold px-5 py-3 text-xs font-extrabold text-glass-ink transition-transform hover:scale-[1.01] disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    <span>{submitting ? 'Đang gửi cảm nghĩ…' : 'Ghi vào Sổ vàng Đoàn viên'}</span>
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-lg font-extrabold text-glass-ink">
                  Sổ vàng Cảm nghĩ Đoàn viên – Sinh viên UMT ({mergedReflections.length})
                </h3>
                <div className="space-y-3" data-testid="reflection-list">
                  {mergedReflections.map((item) => (
                    <article
                      key={item.id}
                      className="glass-bento-card rounded-[22px] border border-glass-border/90 bg-glass-card/85 p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-glass-ink">{item.author}</span>
                        {item.createdAt && (
                          <span className="text-xs font-medium text-glass-muted tabular-nums">
                            {formatViDate(item.createdAt)}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-glass-secondary leading-relaxed whitespace-pre-line">
                        {item.content}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
