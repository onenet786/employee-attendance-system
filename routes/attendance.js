const express = require('express');
const router = express.Router();
const AttendanceController = require('../controllers/attendanceController');
const { authenticateToken, authorizeAttendanceOnly } = require('../middleware/auth');

// Attendance terminal routes (accessible by both admin and att_only users)
router.post('/checkin', authenticateToken, authorizeAttendanceOnly, AttendanceController.processCheckIn);
router.post('/checkout', authenticateToken, authorizeAttendanceOnly, AttendanceController.processCheckOut);
router.get('/today-activities', authenticateToken, authorizeAttendanceOnly, AttendanceController.getTodayActivities);
router.get('/current-status', authenticateToken, authorizeAttendanceOnly, AttendanceController.getCurrentStatus);
router.get('/employee/:emp_code/status', authenticateToken, authorizeAttendanceOnly, AttendanceController.getEmployeeStatus);

// Reporting routes (admin only will be handled in admin routes)
router.get('/reports/daily', authenticateToken, AttendanceController.getDailyReport);
router.get('/reports/weekly', authenticateToken, AttendanceController.getWeeklyReport);
router.get('/reports/monthly', authenticateToken, AttendanceController.getMonthlyReport);

module.exports = router;