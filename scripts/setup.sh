#!/bin/bash

echo "🚀 基金追踪分析系统 - 快速设置"
echo "================================"

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未找到 Node.js，请先安装 Node.js"
    exit 1
fi

echo "✅ 找到 Node.js: $(node -v)"

# 安装依赖
echo ""
echo "📦 安装依赖中..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ 依赖安装完成"
else
    echo "❌ 依赖安装失败"
    exit 1
fi

echo ""
echo "✅ 设置完成！"
echo ""
echo "📖 后续步骤："
echo "1. 在 Supabase 控制台执行 scripts/init-db.sql 创建数据库表"
echo "2. 在一个终端运行: npm run server    (启动后端 API)"
echo "3. 在另一个终端运行: npm run dev     (启动前端)"
echo "4. 在第三个终端运行: npm run crawler:seed (初始化数据)"
echo ""
echo "🌐 访问地址: http://localhost:5173"
