-- ============================================
-- 高校二级学院请假管理系统 - 数据库设计
-- ============================================

-- 1. 班级表
CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,          -- 班级名称，如"计算机科学2024-1班"
    department VARCHAR(100),             -- 所属系/专业
    grade VARCHAR(20)                    -- 年级，如"2024级"
);

-- 2. 用户表（学生、班主任/辅导员、学院领导）
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL, -- 登录账号
    password VARCHAR(255) NOT NULL,       -- 加密后的密码
    real_name VARCHAR(50) NOT NULL,       -- 真实姓名
    role VARCHAR(20) NOT NULL CHECK(role IN ('student','teacher','leader')),
    class_id INTEGER,                     -- 学生所属班级ID（教师可为所管班级ID）
    phone VARCHAR(20),                    -- 联系电话
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id)
);

-- 3. 请假申请表
CREATE TABLE IF NOT EXISTS leave_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,          -- 请假学生ID
    leave_type VARCHAR(20) NOT NULL,      -- 请假类型：事假/病假/其他
    start_date DATE NOT NULL,             -- 开始日期
    end_date DATE NOT NULL,               -- 结束日期
    days INTEGER NOT NULL,                -- 请假天数
    reason TEXT NOT NULL,                 -- 请假原因
    status VARCHAR(20) DEFAULT 'pending', -- pending/teacher_approved/leader_pending/approved/rejected
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id)
);

-- 4. 审批记录表
CREATE TABLE IF NOT EXISTS approvals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    approver_id INTEGER NOT NULL,         -- 审批人ID
    approver_role VARCHAR(20) NOT NULL,   -- 审批人角色 teacher/leader
    action VARCHAR(20) NOT NULL,          -- approve/reject
    comment TEXT,                         -- 审批意见
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES leave_requests(id),
    FOREIGN KEY (approver_id) REFERENCES users(id)
);

-- ============================================
-- 初始测试数据
-- 密码均为 123456 的 bcrypt 哈希值
-- ============================================

-- 班级数据
INSERT INTO classes (name, department, grade) VALUES
('计算机科学与技术2024-1班', '计算机系', '2024级'),
('计算机科学与技术2024-2班', '计算机系', '2024级'),
('软件工程2024-1班', '软件工程系', '2024级');

-- 学生（密码: 123456）
INSERT INTO users (username, password, real_name, role, class_id, phone) VALUES
('student1', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '张三', 'student', 1, '13800001001'),
('student2', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '李四', 'student', 1, '13800001002'),
('student3', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '王五', 'student', 2, '13800001003'),
('student4', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '赵六', 'student', 3, '13800001004');

-- 班主任/辅导员（密码: 123456）
INSERT INTO users (username, password, real_name, role, class_id, phone) VALUES
('teacher1', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '刘老师', 'teacher', 1, '13900002001'),
('teacher2', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '陈老师', 'teacher', 2, '13900002002');

-- 学院领导（密码: 123456）
INSERT INTO users (username, password, real_name, role, class_id, phone) VALUES
('leader1', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '张院长', 'leader', NULL, '13700003001');