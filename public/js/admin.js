// Admin dashboard functionality
document.addEventListener('DOMContentLoaded', async () => {
    // Check admin access
    const user = await Auth.checkAccess('admin');
    if (!user) return;

    // Initialize admin dashboard
    initializeAdminDashboard(user);
    loadDashboardData();
});

let currentSection = 'dashboard';
let departments = [];
let checkoutReasons = [];
let employees = [];

function initializeAdminDashboard(user) {
    // Display admin name
    document.getElementById('adminName').textContent = 
        `${user.first_name} ${user.last_name}` || user.username;

    // Setup navigation
    setupNavigation();
    
    // Setup section-specific functionality
    setupEmployeeManagement();
    setupAttendanceManagement();
    setupReports();
    setupPayroll();
    
    // Load initial data
    loadReferenceData();
}

function setupNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const section = btn.dataset.section;
            switchSection(section);
        });
    });
}

function switchSection(section) {
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.section === section);
    });

    // Show/hide sections
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.toggle('active', sec.id === `${section}Section`);
    });

    currentSection = section;

    // Load section-specific data
    switch (section) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'employees':
            loadEmployees();
            break;
        case 'attendance':
            loadAttendanceData();
            break;
        case 'reports':
            setupReportDates();
            break;
        case 'payroll':
            loadPayrollData();
            break;
    }
}

async function loadDashboardData() {
    try {
        // Load dashboard statistics
        const statsResult = await API.get('/api/admin/dashboard/stats');
        if (statsResult && statsResult.data.success) {
            displayDashboardStats(statsResult.data.stats);
        }

        // Load today's activities
        const activitiesResult = await API.get('/api/attendance/today-activities');
        if (activitiesResult && activitiesResult.data.success) {
            displayDashboardActivities(activitiesResult.data.activities);
        }

        // Load blocked employees
        await loadBlockedEmployees();

    } catch (error) {
        console.error('Failed to load dashboard data:', error);
    }
}

function displayDashboardStats(stats) {
    document.getElementById('totalEmployees').textContent = stats.totalEmployees;
    document.getElementById('presentToday').textContent = stats.presentToday;
    document.getElementById('absentToday').textContent = stats.absentToday;
    document.getElementById('totalDepartments').textContent = stats.totalDepartments;
}

function displayDashboardActivities(activities) {
    const container = document.getElementById('todayActivities');
    
    if (!activities || activities.length === 0) {
        container.innerHTML = '<p class="text-center">No activities today</p>';
        return;
    }

    const recent = activities.slice(0, 10);
    container.innerHTML = recent.map(activity => `
        <div class="activity-item">
            <div class="activity-info">
                <h5>${activity.full_name}</h5>
                <p>
                    <span class="status-badge ${activity.action_type}">${activity.action_type}</span>
                    ${activity.checkout_reason ? `- ${activity.checkout_reason}` : ''}
                    <small>via ${activity.auth_method}</small>
                </p>
            </div>
            <div class="activity-time">
                ${Utils.formatTime(activity.action_time)}
            </div>
        </div>
    `).join('');
}

async function loadBlockedEmployees() {
    try {
        const result = await API.get('/api/admin/employees');
        if (result && result.data.success) {
            const blocked = result.data.employees.filter(emp => !emp.can_checkin_after_dutyoff);
            displayBlockedEmployees(blocked);
        }
    } catch (error) {
        console.error('Failed to load blocked employees:', error);
    }
}

function displayBlockedEmployees(blockedEmployees) {
    const container = document.getElementById('blockedEmployees');
    
    if (!blockedEmployees || blockedEmployees.length === 0) {
        container.innerHTML = '<p class="text-center">No blocked employees</p>';
        return;
    }

    container.innerHTML = blockedEmployees.map(employee => `
        <div class="activity-item">
            <div class="activity-info">
                <h5>${employee.first_name} ${employee.last_name}</h5>
                <p>${employee.dept_name}</p>
            </div>
            <button class="btn success-btn btn-sm" onclick="allowCheckin(${employee.emp_id})">
                <i class="fas fa-unlock"></i> Allow Check-in
            </button>
        </div>
    `).join('');
}

async function allowCheckin(empId) {
    if (!confirm('Allow this employee to check in again?')) return;

    try {
        Utils.showLoading();
        
        const result = await API.post(`/api/admin/employees/${empId}/allow-checkin`, {
            reason: 'Admin approval for check-in'
        });

        if (result && result.data.success) {
            Utils.showToast('Employee check-in allowed', 'success');
            await loadBlockedEmployees();
        } else {
            Utils.showToast(result?.data?.error || 'Failed to allow check-in', 'error');
        }
    } catch (error) {
        console.error('Allow check-in failed:', error);
        Utils.showToast('Failed to allow check-in', 'error');
    } finally {
        Utils.hideLoading();
    }
}

