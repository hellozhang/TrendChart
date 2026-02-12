@echo off
chcp 65001 > nul
cls
echo.
echo 🚀 基金追踪分析系统 - 启动脚本
echo ================================
echo.
echo 正在启动后端 API 服务器和前端...
echo.

REM 启动后端服务器 (在新窗口)
start "API Server (后端)" cmd /k npm run server

REM 等待 3 秒让后端启动
timeout /t 3 /nobreak

REM 启动前端开发服务器 (在新窗口)
start "Vite Dev Server (前端)" cmd /k npm run dev

echo.
echo ✅ 已启动两个服务：
echo   - 后端 API: http://localhost:3001
echo   - 前端应用: http://localhost:5173
echo.
echo 💡 提示: 
echo   - 所有输出显示在各自的窗口中
echo   - 关闭任一窗口来停止该服务
echo   - 同时关闭两个窗口来完全停止应用
echo.
