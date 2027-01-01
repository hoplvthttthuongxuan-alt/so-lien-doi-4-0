# SỔ LIÊN ĐỘI 4.0 – LIÊN ĐỘI TRƯỜNG TIỂU HỌC THƯỜNG XUÂN

Ứng dụng quản lý công tác Đội TNTP Hồ Chí Minh và phong trào thiếu nhi trực tuyến — **Năm học 2026 – 2027**, xã Thường Xuân, tỉnh Thanh Hóa.

Thông điệp: **Kết nối – Chuyển đổi số – Sáng tạo – Tiến bước.**

---

## 1. Cấu trúc bộ mã nguồn độc lập cho Netlify

```text
.
├── index.html                        # Điểm vào ứng dụng web
├── package.json                      # Danh sách thư viện và lệnh build (React + Vite)
├── vite.config.ts                    # Cấu hình build Vite tạo thư mục dist/
├── netlify.toml                      # Cấu hình triển khai Netlify + chuyển tiếp API & SPA
├── public/
│   ├── _redirects                    # Chuyển hướng SPA cho Netlify Drop
│   └── assets/aistudio/...           # Logo Huy hiệu Đội TNTP Hồ Chí Minh chuẩn
├── netlify/
│   └── functions/                    # Serverless Functions thay thế Express API trên Netlify
│       ├── _lib/backendCore.ts       # Xác thực Firebase ID Token, phân quyền Firestore, Gemini AI
│       ├── health.ts                 # GET  /api/health
│       ├── auth-verify.ts            # GET  /api/auth/verify
│       ├── ai-status.ts              # GET  /api/ai/status
│       └── ai-generate.ts            # POST /api/ai/generate
├── src/                              # Toàn bộ 29 phân hệ, Context, Firebase SDK, biểu đồ, xuất tệp
├── dist/                             # Bản build sản xuất sẵn sàng triển khai
├── firebase-applet-config.json       # Cấu hình kết nối dự án Firebase Cloud hiện tại
├── firestore.rules                   # Quy tắc bảo mật Firebase Security Rules (không mở công khai)
├── firebase-blueprint.json           # Lược đồ dữ liệu Firestore
├── server.ts                         # Máy chủ Express tương thích Google Cloud Run / chạy cục bộ
└── .env.example                      # Mẫu biến môi trường phía máy chủ
```

---

## 2. Cấu hình biến môi trường bảo mật trên Netlify (Bắt buộc cho Trợ lý AI)

Ứng dụng **không bao giờ nhúng khóa bí mật (`GEMINI_API_KEY`) vào HTML hay JavaScript phía người dùng**. Toàn bộ biến bảo mật được cấu hình phía máy chủ trên Netlify:

Vào **Netlify Dashboard → Chọn Site của bạn → Site configuration → Environment variables → Add a variable**:

| Tên biến | Giá trị khuyến nghị | Ghi chú |
| --- | --- | --- |
| `GEMINI_API_KEY` | Khóa API Gemini của bạn (tạo tại Google AI Studio) | Bắt buộc để bật **Trợ lý AI Liên đội 4.0** trên Netlify Functions |
| `ADMIN_BOOTSTRAP_EMAIL` | `hoplv.thttthuongxuan@gmail.com` | Email Quản trị viên gốc của chủ dự án |
| `REQUIRE_AUTH_FOR_AI` | `true` (khuyến nghị khi vận hành chính thức) | Bắt buộc đăng nhập Google hợp lệ mới được gọi Trợ lý AI |

> Sau khi thêm hoặc thay đổi biến môi trường trên Netlify, vào **Deploys → Trigger deploy → Deploy site** để áp dụng.

---

## 3. Cách triển khai lên Netlify

### Cách 1 (Khuyến nghị — Đầy đủ 100% tính năng kể cả Trợ lý AI): Triển khai qua GitHub → Netlify