// Employee Management
function setupEmployeeManagement() {
    document.getElementById('addEmployeeBtn').addEventListener('click', () => {
        openEmployeeModal();
    });

    document.getElementById('employeeForm').addEventListener('submit', handleEmployeeSubmit);
    
    // Photo preview
    document.getElementById('modalPhoto').addEventListener('change', handlePhotoPreview);
}

async function loadEmployees() {
    try {
        Utils.showLoading();
        
        const result = await API.get('/api/admin/employees');
        if (result && result.data.success) {
            employees = result.data.employees;
            displayEmployees(employees);
        }
    } catch (error) {
        console.error('Failed to load employees:', error);
        Utils.showToast('Failed to load employees', 'error');
    } finally {
        Utils.hideLoading();
    }
}

function displayEmployees(employees) {
    const tbody = document.querySelector('#employeesTable tbody');
    
    tbody.innerHTML = employees.map(employee => `
        <tr>
            <td>
                <img src="${employee.photo_path || '/images/default-avatar.png'}" 
                     alt="${employee.first_name}" 
                     style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
            </td>
            <td>${employee.emp_code}</td>
            <td>${employee.first_name} ${employee.last_name}</td>
            <td>${employee.dept_name}</td>
            <td>${employee.position || '-'}</td>
            <td>${employee.email || '-'}</td>
            <td>
                <span class="status-badge ${employee.is_active ? 'in' : 'out'}">
                    ${employee.is_active ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td>
                <button class="btn primary-btn btn-sm" onclick="editEmployee(${employee.emp_id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn danger-btn btn-sm" onclick="deleteEmployee(${employee.emp_id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function openEmployeeModal(employee = null) {
    const modal = document.getElementById('employeeModal');
    const title = document.getElementById('employeeModalTitle');
    const form = document.getElementById('employeeForm');

    if (employee) {
        title.innerHTML = '<i class="fas fa-user-edit"></i> Edit Employee';
        populateEmployeeForm(employee);
        form.dataset.empId = employee.emp_id;
    } else {
        title.innerHTML = '<i class="fas fa-user-plus"></i> Add Employee';
        form.reset();
        delete form.dataset.empId;
        document.getElementById('photoPreview').classList.add('hidden');
    }

    // Populate departments dropdown
    populateDepartments();
    
    modal.classList.remove('hidden');
}

function populateEmployeeForm(employee) {
    document.getElementById('modalEmpCode').value = employee.emp_code;
    document.getElementById('modalFirstName').value = employee.first_name;
    document.getElementById('modalLastName').value = employee.last_name;
    document.getElementById('modalEmail').value = employee.email || '';
    document.getElementById('modalPhone').value = employee.phone || '';
    document.getElementById('modalDepartment').value = employee.dept_id;
    document.getElementById('modalPosition').value = employee.position || '';
    document.getElementById('modalHireDate').value = employee.hire_date ? employee.hire_date.split('T')[0] : '';
    document.getElementById('modalSalary').value = employee.salary || '';
    document.getElementById('modalHourlyRate').value = employee.hourly_rate || '';

    if (employee.photo_path) {
        const preview = document.getElementById('photoPreview');
        preview.querySelector('img').src = employee.photo_path;
        preview.classList.remove('hidden');
    }
}

function populateDepartments() {
    const select = document.getElementById('modalDepartment');
    select.innerHTML = '<option value="">Select Department</option>' +
        departments.map(dept => 
            `<option value="${dept.dept_id}">${dept.dept_name}</option>`
        ).join('');
}

async function handleEmployeeSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const empId = e.target.dataset.empId;
    
    try {
        Utils.showLoading();
        
        let result;
        if (empId) {
            // Update employee
            result = await API.postFormData(`/api/admin/employees/${empId}`, formData);
        } else {
            // Create employee
            result = await API.postFormData('/api/admin/employees', formData);
        }

        if (result && result.data.success) {
            Utils.showToast(result.data.message || 'Employee saved successfully', 'success');
            document.getElementById('employeeModal').classList.add('hidden');
            await loadEmployees();
        } else {
            Utils.showToast(result?.data?.error || 'Failed to save employee', 'error');
        }
    } catch (error) {
        console.error('Employee save failed:', error);
        Utils.showToast('Failed to save employee', 'error');
    } finally {
        Utils.hideLoading();
    }
}

function handlePhotoPreview(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('photoPreview');
            preview.querySelector('img').src = e.target.result;
            preview.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
}

async function editEmployee(empId) {
    const employee = employees.find(emp => emp.emp_id === empId);
    if (employee) {
        openEmployeeModal(employee);
    }
}

async function deleteEmployee(empId) {
    const employee = employees.find(emp => emp.emp_id === empId);
    if (!employee) return;

    if (!confirm(`Are you sure you want to delete ${employee.first_name} ${employee.last_name}?`)) return;

    try {
        Utils.showLoading();
        
        const result = await API.delete(`/api/admin/employees/${empId}`);
        
        if (result && result.data.success) {
            Utils.showToast('Employee deleted successfully', 'success');
            await loadEmployees();
        } else {
            Utils.showToast(result?.data?.error || 'Failed to delete employee', 'error');
        }
    } catch (error) {
        console.error('Delete employee failed:', error);
        Utils.showToast('Failed to delete employee', 'error');
    } finally {
        Utils.hideLoading();
    }
}

// Attendance Management
function setupAttendanceManagement() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('attendanceDate').value = today;
    
    document.getElementById('loadAttendance').addEventListener('click', loadAttendanceData);
}

async function loadAttendanceData() {
    const date = document.getElementById('attendanceDate').value;
    if (!date) {
        Utils.showToast('Please select a date', 'error');
        return;
    }

    try {
        Utils.showLoading();
        
        const result = await API.get(`/api/attendance/reports/daily?date=${date}`);
        
        if (result && result.data.success) {
            displayAttendanceData(result.data.report);
        }
    } catch (error) {
        console.error('Failed to load attendance data:', error);
        Utils.showToast('Failed to load attendance data', 'error');
    } finally {
        Utils.hideLoading();
    }
}

function displayAttendanceData(attendanceData) {
    const tbody = document.querySelector('#attendanceTable tbody');
    
    tbody.innerHTML = attendanceData.map(record => `
        <tr>
            <td>${record.full_name} (${record.emp_code})</td>
            <td>${record.dept_name}</td>
            <td>${Utils.formatTime(record.checkin_time)}</td>
            <td>${Utils.formatTime(record.checkout_time)}</td>
            <td>${Utils.formatHours(record.total_hours)}</td>
            <td>
                <span class="status-badge ${record.status?.toLowerCase() || 'absent'}">
                    ${record.status || 'Absent'}
                </span>
            </td>
            <td>${record.checkout_reason || '-'}</td>
            <td>
                <button class="btn primary-btn btn-sm" onclick="editAttendance('${record.emp_code}', '${record.date}')">
                    <i class="fas fa-edit"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Reports
function setupReports() {
    const today = new Date();
    
    // Set default dates
    document.getElementById('dailyReportDate').value = today.toISOString().split('T')[0];
    document.getElementById('weeklyStartDate').value = new Date(today.setDate(today.getDate() - 7)).toISOString().split('T')[0];
    document.getElementById('weeklyEndDate').value = new Date().toISOString().split('T')[0];
    
    // Set current month/year
    document.getElementById('reportMonth').value = new Date().getMonth() + 1;
    
    // Populate years
    const yearSelect = document.getElementById('reportYear');
    const currentYear = new Date().getFullYear();
    for (let year = currentYear - 5; year <= currentYear + 1; year++) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        if (year === currentYear) option.selected = true;
        yearSelect.appendChild(option);
    }

    // Event listeners
    document.getElementById('generateDailyReport').addEventListener('click', generateDailyReport);
    document.getElementById('generateWeeklyReport').addEventListener('click', generateWeeklyReport);
    document.getElementById('generateMonthlyReport').addEventListener('click', generateMonthlyReport);
}

function setupReportDates() {
    // This function is called when switching to reports section
    // You can add any additional setup here
}

async function generateDailyReport() {
    const date = document.getElementById('dailyReportDate').value;
    if (!date) {
        Utils.showToast('Please select a date', 'error');
        return;
    }

    try {
        Utils.showLoading();
        
        const result = await API.get(`/api/attendance/reports/daily?date=${date}`);
        
        if (result && result.data.success) {
            displayReportResults('Daily Report', result.data.report, 'daily');
        }
    } catch (error) {
        console.error('Failed to generate daily report:', error);
        Utils.showToast('Failed to generate daily report', 'error');
    } finally {
        Utils.hideLoading();
    }
}

async function generateWeeklyReport() {
    const startDate = document.getElementById('weeklyStartDate').value;
    const endDate = document.getElementById('weeklyEndDate').value;
    
    if (!startDate || !endDate) {
        Utils.showToast('Please select start and end dates', 'error');
        return;
    }

    try {
        Utils.showLoading();
        
        const result = await API.get(`/api/attendance/reports/weekly?start_date=${startDate}&end_date=${endDate}`);
        
        if (result && result.data.success) {
            displayReportResults('Weekly Report', result.data.report, 'weekly');
        }
    } catch (error) {
        console.error('Failed to generate weekly report:', error);
        Utils.showToast('Failed to generate weekly report', 'error');
    } finally {
        Utils.hideLoading();
    }
}

async function generateMonthlyReport() {
    const month = document.getElementById('reportMonth').value;
    const year = document.getElementById('reportYear').value;
    
    if (!month || !year) {
        Utils.showToast('Please select month and year', 'error');
        return;
    }

    try {
        Utils.showLoading();
        
        const result = await API.get(`/api/attendance/reports/monthly?year=${year}&month=${month}`);
        
        if (result && result.data.success) {
            displayReportResults('Monthly Report', result.data.report, 'monthly');
        }
    } catch (error) {
        console.error('Failed to generate monthly report:', error);
        Utils.showToast('Failed to generate monthly report', 'error');
    } finally {
        Utils.hideLoading();
    }
}

function displayReportResults(title, data, type) {
    const container = document.getElementById('reportResults');
    
    let tableHeaders, tableRows;
    
    if (type === 'daily') {
        tableHeaders = `
            <th>Employee</th>
            <th>Department</th>
            <th>Check In</th>
            <th>Check Out</th>
            <th>Hours</th>
            <th>Status</th>
        `;
        
        tableRows = data.map(record => `
            <tr>
                <td>${record.full_name} (${record.emp_code})</td>
                <td>${record.dept_name}</td>
                <td>${Utils.formatTime(record.checkin_time)}</td>
                <td>${Utils.formatTime(record.checkout_time)}</td>
                <td>${Utils.formatHours(record.total_hours)}</td>
                <td>
                    <span class="status-badge ${record.status?.toLowerCase() || 'absent'}">
                        ${record.status || 'Absent'}
                    </span>
                </td>
            </tr>
        `).join('');
    } else {
        tableHeaders = `
            <th>Employee</th>
            <th>Department</th>
            <th>Days Present</th>
            <th>Total Hours</th>
            <th>Overtime Hours</th>
            <th>Avg Hours/Day</th>
        `;
        
        tableRows = data.map(record => `
            <tr>
                <td>${record.full_name} (${record.emp_code})</td>
                <td>${record.dept_name}</td>
                <td>${record.days_present || 0}</td>
                <td>${Utils.formatHours(record.total_hours)}</td>
                <td>${Utils.formatHours(record.total_overtime)}</td>
                <td>${Utils.formatHours(record.avg_hours_per_day)}</td>
            </tr>
        `).join('');
    }

    container.innerHTML = `
        <h3>${title}</h3>
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>${tableHeaders}</tr>
                </thead>
                <tbody>
                    ${tableRows}
                </tbody>
            </table>
        </div>
        <div class="text-center mt-3">
            <button class="btn primary-btn" onclick="exportReport('${type}')">
                <i class="fas fa-download"></i> Export to CSV
            </button>
        </div>
    `;
}

function exportReport(type) {
    // Implement CSV export functionality
    Utils.showToast('Export functionality will be implemented', 'info');
}

// Payroll Management
function setupPayroll() {
    // Populate month/year dropdowns for payroll
    const monthSelect = document.getElementById('payrollMonth');
    const yearSelect = document.getElementById('payrollYear');
    
    // Months
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    monthSelect.innerHTML = '<option value="">Select Month</option>' +
        months.map((month, index) => 
            `<option value="${index + 1}">${month}</option>`
        ).join('');
    
    // Years
    const currentYear = new Date().getFullYear();
    yearSelect.innerHTML = '';
    for (let year = currentYear - 2; year <= currentYear; year++) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        if (year === currentYear) option.selected = true;
        yearSelect.appendChild(option);
    }

    document.getElementById('loadPayroll').addEventListener('click', loadPayrollData);
    document.getElementById('generatePayrollBtn').addEventListener('click', generatePayroll);
}

async function loadPayrollData() {
    const month = document.getElementById('payrollMonth').value;
    const year = document.getElementById('payrollYear').value;
    
    if (!month || !year) {
        Utils.showToast('Please select month and year', 'error');
        return;
    }

    // This would load existing payroll data
    // For now, just show a message
    Utils.showToast('Payroll functionality will be implemented', 'info');
}

async function generatePayroll() {
    // This would generate payroll for selected period
    Utils.showToast('Payroll generation functionality will be implemented', 'info');
}

// Load reference data
async function loadReferenceData() {
    try {
        // Load departments
        const deptResult = await API.get('/api/admin/departments');
        if (deptResult && deptResult.data.success) {
            departments = deptResult.data.departments;
        }

        // Load checkout reasons
        const reasonsResult = await API.get('/api/admin/checkout-reasons');
        if (reasonsResult && reasonsResult.data.success) {
            checkoutReasons = reasonsResult.data.reasons;
        }
    } catch (error) {
        console.error('Failed to load reference data:', error);
    }
}

// Make functions available globally
window.allowCheckin = allowCheckin;
window.editEmployee = editEmployee;
window.deleteEmployee = deleteEmployee;
window.editAttendance = editAttendance;
window.exportReport = exportReport;