const { database } = require('../config/database');

class Payroll {
    static async generatePayroll(empId, startDate, endDate) {
        const query = `
            SELECT 
                e.emp_id,
                e.emp_code,
                e.first_name + ' ' + e.last_name as full_name,
                e.salary,
                e.hourly_rate,
                SUM(CASE WHEN a.total_hours <= 8 THEN a.total_hours ELSE 8 END) as regular_hours,
                SUM(CASE WHEN a.total_hours > 8 THEN a.total_hours - 8 ELSE 0 END) as overtime_hours,
                SUM(a.total_hours) as total_hours,
                COUNT(a.date) as days_worked
            FROM employees e
            LEFT JOIN attendance a ON e.emp_id = a.emp_id 
                AND a.date >= @start_date 
                AND a.date <= @end_date 
                AND a.status != 'Absent'
            WHERE e.emp_id = @emp_id
            GROUP BY e.emp_id, e.emp_code, e.first_name, e.last_name, e.salary, e.hourly_rate
        `;

        const result = await database.query(query, {
            emp_id: empId,
            start_date: startDate,
            end_date: endDate
        });

        if (result.recordset.length === 0) {
            throw new Error('Employee not found');
        }

        const employee = result.recordset[0];
        return this.calculatePayroll(employee);
    }

    static calculatePayroll(employeeData) {
        const {
            emp_id,
            emp_code,
            full_name,
            salary,
            hourly_rate,
            regular_hours = 0,
            overtime_hours = 0,
            total_hours = 0,
            days_worked = 0
        } = employeeData;

        let regularPay = 0;
        let overtimePay = 0;

        if (salary && salary > 0) {
            // Salary-based calculation
            const workingDaysInMonth = 22; // Assuming 22 working days per month
            const dailyRate = salary / workingDaysInMonth;
            regularPay = days_worked * dailyRate;
            
            // Overtime for salaried employees (if any)
            if (overtime_hours > 0 && hourly_rate > 0) {
                overtimePay = overtime_hours * hourly_rate * parseFloat(process.env.OVERTIME_RATE || 1.5);
            }
        } else if (hourly_rate && hourly_rate > 0) {
            // Hourly-based calculation
            regularPay = regular_hours * hourly_rate;
            overtimePay = overtime_hours * hourly_rate * parseFloat(process.env.OVERTIME_RATE || 1.5);
        }

        const grossPay = regularPay + overtimePay;
        
        // Calculate deductions (basic example - 10% tax, 5% insurance)
        const taxDeduction = grossPay * 0.10;
        const insuranceDeduction = grossPay * 0.05;
        const totalDeductions = taxDeduction + insuranceDeduction;
        
        const netPay = grossPay - totalDeductions;

        return {
            emp_id,
            emp_code,
            full_name,
            regular_hours: parseFloat(regular_hours),
            overtime_hours: parseFloat(overtime_hours),
            total_hours: parseFloat(total_hours),
            days_worked: parseInt(days_worked),
            regular_pay: parseFloat(regularPay.toFixed(2)),
            overtime_pay: parseFloat(overtimePay.toFixed(2)),
            gross_pay: parseFloat(grossPay.toFixed(2)),
            tax_deduction: parseFloat(taxDeduction.toFixed(2)),
            insurance_deduction: parseFloat(insuranceDeduction.toFixed(2)),
            total_deductions: parseFloat(totalDeductions.toFixed(2)),
            net_pay: parseFloat(netPay.toFixed(2))
        };
    }

    static async savePayroll(payrollData, startDate, endDate) {
        const {
            emp_id,
            regular_hours,
            overtime_hours,
            total_hours,
            regular_pay,
            overtime_pay,
            gross_pay,
            total_deductions,
            net_pay
        } = payrollData;

        const query = `
            MERGE payroll AS target
            USING (SELECT @emp_id as emp_id, @start_date as start_date, @end_date as end_date) AS source
            ON target.emp_id = source.emp_id 
                AND target.pay_period_start = source.start_date 
                AND target.pay_period_end = source.end_date
            WHEN MATCHED THEN
                UPDATE SET
                    regular_hours = @regular_hours,
                    overtime_hours = @overtime_hours,
                    total_hours = @total_hours,
                    regular_pay = @regular_pay,
                    overtime_pay = @overtime_pay,
                    gross_pay = @gross_pay,
                    deductions = @deductions,
                    net_pay = @net_pay,
                    updated_at = GETDATE()
            WHEN NOT MATCHED THEN
                INSERT (emp_id, pay_period_start, pay_period_end, regular_hours, 
                       overtime_hours, total_hours, regular_pay, overtime_pay, 
                       gross_pay, deductions, net_pay)
                VALUES (@emp_id, @start_date, @end_date, @regular_hours, 
                       @overtime_hours, @total_hours, @regular_pay, @overtime_pay, 
                       @gross_pay, @deductions, @net_pay);
        `;

        await database.query(query, {
            emp_id,
            start_date: startDate,
            end_date: endDate,
            regular_hours,
            overtime_hours,
            total_hours,
            regular_pay,
            overtime_pay,
            gross_pay,
            deductions: total_deductions,
            net_pay
        });

        return true;
    }

    static async getPayrollData(startDate, endDate) {
        const query = `
            SELECT 
                p.*,
                e.emp_code,
                e.first_name + ' ' + e.last_name as full_name,
                d.dept_name
            FROM payroll p
            JOIN employees e ON p.emp_id = e.emp_id
            JOIN departments d ON e.dept_id = d.dept_id
            WHERE p.pay_period_start = @start_date 
                AND p.pay_period_end = @end_date
            ORDER BY d.dept_name, e.first_name
        `;

        const result = await database.query(query, {
            start_date: startDate,
            end_date: endDate
        });

        return result.recordset;
    }

    static async generateBulkPayroll(startDate, endDate) {
        // Get all active employees
        const employeesQuery = 'SELECT emp_id FROM employees WHERE is_active = 1';
        const employeesResult = await database.query(employeesQuery);
        
        const payrollResults = [];
        
        for (const employee of employeesResult.recordset) {
            try {
                const payrollData = await this.generatePayroll(employee.emp_id, startDate, endDate);
                await this.savePayroll(payrollData, startDate, endDate);
                payrollResults.push(payrollData);
            } catch (error) {
                console.error(`Failed to generate payroll for employee ${employee.emp_id}:`, error);
            }
        }

        return payrollResults;
    }
}

module.exports = Payroll;