import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

// 颜色数组
const COLORS = [
  '#8884d8', '#82ca9d', '#ffc658', '#ff7c7c',
  '#8dd1e1', '#d084d0', '#82d982', '#ffb347',
  '#87ceeb', '#f08080', '#a0d995', '#dda0dd'
]

export default function DashboardHome() {
  const [groupsData, setGroupsData] = useState([])
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedGroups, setSelectedGroups] = useState(new Set())

  useEffect(() => {
    loadAllTrends()
  }, [])

  useEffect(() => {
    if (groupsData.length > 0) {
      processChartData()
    }
  }, [groupsData, selectedGroups])

  const loadAllTrends = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/trends/all`)
      const result = await response.json()
      
      if (result.success) {
        setGroupsData(result.data)
        // 默认选中第一个分组
        if (result.data.length > 0) {
          setSelectedGroups(new Set([result.data[0].groupId]))
        }
      }
    } catch (error) {
      console.error('Error loading trends:', error)
    } finally {
      setLoading(false)
    }
  }

  const processChartData = () => {
    if (groupsData.length === 0) {
      setChartData([])
      return
    }

    // 收集所有选中分组的数据
    const selectedData = groupsData.filter(g => selectedGroups.has(g.groupId))
    
    if (selectedData.length === 0) {
      setChartData([])
      return
    }

    // 合并所有基金的周度数据
    const dataMap = new Map()

    selectedData.forEach(group => {
      group.funds.forEach(fund => {
        fund.data.forEach(point => {
          const key = point.date
          if (!dataMap.has(key)) {
            dataMap.set(key, { date: point.date, week: point.week })
          }
          const entry = dataMap.get(key)
          entry[`${fund.fundName}(${fund.fundCode})`] = parseFloat(point.return)
        })
      })
    })

    // 排序并转换为数组
    const sortedData = Array.from(dataMap.values()).sort((a, b) => {
      return new Date(a.date) - new Date(b.date)
    })

    setChartData(sortedData)
  }

  const toggleGroup = (groupId) => {
    const newSelected = new Set(selectedGroups)
    if (newSelected.has(groupId)) {
      newSelected.delete(groupId)
    } else {
      newSelected.add(groupId)
    }
    setSelectedGroups(newSelected)
  }

  const getAllFunds = () => {
    const selectedData = groupsData.filter(g => selectedGroups.has(g.groupId))
    const fundSet = new Set()
    selectedData.forEach(group => {
      group.funds.forEach(fund => {
        fundSet.add(`${fund.fundName}(${fund.fundCode})`)
      })
    })
    return Array.from(fundSet)
  }

  if (loading) {
    return <div className="card loading">加载数据中...</div>
  }

  const allFunds = getAllFunds()
  const hasData = chartData.length > 0 && allFunds.length > 0

  return (
    <div className="dashboard-home">
      <div className="card">
        <h2>📊 基金趋势分析</h2>
        
        <div className="group-selector">
          <p className="label">选择分组：</p>
          <div className="group-buttons">
            {groupsData.map(group => (
              <button
                key={group.groupId}
                className={`group-btn ${selectedGroups.has(group.groupId) ? 'active' : ''}`}
                onClick={() => toggleGroup(group.groupId)}
              >
                {group.groupName}
              </button>
            ))}
          </div>
        </div>

        {hasData ? (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis 
                  label={{ value: '涨跌幅 (%)', angle: -90, position: 'insideLeft' }}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip 
                  formatter={(value) => value.toFixed(2) + '%'}
                  labelFormatter={(label) => `日期: ${label}`}
                />
                <Legend 
                  wrapperStyle={{ fontSize: 12, paddingTop: 20 }}
                  height={60}
                />
                {allFunds.map((fund, index) => (
                  <Line
                    key={fund}
                    type="monotone"
                    dataKey={fund}
                    stroke={COLORS[index % COLORS.length]}
                    connectNulls
                    dot={false}
                    strokeWidth={2}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
            {groupsData.length === 0 ? '还未创建任何分组' : '所选分组暂无基金数据'}
          </div>
        )}

        {hasData && (
          <div className="stats">
            <p>📈 正在显示 {selectedGroups.size} 个分组，共 {allFunds.length} 只基金的8周趋势</p>
          </div>
        )}
      </div>
    </div>
  )
}
