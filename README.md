# 高校二级学院请假管理系统

基于 Node.js + Express + SQLite 的 Web 请假管理系统，支持学生/班主任/学院领导三级角色，二级审批流程。

## 技术栈

| 技术 | 说明 |
|------|------|
| **后端** | Node.js + Express 4.x |
| **数据库** | SQLite (better-sqlite3) |
| **前端** | Bootstrap 5 + Chart.js |
| **认证** | bcryptjs + express-session |

## 功能概览

| 功能 | 说明 |
|------|------|
| **学生发起请假** | 填写类型、日期、原因，自动计算天数 |
| **≤3天审批** | 班主任直接审批通过即生效 |
| **>3天审批** | 班主任初审 → 学院领导终审（二级审批） |
| **按班级统计** | 各班请假次数柱状图 + 通过/拒绝率对比 |
| **按学生统计** | 请假次数排名 + 累计天数排行榜 |
| **审批记录** | 每次审批操作完整记录，可追溯 |
| **移动端适配** | Bootstrap 5 响应式，手机端卡片视图 + 桌面端表格视图 |

## 项目结构

```
leave-management-system/
├── server.js                 # 后端服务（Express + SQLite，单文件）
├── package.json              # 依赖配置
├── database/
│   └── schema.sql            # 建表语句 + 初始数据
├── public/
│   ├── index.html            # 登录页面
│   ├── css/style.css         # 全局样式（移动端适配）
│   ├── js/app.js             # 公共 JS 工具
│   ├── student/
│   │   ├── dashboard.html    # 学生首页（统计卡片）
│   │   ├── apply.html        # 发起请假（自动计算天数）
│   │   └── history.html      # 请假记录（含详情弹窗）
│   ├── teacher/
│   │   ├── dashboard.html    # 教师首页（待审批列表）
│   │   └── approve.html      # 审批页面（通过/拒绝）
│   └── leader/
│       ├── dashboard.html    # 领导首页（全局统计）
│       ├── approve.html      # 领导审批（>3天请假）
│       └── statistics.html   # 统计分析（Chart.js 图表）
└── 一键启动.bat              # Windows 一键启动脚本
```

## 快速开始

```bash
# 克隆仓库
git clone https://github.com/tanyl777/leave-management-system.git
cd leave-management-system

# 安装依赖
npm install

# 启动服务
npm start

# 浏览器访问
# http://localhost:3000
```

## 测试账号

所有账号密码均为 `123456`。

| 角色 | 账号 | 姓名 | 说明 |
|------|------|------|------|
| 学生 | `student1` ~ `student4` | 张三/李四/王五/赵六 | 分属不同班级 |
| 班主任 | `teacher1`, `teacher2` | 刘老师/陈老师 | 各自管理不同班级 |
| 学院领导 | `leader1` | 张院长 | 可查看全局统计 |

## 审批流程

```
学生提交请假
    │
    ├── ≤3天 ──→ 班主任审批 ──→ 通过/拒绝
    │
    └── >3天 ──→ 班主任初审 ──→ 通过 ──→ 领导终审 ──→ 通过/拒绝
                                            │
                                         拒绝 ──→ 直接拒绝
```

状态流转：`pending` → `teacher_approved` → `leader_pending` → `approved` / `rejected`

## 数据库设计

4 张核心表：

| 表 | 说明 |
|----|------|
| `classes` | 班级信息 |
| `users` | 用户（学生/教师/领导），角色用 CHECK 约束 |
| `leave_requests` | 请假申请，状态流转在服务端控制 |
| `approvals` | 审批记录，关联请假 ID 和审批人 |
