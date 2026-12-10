// Quản lý gói ảnh tham chiếu AI Blueprint & xuất gói đồng bộ sang Unity Editor cho Studio Dựng 3D từ ảnh.
import { access, mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { ID_RE } from '../data/schema.js';
import { HttpError } from './store.js';

const EXT_SAFE = { jpeg: 'jpg', png: 'png', webp: 'webp' };

function ensureInside(baseDir, targetPath) {
  const base = path.resolve(baseDir);
  const resolved = path.resolve(targetPath);
  if (resolved !== base && !resolved.startsWith(`${base}${path.sep}`)) {
    throw new HttpError(400, 'Đường dẫn không hợp lệ');
  }
  return resolved;
}

async function writeAtomic(filePath, content) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${Date.now()}.tmp`;
  await writeFile(tmp, content);
  await rename(tmp, filePath);
}

function makeStamp() {
  const d = new Date();
  const p = (n, len = 2) => String(n).padStart(len, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}${p(d.getUTCMilliseconds(), 3)}`;
}

// Tạo thư mục gói riêng cho mỗi lần dựng. mkdir không đệ quy báo EEXIST nếu trùng tên,
// nên hai lần dựng cùng phòng trong cùng thời điểm không bao giờ ghi đè gói của nhau.
async function createJobDir(blueprintsRoot, roomId) {
  await mkdir(blueprintsRoot, { recursive: true });
  for (let attempt = 0; attempt < 5; attempt++) {
    const jobId = `${roomId}-${makeStamp()}-${randomBytes(3).toString('hex')}`;
    const jobDir = ensureInside(blueprintsRoot, path.join(blueprintsRoot, jobId));
    try {
      await mkdir(jobDir);
      return { jobId, jobDir };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
  }
  throw new HttpError(500, 'Không tạo được thư mục gói ảnh, hãy thử lại');
}

export function buildAiPrompt({ jobDirRel, roomId, roomName, floorId }) {
  return `Hãy đọc gói ảnh tham chiếu tại "${jobDirRel}/blueprint.json" và vẽ chi tiết nội thất 3D chuẩn PBR cho phòng "${roomName}" (mã "${roomId}", tầng "${floorId}") rồi đồng bộ lên Web Page và Unity.`;
}

export async function saveBlueprintJob({
  storageDir,
  roomId,
  roomName,
  floorId,
  spec,
  planImage = null,
  pano360Image = null,
  refImages = [],
  published = true,
}) {
  if (!ID_RE.test(roomId)) throw new HttpError(400, 'Mã phòng không hợp lệ');
  const blueprintsRoot = path.join(path.resolve(storageDir), 'ai-blueprints');
  const { jobId, jobDir } = await createJobDir(blueprintsRoot, roomId);

  const files = { plan: null, pano360: null, refs: [] };

  if (planImage?.buf) {
    const ext = EXT_SAFE[planImage.ext] || 'jpg';
    const fname = `plan.${ext}`;
    await writeFile(ensureInside(jobDir, path.join(jobDir, fname)), planImage.buf);
    files.plan = { file: fname, originalName: String(planImage.originalName || fname).slice(0, 120), bytes: planImage.buf.length };
  }

  if (pano360Image?.buf) {
    const ext = EXT_SAFE[pano360Image.ext] || 'jpg';
    const fname = `pano360.${ext}`;
    await writeFile(ensureInside(jobDir, path.join(jobDir, fname)), pano360Image.buf);
    files.pano360 = { file: fname, originalName: String(pano360Image.originalName || fname).slice(0, 120), bytes: pano360Image.buf.length };
  }

  let refIdx = 0;
  for (const img of refImages.slice(0, 8)) {
    if (!img?.buf) continue;
    refIdx += 1;
    const ext = EXT_SAFE[img.ext] || 'jpg';
    const fname = `ref-${refIdx}.${ext}`;
    await writeFile(ensureInside(jobDir, path.join(jobDir, fname)), img.buf);
    files.refs.push({ file: fname, originalName: String(img.originalName || fname).slice(0, 120), bytes: img.buf.length });
  }

  const jobDirRel = `storage/ai-blueprints/${jobId}`;
  const aiPrompt = buildAiPrompt({ jobDirRel, roomId, roomName, floorId });

  const record = {
    jobId,
    roomId,
    roomName,
    floorId: String(floorId || '1'),
    createdAt: new Date().toISOString(),
    published: !!published,
    unitySyncedAt: null,
    spec,
    files,
    jobDirRel,
    aiPrompt,
  };

  await writeAtomic(ensureInside(jobDir, path.join(jobDir, 'blueprint.json')), JSON.stringify(record, null, 2));
  return record;
}

export async function listBlueprintJobs(storageDir) {
  const blueprintsRoot = path.join(path.resolve(storageDir), 'ai-blueprints');
  let entries;
  try {
    entries = await readdir(blueprintsRoot, { withFileTypes: true });
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }

  const jobs = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const bpPath = path.join(blueprintsRoot, entry.name, 'blueprint.json');
    try {
      const raw = JSON.parse(await readFile(bpPath, 'utf8'));
      jobs.push({
        jobId: raw.jobId || entry.name,
        roomId: raw.roomId || '',
        roomName: raw.roomName || raw.roomId || '',
        floorId: String(raw.floorId || '1'),
        createdAt: raw.createdAt || '',
        published: !!raw.published,
        unitySyncedAt: raw.unitySyncedAt || null,
        hasPlan: !!raw.files?.plan,
        has360: !!raw.files?.pano360,
        refCount: Array.isArray(raw.files?.refs) ? raw.files.refs.length : 0,
        jobDirRel: raw.jobDirRel || `storage/ai-blueprints/${entry.name}`,
        aiPrompt: raw.aiPrompt || buildAiPrompt({
          jobDirRel: raw.jobDirRel || `storage/ai-blueprints/${entry.name}`,
          roomId: raw.roomId || '',
          roomName: raw.roomName || raw.roomId || '',
          floorId: raw.floorId || '1',
        }),
      });
    } catch {
      // Bỏ qua thư mục blueprint lỗi
    }
  }

  jobs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return jobs;
}

