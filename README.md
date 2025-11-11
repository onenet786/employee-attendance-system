# Employee Attendance and Payroll Management System

A comprehensive web-based attendance and payroll management system with biometric support.

## Features

- **Multiple Authentication Methods:**
  - Digital Persona URU4500 fingerprint scanner
  - Face detection with camera
  - Manual login with user ID

- **Attendance Terminal:**
  - Real-time check-in/check-out
  - Last 10 activities display
  - Employee photo, name, department
  - Working hours calculation
  - Status tracking (In/Out)

- **Check-out Reasons:**
  - Lunch
  - Tea
  - Personal work
  - Office work
  - Half Day
  - Duty Off (blocks re-entry until admin approval)

- **Role-based Access:**
  - `att_only`: Attendance terminal only
  - `admin`: Full system access

- **Admin Features:**
  - Employee management (Add/Edit)
  - Daily/Weekly/Monthly reports
  - Payroll management
  - Attendance oversight

## 🚀 Quick Start

### Prerequisites
- Node.js 14+ 
- SQL Server 2016+
- Digital Persona URU4500 (optional)
- Web camera for face detection (optional)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/employee-attendance-system.git
   cd employee-attendance-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Database Setup**
   - Create a SQL Server database named `EmpAttDB`
   - Run the schema script in SQL Server Management Studio:
     ```sql
     -- Execute: database/schema.sql
     ```
   - Optionally insert sample data:
     ```sql
     -- Execute: database/sample_data.sql
     ```

4. **Environment Configuration**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env with your database credentials
   DB_SERVER=localhost
   DB_DATABASE=EMPATTDB
   DB_USER=your_username
   DB_PASSWORD=your_password
   DB_PORT=1433
   JWT_SECRET=your_super_secret_key
   ```

5. **Create Admin User**
   ```bash
   # Create initial admin user (admin/admin123)
   node fix-admin-password.js
   
   # Create test terminal user (EMP001/test123)
   node create-test-users.js
   ```

6. **Start the Application**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

7. **Access the Application**
   - Login Page: `http://localhost:3000`
   - Admin Dashboard: `http://localhost:3000/admin` (admin/admin123)
   - Attendance Terminal: `http://localhost:3000/terminal` (EMP001/test123)

## 🔑 Default Login Credentials

After setup completion:

**Admin Access:**
- Username: `admin`
- Password: `admin123`
- Access: Full admin dashboard

**Terminal User (Sample):**
- Username: `EMP001` 
- Password: `test123`
- Access: Attendance terminal only

⚠️ **Important**: Change default passwords before production deployment!

## 📂 Project Structure

```
├── config/
│   └── database.js          # Database connection
├── controllers/             # Business logic
├── database/               # SQL scripts
├── middleware/             # Authentication middleware  
├── models/                 # Data models
├── public/                 # Static files (CSS, JS, uploads)
├── routes/                 # API routes
├── views/                  # HTML pages
├── .env.example           # Environment template
├── package.json           # Dependencies
└── server.js              # Main application
```

## 🔧 Available Scripts

```bash
npm start          # Start production server
npm run dev        # Start development server  
npm run test-db    # Test database connection
npm run setup      # Setup database and users
```

## Configuration

### Environment Variables (.env)
```env
PORT=3000
NODE_ENV=development
DB_SERVER=localhost
DB_DATABASE=EMPATTDB
DB_USER=your_db_user
DB_PASSWORD=your_db_password
JWT_SECRET=your_jwt_secret
MAX_FILE_SIZE=5MB
ENABLE_FINGERPRINT=true
ENABLE_FACE_DETECTION=true
```

## 📊 API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User authentication
- `GET /api/auth/verify` - Verify JWT token
- `POST /api/auth/logout` - User logout

### Attendance Endpoints  
- `GET /api/attendance/status/:empId` - Get employee status
- `POST /api/attendance/checkin` - Employee check-in
- `POST /api/attendance/checkout` - Employee check-out
- `GET /api/attendance/history/:empId` - Attendance history

### Admin Endpoints
- `GET /api/admin/employees` - Get all employees
- `POST /api/admin/employees` - Create employee
- `PUT /api/admin/employees/:id` - Update employee
- `GET /api/admin/attendance` - Attendance reports
- `GET /api/admin/payroll` - Payroll data

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Role-Based Access Control**: Admin vs Terminal user permissions
- **Password Hashing**: bcrypt for secure password storage
- **Rate Limiting**: API endpoint protection
- **Input Validation**: SQL injection prevention
- **CORS Protection**: Cross-origin request security

## 🚀 Deployment

### Production Setup
1. Set `NODE_ENV=production`
2. Configure production database
3. Update JWT secret
4. Set up SSL/HTTPS
5. Configure reverse proxy (nginx)
6. Use process manager (PM2)

```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start server.js --name attendance-system
pm2 save
pm2 startup
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 🐛 Troubleshooting

### Common Issues

**Database Connection Error:**
```bash
# Test database connection
node test-db-connection.js
```

**Port Already in Use:**
```bash
# Kill existing Node processes
taskkill /F /IM node.exe
```

**Login Issues:**
- Use debug page: `http://localhost:3000/debug`
- Check browser console for errors
- Verify database user credentials

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with modern web technologies
- Inspired by real-world attendance management needs
- Community-driven development

---

**Made with ❤️ for efficient workplace management**