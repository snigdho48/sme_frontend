/* eslint-disable react-refresh/only-export-components */
/**
 * Auth context. Stores the current "logged in" boolean derived from
 * the access-token presence and exposes login()/logout() helpers used
 * by the Login page and the header dropdown.
 */
import * as React from "react"

import { api, refreshAccessToken, tokenStore } from "@/lib/api"

type AuthContextValue = {
  isAuthenticated: boolean
  username: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = React.createContext<AuthContextValue | undefined>(
  undefined
)

const USERNAME_KEY = "auth_username"
const AUTH_EVENT_KEY = "auth_event"

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = React.useState<string | null>(() =>
    tokenStore.getAccess()
  )
  const [username, setUsername] = React.useState<string | null>(() =>
    localStorage.getItem(USERNAME_KEY)
  )

  const login = React.useCallback(
    async (u: string, p: string) => {
      const r = await api.post("/auth/token/", { username: u, password: p })
      tokenStore.setBoth(r.data.access, r.data.refresh)
      localStorage.setItem(USERNAME_KEY, u)
      setToken(r.data.access)
      setUsername(u)
    },
    []
  )

  const logout = React.useCallback(() => {
    tokenStore.clear()
    localStorage.removeItem(USERNAME_KEY)
    setToken(null)
    setUsername(null)
  }, [])

  // Sync across tabs
  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === AUTH_EVENT_KEY || e.key === "auth_token") {
        setToken(tokenStore.getAccess())
      }
      if (e.key === USERNAME_KEY) setUsername(e.newValue)
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  React.useEffect(() => {
    const id = window.setInterval(() => {
      if (!tokenStore.getRefresh() || !tokenStore.willExpireSoon(30)) return
      void refreshAccessToken()
        .then((access) => {
          if (!access) {
            tokenStore.clear()
            setToken(null)
            return
          }
          setToken(access)
        })
        .catch(() => {
          tokenStore.clear()
          setToken(null)
        })
    }, 5_000)
    return () => window.clearInterval(id)
  }, [])

  const value = React.useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: !!token,
      username,
      login,
      logout,
    }),
    [token, username, login, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}
