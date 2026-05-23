const express = require('express');
const session = require('express-session');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();
const PORT = 3000;

// ============================================
// 中间件配置
// ============================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'leave_system_secret_key_2024',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24小时
}));

// ============================================
// 数据库初始化
// ============================================
const db = new Database(path.join(__dirname, 'database', 'leave_system.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDatabase() {
    const schema = require('fs').readFileSync(
        path.join(__dirname, 'database', 'schema.sql'), 'utf-8'
    );
    // Split by semicolons, filter empty, execute each
    const stmts = schema.split(';').filter(s => s.trim());
    for (const stmt of stmts) {
        try { db.exec(stmt); } catch (e) { /* ignore duplicate inserts */ }
    }

    // 确保测试用户密码正确（每次启动重新设置）
    const hash = bcrypt.hashSync('123456', 10);
    const testUsers = [
        ['student1', hash, '张三', 'student', 1, '13800001001'],
        ['student2', hash, '李四', 'student', 1, '13800001002'],
        ['student3', hash, '王五', 'student', 2, '13800001003'],
        ['student4', hash, '赵六', 'student', 3, '13800001004'],
        ['teacher1', hash, '刘老师', 'teacher', 1, '13900002001'],
        ['teacher2', hash, '陈老师', 'teacher', 2, '13900002002'],
        ['leader1', hash, '张院长', 'leader', null, '13700003001'],
    ];
    const upsert = db.prepare(
        `INSERT OR REPLACE INTO users (username, password, real_name, role, class_id, phone)
         VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const u of testUsers) upsert.run(...u);
}
initDatabase();

// ============================================
// 登录验证中间件
// ============================================
function requireAuth(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ error: '请先登录' });
    }
    next();
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.session.user) return res.status(401).json({ error: '请先登录' });
        if (!roles.includes(req.session.user.role)) {
            return res.status(403).json({ error: '权限不足' });
        }
        next();
    };
}

// ============================================
// 认证相关 API
// ============================================

// 登录
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: '请输入用户名和密码' });
    }

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.status(401).json({ error: '用户名或密码错误' });
    }

    req.session.user = {
        id: user.id,
        username: user.username,
        real_name: user.real_name,
        role: user.role,
        class_id: user.class_id
    };

    // 学生登录时获取班级名称
    if (user.role === 'student' && user.class_id) {
        const cls = db.prepare('SELECT name FROM classes WHERE id = ?').get(user.class_id);
        req.session.user.class_name = cls ? cls.name : '';
    }
    // 教师登录时获取所管班级名称
    if (user.role === 'teacher' && user.class_id) {
        const cls = db.prepare('SELECT name FROM classes WHERE id = ?').get(user.class_id);
        req.session.user.class_name = cls ? cls.name : '';
    }

    res.json({ success: true, user: req.session.user });
});

// 登出
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// 获取当前用户信息
app.get('/api/user/info', requireAuth, (req, res) => {
    res.json({ user: req.session.user });
});

// ============================================
// 请假相关 API
// ============================================

// 学生发起请假
app.post('/api/leave/apply', requireAuth, requireRole('student'), (req, res) => {
    const { leave_type, start_date, end_date, days, reason } = req.body;
    if (!leave_type || !start_date || !end_date || !days || !reason) {
        return res.status(400).json({ error: '请填写完整的请假信息' });
    }

    const result = db.prepare(
        `INSERT INTO leave_requests (student_id, leave_type, start_date, end_date, days, reason, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`
    ).run(req.session.user.id, leave_type, start_date, end_date, days, reason);

    res.json({ success: true, request_id: result.lastInsertRowid });
});

// 获取请假列表（按角色返回不同数据）
app.get('/api/leave/list', requireAuth, (req, res) => {
    const user = req.session.user;

    if (user.role === 'student') {
        // 学生：只看自己的请假
        const list = db.prepare(`
            SELECT lr.*, u.real_name as student_name
            FROM leave_requests lr
            JOIN users u ON lr.student_id = u.id
            WHERE lr.student_id = ?
            ORDER BY lr.created_at DESC
        `).all(user.id);
        return res.json({ list });

    } else if (user.role === 'teacher') {
        // 教师：看所管班级学生的请假
        const list = db.prepare(`
            SELECT lr.*, u.real_name as student_name, c.name as class_name
            FROM leave_requests lr
            JOIN users u ON lr.student_id = u.id
            JOIN classes c ON u.class_id = c.id
            WHERE u.class_id = ?
            ORDER BY lr.created_at DESC
        `).all(user.class_id);
        return res.json({ list });

    } else if (user.role === 'leader') {
        // 领导：看所有请假
        const list = db.prepare(`
            SELECT lr.*, u.real_name as student_name, c.name as class_name
            FROM leave_requests lr
            JOIN users u ON lr.student_id = u.id
            LEFT JOIN classes c ON u.class_id = c.id
            ORDER BY lr.created_at DESC
        `).all();
        return res.json({ list });
    }
});

// 获取请假详情（含审批记录）
app.get('/api/leave/:id', requireAuth, (req, res) => {
    const leave = db.prepare(`
        SELECT lr.*, u.real_name as student_name, u.phone as student_phone,
               c.name as class_name
        FROM leave_requests lr
        JOIN users u ON lr.student_id = u.id
        LEFT JOIN classes c ON u.class_id = c.id
        WHERE lr.id = ?
    `).get(req.params.id);

    if (!leave) return res.status(404).json({ error: '请假记录不存在' });

    const approvals = db.prepare(`
        SELECT a.*, u.real_name as approver_name
        FROM approvals a
        JOIN users u ON a.approver_id = u.id
        WHERE a.request_id = ?
        ORDER BY a.created_at ASC
    `).all(req.params.id);

    res.json({ leave, approvals });
});

// 审批请假
app.post('/api/leave/:id/approve', requireAuth, (req, res) => {
    const { action, comment } = req.body; // action: 'approve' | 'reject'
    const user = req.session.user;
    const requestId = req.params.id;

    const leave = db.prepare('SELECT * FROM leave_requests WHERE id = ?').get(requestId);
    if (!leave) return res.status(404).json({ error: '请假记录不存在' });

    // 权限判断
    if (user.role === 'teacher') {
        // 教师只能审批 pending 状态且天数≤3，或者 >3天的第一级审批
        if (leave.status !== 'pending') {
            return res.status(400).json({ error: '该请假已处理过' });
        }
        // 验证学生是否属于该教师所管班级
        const student = db.prepare('SELECT class_id FROM users WHERE id = ?').get(leave.student_id);
        if (student.class_id !== user.class_id) {
            return res.status(403).json({ error: '该学生不属于您管理的班级' });
        }
    } else if (user.role === 'leader') {
        // 领导只能审批 >3天的（leader_pending状态）
        if (leave.status !== 'leader_pending') {
            return res.status(400).json({ error: '该请假不需要领导审批' });
        }
    } else {
        return res.status(403).json({ error: '无权审批' });
    }

    // 插入审批记录
    db.prepare(
        `INSERT INTO approvals (request_id, approver_id, approver_role, action, comment)
         VALUES (?, ?, ?, ?, ?)`
    ).run(requestId, user.id, user.role, action, comment || '');

    // 更新状态
    if (action === 'reject') {
        db.prepare('UPDATE leave_requests SET status = ? WHERE id = ?').run('rejected', requestId);
    } else if (user.role === 'teacher') {
        if (leave.days > 3) {
            // >3天：教师审批通过后转领导审批
            db.prepare('UPDATE leave_requests SET status = ? WHERE id = ?').run('leader_pending', requestId);
        } else {
            // ≤3天：教师直接通过
            db.prepare('UPDATE leave_requests SET status = ? WHERE id = ?').run('approved', requestId);
        }
    } else if (user.role === 'leader') {
        // 领导审批通过
        db.prepare('UPDATE leave_requests SET status = ? WHERE id = ?').run('approved', requestId);
    }

    res.json({ success: true });
});

// ============================================
// 统计分析 API（领导专用）
// ============================================

// 概览统计
app.get('/api/statistics/overview', requireAuth, requireRole('leader'), (req, res) => {
    const totalRequests = db.prepare('SELECT COUNT(*) as count FROM leave_requests').get();
    const pendingCount = db.prepare(
        "SELECT COUNT(*) as count FROM leave_requests WHERE status = 'leader_pending'"
    ).get();
    const approvedCount = db.prepare(
        "SELECT COUNT(*) as count FROM leave_requests WHERE status = 'approved'"
    ).get();
    const totalStudents = db.prepare(
        "SELECT COUNT(*) as count FROM users WHERE role = 'student'"
    ).get();

    res.json({
        total: totalRequests.count,
        pending: pendingCount.count,
        approved: approvedCount.count,
        totalStudents: totalStudents.count
    });
});

// 按班级统计
app.get('/api/statistics/by-class', requireAuth, requireRole('leader'), (req, res) => {
    const stats = db.prepare(`
        SELECT c.id, c.name as class_name,
               COUNT(lr.id) as total_leaves,
               SUM(CASE WHEN lr.status = 'approved' THEN 1 ELSE 0 END) as approved_leaves,
               SUM(CASE WHEN lr.status = 'rejected' THEN 1 ELSE 0 END) as rejected_leaves,
               SUM(CASE WHEN lr.status = 'leader_pending' THEN 1 ELSE 0 END) as pending_leaves
        FROM classes c
        LEFT JOIN users u ON u.class_id = c.id
        LEFT JOIN leave_requests lr ON lr.student_id = u.id
        GROUP BY c.id
        ORDER BY total_leaves DESC
    `).all();
    res.json({ stats });
});

// 按学生统计（请假最多的学生）
app.get('/api/statistics/by-student', requireAuth, requireRole('leader'), (req, res) => {
    const stats = db.prepare(`
        SELECT u.id, u.real_name, c.name as class_name,
               COUNT(lr.id) as total_leaves,
               SUM(lr.days) as total_days,
               SUM(CASE WHEN lr.status = 'approved' THEN 1 ELSE 0 END) as approved_count
        FROM users u
        LEFT JOIN classes c ON u.class_id = c.id
        LEFT JOIN leave_requests lr ON lr.student_id = u.id
        WHERE u.role = 'student'
        GROUP BY u.id
        ORDER BY total_leaves DESC
    `).all();
    res.json({ stats });
});

// ============================================
// 获取班级列表
// ============================================
app.get('/api/classes', requireAuth, (req, res) => {
    const classes = db.prepare('SELECT * FROM classes ORDER BY id').all();
    res.json({ classes });
});

// ============================================
// 前端路由（SPA fallback）
// ============================================

// 登录页
app.get('/', (req, res) => {
    if (req.session.user) {
        const role = req.session.user.role;
        return res.redirect(`/${role}/dashboard.html`);
    }
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 角色页面路由（未登录重定向到首页）
['student', 'teacher', 'leader'].forEach(role => {
    app.get(`/${role}/*`, (req, res, next) => {
        if (!req.session.user || req.session.user.role !== role) {
            return res.redirect('/');
        }
        next();
    });
});

// ============================================
// 启动服务器
// ============================================
app.listen(PORT, () => {
    console.log(`请假管理系统已启动: http://localhost:${PORT}`);
    console.log('测试账号:');
    console.log('  学生: student1 ~ student4  密码: 123456');
    console.log('  教师: teacher1, teacher2   密码: 123456');
    console.log('  领导: leader1             密码: 123456');
});
