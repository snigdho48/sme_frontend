import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ImageIcon,
  Loader2,
  MoreHorizontal,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react"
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
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { ErrorState } from "@/components/ErrorState"

import {
  api,
  tokenStore,
  type Expense,
  type Paginated,
} from "@/lib/api"
import {
  CATEGORY_EMOJI,
  CATEGORY_OPTIONS,
  PAYMENT_BADGE,
  PAYMENT_OPTIONS,
  formatBDT,
  formatBanglaShortDate,
} from "@/lib/format"

const PAGE_SIZE = 50

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = React.useState(value)
  React.useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return v
}

export default function TransactionsTab() {
  const qc = useQueryClient()
  const [search, setSearch] = React.useState("")
  const debouncedSearch = useDebounced(search, 300)
  const [category, setCategory] = React.useState("all")
  const [payment, setPayment] = React.useState("all")
  const [range, setRange] = React.useState("30")
  const [page, setPage] = React.useState(1)
  const [active, setActive] = React.useState<Expense | null>(null)
  const [editing, setEditing] = React.useState<Expense | null>(null)
  const [deleting, setDeleting] = React.useState<Expense | null>(null)
  const [lightbox, setLightbox] = React.useState<string | null>(null)

  const params = React.useMemo(() => {
    const p: Record<string, string> = { page: String(page) }
    if (debouncedSearch) p.search = debouncedSearch
    if (category !== "all") p.category = category
    if (payment !== "all") p.payment_method = payment
    if (range !== "all") {
      const days = Number(range)
      const from = new Date()
      from.setDate(from.getDate() - days)
      p.date_from = from.toISOString().slice(0, 10)
    }
    return p
  }, [debouncedSearch, category, payment, range, page])

  const { data, isLoading, isFetching, isError, refetch } = useQuery<Paginated<Expense>>({
    queryKey: ["expenses", params],
    queryFn: async () => {
      const r = await api.get("/expenses/", { params })
      return r.data
    },
    placeholderData: (prev) => prev,
  })

  const rows = data?.results ?? []
  const totalPages = data?.count ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1

  const del = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/expenses/${id}/`)
    },
    onSuccess: () => {
      toast.success("লেনদেন মুছে ফেলা হয়েছে")
      setDeleting(null)
      setActive(null)
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["analytics"] })
      qc.invalidateQueries({ queryKey: ["budgets"] })
      qc.invalidateQueries({ queryKey: ["insights"] })
    },
    onError: () => toast.error("ডিলিট ব্যর্থ — পরে আবার চেষ্টা করুন"),
  })

  const reparse = useMutation({
    mutationFn: async (id: string) => {
      const r = await api.post<Expense>(
        `/expenses/${id}/reparse/?apply=1`
      )
      return r.data
    },
    onSuccess: (fresh) => {
      toast.success("AI দিয়ে নতুন করে extract করা হয়েছে ✨")
      setActive(fresh)
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["analytics"] })
      qc.invalidateQueries({ queryKey: ["budgets"] })
      qc.invalidateQueries({ queryKey: ["insights"] })
    },
    onError: () => toast.error("Re-extract ব্যর্থ"),
  })

  const exportCsv = async () => {
    try {
      const baseUrl = api.defaults.baseURL
      const token = tokenStore.getAccess()
      const qs = new URLSearchParams(params)
      qs.delete("page")
      const r = await fetch(`${baseUrl}/expenses/export/?${qs.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!r.ok) throw new Error(String(r.status))
      const blob = await r.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `expenses-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success("CSV downloaded ✅")
    } catch {
      toast.error("Export failed")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4 relative">
            <Search className="text-muted-foreground absolute left-2.5 top-2.5 h-4 w-4" />
            <Input
              aria-label="search"
              placeholder="🔍 ভেন্ডর / নোট খুঁজুন..."
              className="pl-8"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              value={category}
              onValueChange={(v) => {
                setCategory(v)
                setPage(1)
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="ক্যাটেগরি" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">সব ক্যাটেগরি</SelectItem>
                {CATEGORY_OPTIONS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {CATEGORY_EMOJI[c]} {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select
              value={payment}
              onValueChange={(v) => {
                setPayment(v)
                setPage(1)
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="পেমেন্ট" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">সব পেমেন্ট</SelectItem>
                {PAYMENT_OPTIONS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select
              value={range}
              onValueChange={(v) => {
                setRange(v)
                setPage(1)
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="তারিখ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">গত ৭ দিন</SelectItem>
                <SelectItem value="30">গত ৩০ দিন</SelectItem>
                <SelectItem value="90">গত ৯০ দিন</SelectItem>
                <SelectItem value="all">সব</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-1">
            <Button variant="outline" className="w-full" onClick={exportCsv}>
              <Download className="h-4 w-4" /> CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col gap-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : isError ? (
            <div className="p-4">
              <ErrorState message="লেনদেন লোড হয়নি" onRetry={() => void refetch()} />
            </div>
          ) : rows.length === 0 ? (
            <div className="text-muted-foreground p-8 text-center text-sm">
              কোনো ম্যাচিং লেনদেন নেই
            </div>
          ) : (
            <div className="divide-border divide-y">
              {rows.map((r) => (
                <div
                  key={r.id}
                  className="hover:bg-muted/40 group flex w-full items-center gap-3 px-4 py-3 transition"
                >
                  <button
                    type="button"
                    className="flex flex-1 items-center gap-3 text-left"
                    onClick={() => setActive(r)}
                  >
                    <span className="text-2xl">
                      {CATEGORY_EMOJI[r.category] ?? "🧾"}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-semibold">
                          {r.vendor || "অজানা"}
                        </span>
                        <Badge
                          variant={
                            PAYMENT_BADGE[r.payment_method] ?? "secondary"
                          }
                        >
                          {r.payment_method_display}
                        </Badge>
                      </div>
                      <span className="text-muted-foreground truncate text-xs">
                        {formatBanglaShortDate(r.date)} · {r.category_display}
                        {r.notes ? ` · ${r.notes}` : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {r.receipt_image_url && (
                        <img
                          src={r.receipt_image_url}
                          alt=""
                          className="h-10 w-10 rounded-md border object-cover"
                        />
                      )}
                      <span className="text-base font-semibold tabular-nums">
                        {r.amount_display}
                      </span>
                    </div>
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="actions"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setEditing(r)}>
                        <Edit3 className="h-4 w-4" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setDeleting(r)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          )}

          {data && data.count > PAGE_SIZE && (
            <div className="text-muted-foreground flex items-center justify-between border-t px-4 py-2 text-xs">
              <span>
                মোট {data.count} টি · পেজ {page} / {totalPages}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={!data.previous || isFetching}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={!data.next || isFetching}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {isFetching ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View dialog */}
      <Dialog
        open={!!active}
        onOpenChange={(o) => !o && setActive(null)}
      >
        <DialogContent className="max-w-xl">
          {active && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <span className="text-2xl">
                    {CATEGORY_EMOJI[active.category] ?? "🧾"}
                  </span>
                  {active.vendor || "অজানা"}
                </DialogTitle>
                <DialogDescription>
                  {formatBanglaShortDate(active.date)} ·{" "}
                  {active.category_display}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Field label="পরিমাণ" value={active.amount_display} />
                <Field
                  label="পেমেন্ট"
                  value={active.payment_method_display}
                />
                <Field label="ক্যাটেগরি" value={active.category_display} />
                <Field
                  label="সাব-ক্যাটেগরি"
                  value={active.subcategory || "—"}
                />
                <Field
                  label="VAT"
                  value={
                    active.vat ? formatBDT(active.vat as number) : "—"
                  }
                />
                <Field label="ইনপুট" value={active.input_type} />
                {active.notes && (
                  <div className="col-span-2">
                    <Field label="নোট" value={active.notes} />
                  </div>
                )}
              </div>
              {active.items && active.items.length > 0 && (
                <div className="rounded-lg border p-2">
                  <div className="text-muted-foreground mb-1 text-xs font-semibold uppercase">
                    আইটেম
                  </div>
                  <ul className="text-sm">
                    {active.items.map((it, i) => (
                      <li
                        key={i}
                        className="flex justify-between py-0.5"
                      >
                        <span>{it.name}</span>
                        <span className="text-muted-foreground">
                          {it.qty ?? 1} ×{" "}
                          {formatBDT(it.unit_price ?? 0)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {active.receipt_image_url && (
                <button
                  type="button"
                  onClick={() => setLightbox(active.receipt_image_url)}
                  className="hover:ring-primary group relative overflow-hidden rounded-lg border transition hover:ring-2"
                >
                  <img
                    src={active.receipt_image_url}
                    alt="receipt"
                    className="max-h-80 w-full object-contain"
                  />
                  <span className="bg-background/80 absolute right-2 top-2 rounded-md border px-2 py-1 text-xs opacity-0 transition group-hover:opacity-100">
                    <ImageIcon className="mr-1 inline h-3 w-3" /> Click to expand
                  </span>
                </button>
              )}
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {active.receipt_image_url && (
                  <Button
                    variant="outline"
                    onClick={() => reparse.mutate(active.id)}
                    disabled={reparse.isPending}
                  >
                    {reparse.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Re-extract with AI
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditing(active)
                  }}
                >
                  <Edit3 className="h-4 w-4" /> Edit
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setDeleting(active)}
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-xl">
          {editing && (
            <EditExpenseForm
              expense={editing}
              onClose={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>লেনদেন ডিলিট করবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              এটা আর recover করা যাবে না।{" "}
              <span className="font-semibold">
                {deleting?.vendor || "অজানা"}
              </span>{" "}
              · {deleting?.amount_display}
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
                ডিলিট করুন
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Receipt lightbox */}
      <Dialog
        open={!!lightbox}
        onOpenChange={(o) => !o && setLightbox(null)}
      >
        <DialogContent className="max-w-4xl bg-black/90 p-2">
          {lightbox && (
            <img
              src={lightbox}
              alt="receipt"
              className="max-h-[85vh] w-full object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Field({
  label,
  value,
}: {
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex flex-col">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

function EditExpenseForm({
  expense,
  onClose,
}: {
  expense: Expense
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [form, setForm] = React.useState({
    vendor: expense.vendor ?? "",
    amount: String(expense.amount ?? ""),
    date: expense.date,
    category: expense.category,
    payment_method: expense.payment_method,
    subcategory: expense.subcategory ?? "",
    notes: expense.notes ?? "",
  })

  const save = useMutation({
    mutationFn: async () => {
      const r = await api.patch(`/expenses/${expense.id}/`, form)
      return r.data
    },
    onSuccess: () => {
      toast.success("আপডেট হয়েছে ✅")
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["analytics"] })
      qc.invalidateQueries({ queryKey: ["budgets"] })
      qc.invalidateQueries({ queryKey: ["insights"] })
      onClose()
    },
    onError: () => toast.error("আপডেট ব্যর্থ"),
  })

  return (
    <>
      <DialogHeader>
        <DialogTitle>লেনদেন এডিট</DialogTitle>
      </DialogHeader>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Labeled label="ভেন্ডর">
          <Input
            value={form.vendor}
            onChange={(e) =>
              setForm({ ...form, vendor: e.target.value })
            }
          />
        </Labeled>
        <Labeled label="পরিমাণ (৳)">
          <Input
            type="number"
            value={form.amount}
            onChange={(e) =>
              setForm({ ...form, amount: e.target.value })
            }
          />
        </Labeled>
        <Labeled label="তারিখ">
          <Input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </Labeled>
        <Labeled label="ক্যাটেগরি">
          <Select
            value={form.category}
            onValueChange={(v) => setForm({ ...form, category: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_OPTIONS.map((c) => (
                <SelectItem key={c} value={c}>
                  {CATEGORY_EMOJI[c]} {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Labeled>
        <Labeled label="পেমেন্ট">
          <Select
            value={form.payment_method}
            onValueChange={(v) =>
              setForm({ ...form, payment_method: v })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_OPTIONS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Labeled>
        <Labeled label="সাব-ক্যাটেগরি">
          <Input
            value={form.subcategory}
            onChange={(e) =>
              setForm({ ...form, subcategory: e.target.value })
            }
          />
        </Labeled>
        <div className="md:col-span-2">
          <Labeled label="নোট">
            <Textarea
              rows={2}
              value={form.notes}
              onChange={(e) =>
                setForm({ ...form, notes: e.target.value })
              }
            />
          </Labeled>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onClose}>
          বাতিল
        </Button>
        <Button
          onClick={() => save.mutate()}
          disabled={save.isPending || !form.amount}
        >
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          সেভ
        </Button>
      </div>
    </>
  )
}

function Labeled({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </span>
      {children}
    </div>
  )
}
