const jwt = require('jsonwebtoken');
const { database } = require('../config/database');

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

const authorizeAdmin = (req, res, next) => {
    if (req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
};

const authorizeAttendanceOnly = (req, res, next) => {
    if (req.user.user_type !== 'att_only' && req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Invalid user type' });
    }
    next();
};

const validateEmployee = async (req, res, next) => {
    try {
        const { emp_id } = req.body;
        
        if (!emp_id) {
            return res.status(400).json({ error: 'Employee ID is required' });
        }

        const result = await database.query(
            'SELECT emp_id, is_active, can_checkin_after_dutyoff FROM employees WHERE emp_id = @emp_id',
            { emp_id }
        );

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const employee = result.recordset[0];
        
        if (!employee.is_active) {
            return res.status(400).json({ error: 'Employee account is inactive' });
        }

        req.employee = employee;
        next();
    } catch (error) {
        console.error('Employee validation error:', error);
        res.status(500).json({ error: 'Employee validation failed' });
    }
};

module.exports = {
    authenticateToken,
    authorizeAdmin,
    authorizeAttendanceOnly,
    validateEmployee
};