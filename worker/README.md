# Cloudflare Worker Proxy cho Gemini AI (Miễn phí + Bảo mật Mã Truy Cập)

Thư mục này chứa mã nguồn **Cloudflare Worker** đóng vai trò cầu nối bảo mật giữa trang web GitHub Pages (`https://hieuluong0622.github.io/my-agent/`) và **Google Gemini API**.

- `GEMINI_API_KEY` và `ACCESS_PASSCODE` được lưu kín trong **Cloudflare Secrets**, tuyệt đối không nằm trong mã nguồn GitHub.
- Chỉ cho phép trình duyệt từ `https://hieuluong0622.github.io` (và `localhost` khi dev) gọi vào.
- Bắt buộc gửi đúng mã truy cập (`X-Access-Passcode`) và có giới hạn 20 lượt / 5 phút mỗi IP.

## Hướng dẫn triển khai (chỉ mất ~5 phút, 0 đồng)

### Cách 1: Dùng Wrangler CLI (nhanh nhất)
```bash
cd worker
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put ACCESS_PASSCODE
npx wrangler deploy
```

### Cách 2: Dán trực tiếp trên Cloudflare Dashboard (không cần cài CLI)
1. Đăng nhập [dash.cloudflare.com](https://dash.cloudflare.com) → chọn **Workers & Pages → Create → Create Worker**.
2. Đặt tên (ví dụ `huyen-hoc-gemini-proxy`) → nhấn **Deploy** → chọn **Edit Code**.
3. Copy toàn bộ nội dung file `worker/src/index.ts` dán vào và nhấn **Deploy**.
4. Vào mục **Settings → Variables and Secrets → Add** để thêm 2 biến loại **Secret**:
   - `GEMINI_API_KEY`: dán API key lấy từ [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
   - `ACCESS_PASSCODE`: tự đặt một mật khẩu truy cập riêng của bạn (ví dụ `menhly-2026-xyz`)
5. Copy đường dẫn Worker (dạng `https://huyen-hoc-gemini-proxy.<ten-tai-khoan>.workers.dev`).

## Kết nối vào trang web
Mở trang web **Huyền Học Studio** → nhấn nút **Cài đặt AI** trên thanh tiêu đề → dán **URL Worker** và **Mã truy cập** vừa tạo → Lưu lại và dùng ngay!
