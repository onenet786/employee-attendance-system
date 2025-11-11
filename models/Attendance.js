const { database } = require('../config/database');

class Attendance {
    static async processAttendance(emp_id, action_type, options = {}) {
        const {
            checkout_reason_id = null,
            auth_method = 'manual',
            terminal_id = null,
            ip_address = null
        } = options;

        try {
            const result = await database.execute('sp_ProcessAttendance', {
                emp_id,
                action_type,
                checkout_reason_id,
                auth_method,
                terminal_id,
                ip_address
            });

            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }

    static async getCurrentStatus(emp_id) {
        const query = `
            SELECT 
                a.status,
                a.checkin_time,
                a.checkout_time,
                a.total_hours,
                cr.reason_name as checkout_reason,
                CASE 
                    WHEN a.checkout_time IS NULL AND a.checkin_time IS NOT NULL 
                    THEN DATEDIFF(MINUTE, a.checkin_time, GETDATE()) / 60.0
                    ELSE a.total_hours 
                END AS current_hours
            FROM attendance a
            LEFT JOIN checkout_reasons cr ON a.checkout_reason_id = cr.reason_id
            WHERE a.emp_id = @emp_id AND a.date = CAST(GETDATE() AS DATE)
        `;
        
        const result = await database.query(query, { emp_id });
        return result.recordset[0];
    }

    static async getTodayActivities() {
        const query = `
            SELECT TOP 10
                e.emp_code,
                e.first_name + ' ' + e.last_name AS full_name,
                e.photo_path,
                d.dept_name,
                al.action_type,
                al.action_time,
                cr.reason_name as checkout_reason,
                al.auth_method
            FROM attendance_logs al
            JOIN employees e ON al.emp_id = e.emp_id
            JOIN departments d ON e.dept_id = d.dept_id
            LEFT JOIN checkout_reasons cr ON al.checkout_reason_id = cr.reason_id
            WHERE CAST(al.action_time AS DATE) = CAST(GETDATE() AS DATE)
            ORDER BY al.action_time DESC
        `;
        
        const result = await database.query(query);
        return result.recordset;
    }

    static async getCurrentAttendanceStatus() {
        const query = `SELECT * FROM vw_current_attendance ORDER BY last_activity DESC`;
        const result = await database.query(query);
        return result.recordset;
    }

    static async getEmployeeAttendance(emp_id, start_date, end_date) {
        const query = `
            SELECT 
                a.date,
                a.checkin_time,
                a.checkout_time,
                a.total_hours,
                a.overtime_hours,
                a.status,
                cr.reason_name as checkout_reason
            FROM attendance a
            LEFT JOIN checkout_reasons cr ON a.checkout_reason_id = cr.reason_id
            WHERE a.emp_id = @emp_id 
                AND a.date >= @start_date 
                AND a.date <= @end_date
            ORDER BY a.date DESC
        `;
        
        const result = await database.query(query, { emp_id, start_date, end_date });
        return result.recordset;
    }

    static async getDailyReport(report_date) {
        const query = `
            SELECT 
                e.emp_code,
                e.first_name + ' ' + e.last_name AS full_name,
                d.dept_name,
                a.checkin_time,
                a.checkout_time,
                a.total_hours,
                a.overtime_hours,
                a.status,
                cr.reason_name as checkout_reason
            FROM employees e
            LEFT JOIN attendance a ON e.emp_id = a.emp_id AND a.date = @report_date
            LEFT JOIN departments d ON e.dept_id = d.dept_id
            LEFT JOIN checkout_reasons cr ON a.checkout_reason_id = cr.reason_id
            WHERE e.is_active = 1
            ORDER BY d.dept_name, e.first_name
        `;
        
        const result = await database.query(query, { report_date });
        return result.recordset;
    }

    static async getWeeklyReport(start_date, end_date) {
        const query = `
            SELECT 
                e.emp_code,
                e.first_name + ' ' + e.last_name AS full_name,
                d.dept_name,
                COUNT(a.date) as days_present,
                SUM(a.total_hours) as total_hours,
                SUM(a.overtime_hours) as total_overtime,
                AVG(a.total_hours) as avg_hours_per_day
            FROM employees e
            LEFT JOIN attendance a ON e.emp_id = a.emp_id 
                AND a.date >= @start_date 
                AND a.date <= @end_date
                AND a.status != 'Absent'
            LEFT JOIN departments d ON e.dept_id = d.dept_id
            WHERE e.is_active = 1
            GROUP BY e.emp_code, e.first_name, e.last_name, d.dept_name
            ORDER BY d.dept_name, e.first_name
        `;
        
        const result = await database.query(query, { start_date, end_date });
        return result.recordset;
    }

    static async getMonthlyReport(year, month) {
        const query = `
            SELECT 
                e.emp_code,
                e.first_name + ' ' + e.last_name AS full_name,
                d.dept_name,
                COUNT(a.date) as days_present,
                SUM(a.total_hours) as total_hours,
                SUM(a.overtime_hours) as total_overtime,
                AVG(a.total_hours) as avg_hours_per_day
            FROM employees e
            LEFT JOIN attendance a ON e.emp_id = a.emp_id 
                AND YEAR(a.date) = @year 
                AND MONTH(a.date) = @month
                AND a.status != 'Absent'
            LEFT JOIN departments d ON e.dept_id = d.dept_id
            WHERE e.is_active = 1
            GROUP BY e.emp_code, e.first_name, e.last_name, d.dept_name
            ORDER BY d.dept_name, e.first_name
        `;
        
        const result = await database.query(query, { year, month });
        return result.recordset;
    }
}

module.exports = Attendance;