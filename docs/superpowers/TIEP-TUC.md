# Tiếp tục dự án Tour UMT nhiều tầng

## Cách tiếp tục

Mở Claude Code trong thư mục `Trienlam test`, rồi dán câu sau:

> Đọc `docs/superpowers/TIEP-TUC.md` rồi làm tiếp kế hoạch tour UMT từ task chưa xong.

## Đang dừng ở đâu

**Đã xong và được duyệt:** Task 1, 2, 3, 3A, 4, 5, 6, 7, 8, 9, 10. **Làm tiếp từ Task 11** (trang admin: đăng nhập, kho ảnh).

**Làm trước Task 11** (2 việc còn nợ từ Task 10, xem dòng `PRIORITY` trong sổ theo dõi):
1. `PUT /api/layout/draft` phải kiểm tra id phòng và id khung tầng theo `^[A-Za-z0-9_-]+$`.
2. Xuất bản phải ghi an toàn cả 2 file `site` và `layout`, và phát hiện bản nháp đã cũ.

Việc phải nhớ ở Task 15: đổi tầng đang dùng lại toạ độ đã lưu của tầng cũ (ghi trong sổ, phần `Task 7: minor`).

## Dành cho Claude: đọc theo thứ tự này

1. **Sổ theo dõi:** `docs/superpowers/plans/2026-11-05-umt-tour-da-tang.progress.md`. Sổ ghi task nào đã xong, các phán quyết (`Ruling:`) và việc nhỏ còn nợ (`minor (deferred)`).
   Task có dòng `Task <N>: complete` là đã xong, **không làm lại**.
2. **Kế hoạch:** `docs/superpowers/plans/2026-11-05-umt-tour-da-tang.md`.
3. **Thiết kế:** `docs/superpowers/specs/2026-11-05-umt-tour-da-tang-design.md`. **Mục 10 thay thế các chỗ mâu thuẫn ở trên nó.**
4. **Giao diện:** `DESIGN.md`.

**Cách làm tiếp:**
- Đang làm theo skill `superpowers:subagent-driven-development`: mỗi task một agent mới, một agent khác kiểm tra, rồi mới sang task sau.
- Nhánh git: `feat/tour-da-tang`. Nhánh `main` chỉ có bản chụp code cũ.
- Thư mục làm việc của skill là `.superpowers/sdd/2026-11-05-umt-tour-da-tang/`, git không theo dõi. Nếu thư mục này còn, sổ `progress.md` trong đó là bản chính. Nếu mất, chép bản trong `docs/` vào đó và chạy tiếp.
- Trước khi làm, chạy `git status`, `git log --oneline -5` và `npm test` để biết trạng thái thật. Sau một tháng có thể code đã được sửa tay.
- Chạy thử trên cổng 3130. Cổng 3011 để người dùng dùng.

## Lưu ý cho người dùng

- **Không chạy `git clean -fdx`:** lệnh này xoá thư mục làm việc của skill và `node_modules`.
- **Sao lưu:** code chỉ nằm trên máy này, chưa đẩy lên GitHub. Nếu cài lại máy thì sao lưu cả thư mục `Trienlam test`.
- **Nếu `node_modules` bị mất:** chạy `npm install`.
- **Việc cần chuẩn bị trong thời gian nghỉ:**
  - Sa bàn của lầu 3 và lầu 9, nếu muốn thay khung tạm.
  - Quyết định loại hosting (PHP/cPanel hay VPS/Node).
  - Model cho Sảnh UMT+ Shop, nếu muốn có phòng thật thay hộp giữ chỗ.
  - Kiểm tra vị trí thang máy tầng 1 ("bên trái Phòng Tuyển sinh" đang hiểu là phía Tây trên sa bàn).
