const sql = require('mssql');
require('dotenv').config();

const config = {
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_DATABASE || 'EMPATTDB',
    user: process.env.DB_USER || 'DB',
    password: process.env.DB_PASSWORD || 'DB',
    port: parseInt(process.env.DB_PORT) || 1435,
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true' || process.env.NODE_ENV === 'production',
        trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || process.env.DB_TRUST_SERVER_CERTIFICATE === 'true',
        enableArithAbort: true
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    },
    connectionTimeout: 15000,
    requestTimeout: 15000
};

class Database {
    constructor() {
        this.pool = null;
    }

    async connect() {
        try {
            if (!this.pool) {
                console.log('🔄 Attempting to connect to SQL Server...');
                console.log('📋 Connection config:', {
                    server: config.server,
                    database: config.database,
                    user: config.user,
                    port: config.port,
                    encrypt: config.options.encrypt,
                    trustServerCertificate: config.options.trustServerCertificate
                });
                
                this.pool = await sql.connect(config);
                console.log('✅ Connected to SQL Server database');
            }
            return this.pool;
        } catch (error) {
            console.error('❌ Database connection error:', error.message);
            console.error('📝 Connection details:');
            console.error(`   Server: ${config.server}:${config.port}`);
            console.error(`   Database: ${config.database}`);
            console.error(`   User: ${config.user}`);
            console.error(`   Error Code: ${error.code || 'N/A'}`);
            
            // Provide specific guidance based on error
            if (error.message.includes('Login failed')) {
                console.error('💡 Suggestion: Check SQL Server Authentication mode and user permissions');
                console.error('   1. Ensure SQL Server allows SQL Server Authentication (not just Windows Auth)');
                console.error('   2. Verify user "' + config.user + '" exists and has proper permissions');
                console.error('   3. Check if user account is enabled and password is correct');
            }
            
            // Don't throw error to allow server to start without database
            this.pool = null;
            return null;
        }
    }

    async disconnect() {
        try {
            if (this.pool) {
                await this.pool.close();
                this.pool = null;
                console.log('✅ Disconnected from SQL Server database');
            }
        } catch (error) {
            console.error('❌ Database disconnection error:', error);
            throw error;
        }
    }

    async query(queryText, params = {}) {
        try {
            const pool = await this.connect();
            if (!pool) {
                throw new Error('Database not connected');
            }
            
            const request = pool.request();
            
            // Add parameters to the request
            Object.keys(params).forEach(key => {
                request.input(key, params[key]);
            });
            
            const result = await request.query(queryText);
            return result;
        } catch (error) {
            console.error('❌ Query error:', error.message);
            throw error;
        }
    }

    async execute(procedureName, params = {}) {
        try {
            const pool = await this.connect();
            const request = pool.request();
            
            // Add parameters to the request
            Object.keys(params).forEach(key => {
                request.input(key, params[key]);
            });
            
            const result = await request.execute(procedureName);
            return result;
        } catch (error) {
            console.error('❌ Procedure execution error:', error);
            throw error;
        }
    }

    getPool() {
        return this.pool;
    }
}

// Create singleton instance
const database = new Database();

module.exports = {
    database,
    sql
};