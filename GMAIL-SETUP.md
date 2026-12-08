# FINNIE — Gmail API online

Bản cập nhật này dùng Gmail API HTTPS trực tiếp từ Cloudflare Worker. Không thay đổi Telegram, lịch 14 phút, giám sát Render, cơ sở dữ liệu, khóa mã hóa, ảnh CV hoặc SMTP Local. Tạo/đổi mật khẩu vẫn cần Connector PBKDF2 như trước. Thêm cờ `fetch_redirect_error` cho ngày tương thích hiện có. Không có migration mới.

## Thiết lập
1. Sao lưu source. Giải nén PATCH đè vào thư mục source chính (không xóa các file cấu hình bí mật đã có). Giữ đúng Worker, D1 ID và R2 của mình trong wrangler.toml.
2. Tạo Google Cloud project riêng cho Gmail (đề xuất FINNIE MAIL để không thay đổi OAuth Drive). Bật Gmail API. Google Auth Platform: Branding, Audience External, thêm Gmail gửi thư vào Test users nếu đang Testing. Data Access: `https://www.googleapis.com/auth/gmail.send`, email và openid. Clients: Desktop app, tải JSON, đặt tên `client_secret_gmail.json` trong thư mục source. Không dùng client Drive cũ. Không gửi JSON, URL OAuth hay khóa lên chat/GitHub.
3. CMD: `npm run gmail:setup -- client_secret_gmail.json`. Mở URL từ CMD trên cùng máy, chọn Gmail gửi thư và cấp quyền. Script xác minh Gmail bằng userinfo, tạo `gmail.secrets.local.json` riêng (không sửa `secrets.local.json` hay khóa Drive).
4. CMD: `npx wrangler secret bulk gmail.secrets.local.json`. Kiểm tra đúng Worker finnie-hr-v6 và 4 khóa Gmail đã cập nhật. Push chỉ source PATCH sạch lên GitHub (nếu thư mục không phải repo Git, dùng phương thức upload file sạch đã dùng trước đó). Tuyệt đối không upload secrets, private-data, node_modules hoặc .wrangler. Đợi trạng thái Cloudflare build thành công. Nếu deploy bằng CMD thay vì GitHub, cần đồng bộ GitHub để tránh ghi đè lần sau. Không cần đổi biến Render hoặc deploy lại Render để sử dụng Gmail API.
5. Đăng nhập Admin bằng mật khẩu hiện tại; nếu quên mật khẩu và chưa có email xác minh thì dùng mã dự phòng hoặc script owner reset hiện có (đọc DEPLOY.md, script vô hiệu hóa 2FA và mã dự phòng cũ). Admin → Bảo mật → Email: nhập Gmail nhận mã, mật khẩu FINNIE và 2FA nếu bật; không cần Gmail app password ở chế độ online. Nhận mã 8 số, xác minh. Dùng tài khoản thử và thực hiện thử khôi phục qua email. Nếu trước đó email đã xác minh, địa chỉ đó tiếp tục hoạt động; cấu hình SMTP cũ được giữ mã hóa, không được sử dụng ở chế độ Gmail API; có thể xác minh lại để thay cấu hình đó.
6. Giữ mã dự phòng ngoại tuyến. Google OAuth External Testing có refresh token hết hạn 7 ngày. Hoàn thiện Branding, chuyển sang Production khi đủ điều kiện và thực hiện lại bước 3–4 để tránh thời hạn Testing; scope gmail.send là sensitive và có thể cần xác minh theo chính sách Google. Không đảm bảo token vĩnh viễn; thu hồi/quyền truy cập thay đổi cũng có thể khiến gửi thất bại.

## Kiểm thử
`npm test`: 22/22 PASS trong Node 22.16.0 (19 kiểm thử cũ, 3 mới); OAuth và gửi email được mô phỏng, không dùng Gmail thật. Kiểm tra gửi/nhận mail thực tế, Cloudflare runtime, đăng nhập và khôi phục mật khẩu trước sử dụng. Cảnh báo không nhận mail ở trang quên mật khẩu vẫn mang tính chung để tránh lộ thông tin tài khoản. Nếu muốn chẩn đoán lỗi, sử dụng form xác minh email khi đã đăng nhập.

## Quên mật khẩu từ trước khi thiết lập email
Bản PATCH này bổ sung ô Gmail ở form khôi phục và công cụ chủ hệ thống. Không cần reset bằng mật khẩu tạm nếu chưa có email khôi phục. Sau bước 3–4, kiểm tra đúng tài khoản Gmail mà bạn vừa chọn OAuth. Chạy:

```cmd
npm run gmail:owner
npx wrangler d1 execute finnie-hr-v6 --remote --file owner-email.local.sql
```

Kiểm tra kết quả D1: UPDATE phải thay đổi 1 dòng khi chưa có email khôi phục. Công cụ dùng địa chỉ GMAIL_SENDER đã được Google xác thực, mã hóa bằng DATA_KEY hiện tại; không ghi đè email đã đăng ký. Nếu UPDATE không thay đổi dòng nào, kiểm tra migration 0003 và email đã thiết lập, không cố ghi đè. Sau khi xác nhận thành công: `del owner-email.local.sql`. Không commit SQL hoặc file bí mật lên GitHub. Không đổi DATA_KEY. Không cần nhập mật khẩu Admin. Đăng nhập → Quên mật khẩu → Qua email → nhập tên đăng nhập (mặc định finn), Gmail đã chọn khi OAuth → Gửi mã qua Gmail → nhập mã 8 số và mật khẩu mới (ít nhất 12 ký tự) → đặt lại mật khẩu. 2FA nếu có vẫn được giữ nguyên. Trang gửi mã trả phản hồi chung để không lộ địa chỉ đăng ký. Nhập Gmail khác sẽ không gửi mã đến Gmail đó. Các API client cũ không nhập email vẫn chỉ gửi đến địa chỉ đã đăng ký.

Kiểm thử bản bổ sung: 23/23 PASS trong Node 22.16.0; gồm kiểm thử cấu hình email bằng quyền D1 không cần mật khẩu, sai địa chỉ không gửi, không ghi đè, mã chỉ dùng một lần; Gmail thật chưa kiểm thử.
