/**
 * API client — wraps all backend calls with consistent error handling.
 * Base URL defaults to localhost:8000; override via VITE_API_URL env var.
 */

import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 15000,
})

/** Submit a complaint and receive classification + severity */
export async function submitComplaint(text, location = '') {
  const res = await API.post('/submit', { text, location })
  return res.data
}

/** Fetch aggregated analytics for the dashboard */
export async function fetchAnalytics() {
  const res = await API.get('/analytics')
  return res.data
}

/** Fetch root cause analysis (top keywords + department breakdown) */
export async function fetchRCA() {
  const res = await API.get('/rca')
  return res.data
}

/** Fetch recent complaints list */
export async function fetchComplaints(limit = 20) {
  const res = await API.get(`/complaints?limit=${limit}`)
  return res.data
}
