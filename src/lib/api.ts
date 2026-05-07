/**
 * Axios client + shared types. Handles JWT bearer attachment, automatic
 * refresh on 401 with retry-once semantics, and a small store of
 * helpers used across pages so we never reach into raw localStorage
 * keys outside of this file.
 */
import axios, { type AxiosError, type AxiosRequestConfig } from "axios"

const ACCESS_TOKEN_KEY = "auth_token"
const REFRESH_TOKEN_KEY = "auth_refresh"
const AUTH_EVENT_KEY = "auth_event"

function getJwtExpiryEpoch(token: string | null): number | null {
  if (!token) return null
  try {
    const payload = token.split(".")[1]
    if (!payload) return null
    const data = JSON.parse(atob(payload))
    return typeof data.exp === "number" ? data.exp : null
  } catch {
    return null
  }
}

function isTokenExpired(token: string | null, skewSeconds = 10): boolean {
  const exp = getJwtExpiryEpoch(token)
  if (!exp) return true
  const now = Math.floor(Date.now() / 1000)
  return exp <= now + skewSeconds
}

export const tokenStore = {
  getAccess: () => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (isTokenExpired(token)) {
      tokenStore.clear()
      return null
    }
    return token
  },
  getRefresh: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setBoth: (access: string, refresh?: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_TOKEN_KEY, refresh)
    localStorage.setItem(AUTH_EVENT_KEY, `login:${Date.now()}`)
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.setItem(AUTH_EVENT_KEY, `logout:${Date.now()}`)
  },
  willExpireSoon: (withinSeconds = 30) =>
    isTokenExpired(localStorage.getItem(ACCESS_TOKEN_KEY), withinSeconds),
}

export const api = axios.create({
  baseURL:
    (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
    "http://localhost:8000/api",
  withCredentials: false,
  timeout: 60_000,
})

api.interceptors.request.use((config) => {
  ;(config as AxiosRequestConfig & { metadata?: { start: number } }).metadata = {
    start: performance.now(),
  }
  const token = tokenStore.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// In-flight refresh promise so concurrent 401s share one refresh call.
let refreshing: Promise<string | null> | null = null

export async function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStore.getRefresh()
  if (!refresh) return null
  try {
    const r = await axios.post(
      `${api.defaults.baseURL}/auth/token/refresh/`,
      { refresh },
      { timeout: 10_000 }
    )
    const access = r.data?.access as string | undefined
    if (access) {
      tokenStore.setBoth(access, refresh)
      return access
    }
  } catch {
    // fall through
  }
  return null
}

api.interceptors.response.use(
  (r) => {
    const started =
      (r.config as AxiosRequestConfig & { metadata?: { start: number } }).metadata
        ?.start ?? performance.now()
    const latencyMs = Math.round(performance.now() - started)
    window.dispatchEvent(
      new CustomEvent("api:request-metric", {
        detail: {
          url: r.config.url,
          method: r.config.method,
          status: r.status,
          latencyMs,
        },
      })
    )
    return r
  },
  async (error: AxiosError) => {
    const original = error.config as
      | (AxiosRequestConfig & { __retry?: boolean })
      | undefined
    if (
      error.response?.status === 401 &&
      original &&
      !original.__retry &&
      !original.url?.endsWith("/auth/token/")
    ) {
      original.__retry = true
      refreshing ||= refreshAccessToken().finally(() => {
        refreshing = null
      })
      const newToken = await refreshing
      if (newToken) {
        original.headers = original.headers ?? {}
        ;(original.headers as Record<string, string>).Authorization =
          `Bearer ${newToken}`
        return api.request(original)
      }
      tokenStore.clear()
      if (typeof window !== "undefined" && !location.pathname.startsWith("/login")) {
        const returnTo = `${location.pathname}${location.search}`
        window.location.href = `/login?next=${encodeURIComponent(returnTo)}`
      }
    }
    return Promise.reject(error)
  }
)

// ---------------------------------------------------------------------------
// Shared response types
// ---------------------------------------------------------------------------
export type Expense = {
  id: string
  date: string
  vendor: string | null
  amount: string | number | null
  amount_display: string
  currency: string
  category: string
  category_display: string
  subcategory: string
  payment_method: string
  payment_method_display: string
  items: { name: string; qty?: number; unit_price?: number }[]
  vat: string | number | null
  notes: string
  input_type: string
  receipt_image: string | null
  receipt_image_url: string | null
  ai_confidence: number
  created_at: string
  updated_at: string
}

export type Paginated<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type Analytics = {
  start_date: string
  end_date: string
  total: number
  count: number
  average: number
  categories: {
    category: string
    total: number
    count: number
    percent_of_total: number
  }[]
  payments: {
    payment_method: string
    total: number
    count: number
    percent_of_total: number
  }[]
  top_vendors: { vendor: string; total: number; count: number }[]
  daily: { date: string; amount: number }[]
  previous_period: {
    start_date: string
    end_date: string
    total: number
    delta: number
    percent_change: number | null
  }
  period_key?: string
}

export type Budget = {
  id: string
  category: string
  category_display: string
  limit_amount: string
  period: "monthly" | "weekly" | "yearly"
  is_active: boolean
  spent: number
  progress_pct: number
  status: "ok" | "warning" | "over"
  created_at: string
  updated_at: string
}

export type Insights = {
  period_key: string
  insights: string
}

export type Recurring = {
  count: number
  items: {
    vendor: string
    category: string
    months_seen: number
    occurrences: number
    average_amount: number
    min_amount: number
    max_amount: number
    cv: number
    last_seen: string
    next_due_estimate: string
  }[]
}

export type Health = {
  status: "ok" | "degraded"
  components: {
    database: boolean
    cache: boolean
    openai_configured: boolean
    evolution_configured: boolean
  }
}

/**
 * Fetch the streaming /ask_stream/ endpoint and yield every text chunk
 * as soon as it arrives. Throws on network / 4xx / 5xx so callers can
 * fall back to the blocking endpoint.
 */
export async function* streamAsk(
  question: string,
  signal?: AbortSignal
): AsyncGenerator<string, void, void> {
  const baseUrl = api.defaults.baseURL
  const token = tokenStore.getAccess()
  const r = await fetch(`${baseUrl}/expenses/ask_stream/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ question }),
    signal,
  })
  if (!r.ok || !r.body) {
    throw new Error(`stream failed: ${r.status}`)
  }
  const reader = r.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    // SSE frames are separated by a blank line ("\n\n").
    let idx = buffer.indexOf("\n\n")
    while (idx >= 0) {
      const frame = buffer.slice(0, idx)
      buffer = buffer.slice(idx + 2)
      idx = buffer.indexOf("\n\n")
      // Each frame may contain `event: x` and one or more `data: y` lines.
      let eventType = "message"
      const dataLines: string[] = []
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) {
          eventType = line.slice(6).trim()
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).replace(/^ /, ""))
        }
      }
      const data = dataLines.join("\n")
      if (eventType === "done") return
      if (eventType === "error") throw new Error(data || "stream error")
      if (data) yield data
    }
  }
}

export async function askExpense(question: string): Promise<string> {
  const r = await api.post<{ answer?: string }>("/expenses/ask/", { question })
  return r.data?.answer ?? ""
}
