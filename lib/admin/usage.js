// Ảnh nào đang được treo ở đâu: quét exhibits.frames (khoá là mã phòng hoặc `shell-<tầng>`).

function areaLabel(key) {
  const m = /^shell-(.+)$/.exec(key);
  return m ? `Tầng ${m[1]}` : key;
}

// Trả về { [imageId]: ["khu – khung", ...] }
export function imageUsage(exhibits) {
  const usage = {};
  const frames = exhibits?.frames;
  if (!frames || typeof frames !== 'object') return usage;
  for (const [area, byFrame] of Object.entries(frames)) {
    if (!byFrame || typeof byFrame !== 'object') continue;
    for (const [frameId, entry] of Object.entries(byFrame)) {
      const id = entry?.imageId;
      if (typeof id !== 'string' || !id) continue;
      (usage[id] ??= []).push(`${areaLabel(area)} – ${frameId}`);
    }
  }
  return usage;
}
