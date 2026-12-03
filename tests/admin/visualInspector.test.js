import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ROOM_NAMES, editFromMeta } from '../../lib/admin/roomEdit.js';
import { normalizeExhibits, normalizeImages } from '../../lib/data/schema.js';

vi.mock('../../components/admin/RoomView3D', () => ({ default: () => null }));
vi.mock('@/lib/admin/roomEdit', () => import('../../lib/admin/roomEdit.js'));
vi.mock('@/lib/admin/resizeImage', () => import('../../lib/admin/resizeImage.js'));
vi.mock('@/lib/admin/api', () => import('../../lib/admin/api.js'));
vi.mock('@/lib/admin/framePlan', () => import('../../lib/admin/framePlan.js'));
vi.mock('@/lib/data/schema', () => import('../../lib/data/schema.js'));
vi.mock('@/lib/rooms/text', () => import('../../lib/rooms/text.js'));

import RoomContent from '../../components/admin/RoomContent.jsx';
import {
  assignFrameExhibit,
  buildLibraryItems,
  removeFrameExhibit,
  savePopupMetadata,
  uploadAndAssignFrameImage,
} from '../../components/admin/VisualRoomInspector.jsx';

describe('Visual Room Inspector & Vietnamese Room Names', () => {
  it('ROOM_NAMES xuất bản đầy đủ 11 phòng học thuật & sự kiện UMT', () => {
    const expectedRooms = [
      'atrium',
      'lobby1',
      'onehub',
      'admissions',
      'coffee1',
      'library',
      'libhall',
      'winlab',
      'imac',
      'studio',
      'auditorium',
    ];
    for (const id of expectedRooms) {
      expect(ROOM_NAMES[id]).toBeDefined();
      expect(typeof ROOM_NAMES[id]).toBe('string');
      expect(ROOM_NAMES[id].length).toBeGreaterThan(0);
    }
    expect(ROOM_NAMES.atrium).toBe('Sảnh Chính & Cầu Thang Thư Viện');
    expect(ROOM_NAMES.admissions).toBe('Phòng Tuyển Sinh');
    expect(ROOM_NAMES.studio).toBe('Phim Trường Studio');
    expect(ROOM_NAMES.auditorium).toBe('Hội Trường Lớn UMT');
  });

  it('editFromMeta tự động khôi phục các khung displayZones còn thiếu khi đọc override.frames cũ', () => {
    const baseMeta = {
      id: 'atrium',
      size: { w: 20, d: 20, h: 6 },
      displayZones: {
        'stage-vnpr': { label: 'Phông sân khấu VNPR Awards 2025' },
        'sign-tower': { label: 'Biển UMT Creative Tower' },
      },
      frames: [
        { id: 'f1', wall: 'N', offset: 0, y: 2, w: 1.2, h: 0.9 },
        { id: 'stage-vnpr', kind: 'standee', x: 0, z: -5, rot: 0, y: 2.5, w: 8, h: 4 },
        { id: 'sign-tower', kind: 'standee', x: 3, z: -2, rot: 0, y: 3, w: 4, h: 2 },
      ],
    };

    // Override cũ chỉ có khung f1 (lưu từ trước khi phòng có displayZones)
    const oldOverride = {
      frames: [{ id: 'f1', wall: 'N', offset: 0.5, y: 2, w: 1.2, h: 0.9 }],
    };

    // effectiveMeta giả lập bản sửa chỉ có f1
    const metaWithOldOverride = {
      ...baseMeta,
      frames: oldOverride.frames,
    };

    const edit = editFromMeta(metaWithOldOverride, oldOverride, baseMeta);
    const frameIds = edit.frames.map((f) => f.id);

    expect(frameIds).toContain('f1');
    expect(frameIds).toContain('stage-vnpr');
    expect(frameIds).toContain('sign-tower');
    expect(edit.frames.find((f) => f.id === 'f1').offset).toBe(0.5); // Giữ chỉnh sửa của f1
    expect(edit.frames.find((f) => f.id === 'stage-vnpr').w).toBe(8); // Tự động nối thêm stage-vnpr
  });

  describe('Zero Raw Hex Audit (Task 2)', () => {
    const task2Files = [
      'components/admin/RoomView3D.jsx',
      'components/admin/VisualRoomInspector.jsx',
      'components/admin/RoomEditor.jsx',
      'components/admin/RoomContent.jsx',
      'components/admin/FrameAssigner.jsx',
      'components/admin/RoomPropsPanel.jsx',
      'components/admin/LayoutEditor.jsx',
    ];

    it.each(task2Files)('%s không chứa bất kỳ mã hex màu cứng (#...) nào trong JSX', (relPath) => {
      const absPath = path.resolve(relPath);
      const code = readFileSync(absPath, 'utf8');

      // Tìm các chuỗi kiểu #123, #123456, #abcdef...
      const hexPattern = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
      const matches = code.match(hexPattern) || [];

      // Loại bỏ hash link / anchor id thuần tuý như '#re-piece' hay '#asg-piece' nếu có
      const colorHexes = matches.filter((m) => {
        if (m.toLowerCase() === '#re-piece' || m.toLowerCase() === '#asg-piece') return false;
        return true;
      });

      expect(colorHexes).toEqual([]);
    });
  });

  describe('buildLibraryItems (Kho ảnh chọn nhanh)', () => {
    it('giữ nguyên id gốc từ map normalizeImages (value không có .id) và sắp xếp mới nhất trước theo createdAt', () => {
      const { items: bootImages } = normalizeImages({
        items: {
          aabbccddeeff: {
            title: 'Ảnh cũ',
            createdAt: '2026-01-10T08:00:00.000Z',
            w: 1600,
            h: 1200,
          },
          '112233445566': {
            title: 'Ảnh mới nhất',
            tag: 'Sự kiện',
            author: 'Khoa CNTT',
            createdAt: '2026-05-15T10:30:00.000Z',
            w: 1600,
            h: 900,
          },
          '009988776655': {
            title: 'Ảnh giữa',
            createdAt: '2026-03-01T00:00:00.000Z',
            w: 800,
            h: 600,
          },
        },
      });

      expect(bootImages['112233445566'].id).toBeUndefined();

      const list = buildLibraryItems(bootImages, '', 10);
      expect(list.map((item) => item.id)).toEqual([
        '112233445566',
        '009988776655',
        'aabbccddeeff',
      ]);
      expect(list[0]).toMatchObject({
        id: '112233445566',
        title: 'Ảnh mới nhất',
        tag: 'Sự kiện',
        author: 'Khoa CNTT',
        w: 1600,
        h: 900,
      });
    });

    it('lọc theo title/tag/author/id an toàn không crash khi thiếu trường và tôn trọng limit', () => {
      const partialImages = {
        deadbeef0001: {},
        cafe12345678: { tag: 'VNPR Awards', author: 'Nguyễn Văn A', createdAt: '2026-06-01T00:00:00.000Z' },
        face00001111: { title: 'Phông Hội Trường UMT', createdAt: '2026-07-01T00:00:00.000Z' },
      };

      expect(buildLibraryItems(partialImages, 'cafe1234', 10).map((x) => x.id)).toEqual(['cafe12345678']);
      expect(buildLibraryItems(partialImages, 'vnpr', 10).map((x) => x.id)).toEqual(['cafe12345678']);
      expect(buildLibraryItems(partialImages, 'nguyễn văn a', 10).map((x) => x.id)).toEqual(['cafe12345678']);
      expect(buildLibraryItems(partialImages, 'hội trường', 10).map((x) => x.id)).toEqual(['face00001111']);
      expect(buildLibraryItems(partialImages, '', 2)).toHaveLength(2);
      expect(buildLibraryItems(null, 'test', 10)).toEqual([]);
    });
  });

  describe('assignFrameExhibit & removeFrameExhibit (Gán / gỡ ảnh & tự phục hồi 409)', () => {
    it('từ chối imageId rỗng, khoảng trắng hoặc undefined và không gọi saveExhibitsFn', async () => {
      const saveExhibitsFn = vi.fn();
      const getPublicFn = vi.fn();

      await expect(
        assignFrameExhibit({
          exhibitKey: 'atrium',
          frameId: 'stage-vnpr',
          imageId: undefined,
          bootExhibits: {},
          exhibitsRevision: 1,
          saveExhibitsFn,
          getPublicFn,
        }),
      ).rejects.toThrow();

      await expect(
        assignFrameExhibit({
          exhibitKey: 'atrium',
          frameId: 'stage-vnpr',
          imageId: '   ',
          bootExhibits: {},
          exhibitsRevision: 1,
          saveExhibitsFn,
          getPublicFn,
        }),
      ).rejects.toThrow();

      expect(saveExhibitsFn).not.toHaveBeenCalled();
    });

    it('lưu đúng frames[exhibitKey][frameId] với focusX, focusY và dọn mảnh rỗng', async () => {
      const saveExhibitsFn = vi.fn().mockResolvedValue({ revision: 5 });
      const getPublicFn = vi.fn();

      const res = await assignFrameExhibit({
        exhibitKey: 'atrium',
        frameId: 'stage-vnpr',
        imageId: 'a1b2c3d4e5f6',
        focusX: 0.25,
        focusY: 0.75,
        bootExhibits: { emptyPiece: {} },
        exhibitsRevision: 4,
        saveExhibitsFn,
        getPublicFn,
      });

      expect(saveExhibitsFn).toHaveBeenCalledTimes(1);
      expect(saveExhibitsFn).toHaveBeenCalledWith({
        revision: 4,
        frames: {
          atrium: {
            'stage-vnpr': { imageId: 'a1b2c3d4e5f6', focusX: 0.25, focusY: 0.75 },
          },
        },
      });
      expect(getPublicFn).not.toHaveBeenCalled();
      expect(res.revision).toBe(5);
      expect(res.frames).toEqual({
        atrium: {
          'stage-vnpr': { imageId: 'a1b2c3d4e5f6', focusX: 0.25, focusY: 0.75 },
        },
      });
    });

    it('tự phục hồi khi saveExhibitsFn ném lỗi { status: 409 } lần đầu bằng cách gọi getPublicFn() và lưu lại với revision mới', async () => {
      const conflictErr = Object.assign(new Error('Có người vừa sửa'), { status: 409 });
      const saveExhibitsFn = vi
        .fn()
        .mockRejectedValueOnce(conflictErr)
        .mockResolvedValueOnce({ revision: 9 });
      const getPublicFn = vi.fn().mockResolvedValue({
        exhibits: {
          revision: 8,
          frames: {
            atrium: { f1: { imageId: '001122334455', focusX: 0.5, focusY: 0.5 } },
            lobby1: { main: { imageId: 'ffeeddccbbaa', focusX: 0.5, focusY: 0.5 } },
          },
        },
        images: {
          revision: 3,
          items: { '001122334455': { title: 'Ảnh từ server', w: 1200, h: 800 } },
        },
      });

      const res = await assignFrameExhibit({
        exhibitKey: 'atrium',
        frameId: 'stage-vnpr',
        imageId: 'a1b2c3d4e5f6',
        focusX: 0.5,
        focusY: 0.5,
        bootExhibits: {},
        exhibitsRevision: 2,
        saveExhibitsFn,
        getPublicFn,
      });

      expect(getPublicFn).toHaveBeenCalledTimes(1);
      expect(saveExhibitsFn).toHaveBeenCalledTimes(2);
      expect(saveExhibitsFn).toHaveBeenNthCalledWith(2, {
        revision: 8,
        frames: {
          atrium: {
            f1: { imageId: '001122334455', focusX: 0.5, focusY: 0.5 },
            'stage-vnpr': { imageId: 'a1b2c3d4e5f6', focusX: 0.5, focusY: 0.5 },
          },
          lobby1: {
            main: { imageId: 'ffeeddccbbaa', focusX: 0.5, focusY: 0.5 },
          },
        },
      });
      expect(res.revision).toBe(9);
      expect(res.syncedImages).toEqual({
        '001122334455': { title: 'Ảnh từ server', w: 1200, h: 800 },
      });
    });

    it('removeFrameExhibit gỡ đúng khung và tự phục hồi khi gặp lỗi 409', async () => {
      const conflictErr = Object.assign(new Error('Conflict'), { status: 409 });
      const saveExhibitsFn = vi
        .fn()
        .mockRejectedValueOnce(conflictErr)
        .mockResolvedValueOnce({ revision: 11 });
      const getPublicFn = vi.fn().mockResolvedValue({
        exhibits: {
          revision: 10,
          frames: {
            atrium: {
              'stage-vnpr': { imageId: 'a1b2c3d4e5f6', focusX: 0.5, focusY: 0.5 },
              f2: { imageId: '112233445566', focusX: 0.5, focusY: 0.5 },
            },
          },
        },
        images: { revision: 4, items: { '112233445566': { title: 'Còn lại' } } },
      });

      const res = await removeFrameExhibit({
        exhibitKey: 'atrium',
        frameId: 'stage-vnpr',
        bootExhibits: { atrium: { 'stage-vnpr': { imageId: 'a1b2c3d4e5f6', focusX: 0.5, focusY: 0.5 } } },
        exhibitsRevision: 3,
        saveExhibitsFn,
        getPublicFn,
      });

      expect(saveExhibitsFn).toHaveBeenCalledTimes(2);
      expect(saveExhibitsFn).toHaveBeenNthCalledWith(2, {
        revision: 10,
        frames: {
          atrium: {
            f2: { imageId: '112233445566', focusX: 0.5, focusY: 0.5 },
          },
        },
      });
      expect(res.revision).toBe(11);
    });
  });

  describe('uploadAndAssignFrameImage (Tải ảnh lên & gán vào khung)', () => {
    it('truyền đủ { title, w, h } vào uploadImageFn, đọc đúng { imageId, image, revision } và gán vào frameId không tạo key "undefined"', async () => {
      const file = { name: 'phong-san-khau-2026.png' };
      const prepareImageFn = vi.fn().mockResolvedValue({
        large: 'blob-1600',
        small: 'blob-512',
        w: 1600,
        h: 900,
      });
      const serverImage = {
        title: 'phong-san-khau-2026',
        tag: '',
        caption: '',
        description: '',
        credit: '',
        achievement: '',
        author: '',
        year: '',
        link: '',
        w: 1600,
        h: 900,
        createdAt: '2026-11-17T02:30:00.000Z',
      };
      const uploadImageFn = vi.fn().mockResolvedValue({
        imageId: '998877665544',
        image: serverImage,
        revision: 12,
      });
      const saveExhibitsFn = vi.fn().mockResolvedValue({ revision: 6 });
      const getPublicFn = vi.fn();

      const res = await uploadAndAssignFrameImage({
        file,
        frameId: 'stage-vnpr',
        exhibitKey: 'atrium',
        bootImages: {
          abcdef012345: { title: 'Ảnh cũ', w: 1200, h: 800, createdAt: '2026-01-01T00:00:00.000Z' },
        },
        bootExhibits: {},
        exhibitsRevision: 5,
        prepareImageFn,
        uploadImageFn,
        saveExhibitsFn,
        getPublicFn,
      });

      expect(prepareImageFn).toHaveBeenCalledWith(file);
      expect(uploadImageFn).toHaveBeenCalledWith({
        large: 'blob-1600',
        small: 'blob-512',
        meta: { title: 'phong-san-khau-2026', w: 1600, h: 900 },
      });
      expect('undefined' in res.images).toBe(false);
      expect(res.imageId).toBe('998877665544');
      expect(res.images['998877665544']).toEqual(serverImage);
      expect(res.images.abcdef012345).toBeDefined();

      const normalized = normalizeExhibits({ revision: res.revision, frames: res.frames });
      expect(normalized.frames.atrium['stage-vnpr']).toEqual({
        imageId: '998877665544',
        focusX: 0.5,
        focusY: 0.5,
      });
    });
  });

  describe('savePopupMetadata & XSS / URL Safety', () => {
    it('chặn liên kết không bắt đầu bằng http:// hoặc https:// và không gọi updateImageFn', async () => {
      const updateImageFn = vi.fn();

      await expect(
        savePopupMetadata({
          imageId: '998877665544',
          popupForm: { title: 'A', description: '', author: '', year: '', link: 'javascript:alert(1)' },
          bootImages: {},
          updateImageFn,
        }),
      ).rejects.toThrow(/https?:\/\//i);

      await expect(
        savePopupMetadata({
          imageId: '998877665544',
          popupForm: { title: 'A', description: '', author: '', year: '', link: 'umt.edu.vn/khong-co-scheme' },
          bootImages: {},
          updateImageFn,
        }),
      ).rejects.toThrow(/https?:\/\//i);

      expect(updateImageFn).not.toHaveBeenCalled();
    });

    it('cho phép liên kết https:// hợp lệ (hoặc rỗng) và cập nhật bootImages[imageId] từ kết quả chuẩn hoá { image } của updateImage', async () => {
      const normalizedFromServer = {
        title: 'Tác phẩm mới',
        tag: 'Đồ án',
        caption: '',
        description: 'Mô tả chuẩn',
        credit: '',
        achievement: '',
        author: 'SV UMT',
        year: '2026',
        link: 'https://umt.edu.vn/du-an',
        w: 1600,
        h: 900,
        createdAt: '2026-11-17T02:30:00.000Z',
      };
      const updateImageFn = vi.fn().mockResolvedValue({ image: normalizedFromServer, revision: 15 });

      const nextImages = await savePopupMetadata({
        imageId: '998877665544',
        popupForm: {
          title: 'Tác phẩm mới',
          description: 'Mô tả chuẩn',
          author: 'SV UMT',
          year: '2026',
          link: '  https://umt.edu.vn/du-an  ',
        },
        bootImages: {
          '998877665544': { title: 'Cũ', tag: 'Đồ án', w: 1600, h: 900 },
        },
        updateImageFn,
      });

      expect(updateImageFn).toHaveBeenCalledWith('998877665544', {
        title: 'Tác phẩm mới',
        description: 'Mô tả chuẩn',
        author: 'SV UMT',
        year: '2026',
        link: 'https://umt.edu.vn/du-an',
      });
      expect(nextImages['998877665544']).toEqual(normalizedFromServer);
    });

    it('VisualRoomInspector.jsx mã hoá encodeURIComponent cho đường dẫn /uploads/...-512.webp và có ô nhập Liên kết Popup', () => {
      const code = readFileSync(path.resolve('components/admin/VisualRoomInspector.jsx'), 'utf8');
      expect(code).not.toMatch(/\/uploads\/\$\{(?!encodeURIComponent\()/);
      expect(code).toContain('encodeURIComponent(');
      expect(code).toContain('Liên kết (https://...)');
    });
  });

  describe('Hide 3D Text-Editing Clutter in /admin (Image-Only Surface Replacement)', () => {
    it('VisualRoomInspector.jsx bỏ hoàn toàn khối sửa chữ 3D (Sửa chữ trên bảng 3D này / selZone?.textKeys) và cập nhật hướng dẫn', () => {
      const code = readFileSync(path.resolve('components/admin/VisualRoomInspector.jsx'), 'utf8');
      expect(code).not.toContain('Sửa chữ trên bảng 3D này');
      expect(code).not.toContain('selZone?.textKeys');
      expect(code).not.toMatch(/\b(?:resetText|setText|textView)\b/);
      expect(code).toContain(
        '💡 Bấm trực tiếp vào bất kỳ phông sân khấu, màn hình, bảng hiệu, standee, khung tranh hoặc quả cầu điểm thông tin trong 3D để tải ảnh thay thế ngay.',
      );
    });

    it('RoomEditor.jsx đổi nhãn tab content thành "Điểm thông tin 3D" và truyền showTexts={isWebdriver} cho RoomContent', () => {
      const code = readFileSync(path.resolve('components/admin/RoomEditor.jsx'), 'utf8');
      expect(code).not.toContain('Tất cả chữ & Điểm thông tin');
      expect(code).toContain("['content', 'Điểm thông tin 3D']");
      expect(code).toContain('showTexts={isWebdriver}');
    });

    it('RoomContent.jsx mặc định showTexts = false ẩn mục rc-texts-h, và bật lại khi showTexts = true', () => {
      const code = readFileSync(path.resolve('components/admin/RoomContent.jsx'), 'utf8');
      expect(code).toMatch(/showTexts\s*=\s*false/);
      expect(code).toMatch(/\{showTexts\s*&&\s*\(\s*<section[^>]*aria-labelledby="rc-texts-h"/);

      const sampleBase = {
        id: 'r1',
        size: { w: 10, d: 8, h: 3 },
        doors: [],
        frames: [],
        points: [{ id: 'p1', title: 'Điểm A', desc: 'Mô tả A', x: 0, z: 0 }],
        texts: { 'board.title': { label: 'Tiêu đề bảng', default: 'UMT', maxLength: 30 } },
      };
      const edit = editFromMeta(sampleBase);

      const htmlHidden = renderToStaticMarkup(
        React.createElement(RoomContent, {
          base: sampleBase,
          edit,
          isShell: false,
          ver: 'r1:0',
          selectedPoint: null,
          onSelectPoint: () => {},
          onChange: () => {},
          onReset: () => {},
        }),
      );
      expect(htmlHidden).not.toContain('rc-texts-h');
      expect(htmlHidden).toContain(
        'Sửa tiêu đề, mô tả, vị trí hoặc ẩn/hiện các điểm thông tin 3D trong phòng; xem trước 3D bên phải cập nhật ngay. Bấm Lưu nháp rồi Xuất bản như các chỉnh sửa khác.',
      );

      const htmlShown = renderToStaticMarkup(
        React.createElement(RoomContent, {
          base: sampleBase,
          edit,
          isShell: false,
          ver: 'r1:0',
          selectedPoint: null,
          onSelectPoint: () => {},
          onChange: () => {},
          onReset: () => {},
          showTexts: true,
        }),
      );
      expect(htmlShown).toContain('rc-texts-h');
      expect(htmlShown).toContain('Tiêu đề bảng');
    });
  });

  describe('Spatial Customization UI Contracts (Upgrade B — Task 6)', () => {
    it('RoomEditor.jsx hỗ trợ nút Mở thông (Phá tường) với kind: "open"', () => {
      const code = readFileSync(path.resolve('components/admin/RoomEditor.jsx'), 'utf8');
      expect(code).toContain('Mở thông (Phá tường)');
      expect(code).toContain("kind: 'open'");
    });

    it('VisualRoomInspector.jsx có điều khiển tường nhanh (visual-wall-), kích thước sàn phòng (W × D) và nút thêm nhanh khối 3D', () => {
      const code = readFileSync(path.resolve('components/admin/VisualRoomInspector.jsx'), 'utf8');
      expect(code).toContain('visual-wall-');
      expect(code).toContain('setRoomSize');
      expect(code).toContain('block-box');
      expect(code).toContain('block-arch');
    });

    it('LayoutEditor.jsx truyền onResizeRoom, trích baseColliders thật và có phần Kích thước sàn phòng', () => {
      const code = readFileSync(path.resolve('components/admin/LayoutEditor.jsx'), 'utf8');
      expect(code).toContain('onResizeRoom');
      expect(code).toContain('Kích thước sàn phòng');
      expect(code).toContain('baseColliders');
      expect(code).toContain('instantiatePiece');
      expect(code).toContain('disposeGroup');
      expect(code).not.toContain('minSafeRoomSize(selBaseMeta, []');
      expect(code).not.toMatch(/setRoomSize\(\s*selBaseMeta\s*,\s*selRoomEdit\s*,\s*[^)]*,\s*\[\s*\]\s*\)/);
    });
  });
});
