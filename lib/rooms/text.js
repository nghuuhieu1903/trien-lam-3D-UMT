// Nội dung sửa được của phòng / sảnh tầng: chữ vẽ trên bảng, băng rôn, biển (meta.texts + ctx.text) và chữ của điểm
// thông tin (meta.points). Không phụ thuộc gì: dùng chung cho schema (máy chủ), loader (tour) và trang quản trị.
//
// Phòng khai báo chữ vẽ trong meta:
//   texts: { 'bang.tieuDe': { label: 'Tiêu đề bảng lịch trình', default: 'HÀNH TRÌNH …', multiline?: true, maxLength?: 60 } }
// rồi vẽ bằng ctx.text('bang.tieuDe') (chữ admin đã sửa, chưa sửa thì default) + ctx.fitText(g, chữ, x, y, { maxWidth }).

// Giới hạn độ dài (ký tự) và số lượng cho chỉnh sửa nội dung trong layout.roomOverrides / shellOverrides.
export const CONTENT_LIMITS = { title: 120, tag: 60, desc: 2000, spec: 80, specs: 8, text: 200, points: 80, texts: 200 };
export const TEXT_KEY_RE = /^[A-Za-z0-9_.-]{1,64}$/;

// Độ dài tối đa của một chữ vẽ (khai báo maxLength, không quá CONTENT_LIMITS.text).
export function textMax(decl) {
  const m = decl?.maxLength;
  return Number.isInteger(m) && m > 0 ? Math.min(m, CONTENT_LIMITS.text) : CONTENT_LIMITS.text;
}

function cut(s, n) {
  if (s.length <= n) return s;
  const c = s.charCodeAt(n - 1);
  return s.slice(0, c >= 0xd800 && c <= 0xdbff ? n - 1 : n);
}

// Chữ admin nhập -> chữ vẽ theo khai báo: dòng mới chỉ giữ khi multiline, cắt theo maxLength.
export function cleanText(decl, value) {
  let s = String(value ?? '').replace(/\r\n?/g, '\n').trim();
  if (!decl?.multiline) s = s.replace(/\s*\n\s*/g, ' ');
  return cut(s, textMax(decl));
}

// Chữ đang hiệu lực của khoá `key`: chữ đã sửa (value, do effectiveMeta đặt) hoặc chữ mặc định.
export function resolveText(meta, key) {
  const decl = meta?.texts && Object.prototype.hasOwnProperty.call(meta.texts, key) ? meta.texts[key] : null;
  if (!decl) throw new Error(`Chữ "${key}" chưa khai báo trong meta.texts`);
  return typeof decl.value === 'string' ? decl.value : decl.default;
}

// Mọi chữ đang hiệu lực: { key: chữ }.
export function resolvedTexts(meta) {
  return Object.fromEntries(Object.keys(meta?.texts ?? {}).map((k) => [k, resolveText(meta, k)]));
}

// ctx cho build(): thêm ctx.text(key) đọc chữ theo meta (meta hiệu lực có chữ đã sửa).
export function bindTexts(ctx, meta) {
  return { ...ctx, text: (key) => resolveText(meta, key) };
}

// Gộp nội dung đã sửa lên meta (không đụng meta gốc): points theo id (chỉnh chữ, toạ độ nếu hợp lệ; điểm ẩn bị bỏ),
// customPoints nối thêm điểm mới (bỏ mục ẩn / trùng id), texts theo khoá (thêm value).
export function applyContent(meta, { points, customPoints, texts } = {}) {
  const out = { ...meta };
  const hasPoints = Boolean(points && typeof points === 'object' && !Array.isArray(points) && Array.isArray(meta.points));
  const hasCustom = Array.isArray(customPoints) && customPoints.length > 0;
  if (hasPoints || hasCustom) {
    let basePoints = Array.isArray(meta.points) ? meta.points : [];
    if (hasPoints) {
      basePoints = basePoints
        .filter((p) => !points[p?.id]?.hidden)
        .map((p) => {
          const o = points[p?.id];
          if (!o) return p;
          const q = { ...p };
          for (const k of ['title', 'tag', 'desc']) if (typeof o[k] === 'string') q[k] = o[k];
          if (Array.isArray(o.specs)) q.specs = o.specs.map((s) => ({ label: s.label, value: s.value }));
          for (const k of ['x', 'y', 'z']) if (Number.isFinite(o[k])) q[k] = o[k];
          if (o.standX !== undefined && Number.isFinite(o.standX) && Number.isFinite(o.standZ)) {
            q.standX = o.standX;
            q.standZ = o.standZ;
          }
          return q;
        });
    }
    if (hasCustom) {
      const usedIds = new Set(basePoints.map((p) => p?.id).filter(Boolean));
      const added = [];
      for (const cp of customPoints) {
        if (!cp || typeof cp !== 'object' || cp.hidden) continue;
        if (typeof cp.id !== 'string' || !cp.id || usedIds.has(cp.id)) continue;
        usedIds.add(cp.id);
        const pt = {
          id: cp.id,
          title: typeof cp.title === 'string' ? cp.title : '',
          desc: typeof cp.desc === 'string' ? cp.desc : '',
        };
        if (typeof cp.tag === 'string') pt.tag = cp.tag;
        if (Array.isArray(cp.specs)) {
          pt.specs = cp.specs.filter((s) => s && typeof s === 'object').map((s) => ({ label: s.label, value: s.value }));
        }
        for (const k of ['x', 'y', 'z']) if (Number.isFinite(cp[k])) pt[k] = cp[k];
        if (cp.standX !== undefined && Number.isFinite(cp.standX) && Number.isFinite(cp.standZ)) {
          pt.standX = cp.standX;
          pt.standZ = cp.standZ;
        }
        added.push(pt);
      }
      out.points = [...basePoints, ...added];
    } else {
      out.points = basePoints;
    }
  }
  if (texts && typeof texts === 'object' && meta.texts && typeof meta.texts === 'object') {
    out.texts = { ...meta.texts };
    for (const [k, v] of Object.entries(texts)) {
      if (typeof v !== 'string' || !Object.prototype.hasOwnProperty.call(meta.texts, k)) continue;
      out.texts[k] = { ...meta.texts[k], value: cleanText(meta.texts[k], v) };
    }
  }
  return out;
}

