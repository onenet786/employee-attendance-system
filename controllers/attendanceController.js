const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

class AttendanceController {
    static async processCheckIn(req, res) {
        try {
            const { emp_code, auth_method = 'manual' } = req.body;
            
            if (!emp_code) {
                return res.status(400).json({
                    success: false,
                    error: 'Employee code is required'
                });
            }

            // Find employee by code
            const employee = await Employee.findByCode(emp_code);
            
            if (!employee) {
                return res.status(404).json({
                    success: false,
                    error: 'Employee not found or inactive'
                });
            }

            // Check if employee can check in
            if (!employee.can_checkin_after_dutyoff) {
                return res.status(400).json({
                    success: false,
                    error: 'Employee is blocked from checking in. Admin approval required.'
                });
            }

            // Process check-in
            const result = await Attendance.processAttendance(
                employee.emp_id,
                'checkin',
                {
                    auth_method,
                    terminal_id: req.headers['terminal-id'] || 'web',
                    ip_address: req.ip
                }
            );

            // Get updated status
            const status = await Employee.getCurrentStatus(employee.emp_id);

            res.json({
                success: true,
                message: `Welcome ${employee.first_name}! Check-in successful.`,
                employee: {
                    emp_code: employee.emp_code,
                    name: `${employee.first_name} ${employee.last_name}`,
                    department: employee.dept_name,
                    photo_path: employee.photo_path
                },
                attendance: status
            });

        } catch (error) {
            console.error('Check-in error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Check-in failed'
            });
        }
    }

    static async processCheckOut(req, res) {
        try {
            const { emp_code, checkout_reason_id, auth_method = 'manual' } = req.body;
            
            if (!emp_code) {
                return res.status(400).json({
                    success: false,
                    error: 'Employee code is required'
                });
            }

            if (!checkout_reason_id) {
                return res.status(400).json({
                    success: false,
                    error: 'Checkout reason is required'
                });
            }

            // Find employee by code
            const employee = await Employee.findByCode(emp_code);
            
            if (!employee) {
                return res.status(404).json({
                    success: false,
                    error: 'Employee not found or inactive'
                });
            }

            // Process check-out
            const result = await Attendance.processAttendance(
                employee.emp_id,
                'checkout',
                {
                    checkout_reason_id,
                    auth_method,
                    terminal_id: req.headers['terminal-id'] || 'web',
                    ip_address: req.ip
                }
            );

            // Get updated status
            const status = await Employee.getCurrentStatus(employee.emp_id);

            res.json({
                success: true,
                message: `Goodbye ${employee.first_name}! Check-out successful.`,
                employee: {
                    emp_code: employee.emp_code,
                    name: `${employee.first_name} ${employee.last_name}`,
                    department: employee.dept_name,
                    photo_path: employee.photo_path
                },
                attendance: status
            });

        } catch (error) {
            console.error('Check-out error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Check-out failed'
            });
        }
    }

    static async getTodayActivities(req, res) {
        try {
            const activities = await Attendance.getTodayActivities();
            
            res.json({
                success: true,
                activities
            });

        } catch (error) {
            console.error('Get activities error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch today\'s activities'
            });
        }
    }

    static async getCurrentStatus(req, res) {
        try {
            const attendanceStatus = await Attendance.getCurrentAttendanceStatus();
            
            res.json({
                success: true,
                employees: attendanceStatus
            });

        } catch (error) {
            console.error('Get current status error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch current attendance status'
            });
        }
    }

    static async getEmployeeStatus(req, res) {
        try {
            const { emp_code } = req.params;
            
            const employee = await Employee.findByCode(emp_code);
            
            if (!employee) {
                return res.status(404).json({
                    success: false,
                    error: 'Employee not found'
                });
            }

            const status = await Employee.getCurrentStatus(employee.emp_id);
            
            res.json({
                success: true,
                employee: {
                    emp_code: employee.emp_code,
                    name: `${employee.first_name} ${employee.last_name}`,
                    department: employee.dept_name,
                    photo_path: employee.photo_path,
                    can_checkin: employee.can_checkin_after_dutyoff
                },
                attendance: status || {
                    status: 'Out',
                    checkin_time: null,
                    checkout_time: null,
                    hours_worked: 0,
                    checkout_reason: null
                }
            });

        } catch (error) {
            console.error('Get employee status error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch employee status'
            });
        }
    }

    static async getDailyReport(req, res) {
        try {
            const { date = new Date().toISOString().split('T')[0] } = req.query;
            
            const report = await Attendance.getDailyReport(date);
            
            res.json({
                success: true,
                date,
                report
            });

        } catch (error) {
            console.error('Daily report error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to generate daily report'
            });
        }
    }

    static async getWeeklyReport(req, res) {
        try {
            const { start_date, end_date } = req.query;
            
            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    error: 'Start date and end date are required'
                });
            }

            const report = await Attendance.getWeeklyReport(start_date, end_date);
            
            res.json({
                success: true,
                period: { start_date, end_date },
                report
            });

        } catch (error) {
            console.error('Weekly report error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to generate weekly report'
            });
        }
    }

    static async getMonthlyReport(req, res) {
        try {
            const { year, month } = req.query;
            
            if (!year || !month) {
                return res.status(400).json({
                    success: false,
                    error: 'Year and month are required'
                });
            }

            const report = await Attendance.getMonthlyReport(parseInt(year), parseInt(month));
            
            res.json({
                success: true,
                period: { year, month },
                report
            });

        } catch (error) {
            console.error('Monthly report error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to generate monthly report'
            });
        }
    }
}

module.exports = AttendanceController;