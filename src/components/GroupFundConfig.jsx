import React, { useState, useEffect } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function GroupFundConfig() {
  const [groups, setGroups] = useState([])
  const [selectedGroupId, setSelectedGroupId] = useState(null)
  const [groupFunds, setGroupFunds] = useState([])
  const [fundCode, setFundCode] = useState('')
  const [fundSearchResult, setFundSearchResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadGroups()
  }, [])

  useEffect(() => {
    if (selectedGroupId) {
      loadGroupFunds(selectedGroupId)
    } else {
      setGroupFunds([])
    }
  }, [selectedGroupId])

  const loadGroups = async () => {
    try {
      const response = await fetch(`${API_URL}/api/groups`)
      const result = await response.json()
      if (result.success) {
        setGroups(result.data)
        if (result.data.length > 0 && !selectedGroupId) {
          setSelectedGroupId(result.data[0].id)
        }
      }
    } catch (error) {
      console.error('Error loading groups:', error)
    }
  }

  const loadGroupFunds = async (groupId) => {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/groups/${groupId}/funds`)
      const result = await response.json()
      if (result.success) {
        setGroupFunds(result.data)
      }
    } catch (error) {
      console.error('Error loading group funds:', error)
    } finally {
      setLoading(false)
    }
  }

  const searchFund = async () => {
    if (!fundCode.trim()) {
      alert('请输入基金代码')
      return
    }

    try {
      setSearching(true)
      setError(null)
      const response = await fetch(`${API_URL}/api/fund/search/${fundCode.trim()}`)
      const result = await response.json()

      if (result.success) {
        setFundSearchResult(result.data)
      } else {
        setError(result.message || '基金不存在或搜索失败')
        setFundSearchResult(null)
      }
    } catch (error) {
      console.error('Error searching fund:', error)
      setError(error.message)
      setFundSearchResult(null)
    } finally {
      setSearching(false)
    }
  }

  const addFundToGroup = async () => {
    if (!selectedGroupId || !fundSearchResult) {
      alert('请先选择分组和基金')
      return
    }

    try {
      const response = await fetch(`${API_URL}/api/groups/${selectedGroupId}/funds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fund_id: fundSearchResult.id })
      })
      const result = await response.json()

      if (result.success) {
        loadGroupFunds(selectedGroupId)
        setFundCode('')
        setFundSearchResult(null)
        alert('✅ 基金添加成功')
      } else {
        alert('❌ ' + (result.message || '添加失败'))
      }
    } catch (error) {
      console.error('Error adding fund:', error)
      alert('添加失败: ' + error.message)
    }
  }

  const removeFundFromGroup = async (fundId) => {
    if (!confirm('确认从分组中删除此基金？')) {
      return
    }

    try {
      const response = await fetch(`${API_URL}/api/groups/${selectedGroupId}/funds/${fundId}`, {
        method: 'DELETE'
      })
      const result = await response.json()

      if (result.success) {
        loadGroupFunds(selectedGroupId)
        alert('✅ 基金删除成功')
      } else {
        alert('❌ ' + (result.message || '删除失败'))
      }
    } catch (error) {
      console.error('Error removing fund:', error)
      alert('删除失败: ' + error.message)
    }
  }

  return (
    <div className="group-fund-config">
      <div className="card">
        <h2>📋 分组基金配置</h2>

        {/* 分组选择 */}
        <div className="form-section">
          <label>选择分组:</label>
          <select
            value={selectedGroupId || ''}
            onChange={(e) => setSelectedGroupId(parseInt(e.target.value))}
            className="form-control"
          >
            <option value="">-- 选择分组 --</option>
            {groups.map(group => (
              <option key={group.id} value={group.id}>
                {group.group_name}
              </option>
            ))}
          </select>
        </div>

        {selectedGroupId && (
          <>
            {/* 基金搜索和添加 */}
            <div className="form-section">
              <h3>添加基金</h3>
              <div className="search-form">
                <div className="form-group">
                  <label>基金代码:</label>
                  <div className="input-group">
                    <input
                      type="text"
                      value={fundCode}
                      onChange={(e) => setFundCode(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && searchFund()}
                      placeholder="输入6位基金代码 (如: 110022)"
                      maxLength="6"
                    />
                    <button
                      className="btn btn-primary"
                      onClick={searchFund}
                      disabled={searching}
                    >
                      {searching ? '搜索中...' : '🔍 搜索'}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="error-message">⚠️ {error}</div>
                )}

                {fundSearchResult && (
                  <div className="search-result">
                    <div className="result-info">
                      <h4>{fundSearchResult.fund_name}</h4>
                      <p>代码: {fundSearchResult.fund_code}</p>
                    </div>
                    <button
                      className="btn btn-success"
                      onClick={addFundToGroup}
                    >
                      ➕ 添加到分组
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 分组内基金列表 */}
            <div className="form-section">
              <h3>分组内基金 ({groupFunds.length})</h3>
              {loading ? (
                <div className="loading">加载中...</div>
              ) : groupFunds.length === 0 ? (
                <div style={{ padding: '20px', color: '#999', textAlign: 'center' }}>
                  分组内暂无基金，请添加基金
                </div>
              ) : (
                <table className="funds-table">
                  <thead>
                    <tr>
                      <th>基金名称</th>
                      <th>基金代码</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupFunds.map(fund => (
                      <tr key={fund.id}>
                        <td>{fund.fund_name}</td>
                        <td className="code">{fund.fund_code}</td>
                        <td>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => removeFundFromGroup(fund.id)}
                          >
                            🗑️ 删除
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
