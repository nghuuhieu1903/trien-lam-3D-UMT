# Tiếp tục dự án Tour UMT nhiều tầng

## Cách tiếp tục

Mở Claude Code trong thư mục `Trienlam test`, rồi dán câu sau:

> Đọc `docs/superpowers/TIEP-TUC.md` rồi làm tiếp kế hoạch tour UMT từ task chưa xong.

## Đang dừng ở đâu

**Đã xong và được duyệt:** Task 1, 2, 3, 3A, 4–15. **Làm tiếp từ Task 16** (tầng 2 Phòng Vinh Danh, khung tầng 3 và 9).

**Việc phải nhớ khi làm tiếp** (chi tiết trong sổ theo dõi):
- **Task 16:** smoke `elevator` hiện dùng khung tầng giả (trong `tests/fixtures/`) cho tầng 2, 3, 9 khi chưa có file thật. Task 16 phải thêm vào smoke này bước kiểm tra thấy `libhall`, `winlab`, `imac`, `studio` ở lầu 3 và `auditorium` ở lầu 9. Xem dòng `Task 15: Ruling (pre-dispatch)`.
- Cabin thang máy thật nằm trong `lib/world/elevator.js`, cao 3 m, cửa 1,8 × 2,6 m. Hộp thang máy tạm của tầng 1 đã bỏ khỏi `shell.js`.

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
