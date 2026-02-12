/**
 * 基金周度数据爬虫脚本
 * 从天天基金获取最近8周的涨跌幅度数据
 */

import axios from 'axios'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
)

const axiosInstance = axios.create({
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Referer': 'https://fund.eastmoney.com/'
  },
  timeout: 15000
})

/**
 * 获取基金历史净值数据 - 使用新的 API 接口
 */
async function getFundHistoryData(fundCode) {
  try {
    const url = `https://fundmobapi.eastmoney.com/FundMNewApi/FundMNHisNetList?deviceid=1234567.py.service&version=6.5.5&appVersion=6.5.5&product=EFund&plat=web&FCODE=${fundCode}&IsShareNet=false&pageIndex=1&pageSize=80`
    const response = await axiosInstance.get(url)
   
    if (!response.data) {
      console.warn(`❌ 无法获取基金 ${fundCode} 的数据`)
      return null
    }
    // 新 API 返回结构不同，需要解析 response.data
    const historyList = response.data.Datas
   
    if (!historyList || historyList.length === 0) {
      console.warn(`⚠️ 基金 ${fundCode} 没有历史数据`)
      return null
    }

    return historyList
  } catch (error) {
    console.error(`❌ 获取基金 ${fundCode} 数据失败:`, error.message)
    return null
  }
}

/**
 * 计算周度涨跌幅 - 兼容新 API 数据格式
 */
function calculateWeeklyReturns(navList) {
  const weeklyData = []
  
  if (navList.length < 2) return weeklyData

  // 新 API 数据已按时间从新到旧排列
  const sortedList = navList

  // 获取最近8周的数据
  const today = new Date()
  let currentWeekStart = new Date(today)
  currentWeekStart.setDate(today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1))

  for (let week = 0; week < 8; week++) {
    const weekEnd = new Date(currentWeekStart)
    weekEnd.setDate(weekEnd.getDate() + 6)

    // 找到这一周内的净值数据
    // 新 API 可能使用不同的字段名，尝试多个可能的日期字段
    const weekData = sortedList.filter(item => {
      let navDate
      // 尝试不同的日期字段格式
      if (item.FSRQ) {
        navDate = new Date(item.FSRQ)
      } else if (item.jzrq) {
        navDate = new Date(item.jzrq)
      } else if (item.date) {
        navDate = new Date(item.date)
      } else {
        return false
      }
      
      return !isNaN(navDate.getTime()) && navDate >= currentWeekStart && navDate <= weekEnd
    })

    if (weekData.length > 0) {
      // 获取周初和周末的净值
      // 新 API 可能使用不同的净值字段名
      let weekStartNav = parseFloat(weekData[0].DWJZ || weekData[0].dwjz || weekData[0].nav)
      let weekEndNav = parseFloat(weekData[weekData.length - 1].DWJZ || weekData[weekData.length - 1].dwjz || weekData[weekData.length - 1].nav)

      if (isNaN(weekStartNav) || isNaN(weekEndNav)) {
        continue
      }

      const weeklyReturn = ((weekEndNav - weekStartNav) / weekStartNav * 100).toFixed(4)
      const avgNav = (weekEndNav + weekStartNav) / 2

      weeklyData.push({
        week_number: 8 - week,
        week_start_date: currentWeekStart.toISOString().split('T')[0],
        week_end_date: new Date(weekEnd).toISOString().split('T')[0],
        nav: parseFloat(avgNav.toFixed(4)),
        weekly_return: parseFloat(weeklyReturn)
      })
    }

    currentWeekStart.setDate(currentWeekStart.getDate() - 7)
  }

  return weeklyData.reverse()
}

/**
 * 保存周度数据到数据库
 */
async function saveWeeklyData(fundId, fundCode, weeklyData) {
  try {
    for (const week of weeklyData) {
      const { error } = await supabase
        .from('fund_weekly_performance')
        .upsert([
          {
            fund_id: fundId,
            week_number: week.week_number,
            week_start_date: week.week_start_date,
            week_end_date: week.week_end_date,
            nav: week.nav,
            weekly_return: week.weekly_return,
            recorded_date: new Date().toISOString().split('T')[0]
          }
        ], {
          onConflict: 'fund_id,week_number,recorded_date'
        })

      if (error) {
        console.error(`❌ 保存基金 ${fundCode} 周度数据失败:`, error.message)
        return false
      }
    }
    return true
  } catch (error) {
    console.error(`❌ 保存周度数据异常:`, error.message)
    return false
  }
}

/**
 * 爬取所有基金数据
 */
async function crawlAllFunds(seedMode = false) {
  try {
    console.log('🚀 开始爬取基金数据...\n')

    // 获取所有基金
    let { data: funds, error } = await supabase
      .from('funds')
      .select('id, fund_code, fund_name')

    if (error) {
      console.error('❌ 获取基金列表失败:', error.message)
      return
    }

    if (funds.length === 0) {
      console.warn('⚠️ 数据库中没有基金数据')
      return
    }

    console.log(`📊 开始处理 ${funds.length} 只基金\n`)

    let successCount = 0
    for (let i = 0; i < funds.length; i++) {
      const fund = funds[i]
      process.stdout.write(`[${i + 1}/${funds.length}] 处理 ${fund.fund_name}(${fund.fund_code})... `)

      // 获取历史数据
      const navList = await getFundHistoryData(fund.fund_code)
      
      if (!navList) {
        console.log('❌ 获取数据失败')
        continue
      }

      // 计算周度涨跌幅
      const weeklyData = calculateWeeklyReturns(navList)

      if (weeklyData.length === 0) {
        console.log('⚠️ 无法计算周度数据')
        continue
      }

      // 保存到数据库
      const saved = await saveWeeklyData(fund.id, fund.fund_code, weeklyData)
      
      if (saved) {
        console.log(`✅ 已保存 ${weeklyData.length} 周数据`)
        successCount++
      } else {
        console.log('❌ 保存失败')
      }

      // 添加延迟避免请求过快
      await new Promise(resolve => setTimeout(resolve, 1000))
    }

    console.log(`\n✨ 完成! 成功处理 ${successCount}/${funds.length} 只基金`)
  } catch (error) {
    console.error('❌ 爬虫执行失败:', error.message)
  }
}

// 执行爬虫
const args = process.argv.slice(2)
const seedMode = args.includes('--seed')
crawlAllFunds(seedMode)
