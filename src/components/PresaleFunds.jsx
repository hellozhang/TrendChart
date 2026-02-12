import React, { useState, useEffect } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function PresaleFunds() {
  const [funds, setFunds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadPresaleFunds()
  }, [])

  const loadPresaleFunds = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`${API_URL}/api/newfunds`)
      const result = await response.json()
      
      if (result.success) {
        setFunds(result.data)
      } else {
        setError(result.message || '加载失败')
      }
    } catch (error) {
      console.error('Error loading presale funds:', error)
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    try {
      setRefreshing(true)
      const response = await fetch(`${API_URL}/api/newfunds/refresh`, {
        method: 'POST'
      })
      const result = await response.json()
      
      if (result.success) {
        await loadPresaleFunds()
        alert('✅ 数据已更新')
      } else {
        alert('❌ 更新失败: ' + result.message)
      }
    } catch (error) {
      console.error('Error refreshing:', error)
      alert('❌ 更新失败')
    } finally {
      setRefreshing(false)
    }
  }

  const getFundTypeLabel = (type) => {
    const typeMap = {
      '0': '混合型',
      '1': '股票型',
      '2': '债券型',
      '3': '货币型',
      '4': '指数型',
      '5': '联接基金',
      'HH': '混合型',
      'GJ': '股票型',
      'ZQ': '债券型',
      'HB': '货币型',
      'ZS': '指数型'
    }
    return typeMap[type] || type || '-'
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '-'
    try {
      const date = new Date(dateStr)
      return date.toLocaleDateString('zh-CN')
    } catch {
      return dateStr
    }
  }

  const getStatusBadge = (status) => {
    const statusMap = {
      'presale': { label: '预售中', color: '#ff6b6b' },
      'available': { label: '已发售', color: '#34a853' },
      'closed': { label: '已关闭', color: '#999' }
    }
    const config = statusMap[status] || { label: status, color: '#667eea' }
    return config
  }

  if (loading) {
    return <div className="card loading">加载最新预售基金中...</div>
  }

  const statusBadge = funds.length > 0 ? getStatusBadge(funds[0]?.status) : null

  return (
    <div className="presale-funds">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ marginBottom: 0 }}>🎯 最新预售基金</h2>
          <button 
            className="btn btn-primary btn-sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? '更新中...' : '🔄 刷新数据'}
          </button>
        </div>

        {error && <div style={{ color: '#f56565', marginBottom: '20px' }}>⚠️ {error}</div>}
        
        {funds.length > 0 ? (
          <div className="funds-grid">
            {funds.map((fund, index) => {
              const badge = getStatusBadge(fund.status)
              return (
                <div key={index} className="fund-card">
                  <div className="fund-header">
                    <h3>{fund.fund_name}</h3>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <span className="fund-code">{fund.fund_code}</span>
                      {/* <span 
                        style={{
                          background: badge.color,
                          color: 'white',
                          padding: '4px 8px',
                          borderRadius: '3px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}
                      >
                        {badge.label}
                      </span> */}
                    </div>
                  </div>
                  
                  <div className="fund-info">

                    <div className="info-item">
                      <span className="value type-badge">
                        {getFundTypeLabel(fund.fund_type)}
                      </span>
                    </div>
                    
                    {/* <div className="info-item">
                      <span className="label">基金公司：</span>
                      <span className="value">{fund.company_name || '-'}</span>
                    </div> */}

                    {fund.fund_manager && (
                      <div className="info-item">
                        <span className="label">基金经理：</span>
                        <span className="value">{fund.fund_manager}</span>
                      </div>
                    )}
                    
                    <div className="info-item">
                      <span className="label">发行日期：</span>
                      <span className="value">{formatDate(fund.issue_start_date)}-{formatDate(fund.issue_end_date)}</span>
                    </div>
                    {fund.expected_scale && (
                      <div className="info-item">
                        <span className="label">预计规模：</span>
                        <span className="value">{fund.expected_scale}</span>
                      </div>
                    )}

                    {fund.description && (
                      <div className="info-item">
                        <span className="label">备注：</span>
                        <span className="value" style={{ fontSize: '12px' }}>{fund.description}</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
            目前没有新的预售基金
          </div>
        )}

        {funds.length > 0 && (
          <div className="footer-info">
            <p>📢 共找到 {funds.length} 只新基金，数据来源：天天基金</p>
            <p style={{ fontSize: '12px', marginTop: '8px', color: '#666' }}>
              💡 点击"刷新数据"按钮获取最新的基金信息
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

