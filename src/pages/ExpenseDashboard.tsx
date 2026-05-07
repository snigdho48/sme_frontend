/**
 * ExpenseDashboard — top-level page. Each tab is lazy-loaded so the
 * initial render of the shell + Overview is fast and the heavier
 * Transactions / Add / Budgets / AI subtrees are fetched on demand.
 */
import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { LogOut, User } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"

import { api, type Health } from "@/lib/api"
import { useAuth } from "@/lib/auth"

const OverviewTab = React.lazy(() => import("./dashboard/OverviewTab"))
const TransactionsTab = React.lazy(
  () => import("./dashboard/TransactionsTab")
)
const AddExpenseTab = React.lazy(() => import("./dashboard/AddExpenseTab"))
const BudgetsTab = React.lazy(() => import("./dashboard/BudgetsTab"))
const AIAssistantTab = React.lazy(
  () => import("./dashboard/AIAssistantTab")
)

function TabFallback() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-32 rounded-2xl" />
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  )
}

function HealthBadge() {
  const { data } = useQuery<Health>({
    queryKey: ["health"],
    queryFn: async () => {
      const r = await api.get("/health/")
      return r.data
    },
    refetchInterval: 30_000,
    staleTime: 15_000,
  })

  const ok = data?.status === "ok"
  const variant = ok ? "success" : data ? "warning" : "secondary"
  const text = ok
    ? "● Connected"
    : data
      ? "● Degraded"
      : "● Connecting…"

  const tooltip = data
    ? Object.entries(data.components)
        .map(([k, v]) => `${k}: ${v ? "ok" : "down"}`)
        .join(" · ")
    : ""

  return (
    <Badge variant={variant} className="text-xs" title={tooltip}>
      {text}
    </Badge>
  )
}

function UserMenu() {
  const { username, logout } = useAuth()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <User className="h-4 w-4" />
          {username || "user"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onSelect={logout}
          className="text-destructive focus:text-destructive"
        >
          <LogOut className="h-4 w-4" /> লগআউট
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function ExpenseDashboard() {
  return (
    <div className="bg-background mx-auto flex min-h-svh w-full max-w-7xl flex-col gap-5 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            💰 খরচ{" "}
            <span className="text-muted-foreground font-normal">
              — Universal AI
            </span>
          </h1>
          <p className="text-muted-foreground text-sm">
            WhatsApp · OCR · Voice · PDF · RAG analytics
          </p>
        </div>
        <div className="flex items-center gap-2">
          <HealthBadge />
          <UserMenu />
        </div>
      </header>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">📊 Overview</TabsTrigger>
          <TabsTrigger value="transactions">🧾 লেনদেন</TabsTrigger>
          <TabsTrigger value="add">➕ Add</TabsTrigger>
          <TabsTrigger value="budgets">🎯 Budgets</TabsTrigger>
          <TabsTrigger value="ai">🤖 AI</TabsTrigger>
        </TabsList>

        <React.Suspense fallback={<TabFallback />}>
          <TabsContent value="overview">
            <OverviewTab />
          </TabsContent>
          <TabsContent value="transactions">
            <TransactionsTab />
          </TabsContent>
          <TabsContent value="add">
            <AddExpenseTab />
          </TabsContent>
          <TabsContent value="budgets">
            <BudgetsTab />
          </TabsContent>
          <TabsContent value="ai">
            <AIAssistantTab />
          </TabsContent>
        </React.Suspense>
      </Tabs>
    </div>
  )
}
