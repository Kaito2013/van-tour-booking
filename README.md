# Van Tour Booking — Web App 16 Chỗ

**Stack:** Google Apps Script (GAS) + Google Sheets (Database) + HTML5/TailwindCSS (Frontend)

**Demo:** Dark Mode, 1-3-3-3-3 Seat Layout, QR Code confirmation, Email tự động.

---

## Project Structure

```
van-tour-booking/
├── appsscript.json          # GAS project config
├── Config.gs                # Constants, API key, column mappings
├── Utils.gs                 # Sheet CRUD helpers, validators, formatters
├── SheetSetup.gs            # Sheet initialization, Custom Menu
├── BookingService.gs        # Booking business logic + Email sender
├── ScheduleService.gs       # Schedule CRUD logic
├── AdminService.gs          # Admin auth + dashboard stats
├── Code.gs                  # Entry point: doGet/doPost router
├── BookingApp.html          # Customer-facing booking UI
└── AdminDashboard.html      # Admin panel UI
```

---

## Database Schema

### Bookings Sheet
| Column | Type | Description |
|--------|------|-------------|
| A: ID | String | Mã đặt chỗ (BK-2024-XXXX) |
| B: ScheduleID | String | FK → Schedules |
| C: SeatNumber | Number | 1–16 |
| D: PassengerName | String | Họ tên khách |
| E: Phone | String | SĐT |
| F: Email | String | Email |
| G: PickupPoint | String | Điểm đón |
| H: DropoffPoint | String | Điểm trả |
| I: BookedAt | DateTime | Thời điểm đặt |
| J: Status | Enum | CONFIRMED / CANCELLED / COMPLETED |
| K: ConfirmCode | String | 6-digit code |

### Schedules Sheet
| Column | Type | Description |
|--------|------|-------------|
| A: ID | String | Mã chuyến (SC-XXXX) |
| B: DepartureDate | Date | YYYY-MM-DD |
| C: DepartureTime | String | HH:MM |
| D: PlateNumber | String | Biển số xe |
| E: DriverName | String | Tên tài xế |
| F: DriverPhone | String | SĐT tài xế |
| G: RouteName | String | Tuyến đường |
| H: Price | Number | Giá vé (VNĐ) |
| I: Status | Enum | ACTIVE / CANCELLED |
| J: CreatedAt | DateTime | Thời điểm tạo |

### Settings Sheet
| Column | Type | Description |
|--------|------|-------------|
| A: Key | String | Settings key |
| B: Value | String | Settings value |

---

## Server-side API

### Public (no auth)
| Action | Method | Params | Returns |
|--------|--------|--------|---------|
| `getSchedules` | GET | `?action=getSchedules&date=` | Danh sách chuyến |
| `getScheduleSeats` | GET | `?action=getScheduleSeats&scheduleId=` | 16 ghế + trạng thái |
| `getBookingDetails` | GET | `?action=getBookingDetails&bookingId=` | Chi tiết đặt chỗ |
| `saveBooking` | POST | `{ scheduleId, seatNumber, passengerName, phone, email, pickupPoint, dropoffPoint }` | Booking ID + Confirm Code |

### Protected (requires token)
| Action | Method | Returns |
|--------|--------|---------|
| `getAdminStats` | GET | Tổng quan |
| `getAdminBookings` | GET | Danh sách đặt chỗ (filter: date, phone, status) |
| `getAdminSchedules` | GET | Danh sách chuyến |
| `cancelBooking` | POST | Hủy đặt chỗ |
| `updateBooking` | POST | Cập nhật thông tin |
| `createSchedule` | POST | Tạo chuyến mới |
| `updateSchedule` | POST | Cập nhật chuyến |
| `cancelSchedule` | POST | Hủy chuyến |

---

## Security Features

- **Race condition prevention**: `LockService` đảm bảo không trùng ghế
- **Server-side validation**: Tất cả input được validate trước khi ghi sheet
- **Admin token**: JWT-style token lưu trong Settings, hết hạn 24h
- **Email whitelist**: Chỉ email được phép mới truy cập Admin

---

## Deployment

```bash
# 1. Tạo Google Sheet mới
# 2. Extensions > Apps Script
# 3. Paste từng file .gs + .html
# 4. Run setupSheet() từ script editor
# 5. Deploy > New deployment > Web app
#    - Execute as: Me
#    - Who has access: Anyone
# 6. Lấy URL → ?page=booking (khách) hoặc ?page=admin (admin)
```

See `SETUP.md` for detailed step-by-step guide.
