'use client';

// Popup chi tiết tranh trưng bày ở giữa màn hình + chế độ phóng to toàn màn hình (Lightbox).
// Khách tham quan có thể Thả tim (Like) và Bình luận (Comment).
// Mọi chữ do người quản trị hoặc khách nhập chỉ được hiện bằng text node thuần, chống XSS tuyệt đối.
import React, { useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Heart,
  MessageCircle,
  Send,
  User,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { safeExternalUrl } from '../../lib/data/schema.js';
import {
  fetchExhibitEngagement,
  getSavedAuthorName,
  saveAuthorName,
  sendAnalyticsHit,
  submitExhibitComment,
  toggleExhibitLike,
} from '../../lib/data/visitorClient.js';

function formatCommentTime(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function getInitial(name) {
  const trimmed = (name || '').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : 'K';
}

export default function ExhibitPanel({
  image,
  imageUrl,
  items = [],
  index = 0,
  onSelectIndex,
  onClose,
  imageId = '',
}) {
  const [zoomed, setZoomed] = useState(false);
  const [scale, setScale] = useState(1);

  // Trạng thái tương tác (Engagement)
  const [likesCount, setLikesCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [likeSubmitting, setLikeSubmitting] = useState(false);

  // Trạng thái form bình luận
  const [authorName, setAuthorName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState('');

  const effectiveImageId =
    (typeof imageId === 'string' && imageId.trim()) ||
    (items[index] && typeof items[index].imageId === 'string' && items[index].imageId.trim()) ||
    (image && typeof image.id === 'string' && image.id.trim()) ||
    '';

  const canNavigate = items.length > 1 && typeof onSelectIndex === 'function';

  useEffect(() => {
    setAuthorName(getSavedAuthorName());
  }, []);

  useEffect(() => {
    setZoomed(false);
    setScale(1);
  }, [imageUrl]);

  useEffect(() => {
    if (!zoomed) return undefined;
    const onKey = (e) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setZoomed(false);
      setScale(1);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [zoomed]);

  useEffect(() => {
    if (!image || zoomed || !canNavigate) return undefined;
    const onKey = (e) => {
      // Khi đang gõ trong input / textarea thì không nhảy tranh
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) {
        return;
      }
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        onSelectIndex((index - 1 + items.length) % items.length);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        onSelectIndex((index + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [image, zoomed, canNavigate, index, items.length, onSelectIndex]);

  // Nạp dữ liệu Like / Comment và ghi nhận lượt xem tác phẩm
  useEffect(() => {
    if (!effectiveImageId) {
      setLikesCount(0);
      setLiked(false);
      setComments([]);
      return undefined;
    }
    let cancelled = false;
    fetchExhibitEngagement(effectiveImageId).then((data) => {
      if (cancelled || !data) return;
      setLikesCount(data.likesCount ?? 0);
      setLiked(Boolean(data.liked));
      setComments(Array.isArray(data.comments) ? data.comments : []);
    });

    sendAnalyticsHit({ event: 'exhibit', imageId: effectiveImageId });

    return () => {
      cancelled = true;
    };
  }, [effectiveImageId]);

  if (!image) return null;

  const title = (image.title || '').trim() || 'Tác phẩm trưng bày';
  const tag = (image.tag || '').trim() || 'Trưng bày';
  const author = (image.author || '').trim();
  const year = (image.year || '').trim();
  const caption = (image.caption || '').trim();
  const description = (image.description || '').trim();
  const achievement = (image.achievement || '').trim();
  const credit = (image.credit || '').trim();
  const safeUrl = safeExternalUrl(image.link);

  const prev = () => onSelectIndex((index - 1 + items.length) % items.length);
  const next = () => onSelectIndex((index + 1) % items.length);

  const handleLike = async () => {
    if (!effectiveImageId || likeSubmitting) return;
    const prevLiked = liked;
    const prevCount = likesCount;
    const nextLiked = !prevLiked;
    const nextCount = nextLiked ? prevCount + 1 : Math.max(0, prevCount - 1);

    // Cập nhật lạc quan (Optimistic update)
    setLiked(nextLiked);
    setLikesCount(nextCount);
    setLikeSubmitting(true);

    try {
      const res = await toggleExhibitLike(effectiveImageId, authorName);
      if (res && typeof res.liked === 'boolean') {
        setLiked(res.liked);
        setLikesCount(res.likesCount ?? nextCount);
      }
    } catch {
      // Rollback nếu có lỗi
      setLiked(prevLiked);
      setLikesCount(prevCount);
    } finally {
      setLikeSubmitting(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    if (e) e.preventDefault();
    const content = commentText.trim();
    if (!content || !effectiveImageId || commentSubmitting) return;

    setCommentSubmitting(true);
    setCommentError('');
    try {
      saveAuthorName(authorName);
      const res = await submitExhibitComment(effectiveImageId, authorName, content);
      if (res?.comment) {
        setComments((prev) => [res.comment, ...prev]);
        setCommentText('');
      }
    } catch (err) {
      setCommentError(err.message || 'Không thể gửi bình luận');
    } finally {
      setCommentSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 md:p-8 bg-overlay/75 backdrop-blur-md"
      data-testid="exhibit-panel"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exhibit-popup-title"
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col md:flex-row w-full max-w-5xl md:min-h-[420px] max-h-[90vh] bg-surface rounded-card shadow-2xl border border-line overflow-hidden animate-[popIn_.25s_ease-out]"
      >
        {/* Cột trái: Khung ảnh trưng bày + phóng to + chuyển tranh */}
        <div className="relative md:w-[55%] bg-overlay flex items-center justify-center p-4 md:p-6 min-h-[220px] max-h-[44vh] md:max-h-none">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={title}
              onClick={() => { setScale(1); setZoomed(true); }}
              className="w-full max-h-[38vh] md:max-h-[78vh] object-contain rounded-control cursor-zoom-in select-none"
            />
          ) : (
            <div className="w-full aspect-[4/3] rounded-control bg-surface-muted flex items-center justify-center text-sm font-semibold text-fg-muted">
              Chưa có hình ảnh
            </div>
          )}

          {canNavigate && (
            <>
              <span className="absolute top-3 left-3 bg-overlay/80 text-on-overlay rounded-full px-3 py-1 text-xs font-bold">
                {index + 1} / {items.length}
              </span>
              <button
                type="button"
                onClick={prev}
                aria-label="Ảnh trước"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/90 hover:bg-surface text-fg shadow-lg flex items-center justify-center transition-colors duration-fast"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Ảnh tiếp"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/90 hover:bg-surface text-fg shadow-lg flex items-center justify-center transition-colors duration-fast"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {imageUrl && (
            <button
              type="button"
              data-testid="exhibit-zoom-btn"
              onClick={() => { setScale(1); setZoomed(true); }}
              aria-label="Phóng to ảnh"
              className="absolute bottom-3 right-3 bg-surface/90 hover:bg-surface text-fg rounded-full px-3.5 py-2 text-xs font-bold shadow-lg flex items-center gap-1.5 transition-colors duration-fast"
            >
              <ZoomIn className="w-4 h-4 shrink-0" />
              <span>Phóng to</span>
            </button>
          )}
        </div>

        {/* Cột phải: Thông tin chi tiết tác phẩm + Tương tác (Like / Comment) */}
        <div className="md:w-[45%] flex flex-col min-h-0 bg-surface">
          <div className="flex items-center justify-between gap-3 px-6 md:px-8 pt-5 pb-3 border-b border-line">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="bg-brand-subtle text-brand px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider">
                {tag}
              </span>
              {year && (
                <span className="inline-flex items-center gap-1.5 bg-surface-muted text-fg-secondary px-3 py-1 rounded-full text-xs font-semibold">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>{year}</span>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="w-11 h-11 shrink-0 rounded-full bg-surface-muted hover:bg-surface-hover flex items-center justify-center transition-colors duration-fast"
            >
              <X className="w-5 h-5 text-fg" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 md:px-8 py-4 space-y-4">
            <h2 id="exhibit-popup-title" className="text-2xl md:text-3xl font-extrabold text-fg leading-tight">
              {title}
            </h2>

            {author && (
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-fg">
                <User className="w-4 h-4 text-brand shrink-0" />
                <span>{author}</span>
              </div>
            )}

            {caption && (
              <p className="text-base font-medium text-fg leading-relaxed whitespace-pre-line">
                {caption}
              </p>
            )}

            {description && (
              <section data-testid="exhibit-description" className={caption ? 'pt-3 border-t border-line' : undefined}>
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand mb-2">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Nội dung mô tả</span>
                </h3>
                <p className="text-sm md:text-base text-fg-secondary leading-relaxed whitespace-pre-line">
                  {description}
                </p>
              </section>
            )}

            {achievement && (
              <section className="rounded-panel bg-surface-muted border border-line p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary-strong mb-2">
                  <Award className="w-4 h-4 shrink-0" />
                  <span>Thành tích</span>
                </h3>
                <p className="text-base text-fg leading-relaxed whitespace-pre-line">{achievement}</p>
              </section>
            )}

            {credit && (
              <p className="text-sm text-fg-muted">{credit}</p>
            )}

            {!caption && !description && !achievement && (
              <div data-testid="exhibit-empty-desc" className="rounded-panel border border-line bg-surface-muted p-4 text-sm text-fg-muted">
                Chưa có nội dung mô tả chi tiết cho tác phẩm này.
              </div>
            )}

            {/* KHU VỰC TƯƠNG TÁC: THẢ TIM & BÌNH LUẬN */}
            <section className="pt-4 border-t border-line space-y-4" aria-label="Tương tác với tác phẩm">
              {/* Hàng tương tác nhanh */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  data-testid="exhibit-like-btn"
                  onClick={handleLike}
                  aria-pressed={liked}
                  aria-label={liked ? 'Bỏ thích tác phẩm' : 'Thích tác phẩm'}
                  className={`min-h-touch inline-flex items-center gap-2 px-4 py-2 rounded-control font-bold text-xs uppercase tracking-wider transition-colors duration-fast ${
                    liked
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-surface-muted text-fg hover:bg-surface-hover'
                  }`}
                >
                  <Heart className={`w-4 h-4 shrink-0 ${liked ? 'fill-current' : ''}`} />
                  <span>{likesCount > 0 ? `${likesCount} Thích` : 'Thích'}</span>
                </button>

                <div className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-fg-secondary bg-surface-muted rounded-control select-none">
                  <MessageCircle className="w-4 h-4 shrink-0 text-brand" />
                  <span>{comments.length} bình luận</span>
                </div>
              </div>

              {/* Khu vực bình luận */}
              <div data-testid="exhibit-comments" className="space-y-3">
                {/* Form gửi bình luận */}
                <form onSubmit={handleCommentSubmit} className="space-y-2 p-3 rounded-panel bg-surface-muted/50 border border-line">
                  <input
                    type="text"
                    maxLength={50}
                    placeholder="Tên của bạn (tuỳ chọn)"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    onBlur={() => saveAuthorName(authorName)}
                    className="w-full bg-surface text-fg border border-line rounded-control px-3 py-2 text-xs placeholder:text-fg-muted focus:outline-none focus:border-brand"
                  />

                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="Viết cảm nhận về tác phẩm…"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        handleCommentSubmit();
                      }
                    }}
                    className="w-full bg-surface text-fg border border-line rounded-control p-2.5 text-xs placeholder:text-fg-muted focus:outline-none focus:border-brand resize-none"
                  />

                  {commentError && (
                    <p className="text-xs font-semibold text-primary">{commentError}</p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-fg-muted">
                      {commentText.length}/500 ký tự (Ctrl+Enter để gửi)
                    </span>
                    <button
                      type="submit"
                      data-testid="exhibit-comment-submit"
                      disabled={commentSubmitting || !commentText.trim()}
                      className="min-h-touch inline-flex items-center gap-1.5 px-4 py-2 rounded-control bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Send className="w-3.5 h-3.5 shrink-0" />
                      <span>{commentSubmitting ? 'Đang gửi…' : 'Gửi'}</span>
                    </button>
                  </div>
                </form>

                {/* Danh sách bình luận */}
                {comments.length === 0 ? (
                  <p className="text-xs text-fg-muted italic text-center py-4 bg-surface-muted/30 rounded-control border border-dashed border-line">
                    Hãy là người đầu tiên để lại cảm nhận cho tác phẩm này.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {comments.map((c) => (
                      <div
                        key={c.id || `${c.authorName}_${c.createdAt}`}
                        className="flex items-start gap-2.5 p-2.5 rounded-control bg-surface-muted/40 border border-line/60"
                      >
                        <div className="w-7 h-7 rounded-full bg-brand-subtle text-brand flex items-center justify-center font-bold text-xs shrink-0 select-none">
                          {getInitial(c.authorName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs text-fg truncate">
                              {c.authorName || 'Khách tham quan'}
                            </span>
                            <span className="text-[10px] text-fg-muted shrink-0">
                              {formatCommentTime(c.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-fg-secondary leading-relaxed whitespace-pre-line mt-1 break-words">
                            {c.content}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="px-6 md:px-8 py-4 border-t border-line bg-surface flex flex-wrap gap-3">
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="exhibit-link"
                className="flex-1 min-h-touch inline-flex items-center justify-center gap-2 py-3 px-5 rounded-card bg-primary font-extrabold uppercase text-sm text-primary-foreground hover:bg-primary-hover transition-colors duration-fast"
              >
                <span>Xem chi tiết</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`${safeUrl ? 'min-w-[120px]' : 'w-full'} min-h-touch py-3 px-5 rounded-card bg-surface border-2 border-line font-extrabold uppercase text-sm text-fg hover:bg-surface-hover transition-colors duration-fast`}
            >
              Đóng
            </button>
          </div>
        </div>
      </div>

      {/* Lightbox phóng to toàn màn hình */}
      {zoomed && imageUrl && (
        <div
          className="fixed inset-0 z-50 bg-overlay/95 backdrop-blur-md flex flex-col"
          data-testid="exhibit-lightbox"
          onClick={(e) => { e.stopPropagation(); setZoomed(false); setScale(1); }}
        >
          <div
            className="flex items-center justify-between gap-4 px-5 py-4 border-b border-line-strong/20"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="min-w-0 truncate text-sm md:text-base font-bold text-on-overlay">{title}</p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setScale((s) => (s === 1 ? 2 : 1))}
                aria-label={scale === 1 ? 'Phóng to 2 lần' : 'Thu về vừa khung'}
                className="min-h-touch inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-xs font-extrabold text-fg hover:bg-surface-hover transition-colors duration-fast"
              >
                {scale === 1 ? <ZoomIn className="w-4 h-4" /> : <ZoomOut className="w-4 h-4" />}
                <span>{scale === 1 ? '2×' : '1×'}</span>
              </button>
              <button
                type="button"
                onClick={() => { setZoomed(false); setScale(1); }}
                aria-label="Đóng phóng to"
                className="w-11 h-11 rounded-full bg-surface hover:bg-surface-hover flex items-center justify-center transition-colors duration-fast"
              >
                <X className="w-5 h-5 text-fg" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto flex items-center justify-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={title}
              onClick={(e) => {
                e.stopPropagation();
                setScale((s) => (s === 1 ? 2 : 1));
              }}
              className={
                scale === 1
                  ? 'max-h-[86vh] max-w-[94vw] object-contain cursor-zoom-in select-none'
                  : 'max-w-none w-[160vw] md:w-[130vw] h-auto cursor-zoom-out select-none'
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
