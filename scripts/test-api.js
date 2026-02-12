/**
 * 测试新的天天基金 API 接口
 */

import axios from 'axios'

const axiosInstance = axios.create({
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Referer': 'https://fund.eastmoney.com/'
  },
  timeout: 15000
})

async function testNewAPI(fundCode) {
  console.log(`\n🧪 测试基金 ${fundCode} 的新 API\n`)
  
  try {
    const url = `https://fundmobapi.eastmoney.com/FundMNewApi/FundMNHisNetList?deviceid=1234567.py.service&version=6.5.5&appVersion=6.5.5&product=EFund&plat=web&FCODE=${fundCode}&IsShareNet=false&pageIndex=1&pageSize=5`
    
    console.log(`📡 请求 URL:`)
    console.log(url)
    console.log()
    
    const response = await axiosInstance.get(url)
    
    console.log(`✅ 请求成功！\n`)
    console.log(`📊 响应数据结构:`)
    console.log(JSON.stringify(response.data, null, 2))
    
    // 分析数据结构
    if (response.data) {
      if (response.data.Data) {
        console.log(`\n✨ Data 字段内容:`)
        if (response.data.Data.HisNetList) {
          console.log(`  - HisNetList: ${response.data.Data.HisNetList.length} 条记录`)
          if (response.data.Data.HisNetList.length > 0) {
            console.log(`  - 第一条记录字段:`)
            Object.keys(response.data.Data.HisNetList[0]).forEach(key => {
              console.log(`    - ${key}: ${response.data.Data.HisNetList[0][key]}`)
            })
          }
        }
        if (response.data.Data.FundName) {
          console.log(`  - FundName: ${response.data.Data.FundName}`)
        }
      }
    }
    
  } catch (error) {
    console.error(`❌ 请求失败: ${error.message}`)
    if (error.response) {
      console.error(`状态码: ${error.response.status}`)
      console.error(`响应数据:`, error.response.data)
    }
  }
}

// 测试多个基金
const testFunds = ['110022', '163402', '519674', '000001', '022365']

console.log('🚀 开始测试新 API 接口\n')
console.log('=' .repeat(60))

for (const fundCode of testFunds) {
  await testNewAPI(fundCode)
  console.log('\n' + '='.repeat(60))
  // 添加延迟避免请求过快
  await new Promise(resolve => setTimeout(resolve, 1000))
}

console.log('\n✨ 测试完成!')
