import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertTriangle, Loader2, Plus, Target, Trash2 } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorState } from "@/components/ErrorState"

import { api, type Budget } from "@/lib/api"
import {
  CATEGORY_EMOJI,
  CATEGORY_OPTIONS,
  formatBDT,
} from "@/lib/format"

export default function BudgetsTab() {
  const qc = useQueryClient()
  const [creating, setCreating] = React.useState(false)
  const [deleting, setDeleting] = React.useState<Budget | null>(null)

  const { data, isLoading, isError, refetch } = useQuery<Budget[] | { results: Budget[] }>({
    queryKey: ["budgets"],
    queryFn: async () => {
      const r = await api.get("/budgets/")
      return r.data
    },
  })

  const budgets: Budget[] = Array.isArray(data)
    ? data
    : (data?.results ?? [])

  const del = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/budgets/${id}/`)
    },
    onSuccess: () => {
      toast.success("Budget removed")
      setDeleting(null)
      qc.invalidateQueries({ queryKey: ["budgets"] })
    },
    onError: () => toast.error("ডিলিট ব্যর্থ"),
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">🎯 বাজেট</h2>
          <p className="text-muted-foreground text-sm">
            ক্যাটেগরি অনুযায়ী মাসিক সীমা সেট করুন
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> বাজেট যোগ করুন
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Budgets লোড হয়নি" onRetry={() => void refetch()} />
      ) : budgets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Target className="text-muted-foreground h-10 w-10" />
            <div>
              <div className="font-semibold">এখনো কোনো বাজেট নেই</div>
              <div className="text-muted-foreground text-sm">
                "বাজেট যোগ করুন" দিয়ে আপনার প্রথম category limit সেট করুন
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {budgets.map((b) => (
            <BudgetCard
              key={b.id}
              budget={b}
              onDelete={() => setDeleting(b)}
            />
          ))}
        </div>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>নতুন বাজেট</DialogTitle>
          </DialogHeader>
          <BudgetForm onClose={() => setCreating(false)} existing={budgets} />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>বাজেট ডিলিট করবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.category_display} ·{" "}
              {formatBDT(deleting?.limit_amount as string | undefined)}/
              {deleting?.period}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="outline">বাতিল</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                variant="destructive"
                disabled={del.isPending}
                onClick={() => deleting && del.mutate(deleting.id)}
              >
                {del.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                ডিলিট
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function BudgetCard({
  budget,
  onDelete,
}: {
  budget: Budget
  onDelete: () => void
}) {
  const pct = Math.min(100, budget.progress_pct)
  const tone =
    budget.status === "over"
      ? "border-rose-500/40"
      : budget.status === "warning"
        ? "border-amber-500/40"
        : "border-emerald-500/30"
  const indicatorClass =
    budget.status === "over"
      ? "bg-rose-500"
      : budget.status === "warning"
        ? "bg-amber-500"
        : "bg-emerald-500"
  return (
    <Card className={tone}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="text-xl">
              {CATEGORY_EMOJI[budget.category] ?? "🎯"}
            </span>
            {budget.category_display}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onDelete}
            aria-label="delete"
          >
            <Trash2 className="text-muted-foreground h-4 w-4" />
          </Button>
        </CardTitle>
        <CardDescription>{budget.period}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline justify-between">
          <div className="text-2xl font-semibold tracking-tight">
            {formatBDT(budget.spent)}
          </div>
          <div className="text-muted-foreground text-sm">
            / {formatBDT(budget.limit_amount)}
          </div>
        </div>
        <div className="bg-muted relative mt-2 h-2 w-full overflow-hidden rounded-full">
          <div
            className={`absolute inset-y-0 left-0 ${indicatorClass} transition-all`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between">
          <Badge
            variant={
              budget.status === "over"
                ? "destructive"
                : budget.status === "warning"
                  ? "warning"
                  : "success"
            }
          >
            {budget.status === "over" && (
              <AlertTriangle className="h-3 w-3" />
            )}
            {budget.progress_pct.toFixed(0)}%
          </Badge>
          <span className="text-muted-foreground text-xs">
            {budget.status === "over"
              ? "🚨 limit ছাড়িয়ে গেছে"
              : budget.status === "warning"
                ? "⚠️ সাবধান, কাছাকাছি"
                : "✅ ঠিক আছে"}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

function BudgetForm({
  onClose,
  existing,
}: {
  onClose: () => void
  existing: Budget[]
}) {
  const qc = useQueryClient()
  const usedPairs = React.useMemo(
    () => new Set(existing.map((b) => `${b.category}:${b.period}`)),
    [existing]
  )
  const [period, setPeriod] = React.useState<
    "monthly" | "weekly" | "yearly"
  >("monthly")
  const availableForPeriod = CATEGORY_OPTIONS.filter(
    (c) => !usedPairs.has(`${c}:${period}`)
  )
  const [category, setCategory] = React.useState<string>(
    availableForPeriod[0] ?? "other"
  )
  const [amount, setAmount] = React.useState("")

  const create = useMutation({
    mutationFn: async () => {
      const r = await api.post("/budgets/", {
        category,
        limit_amount: amount,
        period,
      })
      return r.data
    },
    onSuccess: () => {
      toast.success("বাজেট তৈরি ✅")
      qc.invalidateQueries({ queryKey: ["budgets"] })
      onClose()
    },
    onError: () => toast.error("সেভ ব্যর্থ — হয়তো এই category-তে বাজেট আছে"),
  })

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-muted-foreground text-xs uppercase tracking-wide">
          ক্যাটেগরি
        </span>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORY_OPTIONS.map((c) => (
              <SelectItem
                key={c}
                value={c}
                disabled={usedPairs.has(`${c}:${period}`)}
              >
                {CATEGORY_EMOJI[c]} {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-muted-foreground text-xs uppercase tracking-wide">
          সীমা (৳)
        </span>
        <Input
          type="number"
          placeholder="e.g. 10000"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-muted-foreground text-xs uppercase tracking-wide">
          পিরিয়ড
        </span>
        <Select
          value={period}
          onValueChange={(v) => {
            const nextPeriod = v as typeof period
            setPeriod(nextPeriod)
            if (usedPairs.has(`${category}:${nextPeriod}`)) {
              const nextCategory = CATEGORY_OPTIONS.find(
                (c) => !usedPairs.has(`${c}:${nextPeriod}`)
              )
              if (nextCategory) setCategory(nextCategory)
            }
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monthly">monthly</SelectItem>
            <SelectItem value="weekly">weekly</SelectItem>
            <SelectItem value="yearly">yearly</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onClose}>
          বাতিল
        </Button>
        <Button
          onClick={() => create.mutate()}
          disabled={create.isPending || !amount}
        >
          {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          সেভ
        </Button>
      </div>
    </div>
  )
}
