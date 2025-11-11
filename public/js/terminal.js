// Terminal page functionality
document.addEventListener('DOMContentLoaded', async () => {
    // Check access and ensure user is authorized for terminal
    const user = await Auth.checkAccess();
    if (!user) return;

    // Initialize terminal
    initializeTerminal();
    loadTodayActivities();
    loadCurrentStatus();
    loadCheckoutReasons();

    // Set up auto-refresh
    setInterval(loadTodayActivities, 30000); // Refresh every 30 seconds
    setInterval(loadCurrentStatus, 30000);
});

let checkoutReasons = [];
let currentEmployee = null;
let currentAuthMethod = 'manual';

function initializeTerminal() {
    // Auth method switching
    document.querySelectorAll('.auth-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const method = btn.dataset.method;
            switchAuthMethod(method);
        });
    });

    // Action buttons
    document.getElementById('checkinBtn').addEventListener('click', processCheckIn);
    document.getElementById('checkoutBtn').addEventListener('click', processCheckOut);

    // Employee code input
    const empCodeInput = document.getElementById('empCode');
    empCodeInput.addEventListener('input', debounceEmployeeLookup);
    empCodeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            processCheckIn();
        }
    });

    // Checkout modal setup
    setupCheckoutModal();
}

function switchAuthMethod(method) {
    currentAuthMethod = method;
    
    // Update active button
    document.querySelectorAll('.auth-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.method === method);
    });

    // Show/hide auth panels
    document.querySelectorAll('.auth-panel').forEach(panel => {
        panel.classList.toggle('active', panel.id === `${method}Auth`);
    });

    // Initialize specific authentication method
    if (method === 'fingerprint') {
        initializeFingerprintScanner();
    } else if (method === 'face') {
        initializeFaceDetection();
    }

    // Focus on input if manual
    if (method === 'manual') {
        document.getElementById('empCode').focus();
    }
}

function initializeFingerprintScanner() {
    // This would integrate with Digital Persona URU4500 SDK
    console.log('Initializing fingerprint scanner...');
    updateScannerStatus('Place finger on scanner');
    
    // Simulate fingerprint detection for demo
    // In real implementation, this would use the Digital Persona SDK
}

function initializeFaceDetection() {
    const video = document.getElementById('faceVideo');
    const canvas = document.getElementById('faceCanvas');
    const status = document.querySelector('.face-status');

    navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
            video.srcObject = stream;
            status.textContent = 'Position your face in the camera';
            
            // Initialize face detection here
            // This would use a library like face-api.js
            console.log('Face detection initialized');
        })
        .catch(err => {
            console.error('Camera access failed:', err);
            status.textContent = 'Camera access denied';
        });
}

function updateScannerStatus(message) {
    const statusEl = document.querySelector('.scanner-status');
    if (statusEl) {
        statusEl.textContent = message;
    }
}

const debounceEmployeeLookup = Utils.debounce(async (e) => {
    const empCode = e.target.value.trim();
    if (empCode.length >= 3) {
        await lookupEmployee(empCode);
    } else {
        clearEmployeeDisplay();
    }
}, 500);

async function lookupEmployee(empCode) {
    try {
        const result = await API.get(`/api/attendance/employee/${empCode}/status`);
        
        if (result && result.data.success) {
            currentEmployee = result.data.employee;
            displayCurrentEmployee(result.data.employee, result.data.attendance);
        } else {
            clearEmployeeDisplay();
        }
    } catch (error) {
        console.error('Employee lookup failed:', error);
        clearEmployeeDisplay();
    }
}

function displayCurrentEmployee(employee, attendance) {
    const employeeSection = document.getElementById('currentEmployee');
    const photoEl = document.getElementById('employeePhoto');
    const nameEl = document.getElementById('employeeName');
    const deptEl = document.getElementById('employeeDept');
    const statusEl = document.getElementById('employeeStatus');
    const workTimeEl = document.getElementById('workingTime');

    photoEl.src = employee.photo_path || '/images/default-avatar.png';
    nameEl.textContent = employee.name;
    deptEl.textContent = employee.department;
    
    const status = attendance?.status || 'Out';
    statusEl.textContent = status;
    statusEl.className = `status-badge ${status.toLowerCase()}`;
    
    const hours = attendance?.hours_worked || 0;
    workTimeEl.textContent = Utils.formatHours(hours);
    
    employeeSection.classList.remove('hidden');
}

function clearEmployeeDisplay() {
    currentEmployee = null;
    document.getElementById('currentEmployee').classList.add('hidden');
}

async function processCheckIn() {
    if (!validateEmployeeSelection()) return;

    const empCode = getEmployeeCode();
    if (!empCode) {
        Utils.showToast('Please enter employee code', 'error');
        return;
    }

    Utils.showLoading();

    try {
        const result = await API.post('/api/attendance/checkin', {
            emp_code: empCode,
            auth_method: currentAuthMethod
        });

        if (result && result.data.success) {
            Utils.showToast(result.data.message, 'success');
            await refreshData();
            clearInputs();
        } else {
            Utils.showToast(result?.data?.error || 'Check-in failed', 'error');
        }
    } catch (error) {
        console.error('Check-in error:', error);
        Utils.showToast('Check-in failed. Please try again.', 'error');
    } finally {
        Utils.hideLoading();
    }
}

