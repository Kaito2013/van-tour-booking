/**
 * Code.gs — Entry point: doGet/doPost router
 */

/**
 * doGet — Serves HTML pages or handles GET API calls.
 * URL format: https://script.google.com/.../exec?page=booking
 *              https://script.google.com/.../exec?action=getSeats&scheduleId=SC-0001
 */
function doGet(e) {
  const page = e.parameter.page;
  const action = e.parameter.action;

  // Serve HTML pages
  if (page === 'booking') return htmlResponse_(PAGES.BOOKING);
  if (page === 'admin')   return htmlResponse_(PAGES.ADMIN);

  // API routing
  try {
    switch (action) {
      // Public APIs
      case 'getSchedules':        return jsonResponse_(getSchedules());
      case 'getScheduleSeats':   return jsonResponse_(getSeatsBySchedule(e.parameter.scheduleId));
      case 'getBookingDetails':  return jsonResponse_(getBookingDetails(e.parameter.bookingId));

      // Protected: require token
      case 'getAdminStats':       return requireToken_(action, e, () => getAdminStats());
      case 'getAdminBookings':    return requireToken_(action, e, () => getAdminBookings(getFilterParams_(e)));
      case 'getAdminSchedules':   return requireToken_(action, e, () => getSchedules(getFilterParams_(e)));

      case 'adminLogin':          return jsonResponse_(adminLogin(e.parameter.email));

      default:
        // Default: show booking page
        return htmlResponse_(PAGES.BOOKING);
    }
  } catch (err) {
    console.error('doGet error:', err);
    return errorResponse_('Lỗi server: ' + err.message, 500);
  }
}

/**
 * doPost — Handles POST API calls (booking, admin actions).
 * Content-Type: application/json
 * Body: { action, data, token? }
 */
function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return errorResponse_('Invalid JSON body');
  }

  const { action, data, token } = body;

  try {
    switch (action) {
      // Public
      case 'saveBooking':  return jsonResponse_(saveBooking(data));

      // Protected
      case 'cancelBooking':     return requireToken_('cancelBooking', { parameter: { token } }, () => cancelBooking(data.bookingId));
      case 'updateBooking':     return requireToken_('updateBooking', { parameter: { token } }, () => updateBooking(data.bookingId, data.updates));
      case 'createSchedule':    return requireToken_('createSchedule', { parameter: { token } }, () => createSchedule(data));
      case 'updateSchedule':     return requireToken_('updateSchedule', { parameter: { token } }, () => updateSchedule(data.scheduleId, data.updates));
      case 'cancelSchedule':     return requireToken_('cancelSchedule', { parameter: { token } }, () => cancelSchedule(data.scheduleId));

      default:
        return errorResponse_('Unknown action: ' + action);
    }
  } catch (err) {
    console.error('doPost error:', err);
    return errorResponse_('Lỗi server: ' + err.message, 500);
  }
}

// ======================
//  MIDDLEWARE
// ======================

function requireToken_(action, e, fn) {
  const token = e.parameter.token;
  if (!token) return errorResponse_('Token required', 401);
  if (!validateAdminToken(token)) return errorResponse_('Token hết hạn hoặc không hợp lệ', 401);
  const result = fn();
  return jsonResponse_(result);
}

function getFilterParams_(e) {
  return {
    date:       e.parameter.date       || null,
    scheduleId: e.parameter.scheduleId  || null,
    phone:      e.parameter.phone       || null,
    status:     e.parameter.status      || null,
    search:     e.parameter.search      || null,
  };
}
