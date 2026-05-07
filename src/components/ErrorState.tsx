import { AlertTriangle, RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"

export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div className="text-muted-foreground flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-4 text-center text-sm">
      <AlertTriangle className="h-4 w-4 text-amber-500" />
      <p>{message}</p>
      {onRetry ? (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RotateCcw className="h-3.5 w-3.5" />
          Retry
        </Button>
      ) : null}
    </div>
  )
}
