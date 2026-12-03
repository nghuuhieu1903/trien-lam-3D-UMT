import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  findInvalidId,
  normalizeSite,
  safeAssetPath,
} from '../../lib/data/schema.js';
import { resolveTourData, getNodeThumb } from '../../data/tourData.js';

const seedSite = () => JSON.parse(readFileSync(new URL('../../storage-seed/data/site.json', import.meta.url), 'utf8'));

describe('safeAssetPath', () => {
  it('chấp nhận đường dẫn hợp lệ trong /panos/, /uploads/, /models/', () => {
    expect(safeAssetPath('/panos/sanh2')).toBe('/panos/sanh2');
    expect(safeAssetPath('/uploads/abc123-1600.webp')).toBe('/uploads/abc123-1600.webp');
    expect(safeAssetPath('/models/mascot.glb')).toBe('/models/mascot.glb');
  });

  it('từ chối đường dẫn nguy hiểm hoặc ngoài danh sách cho phép', () => {
    for (const bad of [
      '',
      '/panos/',
      'https://example.com/a.jpg',
      'javascript:alert(1)',
      '/panos/../etc/passwd',
      '/uploads/a\\b.webp',
      '/uploads/a b.webp',
      '/uploads/a<script>.webp',
      '/uploads/a".webp',
      `/uploads/${'a'.repeat(300)}.webp`,
      null,
      123,
    ]) {
      expect(safeAssetPath(bad), String(bad)).toBe('');
    }
  });
});

describe('normalizeSite & findInvalidId – tour360', () => {
  it('không gắn tour360 khi không có trong dữ liệu nguồn (giữ nguyên seed)', () => {
    const s = seedSite();
    expect(normalizeSite(null).tour360).toBeUndefined();
    expect(normalizeSite(s)).toEqual(s);
    expect('tour360' in normalizeSite(s)).toBe(false);
  });

  it('chuẩn hoá tour360 đầy đủ (panoUrl, folder, thumbUrl, floorplan, hotspots)', () => {
    const raw = {
      floors: [{ id: '1', label: '1', name: 'Tầng 1', status: 'open', shell: '1' }],
      tour360: {
        startNodeId: 'n1',
        floorplan: {
          image: '/uploads/map-1600.webp',
          aspect: 1.5,
          labels: [{ text: '  Cổng chính ', x: 10, y: 20 }, { text: '', x: 50, y: 50 }],
        },
        nodes: [
          {
            id: 'n1',
            name: '  Trạm 1 ',
            category: ' Khu A ',
            description: ' Mô tả\r\nDòng 2 ',
            roomId: 'atrium',
            label3D: 'top',
            panoUrl: '/uploads/p1-1600.webp',
            thumbUrl: '/uploads/p1-512.webp',
            mapPos: { x: 25.5, y: 75.5 },
            mapLabel: 'left',
            heading: 90,
            initialYaw: -45,
            initialPitch: 10,
            hotspots: [
              { targetId: 'n2', label: 'Sang trạm 2', yaw: 120, pitch: -5 },
              { targetId: 'bad id', label: 'x' },
            ],
          },
          {
            id: 'n2',
            name: 'Trạm 2',
            folder: '/panos/coffee',
            mapPos: { x: 200, y: -1 }, // ngoài 0..100 -> fallback 50,50
            initialPitch: 99, // ngoài -85..85 -> 0
          },
          { id: 'n1', name: 'Trùng id' },
        ],
      },
    };
    const norm = normalizeSite(raw);
    expect(norm.tour360.startNodeId).toBe('n1');
    expect(norm.tour360.floorplan).toEqual({
      image: '/uploads/map-1600.webp',
      aspect: 1.5,
      labels: [{ text: 'Cổng chính', x: 10, y: 20 }],
    });
    expect(norm.tour360.nodes).toHaveLength(2);
    expect(norm.tour360.nodes[0]).toMatchObject({
      id: 'n1',
      name: 'Trạm 1',
      category: 'Khu A',
      description: 'Mô tả\nDòng 2',
      roomId: 'atrium',
      label3D: 'top',
      panoUrl: '/uploads/p1-1600.webp',
      thumbUrl: '/uploads/p1-512.webp',
      mapPos: { x: 25.5, y: 75.5 },
      mapLabel: 'left',
      heading: 90,
      initialYaw: -45,
      initialPitch: 10,
      hotspots: [{ targetId: 'n2', label: 'Sang trạm 2', yaw: 120, pitch: -5 }],
    });
    expect(norm.tour360.nodes[1].mapPos).toEqual({ x: 50, y: 50 });
    expect(norm.tour360.nodes[1].initialPitch).toBe(0);
    expect(findInvalidId(raw, { floors: {} })).toMatch(/hotspot/);
    expect(findInvalidId(norm, { floors: {} })).toBeNull();

    const resolved = resolveTourData(norm);
    expect(resolved.startNodeId).toBe('n1');
    expect(getNodeThumb(resolved.nodes[0])).toBe('/uploads/p1-512.webp');
    expect(getNodeThumb(resolved.nodes[1])).toBe('/panos/coffee/thumb.jpg');
  });

  it('findInvalidId phát hiện đường dẫn và mã lỗi trong tour360', () => {
    const base = { floors: [{ id: '1' }] };
    expect(findInvalidId({ ...base, tour360: 'bad' }, { floors: {} })).toBeTruthy();
    expect(findInvalidId({ ...base, tour360: { startNodeId: '../x' } }, { floors: {} })).toBeTruthy();
    expect(findInvalidId({ ...base, tour360: { floorplan: { image: 'https://evil.com/a.jpg' } } }, { floors: {} })).toBeTruthy();
    expect(findInvalidId({ ...base, tour360: { nodes: [{ id: 'bad id' }] } }, { floors: {} })).toBeTruthy();
    expect(findInvalidId({ ...base, tour360: { nodes: [{ id: 'n1', panoUrl: '/etc/passwd' }] } }, { floors: {} })).toBeTruthy();
    expect(findInvalidId({ ...base, tour360: { nodes: [{ id: 'n1', hotspots: [{ targetId: '../x' }] }] } }, { floors: {} })).toBeTruthy();
  });
});