// ------------------------------------------------------------------ vẽ chữ vừa khung

const ELLIPSIS = '…';
const SHRINK_FIRST = 0.85; // chữ một dòng hơi dài: thu nhỏ tới 85 % trước khi xuống dòng

// Vẽ `text` tại (x, y) với font hiện tại của g (g.font = '900 32px …'), giữ chữ trong maxWidth:
// vừa thì vẽ y như fillText(text, x, y); dài quá thì thu nhỏ nhẹ (tới 85 %), rồi xuống dòng theo từ nếu maxLines > 1
// (căn giữa quanh y) và thu nhỏ tiếp tới minScale, cuối cùng mới cắt bằng dấu "…". opts: { maxWidth, maxLines = 1,
// lineHeight = 1.15 (× cỡ chữ), minScale = 0.55, stroke = false (strokeText) }. Trả về { size, lines }.
export function fitText(g, text, x, y, opts = {}) {
  const s = String(text ?? '');
  const { maxWidth, maxLines = 1, lineHeight = 1.15, minScale = 0.55, stroke = false } = opts;
  const draw = (line, yy) => (stroke ? g.strokeText(line, x, yy) : g.fillText(line, x, yy));
  const font = g.font;
  const m = /(\d+(?:\.\d+)?)px/.exec(font);
  const size0 = m ? Number(m[1]) : 10;
  if (!s) return { size: size0, lines: [] };
  const paragraphs = s.split('\n');
  if (!(maxWidth > 0)) {
    paragraphs.forEach((line, i) => draw(line, y + (i - (paragraphs.length - 1) / 2) * size0 * lineHeight));
    return { size: size0, lines: paragraphs };
  }
  const setSize = (px) => { if (m) g.font = font.replace(m[0], `${px}px`); };
  const width = (t) => g.measureText(t).width;
  const wrap = (para) => {
    if (maxLines <= 1) return [para];
    const words = para.split(/ +/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (cur && width(next) > maxWidth) {
        lines.push(cur);
        cur = w;
      } else cur = next;
    }
    lines.push(cur);
    return lines;
  };
  const layout = (wrapWords) => (wrapWords ? paragraphs.flatMap(wrap) : paragraphs);
  const fits = (lines) => lines.length <= maxLines && lines.every((l) => width(l) <= maxWidth);

  const minSize = Math.max(1, size0 * minScale);
  const step = Math.max(0.5, size0 * 0.05);
  let size = size0;
  let lines = null;
  // thu nhỏ nhẹ (tới SHRINK_FIRST) trước khi xuống dòng, rồi mới xuống dòng + thu nhỏ tiếp
  const tries = maxLines > 1 ? [[false, Math.max(minSize, size0 * SHRINK_FIRST)], [true, minSize]] : [[false, minSize]];
  for (const [wrapWords, lo] of tries) {
    for (let px = size0; px >= lo - 1e-9; px -= step) {
      setSize(px);
      const ls = layout(wrapWords);
      if (fits(ls)) {
        size = px;
        lines = ls;
        break;
      }
    }
    if (lines) break;
  }
  if (!lines) {
    size = minSize;
    setSize(size);
    lines = layout(maxLines > 1);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] += ELLIPSIS;
    }
    lines = lines.map((l) => {
      if (width(l) <= maxWidth) return l;
      let t = l.endsWith(ELLIPSIS) ? l.slice(0, -1) : l;
      while (t && width(t + ELLIPSIS) > maxWidth) t = t.slice(0, -1);
      return t.trimEnd() + ELLIPSIS;
    });
  }
  const lh = size * lineHeight;
  lines.forEach((line, i) => draw(line, y + (i - (lines.length - 1) / 2) * lh));
  g.font = font;
  return { size, lines };
}
