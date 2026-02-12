import React, { useState, useEffect } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function GroupConfig({ onConfigChange }) {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editFormData, setEditFormData] = useState({ group_name: '', description: '' })
  const [newGroupData, setNewGroupData] = useState({ group_name: '', description: '' })
  const [showNewForm, setShowNewForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadGroups()
  }, [])

  const loadGroups = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/groups`)
      const result = await response.json()
      if (result.success) {
        setGroups(result.data)
      }
    } catch (error) {
      console.error('Error loading groups:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddGroup = async () => {
    if (!newGroupData.group_name.trim()) {
      alert('请输入分组名称')
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch(`${API_URL}/api/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newGroupData)
      })
      const result = await response.json()

      if (result.success) {
        setGroups([result.data, ...groups])
        setNewGroupData({ group_name: '', description: '' })
        setShowNewForm(false)
        onConfigChange?.()
      } else {
        alert('创建失败: ' + result.message)
      }
    } catch (error) {
      console.error('Error creating group:', error)
      alert('创建失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditGroup = (group) => {
    setEditingId(group.id)
    setEditFormData({
      group_name: group.group_name,
      description: group.description || ''
    })
  }

  const handleUpdateGroup = async () => {
    if (!editFormData.group_name.trim()) {
      alert('请输入分组名称')
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch(`${API_URL}/api/groups/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editFormData)
      })
      const result = await response.json()

      if (result.success) {
        setGroups(groups.map(g => g.id === editingId ? result.data : g))
        setEditingId(null)
        onConfigChange?.()
      } else {
        alert('更新失败: ' + result.message)
      }
    } catch (error) {
      console.error('Error updating group:', error)
      alert('更新失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteGroup = async (groupId) => {
    if (!confirm('确认删除此分组？关联的基金配置也会被删除')) {
      return
    }

    try {
      const response = await fetch(`${API_URL}/api/groups/${groupId}`, {
        method: 'DELETE'
      })
      const result = await response.json()

      if (result.success) {
        setGroups(groups.filter(g => g.id !== groupId))
        onConfigChange?.()
      } else {
        alert('删除失败: ' + result.message)
      }
    } catch (error) {
      console.error('Error deleting group:', error)
      alert('删除失败')
    }
  }

  return (
    <div className="group-config">
      <div className="card">
        <h2>⚙️ 分组配置管理</h2>

        {/* 新建分组表单 */}
        {!showNewForm ? (
          <button 
            className="btn btn-primary"
            onClick={() => setShowNewForm(true)}
          >
            ➕ 新建分组
          </button>
        ) : (
          <div className="form-section">
            <h3>新建分组</h3>
            <div className="form-group">
              <label>分组名称 *</label>
              <input
                type="text"
                value={newGroupData.group_name}
                onChange={(e) => setNewGroupData({
                  ...newGroupData,
                  group_name: e.target.value
                })}
                placeholder="如：科技基金、消费基金等"
              />
            </div>

            <div className="form-group">
              <label>分组描述</label>
              <textarea
                value={newGroupData.description}
                onChange={(e) => setNewGroupData({
                  ...newGroupData,
                  description: e.target.value
                })}
                placeholder="分组的简短描述"
                rows={3}
              />
            </div>

            <div className="form-actions">
              <button
                className="btn btn-success"
                onClick={handleAddGroup}
                disabled={submitting}
              >
                {submitting ? '创建中...' : '✓ 创建'}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setShowNewForm(false)}
                disabled={submitting}
              >
                ✕ 取消
              </button>
            </div>
          </div>
        )}

        {/* 分组列表 */}
        <div className="groups-list">
          <h3>现有分组</h3>
          {loading ? (
            <div className="loading">加载中...</div>
          ) : groups.length === 0 ? (
            <div style={{ padding: '20px', color: '#999', textAlign: 'center' }}>
              暂无分组
            </div>
          ) : (
            groups.map(group => (
              <div key={group.id} className="group-item">
                {editingId === group.id ? (
                  // 编辑模式
                  <div className="edit-form">
                    <div className="form-group">
                      <label>分组名称 *</label>
                      <input
                        type="text"
                        value={editFormData.group_name}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          group_name: e.target.value
                        })}
                      />
                    </div>

                    <div className="form-group">
                      <label>分组描述</label>
                      <textarea
                        value={editFormData.description}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          description: e.target.value
                        })}
                        rows={2}
                      />
                    </div>

                    <div className="form-actions">
                      <button
                        className="btn btn-success"
                        onClick={handleUpdateGroup}
                        disabled={submitting}
                      >
                        {submitting ? '保存中...' : '✓ 保存'}
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => setEditingId(null)}
                        disabled={submitting}
                      >
                        ✕ 取消
                      </button>
                    </div>
                  </div>
                ) : (
                  // 显示模式
                  <div className="group-display">
                    <div className="group-info">
                      <h4>{group.group_name}</h4>
                      {group.description && (
                        <p className="description">{group.description}</p>
                      )}
                      <small>创建于: {new Date(group.created_at).toLocaleDateString('zh-CN')}</small>
                    </div>

                    <div className="group-actions">
                      <button
                        className="btn btn-edit"
                        onClick={() => handleEditGroup(group)}
                      >
                        ✏️ 编辑
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleDeleteGroup(group.id)}
                      >
                        🗑️ 删除
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
