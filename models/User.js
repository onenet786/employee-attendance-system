const { database } = require('../config/database');

class User {
    static async findByUsername(username) {
        const query = `
            SELECT 
                u.user_id, u.username, u.password_hash, u.user_type, u.employee_id,
                e.emp_code, e.first_name, e.last_name, e.photo_path
            FROM users u
            LEFT JOIN employees e ON u.employee_id = e.emp_id
            WHERE u.username = @username AND u.is_active = 1
        `;
        
        const result = await database.query(query, { username });
        return result.recordset[0];
    }

    static async findById(user_id) {
        const query = `
            SELECT 
                u.user_id, u.username, u.user_type, u.employee_id,
                e.emp_code, e.first_name, e.last_name, e.photo_path
            FROM users u
            LEFT JOIN employees e ON u.employee_id = e.emp_id
            WHERE u.user_id = @user_id AND u.is_active = 1
        `;
        
        const result = await database.query(query, { user_id });
        return result.recordset[0];
    }

    static async create(userData) {
        const { username, password_hash, user_type, employee_id } = userData;
        
        const query = `
            INSERT INTO users (username, password_hash, user_type, employee_id)
            OUTPUT INSERTED.user_id
            VALUES (@username, @password_hash, @user_type, @employee_id)
        `;
        
        const result = await database.query(query, {
            username, password_hash, user_type, employee_id
        });
        
        return result.recordset[0].user_id;
    }

    static async update(user_id, userData) {
        const { username, user_type, employee_id } = userData;
        
        const query = `
            UPDATE users SET
                username = @username,
                user_type = @user_type,
                employee_id = @employee_id,
                updated_at = GETDATE()
            WHERE user_id = @user_id
        `;
        
        await database.query(query, { user_id, username, user_type, employee_id });
        return true;
    }

    static async updatePassword(user_id, password_hash) {
        const query = `
            UPDATE users SET
                password_hash = @password_hash,
                updated_at = GETDATE()
            WHERE user_id = @user_id
        `;
        
        await database.query(query, { user_id, password_hash });
        return true;
    }

    static async deactivate(user_id) {
        const query = `
            UPDATE users SET
                is_active = 0,
                updated_at = GETDATE()
            WHERE user_id = @user_id
        `;
        
        await database.query(query, { user_id });
        return true;
    }
}

module.exports = User;