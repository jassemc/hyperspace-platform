"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTransition } from "react"
import { CalendarDays, Table2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Table is the default, so `view` is absent for it — the same
 * defaults-stay-out-of-the-URL rule the table's pagination follows
 * (data-table.tsx:218). Both views read the same params, so filters
 * survive the switch.
 */
export function ViewToggle() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  const view = searchParams.get("view") === "calendar" ? "calendar" : "table"

  const select = (next: "table" | "calendar") => {
    if (next === view) return
    const params = new URLSearchParams(searchParams.toString())
    if (next === "calendar") {
      params.set("view", "calendar")
    } else {
      params.delete("view")
    }
    // Neither the page nor the open booking belongs to the other view.
    params.delete("page")
    params.delete("booking")
    const query = params.toString()
    startTransition(() => router.replace(query ? `?${query}` : pathname))
  }

  return (
    <div
      className="inline-flex h-11 items-center rounded-lg border border-input p-1"
      role="group"
      aria-label="View"
    >
      {(
        [
          { value: "table", label: "Table", Icon: Table2 },
          { value: "calendar", label: "Calendar", Icon: CalendarDays },
        ] as const
      ).map(({ value, label, Icon }) => (
        <Button
          key={value}
          type="button"
          size="sm"
          variant="ghost"
          disabled={isPending}
          title={label}
          aria-pressed={view === value}
          onClick={() => select(value)}
          className={cn(
            "h-full gap-2 rounded-md px-3 text-base font-bold",
            view === value && "bg-accent text-accent-foreground"
          )}
        >
          <Icon className="h-4 w-4" />
          {/* Only the icons where the words would push the filters to a line of their own. */}
          <span className="sm:max-[1400px]:sr-only">{label}</span>
        </Button>
      ))}
    </div>
  )
}
