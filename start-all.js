/**
 * 同时启动前端和后端的脚本
 * 使用方法: node start-all.js
 */

import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

console.log('🚀 启动基金追踪分析系统...\n')

// 启动后端 API 服务器
console.log('📡 启动后端 API 服务器...')
const serverProcess = spawn('node', ['server/index.js'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: true
})

serverProcess.on('error', (err) => {
  console.error('❌ 后端启动失败:', err.message)
})

// 延迟 3 秒后启动前端，确保后端已就绪
setTimeout(() => {
  console.log('\n🎨 启动前端开发服务器...\n')
  const vitProcess = spawn('npm', ['run', 'dev'], {
    cwd: __dirname,
    stdio: 'inherit',
    shell: true
  })

  vitProcess.on('error', (err) => {
    console.error('❌ 前端启动失败:', err.message)
  })

  // 捕获进程退出信号
  process.on('SIGINT', () => {
    console.log('\n\n👋 关闭应用...')
    serverProcess.kill()
    vitProcess.kill()
    process.exit(0)
  })
}, 3000)

console.log('⏳ 等待后端启动...')
