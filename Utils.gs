/**
 * Utils.gs — Sheet CRUD helpers, validators, response formatters
 */

/**
 * Read all rows from a sheet and return as array of objects.
 * @param {string} sheetName
 * @returns {Array} Array of row objects
 */
function getSheetData_(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) return [];

  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  const headers = data[0];
  return data.slice(1).map((row, i) => {
    const obj = {};
    headers.forEach((h, j) => {
      obj[h] = row[j] instanceof Date ? formatDateTime_(row[j]) : row[j];
    });
    obj._rowIndex = i + 2; // 1-indexed, skip header row
    return obj;
  });
}

/**
 * Find a single row by a column key = value.
 * @param {string} sheetName
 * @param {string} columnHeader
 * @param {string|number} value
 * @returns {Object|null}
 */
function findRowBy_(sheetName, columnHeader, value) {
  const rows = getSheetData_(sheetName);
  return rows.find(r => r[columnHeader] == value) || null;
}

/**
 * Update specific columns of a row by row index.
 * @param {string} sheetName
 * @param {number} rowIndex  — 1-indexed
 * @param {Object} updates  — { ColumnHeader: newValue }
 */
function updateRow_(sheetName, rowIndex, updates) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

  Object.entries(updates).forEach(([colHeader, value]) => {
    const colIndex = headers.indexOf(colHeader) + 1;
    if (colIndex > 0) {
      sheet.getRange(rowIndex, colIndex).setValue(value);
    }
  });
}

/**
 * Append a new row to a sheet.
 * @param {string} sheetName
 * @param {Array} values — ordered to match header columns
 * @returns {number} new row index
 */
function appendRow_(sheetName, values) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  sheet.appendRow(values);
  return sheet.getLastRow();
}

/**
 * Delete a row by index.
 * @param {string} sheetName
 * @param {number} rowIndex — 1-indexed
 */
function deleteRow_(sheetName, rowIndex) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  sheet.deleteRow(rowIndex);
}

/**
 * Generate a unique booking ID: BK-YYYY-XXXX
 * @returns {string}
 */
function generateBookingId_() {
  const year = new Date().getFullYear();
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.BOOKINGS);
  const count = sheet.getLastRow(); // Approximate count
  const num = String(count).padStart(4, '0');
  return `BK-${year}-${num}`;
}

/**
 * Generate a 6-digit confirmation code.
 * @returns {string}
 */
function generateConfirmCode_() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Generate a unique schedule ID: SC-XXXX
 * @returns {string}
 */
function generateScheduleId_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SCHEDULES);
  const count = sheet.getLastRow();
  return `SC-${String(count).padStart(4, '0')}`;
}

// ======================
//  VALIDATORS
// ======================

function validateBookingData_(data) {
  const errors = [];

  if (!data.passengerName || data.passengerName.trim().length < 2) {
    errors.push('Tên khách hàng phải có ít nhất 2 ký tự.');
  }
  if (!data.phone || !/^0\d{9,10}$/.test(data.phone.replace(/\s/g, ''))) {
    errors.push('Số điện thoại không hợp lệ (phải bắt đầu bằng 0, 10-11 số).');
  }
  if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.push('Email không hợp lệ.');
  }
  if (!data.pickupPoint || data.pickupPoint.trim().length < 3) {
    errors.push('Điểm đón phải có ít nhất 3 ký tự.');
  }
  if (!data.dropoffPoint || data.dropoffPoint.trim().length < 3) {
    errors.push('Điểm trả phải có ít nhất 3 ký tự.');
  }
  if (!data.scheduleId) {
    errors.push('Vui lòng chọn chuyến xe.');
  }
  if (!data.seatNumber || data.seatNumber < 1 || data.seatNumber > 16) {
    errors.push('Số ghế không hợp lệ (1-16).');
  }

  return errors;
}

function validateScheduleData_(data) {
  const errors = [];

  if (!data.departureDate || !/^\d{4}-\d{2}-\d{2}$/.test(data.departureDate)) {
    errors.push('Ngày khởi hành không hợp lệ (YYYY-MM-DD).');
  }
  if (!data.departureTime || !/^\d{2}:\d{2}$/.test(data.departureTime)) {
    errors.push('Giờ khởi hành không hợp lệ (HH:MM).');
  }
  if (!data.plateNumber || data.plateNumber.trim().length < 5) {
    errors.push('Biển số xe không hợp lệ.');
  }
  if (!data.routeName || data.routeName.trim().length < 3) {
    errors.push('Tên tuyến đường không hợp lệ.');
  }
  if (!data.price || isNaN(Number(data.price)) || Number(data.price) <= 0) {
    errors.push('Giá vé phải là số dương.');
  }

  return errors;
}

// ======================
//  DATE HELPERS
// ======================

function formatDateTime_(date) {
  if (!(date instanceof Date)) return date;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${h}:${min}`;
}

function formatDate_(date) {
  if (!(date instanceof Date)) return date;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ======================
//  RESPONSE HELPERS
// ======================

function jsonResponse_(data, statusCode = 200) {
  const output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

function htmlResponse_(htmlFileName) {
  return HtmlService.createHtmlOutputFromFile(htmlFileName)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .setTitle('Van Tour Booking');
}

function errorResponse_(message, statusCode = 400) {
  return jsonResponse_({ success: false, error: message }, statusCode);
}

// ======================
//  LOCK FOR RACE CONDITION
// ======================

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000); // wait up to 5 seconds
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

// ======================
//  QR CODE (Google Charts API)
// ======================

function generateQRCodeUrl_(bookingId) {
  const base = 'https://api.qrserver.com/v1/create-qr-code/';
  const params = [
    'size=200x200',
    'data=' + encodeURIComponent(bookingId),
    'format=png',
    'margin=10',
  ].join('&');
  return base + '?' + params;
}
