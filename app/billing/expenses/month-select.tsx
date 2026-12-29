"use client"

import { useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { monthYear } from "@/app/reports/report-range"
import { NativeSelect } from "@/components/ui/native-select"
import { monthOptions } from "./expense-values"

/** The month of the list. Empty while other dates are chosen, and choosing one takes their place. */
export function MonthSelect({ month, today }: Readonly<{ month: string | null; today: string }>) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const [loading, startTransition] = useTransition()

  const choose = (next: string) => {
    const params = new URLSearchParams(searchParams.toString())
    // This month stays out of the address, so a saved link always opens the month it is.
    if (today.startsWith(next)) params.delete("month")
    else params.set("month", next)
    params.delete("from")
    params.delete("to")
    params.delete("page")
    const query = params.toString()
    startTransition(() => router.replace(query ? `?${query}` : pathname))
  }

  return (
    <NativeSelect
      aria-label="Month"
      aria-busy={loading}
      value={month ?? ""}
      onChange={(event) => choose(event.target.value)}
      className="h-11 rounded-lg font-bold aria-busy:opacity-60 md:text-base"
    >
      {!month && <option value="" disabled>Chosen dates</option>}
      {monthOptions(month, today).map((value) => (
        <option key={value} value={value}>{monthYear(value)}</option>
      ))}
    </NativeSelect>
  )
}