export async function markBlueprintUnitySynced(storageDir, roomId) {
  if (!ID_RE.test(roomId)) return;
  const jobs = await listBlueprintJobs(storageDir);
  const latest = jobs.find((j) => j.roomId === roomId);
  if (!latest) return;
  const bpPath = ensureInside(
    path.join(path.resolve(storageDir), 'ai-blueprints'),
    path.join(path.resolve(storageDir), 'ai-blueprints', latest.jobId, 'blueprint.json'),
  );
  try {
    const raw = JSON.parse(await readFile(bpPath, 'utf8'));
    raw.unitySyncedAt = new Date().toISOString();
    await writeAtomic(bpPath, JSON.stringify(raw, null, 2));
  } catch {
    // Không chặn đồng bộ nếu cập nhật dấu thời gian lỗi
  }
}

async function isValidUnityProjectDir(dirPath) {
  try {
    const [a, p] = await Promise.all([
      stat(path.join(dirPath, 'Assets')),
      stat(path.join(dirPath, 'ProjectSettings')),
    ]);
    return a.isDirectory() && p.isDirectory();
  } catch {
    return false;
  }
}

export async function assertRoomWritable(publicDir, roomId, overwrite = false) {
  if (!ID_RE.test(roomId)) throw new HttpError(400, 'Mã phòng không hợp lệ');
  const roomFile = ensureInside(path.join(publicDir, 'rooms'), path.join(publicDir, 'rooms', `${roomId}.js`));
  if (!overwrite) {
    try {
      await access(roomFile);
      throw new HttpError(
        409,
        `Phòng "${roomId}" đã tồn tại. Hãy đổi mã phòng khác hoặc tích chọn "Cho phép ghi đè phòng đã tồn tại".`,
      );
    } catch (e) {
      if (e instanceof HttpError) throw e;
      // ENOENT => an toàn để tạo mới
    }
  }
  return roomFile;
}

