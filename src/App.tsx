/**
 * App shell.
 *
 * - Wraps everything in QueryClientProvider, AuthProvider, and a Sonner
 *   <Toaster /> for global toast notifications.
 * - Lazy-loads the dashboard so the initial bundle stays small (the
 *   recharts + radix tree alone is hundreds of KB).
 * - Protects /dashboard behind a `<RequireAuth>` guard that redirects
 *   to /login when no JWT is present.
 */
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom"
import { Toaster } from "sonner"
import { Loader2 } from "lucide-react"

import { AuthProvider, useAuth } from "@/lib/auth"

const ExpenseDashboard = React.lazy(
  () => import("@/pages/ExpenseDashboard")
)
const LoginPage = React.lazy(() => import("@/pages/Login"))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
})

function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    )
  }
  return <Outlet />
}

function FullPageLoader() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
    </div>
  )
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Toaster position="top-right" richColors closeButton />
        <BrowserRouter>
          <React.Suspense fallback={<FullPageLoader />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<RequireAuth />}>
                <Route path="/dashboard" element={<ExpenseDashboard />} />
              </Route>
              <Route
                path="/"
                element={<Navigate to="/dashboard" replace />}
              />
              <Route
                path="*"
                element={<Navigate to="/dashboard" replace />}
              />
            </Routes>
          </React.Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
