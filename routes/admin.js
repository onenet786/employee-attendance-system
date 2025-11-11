const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const PayrollController = require('../controllers/payrollController');
const { authenticateToken, authorizeAdmin } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/')
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'employee-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// All admin routes require admin authentication
router.use(authenticateToken);
router.use(authorizeAdmin);

// Dashboard
router.get('/dashboard/stats', AdminController.getDashboardStats);

// Employee management
router.get('/employees', AdminController.getAllEmployees);
router.get('/employees/:emp_id', AdminController.getEmployee);
router.post('/employees', upload.single('photo'), AdminController.createEmployee);
router.put('/employees/:emp_id', upload.single('photo'), AdminController.updateEmployee);
router.delete('/employees/:emp_id', AdminController.deleteEmployee);

// Allow employee to check in after duty off
router.post('/employees/:emp_id/allow-checkin', AdminController.allowEmployeeCheckin);

// Reference data
router.get('/departments', AdminController.getDepartments);
router.get('/checkout-reasons', AdminController.getCheckoutReasons);

// Payroll management
router.post('/payroll/generate', PayrollController.generatePayroll);
router.get('/payroll/data', PayrollController.getPayrollData);
router.get('/payroll/employee/:emp_id', PayrollController.getEmployeePayroll);
router.post('/payroll/approve', PayrollController.approvePayroll);
router.get('/payroll/summary', PayrollController.getPayrollSummary);

module.exports = router;