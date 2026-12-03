// Mục "Nội dung" của màn "Sửa phòng": sửa chữ điểm thông tin (tiêu đề, nhãn, mô tả, thông số, ẩn) và chữ vẽ trong phòng,
// lưu tối thiểu vào layout.roomOverrides[id].points / .texts, về mặc định từng mục, kiểm tra trực tiếp.
import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece } from '../../lib/rooms/loader.js';
import {
  addCustomPoint, allPointsView, editFromMeta, editMeta, movePoint, overrideFromEdit, removeCustomPoint,
  validateEdit, setPoint, resetPoint, pointView, setText, resetText, textView, contentCounts,
} from '../../lib/admin/roomEdit.js';
import { effectiveMeta } from '../../lib/rooms/loader.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

const base = {
  id: 'r', name: 'Phòng thử', size: { w: 10, d: 8, h: 3 },
  doors: [{ id: 'main', wall: 'S', offset: 0, width: 2, height: 2.6 }],
  frames: [{ id: 'a', wall: 'N', offset: -2, y: 1.6, w: 1, h: 0.8 }],
  spawn: { x: 0, z: 0, facing: 'N' },
  points: [
    { id: 'p1', title: 'Bàn tư vấn', tag: 'Khu tư vấn', desc: 'Mô tả', specs: [{ label: 'Quà', value: 'Gấu' }, { label: 'Số', value: 3 }], x: 1, y: 1.3, z: 1 },
    { id: 'p2', title: 'Cây gấu', desc: 'Cây', x: -1, z: 1 },
  ],
  texts: {
    'board.title': { label: 'Tiêu đề bảng', default: 'HÀNH TRÌNH', maxLength: 30 },
    'board.note': { label: 'Ghi chú', default: 'a\nb', multiline: true },
  },
};
const fresh = () => editFromMeta(base);

describe('editFromMeta – nội dung', () => {
  it('bản sửa mới không có nội dung đã sửa; lấy lại nội dung từ chỉnh sửa đã lưu', () => {
    expect(fresh().points).toEqual({});
    expect(fresh().texts).toEqual({});
    const ov = { texts: { 'board.title': 'MỚI' }, points: { p2: { hidden: true } } };
    const e = editFromMeta(effectiveMeta(base, ov), ov);
    expect(e.texts).toEqual({ 'board.title': 'MỚI' });
    expect(e.points).toEqual({ p2: { hidden: true } });
    expect(overrideFromEdit(base, e)).toEqual(ov);
  });
});

describe('điểm thông tin', () => {
  it('sửa tiêu đề → chỉ lưu trường đã khác; trùng mặc định thì bỏ; rỗng = dùng mặc định', () => {
    let e = setPoint(base, fresh(), 'p1', { title: 'Bàn tư vấn 2027' });
    expect(overrideFromEdit(base, e)).toEqual({ points: { p1: { title: 'Bàn tư vấn 2027' } } });
    e = setPoint(base, e, 'p1', { title: '  Bàn tư vấn ' });
    expect(overrideFromEdit(base, e)).toEqual({});
    e = setPoint(base, e, 'p1', { title: '' });
    expect(overrideFromEdit(base, e)).toEqual({});
    expect(pointView(base, e, 'p1').title).toBe('Bàn tư vấn');
  });

  it('nhãn, mô tả nhiều dòng, thông số (thêm / xoá dòng), ẩn điểm', () => {
    let e = setPoint(base, fresh(), 'p1', { tag: 'Khu mới', desc: 'Dòng 1\nDòng 2', specs: [{ label: 'Quà', value: 'Balo' }] });
    e = setPoint(base, e, 'p2', { hidden: true });
    expect(overrideFromEdit(base, e)).toEqual({
      points: { p1: { tag: 'Khu mới', desc: 'Dòng 1\nDòng 2', specs: [{ label: 'Quà', value: 'Balo' }] }, p2: { hidden: true } },
    });
    // thông số y như mặc định (số 3 so như chuỗi "3") thì không lưu
    e = setPoint(base, e, 'p1', { specs: [{ label: 'Quà', value: 'Gấu' }, { label: 'Số', value: '3' }] });
    expect(overrideFromEdit(base, e).points.p1.specs).toBeUndefined();
    e = setPoint(base, e, 'p2', { hidden: false });
    expect(overrideFromEdit(base, e).points.p2).toBeUndefined();
  });

  it('pointView: chữ đang hiệu lực + đã sửa chưa; resetPoint về mặc định', () => {
    let e = setPoint(base, fresh(), 'p1', { title: 'X', hidden: true });
    expect(pointView(base, e, 'p1')).toMatchObject({ id: 'p1', title: 'X', tag: 'Khu tư vấn', hidden: true, edited: true });
    expect(pointView(base, e, 'p2')).toMatchObject({ title: 'Cây gấu', tag: '', specs: [], hidden: false, edited: false });
    e = resetPoint(e, 'p1');
    expect(e.points).toEqual({});
  });

  it('meta xem thử: điểm đã sửa, điểm ẩn biến mất', () => {
    const e = setPoint(base, setPoint(base, fresh(), 'p1', { title: 'X' }), 'p2', { hidden: true });
    expect(editMeta(base, e).points.map((p) => [p.id, p.title])).toEqual([['p1', 'X']]);
  });
});

