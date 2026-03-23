/**
 * ComplaintForm — the main complaint submission interface.
 *
 * Features:
 *  • Textarea with live character count
 *  • Optional location input
 *  • Loading spinner during API call
 *  • Rich result display: badges, severity score, component breakdown, confidence
 *  • Inline error handling
 */

import React, { useState } from 'react'
import { submitComplaint } from '../api'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DEPT_CLASS = {
  Water:       'badge-water',
  Electricity: 'badge-electricity',
  Roads:       'badge-roads',
  Sanitation:  'badge-sanitation',
  Health:      'badge-health',
}

const INTENT_CLASS = {
  Complaint:  'badge-complaint',
  Request:    'badge-request',
  Suggestion: 'badge-suggestion',
}

function getDeptClass(dept)   { return DEPT_CLASS[dept]   || 'badge-default' }
function getIntentClass(intent){ return INTENT_CLASS[intent] || 'badge-default' }

function getSeverityClass(level) {
  if (level === 'High')   return 'high'
  if (level === 'Medium') return 'medium'
  return 'low'
}

function getSeverityBadgeClass(level) {
  if (level === 'High')   return 'badge-high'
  if (level === 'Medium') return 'badge-medium'
  return 'badge-low'
}

function ProgressBar({ value }) {
  return (
    <div className="progress-bar-wrap">
      <div className="progress-bar-fill" style={{ width: `${Math.min(value * 100, 100)}%` }} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Result panel
// ---------------------------------------------------------------------------

function ResultPanel({ result }) {
  const sevClass = getSeverityClass(result.severity_level)
  const { sentiment, urgency, impact } = result.severity_components

  return (
    <div className="card result-card">
      <h3 className="card-title">🎯 Classification Result</h3>

      {/* Badges row */}
      <div className="result-badges">
        <span className={`badge ${getDeptClass(result.department)}`}>
          🏷️ {result.department}
        </span>
        <span className={`badge ${getIntentClass(result.intent)}`}>
          💬 {result.intent}
        </span>
        <span className={`badge ${getSeverityBadgeClass(result.severity_level)}`}>
          ⚡ {result.severity_level} Severity
        </span>
      </div>

      {/* Severity score */}
      <div className={`severity-score-block ${sevClass}`}>
        <div className="score-value">{result.severity_score}<span style={{ fontSize: '1.2rem', fontWeight: 400 }}>/10</span></div>
        <div className="score-label">SEVERITY SCORE</div>
      </div>

      {/* Component breakdown */}
      <h4 style={{ fontSize: '.88rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '.5px' }}>
        Score Breakdown
      </h4>
      <div className="components-grid">
        {[
          { label: 'Sentiment', value: sentiment, icon: '😠', tip: 'Negative tone → higher score' },
          { label: 'Urgency',   value: urgency,   icon: '⏰', tip: 'Urgency keywords detected' },
          { label: 'Impact',    value: impact,    icon: '📍', tip: 'Department-based weight' },
        ].map(({ label, value, icon, tip }) => (
          <div className="component-item" key={label} title={tip}>
            <div className="component-label">{icon} {label}</div>
            <div className="component-value">{(value * 10).toFixed(1)}</div>
            <ProgressBar value={value} />
          </div>
        ))}
      </div>

      {/* Confidence */}
      <div style={{ marginTop: 16 }}>
        <div style={{ fontSize: '.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.5px' }}>
          Model Confidence
        </div>
        <div className="confidence-row">
          <span className="confidence-chip">
            Department: <strong>&nbsp;{(result.confidence.department * 100).toFixed(1)}%</strong>
          </span>
          <span className="confidence-chip">
            Intent: <strong>&nbsp;{(result.confidence.intent * 100).toFixed(1)}%</strong>
          </span>
        </div>
      </div>

      {/* Complaint ID */}
      <div style={{ marginTop: 12, fontSize: '.78rem', color: 'var(--text-light)' }}>
        ID: <code style={{ background: '#f3f4f6', padding: '1px 6px', borderRadius: 4 }}>{result.id}</code>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function ComplaintForm() {
  const [text,     setText]     = useState('')
  const [location, setLocation] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [result,   setResult]   = useState(null)
  const [error,    setError]    = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!text.trim() || text.trim().length < 10) {
      setError('Please enter at least 10 characters describing your complaint.')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const data = await submitComplaint(text.trim(), location.trim())
      setResult(data)
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        'Something went wrong. Please check that the backend server is running.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setText(''); setLocation(''); setResult(null); setError(null)
  }

  return (
    <div className="form-page">

      {/* Info banner */}
      <div className="form-intro">
        <span>ℹ️</span>
        <span>
          Describe your civic issue in detail. Our AI will classify the responsible department,
          detect intent, and compute a severity score to help prioritize your complaint.
        </span>
      </div>

      {/* Form card */}
      <div className="card">
        <h2 className="card-title">📝 Submit a Grievance</h2>

        <form onSubmit={handleSubmit}>
          {/* Complaint text */}
          <div style={{ marginBottom: 16 }}>
            <label className="form-label" htmlFor="complaint-text">
              Complaint Description <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <textarea
              id="complaint-text"
              className="form-textarea"
              rows={5}
              placeholder="e.g. There is no water supply in our area since 2 days. The drainage is also overflowing urgently needs attention…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={loading}
            />
            <div className="char-count">{text.length} characters {text.length < 10 && text.length > 0 && '(min 10)'}</div>
          </div>

          {/* Location */}
          <div style={{ marginBottom: 24 }}>
            <label className="form-label" htmlFor="location">
              Location <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              id="location"
              type="text"
              className="form-input"
              placeholder="e.g. T Nagar, Chennai"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={loading}
            />
          </div>

          {/* Error */}
          {error && (
            <div className="error-banner" style={{ marginBottom: 16 }}>
              <span>⚠️</span> {error}
            </div>
          )}

          {/* Buttons */}
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="submit-btn" disabled={loading || text.trim().length < 10}>
              {loading ? (
                <><span className="spinner" /> Analysing…</>
              ) : (
                <><span>🚀</span> Classify Complaint</>
              )}
            </button>
            {(result || error) && (
              <button
                type="button"
                onClick={handleReset}
                style={{
                  padding: '13px 18px', background: '#f3f4f6', border: '1.5px solid var(--border)',
                  borderRadius: 'var(--radius)', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap'
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="card" style={{ textAlign: 'center', padding: 36 }}>
          <div style={{ fontSize: '2rem', marginBottom: 10 }}>🧠</div>
          <div style={{ fontWeight: 600, color: 'var(--text)' }}>Classifying your complaint…</div>
          <div style={{ fontSize: '.85rem', color: 'var(--text-muted)', marginTop: 6 }}>
            Running TF-IDF + Logistic Regression models &amp; severity engine
          </div>
        </div>
      )}

      {/* Result */}
      {result && !loading && <ResultPanel result={result} />}

      {/* Tips */}
      {!result && !loading && (
        <div className="card" style={{ background: '#fafafa' }}>
          <h3 className="card-title" style={{ fontSize: '1rem', marginBottom: 12 }}>💡 Tips for better results</h3>
          <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '.88rem', color: 'var(--text-muted)' }}>
            <li>Mention the specific issue clearly (e.g. "No water supply", "Ambulance delay")</li>
            <li>Add urgency words if needed: <em>urgent, immediately, as soon as possible</em></li>
            <li>Include your location for better tracking</li>
            <li>Longer descriptions help the AI classify more accurately</li>
          </ul>
        </div>
      )}
    </div>
  )
}
