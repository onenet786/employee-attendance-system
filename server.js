const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const { database } = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth');
const attendanceRoutes = require('./routes/attendance');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
    origin: process.env.NODE_ENV === 'production' ? 
        ['https://yourdomain.com'] : 
        ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    trustProxy: process.env.NODE_ENV === 'production' // Only trust proxy in production
});
app.use('/api/', limiter);

// Authentication rate limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 auth requests per windowMs
    message: 'Too many authentication attempts, please try again later.',
    trustProxy: process.env.NODE_ENV === 'production' // Only trust proxy in production
});
app.use('/api/auth/login', authLimiter);

// Middleware
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Trust proxy for correct IP address (only in production)
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', true);
} else {
    // In development, don't trust proxy to avoid rate limiter warnings
    app.set('trust proxy', false);
}

// Add request IP to req object
app.use((req, res, next) => {
    if (process.env.NODE_ENV === 'production') {
        req.ip = req.headers['x-forwarded-for'] || 
                 req.connection.remoteAddress || 
                 req.socket.remoteAddress ||
                 (req.connection.socket ? req.connection.socket.remoteAddress : null);
    } else {
        // In development, use direct connection IP
        req.ip = req.connection.remoteAddress || req.socket.remoteAddress || '127.0.0.1';
    }
    next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/admin', adminRoutes);

// Serve frontend files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/terminal', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'terminal.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin.html'));
});

// Debug login page (development only)
app.get('/debug', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'debug-login.html'));
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    
    // Multer errors
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            success: false,
            error: 'File too large. Maximum size is 5MB.'
        });
    }
    
    res.status(err.status || 500).json({
        success: false,
        error: process.env.NODE_ENV === 'production' ? 
            'Something went wrong!' : 
            err.message
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'API endpoint not found'
    });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    try {
        await database.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
    }
});

process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully...');
    try {
        await database.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
    }
});

// Start server
async function startServer() {
    try {
        // Test database connection (make it optional)
        try {
            await database.connect();
            console.log('✅ Database connected successfully');
        } catch (dbError) {
            console.warn('⚠️ Database connection failed:', dbError.message);
            console.warn('⚠️ Server will start without database connection');
            console.warn('⚠️ Please check your SQL Server configuration in .env file');
        }
        
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📱 Attendance Terminal: http://localhost:${PORT}/terminal`);
            console.log(`👨‍💼 Admin Dashboard: http://localhost:${PORT}/admin`);
            console.log(`🏠 Login Page: http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;