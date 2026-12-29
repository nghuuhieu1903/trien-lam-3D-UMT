'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import imageSizes from '@/data/helpImages.json';
import { searchHelp, splitUi } from '@/lib/help/search';

const ring = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

function Rich({ text }) {
  return splitUi(text).map((p, i) => (p.ui ? <strong key={i} className="font-semibold text-brand">{p.text}</strong> : <React.Fragment key={i}>{p.text}</React.Fragment>));
}

const imageUrl = (name) => `/help/${name}.webp`;

function Topic({ topic, open, action, onZoom }) {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-fg">{topic.label}</h3>
        {action}
      </div>

      {topic.steps?.length > 0 && (
        <ol className="list-decimal space-y-5 pl-5 text-sm leading-relaxed text-fg-secondary marker:font-semibold marker:text-fg-muted">
          {topic.steps.map((s) => (
            <li key={s.img} className="pl-1">
              <Rich text={s.text} />
              {/* Chữ của bước đã nói đủ nội dung nên ảnh không cần mô tả riêng */}
              <button type="button" onClick={() => onZoom(s.img)} aria-label="Phóng to ảnh minh hoạ" className={`mt-2 block w-full max-w-lg cursor-zoom-in overflow-hidden rounded-control border border-line bg-surface-muted ${ring}`}>
                <img src={imageUrl(s.img)} alt="" width={imageSizes[s.img]?.[0]} height={imageSizes[s.img]?.[1]} loading="lazy" className="h-auto w-full" />
              </button>
            </li>
          ))}
        </ol>
      )}

      {topic.keys?.length > 0 && (
        <dl className="divide-y divide-line text-sm">
          {topic.keys.map(([k, v]) => (
            <div key={k} className="grid gap-x-4 py-2 sm:grid-cols-[13rem_1fr]">
              <dt className="font-semibold text-fg">{k}</dt>
              <dd className="text-fg-secondary">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {topic.faqs.length > 0 && (
        <div>
          <h4 className="mb-1 text-sm font-semibold text-fg-muted">Câu hỏi thường gặp</h4>
          <div className="divide-y divide-line border-y border-line">
            {topic.faqs.map((f) => (
              <details key={f.q} open={open} className="group">
                <summary className={`flex min-h-touch cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-semibold text-fg [&::-webkit-details-marker]:hidden ${ring}`}>
                  <span>{f.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-fg-muted transition-transform duration-fast group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="pb-4 pr-7 text-sm leading-relaxed text-fg-secondary"><Rich text={f.a} /></p>
              </details>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Hộp trợ giúp dùng chung cho tour và trang quản trị. `topics` lấy từ data/helpContent.js.
 * initialId: mục mở sẵn. onNavigate(id): có thì mục nào gắn với một màn hình sẽ có nút mở màn hình đó.
 */
export default function HelpCenter({ title, topics, initialId, currentScreen, onNavigate, onClose }) {
  const dialogRef = useRef(null);
  const bodyRef = useRef(null);
  const titleId = useId();
  const [active, setActive] = useState(() => (topics.some((t) => t.id === initialId) ? initialId : topics[0].id));
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(null); // tên ảnh đang phóng to
  const results = useMemo(() => searchHelp(topics, query), [topics, query]);
  const searching = query.trim() !== '';
  const single = topics.length === 1; // một mục: hộp gọn, không cần ô tìm và danh sách
  const topic = topics.find((t) => t.id === active) ?? topics[0];

  useEffect(() => {
    const d = dialogRef.current;
    if (!d.open) d.showModal(); // <dialog> gốc: tự giữ tiêu điểm bên trong và đóng bằng Esc
    // Phím gõ trong hộp này không được điều khiển tour hay trang phía sau (M, V, E, Ctrl+K…).
    const block = (e) => e.stopPropagation();
    window.addEventListener('keydown', block, true);
    return () => window.removeEventListener('keydown', block, true);
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
    // Điện thoại: danh sách mục cuộn ngang, kéo mục đang chọn vào tầm nhìn
    dialogRef.current.querySelector('nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [active, searching]);

  const pick = (id) => { setQuery(''); setActive(id); };
  const goButton = (t) => onNavigate && t.screen && t.id !== currentScreen && (
    <button type="button" onClick={() => { onClose(); onNavigate(t.id); }} className={`inline-flex min-h-touch items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-fg hover:bg-surface-hover ${ring}`}>
      Mở màn hình này
    </button>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      data-testid="help-center"
      onClose={onClose}
      onCancel={(e) => { if (zoom) { e.preventDefault(); setZoom(null); } }}
      onClick={(e) => { if (e.target === dialogRef.current) dialogRef.current.close(); }}
      className={`m-auto max-w-none ${single ? 'max-h-[calc(100dvh-1.5rem)] w-[min(34rem,calc(100vw-1.5rem))]' : 'h-[min(44rem,calc(100dvh-1.5rem))] w-[min(60rem,calc(100vw-1.5rem))]'} select-text overflow-hidden rounded-panel border border-line bg-surface p-0 text-left font-sans text-fg shadow-2xl backdrop:bg-overlay/60`}
    >
      <div className="flex h-full max-h-[calc(100dvh-1.5rem)] flex-col">
        <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line p-4 md:px-6">
          <h2 id={titleId} className="flex-1 text-lg font-bold text-fg md:text-xl">{title}</h2>
          <button type="button" onClick={() => dialogRef.current.close()} aria-label="Đóng trợ giúp" className={`flex h-11 w-11 items-center justify-center rounded-full text-fg hover:bg-surface-hover md:order-last ${ring}`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          {!single && <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-fg-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Tìm trong hướng dẫn"
              placeholder="Tìm trong hướng dẫn"
              className={`min-h-touch w-full rounded-control border border-line-strong bg-surface pl-10 pr-3 text-sm text-fg placeholder:text-fg-muted ${ring}`}
            />
          </div>}
        </header>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {!single && (
            <nav aria-label="Mục hướng dẫn" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line p-2 md:w-56 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r md:p-3">
              {topics.map((t) => {
                const on = !searching && t.id === active;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => pick(t.id)}
                    aria-current={on ? 'true' : undefined}
                    className={`flex min-h-touch shrink-0 items-center whitespace-nowrap rounded-control px-3 text-left text-sm font-semibold ${ring} ${on ? 'bg-brand-subtle text-brand' : 'text-fg-secondary hover:bg-surface-hover'}`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </nav>
          )}

          <div ref={bodyRef} className="min-h-0 flex-1 space-y-8 overflow-y-auto p-4 md:p-6">
            {!searching && <Topic key={topic.id} topic={topic} open={single} action={goButton(topic)} onZoom={setZoom} />}
            {searching && results.map((t) => <Topic key={`${t.id}?${query}`} topic={t} open action={goButton(t)} onZoom={setZoom} />)}
            {searching && <p role="status" className={results.length ? 'sr-only' : 'text-sm text-fg-secondary'}>{results.length ? `Có ${results.length} mục khớp` : 'Không tìm thấy nội dung khớp. Thử từ ngắn hơn, hoặc chọn một mục trong danh sách.'}</p>}
          </div>
        </div>
      </div>
      {zoom && (
        <button type="button" autoFocus onClick={() => setZoom(null)} aria-label="Đóng ảnh phóng to" className="absolute inset-0 flex cursor-zoom-out items-center justify-center bg-surface p-3">
          <img src={imageUrl(zoom)} alt="" className="max-h-full max-w-full object-contain" />
        </button>
      )}
    </dialog>
  );
}
