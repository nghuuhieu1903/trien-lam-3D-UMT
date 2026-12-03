# UMT Virtual Tour — Tham quan Ảo 3D Đa Tầng & Panorama 360°

Website triển lãm & tham quan ảo 3D đa tầng (**Tầng 1, Tầng 2 – Phòng Vinh Danh, Lầu 3 – Thư viện & Phòng Lab, Lầu 9 – Hội trường**) của Trường Đại học Quản lý và Công nghệ TP.HCM (UMT), xây dựng trên **Next.js 15 + React 19 + Vanilla Three.js + Tailwind CSS + GSAP**.

## Chạy nhanh

```bash
npm install
npm run dev                 # Server dev tại http://localhost:3011 (.next-dev)
npm run build && npm start  # Bản production (.next)
```

### Kiểm thử cô lập (không ảnh hưởng server live cổng 3011 hay `storage/`)

```bash
npm test                    # Chạy toàn bộ unit & room contract tests (Vitest)
npm run dev:test            # Chạy server test tại cổng 3130 (.next-test)
```

## Tính năng chính

1. **Không gian 3D Đa Tầng (`/`):**
   - 4 tầng kiến trúc (`public/floors/{1,2,3,9}/shell.js`) + 11 phòng trưng bày/học thuật (`public/rooms/*.js`) + thang máy chuyển tầng và kiến trúc ngoại thất 9 tầng.
   - Hỗ trợ góc nhìn thứ ba & thứ nhất (`V`), bảng thông số (`F`), click sàn di chuyển, `W A S D` / mũi tên đi lại, phím `E` mở khung tranh/điểm tham quan, phím `M` mở sa bàn.
2. **Trình xem Panorama 360°:** Chuyển mượt giữa không gian 3D và ảnh 360° (`public/panos/`) qua hotspot định hướng.
3. **Hệ thống Quản trị CMS (`/admin`):**
   - Quản lý thư viện ảnh (upload WebP 1600px / 512px), gán tranh vào khung, chỉnh sửa bố cục tầng, tuỳ biến cửa/tường/nội dung/vật thể phòng, cài đặt Tour 360° và sao lưu/khôi phục (`storage/data/backups`).
4. **Quy trình 2 chiều Unity Bridge (`/unity-bridge` & `unity/Editor/UmtRoomBridge.cs`):**
   - Xuất/nhập `.glb` từng phòng, vỏ tầng và kiến trúc ngoài giữa web Three.js và Unity.

## Hệ thống Design Tokens

Mọi màu sắc và bo góc giao diện quản lý tập trung tại `design/tokens.json`:

```bash
npm run tokens              # Sinh lại app/tokens.css sau khi chỉnh design/tokens.json
```

Đọc token trong JavaScript (Three.js) qua `lib/tokens.js`.

## Cấu trúc dữ liệu & Tối ưu vận hành Web

- **Dữ liệu JSON (`storage/data/` & `storage-seed/data/`):** Lưu nguyên tử (`lib/server/store.js`) kèm cache theo `stat` (`mtime`/`size`), sao lưu tự động tối đa 10 bản, và ghi JSON nén cho dữ liệu truy cập/tương tác (`analytics.json`, `engagement.json`).
- **Tối ưu truyền tải:**
  - `/data/*.json`: hỗ trợ `ETag` + `304 Not Modified` (`Cache-Control: public, max-age=60`), phía client deduplicate request đồng thời và có timeout fallback an toàn (`lib/data/client.js`).
  - `/uploads/assets/*`: truyền dạng stream kèm hỗ trợ `HTTP 206 Partial Content` (`Range`) và `Cache-Control: immutable`.
  - `/textures/*`, `/panos/*`, `/models/*`: cấu hình `Cache-Control` chuẩn trong `next.config.mjs`.
