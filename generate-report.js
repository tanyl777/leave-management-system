// 生成请假管理系统实验报告 .docx
const docx = require('docx');
const fs = require('fs');

const {
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
    AlignmentType, WidthType, BorderStyle, HeadingLevel, PageBreak
} = docx;

// ============================================
// 填写内容
// ============================================
const info = {
    major: '计算机科学与技术',
    class: '2024-1班',
    studentId: '20240101001',
    name: '张三',
    courseName: 'Web程序设计',
    semester: '2025-2026学年度第2学期',
    courseType: '专业必修',
    expDate: '2026年5月15日',
    expName: '高校二级学院请假管理系统',
    purpose: `1. 掌握Web前端开发技术（HTML5、CSS3、Bootstrap 5响应式框架），实现PC端和移动端自适应；
2. 掌握Node.js后端开发技术，熟练使用Express框架搭建RESTful API；
3. 掌握SQLite数据库设计与操作，理解关系型数据库的CRUD操作；
4. 理解多角色权限管理系统的设计思路，掌握Session认证机制；
5. 掌握ECharts/Chart.js数据可视化技术，实现统计图表展示；
6. 培养完整的Web全栈项目开发能力，从需求分析到部署上线。`,
    hardware: `一、硬件环境
  • PC机一台（推荐配置：Intel Core i5及以上，8GB RAM，128GB SSD）
  • 移动端测试设备（Android/iOS手机）一台

二、软件环境
  • 操作系统：Windows 10/11 或 macOS
  • 开发工具：VS Code
  • 运行环境：Node.js 18.x LTS
  • 数据库：SQLite 3（通过better-sqlite3库操作）
  • 浏览器：Chrome/Firefox/Edge（推荐最新版本）
  • 测试工具：浏览器开发者工具（F12）、curl/Postman
  • 版本管理：Git

三、前端框架与库
  • Bootstrap 5.3.2（响应式UI框架）
  • Chart.js 4.4.1（数据可视化图表库）
  • Bootstrap Icons 1.11.2（图标库）

四、后端技术栈
  • Express.js 4.18.2（Web应用框架）
  • express-session 1.17.3（会话管理）
  • better-sqlite3 9.4.3（SQLite数据库驱动）
  • bcryptjs 2.4.3（密码加密库）`,
    content: `一、需求分析

本系统为高校二级学院设计一个Web请假管理系统。主要业务流程包括：
1. 学生通过手机端或PC端发起请假申请，填写请假类型、起止日期和请假原因。
2. 系统根据请假天数自动判断审批流程：请假3天内由班主任或辅导员审批；请假3天以上需要班主任初审后转学院领导终审。
3. 学院领导可以查看统计分析：哪个班级请假最多，哪个同学请假最多，各班请假审批通过率等。
4. 所有角色均可在手机端完成操作，系统采用Bootstrap 5响应式框架实现自适应布局。

二、数据库设计

系统设计了4张数据表：
1. classes（班级表）：存储班级基本信息，包括班级名称、所属系别、年级。
2. users（用户表）：存储学生、教师、领导三类用户，通过role字段区分角色，使用CHECK约束保证数据完整性。
3. leave_requests（请假申请表）：记录每次请假申请，包括请假类型、起止日期、天数、原因和审批状态。
4. approvals（审批记录表）：记录每次审批操作，包括审批人、审批结果和审批意见，支持完整的审批追溯。

三、系统架构

采用前后端分离架构：
• 前端：Bootstrap 5 + Vanilla JavaScript，通过Fetch API与后端通信
• 后端：Node.js + Express，提供RESTful API接口
• 数据库：SQLite 3，通过better-sqlite3驱动操作
• 认证：Session-based认证，24小时有效期

四、核心功能实现

1. 登录模块（public/index.html）
   采用渐变背景的卡片式设计，用户输入用户名和密码后，通过POST /api/login接口验证身份，根据角色自动跳转到对应首页。

2. 学生端功能
   （1）首页（student/dashboard.html）：展示个人请假统计（总数/待审批/已批准/已拒绝），提供快捷入口。
   （2）发起请假（student/apply.html）：表单包含请假类型选择、开始/结束日期选择、自动计算天数、请假原因填写，提交后进入审批流程。
   （3）请假记录（student/history.html）：表格展示所有请假记录，支持查看详情（含审批时间线和审批意见）。移动端自动切换为卡片视图。

3. 教师端功能
   （1）首页（teacher/dashboard.html）：显示所管班级的请假统计和待审批列表。
   （2）审批页面（teacher/approve.html）：按"待审批/全部"筛选，教师可查看学生请假详情后进行通过或拒绝操作，支持填写审批意见。

4. 学院领导端功能
   （1）首页（leader/dashboard.html）：全学院请假总览统计（总数/待审批/已批准/学生总数）。
   （2）审批页面（leader/approve.html）：仅处理班主任已初审通过的>3天请假申请。
   （3）统计分析（leader/statistics.html）：通过Chart.js柱状图展示各班请假对比、学生请假排名，同时提供详细数据表格。

5. 审批流程引擎（server.js）
   实现二级审批状态机：
   • pending → teacher审批通过且天数≤3 → approved
   • pending → teacher审批通过且天数>3 → leader_pending
   • pending → teacher拒绝 → rejected
   • leader_pending → leader审批通过 → approved
   • leader_pending → leader拒绝 → rejected

五、移动端适配

每个页面均做响应式设计：
• 桌面端（≥768px）：完整表格视图，多列并排卡片
• 移动端（<768px）：卡片视图替代表格，按钮全宽化，表单占满屏幕宽度
• 导航栏在小屏自动折叠为汉堡菜单

六、遇到的问题及解决方法

1. 问题：SQLite外键约束默认不启用
   解决：在数据库初始化时执行PRAGMA foreign_keys = ON，确保数据参照完整性。

2. 问题：移动端表格显示不全导致用户体验差
   解决：使用Bootstrap的d-none d-md-block（桌面表格）和d-md-none（移动端卡片）双视图方案，根据屏幕宽度自动切换显示模式。

3. 问题：密码明文存储的安全风险
   解决：使用bcryptjs对密码进行哈希加盐处理，登录时使用bcrypt.compareSync验证。

4. 问题：不同角色看到不同数据范围的权限控制
   解决：在/api/leave/list接口中根据req.session.user.role返回不同范围数据——学生只看自己，教师看所管班级，领导看全部。

5. 问题：审批越权问题（教师审批非本班学生、领导审批≤3天请假）
   解决：在/api/leave/:id/approve接口中做多层权限校验：验证审批人身份、请假状态、学生归属班级。`,
    conclusion: `一、实验总结

通过本次Web课程设计，我完成了一个功能完整的高校二级学院请假管理系统。系统采用B/S架构，使用Node.js+Express作为后端，SQLite作为数据库，Bootstrap 5作为前端框架，实现了学生请假申请、多级审批流程和统计分析功能。

主要收获包括：
1. 掌握了Express.js框架的路由设计、中间件使用和Session认证机制，理解了Web应用的后端架构模式。
2. 深入理解了关系型数据库的设计思路：通过外键建立表间关联，通过CHECK约束保证数据完整性，通过状态字段实现业务流程控制。
3. 掌握了Bootstrap 5响应式布局的核心思想：栅格系统、断点适配、组件化开发，能够开发同时适配PC和移动端的Web应用。
4. 学会了使用Chart.js实现数据可视化，将统计数据以直观的图表形式呈现给用户。
5. 理解了多角色权限系统的设计：通过会话中的角色标识控制API访问权限和数据可见范围。
6. 掌握了前后端分离的开发模式：前端通过Fetch API调用后端RESTful接口，实现数据与视图的解耦。

二、心得体会

本次实验让我深刻体会到：
1. 软件工程中"先设计后编码"原则的重要性。在编写代码前先设计好数据库ER图、业务流程图和API接口文档，能够大幅减少返工。
2. 用户体验设计的重要性。移动端适配不是简单的缩放，而是需要重新思考信息架构——表格在手机上变成卡片、多列布局变为单列滚动。
3. 安全性是Web开发中不可忽视的一环。密码加密、权限校验、Session管理、状态验证等安全措施需要在设计阶段就纳入考虑。
4. 测试驱动开发的必要性。每个API接口编写后应立即用curl/Postman测试，前端页面应在不同屏幕尺寸下验证显示效果。

三、系统改进方向

1. 引入JWT替代Session，支持分布式部署和更好的跨域支持。
2. 集成短信/邮件通知功能，审批结果实时通知学生。
3. 添加图片上传功能，学生可上传请假证明材料。
4. 使用PDF导出功能，方便学院留档纸质请假条。
5. 引入Redis缓存，提升高并发下的统计查询性能。`
};

