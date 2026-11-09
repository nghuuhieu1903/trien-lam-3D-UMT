// Đọc dữ liệu công khai trong trình duyệt; lỗi thì dùng dữ liệu khởi tạo.
import siteSeed from '../../storage-seed/data/site.json';
import layoutSeed from '../../storage-seed/data/layout.json';
import exhibitsSeed from '../../storage-seed/data/exhibits.json';
import imagesSeed from '../../storage-seed/data/images.json';
import { normalizeSite, normalizeLayout, normalizeExhibits, normalizeImages } from './schema.js';

async function load(base, name, seed, normalize) {
  try {
    const res = await fetch(`${base}/data/${name}.json`);
    if (!res || !res.ok) return normalize(seed);
    return normalize(await res.json());
  } catch {
    return normalize(seed);
  }
}

export async function fetchPublicData({ base = '' } = {}) {
  const [site, layout, exhibits, images] = await Promise.all([
    load(base, 'site', siteSeed, normalizeSite),
    load(base, 'layout', layoutSeed, normalizeLayout),
    load(base, 'exhibits', exhibitsSeed, normalizeExhibits),
    load(base, 'images', imagesSeed, normalizeImages),
  ]);
  return { site, layout, exhibits, images };
}
