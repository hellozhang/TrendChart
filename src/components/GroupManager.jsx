import React, { useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function GroupManager({ onGroupCreated, supabase }) {
  const [groupName, setGroupName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!groupName.trim()) {
      setMessage('请输入分组名称')
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group_name: groupName, description })
      })

      const result = await response.json()
      if (result.success) {
        setMessage('✅ 分组创建成功')
        setGroupName('')
        setDescription('')
        onGroupCreated()
      } else {
        setMessage('❌ ' + result.message)
      }
    } catch (error) {
      setMessage('❌ 创建失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <h2>创建分组</h2>
      
      {message && (
        <div className={message.includes('✅') ? 'success' : 'error'}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <input
            type="text"
            placeholder="分组名称 (例: 蓝筹基金)"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
        </div>

        <div className="input-group">
          <input
            type="text"
            placeholder="分组描述 (可选)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <button 
          type="submit" 
          className="button"
          disabled={loading}
        >
          {loading ? '创建中...' : '创建分组'}
        </button>
      </form>

      <div style={{ marginTop: '20px', fontSize: '12px', color: '#999' }}>
        <p>💡 使用分组来管理不同类型的基金</p>
        <p>📊 每个分组可包含多个基金，便于对比分析</p>
      </div>
    </div>
  )
}
