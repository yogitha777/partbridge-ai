/**
 * API client for PartBridge AI FastAPI backend.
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

function extractErrorMessage(body, status) {
  if (!body) return `Request failed (HTTP ${status}).`
  if (typeof body.detail === 'string') return body.detail
  if (Array.isArray(body.detail) && body.detail.length > 0) {
    return body.detail.map((d) => d.msg || 'Invalid input').join('; ')
  }
  return `Request failed (HTTP ${status}).`
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new Error('Unable to reach the PartBridge AI backend server. Ensure FastAPI is running on port 8000.')
  }

  if (response.status === 204) {
    return null
  }

  let body = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok) {
    const err = new Error(extractErrorMessage(body, response.status))
    err.status = response.status
    throw err
  }

  return body
}

export function mapFactory(raw) {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name,
    type: raw.factory_type,
    location: raw.location,
    lat: raw.latitude,
    lng: raw.longitude,
    responseTime: raw.response_time,
    distanceKm: raw.distance_km ?? 0,
    isSimulated: Boolean(raw.is_simulated),
    verificationStatus: raw.verification_status,
  }
}

export function mapInventoryItem(raw) {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name,
    partNumber: raw.part_number,
    category: raw.category,
    quantity: raw.quantity,
    condition: raw.condition,
    unitPriceInr: raw.unit_price_inr,
    specs: raw.specs,
    keywords: raw.keywords || [],
    factoryId: raw.factory_id,
    factoryName: raw.factory_name,
    factoryLocation: raw.factory_location,
    isSimulated: Boolean(raw.is_simulated),
    createdAt: raw.created_at,
  }
}

export function mapRequest(raw) {
  let dt = null
  if (raw.created_at) {
    const iso = String(raw.created_at)
    const hasTz = /(?:Z|[+-]\d{2}:\d{2})$/i.test(iso)
    dt = new Date(hasTz ? iso : `${iso}Z`)
  }
  const formatted = dt && !Number.isNaN(dt.getTime())
    ? `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
    : ''
  return {
    id: raw.request_code,
    dbId: raw.id,
    direction: raw.direction,
    partId: raw.part_id,
    partName: raw.part_name,
    partNumber: raw.part_number,
    counterpartyFactoryId: raw.counterparty_factory_id,
    counterpartyName: raw.counterparty_name,
    quantity: raw.quantity,
    urgency: raw.urgency,
    status: raw.status,
    note: raw.note,
    createdAt: formatted,
    isSimulated: Boolean(raw.is_simulated),
  }
}

export const authApi = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiRequest('/auth/me'),
}

export const factoriesApi = {
  list: async () => (await apiRequest('/factories')).map(mapFactory),
}

export const inventoryApi = {
  list: async () => (await apiRequest('/inventory')).map(mapInventoryItem),
  matches: async (q) => {
    const body = await apiRequest(`/inventory/matches?q=${encodeURIComponent(q)}`)
    return {
      ...body,
      matches: (body.matches || []).map((m) => ({
        part: mapInventoryItem(m.item),
        factory: mapFactory(m.supplier),
        distanceKm: m.distance_km,
        availableQuantity: m.available_quantity,
        matchType: m.classification,
        score: m.compatibility_score,
        explanation: m.explanation,
        humanVerificationRequired: Boolean(m.human_verification_required),
        verificationWarning: m.verification_warning,
        matchedSpecs: m.matched_specs || [],
        conflictingSpecs: m.conflicting_specs || [],
        missingSpecs: m.missing_specs || [],
      })),
    }
  },
  create: async (item) =>
    mapInventoryItem(
      await apiRequest('/inventory', {
        method: 'POST',
        body: JSON.stringify({
          name: item.name,
          part_number: item.partNumber,
          category: item.category,
          quantity: item.quantity,
          condition: item.condition,
          unit_price_inr: item.unitPriceInr || 0,
          specs: item.specs || '',
          keywords: item.keywords || [],
        }),
      }),
    ),
  remove: (itemId) => apiRequest(`/inventory/${itemId}`, { method: 'DELETE' }),
}

export const requestsApi = {
  list: async () => (await apiRequest('/requests')).map(mapRequest),
  create: async ({ partId, quantity, urgency, note }) =>
    mapRequest(
      await apiRequest('/requests', {
        method: 'POST',
        body: JSON.stringify({ part_id: partId, quantity, urgency, note }),
      }),
    ),
  updateStatus: async (dbId, status) =>
    mapRequest(
      await apiRequest(`/requests/${dbId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    ),
}

export const analyticsApi = {
  summary: () => apiRequest('/analytics/summary'),
}
