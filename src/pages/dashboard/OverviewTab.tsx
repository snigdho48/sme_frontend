import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  ArrowDownRight,
  ArrowUpRight,
  Lightbulb,
  MessageCircleQuestion,
  Receipt,
  Repeat,
  Sparkles,
  Wallet,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ErrorState } from "@/components/ErrorState"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { api, type Analytics, type Insights, type Recurring } from "@/lib/api"
import {
  CATEGORY_COLORS,
  CATEGORY_EMOJI,
  formatBDT,
  formatBanglaShortDate,
  formatCompactBDT,
} from "@/lib/format"

const PERIOD_OPTIONS: { value: string; label: string }[] = [
  { value: "this_month", label: "এই মাস" },
  { value: "last_7_days", label: "গত ৭ দিন" },
  { value: "last_30_days", label: "গত ৩০ দিন" },
  { value: "last_90_days", label: "গত ৯০ দিন" },
  { value: "this_year", label: "এই বছর" },
]

function StatCard({
  label,
  value,
  icon,
  delta,
  hint,
}: {
  label: string
  value: string
  icon: React.ReactNode
  delta?: { value: number; positive: boolean } | null
  hint?: string
}) {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground text-xs uppercase tracking-wide">
          {label}
        </span>
        <span className="text-muted-foreground">{icon}</span>
      </div>
      <div className="text-3xl font-semibold tracking-tight">{value}</div>
      {delta && (
        <div
          className={`flex items-center gap-1 text-xs font-medium ${
            delta.positive
              ? "text-rose-600 dark:text-rose-400"
              : "text-emerald-600 dark:text-emerald-400"
          }`}
        >
          {delta.positive ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" />
          )}
          {delta.value.toFixed(1)}% আগের পিরিয়ডের তুলনায়
        </div>
      )}
      {hint && (
        <div className="text-muted-foreground text-xs">{hint}</div>
      )}
    </Card>
  )
}

