const Employee = require('../models/Employee');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { database } = require('../config/database');

class AdminController {
    static async getAllEmployees(req, res) {
        try {
            const employees = await Employee.findAll();
            
            res.json({
                success: true,
                employees
            });

        } catch (error) {
            console.error('Get all employees error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch employees'
            });
        }
    }

    static async getEmployee(req, res) {
        try {
            const { emp_id } = req.params;
            
            const employee = await Employee.findById(emp_id);
            
            if (!employee) {
                return res.status(404).json({
                    success: false,
                    error: 'Employee not found'
                });
            }

            res.json({
                success: true,
                employee
            });

        } catch (error) {
            console.error('Get employee error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch employee'
            });
        }
    }

    static async createEmployee(req, res) {
        try {
            const {
                emp_code, first_name, last_name, email, phone,
                dept_id, position, hire_date, salary, hourly_rate,
                create_user = true, username, password
            } = req.body;

            // Validate required fields
            if (!emp_code || !first_name || !last_name || !dept_id || !hire_date) {
                return res.status(400).json({
                    success: false,
                    error: 'Required fields: emp_code, first_name, last_name, dept_id, hire_date'
                });
            }

            // Create employee
            const emp_id = await Employee.create({
                emp_code, first_name, last_name, email, phone,
                dept_id, position, hire_date, salary, hourly_rate,
                photo_path: req.file ? `/uploads/${req.file.filename}` : null
            });

            // Create user account if requested
            if (create_user) {
                const userPassword = password || emp_code; // Default password is emp_code
                const userUsername = username || emp_code; // Default username is emp_code
                
                const saltRounds = 10;
                const password_hash = await bcrypt.hash(userPassword, saltRounds);

                await User.create({
                    username: userUsername,
                    password_hash,
                    user_type: 'att_only',
                    employee_id: emp_id
                });
            }

            res.status(201).json({
                success: true,
                message: 'Employee created successfully',
                emp_id
            });

        } catch (error) {
            console.error('Create employee error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to create employee'
            });
        }
    }

    static async updateEmployee(req, res) {
        try {
            const { emp_id } = req.params;
            const {
                emp_code, first_name, last_name, email, phone,
                dept_id, position, hire_date, salary, hourly_rate
            } = req.body;

            // Check if employee exists
            const existingEmployee = await Employee.findById(emp_id);
            
            if (!existingEmployee) {
                return res.status(404).json({
                    success: false,
                    error: 'Employee not found'
                });
            }

            // Update employee
            await Employee.update(emp_id, {
                emp_code, first_name, last_name, email, phone,
                dept_id, position, hire_date, salary, hourly_rate,
                photo_path: req.file ? `/uploads/${req.file.filename}` : existingEmployee.photo_path
            });

            res.json({
                success: true,
                message: 'Employee updated successfully'
            });

        } catch (error) {
            console.error('Update employee error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to update employee'
            });
        }
    }

    static async deleteEmployee(req, res) {
        try {
            const { emp_id } = req.params;

            // Check if employee exists
            const existingEmployee = await Employee.findById(emp_id);
            
            if (!existingEmployee) {
                return res.status(404).json({
                    success: false,
                    error: 'Employee not found'
                });
            }

            // Soft delete employee
            await Employee.delete(emp_id);

            res.json({
                success: true,
                message: 'Employee deleted successfully'
            });

        } catch (error) {
            console.error('Delete employee error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to delete employee'
            });
        }
    }

    static async getDepartments(req, res) {
        try {
            const query = 'SELECT * FROM departments ORDER BY dept_name';
            const result = await database.query(query);
            
            res.json({
                success: true,
                departments: result.recordset
            });

        } catch (error) {
            console.error('Get departments error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch departments'
            });
        }
    }

    static async getCheckoutReasons(req, res) {
        try {
            const query = 'SELECT * FROM checkout_reasons ORDER BY reason_name';
            const result = await database.query(query);
            
            res.json({
                success: true,
                reasons: result.recordset
            });

        } catch (error) {
            console.error('Get checkout reasons error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch checkout reasons'
            });
        }
    }

    static async allowEmployeeCheckin(req, res) {
        try {
            const { emp_id } = req.params;
            const { reason } = req.body;

            // Update employee to allow check-in
            const query = `
                UPDATE employees 
                SET can_checkin_after_dutyoff = 1, updated_at = GETDATE()
                WHERE emp_id = @emp_id
            `;
            
            await database.query(query, { emp_id });

            // Log the admin override
            const overrideQuery = `
                INSERT INTO admin_overrides (emp_id, override_date, override_type, admin_user_id, reason)
                VALUES (@emp_id, CAST(GETDATE() AS DATE), 'allow_checkin', @admin_user_id, @reason)
            `;
            
            await database.query(overrideQuery, {
                emp_id,
                admin_user_id: req.user.user_id,
                reason: reason || 'Admin allowed check-in after duty off'
            });

            res.json({
                success: true,
                message: 'Employee is now allowed to check in'
            });

        } catch (error) {
            console.error('Allow checkin error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to allow employee check-in'
            });
        }
    }

    static async getDashboardStats(req, res) {
        try {
            const today = new Date().toISOString().split('T')[0];
            
            // Get various statistics
            const queries = {
                totalEmployees: 'SELECT COUNT(*) as count FROM employees WHERE is_active = 1',
                presentToday: `SELECT COUNT(*) as count FROM attendance WHERE date = '${today}' AND status = 'In'`,
                absentToday: `SELECT COUNT(*) as count FROM employees WHERE is_active = 1 AND emp_id NOT IN (SELECT emp_id FROM attendance WHERE date = '${today}')`,
                totalDepartments: 'SELECT COUNT(*) as count FROM departments'
            };

            const results = await Promise.all(
                Object.values(queries).map(query => database.query(query))
            );

            const stats = {
                totalEmployees: results[0].recordset[0].count,
                presentToday: results[1].recordset[0].count,
                absentToday: results[2].recordset[0].count,
                totalDepartments: results[3].recordset[0].count
            };

            res.json({
                success: true,
                stats
            });

        } catch (error) {
            console.error('Dashboard stats error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch dashboard statistics'
            });
        }
    }
}

module.exports = AdminController;