describe('chữ vẽ', () => {
  it('sửa chữ → lưu theo khoá; trùng mặc định thì bỏ; resetText', () => {
    let e = setText(base, fresh(), 'board.title', 'MÙA TUYỂN SINH 2027');
    expect(overrideFromEdit(base, e)).toEqual({ texts: { 'board.title': 'MÙA TUYỂN SINH 2027' } });
    expect(textView(base, e, 'board.title')).toEqual({ key: 'board.title', label: 'Tiêu đề bảng', value: 'MÙA TUYỂN SINH 2027', default: 'HÀNH TRÌNH', multiline: false, maxLength: 30, edited: true });
    expect(editMeta(base, e).texts['board.title'].value).toBe('MÙA TUYỂN SINH 2027');
    e = setText(base, e, 'board.title', ' HÀNH TRÌNH ');
    expect(overrideFromEdit(base, e)).toEqual({});
    e = resetText(setText(base, e, 'board.note', 'x\ny'), 'board.note');
    expect(e.texts).toEqual({});
  });

  it('chữ rỗng được lưu (xoá chữ trên bảng)', () => {
    expect(overrideFromEdit(base, setText(base, fresh(), 'board.title', ''))).toEqual({ texts: { 'board.title': '' } });
  });

  it('khoá / điểm không còn trong file phòng bị bỏ khi lưu', () => {
    const e = { ...fresh(), points: { gone: { title: 'x' } }, texts: { gone: 'y' } };
    expect(overrideFromEdit(base, e)).toEqual({});
  });

  it('contentCounts: số mục đã sửa', () => {
    const e = setText(base, setPoint(base, fresh(), 'p1', { title: 'X' }), 'board.title', 'Y');
    expect(contentCounts(base, e)).toEqual({ points: 2, texts: 2, editedPoints: 1, editedTexts: 1, hiddenPoints: 0 });
  });
});

describe('validateEdit – nội dung', () => {
  it('nội dung hợp lệ không lỗi; quá giới hạn thì báo lỗi (chặn lưu)', () => {
    const ok = setText(base, setPoint(base, fresh(), 'p1', { title: 'X', desc: 'Y' }), 'board.title', 'Z');
    expect(validateEdit({ base, edit: ok }).errors).toEqual([]);
    const tooLong = setPoint(base, fresh(), 'p1', { title: 'x'.repeat(121) });
    expect(validateEdit({ base, edit: tooLong }).errors.join(' ')).toContain('quá 120 ký tự');
  });

  it('phòng thật: sửa và ẩn điểm của admissions, sửa chữ vòng quay – không lỗi', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'admissions.js'), { expectedId: 'admissions' });
    let e = setPoint(piece.meta, editFromMeta(piece.meta), 'adm-consult-table', { title: 'Bàn tư vấn tuyển sinh 2027' });
    e = setPoint(piece.meta, e, 'adm-bear-tree', { hidden: true });
    e = setText(piece.meta, e, 'wheel.1', 'GẤU 2027');
    const v = validateEdit({ base: piece.meta, edit: e });
    expect(v.errors).toEqual([]);
    expect(v.meta.points.find((p) => p.id === 'adm-bear-tree')).toBeUndefined();
    expect(v.meta.texts['wheel.1'].value).toBe('GẤU 2027');
  });
});

describe('customPoints & movePoint', () => {
  it('thêm, sửa, dời và xoá điểm thông tin động', () => {
    const added = addCustomPoint(base, fresh(), { x: 1.23, z: -0.98 });
    expect(added.id).toBe('diem1');
    let e = setPoint(base, added.edit, 'diem1', { title: 'Góc check-in', desc: 'Chụp ảnh lưu niệm' });
    e = movePoint(base, e, 'diem1', { x: 2.02, y: 1.54, z: 1.11 });
    expect(pointView(base, e, 'diem1')).toMatchObject({
      id: 'diem1',
      title: 'Góc check-in',
      x: 2,
      y: 1.55,
      z: 1.1,
      isCustom: true,
    });
    const ov = overrideFromEdit(base, e);
    expect(ov.customPoints).toHaveLength(1);
    expect(editMeta(base, e).points.some((p) => p.id === 'diem1')).toBe(true);
    expect(validateEdit({ base, edit: e }).errors).toEqual([]);
    expect(allPointsView(base, e).map((p) => p.id)).toEqual(['p1', 'p2', 'diem1']);

    // dời điểm gốc và kẹp trong lòng phòng
    e = movePoint(base, e, 'p1', { x: 99, z: -99 });
    expect(overrideFromEdit(base, e).points.p1).toMatchObject({ x: 4.8, z: -3.8 });

    // xoá điểm tự thêm
    const removed = removeCustomPoint(e, 'diem1');
    expect(overrideFromEdit(base, removed).customPoints).toBeUndefined();
  });
});
