export function formatBDT(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "৳0"
  const n = typeof value === "string" ? Number(value) : value
  if (!Number.isFinite(n)) return "৳0"
  return `৳${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
}

export function formatCompactBDT(value: number): string {
  if (!Number.isFinite(value)) return "৳0"
  if (Math.abs(value) >= 1e7) return `৳${(value / 1e7).toFixed(1)}Cr`
  if (Math.abs(value) >= 1e5) return `৳${(value / 1e5).toFixed(1)}L`
  if (Math.abs(value) >= 1e3) return `৳${(value / 1e3).toFixed(1)}k`
  return `৳${Math.round(value)}`
}

const BANGLA_MONTHS = [
  "জানু",
  "ফেব",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগ",
  "সেপ",
  "অক্টো",
  "নভে",
  "ডিসে",
]

export function formatBanglaShortDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getDate()} ${BANGLA_MONTHS[d.getMonth()]}`
}

export const CATEGORY_EMOJI: Record<string, string> = {
  food: "🍽️",
  transport: "🚗",
  utilities: "💡",
  medical: "💊",
  education: "📚",
  shopping: "🛍️",
  salary: "💼",
  rent: "🏠",
  entertainment: "🎬",
  office: "🖇️",
  inventory: "📦",
  other: "🧾",
}

export const CATEGORY_COLORS: Record<string, string> = {
  food: "#f97316",
  transport: "#3b82f6",
  utilities: "#eab308",
  medical: "#ef4444",
  education: "#8b5cf6",
  shopping: "#ec4899",
  salary: "#10b981",
  rent: "#0ea5e9",
  entertainment: "#a855f7",
  office: "#64748b",
  inventory: "#f59e0b",
  other: "#6b7280",
}

export const PAYMENT_BADGE: Record<
  string,
  "bkash" | "nagad" | "rocket" | "cash" | "card" | "secondary"
> = {
  bkash: "bkash",
  nagad: "nagad",
  rocket: "rocket",
  cash: "cash",
  card: "card",
  bank_transfer: "secondary",
}

export const CATEGORY_OPTIONS = [
  "food",
  "transport",
  "utilities",
  "medical",
  "education",
  "shopping",
  "salary",
  "rent",
  "entertainment",
  "office",
  "inventory",
  "other",
] as const

export const PAYMENT_OPTIONS = [
  "cash",
  "bkash",
  "nagad",
  "rocket",
  "card",
  "bank_transfer",
] as const

export type CategoryOption = (typeof CATEGORY_OPTIONS)[number]
export type PaymentOption = (typeof PAYMENT_OPTIONS)[number]
