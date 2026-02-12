import React, { useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function FundSearch({ groupId, onFundAdded }) {
  const [fundCode, setFundCode] = useState('')
  const [searchResult, setSearchResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleSearch = async () => {
    if (!fundCode.trim()) {
      setMessage('请输入基金编码')
      return
    }

    try {
      setLoading(true)
      setMessage('')
      
      const response = await fetch(`${API_URL}/api/fund/search/${fundCode}`)
      const result = await response.json()

      if (result.success) {
        setSearchResult(result.data)
        setMessage(`✅ 找到基金: ${result.data.fund_name}`)
      } else {
        setMessage('❌ 未找到该基金，请检查编码')
        setSearchResult(null)
      }
    } catch (error) {
      setMessage('❌ 搜索失败: ' + error.message)
      setSearchResult(null)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToGroup = async () => {
    if (!searchResult?.id) {
      setMessage('❌ 请先搜索基金')
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/groups/${groupId}/funds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fund_id: searchResult.id })
      })

      const result = await response.json()
      if (result.success) {
        setMessage('✅ 基金已添加到分组')
        setFundCode('')
        setSearchResult(null)
        onFundAdded()
      } else if (result.message.includes('already')) {
        setMessage('⚠️ 该基金已在分组中')
      } else {
        setMessage('❌ ' + result.message)
      }
    } catch (error) {
      setMessage('❌ 添加失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {message && (
        <div className={message.includes('✅') ? 'success' : message.includes('⚠️') ? 'error' : 'error'}>
          {message}
        </div>
      )}

      <div className="input-group">
        <input
          type="text"
          placeholder="输入基金编码 (例: 110022)"
          value={fundCode}
          onChange={(e) => setFundCode(e.target.value.toUpperCase())}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button 
          className="button"
          onClick={handleSearch}
          disabled={loading}
        >
          {loading ? '搜索中...' : '搜索'}
        </button>
      </div>

      {searchResult && (
        <div style={{
          padding: '12px',
          background: '#f0f3ff',
          borderRadius: '4px',
          marginBottom: '10px',
          border: '1px solid #d0d7e8'
        }}>
          <div style={{ marginBottom: '10px' }}>
            <strong>{searchResult.fund_name}</strong>
            <p style={{ fontSize: '12px', color: '#666', marginTop: '3px' }}>
              编码: {searchResult.fund_code}
            </p>
          </div>
          <button
            className="button"
            onClick={handleAddToGroup}
            disabled={loading}
            style={{ width: '100%' }}
          >
            {loading ? '添加中...' : '添加到分组'}
          </button>
        </div>
      )}

      <p style={{ fontSize: '12px', color: '#999', marginTop: '10px' }}>
        💡 输入基金编码后按 Enter 或点击搜索按钮<br/>
        自动查询基金名称并存储到数据库
      </p>
    </div>
  )
}
