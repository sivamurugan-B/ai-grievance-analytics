import React, { useState } from 'react'
import ComplaintForm from './components/ComplaintForm'
import Dashboard from './components/Dashboard'

export default function App() {
  const [activeTab, setActiveTab] = useState('submit')

  return (
    <div className="app-wrapper">
      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-icon">🏛️</span>
            <div>
              <h1 className="brand-title">Grievance Analytics System</h1>
              <p className="brand-sub">AI-powered complaint classification &amp; insights</p>
            </div>
          </div>

          <nav className="tab-nav">
            <button
              className={`tab-btn ${activeTab === 'submit' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('submit')}
            >
              📝 Submit Complaint
            </button>
            <button
              className={`tab-btn ${activeTab === 'dashboard' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              📊 Dashboard
            </button>
          </nav>
        </div>
      </header>

      {/* ── Page content ── */}
      <main className="app-main">
        {activeTab === 'submit' ? <ComplaintForm /> : <Dashboard />}
      </main>

      <footer className="app-footer">
        <p>Grievance Analytics System &nbsp;•&nbsp; AI-Powered Public Service Management</p>
      </footer>
    </div>
  )
}
