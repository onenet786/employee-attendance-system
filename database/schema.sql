-- Employee Attendance and Payroll Management System Database Schema
-- SQL Server Database Setup

USE master;
GO

-- Create Database
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'EmployeeAttendanceDB')
BEGIN
    CREATE DATABASE EmployeeAttendanceDB;
END
GO

USE EmployeeAttendanceDB;
GO

-- Create Departments Table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='departments' AND xtype='U')
BEGIN
    CREATE TABLE departments (
        dept_id INT IDENTITY(1,1) PRIMARY KEY,
        dept_name VARCHAR(100) NOT NULL UNIQUE,
        dept_description TEXT,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE()
    );
END
GO

-- Create Users Table (for login authentication)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' AND xtype='U')
BEGIN
    CREATE TABLE users (
        user_id INT IDENTITY(1,1) PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('admin', 'att_only')),
        employee_id INT NULL,
        is_active BIT DEFAULT 1,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE()
    );
END
GO

-- Create Employees Table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='employees' AND xtype='U')
BEGIN
    CREATE TABLE employees (
        emp_id INT IDENTITY(1,1) PRIMARY KEY,
        emp_code VARCHAR(20) NOT NULL UNIQUE,
        first_name VARCHAR(50) NOT NULL,
        last_name VARCHAR(50) NOT NULL,
        email VARCHAR(100) UNIQUE,
        phone VARCHAR(20),
        dept_id INT NOT NULL,
        position VARCHAR(100),
        hire_date DATE NOT NULL,
        salary DECIMAL(10,2),
        hourly_rate DECIMAL(10,2),
        photo_path VARCHAR(255),
        fingerprint_template TEXT,
        face_template TEXT,
        is_active BIT DEFAULT 1,
        can_checkin_after_dutyoff BIT DEFAULT 1,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
    );
END
GO

-- Create Check-out Reasons Table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='checkout_reasons' AND xtype='U')
BEGIN
    CREATE TABLE checkout_reasons (
        reason_id INT IDENTITY(1,1) PRIMARY KEY,
        reason_name VARCHAR(50) NOT NULL UNIQUE,
        blocks_reentry BIT DEFAULT 0,
        created_at DATETIME DEFAULT GETDATE()
    );
END
GO

-- Insert default checkout reasons
IF NOT EXISTS (SELECT * FROM checkout_reasons)
BEGIN
    INSERT INTO checkout_reasons (reason_name, blocks_reentry) VALUES 
    ('Lunch', 0),
    ('Tea', 0),
    ('Personal work', 0),
    ('Office work', 0),
    ('Half Day', 0),
    ('Duty Off', 1);
END
GO

-- Create Attendance Table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='attendance' AND xtype='U')
BEGIN
    CREATE TABLE attendance (
        attendance_id INT IDENTITY(1,1) PRIMARY KEY,
        emp_id INT NOT NULL,
        date DATE NOT NULL,
        checkin_time DATETIME,
        checkout_time DATETIME,
        checkout_reason_id INT NULL,
        total_hours DECIMAL(5,2),
        overtime_hours DECIMAL(5,2) DEFAULT 0,
        status VARCHAR(20) CHECK (status IN ('In', 'Out', 'Absent')),
        notes TEXT,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (emp_id) REFERENCES employees(emp_id),
        FOREIGN KEY (checkout_reason_id) REFERENCES checkout_reasons(reason_id),
        UNIQUE(emp_id, date)
    );
END
GO

-- Create Attendance Logs Table (for multiple check-ins/outs in a day)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='attendance_logs' AND xtype='U')
BEGIN
    CREATE TABLE attendance_logs (
        log_id INT IDENTITY(1,1) PRIMARY KEY,
        emp_id INT NOT NULL,
        action_type VARCHAR(10) CHECK (action_type IN ('checkin', 'checkout')),
        action_time DATETIME DEFAULT GETDATE(),
        checkout_reason_id INT NULL,
        auth_method VARCHAR(20) CHECK (auth_method IN ('fingerprint', 'face', 'manual')),
        terminal_id VARCHAR(50),
        ip_address VARCHAR(45),
        notes TEXT,
        FOREIGN KEY (emp_id) REFERENCES employees(emp_id),
        FOREIGN KEY (checkout_reason_id) REFERENCES checkout_reasons(reason_id)
    );
