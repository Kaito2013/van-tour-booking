/**
 * ScheduleService.gs — Business logic for schedule/trip management
 */

/**
 * Get all active schedules.
 * Optional filter: { date, search }
 */
function getSchedules(filters) {
  let schedules = getSheetData_(SHEETS.SCHEDULES)
    .filter(s => s.Status === SCHEDULE_STATUS.ACTIVE);

  if (filters) {
    if (filters.date) {
      schedules = schedules.filter(s => s.DepartureDate === filters.date);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      schedules = schedules.filter(s =>
        (s.RouteName && s.RouteName.toLowerCase().includes(q)) ||
        (s.PlateNumber && s.PlateNumber.toLowerCase().includes(q))
      );
    }
  }

  // Sort by date + time
  schedules.sort((a, b) => {
    const dateA = `${a.DepartureDate} ${a.DepartureTime}`;
    const dateB = `${b.DepartureDate} ${b.DepartureTime}`;
    return dateA.localeCompare(dateB);
  });

  return { success: true, schedules };
}

/**
 * Get a single schedule with seat availability summary.
 */
function getScheduleWithAvailability(scheduleId) {
  const schedule = findRowBy_(SHEETS.SCHEDULES, 'ID', scheduleId);
  if (!schedule) return { success: false, error: 'Chuyến xe không tồn tại.' };

  const seatsData = getSeatsBySchedule(scheduleId);
  const bookedCount = seatsData.seats.filter(s => s.status === 'BOOKED').length;

  return {
    success: true,
    schedule: {
      ...schedule,
      totalSeats: 16,
      bookedSeats: bookedCount,
      availableSeats: 16 - bookedCount,
    },
  };
}

/**
 * Create a new schedule.
 */
function createSchedule(data) {
  const errors = validateScheduleData_(data);
  if (errors.length > 0) return { success: false, errors };

  const scheduleId = generateScheduleId_();
  const now = formatDateTime_(new Date());

  appendRow_(SHEETS.SCHEDULES, [
    scheduleId,
    data.departureDate,
    data.departureTime,
    data.plateNumber.trim(),
    data.driverName ? data.driverName.trim() : '',
    data.driverPhone ? data.driverPhone.trim() : '',
    data.routeName.trim(),
    Number(data.price),
    SCHEDULE_STATUS.ACTIVE,
    now,
  ]);

  return { success: true, scheduleId };
}

/**
 * Update a schedule.
 */
function updateSchedule(scheduleId, updates) {
  const schedule = findRowBy_(SHEETS.SCHEDULES, 'ID', scheduleId);
  if (!schedule) return { success: false, error: 'Chuyến xe không tồn tại.' };

  const allowedFields = ['DepartureDate', 'DepartureTime', 'PlateNumber', 'DriverName',
    'DriverPhone', 'RouteName', 'Price', 'Status'];
  const cleanUpdates = {};
  allowedFields.forEach(f => {
    if (updates[f] !== undefined) {
      if (f === 'Price') cleanUpdates[f] = Number(updates[f]);
      else cleanUpdates[f] = updates[f].trim ? updates[f].trim() : updates[f];
    }
  });

  updateRow_(SHEETS.SCHEDULES, schedule._rowIndex, cleanUpdates);
  return { success: true, message: 'Cập nhật chuyến xe thành công.' };
}

/**
 * Cancel a schedule.
 */
function cancelSchedule(scheduleId) {
  const schedule = findRowBy_(SHEETS.SCHEDULES, 'ID', scheduleId);
  if (!schedule) return { success: false, error: 'Chuyến xe không tồn tại.' };

  // Cancel all active bookings on this schedule
  const bookings = getSheetData_(SHEETS.BOOKINGS)
    .filter(b => b.ScheduleID == scheduleId && b.Status === BOOKING_STATUS.CONFIRMED);

  bookings.forEach(b => {
    updateRow_(SHEETS.BOOKINGS, b._rowIndex, { Status: BOOKING_STATUS.CANCELLED });
  });

  updateRow_(SHEETS.SCHEDULES, schedule._rowIndex, { Status: SCHEDULE_STATUS.CANCELLED });

  return {
    success: true,
    message: `Đã hủy chuyến và ${bookings.length} đặt chỗ liên quan.`,
  };
}
