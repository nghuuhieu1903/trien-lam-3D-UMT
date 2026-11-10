// Xuất bản bản nháp: ghi layout.json rồi site.json, lỗi giữa chừng thì trả layout về như cũ.
import { normalizeLayout, normalizeSite } from '../data/schema.js';
import { ConflictError, HttpError } from './store.js';

// Giữ khoá của bản nháp suốt quá trình. Các lần ghi bên trong chỉ lấy khoá của layout và site, lần lượt từng khoá,
// nên không thể kẹt nhau.
export function publishDraft(store, { revision } = {}) {
  return store.withLock('layout.draft', async () => {
    const draft = await store.readJson('layout.draft');
    if (!draft) throw new HttpError(400, 'Chưa có bản nháp');
    if (revision !== undefined && revision !== draft.revision) throw new ConflictError();

    // Không có bản cũ thì không thể hoàn tác, nên dừng trước khi ghi.
    const previous = await store.readJson('layout');
    if (!previous) throw new HttpError(500, 'Không đọc được bố cục đang xuất bản');

    const layout = await store.writeJson('layout', normalizeLayout(draft.layout));
    let site;
    try {
      site = await store.writeJson('site', normalizeSite(draft.site));
    } catch (e) {
      console.error(e);
      try {
        // Ghi qua writeJson nên revision vẫn tăng; nội dung trở về bản cũ.
        await store.writeJson('layout', previous);
      } catch (restoreError) {
        console.error(restoreError);
        throw new HttpError(500, 'Xuất bản lỗi và không khôi phục được bố cục cũ');
      }
      throw new HttpError(500, 'Xuất bản không thành công, bố cục được giữ như cũ');
    }
    return { siteRevision: site.revision, layoutRevision: layout.revision };
  });
}
