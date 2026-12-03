'use client';

import React, { useState } from 'react';
import { Award, Calendar, ChevronDown, ChevronUp, ExternalLink, Eye, FileText, User } from 'lucide-react';
import { TEXT_LIMITS, safeExternalUrl } from '@/lib/data/schema';
import { btnSecondary, focusRing, inputCls } from './ui';

const TAG_SUGGESTIONS = [
  'Trưng bày',
  'Đồ án sinh viên',
  'Nghiên cứu khoa học',
  'Hoạt động UMT',
  'Giải thưởng',
];

function Counter({ value, max }) {
  return (
    <span className={`text-xs ${value >= max ? 'font-semibold text-warning-foreground' : 'text-fg-muted'}`}>
      {value}/{max}
    </span>
  );
}

export default function ImageConfigFields({
  idPrefix,
  form,
  onChangeField,
  imageId,
  showThumb = false,
  showLivePreview = true,
}) {
  const [previewOpen, setPreviewOpen] = useState(true);

  const labelCls = 'block text-sm font-semibold text-fg';
  const titleVal = form.title ?? '';
  const tagVal = form.tag ?? '';
  const authorVal = form.author ?? '';
  const yearVal = form.year ?? '';
  const captionVal = form.caption ?? '';
  const descriptionVal = form.description ?? '';
  const achievementVal = form.achievement ?? '';
  const creditVal = form.credit ?? '';
  const linkVal = form.link ?? '';

  const previewTitle = titleVal.trim() || 'Tác phẩm trưng bày';
  const previewTag = tagVal.trim() || 'Trưng bày';
  const previewAuthor = authorVal.trim();
  const previewYear = yearVal.trim();
  const previewCaption = captionVal.trim();
  const previewDescription = descriptionVal.trim();
  const previewAchievement = achievementVal.trim();
  const previewCredit = creditVal.trim();
  const safeUrl = safeExternalUrl(linkVal);

  return (
    <div className="space-y-5">
      {/* Nhóm 1: Định danh & Phân loại */}
      <fieldset className="space-y-4">
        <legend className="text-xs font-extrabold uppercase tracking-wider text-brand">
          1. Định danh &amp; Phân loại
        </legend>

        <div className="flex items-start gap-4">
          {showThumb && imageId && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/uploads/${imageId}-512.webp`}
              alt=""
              className="h-24 w-24 shrink-0 rounded-control bg-surface-muted object-cover"
            />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor={`${idPrefix}-title`} className={labelCls}>Tiêu đề</label>
            <input
              id={`${idPrefix}-title`}
              value={titleVal}
              onChange={(e) => onChangeField('title', e.target.value)}
              maxLength={200}
              className={inputCls}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor={`${idPrefix}-tag`} className={labelCls}>Nhãn danh mục</label>
            <Counter value={tagVal.length} max={TEXT_LIMITS.tag} />
          </div>
          <input
            id={`${idPrefix}-tag`}
            value={tagVal}
            onChange={(e) => onChangeField('tag', e.target.value)}
            maxLength={TEXT_LIMITS.tag}
            placeholder="Mặc định: Trưng bày"
            className={inputCls}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Gợi ý nhãn danh mục">
            {TAG_SUGGESTIONS.map((preset) => {
              const active = tagVal.trim() === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeField('tag', preset)}
                  aria-pressed={active}
                  className={`min-h-touch rounded-control border px-3 text-xs font-semibold transition-colors duration-fast ${focusRing} ${
                    active
                      ? 'border-brand bg-brand-subtle text-brand'
                      : 'border-line bg-surface text-fg hover:bg-surface-hover'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor={`${idPrefix}-author`} className={labelCls}>Tác giả / Đơn vị</label>
              <Counter value={authorVal.length} max={TEXT_LIMITS.author} />
            </div>
            <input
              id={`${idPrefix}-author`}
              value={authorVal}
              onChange={(e) => onChangeField('author', e.target.value)}
              maxLength={TEXT_LIMITS.author}
              placeholder="VD: Nguyễn Văn A · Khoa CNTT"
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor={`${idPrefix}-year`} className={labelCls}>Năm / Thời gian</label>
              <Counter value={yearVal.length} max={TEXT_LIMITS.year} />
            </div>
            <input
              id={`${idPrefix}-year`}
              value={yearVal}
              onChange={(e) => onChangeField('year', e.target.value)}
              maxLength={TEXT_LIMITS.year}
              placeholder="VD: 2025"
              className={inputCls}
            />
          </div>
        </div>
      </fieldset>

      {/* Nhóm 2: Nội dung thuyết minh & Mô tả */}
      <fieldset className="space-y-4 border-t border-line pt-4">
        <legend className="text-xs font-extrabold uppercase tracking-wider text-brand">
          2. Nội dung thuyết minh &amp; Mô tả
        </legend>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor={`${idPrefix}-caption`} className={labelCls}>Mô tả ngắn</label>
            <Counter value={captionVal.length} max={TEXT_LIMITS.caption} />
          </div>
          <textarea
            id={`${idPrefix}-caption`}
            rows={2}
            maxLength={TEXT_LIMITS.caption}
            value={captionVal}
            onChange={(e) => onChangeField('caption', e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor={`${idPrefix}-description`} className={labelCls}>Nội dung mô tả chi tiết</label>
            <Counter value={descriptionVal.length} max={TEXT_LIMITS.description} />
          </div>
          <textarea
            id={`${idPrefix}-description`}
            rows={5}
            maxLength={TEXT_LIMITS.description}
            value={descriptionVal}
            onChange={(e) => onChangeField('description', e.target.value)}
            placeholder="Nhập bài giới thiệu, bối cảnh, ý nghĩa tác phẩm hoặc thông tin chi tiết…"
            className={inputCls}
          />
          <p className="text-xs text-fg-muted">
            Hiển thị đầy đủ trong cửa sổ xem chi tiết ảnh của tour 3D
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor={`${idPrefix}-achievement`} className={labelCls}>Thành tích / Giải thưởng</label>
            <Counter value={achievementVal.length} max={TEXT_LIMITS.achievement} />
          </div>
          <textarea
            id={`${idPrefix}-achievement`}
            rows={3}
            maxLength={TEXT_LIMITS.achievement}
            value={achievementVal}
            onChange={(e) => onChangeField('achievement', e.target.value)}
            className={inputCls}
          />
        </div>
      </fieldset>

      {/* Nhóm 3: Nguồn & Liên kết ngoài */}
      <fieldset className="space-y-4 border-t border-line pt-4">
        <legend className="text-xs font-extrabold uppercase tracking-wider text-brand">
          3. Nguồn &amp; Liên kết ngoài
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor={`${idPrefix}-credit`} className={labelCls}>Người cung cấp / Nguồn ảnh</label>
              <Counter value={creditVal.length} max={TEXT_LIMITS.credit} />
            </div>
            <input
              id={`${idPrefix}-credit`}
              value={creditVal}
              onChange={(e) => onChangeField('credit', e.target.value)}
              maxLength={TEXT_LIMITS.credit}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor={`${idPrefix}-link`} className={labelCls}>Liên kết xem thêm (URL)</label>
              <Counter value={linkVal.length} max={TEXT_LIMITS.link} />
            </div>
            <input
              id={`${idPrefix}-link`}
              type="url"
              value={linkVal}
              onChange={(e) => onChangeField('link', e.target.value)}
              maxLength={TEXT_LIMITS.link}
              placeholder="https://..."
              className={inputCls}
            />
          </div>
        </div>
      </fieldset>

      {/* Nhóm 4: Xem trước Popup Chi tiết */}
      {showLivePreview && (
        <div className="border-t border-line pt-4">
          <button
            type="button"
            onClick={() => setPreviewOpen((v) => !v)}
            aria-expanded={previewOpen}
            className={`${btnSecondary} w-full justify-between gap-2 text-sm`}
          >
            <span className="inline-flex items-center gap-2">
              <Eye className="h-4 w-4 text-brand" />
              <span>Xem trước Popup chi tiết trong tour 3D</span>
            </span>
            {previewOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {previewOpen && (
            <div
              data-testid={`${idPrefix}-live-preview`}
              className="mt-3 space-y-3 rounded-panel border border-line bg-surface p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-subtle px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-brand">
                  {previewTag}
                </span>
                {previewYear && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-fg-secondary">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>{previewYear}</span>
                  </span>
                )}
              </div>

              <h4 className="text-xl font-extrabold leading-tight text-fg">{previewTitle}</h4>

              {previewAuthor && (
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-fg">
                  <User className="h-4 w-4 shrink-0 text-brand" />
                  <span>{previewAuthor}</span>
                </div>
              )}

              {previewCaption && (
                <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-fg">
                  {previewCaption}
                </p>
              )}

              {previewDescription && (
                <section className={previewCaption ? 'border-t border-line pt-3' : undefined}>
                  <h5 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span>Nội dung mô tả</span>
                  </h5>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-fg-secondary">
                    {previewDescription}
                  </p>
                </section>
              )}

              {previewAchievement && (
                <section className="rounded-panel border border-line bg-surface-muted p-3">
                  <h5 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary-strong">
                    <Award className="h-4 w-4 shrink-0" />
                    <span>Thành tích</span>
                  </h5>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-fg">
                    {previewAchievement}
                  </p>
                </section>
              )}

              {previewCredit && <p className="text-xs text-fg-muted">{previewCredit}</p>}

              {!previewCaption && !previewDescription && !previewAchievement && (
                <div className="rounded-panel border border-line bg-surface-muted p-3 text-sm text-fg-muted">
                  Chưa có nội dung mô tả chi tiết cho tác phẩm này.
                </div>
              )}

              {safeUrl && (
                <div className="border-t border-line pt-3">
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-touch items-center gap-2 rounded-card border border-line-strong bg-surface px-4 py-2 text-xs font-extrabold uppercase text-primary-strong hover:bg-surface-hover ${focusRing}`}
                  >
                    <span>Xem chi tiết</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
