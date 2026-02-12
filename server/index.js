/**
 * 后端 API 服务
 * 提供基金数据查询和管理接口
 */

import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'
import axios from 'axios'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
)

const axiosInstance = axios.create({
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  },
  timeout: 10000
})

/**
 * 通过基金编码自动获取基金名称 - 使用新 API 接口
 */
app.get('/api/fund/search/:fundCode', async (req, res) => {
  try {
    const { fundCode } = req.params

    // 首先检查本地数据库
    const { data: existingFund } = await supabase
      .from('funds')
      .select('*')
      .eq('fund_code', fundCode)
      .single()

    if (existingFund) {
      return res.json({
        success: true,
        data: existingFund,
        source: 'local'
      })
    }

    // 从天天基金新 API 获取基金信息
    const url = `https://fundmobapi.eastmoney.com/FundMNewApi/FundMNHisNetList?deviceid=1234567.py.service&version=6.5.5&appVersion=6.5.5&product=EFund&plat=web&FCODE=${fundCode}&IsShareNet=false&pageIndex=1&pageSize=1`
    const response = await axiosInstance.get(url)
    
    if (!response.data) {
      return res.status(404).json({
        success: false,
        message: 'Fund not found'
      })
    }

    // 从响应中提取基金名称
    let fundName = null
    let fundData = response.data

    // 尝试从响应的 Data 中获取基金名称
    if (fundData.Data && fundData.Data.FundName) {
      fundName = fundData.Data.FundName
    } else if (fundData.FundName) {
      fundName = fundData.FundName
    } else if (fundData.Data && fundData.Data.HisNetList && fundData.Data.HisNetList.length > 0) {
      // 如果有历史数据，尝试从中提取基金名称
      const firstItem = fundData.Data.HisNetList[0]
      fundName = firstItem.FundName || firstItem.fundName || `基金 ${fundCode}`
    }

    if (!fundName) {
      fundName = `基金 ${fundCode}`
    }

    // 自动存入数据库
    const { data: newFund, error } = await supabase
      .from('funds')
      .insert([{
        fund_code: fundCode,
        fund_name: fundName
      }])
      .select()
      .single()

    if (error && !error.message.includes('duplicate')) {
      return res.json({
        success: true,
        data: {
          fund_code: fundCode,
          fund_name: fundName
        },
        source: 'external'
      })
    }

    res.json({
      success: true,
      data: newFund || { fund_code: fundCode, fund_name: fundName },
      source: 'created'
    })
  } catch (error) {
    console.error('Error searching fund:', error.message)
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
})

/**
 * 获取所有分组
 */
app.get('/api/groups', async (req, res) => {
  try {
    const { data: groups, error } = await supabase
      .from('groups')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    res.json({ success: true, data: groups })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 创建新分组
 */
app.post('/api/groups', async (req, res) => {
  try {
    const { group_name, description } = req.body

    const { data: group, error } = await supabase
      .from('groups')
      .insert([{ group_name, description }])
      .select()
      .single()

    if (error) throw error

    res.json({ success: true, data: group })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 获取分组内的所有基金及其周度表现
 */
app.get('/api/groups/:groupId/funds', async (req, res) => {
  try {
    const { groupId } = req.params

    const { data: funds, error } = await supabase
      .from('group_funds')
      .select(`
        funds(id, fund_code, fund_name),
        fund_id
      `)
      .eq('group_id', groupId)

    if (error) throw error

    // 获取每个基金的最近8周数据
    const fundsWithPerformance = await Promise.all(
      funds.map(async (item) => {
        const { data: performance } = await supabase
          .from('fund_weekly_performance')
          .select('*')
          .eq('fund_id', item.fund_id)
          .order('week_number', { ascending: true })
          .limit(8)

        return {
          ...item.funds,
          performance: performance || []
        }
      })
    )

    res.json({ success: true, data: fundsWithPerformance })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 添加基金到分组
 */
app.post('/api/groups/:groupId/funds', async (req, res) => {
  try {
    const { groupId } = req.params
    const { fund_id } = req.body

    const { data: groupFund, error } = await supabase
      .from('group_funds')
      .insert([{ group_id: parseInt(groupId), fund_id }])
      .select()
      .single()

    if (error) {
      if (error.message.includes('duplicate')) {
        return res.status(409).json({ success: false, message: 'Fund already in group' })
      }
      throw error
    }

    res.json({ success: true, data: groupFund })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 从分组删除基金
 */
app.delete('/api/groups/:groupId/funds/:fundId', async (req, res) => {
  try {
    const { groupId, fundId } = req.params

    const { error } = await supabase
      .from('group_funds')
      .delete()
      .eq('group_id', parseInt(groupId))
      .eq('fund_id', parseInt(fundId))

    if (error) throw error

    res.json({ success: true, message: 'Fund removed from group' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 获取基金的周度表现数据
 */
app.get('/api/fund/:fundId/performance', async (req, res) => {
  try {
    const { fundId } = req.params

    const { data: performance, error } = await supabase
      .from('fund_weekly_performance')
      .select('*')
      .eq('fund_id', parseInt(fundId))
      .order('week_number', { ascending: true })
      .limit(8)

    if (error) throw error

    res.json({ success: true, data: performance })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 删除分组
 */
app.delete('/api/groups/:groupId', async (req, res) => {
  try {
    const { groupId } = req.params

    const { error } = await supabase
      .from('groups')
      .delete()
      .eq('id', parseInt(groupId))

    if (error) throw error

    res.json({ success: true, message: 'Group deleted' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 更新分组
 */
app.put('/api/groups/:groupId', async (req, res) => {
  try {
    const { groupId } = req.params
    const { group_name, description } = req.body

    const { data: group, error } = await supabase
      .from('groups')
      .update({ group_name, description, updated_at: new Date().toISOString() })
      .eq('id', parseInt(groupId))
      .select()
      .single()

    if (error) throw error

    res.json({ success: true, data: group })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 获取分组内所有基金的合并趋势数据（用于图表展示）
 */
app.get('/api/groups/:groupId/trend', async (req, res) => {
  try {
    const { groupId } = req.params

    // 获取分组内的所有基金
    const { data: groupFunds, error: groupError } = await supabase
      .from('group_funds')
      .select('fund_id, funds(id, fund_code, fund_name)')
      .eq('group_id', parseInt(groupId))

    if (groupError) throw groupError

    if (groupFunds.length === 0) {
      return res.json({ success: true, data: [] })
    }

    // 获取所有基金的周度数据
    const fundIds = groupFunds.map(item => item.fund_id)
    const { data: performanceData, error: perfError } = await supabase
      .from('fund_weekly_performance')
      .select('*')
      .in('fund_id', fundIds)
      .order('week_number', { ascending: true })

    if (perfError) throw perfError

    // 组织数据结构
    const trendData = {}
    performanceData.forEach(item => {
      const fundId = item.fund_id
      if (!trendData[fundId]) {
        const fundInfo = groupFunds.find(f => f.fund_id === fundId)
        trendData[fundId] = {
          fundId,
          fundCode: fundInfo.funds.fund_code,
          fundName: fundInfo.funds.fund_name,
          data: []
        }
      }
      trendData[fundId].data.push({
        week: item.week_number,
        date: item.week_end_date,
        return: item.weekly_return,
        nav: item.nav
      })
    })

    res.json({ success: true, data: Object.values(trendData) })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 获取所有分组的基金趋势（用于主页展示）
 */
app.get('/api/trends/all', async (req, res) => {
  try {
    const { data: groups, error: groupError } = await supabase
      .from('groups')
      .select('id, group_name')
      .order('created_at', { ascending: false })

    if (groupError) throw groupError

    const allTrendsData = {}

    for (const group of groups) {
      const { data: groupFunds } = await supabase
        .from('group_funds')
        .select('fund_id, funds(id, fund_code, fund_name)')
        .eq('group_id', group.id)

      if (groupFunds.length === 0) continue

      const fundIds = groupFunds.map(item => item.fund_id)
      const { data: performanceData } = await supabase
        .from('fund_weekly_performance')
        .select('*')
        .in('fund_id', fundIds)
        .order('week_number', { ascending: true })

      allTrendsData[group.id] = {
        groupId: group.id,
        groupName: group.group_name,
        funds: groupFunds.map(gf => {
          const fundPerfData = performanceData.filter(p => p.fund_id === gf.fund_id)
          return {
            fundId: gf.fund_id,
            fundCode: gf.funds.fund_code,
            fundName: gf.funds.fund_name,
            data: fundPerfData.map(p => ({
              week: p.week_number,
              date: p.week_end_date,
              return: p.weekly_return,
              nav: p.nav
            }))
          }
        })
      }
    }

    res.json({ success: true, data: Object.values(allTrendsData) })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 获取新基金列表（从 newfunds 表）
 */
app.get('/api/newfunds', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0]
    
    const { data: newFunds, error } = await supabase
      .from('newfunds')
      .select('*')
      .eq('recorded_date', today)
      .order('created_at', { ascending: false })

    if (error) throw error

    res.json({ success: true, data: newFunds || [] })
  } catch (error) {
    console.error('Error fetching new funds:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 获取新基金列表（按状态筛选）
 */
app.get('/api/newfunds/status/:status', async (req, res) => {
  try {
    const { status } = req.params

    const { data: newFunds, error } = await supabase
      .from('newfunds')
      .select('*')
      .eq('status', status)
      .order('created_at', { ascending: false })

    if (error) throw error

    res.json({ success: true, data: newFunds || [] })
  } catch (error) {
    console.error('Error fetching new funds by status:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 手动刷新新基金数据（调用爬虫）
 */
app.post('/api/newfunds/refresh', async (req, res) => {
  try {
    const { spawn } = await import('child_process')
    const path = await import('path')
    const { fileURLToPath } = await import('url')

    const __filename = fileURLToPath(import.meta.url)
    const __dirname = path.dirname(__filename)
    const scriptPath = path.join(__dirname, '../scripts/crawler-newfunds.js')

    const crawler = spawn('node', [scriptPath], {
      detached: true,
      stdio: 'ignore'
    })

    crawler.unref()

    res.json({ 
      success: true, 
      message: '开始更新新基金数据，请在几秒后刷新页面'
    })
  } catch (error) {
    console.error('Error refreshing new funds:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 获取预售基金列表
 */
app.get('/api/presale-funds', async (req, res) => {
  try {
    const url = 'https://api.fund.eastmoney.com/FundFilter/GetFundFilterData'
    const params = {
      'pageIndex': 1,
      'pageSize': 50,
      'sortType': 1,
      'sortDirection': 0,
      'SHfl': '0',
      'isShowSale': 1  // 只显示预售
    }

    const response = await axiosInstance.get(url, { params })

    if (!response.data || !response.data.Datas) {
      return res.json({ success: true, data: [] })
    }

    const presaleFunds = response.data.Datas.slice(0, 20).map(fund => ({
      fundCode: fund.Code,
      fundName: fund.Name,
      fundType: fund.FundType,
      issueDate: fund.IssueStartDate,
      issueEndDate: fund.IssueEndDate,
      companyName: fund.CompanyName
    }))

    res.json({ success: true, data: presaleFunds })
  } catch (error) {
    console.error('Error fetching presale funds:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
})

/**
 * 健康检查
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.listen(PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${PORT}`)
})
