/**
 * BookingService.gs — Business logic for booking operations
 */

/**
 * Get all seats status for a given schedule.
 * Returns array of { seatNumber, status: 'AVAILABLE'|'BOOKED', bookingId? }
 */
function getSeatsBySchedule(scheduleId) {
  const schedule = findRowBy_(SHEETS.SCHEDULES, 'ID', scheduleId);
  if (!schedule) return { success: false, error: 'Chuyến xe không tồn tại.' };
  if (schedule.Status === SCHEDULE_STATUS.CANCELLED) {
    return { success: false, error: 'Chuyến xe đã bị hủy.' };
  }

  const allBookings = getSheetData_(SHEETS.BOOKINGS)
    .filter(b => b.ScheduleID == scheduleId && b.Status !== BOOKING_STATUS.CANCELLED);

  const bookedSeats = {};
  allBookings.forEach(b => { bookedSeats[b.SeatNumber] = b.ID; });

  const seats = [];
  for (let i = 1; i <= 16; i++) {
    seats.push({
      seatNumber: i,
      status: bookedSeats[i] ? 'BOOKED' : 'AVAILABLE',
      bookingId: bookedSeats[i] || null,
    });
  }

  return {
    success: true,
    schedule: {
      id: schedule.ID,
      routeName: schedule.RouteName,
      departureDate: schedule.DepartureDate,
      departureTime: schedule.DepartureTime,
      plateNumber: schedule.PlateNumber,
      driverName: schedule.DriverName,
      driverPhone: schedule.DriverPhone,
      price: Number(schedule.Price),
    },
    seats,
  };
}

/**
 * Save a new booking (server-side validation + race condition lock).
 */
function saveBooking(data) {
  // Validate
  const errors = validateBookingData_(data);
  if (errors.length > 0) {
    return { success: false, errors };
  }

  return withLock_(() => {
    // Re-check seat availability under lock
    const existingSeat = findRowBy_(SHEETS.BOOKINGS, 'SeatNumber', data.seatNumber);
    if (existingSeat && existingSeat.ScheduleID == data.scheduleId &&
        existingSeat.Status !== BOOKING_STATUS.CANCELLED) {
      return { success: false, error: 'Ghế này vừa được đặt bởi người khác. Vui lòng chọn ghế khác.' };
    }

    // Generate IDs
    const bookingId = generateBookingId_();
    const confirmCode = generateConfirmCode_();
    const now = formatDateTime_(new Date());

    // Save
    appendRow_(SHEETS.BOOKINGS, [
      bookingId, data.scheduleId, data.seatNumber,
      data.passengerName.trim(), data.phone.trim(), data.email.trim(),
      data.pickupPoint.trim(), data.dropoffPoint.trim(),
      now, BOOKING_STATUS.CONFIRMED, confirmCode,
    ]);

    // Send confirmation email
    const schedule = findRowBy_(SHEETS.SCHEDULES, 'ID', data.scheduleId);
    sendBookingConfirmationEmail_({
      bookingId, confirmCode, seatNumber: data.seatNumber,
      passengerName: data.passengerName, phone: data.phone, email: data.email,
      pickupPoint: data.pickupPoint, dropoffPoint: data.dropoffPoint,
      schedule,
    });

    return {
      success: true,
      booking: { bookingId, confirmCode, seatNumber: data.seatNumber },
    };
  });
}

/**
 * Cancel a booking.
 */
function cancelBooking(bookingId) {
  return withLock_(() => {
    const booking = findRowBy_(SHEETS.BOOKINGS, 'ID', bookingId);
    if (!booking) return { success: false, error: 'Mã đặt chỗ không tồn tại.' };
    if (booking.Status === BOOKING_STATUS.CANCELLED) {
      return { success: false, error: 'Đơn này đã được hủy trước đó.' };
    }

    updateRow_(SHEETS.BOOKINGS, booking._rowIndex, { Status: BOOKING_STATUS.CANCELLED });

    return { success: true, message: 'Đã hủy đặt chỗ thành công.' };
  });
}

/**
 * Update booking info (admin action).
 */
function updateBooking(bookingId, updates) {
  return withLock_(() => {
    const booking = findRowBy_(SHEETS.BOOKINGS, 'ID', bookingId);
    if (!booking) return { success: false, error: 'Mã đặt chỗ không tồn tại.' };
    if (booking.Status === BOOKING_STATUS.CANCELLED) {
      return { success: false, error: 'Không thể cập nhật đơn đã hủy.' };
    }

    const allowedFields = ['PassengerName', 'Phone', 'Email', 'PickupPoint', 'DropoffPoint'];
    const cleanUpdates = {};
    allowedFields.forEach(f => {
      if (updates[f] !== undefined) cleanUpdates[f] = updates[f].trim();
    });

    updateRow_(SHEETS.BOOKINGS, booking._rowIndex, cleanUpdates);
    return { success: true, message: 'Cập nhật thành công.' };
  });
}

/**
 * Get booking details by ID.
 */
function getBookingDetails(bookingId) {
  const booking = findRowBy_(SHEETS.BOOKINGS, 'ID', bookingId);
  if (!booking) return { success: false, error: 'Không tìm thấy đặt chỗ.' };

  const schedule = findRowBy_(SHEETS.SCHEDULES, 'ID', booking.ScheduleID);
  return {
    success: true,
    booking: { ...booking },
    schedule: schedule || null,
  };
}

// ======================
//  EMAIL SENDER
// ======================