END
GO

-- Create Payroll Table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='payroll' AND xtype='U')
BEGIN
    CREATE TABLE payroll (
        payroll_id INT IDENTITY(1,1) PRIMARY KEY,
        emp_id INT NOT NULL,
        pay_period_start DATE NOT NULL,
        pay_period_end DATE NOT NULL,
        regular_hours DECIMAL(8,2) DEFAULT 0,
        overtime_hours DECIMAL(8,2) DEFAULT 0,
        total_hours DECIMAL(8,2) DEFAULT 0,
        regular_pay DECIMAL(10,2) DEFAULT 0,
        overtime_pay DECIMAL(10,2) DEFAULT 0,
        gross_pay DECIMAL(10,2) DEFAULT 0,
        deductions DECIMAL(10,2) DEFAULT 0,
        net_pay DECIMAL(10,2) DEFAULT 0,
        status VARCHAR(20) DEFAULT 'Draft' CHECK (status IN ('Draft', 'Approved', 'Paid')),
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (emp_id) REFERENCES employees(emp_id),
        UNIQUE(emp_id, pay_period_start, pay_period_end)
    );
END
GO

-- Create Admin Override Table (for duty off approvals)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='admin_overrides' AND xtype='U')
BEGIN
    CREATE TABLE admin_overrides (
        override_id INT IDENTITY(1,1) PRIMARY KEY,
        emp_id INT NOT NULL,
        override_date DATE NOT NULL,
        override_type VARCHAR(50) NOT NULL,
        admin_user_id INT NOT NULL,
        reason TEXT,
        created_at DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (emp_id) REFERENCES employees(emp_id),
        FOREIGN KEY (admin_user_id) REFERENCES users(user_id)
    );
END
GO

-- Create Indexes for better performance
CREATE INDEX IX_attendance_emp_date ON attendance(emp_id, date);
CREATE INDEX IX_attendance_logs_emp_time ON attendance_logs(emp_id, action_time);
CREATE INDEX IX_payroll_emp_period ON payroll(emp_id, pay_period_start, pay_period_end);
GO

-- Create Views for common queries
-- View: Current Day Attendance Status
CREATE OR ALTER VIEW vw_current_attendance AS
SELECT 
    e.emp_id,
    e.emp_code,
    e.first_name + ' ' + e.last_name AS full_name,
    e.photo_path,
    d.dept_name,
    a.status,
    a.checkin_time,
    a.checkout_time,
    cr.reason_name as checkout_reason,
    CASE 
        WHEN a.checkout_time IS NULL AND a.checkin_time IS NOT NULL 
        THEN DATEDIFF(MINUTE, a.checkin_time, GETDATE()) / 60.0
        ELSE a.total_hours 
    END AS hours_worked,
    (SELECT TOP 1 action_time FROM attendance_logs al 
     WHERE al.emp_id = e.emp_id 
     ORDER BY action_time DESC) AS last_activity
FROM employees e
LEFT JOIN attendance a ON e.emp_id = a.emp_id AND a.date = CAST(GETDATE() AS DATE)
LEFT JOIN departments d ON e.dept_id = d.dept_id
LEFT JOIN checkout_reasons cr ON a.checkout_reason_id = cr.reason_id
WHERE e.is_active = 1;
GO

-- View: Recent Attendance Logs
CREATE OR ALTER VIEW vw_recent_logs AS
SELECT TOP 10
    e.emp_code,
    e.first_name + ' ' + e.last_name AS full_name,
    al.action_type,
    al.action_time,
    cr.reason_name as checkout_reason,
    al.auth_method
