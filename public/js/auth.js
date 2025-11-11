// Authentication helper functions
class Auth {
    static getToken() {
        return localStorage.getItem('authToken');
    }

    static setToken(token) {
        localStorage.setItem('authToken', token);
    }

    static removeToken() {
        localStorage.removeItem('authToken');
    }

    static setUser(user) {
        localStorage.setItem('user', JSON.stringify(user));
    }

    static getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    }

    static removeUser() {
        localStorage.removeItem('user');
    }

    static isAuthenticated() {
        return !!this.getToken();
    }

    static async verifyToken() {
        const token = this.getToken();
        if (!token) return false;

        try {
            const response = await fetch('/api/auth/verify', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.setUser(data.user);
                return data.user;
            } else {
                this.logout();
                return false;
            }
        } catch (error) {
            console.error('Token verification failed:', error);
            this.logout();
            return false;
        }
    }

    static logout() {
        this.removeToken();
        this.removeUser();
        window.location.href = '/';
    }

    static redirectBasedOnRole(user) {
        if (user.user_type === 'admin') {
            window.location.href = '/admin';
        } else if (user.user_type === 'att_only') {
            window.location.href = '/terminal';
        }
    }

    static async checkAccess(requiredRole = null) {
        const user = await this.verifyToken();
        
        if (!user) {
            window.location.href = '/';
            return false;
        }

        if (requiredRole && user.user_type !== requiredRole) {
            // Redirect to appropriate page based on user type
            this.redirectBasedOnRole(user);
            return false;
        }

        return user;
    }
}

// API helper functions
class API {
    static async request(url, options = {}) {
        const token = Auth.getToken();
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` })
            }
        };

        const finalOptions = {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, finalOptions);
            
            if (response.status === 401) {
                Auth.logout();
                return null;
            }

            const data = await response.json();
            return { response, data };
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    static async get(url) {
        return this.request(url);
    }

    static async post(url, data) {
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static async put(url, data) {
        return this.request(url, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    static async delete(url) {
        return this.request(url, {
            method: 'DELETE'
        });
    }

    static async postFormData(url, formData) {
        const token = Auth.getToken();
        
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    ...(token && { 'Authorization': `Bearer ${token}` })
                },
                body: formData
            });

            if (response.status === 401) {
                Auth.logout();
                return null;
            }

            const data = await response.json();
            return { response, data };
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }
}

// Utility functions
class Utils {
    static formatDateTime(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString();
    }

    static formatTime(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleTimeString();
    }

    static formatDate(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString();
    }

    static formatHours(hours) {
        if (!hours || hours === 0) return '0h 0m';
        const h = Math.floor(hours);
        const m = Math.round((hours - h) * 60);
        return `${h}h ${m}m`;
    }

    static showToast(message, type = 'success') {
        const toast = document.getElementById('messageToast');
        const icon = toast.querySelector('.toast-icon');
        const messageEl = toast.querySelector('.toast-message');

        // Set icon based on type
        switch (type) {
            case 'success':
                icon.className = 'toast-icon fas fa-check-circle';
                break;
            case 'error':
                icon.className = 'toast-icon fas fa-exclamation-circle';
                break;
            case 'warning':
                icon.className = 'toast-icon fas fa-exclamation-triangle';
                break;
            default:
                icon.className = 'toast-icon fas fa-info-circle';
        }

        messageEl.textContent = message;
        toast.className = `toast ${type}`;
        
        // Auto hide after 5 seconds
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 5000);
    }

    static showLoading() {
        document.getElementById('loadingOverlay')?.classList.remove('hidden');
    }

    static hideLoading() {
        document.getElementById('loadingOverlay')?.classList.add('hidden');
    }

    static updateDateTime() {
        const elements = document.querySelectorAll('#currentDateTime');
        const now = new Date();
        const formatted = now.toLocaleString();
        
        elements.forEach(el => {
            el.textContent = formatted;
        });
    }

    static startClock() {
        this.updateDateTime();
        setInterval(() => this.updateDateTime(), 1000);
    }

    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize common functionality
document.addEventListener('DOMContentLoaded', () => {
    // Start clock if datetime element exists
    if (document.getElementById('currentDateTime')) {
        Utils.startClock();
    }

    // Setup logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
        });
    }

    // Close modals when clicking outside
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.classList.add('hidden');
        }
    });

    // Close modals with close button
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-close')) {
            e.target.closest('.modal').classList.add('hidden');
        }
    });

    // Auto-hide toasts
    const toast = document.getElementById('messageToast');
    if (toast) {
        toast.addEventListener('click', () => {
            toast.classList.add('hidden');
        });
    }
});

// Login page specific functionality
if (window.location.pathname === '/' || window.location.pathname === '/login.html') {
    document.addEventListener('DOMContentLoaded', async () => {
        // Check if already logged in
        const user = await Auth.verifyToken();
        if (user) {
            Auth.redirectBasedOnRole(user);
            return;
        }

        const loginForm = document.getElementById('loginForm');
        const loginBtn = document.getElementById('loginBtn');
        const messageEl = document.getElementById('loginMessage');

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            if (!username || !password) {
                showMessage('Please enter both username and password', 'error');
                return;
            }

            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
            Utils.showLoading();

            try {
                const result = await API.post('/api/auth/login', { username, password });
                
                if (result && result.data.success) {
                    Auth.setToken(result.data.token);
                    Auth.setUser(result.data.user);
                    showMessage('Login successful! Redirecting...', 'success');
                    
                    setTimeout(() => {
                        Auth.redirectBasedOnRole(result.data.user);
                    }, 1000);
                } else {
                    showMessage(result?.data?.error || 'Login failed', 'error');
                }
            } catch (error) {
                console.error('Login error:', error);
                showMessage('Login failed. Please try again.', 'error');
            } finally {
                loginBtn.disabled = false;
                loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
                Utils.hideLoading();
            }
        });

        function showMessage(text, type) {
            messageEl.textContent = text;
            messageEl.className = `message ${type}`;
            messageEl.classList.remove('hidden');
            
            setTimeout(() => {
                messageEl.classList.add('hidden');
            }, 5000);
        }
    });
}