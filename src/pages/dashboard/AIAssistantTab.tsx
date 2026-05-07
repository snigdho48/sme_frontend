import * as React from "react"
import { Send, Square } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

import { askExpense, streamAsk } from "@/lib/api"

type ChatMessage = { role: "user" | "ai"; text: string; streaming?: boolean }

const SUGGESTIONS = [
  "এই মাসে কত খরচ হলো?",
  "সবচেয়ে বেশি কোথায় খরচ?",
  "bKash-এ কত গেল?",
  "গত সপ্তাহের রিপোর্ট",
  "compare this month vs last month",
]

export default function AIAssistantTab() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      role: "ai",
      text:
        "👋 হ্যালো! আমি আপনার AI খরচ-সহকারী। যেকোনো ভাষায় (বাংলা/English) প্রশ্ন করুন — আমি আপনার expense data থেকে answer দেবো।",
    },
  ])
  const [input, setInput] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const scrollerRef = React.useRef<HTMLDivElement>(null)
  const abortRef = React.useRef<AbortController | null>(null)

  React.useEffect(() => {
    scrollerRef.current?.scrollTo({
      top: scrollerRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [messages, pending])

  const send = async (raw: string) => {
    const q = raw.trim()
    if (!q || pending) return
    setInput("")
    setPending(true)

    // Push the user bubble + an empty AI bubble we'll fill as tokens arrive.
    setMessages((m) => [
      ...m,
      { role: "user", text: q },
      { role: "ai", text: "", streaming: true },
    ])

    const ac = new AbortController()
    abortRef.current = ac
    try {
      let acc = ""
      for await (const chunk of streamAsk(q, ac.signal)) {
        acc += chunk
        // Update only the last (in-flight) AI bubble. We mutate by
        // index rather than ID to keep render simple.
        setMessages((m) => {
          const next = m.slice()
          const last = next[next.length - 1]
          if (last?.role === "ai") {
            next[next.length - 1] = { ...last, text: acc }
          }
          return next
        })
      }
      setMessages((m) => {
        const next = m.slice()
        const last = next[next.length - 1]
        if (last?.role === "ai") {
          next[next.length - 1] = { ...last, streaming: false }
        }
        return next
      })
    } catch (err) {
      const aborted = (err as { name?: string })?.name === "AbortError"
      const lastText = messages[messages.length - 1]?.text ?? ""
      if (!aborted) {
        try {
          const fallback = await askExpense(q)
          setMessages((m) => {
            const next = m.slice()
            const last = next[next.length - 1]
            if (last?.role === "ai") {
              next[next.length - 1] = {
                ...last,
                streaming: false,
                text: fallback || "❌ দুঃখিত — উত্তর তৈরি করতে পারিনি।",
              }
            }
            return next
          })
          toast.message("লাইভ স্ট্রিম ভেঙেছে, fallback উত্তর দেখানো হয়েছে।")
          return
        } catch {
          // fall through to generic error state below
        }
      }
      setMessages((m) => {
        const next = m.slice()
        const last = next[next.length - 1]
        if (last?.role === "ai") {
          next[next.length - 1] = {
            ...last,
            streaming: false,
            text: aborted
              ? (last.text || lastText) + " ⏹️"
              : "❌ দুঃখিত — উত্তর তৈরি করতে পারিনি।",
          }
        }
        return next
      })
      if (!aborted) {
        const status = (err as { status?: number; message?: string })
          ?.message
        if (status?.includes("429")) toast.error("একটু থামুন — rate limit hit")
      }
    } finally {
      abortRef.current = null
      setPending(false)
    }
  }

  const stop = () => {
    abortRef.current?.abort()
  }

  return (
    <Card className="flex h-[calc(100vh-12rem)] min-h-[500px] flex-col p-0">
      <div
        ref={scrollerRef}
        className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[#0b141a]/5 p-4 dark:bg-[#0b141a]/40"
      >
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                m.role === "user"
                  ? "rounded-br-sm bg-emerald-500 text-white"
                  : "bg-background rounded-bl-sm border"
              }`}
            >
              {m.text || (m.streaming ? <TypingDots /> : null)}
              {m.streaming && m.text ? (
                <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-current" />
              ) : null}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-background flex flex-col gap-2 border-t p-3">
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              disabled={pending}
              className="border-border hover:border-primary hover:bg-muted rounded-full border px-3 py-1 text-xs transition disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="কিছু জিজ্ঞেস করুন... (e.g. last month কত খরচ?)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send(input)
            }}
            disabled={pending}
          />
          {pending ? (
            <Button onClick={stop} size="icon-lg" variant="destructive">
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={() => send(input)}
              disabled={!input.trim()}
              size="icon-lg"
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:0ms]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:120ms]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:240ms]" />
    </span>
  )
}
