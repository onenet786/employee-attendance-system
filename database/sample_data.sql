-- Sample Data for Employee Attendance System
USE EmpAttDB;
GO

-- Insert sample employees
DECLARE @it_dept_id INT, @hr_dept_id INT;
SELECT @it_dept_id = dept_id FROM departments WHERE dept_name = 'IT';
SELECT @hr_dept_id = dept_id FROM departments WHERE dept_name = 'HR';

IF NOT EXISTS (SELECT * FROM employees WHERE emp_code = 'EMP001')
BEGIN
    INSERT INTO employees (emp_code, first_name, last_name, email, phone, dept_id, position, hire_date, salary, hourly_rate)
    VALUES 
    ('EMP001', 'John', 'Smith', 'john.smith@company.com', '+1234567890', @it_dept_id, 'Software Developer', '2023-01-15', 75000.00, 36.06),
    ('EMP002', 'Sarah', 'Johnson', 'sarah.johnson@company.com', '+1234567891', @hr_dept_id, 'HR Manager', '2023-02-01', 65000.00, 31.25),
    ('EMP003', 'Mike', 'Davis', 'mike.davis@company.com', '+1234567892', @it_dept_id, 'System Administrator', '2023-03-10', 70000.00, 33.65),
    ('EMP004', 'Lisa', 'Anderson', 'lisa.anderson@company.com', '+1234567893', @hr_dept_id, 'HR Assistant', '2023-04-05', 45000.00, 21.63);
END
GO

-- Insert admin user
IF NOT EXISTS (SELECT * FROM users WHERE username = 'admin')
BEGIN
    -- Password is 'admin123' (you should hash this properly in production)
    INSERT INTO users (username, password_hash, user_type)
    VALUES ('admin', '$2b$10$rQj7fF7l0Fk.QjKl3fxKqO7LQjKl3fxKqO7LQjKl3fxKqO7LQjKl3f', 'admin');
END
GO

-- Insert attendance terminal users for each employee
DECLARE @emp_id INT;
DECLARE emp_cursor CURSOR FOR 
    SELECT emp_id, emp_code FROM employees WHERE emp_id NOT IN (SELECT ISNULL(employee_id, 0) FROM users);

OPEN emp_cursor;
FETCH NEXT FROM emp_cursor INTO @emp_id, @emp_code;

WHILE @@FETCH_STATUS = 0
BEGIN
    INSERT INTO users (username, password_hash, user_type, employee_id)
    VALUES (@emp_code, '$2b$10$defaulthash', 'att_only', @emp_id);
    
    FETCH NEXT FROM emp_cursor INTO @emp_id, @emp_code;
END

CLOSE emp_cursor;
DEALLOCATE emp_cursor;
GO

-- Insert sample attendance data for current week
DECLARE @current_date DATE = CAST(GETDATE() AS DATE);
DECLARE @start_of_week DATE = DATEADD(DAY, -DATEPART(WEEKDAY, @current_date) + 1, @current_date);

DECLARE @date_counter DATE = @start_of_week;
DECLARE @employee_id INT = 1;

WHILE @date_counter <= @current_date AND DATEPART(WEEKDAY, @date_counter) <= 5 -- Weekdays only
BEGIN
    WHILE @employee_id <= 4
    BEGIN
        IF @date_counter < @current_date -- Don't insert for today, let it be live
        BEGIN
            INSERT INTO attendance (emp_id, date, checkin_time, checkout_time, total_hours, status)
            VALUES 
            (
                @employee_id,
                @date_counter,
                DATEADD(MINUTE, ABS(CHECKSUM(NEWID()) % 30), DATEADD(HOUR, 8, @date_counter)), -- Random check-in between 8:00-8:30 AM
                DATEADD(MINUTE, ABS(CHECKSUM(NEWID()) % 60), DATEADD(HOUR, 17, @date_counter)), -- Random check-out between 5:00-6:00 PM
                8.5 + (ABS(CHECKSUM(NEWID()) % 100) / 100.0), -- Random hours between 8.5-9.5
                'Out'
            );
        END
        SET @employee_id = @employee_id + 1;
    END
    
    SET @employee_id = 1;
    SET @date_counter = DATEADD(DAY, 1, @date_counter);
END
GO

PRINT 'Sample data inserted successfully!';