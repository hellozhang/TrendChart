@echo off
echo 🚀 基金追踪分析系统 - 快速设置
echo ================================

where node >nul 2>nul
if errorlevel 1 (
    echo ❌ 未找到 Node.js，请先安装 Node.js
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo ✅ 找到 Node.js: %NODE_VERSION%

echo.
echo 📦 安装依赖中...
call npm install

if errorlevel 1 (
    echo ❌ 依赖安装失败
    exit /b 1
)

echo ✅ 依赖安装完成

echo.
echo ✅ 设置完成！
echo.
echo 📖 后续步骤：
echo 1. 在 Supabase 控制台执行 scripts/init-db.sql 创建数据库表
echo 2. 在一个终端运行: npm run server    ^(启动后端 API^)
echo 3. 在另一个终端运行: npm run dev     ^(启动前端^)
echo 4. 在第三个终端运行: npm run crawler:seed ^(初始化数据^)
echo.
echo 🌐 访问地址: http://localhost:5173
echo.
pause
