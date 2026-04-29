/**
 * AdminService.gs — Admin dashboard data & authentication
 */

/**
 * Verify if user is admin.
 * Uses simple email check against ALLOWED_ADMIN_EMAILS or the sheet owner.
 */
function isAdmin(email) {
  if (!CONFIG.ALLOWED_ADMIN_EMAILS || CONFIG.ALLOWED_ADMIN_EMAILS.length === 0) {
    // No whitelist → sheet owner is admin
    return email === CONFIG.ADMIN_EMAIL;
  }
  return CONFIG.ALLOWED_ADMIN_EMAILS.includes(email);
}

/**
 * Simple admin login check.
 * Returns a session token valid for 24h.
 */
function adminLogin(email) {
  if (!isAdmin(email)) {
    return { success: false, error: 'Bạn không có quyền truy cập Admin.' };
  }
  // In production, use proper JWT/session. Here we use a simple token.
  const token = Utilities.getUuidv4();
  const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  // Store in Settings sheet
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SETTINGS);
  const rows = getSheetData_(SHEETS.SETTINGS);
  const tokenRow = rows.find(r => r.Key === 'admin_token');

  if (tokenRow) {
    updateRow_(SHEETS.SETTINGS, tokenRow._rowIndex, {
      Key: 'admin_token',
      Value: JSON.stringify({ token, expiry, email }),
    });
  } else {
    appendRow_(SHEETS.SETTINGS, ['admin_token', JSON.stringify({ token, expiry, email })]);
  }

  return { success: true, token, expiry };
}

/**
 * Validate admin session token.
 */
function validateAdminToken(token) {
  const rows = getSheetData_(SHEETS.SETTINGS);
  const tokenRow = rows.find(r => r.Key === 'admin_token');
  if (!tokenRow) return false;

  try {
    const data = JSON.parse(tokenRow.Value);
    if (data.token !== token) return false;
    if (new Date(data.expiry) < new Date()) return false;
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Get admin dashboard summary stats.
 */
function getAdminStats() {
  const bookings = getSheetData_(SHEETS.BOOKINGS);
  const schedules = getSheetData_(SHEETS.SCHEDULES);

  const confirmed = bookings.filter(b => b.Status === BOOKING_STATUS.CONFIRMED).length;
  const cancelled = bookings.filter(b => b.Status === BOOKING_STATUS.CANCELLED).length;
  const completed = bookings.filter(b => b.Status === BOOKING_STATUS.COMPLETED).length;
  const totalRevenue = bookings
    .filter(b => b.Status === BOOKING_STATUS.CONFIRMED || b.Status === BOOKING_STATUS.COMPLETED)
    .reduce((sum, b) => {
      const sc = schedules.find(s => s.ID == b.ScheduleID);
      return sum + (sc ? Number(sc.Price) : 0);
    }, 0);

  return {
    success: true,
    stats: {
      totalBookings: bookings.length,
      confirmed,
      cancelled,
      completed,
      totalRevenue,
      totalSchedules: schedules.length,
      activeSchedules: schedules.filter(s => s.Status === SCHEDULE_STATUS.ACTIVE).length,
    },
  };
}

/**
 * Get all bookings for admin (with filters).
 * Filters: { date?, scheduleId?, phone?, status? }
 */
function getAdminBookings(filters) {
  let bookings = getSheetData_(SHEETS.BOOKINGS);

  if (filters) {
    if (filters.date) {
      bookings = bookings.filter(b => {
        const sc = findRowBy_(SHEETS.SCHEDULES, 'ID', b.ScheduleID);
        return sc && sc.DepartureDate === filters.date;
      });
    }
    if (filters.scheduleId) {
      bookings = bookings.filter(b => b.ScheduleID == filters.scheduleId);
    }
    if (filters.phone) {
      const q = filters.phone.toLowerCase();
      bookings = bookings.filter(b => b.Phone && b.Phone.toLowerCase().includes(q));
    }
    if (filters.status) {
      bookings = bookings.filter(b => b.Status === filters.status);
    }
  }

  // Enrich with schedule info
  bookings = bookings.map(b => {
    const sc = findRowBy_(SHEETS.SCHEDULES, 'ID', b.ScheduleID);
    return {
      ...b,
      routeName: sc ? sc.RouteName : 'N/A',
      departureDate: sc ? sc.DepartureDate : 'N/A',
      departureTime: sc ? sc.DepartureTime : 'N/A',
      plateNumber: sc ? sc.PlateNumber : 'N/A',
      price: sc ? Number(sc.Price) : 0,
    };
  });

  // Sort newest first
  bookings.sort((a, b) => (b.BookedAt || '').localeCompare(a.BookedAt || ''));

  return { success: true, bookings };
}
