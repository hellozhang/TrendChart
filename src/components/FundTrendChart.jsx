import React, { useEffect, useState } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function FundTrendChart({ fund }) {
  const [performance, setPerformance] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadPerformance()
  }, [fund.id])

  const loadPerformance = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/fund/${fund.id}/performance`)
      const result = await response.json()
      if (result.success && result.data) {
        // 按周数排序
        const sorted = result.data.sort((a, b) => a.week_number - b.week_number)
        setPerformance(sorted.map(item => ({
          ...item,
          week: `第${item.week_number}周`,
          return: parseFloat(item.weekly_return).toFixed(2)
        })))
      }
    } catch (error) {
      console.error('Error loading performance:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="loading">加载趋势数据中...</div>
  }

  if (!performance || performance.length === 0) {
    return (
      <div className="card">
        <h2>📊 {fund.fund_name} 趋势分析</h2>
        <p style={{ color: '#999', textAlign: 'center' }}>
          暂无数据，请运行爬虫脚本更新数据
        </p>
      </div>
    )
  }

  // 计算统计数据
  const returns = performance.map(p => parseFloat(p.return))
  const avgReturn = (returns.reduce((a, b) => a + b, 0) / returns.length).toFixed(2)
  const maxReturn = Math.max(...returns).toFixed(2)
  const minReturn = Math.min(...returns).toFixed(2)
  const positiveCount = returns.filter(r => r > 0).length

  return (
    <div className="card">
      <h2>📊 {fund.fund_name} 趋势分析</h2>

      <div className="stats-grid">
        <div className="stat-card">
          <h4>平均周度收益率</h4>
          <div className="value">{avgReturn}%</div>
        </div>
        <div className={`stat-card ${parseFloat(maxReturn) > 0 ? 'positive' : 'negative'}`}>
          <h4>最高周度收益</h4>
          <div className="value">{maxReturn}%</div>
        </div>
        <div className={`stat-card ${parseFloat(minReturn) > 0 ? 'positive' : 'negative'}`}>
          <h4>最低周度收益</h4>
          <div className="value">{minReturn}%</div>
        </div>
        <div className="stat-card positive">
          <h4>正收益周数</h4>
          <div className="value">{positiveCount}/8</div>
        </div>
      </div>

      <div style={{ marginTop: '30px' }}>
        <h3 style={{ fontSize: '14px', marginBottom: '15px' }}>周度收益率柱状图</h3>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={performance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip 
                formatter={(value) => `${value}%`}
                labelFormatter={(label) => label}
              />
              <Bar 
                dataKey="return" 
                fill="#667eea"
                name="周度收益率(%)"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ marginTop: '30px' }}>
        <h3 style={{ fontSize: '14px', marginBottom: '15px' }}>累积净值趋势</h3>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={performance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip 
                formatter={(value) => `¥${value.toFixed(4)}`}
                labelFormatter={(label) => label}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="nav" 
                stroke="#764ba2"
                name="单位净值"
                strokeWidth={2}
                dot={{ fill: '#764ba2', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{
        marginTop: '20px',
        padding: '12px',
        background: '#f8f9fb',
        borderRadius: '4px',
        fontSize: '12px',
        color: '#666',
        borderLeft: '3px solid #667eea'
      }}>
        <p><strong>📈 分析说明：</strong></p>
        <ul style={{ marginLeft: '20px', marginTop: '8px' }}>
          <li>柱状图展示过去8周的周度收益率</li>
          <li>绿色表示正收益，红色表示负收益</li>
          <li>线图显示基金单位净值走势</li>
          <li>数据每天自动更新一次</li>
        </ul>
      </div>

      <div style={{
        marginTop: '15px',
        textAlign: 'right',
        fontSize: '12px',
        color: '#999'
      }}>
        更新时间: {performance[0]?.recorded_date || '未知'}
      </div>
    </div>
  )
}
