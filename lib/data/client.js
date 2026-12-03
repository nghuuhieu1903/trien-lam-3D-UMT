// Đọc dữ liệu công khai trong trình duyệt; lỗi thì dùng dữ liệu khởi tạo.
import siteSeed from '../../storage-seed/data/site.json';
import layoutSeed from '../../storage-seed/data/layout.json';
import exhibitsSeed from '../../storage-seed/data/exhibits.json';
import imagesSeed from '../../storage-seed/data/images.json';
import { normalizeSite, normalizeLayout, normalizeExhibits, normalizeImages } from './schema.js';

const inflightByFetch = new WeakMap();

async function load(base, name, seed, normalize, fetchImpl, timeoutMs) {
  if (typeof fetchImpl !== 'function') return normalize(seed);
  const controller = new AbortController();
  const timer = timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(`${base}/data/${name}.json`, {
      cache: 'no-cache',
      signal: controller.signal,
    });
    if (!res || !res.ok) return normalize(seed);
    return normalize(await res.json());
  } catch {
    return normalize(seed);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchPublicData({ base = '', fetchImpl = globalThis.fetch, timeoutMs = 8000 } = {}) {
  const bucket = typeof fetchImpl === 'function' ? (inflightByFetch.get(fetchImpl) ?? new Map()) : null;
  if (bucket && !inflightByFetch.has(fetchImpl)) inflightByFetch.set(fetchImpl, bucket);
  if (bucket?.has(base)) return bucket.get(base);

  const pending = Promise.all([
    load(base, 'site', siteSeed, normalizeSite, fetchImpl, timeoutMs),
    load(base, 'layout', layoutSeed, normalizeLayout, fetchImpl, timeoutMs),
    load(base, 'exhibits', exhibitsSeed, normalizeExhibits, fetchImpl, timeoutMs),
    load(base, 'images', imagesSeed, normalizeImages, fetchImpl, timeoutMs),
  ])
    .then(([site, layout, exhibits, images]) => ({ site, layout, exhibits, images }))
    .finally(() => {
      if (bucket?.get(base) === pending) bucket.delete(base);
    });

  bucket?.set(base, pending);
  return pending;
}
