import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary/10 text-primary",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border text-foreground",
        success:
          "border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
        warning:
          "border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300",
        destructive:
          "border-transparent bg-destructive/15 text-destructive",
        bkash: "border-transparent bg-pink-500/15 text-pink-600 dark:text-pink-300",
        nagad: "border-transparent bg-orange-500/15 text-orange-600 dark:text-orange-300",
        rocket: "border-transparent bg-purple-500/15 text-purple-600 dark:text-purple-300",
        cash: "border-transparent bg-zinc-500/15 text-zinc-700 dark:text-zinc-300",
        card: "border-transparent bg-blue-500/15 text-blue-600 dark:text-blue-300",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
