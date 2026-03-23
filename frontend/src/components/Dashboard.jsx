/**
 * Dashboard — analytics overview with charts and RCA.
 *
 * Sections:
 *  1. Stats row     — total complaints, high-severity count, top department
 *  2. Pie chart     — department distribution (Recharts)
 *  3. Bar chart     — severity level distribution (Recharts)
 *  4. Intent chart  — stacked bar by intent
 *  5. RCA keywords  — TF-IDF top keywords grid
 *  6. Top locations — horizontal bar list
 *  7. Recent complaints table
 */

import React, { useState, useEffect, useCallback } from 'react'
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts'
import { fetchAnalytics, fetchRCA, fetchComplaints } from '../api'

// ---------------------------------------------------------------------------
// Colour palettes
// ---------------------------------------------------------------------------

const DEPT_COLORS = {
  Water:       '#2563eb',
  Electricity: '#d97706',
  Roads:       '#6b7280',
  Sanitation:  '#059669',
  Health:      '#dc2626',
}

const SEV_COLORS = {
  High:    '#dc2626',
  Medium:  '#d97706',
  Low:     '#059669',
  Unknown: '#9ca3af',
}

const INTENT_COLORS = {
  Complaint:  '#dc2626',
  Request:    '#2563eb',
  Suggestion: '#059669',
}

const FALLBACK_COLOR = '#9ca3af'

// ---------------------------------------------------------------------------
// Small helper components
// ---------------------------------------------------------------------------

function StatCard({ icon, value, label, color = 'var(--primary)' }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

function SectionTitle({ children }) {
  return <h3 className="chart-title">{children}</h3>
}

function EmptyState({ icon = '📭', message = 'No data yet. Submit some complaints first!' }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <p>{message}</p>
    </div>
  )
}

// Custom tooltip for recharts
function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#fff', border: '1px solid var(--border)', borderRadius: 8,
        padding: '8px 14px', boxShadow: 'var(--shadow-sm)', fontSize: '.85rem'
      }}>
        <strong>{label || payload[0].name}</strong>
        <br />
        Count: <strong>{payload[0].value}</strong>
      </div>
    )
  }
  return null
}

// ---------------------------------------------------------------------------
// Chart components
// ---------------------------------------------------------------------------

function DepartmentPieChart({ data }) {
  const chartData = Object.entries(data).map(([name, value]) => ({ name, value }))
  if (!chartData.length) return <EmptyState />

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%" cy="50%"
          innerRadius={60} outerRadius={100}
          paddingAngle={3}
          dataKey="value"
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
          labelLine={false}
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={DEPT_COLORS[entry.name] || FALLBACK_COLOR} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}

function SeverityBarChart({ data }) {
  const chartData = ['High', 'Medium', 'Low'].map((level) => ({
    name: level,
    count: data[level] || 0,
  }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="name" tick={{ fontSize: 13 }} />
        <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={SEV_COLORS[entry.name] || FALLBACK_COLOR} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

function IntentBarChart({ data }) {
  const chartData = Object.entries(data).map(([name, value]) => ({ name, value }))
  if (!chartData.length) return <EmptyState />

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 12 }} allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 13 }} width={80} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="value" radius={[0, 6, 6, 0]}>
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={INTENT_COLORS[entry.name] || FALLBACK_COLOR} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ---------------------------------------------------------------------------
// RCA Keywords grid
// ---------------------------------------------------------------------------

