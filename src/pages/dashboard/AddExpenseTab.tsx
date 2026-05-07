import * as React from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  Camera,
  Check,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

import { api, type Expense } from "@/lib/api"
import {
  CATEGORY_EMOJI,
  CATEGORY_OPTIONS,
  PAYMENT_OPTIONS,
} from "@/lib/format"

const MAX_UPLOAD = 10 * 1024 * 1024

export default function AddExpenseTab() {
  const [mode, setMode] = React.useState<"scan" | "manual">("scan")
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Button
          size="lg"
          variant={mode === "scan" ? "default" : "outline"}
          onClick={() => setMode("scan")}
        >
          <Camera className="h-4 w-4" /> Scan Receipt
        </Button>
        <Button
          size="lg"
          variant={mode === "manual" ? "default" : "outline"}
          onClick={() => setMode("manual")}
        >
          ✍️ Manual Entry
        </Button>
      </div>
      {mode === "scan" ? <ScanReceipt /> : <ManualEntry />}
    </div>
  )
}

function ScanReceipt() {
  const qc = useQueryClient()
  const [draft, setDraft] = React.useState<Expense | null>(null)
  const [progress, setProgress] = React.useState(0)
  const [preview, setPreview] = React.useState<string | null>(null)

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData()
      fd.append("image", file)
      setProgress(15)
      const r = await api.post<Expense>("/expenses/upload_receipt/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (ev) => {
          if (ev.total) setProgress(Math.round((ev.loaded / ev.total) * 70))
        },
      })
      setProgress(95)
      return r.data
    },
    onSuccess: (data) => {
      setDraft(data)
      setProgress(100)
      toast.success("AI extracted ✨ — confirm করুন")
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["analytics"] })
      qc.invalidateQueries({ queryKey: ["budgets"] })
      qc.invalidateQueries({ queryKey: ["insights"] })
    },
    onError: () => toast.error("AI বিশ্লেষণ ব্যর্থ — পরে আবার চেষ্টা করুন"),
    onSettled: () => {
      setTimeout(() => setProgress(0), 800)
    },
  })

  const onFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    if (file.size > MAX_UPLOAD) {
      toast.error("ফাইল সাইজ 10 MB-র বেশি হয়ে গেছে")
      return
    }
    setPreview(URL.createObjectURL(file))
    upload.mutate(file)
  }

  return (
    <Card>
      <CardContent>
        <label
          className="border-border hover:border-primary group relative flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed p-10 transition"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            onFiles(e.dataTransfer.files)
          }}
        >
          {preview ? (
            <img
              src={preview}
              alt="preview"
              className="max-h-56 rounded-md object-contain"
            />
          ) : (
            <Upload className="text-muted-foreground group-hover:text-primary h-8 w-8" />
          )}
          <div className="text-center">
            <div className="font-semibold">
              রসিদের ছবি drop করুন বা click করুন
            </div>
            <div className="text-muted-foreground text-xs">
              JPG / PNG / HEIC · সর্বোচ্চ 10 MB
            </div>
          </div>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => onFiles(e.target.files)}
          />
        </label>

        {upload.isPending && (
          <div className="mt-4 flex flex-col gap-2">
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" /> AI বিশ্লেষণ করছে...
            </div>
            <Progress value={progress} />
          </div>
        )}

        {draft && (
          <DraftEditor
            initial={draft}
            onClose={() => {
              setDraft(null)
              setPreview(null)
            }}
          />
        )}
      </CardContent>
    </Card>
  )
}

function DraftEditor({
  initial,
  onClose,
}: {
  initial: Expense
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [form, setForm] = React.useState({
    vendor: initial.vendor ?? "",
    amount: String(initial.amount ?? ""),
    date: initial.date,
    category: initial.category,
    payment_method: initial.payment_method,
    notes: initial.notes ?? "",
  })

  const save = useMutation({
    mutationFn: async () => {
      const r = await api.patch(`/expenses/${initial.id}/`, form)
      return r.data
    },
    onSuccess: () => {
      toast.success("সংরক্ষিত ✅")
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["analytics"] })
      qc.invalidateQueries({ queryKey: ["budgets"] })
      qc.invalidateQueries({ queryKey: ["insights"] })
      onClose()
    },
    onError: () => toast.error("সেভ ব্যর্থ"),
  })

  return (
    <div className="bg-muted/30 mt-5 flex flex-col gap-3 rounded-2xl border p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
          <Sparkles className="h-4 w-4" />
          AI extracted — confirm করুন
        </div>
        {initial.ai_confidence ? (
          <span className="text-muted-foreground text-xs">
            confidence {(initial.ai_confidence * 100).toFixed(0)}%
          </span>
        ) : null}
      </div>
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
        <Labeled label="নোট">
          <Input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Labeled>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          বাতিল
        </Button>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          Confirm & Save
        </Button>
      </div>
    </div>
  )
}

function ManualEntry() {
  const qc = useQueryClient()
  const today = new Date().toISOString().slice(0, 10)
  const initial = {
    vendor: "",
    amount: "",
    date: today,
    category: "other",
    payment_method: "cash",
    notes: "",
    currency: "BDT",
    subcategory: "",
    input_type: "text",
  }
  const [form, setForm] = React.useState(initial)
  const create = useMutation({
    mutationFn: async () => {
      const r = await api.post("/expenses/", form)
      return r.data
    },
    onSuccess: () => {
      toast.success("সংরক্ষিত ✅")
      setForm({ ...initial })
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["analytics"] })
      qc.invalidateQueries({ queryKey: ["budgets"] })
      qc.invalidateQueries({ queryKey: ["insights"] })
    },
    onError: () => toast.error("সেভ ব্যর্থ"),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>📝 হাতে এন্ট্রি</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Labeled label="ভেন্ডর">
            <Input
              placeholder="যেমন: Shwapno"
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
        <div className="mt-4 flex justify-end">
          <Button
            onClick={() => create.mutate()}
            disabled={create.isPending || !form.amount}
          >
            {create.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            সংরক্ষণ করুন
          </Button>
        </div>
      </CardContent>
    </Card>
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
