'use client';

// Bảng ảnh trưng bày + thành tích (cùng kiểu bảng trượt vào như các bảng khác của tour).
// Mọi chữ do người quản trị nhập chỉ được hiện bằng text node, không dùng HTML thô.
import React from 'react';
import { X } from 'lucide-react';

export default function ExhibitPanel({ image, imageUrl, onClose }) {
  if (!image) return null;
  const achievement = (image.achievement || '').trim();
  return (
    <div className="fixed inset-0 z-40 flex" data-testid="exhibit-panel">
      <div className="hidden md:block flex-1 backdrop-blur-md bg-white/10" onClick={onClose} />
      <div className="w-full md:w-[46%] md:min-w-[520px] h-full bg-surface shadow-2xl overflow-y-auto animate-[slideIn_.35s_ease-out]">
        <div className="relative bg-surface-muted">
          {imageUrl && <img src={imageUrl} alt={image.title || ''} className="w-full max-h-[60vh] object-contain" />}
          <button onClick={onClose} className="absolute top-4 right-4 w-11 h-11 rounded-full bg-surface shadow-lg flex items-center justify-center" aria-label="Đóng">
            <X className="w-5 h-5 text-fg" />
          </button>
        </div>
        <div className="px-6 md:px-10 py-6">
          <h2 className="text-3xl md:text-4xl font-extrabold text-fg leading-tight mb-4">{image.title}</h2>
          {image.caption && <p className="text-base md:text-lg text-fg-secondary leading-relaxed whitespace-pre-line">{image.caption}</p>}
          {image.credit && <p className="mt-4 text-sm text-fg-muted">{image.credit}</p>}
          {achievement && (
            <section className="mt-6 pt-4 border-t border-line">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary-strong mb-2">Thành tích</h3>
              <p className="text-base text-fg whitespace-pre-line">{achievement}</p>
            </section>
          )}
          <button onClick={onClose} className="mt-8 w-full py-4 rounded-card bg-surface border-2 border-line font-extrabold uppercase text-fg hover:bg-surface-hover">Quay lại</button>
        </div>
      </div>
    </div>
  );
}
