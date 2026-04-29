# Step-by-Step Setup Guide

## Phase 1: Tạo Google Sheet

1. Mở Google Drive → New → Google Sheets → Blank spreadsheet
2. Đặt tên: `Van Tour Booking`
3. Copy Sheet ID từ URL: `docs.google.com/spreadsheets/d/`**SHEET_ID**`/edit`

---

## Phase 2: Tạo Apps Script Project

1. Trong Sheet → Extensions → Apps Script
2. Xóa `Code.gs` mặc định (nếu có)
3. Tạo từng file theo thứ tự:

### Tạo file .gs (Script files):
- `Config.gs`
- `Utils.gs`
- `SheetSetup.gs`
- `BookingService.gs`
- `ScheduleService.gs`
- `AdminService.gs`
- `Code.gs`

### Tạo file .html:
- `BookingApp.html`
- `AdminDashboard.html`

**Cách tạo:** File → New → Script file (cho .gs) / HTML file (cho .html)

---

## Phase 3: Initialize Database

1. Trong Apps Script → chọn function `setupSheet` từ dropdown phía trên
2. Nhấn **Run** (▶️)
3. Cấp quyền khi được hỏi (Google sẽ yêu cầu authorize)
4. Kiểm tra Sheet: 3 tab `Bookings`, `Schedules`, `Settings` đã được tạo với header

---

## Phase 4: Tạo Chuyến Mẫu

1. Trong Apps Script → chọn function `createSampleSchedule`
2. Nhấn **Run**
3. Kiểm tra tab `Schedules`: 3 chuyến mẫu đã được thêm

---

## Phase 5: Deploy Web App

1. **Deploy** → **New deployment**
2. ⚙️ Select type → **Web app**
3. Điền cấu hình:
   - **Description:** Van Tour Booking v1.0
   - **Execute as:** Me (your Google account)
   - **Who has access:** Anyone
4. Nhấn **Deploy**
5. **Authorize access** khi được yêu cầu
6. Copy Web app URL — đây là base URL

---

## Phase 6: Test

### Test Booking (Khách hàng):
```
https://script.google.com/.../exec?page=booking
```

### Test Admin Dashboard:
```
https://script.google.com/.../exec?page=admin
```

---

## Phase 7: Cấu hình Admin

1. Mở Admin Dashboard
2. Nhập email đã dùng để tạo Sheet (hoặc thêm email vào `ALLOWED_ADMIN_EMAILS` trong `Config.gs`)
3. Đăng nhập → nhận token 24h

---

## Cấu trúc URL

| URL | Mục đích |
|-----|----------|
| `?page=booking` | Trang đặt chỗ cho khách |
| `?page=admin` | Trang quản trị |
| `?action=getSchedules` | API: Lấy danh sách chuyến |
| `?action=getScheduleSeats&scheduleId=SC-0001` | API: Lấy trạng thái 16 ghế |

---

## Tùy chỉnh

### Đổi màu chủ đạo:
Trong file `.html`, sửa CSS variables:
- `#090909` — background chính (đen đậm)
- `#161616` — card background
- `#22c55e` — accent xanh lá (selected seat, giá)
- `#fbbf24` — accent vàng (seat number)

### Thêm admin:
Sửa `Config.gs` → `ALLOWED_ADMIN_EMAILS`:
```javascript
ALLOWED_ADMIN_EMAILS: ['admin@vantour.vn', 'manager@vantour.vn'],
```

### QR Code:
Sử dụng `api.qrserver.com` (miễn phí, không cần API key).

### Đổi công ty:
Sửa tab `Settings` trong Sheet hoặc cập nhật `DEFAULT_SETTINGS` trong `Config.gs`.

---

## Quy trình vận hành thực tế

1. **Sáng**: Tạo các chuyến trong ngày (Admin)
2. **Khách**: Truy cập trang Booking → chọn ghế → điền form → nhận email + QR
3. **Tài xế**: Kiểm tra QR tại điểm đón (đối chiếu với danh sách Admin)
4. **Admin**: Theo dõi danh sách đặt chỗ, hủy/sửa nếu cần
