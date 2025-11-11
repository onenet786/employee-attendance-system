const Payroll = require('../models/Payroll');

class PayrollController {
    static async generatePayroll(req, res) {
        try {
            const { start_date, end_date, emp_ids } = req.body;

            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    error: 'Start date and end date are required'
                });
            }

            let payrollResults;

            if (emp_ids && emp_ids.length > 0) {
                // Generate payroll for specific employees
                payrollResults = [];
                
                for (const empId of emp_ids) {
                    try {
                        const payrollData = await Payroll.generatePayroll(empId, start_date, end_date);
                        await Payroll.savePayroll(payrollData, start_date, end_date);
                        payrollResults.push(payrollData);
                    } catch (error) {
                        console.error(`Payroll generation failed for employee ${empId}:`, error);
                    }
                }
            } else {
                // Generate payroll for all employees
                payrollResults = await Payroll.generateBulkPayroll(start_date, end_date);
            }

            res.json({
                success: true,
                message: 'Payroll generated successfully',
                results: payrollResults,
                count: payrollResults.length
            });

        } catch (error) {
            console.error('Payroll generation error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to generate payroll'
            });
        }
    }

    static async getPayrollData(req, res) {
        try {
            const { start_date, end_date } = req.query;

            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    error: 'Start date and end date are required'
                });
            }

            const payrollData = await Payroll.getPayrollData(start_date, end_date);

            res.json({
                success: true,
                payroll: payrollData,
                period: { start_date, end_date }
            });

        } catch (error) {
            console.error('Get payroll data error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch payroll data'
            });
        }
    }

    static async getEmployeePayroll(req, res) {
        try {
            const { emp_id } = req.params;
            const { start_date, end_date } = req.query;

            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    error: 'Start date and end date are required'
                });
            }

            const payrollData = await Payroll.generatePayroll(emp_id, start_date, end_date);

            res.json({
                success: true,
                payroll: payrollData
            });

        } catch (error) {
            console.error('Get employee payroll error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch employee payroll'
            });
        }
    }

    static async approvePayroll(req, res) {
        try {
            const { payroll_ids } = req.body;

            if (!payroll_ids || payroll_ids.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Payroll IDs are required'
                });
            }

            const query = `
                UPDATE payroll 
                SET status = 'Approved', updated_at = GETDATE()
                WHERE payroll_id IN (${payroll_ids.map(() => '?').join(',')})
            `;

            await database.query(query, payroll_ids);

            res.json({
                success: true,
                message: 'Payroll approved successfully'
            });

        } catch (error) {
            console.error('Approve payroll error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to approve payroll'
            });
        }
    }

    static async getPayrollSummary(req, res) {
        try {
            const { year, month } = req.query;

            if (!year || !month) {
                return res.status(400).json({
                    success: false,
                    error: 'Year and month are required'
                });
            }

            const query = `
                SELECT 
                    COUNT(DISTINCT p.emp_id) as total_employees,
                    SUM(p.regular_pay) as total_regular_pay,
                    SUM(p.overtime_pay) as total_overtime_pay,
                    SUM(p.gross_pay) as total_gross_pay,
                    SUM(p.deductions) as total_deductions,
                    SUM(p.net_pay) as total_net_pay,
                    AVG(p.total_hours) as avg_hours_worked
                FROM payroll p
                WHERE YEAR(p.pay_period_start) = @year 
                    AND MONTH(p.pay_period_start) = @month
            `;

            const result = await database.query(query, { year, month });

            res.json({
                success: true,
                summary: result.recordset[0] || {}
            });

        } catch (error) {
            console.error('Get payroll summary error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch payroll summary'
            });
        }
    }
}

module.exports = PayrollController;