async function processCheckOut() {
    if (!validateEmployeeSelection()) return;

    const empCode = getEmployeeCode();
    if (!empCode) {
        Utils.showToast('Please enter employee code', 'error');
        return;
    }

    // Show checkout reason modal
    showCheckoutModal(empCode);
}

function validateEmployeeSelection() {
    if (currentAuthMethod === 'manual') {
        return !!document.getElementById('empCode').value.trim();
    } else if (currentAuthMethod === 'fingerprint') {
        // Validate fingerprint capture
        return true; // Implement actual validation
    } else if (currentAuthMethod === 'face') {
        // Validate face detection
        return true; // Implement actual validation
    }
    return false;
}

function getEmployeeCode() {
    if (currentAuthMethod === 'manual') {
        return document.getElementById('empCode').value.trim();
    } else if (currentAuthMethod === 'fingerprint') {
        // Get employee code from fingerprint recognition
        return currentEmployee?.emp_code; // Implement actual logic
    } else if (currentAuthMethod === 'face') {
        // Get employee code from face recognition
        return currentEmployee?.emp_code; // Implement actual logic
    }
    return null;
}

function setupCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    const reasonBtns = document.querySelectorAll('.reason-btn');

    reasonBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            const reasonId = btn.dataset.reason;
            const empCode = modal.dataset.empCode;
            
            modal.classList.add('hidden');
            await submitCheckOut(empCode, reasonId);
        });
    });
}

function showCheckoutModal(empCode) {
    const modal = document.getElementById('checkoutModal');
    modal.dataset.empCode = empCode;
    modal.classList.remove('hidden');
}

async function submitCheckOut(empCode, reasonId) {
    Utils.showLoading();

    try {
        const result = await API.post('/api/attendance/checkout', {
            emp_code: empCode,
            checkout_reason_id: parseInt(reasonId),
            auth_method: currentAuthMethod
        });

        if (result && result.data.success) {
            Utils.showToast(result.data.message, 'success');
            await refreshData();
            clearInputs();
        } else {
            Utils.showToast(result?.data?.error || 'Check-out failed', 'error');
        }
    } catch (error) {
        console.error('Check-out error:', error);
        Utils.showToast('Check-out failed. Please try again.', 'error');
    } finally {
        Utils.hideLoading();
    }
}

async function loadTodayActivities() {
    try {
        const result = await API.get('/api/attendance/today-activities');
        
        if (result && result.data.success) {
            displayActivities(result.data.activities);
        }
    } catch (error) {
        console.error('Failed to load activities:', error);
    }
}

function displayActivities(activities) {
    const container = document.getElementById('activitiesList');
    
    if (!activities || activities.length === 0) {
        container.innerHTML = '<p class="text-center">No activities today</p>';
        return;
    }

    container.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <div class="activity-avatar">
                <i class="fas fa-user"></i>
            </div>
            <div class="activity-info">
                <h5>${activity.full_name} (${activity.emp_code})</h5>
                <p>
                    <span class="status-badge ${activity.action_type}">${activity.action_type}</span>
                    ${activity.checkout_reason ? `- ${activity.checkout_reason}` : ''}
                </p>
            </div>
            <div class="activity-time">
                ${Utils.formatTime(activity.action_time)}
            </div>
        </div>
    `).join('');
}

async function loadCurrentStatus() {
    try {
        const result = await API.get('/api/attendance/current-status');
        
        if (result && result.data.success) {
            displayStatusBoard(result.data.employees);
        }
    } catch (error) {
        console.error('Failed to load current status:', error);
    }
}

function displayStatusBoard(employees) {
    const container = document.getElementById('statusBoard');
    
    if (!employees || employees.length === 0) {
        container.innerHTML = '<p class="text-center">No employee data</p>';
        return;
    }

    // Show only employees who are currently 'In'
    const activeEmployees = employees.filter(emp => emp.status === 'In');
    
    if (activeEmployees.length === 0) {
        container.innerHTML = '<p class="text-center">No employees currently checked in</p>';
        return;
    }

    container.innerHTML = activeEmployees.map(employee => `
        <div class="activity-item">
            <div class="activity-avatar">
                <img src="${employee.photo_path || '/images/default-avatar.png'}" 
                     alt="${employee.full_name}" style="width:50px;height:50px;border-radius:50%;object-fit:cover;">
            </div>
            <div class="activity-info">
                <h5>${employee.full_name} (${employee.emp_code})</h5>
                <p>${employee.dept_name}</p>
                <span class="status-badge ${employee.status.toLowerCase()}">${employee.status}</span>
            </div>
            <div class="activity-time">
                ${Utils.formatHours(employee.hours_worked || 0)}
            </div>
        </div>
    `).join('');
}

async function loadCheckoutReasons() {
    try {
        const result = await API.get('/api/admin/checkout-reasons');
        
        if (result && result.data.success) {
            checkoutReasons = result.data.reasons;
        }
    } catch (error) {
        console.error('Failed to load checkout reasons:', error);
    }
}

async function refreshData() {
    await Promise.all([
        loadTodayActivities(),
        loadCurrentStatus()
    ]);
}

function clearInputs() {
    document.getElementById('empCode').value = '';
    clearEmployeeDisplay();
    
    // Focus back on input
    if (currentAuthMethod === 'manual') {
        document.getElementById('empCode').focus();
    }
}