export async function writeUnitySyncBundle({
  projectRoot,
  roomId,
  floorId = '1',
  glbBuffer,
  manifest = {},
  placement = { x: 0, z: 0, rot: 0 },
  unityProjectPath = '',
  triggerFilename = 'webtour-auto-sync-trigger.json',
  projectSlug = 'web-tour-3d',
}) {
  if (!ID_RE.test(roomId)) throw new HttpError(400, 'Mã phòng không hợp lệ');
  if (!Buffer.isBuffer(glbBuffer) || glbBuffer.length < 12) {
    throw new HttpError(400, 'File .glb xuất từ trình duyệt không hợp lệ');
  }

  const exportRoot = path.join(path.resolve(projectRoot), 'unity-export');
  const roomsDir = path.join(exportRoot, 'rooms');
  await mkdir(roomsDir, { recursive: true });

  const glbPath = ensureInside(roomsDir, path.join(roomsDir, `${roomId}.glb`));
  const manifestPath = ensureInside(roomsDir, path.join(roomsDir, `${roomId}.unity.json`));
  await writeAtomic(glbPath, glbBuffer);
  await writeAtomic(manifestPath, JSON.stringify(manifest, null, 2));

  // Cập nhật hoặc khởi tạo project-campus.unity.json để Unity Bridge dựng ngay được phòng mới
  const campusManifestPath = ensureInside(exportRoot, path.join(exportRoot, 'project-campus.unity.json'));
  let campusManifest = {
    version: 1,
    projectSlug,
    updatedAt: new Date().toISOString(),
    floors: [],
  };
  try {
    const existing = JSON.parse(await readFile(campusManifestPath, 'utf8'));
    if (existing && typeof existing === 'object' && Array.isArray(existing.floors)) {
      campusManifest = existing;
    }
  } catch {
    // Khởi tạo manifest mới nếu chưa có
  }

  const fid = String(floorId || '1');
  let floorEntry = campusManifest.floors.find((f) => String(f.id) === fid);
  if (!floorEntry) {
    floorEntry = {
      id: fid,
      name: `Tầng ${fid}`,
      yOffset: 0,
      shellScale: 1,
      shellGlb: `shells/${fid}.glb`,
      rooms: [],
    };
    campusManifest.floors.push(floorEntry);
  }
  if (!Array.isArray(floorEntry.rooms)) floorEntry.rooms = [];

  const roomRelGlb = `rooms/${roomId}.glb`;
  const roomEntry = {
    id: roomId,
    name: manifest?.name || roomId,
    glb: roomRelGlb,
    x: Number(placement?.x) || 0,
    z: Number(placement?.z) || 0,
    rot: Number(placement?.rot) || 0,
  };
  const existingIdx = floorEntry.rooms.findIndex((r) => r.id === roomId);
  if (existingIdx >= 0) floorEntry.rooms[existingIdx] = { ...floorEntry.rooms[existingIdx], ...roomEntry };
  else floorEntry.rooms.push(roomEntry);

  campusManifest.projectSlug = projectSlug;
  campusManifest.updatedAt = new Date().toISOString();
  await writeAtomic(campusManifestPath, JSON.stringify(campusManifest, null, 2));

  let triggeredUnity = false;
  let triggerPath = '';
  const trimmedUnity = typeof unityProjectPath === 'string' ? unityProjectPath.trim() : '';
  if (trimmedUnity) {
    const resolvedUnity = path.resolve(trimmedUnity);
    const valid = await isValidUnityProjectDir(resolvedUnity);
    if (!valid) {
      throw new HttpError(
        400,
        'Thư mục Unity không hợp lệ (cần chọn thư mục gốc của Unity Project có sẵn thư mục con Assets và ProjectSettings)',
      );
    }
    const tempDir = path.join(resolvedUnity, 'Temp');
    await mkdir(tempDir, { recursive: true });
    triggerPath = path.join(tempDir, triggerFilename);
    const triggerPayload = {
      manifestPath: campusManifestPath.replace(/\\/g, '/'),
      projectSlug,
      roomId,
      timestamp: new Date().toISOString(),
    };
    await writeAtomic(triggerPath, JSON.stringify(triggerPayload, null, 2));
    triggeredUnity = true;
  }

  return {
    ok: true,
    roomId,
    glbRelPath: `unity-export/rooms/${roomId}.glb`,
    manifestRelPath: `unity-export/rooms/${roomId}.unity.json`,
    campusManifestPath: campusManifestPath.replace(/\\/g, '/'),
    bytes: glbBuffer.length,
    triggeredUnity,
    triggerPath: triggerPath ? triggerPath.replace(/\\/g, '/') : '',
  };
}

// Áp phòng mới / trạm 360° / ảnh sa bàn vào layout và site (hàm thuần, không sửa đầu vào).
// plan: { image, imageW, imageH } hoặc null; node: trạm 360° hoặc null.
export function applyStudioPlacement({ layout, site, floorId, placement, node = null, plan = null }) {
  const nextLayout = structuredClone(layout || {});
  const nextSite = structuredClone(site || {});
  nextLayout.floors = nextLayout.floors || {};
  if (!nextLayout.floors[floorId]) {
    nextLayout.floors[floorId] = {
      shellScale: 1,
      plan: { image: null, imageW: 0, imageH: 0, pxPerMeter: 1, offsetX: 0, offsetZ: 0 },
      rooms: [],
      connections: [],
    };
  }
  const fl = nextLayout.floors[floorId];
  fl.rooms = Array.isArray(fl.rooms) ? fl.rooms : [];
  if (plan?.image) {
    fl.plan = { ...fl.plan, image: plan.image, imageW: plan.imageW, imageH: plan.imageH };
  }
  const idx = fl.rooms.findIndex((r) => r.id === placement.id);
  if (idx >= 0) fl.rooms[idx] = { ...placement };
  else fl.rooms.push({ ...placement });

  if (node) {
    const t360 = nextSite.tour360 || { startNodeId: node.id, nodes: [] };
    const nodes = Array.isArray(t360.nodes) ? [...t360.nodes] : [];
    const nIdx = nodes.findIndex((n) => n.id === node.id);
    if (nIdx >= 0) nodes[nIdx] = { ...nodes[nIdx], ...node };
    else nodes.push({ ...node });
    nextSite.tour360 = { ...t360, startNodeId: t360.startNodeId || node.id, nodes };
  }
  return { layout: nextLayout, site: nextSite };
}
