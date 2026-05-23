// 公共工具函数

// 获取当前用户信息
async function getUserInfo() {
    const res = await fetch('/api/user/info');
    const data = await res.json();
    if (!data.user) {
        window.location.href = '/';
        return null;
    }
    return data.user;
}

// 登出
async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/';
}

// 格式化日期
function formatDate(dateStr) {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('zh-CN');
}

// 格式化日期时间
function formatDateTime(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleString('zh-CN');
}

// 状态映射
const statusMap = {
    'pending': { text: '待审批', cls: 'badge-pending' },
    'teacher_approved': { text: '教师已批', cls: 'badge-teacher_approved' },
    'leader_pending': { text: '待领导审批', cls: 'badge-leader_pending' },
    'approved': { text: '已批准', cls: 'badge-approved' },
    'rejected': { text: '已拒绝', cls: 'badge-rejected' }
};

function statusBadge(status) {
    const s = statusMap[status] || { text: status, cls: 'bg-secondary' };
    return `<span class="badge ${s.cls}">${s.text}</span>`;
}

// API 请求封装
async function api(url, options = {}) {
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options
    });
    if (res.status === 401) {
        window.location.href = '/';
        return null;
    }
    return res.json();
}

// 设置导航栏用户名
async function setupNavbar() {
    const user = await getUserInfo();
    if (!user) return;
    const nameEl = document.getElementById('navbarUserName');
    const roleEl = document.getElementById('navbarUserRole');
    if (nameEl) nameEl.textContent = user.real_name;
    if (roleEl) {
        const roleNames = { student: '学生', teacher: '教师', leader: '学院领导' };
        roleEl.textContent = roleNames[user.role] || user.role;
    }
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', setupNavbar);
