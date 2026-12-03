'use client';

import { useEffect, useRef } from 'react';

let audioCtx = null;

/** Âm "ting" ngắn (tạo bằng Web Audio, không cần file âm thanh). */
export function playTing() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx ?? new AC();
    const t = audioCtx.currentTime;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    gain.connect(audioCtx.destination);
    [1318.5, 1975.5].forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.connect(gain);
      osc.start(t + i * 0.12);
      osc.stop(t + 0.9);
    });
  } catch {
    // trình duyệt chặn âm thanh: bỏ qua
  }
}

/**
 * Bảng nút trong cabin. floors: site.floors ({ id, label, name, status }). Tầng hiện tại sáng sẵn,
 * tầng 'soon' mờ và không bấm được. Trong lúc bảng hiện, phím 1–9 bấm thay nút có cùng số.
 */
export default function ElevatorPanel({ floors, currentId, onSelect, targetId = null, muted = false }) {
  const pressRef = useRef(null);
  const press = (f) => {
    if (!f || f.status !== 'open' || f.id === currentId || targetId) return;
    if (!muted) playTing();
    onSelect?.(f.id);
  };
  pressRef.current = press;

  useEffect(() => {
    const onKey = (e) => {
      if (!/^[1-9]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const f = floors.find((x) => String(x.label) === e.key);
      if (!f) return;
      e.preventDefault();
      pressRef.current?.(f);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [floors]);

  return (
    <section data-testid="elevator-panel" aria-label="Bảng chọn tầng" className="bg-surface/95 rounded-card shadow-2xl px-4 py-3">
      <p className="text-center text-xs font-bold uppercase tracking-wider text-fg-muted mb-2">Chọn tầng</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2 justify-items-center">
        {floors.map((f) => {
          const soon = f.status !== 'open';
          const lit = f.id === (targetId ?? currentId);
          return (
            <div key={f.id} className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => press(f)}
                disabled={soon}
                aria-pressed={lit}
                aria-label={soon ? `${f.name} (Sắp mở)` : f.name}
                title={f.name}
                data-floor-button={f.id}
                className={`w-12 h-12 rounded-full border-2 text-lg font-extrabold transition-colors ${
                  soon
                    ? 'border-line bg-surface-muted text-fg-subtle opacity-50 cursor-not-allowed'
                    : lit
                      ? 'border-primary bg-primary text-primary-foreground shadow-glow-sm'
                      : 'border-line-strong bg-surface text-fg hover:bg-surface-hover'
                }`}
              >
                {f.label}
              </button>
              {soon && <span className="text-[10px] font-bold text-fg-subtle">Sắp mở</span>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
