/**
 * API client foundation prepared for Phase 3 (FastAPI + JWT auth integration).
 *
 * Security rule: Access tokens are kept strictly in JavaScript memory
 * (never localStorage or sessionStorage). No API secrets belong in frontend code.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

let inMemoryAccessToken = null

export function setAccessToken(token) {
  inMemoryAccessToken = token || null
}

export function clearAccessToken() {
  inMemoryAccessToken = null
}

export function getApiBaseUrl() {
  return API_BASE_URL
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`)
  }

  return response.json()
}