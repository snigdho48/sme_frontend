/**
 * Simple, branded login screen. Mirrors the Bangla-first dashboard
 * tone. On success the AuthProvider stores tokens and the router
 * sends the user to /dashboard.
 */
import * as React from "react"
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { Loader2, Lock, Sparkles, User } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/lib/auth"

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [username, setUsername] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [pending, setPending] = React.useState(false)

  const returnTarget = safeReturnTarget(
    searchParams.get("next") ||
      ((location.state as { from?: string } | null)?.from ?? "/dashboard")
  )

  if (isAuthenticated) return <Navigate to={returnTarget} replace />

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !password || pending) return
    setPending(true)
    try {
      await login(username, password)
      toast.success("স্বাগতম! 👋")
      navigate(returnTarget, { replace: true })
    } catch {
      toast.error("লগইন ব্যর্থ — username বা password ভুল")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="from-background via-background to-muted/40 relative flex min-h-svh items-center justify-center bg-linear-to-b p-4">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 top-1/4 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -right-32 bottom-1/4 h-72 w-72 rounded-full bg-pink-500/10 blur-3xl" />
      </div>

      <Card className="w-full max-w-sm border-border/60 backdrop-blur-sm">
        <CardContent>
          <div className="mb-6 flex flex-col items-center gap-1.5">
            <div className="from-emerald-500 to-pink-500 mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-lg">
              <Sparkles className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">
              💰 খরচ — Universal AI
            </h1>
            <p className="text-muted-foreground text-center text-xs">
              WhatsApp · OCR · Voice · PDF · RAG
            </p>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-3">
            <div className="relative">
              <User className="text-muted-foreground absolute left-2.5 top-2.5 h-4 w-4" />
              <Input
                placeholder="username"
                autoComplete="username"
                className="pl-8"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={pending}
              />
            </div>
            <div className="relative">
              <Lock className="text-muted-foreground absolute left-2.5 top-2.5 h-4 w-4" />
              <Input
                type="password"
                placeholder="password"
                autoComplete="current-password"
                className="pl-8"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={pending}
              />
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={pending || !username || !password}
            >
              {pending ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : null}
              লগইন
            </Button>
          </form>

          <p className="text-muted-foreground mt-4 text-center text-xs">
            টেস্ট ইউজার? টার্মিনালে চালান:
            <br />
            <code className="bg-muted rounded px-1 py-0.5 text-[10px]">
              python manage.py seed_expenses --username demo --password demo12345
            </code>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function safeReturnTarget(target: string): string {
  try {
    const url = new URL(target, window.location.origin)
    if (url.origin !== window.location.origin) return "/dashboard"
    const path = `${url.pathname}${url.search}${url.hash}`
    return path.startsWith("/") ? path : "/dashboard"
  } catch {
    return target.startsWith("/") ? target : "/dashboard"
  }
}