function RCAKeywords({ keywords }) {
  if (!keywords?.length) return <EmptyState icon="🔍" message="No keywords yet. Submit complaints to generate RCA." />

  const maxScore = Math.max(...keywords.map((k) => k.score))

  return (
    <div className="rca-grid">
      {keywords.map((k, i) => (
        <div className="keyword-chip" key={i}>
          <span className="keyword-text">#{k.keyword}</span>
          <span className="keyword-score">{k.score.toFixed(4)}</span>
          <div style={{ position: 'absolute', bottom: 0, left: 0, height: 3,
            width: `${(k.score / maxScore) * 100}%`,
            background: 'var(--primary)', borderRadius: '0 0 0 var(--radius-sm)' }} />
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Top Locations
// ---------------------------------------------------------------------------

function TopLocations({ locations }) {
  if (!locations?.length) return <EmptyState icon="📍" message="No location data yet." />
  const maxCount = Math.max(...locations.map((l) => l.count))

  return (
    <div className="location-list">
      {locations.map((l, i) => (
        <div className="location-row" key={i}>
          <div className="location-name">{l.location}</div>
          <div className="location-bar-wrap">
            <div className="location-bar" style={{ width: `${(l.count / maxCount) * 100}%` }} />
          </div>
          <div className="location-count">{l.count}</div>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Recent Complaints Table
// ---------------------------------------------------------------------------

const BADGE_DEPT = {
  Water: '#dbeafe', Electricity: '#fef3c7', Roads: '#f3f4f6',
  Sanitation: '#d1fae5', Health: '#fee2e2',
}
const BADGE_SEV = { High: '#fee2e2', Medium: '#fdf6b2', Low: '#d1fae5' }

function RecentComplaints({ complaints }) {
  if (!complaints?.length) return <EmptyState />

  return (
    <div className="complaints-table-wrap">
      <table className="complaints-table">
        <thead>
          <tr>
            <th>Complaint</th>
            <th>Department</th>
            <th>Intent</th>
            <th>Severity</th>
            <th>Location</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {[...complaints].reverse().slice(0, 15).map((c, i) => (
            <tr key={i}>
              <td><div className="text-truncate" title={c.text}>{c.text}</div></td>
              <td>
                <span style={{
                  background: BADGE_DEPT[c.department] || '#f3f4f6',
                  padding: '3px 9px', borderRadius: 99, fontSize: '.78rem', fontWeight: 700,
                  color: DEPT_COLORS[c.department] || 'var(--text-muted)'
                }}>
                  {c.department}
                </span>
              </td>
              <td style={{ color: 'var(--text-muted)', fontSize: '.85rem' }}>{c.intent}</td>
              <td>
                <span style={{
                  background: BADGE_SEV[c.severity_level] || '#f3f4f6',
                  padding: '3px 9px', borderRadius: 99, fontSize: '.78rem', fontWeight: 700,
                  color: SEV_COLORS[c.severity_level] || 'var(--text-muted)'
                }}>
                  {c.severity_level} ({c.severity_score})
                </span>
              </td>
              <td style={{ color: 'var(--text-muted)', fontSize: '.85rem' }}>{c.location || '—'}</td>
              <td style={{ color: 'var(--text-light)', fontSize: '.78rem', whiteSpace: 'nowrap' }}>
                {c.timestamp ? new Date(c.timestamp).toLocaleString() : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Dashboard component
// ---------------------------------------------------------------------------

export default function Dashboard() {
  const [analytics,   setAnalytics]   = useState(null)
  const [rca,         setRca]         = useState(null)
  const [complaints,  setComplaints]  = useState([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [a, r, c] = await Promise.all([fetchAnalytics(), fetchRCA(), fetchComplaints(50)])
      setAnalytics(a)
      setRca(r)
      setComplaints(c.complaints || [])
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        err?.message ||
        'Failed to load dashboard. Is the backend running?'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // --- Loading skeleton ---
  if (loading) {
    return (
      <div className="dashboard">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>📊 Analytics Dashboard</h2>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📡</div>
          <div style={{ fontWeight: 600 }}>Loading analytics…</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '.85rem', marginTop: 6 }}>
            Fetching data from the backend
          </div>
        </div>
      </div>
    )
  }

  // --- Error state ---
  if (error) {
    return (
      <div className="dashboard">
        <div className="error-banner" style={{ marginBottom: 16 }}>
          <span>⚠️</span>
          <div>
            <strong>Could not load dashboard</strong><br />
            <span>{error}</span>
          </div>
        </div>
        <button className="refresh-btn" onClick={load}>🔄 Retry</button>
      </div>
    )
  }

  // Derived stats
  const total       = analytics?.total_complaints ?? 0
  const sevDist     = analytics?.severity_distribution ?? {}
  const highCount   = sevDist.High ?? 0
  const deptStats   = analytics?.by_department ?? {}
  const topDept     = Object.keys(deptStats).length
    ? Object.entries(deptStats).sort((a, b) => b[1] - a[1])[0][0]
    : '—'

  return (
    <div className="dashboard">

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          📊 Analytics Dashboard
        </h2>
        <button className="refresh-btn" onClick={load} title="Refresh data">
          🔄 Refresh
        </button>
      </div>

      {/* ── 1. Stats row ── */}
      <div className="stats-row">
        <StatCard icon="📋" value={total}    label="Total Complaints"  />
        <StatCard icon="🔴" value={highCount} label="High Severity"    color="var(--danger)"  />
        <StatCard icon="🏆" value={topDept}  label="Most Reported Dept" color="var(--primary)" />
        <StatCard
          icon="📍"
          value={analytics?.top_locations?.[0]?.location ?? '—'}
          label="Top Location"
          color="var(--secondary)"
        />
      </div>

      {/* ── 2. Charts row ── */}
      <div className="charts-grid">

        {/* Pie — department distribution */}
        <div className="chart-card">
          <SectionTitle>🥧 Complaints by Department</SectionTitle>
          <DepartmentPieChart data={deptStats} />
        </div>

        {/* Bar — severity distribution */}
        <div className="chart-card">
          <SectionTitle>📊 Severity Distribution</SectionTitle>
          <SeverityBarChart data={sevDist} />
        </div>

      </div>

      {/* ── 3. Intent + Locations row ── */}
      <div className="charts-grid">

        <div className="chart-card">
          <SectionTitle>💬 Complaints by Intent</SectionTitle>
          <IntentBarChart data={analytics?.by_intent ?? {}} />
        </div>

        <div className="chart-card">
          <SectionTitle>📍 Top Complaint Locations</SectionTitle>
          <TopLocations locations={analytics?.top_locations ?? []} />
        </div>

      </div>

      {/* ── 4. RCA Keywords ── */}
      <div className="rca-section">
        <SectionTitle>🔍 Root Cause Analysis — Top Keywords</SectionTitle>
        <p style={{ fontSize: '.85rem', color: 'var(--text-muted)', marginBottom: 14 }}>
          Most relevant terms extracted from all complaints using TF-IDF.
          {rca?.most_reported_department && (
            <> &nbsp;Most reported department: <strong style={{ color: 'var(--primary)' }}>{rca.most_reported_department}</strong></>
          )}
        </p>
        <RCAKeywords keywords={rca?.top_keywords ?? []} />
      </div>

      {/* ── 5. Recent Complaints ── */}
      <div className="chart-card">
        <SectionTitle>🕐 Recent Complaints</SectionTitle>
        <RecentComplaints complaints={complaints} />
      </div>

    </div>
  )
}