function InsightsCard({ period }: { period: string }) {
  const { data, isLoading, isError, refetch } = useQuery<Insights>({
    queryKey: ["insights", period],
    queryFn: async () => {
      const r = await api.get("/expenses/insights/", { params: { period } })
      return r.data
    },
    staleTime: 5 * 60_000,
  })

  return (
    <Card className="border-amber-500/20 bg-linear-to-br from-amber-500/5 to-pink-500/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-amber-500" />
          AI Insights
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isError ? (
          <ErrorState message="Insights লোড হয়নি" onRetry={() => void refetch()} />
        ) : isLoading || !data ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ) : (
          <p className="whitespace-pre-line text-sm leading-relaxed">
            {data.insights || "🪄 AI insight তৈরি হচ্ছে…"}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function RecurringCard() {
  const { data, isLoading, isError, refetch } = useQuery<Recurring>({
    queryKey: ["recurring"],
    queryFn: async () => {
      const r = await api.get("/expenses/recurring/")
      return r.data
    },
    staleTime: 5 * 60_000,
  })

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Repeat className="h-4 w-4" /> Recurring
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-3/5" />
        </CardContent>
      </Card>
    )
  }
  if (isError) {
    return (
      <Card>
        <CardContent className="pt-6">
          <ErrorState message="Recurring data আনতে পারিনি" onRetry={() => void refetch()} />
        </CardContent>
      </Card>
    )
  }
  if (!data || data.count === 0) {
    return null
  }
  const top = data.items.slice(0, 5)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Repeat className="h-4 w-4" /> 🔁 মাসিক subscription / নিয়মিত খরচ
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-border divide-y text-sm">
          {top.map((it) => (
            <li
              key={`${it.vendor}-${it.category}`}
              className="flex items-center justify-between py-2"
            >
              <span className="flex items-center gap-2">
                <span>{CATEGORY_EMOJI[it.category] ?? "🧾"}</span>
                <span className="font-medium">{it.vendor}</span>
                <span className="text-muted-foreground text-xs">
                  · {it.months_seen}/4 মাস
                </span>
              </span>
              <span className="flex flex-col items-end">
                <span className="font-semibold tabular-nums">
                  {formatBDT(it.average_amount)}
                </span>
                <span className="text-muted-foreground text-xs">
                  পরবর্তী: {formatBanglaShortDate(it.next_due_estimate)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
      {children}
    </div>
  )
}

export default function OverviewTab() {
  const [period, setPeriod] = React.useState("this_month")
  const { data, isLoading, isError, refetch } = useQuery<Analytics>({
    queryKey: ["analytics", period],
    queryFn: async () => {
      const r = await api.get("/expenses/analytics/", { params: { period } })
      return r.data
    },
  })

  if (isError) {
    return <ErrorState message="Overview analytics লোড হয়নি" onRetry={() => void refetch()} />
  }
  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    )
  }

  const change = data.previous_period.percent_change
  const positive = (change ?? 0) >= 0
  const dailyValues = data.daily.map((d) => d.amount)
  const peak = dailyValues.length ? Math.max(...dailyValues) : 0
  const peakDay = data.daily.find((d) => d.amount === peak)

  const categoryChartData = data.categories.map((c) => ({
    name: c.category,
    value: c.total,
    fill: CATEGORY_COLORS[c.category] ?? "#6b7280",
  }))

  const dailyChartData = data.daily.map((d) => ({
    date: formatBanglaShortDate(d.date),
    amount: d.amount,
  }))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">ওভারভিউ</h2>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIOD_OPTIONS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="মোট খরচ"
          value={formatBDT(data.total)}
          icon={<Wallet className="h-4 w-4" />}
          delta={
            change !== null
              ? { value: Math.abs(change), positive }
              : null
          }
        />
        <StatCard
          label="মোট লেনদেন"
          value={`${data.count}`}
          icon={<Receipt className="h-4 w-4" />}
        />
        <StatCard
          label="গড় খরচ"
          value={formatBDT(data.average)}
          icon={<Sparkles className="h-4 w-4" />}
        />
        <StatCard
          label="শীর্ষ দিন"
          value={peak ? formatCompactBDT(peak) : "—"}
          icon={<MessageCircleQuestion className="h-4 w-4" />}
          hint={peakDay ? formatBanglaShortDate(peakDay.date) : undefined}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <InsightsCard period={period} />
        <RecurringCard />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>📂 ক্যাটেগরি ব্রেকডাউন</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {categoryChartData.length === 0 ? (
              <EmptyHint>কোনো ডেটা নেই</EmptyHint>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {categoryChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => formatBDT(v as number)}
                    contentStyle={{
                      borderRadius: 8,
                      borderColor: "var(--border)",
                      background: "var(--popover)",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>📈 দৈনিক খরচ</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {dailyChartData.length === 0 ? (
              <EmptyHint>এখনো কোনো লেনদেন নেই</EmptyHint>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyChartData}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    width={50}
                    tickFormatter={(v: number) => formatCompactBDT(v)}
                  />
                  <Tooltip
                    formatter={(v) => formatBDT(v as number)}
                    contentStyle={{
                      borderRadius: 8,
                      borderColor: "var(--border)",
                      background: "var(--popover)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#6366f1"
                    fill="url(#g1)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>🏪 টপ ভেন্ডর</CardTitle>
        </CardHeader>
        <CardContent>
          {data.top_vendors.length === 0 ? (
            <EmptyHint>এখনো কোনো ভেন্ডর নেই</EmptyHint>
          ) : (
            <ResponsiveContainer
              width="100%"
              height={Math.max(220, data.top_vendors.length * 32)}
            >
              <BarChart
                data={data.top_vendors}
                layout="vertical"
                margin={{ left: 24, right: 24 }}
              >
                <XAxis
                  type="number"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => formatCompactBDT(v)}
                />
                <YAxis
                  type="category"
                  dataKey="vendor"
                  tick={{ fontSize: 11 }}
                  width={120}
                />
                <Tooltip
                  formatter={(v) => formatBDT(v as number)}
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: "var(--border)",
                    background: "var(--popover)",
                  }}
                />
                <Bar dataKey="total" fill="#6366f1" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
