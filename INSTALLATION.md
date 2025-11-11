# Employee Attendance and Payroll Management System - Installation Guide

## Prerequisites

Before installing the system, ensure you have the following installed:

- **Node.js** (version 14 or higher)
- **SQL Server** (2016 or higher)
- **npm** (comes with Node.js)
- **Digital Persona URU4500 SDK** (optional, for fingerprint functionality)

## Installation Steps

### 1. Download and Extract

1. Download the project files
2. Extract to your web server directory (e.g., `e:\xampp\htdocs\SHOPPE-ATT\attendance-system`)

### 2. Install Dependencies

Open command prompt/terminal in the project directory and run:

```bash
npm install
```

### 3. Database Setup

1. **Create Database:**
   - Open SQL Server Management Studio
   - Connect to your SQL Server instance
   - Run the script: `database/schema.sql`
   - Run the script: `database/sample_data.sql` (for demo data)

2. **Configure Database Connection:**
   - Copy `.env.example` to `.env`
   - Update the database configuration in `.env`:

```env
DB_SERVER=localhost
DB_DATABASE=EmployeeAttendanceDB
DB_USER=sa
DB_PASSWORD=your_password_here
DB_PORT=1433
DB_TRUST_SERVER_CERTIFICATE=true
```

### 4. Configure Environment Variables

Update the `.env` file with your specific configuration:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# JWT Secret (change this to a secure random string)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production

# Session Secret (change this to a secure random string)
SESSION_SECRET=your_session_secret_key

# File Upload Configuration
MAX_FILE_SIZE=5MB
UPLOAD_PATH=./public/uploads

# Biometric Configuration
ENABLE_FINGERPRINT=true
ENABLE_FACE_DETECTION=true

# Company Settings
COMPANY_NAME=Your Company Name
WORKING_HOURS_PER_DAY=8
OVERTIME_RATE=1.5
```

### 5. Create Required Directories

Ensure the following directories exist and have write permissions:

```
public/uploads/
logs/
```

### 6. Start the Application

1. **Development Mode:**
```bash
npm run dev
```

2. **Production Mode:**
```bash
npm start
```

### 7. Access the Application

Open your web browser and navigate to:

- **Login Page:** `http://localhost:3000`
- **Attendance Terminal:** `http://localhost:3000/terminal`
- **Admin Dashboard:** `http://localhost:3000/admin`

## Default Login Credentials

### Admin User
- **Username:** `admin`
- **Password:** `admin123`

### Employee Users
- **Username:** Employee code (e.g., `EMP001`)
- **Password:** Employee code (e.g., `EMP001`)

**⚠️ Important:** Change default passwords after first login!

## Biometric Setup (Optional)

### Digital Persona URU4500 Fingerprint Scanner

1. **Install SDK:**
   - Download Digital Persona URU4500 SDK from manufacturer
   - Install according to manufacturer instructions
   - Ensure SDK libraries are accessible to the application

2. **Configure Integration:**
   - Update `public/js/biometric.js` with actual SDK integration
   - Test scanner connectivity

### Face Detection

1. **Install face-api.js models:**
   - Download face-api.js model files
   - Place in `public/models/` directory
   - Ensure camera permissions are granted

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Verify SQL Server is running
   - Check connection string in `.env`
   - Ensure database exists and user has permissions

2. **Port Already in Use**
   - Change PORT in `.env` file
   - Or stop the service using the port

3. **File Upload Issues**
   - Ensure `public/uploads/` directory exists
   - Check directory permissions

4. **Biometric Devices Not Working**
   - Verify device drivers are installed
   - Check device permissions
   - Ensure SDK integration is complete

### Log Files

Check log files for detailed error information:
- Application logs: `logs/app.log`
- Error logs: `logs/error.log`

## Security Considerations

1. **Change Default Passwords**
2. **Use HTTPS in Production**
3. **Configure Firewall Rules**
4. **Regular Database Backups**
5. **Update Dependencies Regularly**

## Support

For technical support or questions:
- Check documentation in the `docs/` folder
- Review error logs
- Contact system administrator

---

## Features Overview

### ✅ Completed Features

1. **Authentication System**
   - Role-based login (admin/att_only)
   - JWT token authentication
   - Session management

2. **Attendance Terminal**
   - Multiple authentication methods (Manual, Fingerprint, Face)
   - Real-time check-in/check-out
   - Reason-based checkout
   - Activity logging

3. **Admin Dashboard**
   - Employee management
   - Attendance monitoring
   - Reporting system
   - Dashboard statistics

4. **Database Integration**
   - Complete SQL Server schema
   - Sample data
   - Stored procedures for attendance processing

5. **Frontend Interface**
   - Responsive design
   - Modern UI/UX
   - Real-time updates

6. **Biometric Integration Framework**
   - Digital Persona URU4500 integration structure
   - Face detection framework
   - Extensible for other biometric devices

### 🔄 Pending Implementation

1. **Payroll Calculations**
   - Salary computation
   - Overtime calculations
   - Deductions management

2. **Advanced Reporting**
   - PDF/Excel export
   - Custom report builder
   - Email notifications

3. **System Administration**
   - Backup/restore functionality
   - System logs viewer
   - Performance monitoring

---

**System Version:** 1.0.0  
**Last Updated:** November 2025