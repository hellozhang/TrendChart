# 项目结构说明

## 目录组织

```
fund-tracker/
├── src/                          # 前端源码
│   ├── main.jsx                  # 入口文件
│   ├── App.jsx                   # 主应用组件
│   ├── index.css                 # 全局样式
│   └── components/
│       ├── GroupManager.jsx       # 分组管理组件
│       ├── FundAnalyzer.jsx       # 基金分析器组件
│       ├── FundSearch.jsx         # 基金搜索组件
│       └── FundTrendChart.jsx     # 趋势图表组件
│
├── server/                        # 后端源码
│   └── index.js                  # Express API 服务器
│
├── scripts/                       # 工具脚本
│   ├── crawler.js                # 天天基金数据爬虫
│   ├── init-db.sql               # 数据库初始化 SQL
│   ├── setup.sh                  # Linux/Mac 快速设置
│
├── .env                          # 环境变量配置
├── .gitignore                    # Git 忽略文件
├── package.json                  # NPM 依赖和脚本
├── vite.config.js                # Vite 构建配置
├── index.html                    # HTML 入口
├── USAGE.md                      # 使用指南
└── PROJECT_STRUCTURE.md          # 本文件

```

## 核心文件说明

### 前端组件

#### `src/App.jsx`
主应用入口，集成所有功能模块：
- 连接 Supabase
- 加载分组列表
- 管理分组切换和基金加载

#### `src/components/GroupManager.jsx`
分组管理组件：
- 创建新分组
- 设置分组名称和描述
- 实时验证输入

#### `src/components/FundSearch.jsx`
基金搜索和添加组件：
- 输入基金编码
- 自动查询基金信息
- 添加基金到分组
- 实时反馈用户操作结果

#### `src/components/FundAnalyzer.jsx`
基金分析器（主体组件）：
- 显示分组选择下拉菜单
- 列出分组内所有基金
- 集成搜索和图表组件
- 支持删除基金

#### `src/components/FundTrendChart.jsx`
趋势分析和图表展示：
- 统计数据展示（平均收益、最高/最低等）
- 柱状图：显示周度收益率
- 折线图：显示单位净值走势
- 数据更新时间戳

### 后端服务

#### `server/index.js`
Express API 服务器，提供以下接口：

**基金搜索**
- `GET /api/fund/search/:fundCode` - 搜索基金并自动存储

**分组管理**
- `GET /api/groups` - 获取所有分组
- `POST /api/groups` - 创建分组
- `GET /api/groups/:groupId/funds` - 获取分组基金列表
- `POST /api/groups/:groupId/funds` - 添加基金到分组
- `DELETE /api/groups/:groupId/funds/:fundId` - 删除分组基金

**数据查询**
- `GET /api/fund/:fundId/performance` - 获取基金周度表现

### 爬虫脚本

#### `scripts/crawler.js`
天天基金数据爬虫：

**主要功能**
- 连接 Supabase 数据库
- 获取所有基金列表
- 调用东方财富 API 获取净值数据
- 计算过去 8 周的周度收益率
- 存储数据到 `fund_weekly_performance` 表
- 支持增量更新（同日期只更新一次）

**命令**
```bash
npm run crawler           # 更新所有基金数据
npm run crawler:seed      # 添加示例基金并更新数据
```

### 数据库配置

#### `scripts/init-db.sql`
数据库初始化脚本，创建以下表：

**funds 表**
- 存储基金基本信息
- fund_code 字段唯一
- 自动记录创建和更新时间

**groups 表**
- 存储分组信息
- 支持分组名称和描述

**group_funds 表**
- 关联表，建立基金与分组的多对多关系
- 防止重复关联

**fund_weekly_performance 表**
- 存储周度表现数据
- 包含收益率、净值、周数等信息
- 按 (fund_id, week_number, recorded_date) 唯一索引

## 数据流说明

### 用户操作流程
```
1. 创建分组
   └─> POST /api/groups
       └─> Supabase 插入 groups 表

2. 搜索基金
   └─> GET /api/fund/search/:fundCode
       ├─> 检查本地数据库
       ├─> 如不存在，调用天天基金 API
       └─> Supabase 自动存储基金信息

3. 添加基金到分组
   └─> POST /api/groups/:groupId/funds
       └─> Supabase 插入 group_funds 关联

4. 查看趋势分析
   └─> GET /api/fund/:fundId/performance
       ├─> Supabase 查询 fund_weekly_performance
       └─> Recharts 渲染图表
```

### 数据爬取流程
```
1. 运行爬虫脚本
   └─> npm run crawler

2. 连接 Supabase
   └─> 获取所有 funds

3. 对每个基金
   ├─> 调用天天基金 API 获取净值历史
   ├─> 计算 8 周收益率
   └─> Upsert 到 fund_weekly_performance

4. 生成报告
   └─> 显示成功/失败统计
```

## 环境配置

### .env 文件
```env
# Supabase 配置
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_ANON_KEY="your-public-key"

# API 服务器地址
VITE_API_URL="http://localhost:3001"

# Node 环境（可选）
PORT=3001
NODE_ENV=development
```

## 技术栈详解

### 前端
- **React 18** - UI 框架
- **Vite** - 打包工具
- **Recharts** - 数据可视化库
- **Supabase JS Client** - 数据库连接

### 后端
- **Express.js** - Web 框架
- **Axios** - HTTP 客户端
- **CORS** - 跨域资源共享
- **Supabase JS Client** - 数据库连接

### 数据库
- **Supabase** - PostgreSQL 托管服务
- **PostgREST** - 自动 REST API

### 数据源
- **东方财富 API** - 天天基金数据源

## 构建和部署

### 开发模式
```bash
npm run dev        # 启动前端开发服务
npm run server     # 启动后端服务
npm run crawler    # 运行爬虫
```

### 生产构建
```bash
npm run build      # 构建前端
node server/index.js  # 启动后端
```

### 环境变量配置
修改 `.env` 中的配置：
- 生产环境的 Supabase URL 和 Key
- 生产环境的 API 服务器地址
- 其他运行时配置

## 扩展建议

### 功能增强
1. **用户认证** - 添加登录系统
2. **持久化配置** - 保存用户的分组和基金列表
3. **数据导出** - 支持 Excel/CSV 导出
4. **告警功能** - 设置涨跌幅度告警
5. **更多统计** - 波动率、夏普比率等

### 性能优化
1. **缓存** - Redis 缓存 API 响应
2. **数据库索引** - 优化查询性能
3. **前端懒加载** - 按需加载组件
4. **图表优化** - 虚拟化长列表

### 运维改进
1. **定时任务** - 使用 node-schedule 或外部 cron
2. **日志记录** - Winston/Pino 日志库
3. **错误监控** - Sentry 错误追踪
4. **Docker 部署** - 容器化部署

## 常见问题

**Q: 如何添加新的基金？**
A: 在前端输入基金编码，系统会自动查询并添加到数据库。

**Q: 数据多久更新一次？**
A: 根据爬虫脚本的执行频率，可配置为每日运行。

**Q: 如何修改时间范围？**
A: 修改 `crawler.js` 中的 API 参数 pageSize 和计算逻辑。

**Q: 支持多用户吗？**
A: 目前是单用户应用，可添加认证实现多用户功能。