// ============================================
// 辅助函数
// ============================================
function createInfoField(label, value) {
    return new Paragraph({
        spacing: { before: 80, after: 80 },
        children: [
            new TextRun({ text: label, font: '宋体', bold: true, size: 24 }),
            new TextRun({ text: value, font: '宋体', size: 24 }),
        ],
    });
}

function createSectionTitle(text) {
    return new Paragraph({
        spacing: { before: 200, after: 100 },
        children: [
            new TextRun({ text: text, font: '黑体', bold: true, size: 28 }),
        ],
        border: { bottom: { style: BorderStyle.SINGLE, size: 1 } },
    });
}

function createBodyText(text) {
    const paragraphs = text.split('\n').map(line => {
        return new Paragraph({
            spacing: { before: 40, after: 40 },
            children: [
                new TextRun({ text: line, font: '宋体', size: 22 }),
            ],
        });
    });
    return paragraphs;
}

// ============================================
// 构建文档
// ============================================
const doc = new Document({
    styles: {
        default: {
            document: {
                run: { font: '宋体', size: 22 },
            },
        },
    },
    sections: [{
        properties: {
            page: {
                margin: { top: 1000, bottom: 1000, left: 1200, right: 1200 },
            },
        },
        children: [
            // 标题
            new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 300 },
                children: [
                    new TextRun({ text: '实  验  报  告', font: '黑体', bold: true, size: 36 }),
                ],
            }),
            new Paragraph({ spacing: { after: 200 }, children: [] }),

            // 信息行1
            new Paragraph({
                spacing: { after: 100 },
                children: [
                    new TextRun({ text: `专业：${info.major}              `, font: '宋体', size: 22 }),
                    new TextRun({ text: `班级：${info.class}              `, font: '宋体', size: 22 }),
                    new TextRun({ text: `学号：${info.studentId}`, font: '宋体', size: 22 }),
                ],
            }),
            new Paragraph({
                spacing: { after: 100 },
                children: [
                    new TextRun({ text: `姓名：${info.name}`, font: '宋体', size: 22 }),
                ],
            }),
            new Paragraph({
                spacing: { after: 100 },
                children: [
                    new TextRun({ text: `课程名称：${info.courseName}                      ${info.semester}`, font: '宋体', size: 22 }),
                ],
            }),
            new Paragraph({
                spacing: { after: 200 },
                children: [
                    new TextRun({ text: `课程类别：${info.courseType}                          实验时间：${info.expDate}`, font: '宋体', size: 22 }),
                ],
            }),

            // 实验名称
            createSectionTitle(`实验名称：${info.expName}`),

            // 实验目的和要求
            createSectionTitle('实验目的和要求：'),
            ...createBodyText(info.purpose),

            // 实验软硬件要求
            createSectionTitle('实验软硬件要求：'),
            ...createBodyText(info.hardware),

            // 实验内容
            createSectionTitle('实验内容、实验过程、所遇问题及其解决方法：'),
            ...createBodyText(info.content),

            // 实验总结
            createSectionTitle('实验总结及心得体会：'),
            ...createBodyText(info.conclusion),

            // 成绩行
            new Paragraph({ spacing: { before: 300 }, children: [
                new TextRun({ text: `评定成绩：___________            批阅教师：___________                20XX年___月___日`, font: '宋体', size: 22 }),
            ] }),
        ],
    }],
});

// ============================================
// 输出文件
// ============================================
Packer.toBuffer(doc).then(buffer => {
    fs.writeFileSync('c:/CodeEnv/AiCode/Web课程设计/实验报告_请假管理系统.docx', buffer);
    console.log('✅ 实验报告已生成: 实验报告_请假管理系统.docx');
    console.log(`   文件大小: ${(buffer.length / 1024).toFixed(1)} KB`);
});