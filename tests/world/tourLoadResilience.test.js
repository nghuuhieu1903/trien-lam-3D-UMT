import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Test nguồn: các hành vi của component 3D không dựng được khi không có DOM/WebGL.
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const world = read('components/CampusWorld3D.jsx');
const page = read('app/page.js');
const tour360 = read('components/VirtualTour.jsx');

describe('CampusWorld3D: tải không treo, thử lại, dọn khi lỗi', () => {
  it('lần tải tầng đầu bọc withTimeout(loadTimeoutMs())', () => {
    expect(world).toMatch(/withTimeout\(previewRoomId \? loadPreviewFloor\(previewRoomId\) : loadFloor\(floorId, draft\), loadTimeoutMs\(\)\)/);
  });
  it('có reloadKey trong deps của effect khởi tạo và nút Thử lại', () => {
    expect(world).toMatch(/\[playerStateRef, floorId, previewRoomId, draft, reloadKey\]/);
    expect(world).toContain('setReloadKey');
    expect(world).toContain('Thử lại');
  });
  it('lỗi tạo WebGLRenderer có thông báo riêng', () => {
    expect(world).toContain('Trình duyệt đang tắt WebGL hoặc không hỗ trợ đồ hoạ 3D.');
  });
  it('start() ném thì gọi dọn idempotent (teardown) trước khi báo lỗi', () => {
    expect(world).toMatch(/catch \(err\)[\s\S]{0,300}teardown\?\.\(\)/);
  });
  it('teardown reset travel, inCabin, nearby, floorError', () => {
    const body = world.slice(world.lastIndexOf('teardown = () => {'), world.indexOf('withTimeout(previewRoomId'));
    for (const s of ['setTravel(null)', 'setInCabin(false)', 'setNearby(null)', 'setFloorError(null)']) expect(body).toContain(s);
  });
  it('teardown đầy đủ gỡ listener bàn phím qua detachInput (dùng chung với dọn khi lỗi)', () => {
    const body = world.slice(world.lastIndexOf('teardown = () => {'), world.indexOf('withTimeout(previewRoomId'));
    expect(body).toContain('detachInput()');
    expect(world).toMatch(/blur', releaseInput\);[\s\S]{0,120}visibilitychange', onVisibility\);/);
  });
  it('dùng h-dvh thay h-screen ở khung tour', () => {
    expect(world).toContain('w-screen h-dvh');
    expect(world).not.toMatch(/w-screen h-screen/);
    expect(tour360).toContain('w-screen h-dvh');
    expect(page).toContain('w-screen h-dvh');
  });
});

describe('app/page.js: dynamic() có khung chờ', () => {
  it('cả hai dynamic có loading với chữ Đang tải tour 3D…', () => {
    expect(page).toContain('Đang tải tour 3D…');
    expect((page.match(/loading:/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
