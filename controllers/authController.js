const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

class AuthController {
    static async login(req, res) {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Username and password are required' 
                });
            }

            // Find user by username
            const user = await User.findByUsername(username);
            
            if (!user) {
                return res.status(401).json({ 
                    success: false,
                    error: 'Invalid username or password' 
                });
            }

            // Verify password
            const isValidPassword = await bcrypt.compare(password, user.password_hash);
            
            if (!isValidPassword) {
                return res.status(401).json({ 
                    success: false,
                    error: 'Invalid username or password' 
                });
            }

            // Generate JWT token
            const token = jwt.sign(
                {
                    user_id: user.user_id,
                    username: user.username,
                    user_type: user.user_type,
                    employee_id: user.employee_id
                },
                process.env.JWT_SECRET,
                { expiresIn: '8h' }
            );

            res.json({
                success: true,
                message: 'Login successful',
                token,
                user: {
                    user_id: user.user_id,
                    username: user.username,
                    user_type: user.user_type,
                    employee_id: user.employee_id,
                    emp_code: user.emp_code,
                    first_name: user.first_name,
                    last_name: user.last_name,
                    photo_path: user.photo_path
                }
            });

        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Internal server error' 
            });
        }
    }

    static async logout(req, res) {
        // In a real application, you might want to blacklist the token
        res.json({
            success: true,
            message: 'Logged out successfully'
        });
    }

    static async verifyToken(req, res) {
        try {
            // Token is already verified by middleware
            const user = await User.findById(req.user.user_id);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    error: 'User not found'
                });
            }

            res.json({
                success: true,
                user: {
                    user_id: user.user_id,
                    username: user.username,
                    user_type: user.user_type,
                    employee_id: user.employee_id,
                    emp_code: user.emp_code,
                    first_name: user.first_name,
                    last_name: user.last_name,
                    photo_path: user.photo_path
                }
            });

        } catch (error) {
            console.error('Token verification error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Internal server error' 
            });
        }
    }

    static async changePassword(req, res) {
        try {
            const { currentPassword, newPassword } = req.body;
            
            if (!currentPassword || !newPassword) {
                return res.status(400).json({
                    success: false,
                    error: 'Current password and new password are required'
                });
            }

            // Get current user
            const user = await User.findById(req.user.user_id);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    error: 'User not found'
                });
            }

            // Verify current password
            const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
            
            if (!isValidPassword) {
                return res.status(401).json({
                    success: false,
                    error: 'Current password is incorrect'
                });
            }

            // Hash new password
            const saltRounds = 10;
            const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

            // Update password
            await User.updatePassword(req.user.user_id, newPasswordHash);

            res.json({
                success: true,
                message: 'Password changed successfully'
            });

        } catch (error) {
            console.error('Change password error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Internal server error' 
            });
        }
    }
}

module.exports = AuthController;