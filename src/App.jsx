import React, { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import DashboardHome from './components/DashboardHome'
import GroupConfig from './components/GroupConfig'
import GroupFundConfig from './components/GroupFundConfig'
import PresaleFunds from './components/PresaleFunds'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function App() {
  const [supabase] = useState(() =>
    createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY
    )
  )
  
  const [currentPage, setCurrentPage] = useState('home')
  const [refreshKey, setRefreshKey] = useState(0)

  const handleConfigChange = () => {
    // 触发刷新
    setRefreshKey(k => k + 1)
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <DashboardHome key={refreshKey} />
      case 'group-config':
        return <GroupConfig onConfigChange={handleConfigChange} />
      case 'fund-config':
        return <GroupFundConfig key={refreshKey} />
      case 'presale':
        return <PresaleFunds />
      default:
        return <DashboardHome key={refreshKey} />
    }
  }

  return (
    <div className="app">
      <div className="container">
        <div className="header">
          <h1>📈 基金追踪分析系统</h1>
          <p>通过天天基金数据追踪和分析基金趋势</p>
        </div>

        {/* 导航菜单 */}
        <nav className="navbar">
          <div className="nav-content">
            <button
              className={`nav-item ${currentPage === 'home' ? 'active' : ''}`}
              onClick={() => setCurrentPage('home')}
            >
              📊 主页
            </button>
            <button
              className={`nav-item ${currentPage === 'group-config' ? 'active' : ''}`}
              onClick={() => setCurrentPage('group-config')}
            >
              ⚙️ 分组配置
            </button>
            <button
              className={`nav-item ${currentPage === 'fund-config' ? 'active' : ''}`}
              onClick={() => setCurrentPage('fund-config')}
            >
              📋 分组基金
            </button>
            <button
              className={`nav-item ${currentPage === 'presale' ? 'active' : ''}`}
              onClick={() => setCurrentPage('presale')}
            >
              🎯 预售基金
            </button>
          </div>
        </nav>

        {/* 页面内容 */}
        <div className="page-content">
          {renderPage()}
        </div>
      </div>
    </div>
  )
}
