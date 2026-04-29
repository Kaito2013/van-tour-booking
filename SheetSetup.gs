/**
 * SheetSetup.gs — Initialize Sheets, Headers, and Seed Data
 * Run setupSheet() once from the script editor or Custom Menu
 */

function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // --- Create Sheets if not exist ---
  createSheetIfNotExists_(ss, SHEETS.BOOKINGS, 20);
  createSheetIfNotExists_(ss, SHEETS.SCHEDULES, 20);
  createSheetIfNotExists_(ss, SHEETS.SETTINGS, 20);

  // --- Setup Headers ---
  setupBookingsHeaders_();
  setupSchedulesHeaders_();
  setupSettingsHeaders_();

  // --- Seed Default Settings ---
  seedSettings_();

  // --- Add Custom Menu ---
  onOpen();

  SpreadsheetApp.getUi().alert('✅ Sheet khởi tạo thành công! Vui lòng kiểm tra các tab.');
}

function createSheetIfNotExists_(ss, name, rowCount) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.deleteRows(1, sheet.getMaxRows());
    sheet.insertRows(1, rowCount);
  }
}

function setupBookingsHeaders_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.BOOKINGS);
  const headers = [
    'ID', 'ScheduleID', 'SeatNumber', 'PassengerName', 'Phone', 'Email',
    'PickupPoint', 'DropoffPoint', 'BookedAt', 'Status', 'ConfirmCode',
  ];
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function setupSchedulesHeaders_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SCHEDULES);
  const headers = [
    'ID', 'DepartureDate', 'DepartureTime', 'PlateNumber', 'DriverName',
    'DriverPhone', 'RouteName', 'Price', 'Status', 'CreatedAt',
  ];
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function setupSettingsHeaders_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SETTINGS);
  sheet.getRange(1, 1, 1, 2).setValues([['Key', 'Value']]);
  sheet.getRange(1, 1, 1, 2).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function seedSettings_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SETTINGS);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const existingKeys = data.slice(1).map(row => row[headers.indexOf('Key')]);

  Object.entries(DEFAULT_SETTINGS).forEach(([key, value]) => {
    if (!existingKeys.includes(key)) {
      sheet.appendRow([key, value]);
    }
  });
}

/**
 * Custom Menu — appears when opening the Sheet
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🚐 Van Tour App')
    .addItem('🔧 Khởi tạo Sheet', 'setupSheet')
    .addSeparator()
    .addItem('📋 Xem Web App (Booking)', 'openBookingApp')
    .addItem('🔐 Mở Admin Dashboard', 'openAdminApp')
    .addSeparator()
    .addItem('📅 Tạo Chuyến Mẫu', 'createSampleSchedule')
    .addToUi();
}

function openBookingApp() {
  const url = ScriptApp.getService().getUrl();
  const html = `<script>window.open('${url}?page=booking','_blank');google.script.host.close();</script>`;
  SpreadsheetApp.getUi().showModelessDialog(HtmlService.createHtmlOutput(html), 'Booking App');
}

function openAdminApp() {
  const url = ScriptApp.getService().getUrl();
  const html = `<script>window.open('${url}?page=admin','_blank');google.script.host.close();</script>`;
  SpreadsheetApp.getUi().showModelessDialog(HtmlService.createHtmlOutput(html), 'Admin Dashboard');
}

/**
 * Create a sample schedule for testing
 */
function createSampleSchedule() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = formatDate_(tomorrow);

  const schedules = [
    { time: '06:00', plate: '43A-123.45', route: 'Sài Gòn → Vũng Tàu', price: 250000 },
    { time: '08:00', plate: '43A-123.45', route: 'Sài Gòn → Vũng Tàu', price: 250000 },
    { time: '14:00', plate: '43A-678.90', route: 'Sài Gòn → Vũng Tàu', price: 250000 },
  ];

  schedules.forEach(s => {
    appendRow_(SHEETS.SCHEDULES, [
      generateScheduleId_(), dateStr, s.time, s.plate, 'Nguyễn Văn Tài',
      '0901 234 567', s.route, s.price, SCHEDULE_STATUS.ACTIVE, formatDateTime_(new Date()),
    ]);
  });

  SpreadsheetApp.getUi().alert(`✅ Đã tạo ${schedules.length} chuyến mẫu cho ngày ${dateStr}`);
}
