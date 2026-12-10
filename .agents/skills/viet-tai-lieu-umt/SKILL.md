---
name: viet-tai-lieu-umt
description: "Soạn tài liệu Word (.docx) theo đúng chuẩn văn bản hướng dẫn của Trường Đại học UMT. Dùng khi cần viết tài liệu hướng dẫn, quy trình, tài liệu nội bộ UMT theo form mẫu."
---

# Viết tài liệu theo chuẩn UMT

Tạo file Word (`.docx`) đúng chuẩn trình bày tài liệu hướng dẫn nội bộ của Trường Đại học Quản lý và Công nghệ TP.HCM (UMT).

## Quy trình làm việc

1. **Duyệt nội dung trước.** Người dùng gửi hoặc duyệt nội dung (các mục, các bước, ảnh minh hoạ) TRƯỚC. Không tự bịa nội dung kỹ thuật. Thiếu thông tin quản lý (mã tài liệu, phiên bản, người biên soạn/phê duyệt, ngày duyệt) thì hỏi một lần, chưa có thì để trống — header vẫn in nhãn.
2. **Lập file `content.json`** theo cấu trúc bên dưới (lưu tạm vào thư mục scratch hoặc thư mục làm việc của dự án).
3. **Chạy công cụ dựng tài liệu có sẵn trong skill** (logo UMT đã đóng gói sẵn tại `assets/umt_logo.png`):
   ```powershell
   python "<đường-dẫn-skill>/scripts/build_umt_doc.py" content.json "<Tên tài liệu>.docx"
   ```
   *(Yêu cầu Python đã cài `python-docx`: `python -m pip install python-docx`).*
4. **Kiểm tra đầu ra:** Xác nhận file `.docx` được tạo thành công (nếu máy có cài LibreOffice `soffice` + `pdftoppm`, xuất PDF/PNG để kiểm tra trực quan từng trang).
5. **Bàn giao file:** Lưu file `.docx` vào đúng thư mục dự án hoặc đường dẫn người dùng yêu cầu và gửi link file để mở ngay.

## Chuẩn trình bày (bắt buộc giữ nguyên)

- Khổ **A4 dọc**, lề trái `3.05cm`, lề phải `1.47cm`, trên/dưới `1.78cm`. Font **Times New Roman 12pt**, giãn dòng đơn, các dòng sát nhau (`space_after = 0`).
- **Header** (mọi trang): bảng `3 cột × 5 hàng`, viền đầy đủ —
  - Cột 1 gộp hàng 1–3 chứa **logo UMT** (rộng `2.75cm`), hàng 4–5 để trống;
  - Cột 2 gộp hàng 1–3 `"TRƯỜNG ĐẠI HỌC QUẢN LÝ & CÔNG NGHỆ TP.HCM"` (đậm, canh giữa), gộp hàng 4–5 là tên tài liệu viết hoa (đậm, canh giữa);
  - Cột 3 lần lượt `Mã tài liệu` / `Phiên bản số` / `Biên soạn` / `Phê duyệt` / `Ngày duyệt` (canh trái).
- **Footer**: `"Trang N"` canh phải (trường `PAGE` tự động).
- **Không có trang bìa** ở dạng mặc định. Tài liệu mở đầu ngay bằng **tiêu đề**: các dòng trong `meta.tieu_de`, in đậm `16pt`, canh giữa.
- **Mục lớn** đánh số La Mã `I.`, `II.`, ... in đậm, tự động đánh số.
- **Bước** viết `B1:`, `B2:`, ... in đậm, sát lề trái.
- **Danh sách cấp 1**: `1.`, `2.`, `3.` (thụt `1.25cm`) — tự đánh số, reset ở mỗi mục/bước.
- **Danh sách cấp 2**: gạch đầu dòng `-` (thụt `1.9cm`).
- **Lưu ý**: nhãn `"Lưu ý:"` đậm, phần còn lại in nghiêng.
- **Ảnh**: canh giữa, rộng `15.6cm`, ngay dưới là chú thích `HÌNH n` in đậm canh giữa (tự đánh số). Trong câu văn tham chiếu ảnh viết `(Hình n)` in nghiêng.
- **Tên thành phần giao diện / trạng thái tô màu** để dễ nhận biết: `xanh` (xanh dương) cho tên màn hình, nút, đường link; `cam` cho trạng thái chờ/chưa xử lý; `luc` cho trạng thái thành công; `do` cho lỗi/xung đột; `tim` cho nhấn mạnh phụ.
- Không dùng emoji, không dùng cú pháp markdown thô trong nội dung tài liệu.

