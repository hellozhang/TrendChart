/**
 * 新基金（预售基金）数据爬虫脚本
 * 从天天基金最新接口抓取新发和预售基金数据
 * 数据存储到 newfunds 表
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
 * 获取新基金数据
 */
async function getNewFundsData() {
  try {
    const url = 'https://fundztapi.eastmoney.com/FundSpecialApiNew/FundMSNewIssue'
    const params = {
      deviceid: '4D706A98-3009-4C0A-9440-5E420B8B16F4',
      plat: 'Wap',
      product: 'EFund',
      version: '1.0.0'
    }

    console.log('🔗 正在从天天基金 API 获取新基金数据...')
    const response = await axiosInstance.get(url, { params })

    if (!response.data) {
      console.warn('⚠️ 未获取到数据')
      return []
    }

    // 解析响应数据
    const data = response.data
    let newFundsArray = []

    // 根据不同的响应格式进行解析
    if (data.Datas && Array.isArray(data.Datas)) {
      newFundsArray = data.Datas
    } else if (Array.isArray(data)) {
      newFundsArray = data
    } else if (data.data && Array.isArray(data.data)) {
      newFundsArray = data.data
    }

    console.log(`📊 获取到 ${newFundsArray.length} 只新基金`)
    return newFundsArray
  } catch (error) {
    console.error('❌ 获取新基金数据失败:', error.message)
    return []
  }
}

/**
 * 解析基金数据
 */
function parseFundData(rawFund) {
  try {
    // 根据实际 API 返回的字段名进行解析
    return {
      fund_code: rawFund.Code || rawFund.FCODE || rawFund.fundCode || '',
      fund_name: rawFund.SHORTNAME || rawFund.FNAME || rawFund.fundName || '',
      fund_type: rawFund.FundType || rawFund.FTYPE || '',
      company_name: rawFund.CompanyName || rawFund.COMPANY || rawFund.gongsiAbbrName || '',
      issue_start_date: rawFund.ISSBDATE || rawFund.issueStartDate || null,
      issue_end_date: rawFund.ISSEDATE || rawFund.issueEndDate || null,
      fund_manager: rawFund.JJJL || rawFund.fundManager || '',
      expected_scale: rawFund.ExpectedScale || rawFund.expectedScale || '',
      status: determineFundStatus(rawFund),
      description: rawFund.Description || rawFund.description || '',
      source_data: rawFund
    }
  } catch (error) {
    console.error('❌ 解析基金数据失败:', error.message)
    return null
  }
}

/**
 * 判断基金状态
 */
function determineFundStatus(fund) {
  const now = new Date()
  const issueEndDate = fund.IssueEndDate || fund.issueEndDate
  
  if (issueEndDate) {
    const endDate = new Date(issueEndDate)
    if (endDate > now) {
      return 'presale'
    } else {
      return 'available'
    }
  }
  
  return fund.Status || 'unknown'
}

/**
 * 保存新基金数据到数据库
 */
async function saveNewFundsData(fundsData) {
  if (fundsData.length === 0) {
    console.log('⏭️ 没有新基金数据需要保存')
    return 0
  }

  try {
    console.log(`💾 开始保存 ${fundsData.length} 只新基金到数据库...`)
    
    // 过滤有效的基金数据
    const validFunds = fundsData
      .map(fund => parseFundData(fund))
      .filter(fund => fund && fund.fund_code && fund.fund_name)

    console.log(`✓ 有效的基金数据: ${validFunds.length} 只`)

    if (validFunds.length === 0) {
      console.warn('⚠️ 没有有效的基金数据')
      return 0
    }

    // 批量插入或更新
    const { data, error } = await supabase
      .from('newfunds')
      .upsert(validFunds, {
        onConflict: 'fund_code,recorded_date'
      })

    if (error) {
      console.error('❌ 保存数据失败:', error.message)
      return 0
    }

    console.log(`✅ 成功保存 ${validFunds.length} 只新基金`)
    return validFunds.length
  } catch (error) {
    console.error('❌ 保存数据异常:', error.message)
    return 0
  }
}

/**
 * 获取最近的新基金数据
 */
async function getRecentNewFunds() {
  try {
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase
      .from('newfunds')
      .select('*')
      .eq('recorded_date', today)
      .order('created_at', { ascending: false })
      .limit(10)

    if (error) {
      console.error('❌ 查询新基金失败:', error.message)
      return []
    }

    return data || []
  } catch (error) {
    console.error('❌ 查询异常:', error.message)
    return []
  }
}

/**
 * 主爬虫函数
 */
async function crawlNewFunds() {
  try {
    console.log('🚀 开始爬取新基金数据...\n')

    // 获取新基金数据
    const rawFunds = await getNewFundsData()

    if (rawFunds.length === 0) {
      console.log('⚠️ 未获取到任何新基金数据')
      return false
    }

    // 保存数据
    const savedCount = await saveNewFundsData(rawFunds)

    if (savedCount > 0) {
      console.log(`\n✨ 爬虫完成！成功保存 ${savedCount} 只新基金\n`)

      // 显示最近的新基金
      console.log('📋 最近添加的新基金:')
      const recentFunds = await getRecentNewFunds()
      recentFunds.forEach((fund, index) => {
        console.log(`  ${index + 1}. ${fund.fund_name} (${fund.fund_code}) - ${fund.company_name}`)
      })
      return true
    } else {
      console.log('⚠️ 没有成功保存任何数据')
      return false
    }
  } catch (error) {
    console.error('❌ 爬虫执行失败:', error.message)
    return false
  }
}

// 执行爬虫
crawlNewFunds().then(success => {
  process.exit(success ? 0 : 1)
})
