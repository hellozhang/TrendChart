import React, { useState, useEffect } from 'react'
import FundSearch from './FundSearch'
import FundTrendChart from './FundTrendChart'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function FundAnalyzer({ groupId, groups, onGroupChange }) {
  const [funds, setFunds] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedFund, setSelectedFund] = useState(null)

  useEffect(() => {
    loadGroupFunds()
  }, [groupId])

  const loadGroupFunds = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/groups/${groupId}/funds`)
      const result = await response.json()
      if (result.success) {
        setFunds(result.data)
        if (result.data.length > 0) {
          setSelectedFund(result.data[0])
        }
      }
    } catch (error) {
      console.error('Error loading funds:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFundAdded = () => {
    loadGroupFunds()
  }

  const handleRemoveFund = async (fundId) => {
    if (!window.confirm('确定要从分组中删除该基金吗?')) {
      return
    }

    try {
      const response = await fetch(
        `${API_URL}/api/groups/${groupId}/funds/${fundId}`,
        { method: 'DELETE' }
      )
      const result = await response.json()
      if (result.success) {
        loadGroupFunds()
      }
    } catch (error) {
      console.error('Error removing fund:', error)
    }
  }

  const currentGroup = groups.find(g => g.id === groupId)

  return (
    <>
      <div className="card">
        <h2>分组选择</h2>
        <select 
          value={groupId}
          onChange={(e) => onGroupChange(parseInt(e.target.value))}
          style={{
            width: '100%',
            padding: '10px',
            borderRadius: '4px',
            border: '1px solid #d0d7e8',
            fontSize: '14px'
          }}
        >
          {groups.map(group => (
            <option key={group.id} value={group.id}>
              {group.group_name}
              {group.description && ` - ${group.description}`}
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        <h2>添加基金</h2>
        <FundSearch 
          groupId={groupId}
          onFundAdded={handleFundAdded}
        />
      </div>

      <div className="card">
        <h2>分组内的基金 ({funds.length})</h2>
        
        {loading ? (
          <div className="loading">加载中...</div>
        ) : funds.length === 0 ? (
          <p style={{ color: '#999', textAlign: 'center' }}>
            该分组还没有基金，请添加
          </p>
        ) : (
          <div>
            {funds.map(fund => (
              <div 
                key={fund.id} 
                className="fund-item"
                onClick={() => setSelectedFund(fund)}
                style={{
                  cursor: 'pointer',
                  backgroundColor: selectedFund?.id === fund.id ? '#f0f3ff' : '#f8f9fb',
                  borderLeftColor: selectedFund?.id === fund.id ? '#667eea' : '#d0d7e8'
                }}
              >
                <div className="fund-item-info">
                  <h3>{fund.fund_name}</h3>
                  <p>{fund.fund_code}</p>
                </div>
                <div className="fund-item-actions">
                  <button
                    className="button danger"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemoveFund(fund.id)
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedFund && (
        <FundTrendChart fund={selectedFund} />
      )}
    </>
  )
}
