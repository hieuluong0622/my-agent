# Huyền Học Studio (`my-agent`)

Ứng dụng web tương tác chạy 100% trên trình duyệt giúp lập lá số và phân tích **Tử Vi Đẩu Số**, **Bát Tự (Tứ Trụ)** và **Kinh Dịch (64 Quẻ)** theo lịch Âm–Dương Việt Nam (UTC+7) và 24 Tiết Khí.

## Tính năng chính

1. **Tử Vi Đẩu Số**
   - Đổi Dương lịch ↔ Âm lịch chính xác theo múi giờ Việt Nam (UTC+7).
   - Tính Can Chi, Ngũ Hành Nạp Âm (60 Hoa Giáp), Cục, Âm Dương thuận/nghịch lý, Cung Mệnh & Cung Thân.
   - Hiển thị **Thiên Bàn 12 Cung** (lưới 4×4) đầy đủ 14 Chính Tinh (kèm Miếu/Vượng/Đắc/Bình/Hãm), các bộ Phụ Tinh quan trọng, Tứ Hóa, Vòng Tràng Sinh, Tuần/Triệt và Đại Vận.
   - Nhấn vào từng cung để tô sáng **Tam Hợp**, **Xung Chiếu** và xem luận giải chi tiết.

2. **Bát Tự (Tứ Trụ)**
   - Lập 4 trụ Năm – Tháng – Ngày – Giờ theo **24 Tiết Khí** (đổi năm tại Lập Xuân, đổi tháng theo 12 Tiết).
   - Hiển thị Thiên Can, Địa Chi, Tàng Can, Thập Thần, Nạp Âm và Vòng Trường Sinh.
   - Tính tỷ lệ cân bằng **Ngũ Hành**, phân tích **Nhật Chủ** (Thân Vượng / Thân Nhược / Trung Hòa), gợi ý **Dụng Thần / Hỷ Thần / Kỵ Thần** (màu sắc, phương hướng, nghề nghiệp) và chu kỳ **8 Đại Vận**.

3. **Kinh Dịch (64 Quẻ & Lục Hào)**
   - 3 phương thức lập quẻ: **Gieo 3 Đồng Xu** (từng hào hoặc gieo nhanh 6 hào), **Mai Hoa Dịch Số** theo thời gian hiện tại, và **Nhập Hào Thủ Công**.
   - Hiển thị trực quan **Quẻ Chủ**, **Quẻ Hổ**, **Quẻ Biến** cùng Hào Động và lời khuyên cho Công việc, Tài lộc, Tình cảm.
   - Tích hợp mục **Tra Cứu 64 Quẻ** có tìm kiếm theo tên, số thứ tự hoặc chữ Hán.

4. **Lưu lịch sử cục bộ**
   - Lưu và mở lại các lá số / quẻ đã xem ngay trên `localStorage` của trình duyệt (không gửi dữ liệu lên máy chủ).

## Chạy cục bộ (Local Development)

```bash
npm install
npm run dev
```

Build bản production:

```bash
npm run build
```

## Triển khai lên GitHub Pages

Repo đã tích hợp sẵn workflow `.github/workflows/deploy.yml`. Sau khi đẩy code lên nhánh `main` của repo công khai `hieuluong0622/my-agent`:

1. Vào **Settings → Pages** trên GitHub.
2. Tại mục **Build and deployment → Source**, chọn **GitHub Actions**.
3. Trang web sẽ tự động build và xuất bản tại:
   `https://hieuluong0622.github.io/my-agent/`