## Cấu trúc `content.json`

```json
{
  "meta": {
    "ten_tai_lieu_header": "TÀI LIỆU HƯỚNG DẪN SỬ DỤNG SIS",
    "tieu_de": [
      "TÀI LIỆU HƯỚNG DẪN SỬ DỤNG",
      "CHỨC NĂNG MY CLASS REGISTRATIONS CHO SINH VIÊN"
    ],
    "ten_truong": "TRƯỜNG ĐẠI HỌC QUẢN LÝ & CÔNG NGHỆ TP.HCM",
    "ma_tai_lieu": "",
    "phien_ban": "",
    "bien_soan": "Nguyễn Hữu Hiếu",
    "phe_duyet": "",
    "ngay_duyet": ""
  },
  "blocks": [
    {"type": "heading", "text": "Đăng nhập vào hệ thống SIS"},
    {"type": "text",    "text": "Đoạn văn thường, không đánh số."},
    {"type": "step",    "so": "1", "text": "Chọn học phần"},
    {"type": "num",     "text": "Mục đánh số 1. 2. 3."},
    {"type": "dash",    "text": "Mục con gạch đầu dòng."},
    {"type": "note",    "text": "Nội dung lưu ý."},
    {"type": "image",   "path": "anh/hinh1.png", "width_cm": 15.6},
    {"type": "table",   "headers": ["Cột 1", "Cột 2"], "rows": [["a", "b"]]},
    {"type": "blank"},
    {"type": "pagebreak"}
  ]
}
```

### Định dạng chữ trong dòng (`runs`)

Thay `"text"` bằng `"runs"` khi cần tô màu / in đậm / in nghiêng / gạch chân một phần:

```json
{
  "type": "dash",
  "runs": [
    {"t": "Unenroll", "color": "cam"},
    {"t": ": học phần chưa đăng ký"}
  ]
}
```

Khoá của `run`: `t` (chữ), `b` (đậm), `i` (nghiêng), `u` (gạch chân), `color` — dùng tên `xanh` / `cam` / `luc` / `do` / `tim` hoặc mã hex `"0070C0"`.

### Ghi chú quan trọng

- `heading`, `num`, `image` **tự đánh số**; không tự gõ `I.`, `1.`, `HÌNH 2` vào `text`.
- `num` reset về `1` mỗi khi gặp `heading` hoặc `step`.
- `step` tự tăng nếu không truyền `so`.
- Muốn chú thích ảnh khác mặc định thì truyền `"caption"`; truyền `""` để bỏ chú thích.
- Nếu người dùng yêu cầu **có trang bìa** (bảng ký duyệt + bảng theo dõi sửa đổi như bộ tài liệu quy trình chuẩn), đặt `meta.co_trang_bia = true` và bổ sung `meta.ten_tai_lieu`, `meta.ky_duyet`, `meta.sua_doi`. Trên trang bìa, dòng tiêu đề đầu tiên luôn là **TÊN TRƯỜNG đầy đủ** (`"TRƯỜNG ĐẠI HỌC QUẢN LÝ & CÔNG NGHỆ TP.HCM"`, `16pt` đậm, canh giữa) — không dùng dạng viết tắt `"ĐẠI HỌC UMT"`.
