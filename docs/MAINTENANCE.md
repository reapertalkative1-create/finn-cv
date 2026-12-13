# FINNIE — Sơ đồ bảo trì mã nguồn

## Trang và module
- `public/index.html`: tạo CV. `public/js/app.js`: điều phối biểu mẫu, bản nháp, xuất ảnh.
- `public/admin.html`: kho hồ sơ. `public/js/admin-edit.js`: sửa CV, xem trước, lưu và khôi phục.
- `public/js/multiselect.js`: bộ chọn ngoại ngữ dùng chung. Hai trang truyền ID, icon và hành vi riêng; không sao chép logic chọn/xóa.
- `public/js/text-format.js`, `calendar.js`, `portrait-editor.js`: nhập liệu, ngày tháng, chỉnh ảnh.
- `public/js/image-export.js`, `christmas-original.js`: dựng ảnh CV; không liên quan đến chuyển động header.
- `public/js/cv-theme.js`: đọc mẫu CV đang dùng. `christmas-motion.js`: quản lý trạng thái chuyển động toàn trang.
- `public/js/noel-layers.js` + `public/css/noel-layers.css`: nền Noel toàn trang.
- `public/assets/noel-header/`: manifest, 103 SVG gốc, `integrate.css`, hai tệp HTML SVG đã ghép sẵn. 3 hình nút lưu trong asset, không vẽ đè nút HTML thật. Chạy `npm run header:build` sau khi sửa SVG/manifest.
- `public/index.html`: chỉ chứa header mới với 2 vị trí chèn SVG. `src/header-page.mjs` chèn SVG trước khi Worker trả HTML. Không còn boot script, timeout hoặc loader header ở trình duyệt. Header giữ nguyên độc lập với mẫu CV; nút hiệu ứng điều khiển header và nền Noel (nếu đang chọn mẫu Noel).

## Backend
- `src/worker.mjs`: router API, lưu hồ sơ, R2/Drive, lịch sử chỉnh sửa.
- `src/security.mjs`: xác thực và bảo mật. `src/cv-model.mjs`: kiểm tra model.
- `src/cv-theme.mjs`: cấu hình mẫu. `src/christmas-asset.mjs`: phục vụ ảnh mẫu gốc.
- `scripts/bridge-server.mjs` và các module bridge: Connector Telegram/Gmail.
- `migrations/`: schema D1. Không sửa migration đã chạy; thêm migration mới nếu cần.
- `wrangler.toml`, `local/wrangler.toml`: môi trường triển khai và local; không đưa khóa bí mật vào Git.

## Quy trình sửa
1. Xác định module theo chức năng, sửa đúng một nơi.
2. Giữ các ID HTML và API hiện tại; thêm tham số riêng nếu hai trang cần hành vi khác nhau.
3. Tăng query `rev` của CSS/JS bị thay đổi trong các trang dùng module đó.
4. Chạy `npm test`, sau đó chạy local và thử F5, PC/mobile, tạo CV, sửa hồ sơ, xuất ảnh che thông tin.
5. Chỉ deploy sau khi kiểm thử; lưu commit trước khi thay đổi.

## Phạm vi review
Đã rà cây thư mục, các trang HTML, module giao diện chính, phần header, theme và cấu trúc router backend. Ưu tiên tách bộ chọn trùng lặp và header. Chưa tách `worker.mjs` hay viết lại `app.js` toàn bộ: cần bộ kiểm thử đầy đủ với D1/R2 và trình duyệt trước khi đổi kiến trúc lớn. Giữ nguyên asset gốc, dữ liệu tỉnh thành, migration và tài liệu lịch sử.
