const { database } = require('../config/database');

class Employee {
    static async findAll() {
        const query = `
            SELECT 
                e.emp_id, e.emp_code, e.first_name, e.last_name,
                e.email, e.phone, e.position, e.hire_date, e.salary,
                e.photo_path, e.is_active,
                d.dept_name
            FROM employees e
            LEFT JOIN departments d ON e.dept_id = d.dept_id
            ORDER BY e.first_name, e.last_name
        `;
        const result = await database.query(query);
        return result.recordset;
    }

    static async findById(emp_id) {
        const query = `
            SELECT 
                e.emp_id, e.emp_code, e.first_name, e.last_name,
                e.email, e.phone, e.position, e.hire_date, e.salary,
                e.photo_path, e.is_active, e.dept_id,
                d.dept_name
            FROM employees e
            LEFT JOIN departments d ON e.dept_id = d.dept_id
            WHERE e.emp_id = @emp_id
        `;
        const result = await database.query(query, { emp_id });
        return result.recordset[0];
    }

    static async findByCode(emp_code) {
        const query = `
            SELECT 
                e.emp_id, e.emp_code, e.first_name, e.last_name,
                e.email, e.phone, e.position, e.hire_date, e.salary,
                e.photo_path, e.is_active, e.dept_id, e.can_checkin_after_dutyoff,
                d.dept_name
            FROM employees e
            LEFT JOIN departments d ON e.dept_id = d.dept_id
            WHERE e.emp_code = @emp_code AND e.is_active = 1
        `;
        const result = await database.query(query, { emp_code });
        return result.recordset[0];
    }

    static async create(employeeData) {
        const {
            emp_code, first_name, last_name, email, phone,
            dept_id, position, hire_date, salary, hourly_rate, photo_path
        } = employeeData;

        const query = `
            INSERT INTO employees 
            (emp_code, first_name, last_name, email, phone, dept_id, 
             position, hire_date, salary, hourly_rate, photo_path)
            OUTPUT INSERTED.emp_id
            VALUES 
            (@emp_code, @first_name, @last_name, @email, @phone, @dept_id,
             @position, @hire_date, @salary, @hourly_rate, @photo_path)
        `;

        const result = await database.query(query, {
            emp_code, first_name, last_name, email, phone,
            dept_id, position, hire_date, salary, hourly_rate, photo_path
        });

        return result.recordset[0].emp_id;
    }

    static async update(emp_id, employeeData) {
        const {
            emp_code, first_name, last_name, email, phone,
            dept_id, position, hire_date, salary, hourly_rate, photo_path
        } = employeeData;

        const query = `
            UPDATE employees SET
                emp_code = @emp_code,
                first_name = @first_name,
                last_name = @last_name,
                email = @email,
                phone = @phone,
                dept_id = @dept_id,
                position = @position,
                hire_date = @hire_date,
                salary = @salary,
                hourly_rate = @hourly_rate,
                photo_path = @photo_path,
                updated_at = GETDATE()
            WHERE emp_id = @emp_id
        `;

        await database.query(query, {
            emp_id, emp_code, first_name, last_name, email, phone,
            dept_id, position, hire_date, salary, hourly_rate, photo_path
        });

        return true;
    }

    static async delete(emp_id) {
        const query = `
            UPDATE employees 
            SET is_active = 0, updated_at = GETDATE()
            WHERE emp_id = @emp_id
        `;
        await database.query(query, { emp_id });
        return true;
    }

    static async getCurrentStatus(emp_id) {
        const query = `
            SELECT * FROM vw_current_attendance 
            WHERE emp_id = @emp_id
        `;
        const result = await database.query(query, { emp_id });
        return result.recordset[0];
    }
}

module.exports = Employee;