FROM attendance_logs al
JOIN employees e ON al.emp_id = e.emp_id
LEFT JOIN checkout_reasons cr ON al.checkout_reason_id = cr.reason_id
WHERE CAST(al.action_time AS DATE) = CAST(GETDATE() AS DATE)
ORDER BY al.action_time DESC;
GO

-- Insert default admin user and sample data
IF NOT EXISTS (SELECT * FROM departments)
BEGIN
    INSERT INTO departments (dept_name, dept_description) VALUES 
    ('IT', 'Information Technology Department'),
    ('HR', 'Human Resources Department'),
    ('Finance', 'Finance Department'),
    ('Operations', 'Operations Department');
END
GO

-- Add foreign key constraint for users table after employees table is created
IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_users_employees')
BEGIN
    ALTER TABLE users 
    ADD CONSTRAINT FK_users_employees 
    FOREIGN KEY (employee_id) REFERENCES employees(emp_id);
END
GO

-- Create stored procedures for common operations
-- Procedure: Process Check-in/Check-out
CREATE OR ALTER PROCEDURE sp_ProcessAttendance
    @emp_id INT,
    @action_type VARCHAR(10),
    @checkout_reason_id INT = NULL,
    @auth_method VARCHAR(20) = 'manual',
    @terminal_id VARCHAR(50) = NULL,
    @ip_address VARCHAR(45) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @current_date DATE = CAST(GETDATE() AS DATE);
    DECLARE @current_time DATETIME = GETDATE();
    DECLARE @can_checkin BIT = 1;
    
    -- Check if employee is allowed to check in (not blocked by duty off)
    IF @action_type = 'checkin'
    BEGIN
        SELECT @can_checkin = can_checkin_after_dutyoff 
        FROM employees 
        WHERE emp_id = @emp_id;
        
        IF @can_checkin = 0
        BEGIN
            RAISERROR('Employee is blocked from checking in. Admin approval required.', 16, 1);
            RETURN;
        END
    END
    
    -- Log the attendance action
    INSERT INTO attendance_logs (emp_id, action_type, action_time, checkout_reason_id, auth_method, terminal_id, ip_address)
    VALUES (@emp_id, @action_type, @current_time, @checkout_reason_id, @auth_method, @terminal_id, @ip_address);
    
    -- Update or create attendance record
    IF @action_type = 'checkin'
    BEGIN
        -- Merge into attendance table
        MERGE attendance AS target
        USING (SELECT @emp_id as emp_id, @current_date as date) AS source
        ON target.emp_id = source.emp_id AND target.date = source.date
        WHEN MATCHED THEN
            UPDATE SET checkin_time = @current_time, status = 'In', updated_at = @current_time
        WHEN NOT MATCHED THEN
            INSERT (emp_id, date, checkin_time, status)
            VALUES (@emp_id, @current_date, @current_time, 'In');
            
        -- Reset check-in permission if it was blocked
        UPDATE employees 
        SET can_checkin_after_dutyoff = 1 
        WHERE emp_id = @emp_id;
    END
    ELSE IF @action_type = 'checkout'
    BEGIN
        -- Update checkout information
        UPDATE attendance 
        SET 
            checkout_time = @current_time,
            checkout_reason_id = @checkout_reason_id,
            status = 'Out',
            total_hours = DATEDIFF(MINUTE, checkin_time, @current_time) / 60.0,
            updated_at = @current_time
        WHERE emp_id = @emp_id AND date = @current_date;
        
        -- Check if checkout reason blocks re-entry
        DECLARE @blocks_reentry BIT = 0;
        SELECT @blocks_reentry = blocks_reentry 
        FROM checkout_reasons 
        WHERE reason_id = @checkout_reason_id;
        
        IF @blocks_reentry = 1
        BEGIN
            UPDATE employees 
            SET can_checkin_after_dutyoff = 0 
            WHERE emp_id = @emp_id;
        END
    END
    
    SELECT 'Success' as Status, 'Attendance recorded successfully' as Message;
END
GO

PRINT 'Database schema created successfully!';