1. Tạo một kho lưu trữ (repository) trên **GitHub** (có thể để chế độ Private để bảo mật mã nguồn nội bộ) và đẩy toàn bộ nội dung gói **`so-lien-doi-4.0-netlify-source.zip`** lên kho đó (hoặc dùng nút **GitHub** ngay trong AI Studio).
2. Đăng nhập [https://app.netlify.com](https://app.netlify.com) → chọn **Add new site → Import an existing project → GitHub**.
3. Chọn kho lưu trữ vừa tạo. Netlify sẽ tự động đọc tệp `netlify.toml` với cấu hình:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
4. Vào **Environment variables** để thêm `GEMINI_API_KEY`, `ADMIN_BOOTSTRAP_EMAIL`, `REQUIRE_AUTH_FOR_AI`.
5. Nhấn **Deploy site** và đợi khoảng 1–2 phút để nhận đường link chính thức (ví dụ: `https://so-lien-doi-thuong-xuan.netlify.app`).

### Cách 2 (Triển khai nhanh trong 30 giây): Kéo thả qua Netlify Drop

1. Giải nén tệp **`so-lien-doi-4.0-netlify-dist.zip`** (hoặc sử dụng trực tiếp thư mục `dist/` sau khi chạy `npm run build`).
2. Truy cập [https://app.netlify.com/drop](https://app.netlify.com/drop).
3. Kéo thả thư mục `dist` vào vùng tải lên trên trang Netlify Drop.
4. Netlify cấp ngay đường link truy cập trực tiếp (ví dụ: `https://ten-site.netlify.app`).

> **Lưu ý quan trọng về Netlify Drop:** Netlify Drop chỉ triển khai các tệp tĩnh trong `dist/`. Khi dùng Netlify Drop, **toàn bộ 29 phân hệ, đăng nhập Google, Firebase Cloud Firestore, quản lý tài khoản, chấm điểm thi đua, xuất Word/Excel và chế độ DEMO đều hoạt động đầy đủ**, riêng **Trợ lý AI (`/api/ai/generate`)** cần **Netlify Functions** nên phải triển khai theo **Cách 1 (GitHub → Netlify)** hoặc **Netlify CLI** (`npx netlify-cli deploy --prod`).

---

## 4. Thêm tên miền Netlify vào Firebase Authorized Domains (Bắt buộc cho Đăng nhập Google)

Sau khi có đường link Netlify (ví dụ `so-lien-doi-thuong-xuan.netlify.app`), thực hiện bước này để Đăng nhập Google hoạt động không bị chặn:

1. Mở **Firebase Console**: [https://console.firebase.google.com](https://console.firebase.google.com) và chọn dự án **`herculian-park-w2sm5`**.
2. Ở menu bên trái, chọn **Build → Authentication**.
3. Chuyển sang thẻ **Settings** → chọn mục **Authorized domains**.
4. Nhấn nút **Add domain**.
5. Nhập đúng tên miền Netlify của bạn (chỉ nhập tên miền, không có `https://` hay dấu `/`, ví dụ: `so-lien-doi-thuong-xuan.netlify.app`), sau đó nhấn **Add**.
6. Nếu có gắn tên miền riêng (ví dụ `soliendoi.ththuongxuan.edu.vn`), thêm tiếp tên miền đó vào danh sách này.

---

## 5. Quy trình vận hành & Phân quyền an toàn

1. **Đăng nhập Quản trị viên lần đầu**: Mở đường link Netlify → nhấn **Đăng nhập với Google (Chính thức)** → chọn tài khoản chủ dự án `hoplv.thttthuongxuan@gmail.com`.
2. **Cấp quyền cho giáo viên**: Vào **Công cụ số & Quản trị → Tài khoản & Phân quyền** → thêm email Gmail của Ban Giám hiệu, Tổng phụ trách Đội, GVCN (kèm chọn lớp phụ trách), BCH Liên đội hoặc Sao đỏ.
3. **Đồng bộ nhiều thiết bị**: Giáo viên mở trực tiếp đường link Netlify trên máy tính hoặc điện thoại, đăng nhập Google bằng Gmail đã được cấp quyền để cùng làm việc trên chung cơ sở dữ liệu Firebase Cloud.
4. **Bảo vệ dữ liệu**: Quy tắc bảo mật `firestore.rules` chặn hoàn toàn truy cập chưa cấp quyền, không mở công khai dữ liệu học sinh, và không cho người dùng tự nâng quyền quản trị.

---

## 6. Chạy phát triển & kiểm thử trên máy tính cá nhân

```bash
npm install
npm run dev      # Chạy máy chủ phát triển tại http://localhost:3000
npm run build    # Tạo bản build sản xuất trong thư mục dist/
npm run lint     # Kiểm tra kiểu TypeScript
```