function sendBookingConfirmationEmail_(data) {
  const settings = getKeyValuePairs_();
  const companyName = settings['company_name'] || 'Van Tour';
  const contactPhone = settings['contact_phone'] || '';

  const qrCodeUrl = generateQRCodeUrl_(data.bookingId);

  const htmlBody = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Xác nhận đặt chỗ</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;color:#f5f5f5;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#161616;border:1px solid #2a2a2a;border-radius:12px;overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="background:#1a1a1a;padding:32px 40px;border-bottom:1px solid #2a2a2a;">
              <h1 style="margin:0;font-size:24px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">
                ✅ Xác nhận đặt chỗ thành công
              </h1>
              <p style="margin:8px 0 0;color:#888888;font-size:14px;">
                Cảm ơn bạn đã chọn <strong style="color:#e0e0e0;">${companyName}</strong>
              </p>
            </td>
          </tr>

          <!-- QR Code -->
          <tr>
            <td align="center" style="padding:32px 40px 8px;">
              <p style="margin:0 0 16px;color:#888888;font-size:13px;text-transform:uppercase;letter-spacing:1px;">
                Mã QR đặt chỗ
              </p>
              <img src="${qrCodeUrl}" alt="QR Code" width="160" height="160" style="border-radius:8px;border:2px solid #2a2a2a;">
            </td>
          </tr>

          <!-- Booking Info -->
          <tr>
            <td style="padding:24px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#1e1e1e;border-radius:8px;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #2a2a2a;">
                    <p style="margin:0 0 4px;color:#666666;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;">Mã đặt chỗ</p>
                    <p style="margin:0;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:1px;">${data.bookingId}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #2a2a2a;">
                    <p style="margin:0 0 4px;color:#666666;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;">Mã xác nhận</p>
                    <p style="margin:0;font-size:20px;font-weight:700;color:#4ade80;letter-spacing:3px;">${data.confirmCode}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #2a2a2a;">
                    <p style="margin:0 0 4px;color:#666666;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;">Ghế</p>
                    <p style="margin:0;font-size:20px;font-weight:700;color:#fbbf24;">Số ${data.seatNumber}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 4px;color:#666666;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;">Hành khách</p>
                    <p style="margin:0;font-size:15px;color:#e0e0e0;">${data.passengerName}</p>
                    <p style="margin:4px 0 0;font-size:14px;color:#888888;">${data.phone}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Trip Details -->
          ${data.schedule ? `
          <tr>
            <td style="padding:0 40px 24px;">
              <p style="margin:0 0 12px;color:#666666;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;">Thông tin chuyến xe</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#1e1e1e;border-radius:8px;overflow:hidden;">
                <tr>
                  <td style="padding:16px 24px;border-bottom:1px solid #2a2a2a;">
                    <p style="margin:0 0 2px;color:#888888;font-size:13px;">Tuyến đường</p>
                    <p style="margin:0;font-size:15px;font-weight:600;color:#e0e0e0;">${data.schedule.RouteName}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;border-bottom:1px solid #2a2a2a;">
                    <p style="margin:0 0 2px;color:#888888;font-size:13px;">Khởi hành</p>
                    <p style="margin:0;font-size:15px;font-weight:600;color:#e0e0e0;">${data.schedule.DepartureDate} lúc ${data.schedule.DepartureTime}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;border-bottom:1px solid #2a2a2a;">
                    <p style="margin:0 0 2px;color:#888888;font-size:13px;">Biển số xe</p>
                    <p style="margin:0;font-size:15px;font-weight:600;color:#e0e0e0;">${data.schedule.PlateNumber}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;">
                    <p style="margin:0 0 2px;color:#888888;font-size:13px;">Giá vé</p>
                    <p style="margin:0;font-size:18px;font-weight:700;color:#4ade80;">${formatCurrency_(data.schedule.Price)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ` : ''}

          <!-- Pickup / Dropoff -->
          <tr>
            <td style="padding:0 40px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding-right:8px;">
                    <table width="100%" cellpadding="0" cellspacing="0" style="background:#1e1e1e;border-radius:8px;overflow:hidden;">
                      <tr>
                        <td style="padding:16px 20px;">
                          <p style="margin:0 0 4px;color:#666666;font-size:11px;text-transform:uppercase;">📍 Điểm đón</p>
                          <p style="margin:0;font-size:14px;color:#e0e0e0;">${data.pickupPoint}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td width="50%" style="padding-left:8px;">
                    <table width="100%" cellpadding="0" cellspacing="0" style="background:#1e1e1e;border-radius:8px;overflow:hidden;">
                      <tr>
                        <td style="padding:16px 20px;">
                          <p style="margin:0 0 4px;color:#666666;font-size:11px;text-transform:uppercase;">🏁 Điểm trả</p>
                          <p style="margin:0;font-size:14px;color:#e0e0e0;">${data.dropoffPoint}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#111111;padding:24px 40px;border-top:1px solid #2a2a2a;">
              <p style="margin:0;color:#555555;font-size:12px;text-align:center;">
                📞 Liên hệ hỗ trợ: ${contactPhone}<br>
                Email này được gửi tự động từ ${companyName}. Vui lòng không trả lời trực tiếp.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    GmailApp.sendEmail(data.email,
      `✅ Xác nhận đặt chỗ ${data.bookingId} - ${companyName}`,
      '', { htmlBody });
    return true;
  } catch (e) {
    console.error('Email send error:', e);
    return false;
  }
}

function formatCurrency_(amount) {
  return Number(amount).toLocaleString('vi-VN') + ' ₫';
}

function getKeyValuePairs_() {
  const rows = getSheetData_(SHEETS.SETTINGS);
  const map = {};
  rows.forEach(r => { if (r.Key) map[r.Key] = r.Value; });
  return map;
}
