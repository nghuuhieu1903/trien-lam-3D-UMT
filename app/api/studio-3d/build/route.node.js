import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ID_RE, normalizeLayout, normalizeSite, wrapRot } from '@/lib/data/schema.js';
import { getStore, json, readBody, requireAdmin, route } from '@/lib/server/http.js';
import { sniffImageType } from '@/lib/server/images.js';
import { sliceEquirectBufferToCubemap } from '@/lib/server/equirectSlicer.js';
import { generateRoomModuleSource, normalizeStudioRoomSpec } from '@/lib/server/roomGenerator.js';
import { assertRoomWritable, saveBlueprintJob } from '@/lib/server/studio3d.js';

export const dynamic = 'force-dynamic';

const MAX_SINGLE_FILE = 20 * 1024 * 1024;
const MAX_TOTAL_BODY = 45 * 1024 * 1024;

const isFile = (v) => v !== null && typeof v === 'object' && typeof v.arrayBuffer === 'function' && v.size > 0;

function textField(form, key, fallback = '') {
  const v = form.get(key);
  return typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim() : fallback;
}

function numField(form, key, fallback) {
  const n = Number(form.get(key));
  return Number.isFinite(n) ? n : fallback;
}

async function readImageFile(file, label) {
  if (!isFile(file)) return null;
  if (file.size > MAX_SINGLE_FILE) {
    throw Object.assign(new Error(`${label} vượt quá giới hạn 20 MB`), { status: 413 });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniffImageType(buf);
  if (!ext) {
    throw Object.assign(new Error(`${label} không phải ảnh WebP, JPEG hoặc PNG hợp lệ`), { status: 415 });
  }
  return { buf, ext, originalName: file.name || `${label}.${ext}` };
}

async function writeAtomic(filePath, content) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${Date.now()}.tmp`;
  await writeFile(tmp, content, 'utf8');
  await rename(tmp, filePath);
}

export const POST = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const bytes = await readBody(request, MAX_TOTAL_BODY);
  let form;
  try {
    form = await new Response(bytes, { headers: { 'Content-Type': request.headers.get('content-type') ?? '' } }).formData();
  } catch {
    return json({ error: 'Dữ liệu biểu mẫu không hợp lệ' }, 400);
  }

  const floorId = textField(form, 'floorId', '1');
  if (!ID_RE.test(floorId)) return json({ error: 'Mã tầng không hợp lệ' }, 400);

  const publishNow = textField(form, 'publishNow', '1') !== '0';
  const overwrite = textField(form, 'overwrite', '0') === '1';
  const applyPlanToFloor = textField(form, 'applyPlanToFloor', '0') === '1';
  const pad360 = textField(form, 'pad360', '1') !== '0';
  const x = Math.round(numField(form, 'x', 0) * 100) / 100;
  const z = Math.round(numField(form, 'z', 0) * 100) / 100;
  const rot = wrapRot(numField(form, 'rot', 0));

  const planImage = await readImageFile(form.get('planImage'), 'Ảnh sa bàn / sơ đồ');
  const pano360Image = await readImageFile(form.get('pano360Image'), 'Ảnh 360°');
  const rawRefs = form.getAll('refImages').filter(isFile).slice(0, 8);
  const refImages = [];
  for (let i = 0; i < rawRefs.length; i++) {
    refImages.push(await readImageFile(rawRefs[i], `Ảnh tham chiếu #${i + 1}`));
  }

  let spec;
  try {
    spec = normalizeStudioRoomSpec({
      roomId: textField(form, 'roomId'),
      roomName: textField(form, 'roomName'),
      w: numField(form, 'w', 12),
      d: numField(form, 'd', 9),
      h: numField(form, 'h', 4.2),
      doorWall: textField(form, 'doorWall', 'S'),
      theme: textField(form, 'theme', 'sang-hien-dai'),
      summary: textField(form, 'summary', ''),
      targetNode360: pano360Image ? textField(form, 'roomId') : '',
    });
  } catch (e) {
    return json({ error: e.message }, 400);
  }

  const publicDir = path.join(process.cwd(), 'public');
  const roomFile = await assertRoomWritable(publicDir, spec.roomId, overwrite);

  // 1. Nếu có ảnh 360°, cắt ngay sang 6 mặt cubemap + thumb.jpg
  let cubemap = null;
  if (pano360Image) {
    const panoDir = path.join(publicDir, 'panos', spec.roomId);
    try {
      cubemap = await sliceEquirectBufferToCubemap(pano360Image.buf, panoDir, {
        faceSize: 1024,
        pad: pad360,
      });
    } catch (e) {
      return json({ error: e.message || 'Cắt ảnh 360° thất bại' }, 400);
    }
  }

  // 2. Nếu có ảnh sa bàn / mặt bằng và chọn gắn nền tầng, lưu vào public/panos/plan-<floorId>.jpg
  let planPublicUrl = null;
  let planMeta = null;
  if (planImage && applyPlanToFloor) {
    const planFile = path.join(publicDir, 'panos', `plan-${floorId}.jpg`);
    await mkdir(path.dirname(planFile), { recursive: true });
    const meta = await sharp(planImage.buf).rotate().metadata();
    const jpgBuf = await sharp(planImage.buf)
      .rotate()
      .resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();
    const outMeta = await sharp(jpgBuf).metadata();
    await writeFile(planFile, jpgBuf);
    planPublicUrl = `/panos/plan-${floorId}.jpg`;
    planMeta = { w: outMeta.width || meta.width || 1600, h: outMeta.height || meta.height || 1200 };
  }

  // 3. Sinh mã nguồn phòng 3D hợp chuẩn và ghi nguyên tử vào public/rooms/<roomId>.js
  const roomCode = generateRoomModuleSource(spec, { kitImportPath: './_lib/umt-kit.js' });
  await writeAtomic(roomFile, roomCode);

  // 4. Cập nhật layout.json (và site.json nếu có trạm 360° mới) qua store nguyên tử
  const store = getStore();
  const storageRoot = path.dirname(store.dataDir);
  const [curSite, curLayout] = await Promise.all([store.readJson('site'), store.readJson('layout')]);
  const nextSite = normalizeSite(curSite || {});
  const nextLayout = normalizeLayout(curLayout || {});

  if (!nextLayout.floors[floorId]) {
    nextLayout.floors[floorId] = {
      shellScale: 1,
      plan: { image: null, imageW: 0, imageH: 0, pxPerMeter: 1, offsetX: 0, offsetZ: 0 },
      rooms: [],
      connections: [],
    };
  }
  const fl = nextLayout.floors[floorId];
  if (planPublicUrl && planMeta) {
    fl.plan = {
      ...fl.plan,
      image: planPublicUrl,
      imageW: planMeta.w,
      imageH: planMeta.h,
    };
  }
  const idx = fl.rooms.findIndex((r) => r.id === spec.roomId);
  const placement = { id: spec.roomId, x, z, rot };
  if (idx >= 0) fl.rooms[idx] = placement;
  else fl.rooms.push(placement);

  if (cubemap) {
    const t360 = nextSite.tour360 || { startNodeId: spec.roomId, nodes: [] };
    const nodes = Array.isArray(t360.nodes) ? [...t360.nodes] : [];
    const nodeObj = {
      id: spec.roomId,
      name: spec.roomName,
      subtitle: `Trạm 360° — Tầng ${floorId}`,
      category: 'Studio 3D',
      floor: floorId,
      roomId: spec.roomId,
      folder: `/panos/${spec.roomId}`,
      thumbUrl: `/panos/${spec.roomId}/thumb.jpg`,
      heading: 0,
      defaultYaw: 0,
      defaultPitch: 0,
      mapPos: { x: 50, y: 50 },
      hotspots: [],
    };
    const nIdx = nodes.findIndex((n) => n.id === spec.roomId);
    if (nIdx >= 0) nodes[nIdx] = { ...nodes[nIdx], ...nodeObj };
    else nodes.push(nodeObj);
    nextSite.tour360 = { ...t360, startNodeId: t360.startNodeId || spec.roomId, nodes };
  }

  if (publishNow) {
    await store.writeJson('layout', nextLayout);
    if (cubemap) {
      await store.writeJson('site', nextSite);
    }
  } else {
    await store.writeJson('layout.draft', { site: nextSite, layout: nextLayout });
  }

  // 5. Lưu trọn gói ảnh tham chiếu + blueprint.json cho AI vẽ chi tiết thêm khi cần
  const blueprint = await saveBlueprintJob({
    storageDir: storageRoot,
    roomId: spec.roomId,
    roomName: spec.roomName,
    floorId,
    spec: { ...spec, x, z, rot },
    planImage,
    pano360Image,
    refImages,
    published: publishNow,
  });

  return json({
    ok: true,
    roomId: spec.roomId,
    roomName: spec.roomName,
    floorId,
    placement,
    published: publishNow,
    pageUrl: publishNow ? `/?floor=${encodeURIComponent(floorId)}` : `/?draft=1&floor=${encodeURIComponent(floorId)}`,
    roomFile: `public/rooms/${spec.roomId}.js`,
    cubemap,
    planPublicUrl,
    blueprint,
  });
});
