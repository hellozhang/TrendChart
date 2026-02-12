/**
 * Supabase 数据库初始化脚本
 * 在首次运行前执行此脚本来初始化数据库表
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
)

async function initDatabase() {
  try {
    console.log('🚀 开始初始化数据库...\n')

    // 检查表是否存在
    console.log('📋 检查表结构...')

    // 验证 funds 表
    const { data: fundsData, error: fundsError } = await supabase
      .from('funds')
      .select('*')
      .limit(1)

    if (fundsError && fundsError.code === 'PGRST116') {
      console.warn('⚠️ funds 表不存在，请先在 Supabase 控制台执行初始化 SQL')
      return false
    }

    // 验证 groups 表
    const { data: groupsData, error: groupsError } = await supabase
      .from('groups')
      .select('*')
      .limit(1)

    if (groupsError && groupsError.code === 'PGRST116') {
      console.warn('⚠️ groups 表不存在，请先在 Supabase 控制台执行初始化 SQL')
      return false
    }

    // 验证 group_funds 表
    const { data: groupFundsData, error: groupFundsError } = await supabase
      .from('group_funds')
      .select('*')
      .limit(1)

    if (groupFundsError && groupFundsError.code === 'PGRST116') {
      console.warn('⚠️ group_funds 表不存在，请先在 Supabase 控制台执行初始化 SQL')
      return false
    }

    // 验证 fund_weekly_performance 表
    const { data: perfData, error: perfError } = await supabase
      .from('fund_weekly_performance')
      .select('*')
      .limit(1)

    if (perfError && perfError.code === 'PGRST116') {
      console.warn('⚠️ fund_weekly_performance 表不存在，请先在 Supabase 控制台执行初始化 SQL')
      return false
    }

    console.log('✅ 所有表都已存在\n')

    // 检查初始数据
    console.log('📊 检查初始数据...')

    const { data: groups } = await supabase
      .from('groups')
      .select('*')

    if (!groups || groups.length === 0) {
      console.log('📝 初始化默认分组...')

      const { error: insertError } = await supabase
        .from('groups')
        .insert([
          { group_name: '蓝筹基金', description: '追踪主要蓝筹基金表现' },
          { group_name: '成长基金', description: '追踪成长型基金表现' },
          { group_name: '消费基金', description: '追踪消费行业基金表现' }
        ])

      if (insertError && !insertError.message.includes('duplicate')) {
        console.error('❌ 插入分组失败:', insertError.message)
        return false
      }
      console.log('✅ 默认分组已创建')
    } else {
      console.log(`✅ 已有 ${groups.length} 个分组`)
    }

    const { data: funds } = await supabase
      .from('funds')
      .select('*')

    if (!funds || funds.length === 0) {
      console.log('📝 初始化默认基金...')

      const { error: insertError } = await supabase
        .from('funds')
        .insert([
          { fund_code: '110022', fund_name: '易方达消费行业' },
          { fund_code: '163402', fund_name: '兴全趋势投资' },
          { fund_code: '519674', fund_name: '银河创新成长' },
          { fund_code: '470018', fund_name: '汇添富均衡增长' },
          { fund_code: '000001', fund_name: '华夏成长' },
          { fund_code: '000021', fund_name: '华夏优势增长' },
          { fund_code: '161725', fund_name: '招商优质成长' },
          { fund_code: '110029', fund_name: '易方达消费精选' }
        ])

      if (insertError && !insertError.message.includes('duplicate')) {
        console.error('❌ 插入基金失败:', insertError.message)
        return false
      }
      console.log('✅ 默认基金已创建')
    } else {
      console.log(`✅ 已有 ${funds.length} 只基金`)
    }

    console.log('\n✨ 数据库初始化完成！')
    console.log('\n📚 后续步骤：')
    console.log('1. 运行 npm run server 启动后端 API 服务')
    console.log('2. 在另一个终端运行 npm run dev 启动前端开发服务器')
    console.log('3. 运行 npm run crawler 爬取基金周度数据')
    console.log('\n访问 http://localhost:5173 查看应用')

    return true
  } catch (error) {
    console.error('❌ 初始化失败:', error.message)
    return false
  }
}

// 执行初始化
initDatabase().then(success => {
  process.exit(success ? 0 : 1)
})
