/**
 * Config.gs — Constants, API Key, Column Mappings
 * Sheet: VAN-TOUR-BOOKING
 */

// ======================
//  SECURITY
// ======================
const CONFIG = {
  API_KEY: 'VTB-' + Utilities.getUuidv4().substring(0, 8).toUpperCase(),
  ADMIN_EMAIL: Session.getActiveUser().getEmail(),
  ALLOWED_ADMIN_EMAILS: [], // Add admin emails here: ['admin@example.com']
};

// ======================
//  SHEET NAMES
// ======================
const SHEETS = {
  BOOKINGS:  'Bookings',
  SCHEDULES: 'Schedules',
  SETTINGS:  'Settings',
};

// ======================
//  BOOKINGS SHEET COLUMNS
// ======================
const BOOKING_COLS = {
  ID:             'A',  // BK-2024-XXXX (Unique Booking ID)
  SCHEDULE_ID:    'B',  // Reference to Schedules
  SEAT_NUMBER:    'C',  // 1-16
  PASSENGER_NAME: 'D',
  PHONE:          'E',
  EMAIL:          'F',
  PICKUP_POINT:   'G',
  DROPOFF_POINT:  'H',
  BOOKED_AT:      'I',  // Timestamp
  STATUS:         'J',  // CONFIRMED | CANCELLED | COMPLETED
  CONFIRM_CODE:   'K',  // 6-digit confirmation code
};

// ======================
//  SCHEDULES SHEET COLUMNS
// ======================
const SCHEDULE_COLS = {
  ID:           'A',  // SC-XXXX
  DEPARTURE_DATE:'B', // YYYY-MM-DD
  DEPARTURE_TIME:'C', // HH:MM
  PLATE_NUMBER: 'D',  // e.g., 43A-123.45
  DRIVER_NAME:  'E',
  DRIVER_PHONE: 'F',
  ROUTE_NAME:   'G',  // e.g., "Sài Gòn → Vũng Tàu"
  PRICE:        'H',  // VNĐ
  STATUS:       'I',  // ACTIVE | CANCELLED
  CREATED_AT:   'J',
};

// ======================
//  SETTINGS SHEET COLUMNS
// ======================
const SETTING_COLS = {
  KEY:   'A',
  VALUE: 'B',
};

// Default settings
const DEFAULT_SETTINGS = {
  'app_name':        'Van Tour Booking',
  'company_name':    'Van Tour Việt Nam',
  'contact_email':   'booking@vantour.vn',
  'contact_phone':    '0901 234 567',
  'currency':        'VND',
  'currency_symbol': '₫',
  'seats_per_vehicle': '16',
  'seat_layout':     '1-3-3-3-3',
};

// ======================
//  STATUS CONSTANTS
// ======================
const BOOKING_STATUS = {
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  COMPLETED: 'COMPLETED',
};

const SCHEDULE_STATUS = {
  ACTIVE:    'ACTIVE',
  CANCELLED: 'CANCELLED',
};

// ======================
//  HTML PAGE KEYS
// ======================
const PAGES = {
  BOOKING: 'BookingApp',
  ADMIN:   'AdminDashboard',
};
