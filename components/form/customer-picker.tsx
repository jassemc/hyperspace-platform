"use client"

import { useEffect, useState } from "react"
import { MIN_TERM } from "@/components/shell/search"
import { customerSearchAction, type CustomerSearch } from "./customer-search"
import { SearchPicker, type PickerOption } from "./search-picker"

export interface Customer extends PickerOption {
  kind: "member" | "company"
}

/** One field for members and companies. Posts `memberId` or `companyId`. */
export function CustomerPicker({
  value,
  onChange,
  locked,
}: Readonly<{ value: Customer | null; onChange: (customer: Customer | null) => void; locked?: string }>) {
  const [term, setTerm] = useState("")
  // Kept with the term it answers, so an old answer never shows for a new name.
  const [answer, setAnswer] = useState<{ term: string; result: CustomerSearch | null } | null>(null)
  const wanted = term.trim()
  const searching = wanted.length >= MIN_TERM

  useEffect(() => {
    if (!searching) return
    let cancelled = false
    const timer = setTimeout(() => {
      customerSearchAction(wanted)
        .catch(() => null)
        .then((result) => !cancelled && setAnswer({ term: wanted, result }))
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [wanted, searching])

  const settled = searching && answer?.term === wanted ? answer : null
  const customers = settled?.result?.customers ?? []

  const message = () => {
    if (!searching) return "Type at least two letters to search members and companies."
    if (!settled) return "Searching…"
    if (!settled.result || settled.result.failed.length === 2) return "The search did not work. Type the name again to retry."
    if (settled.result.failed.length > 0) return `The ${settled.result.failed[0]} could not be searched, so someone may be missing here.`
    if (customers.length === 0) return `Nobody called “${wanted}”. New customers are added under Community first.`
    return null
  }

  return (
    <>
      {value && <input type="hidden" name={value.kind === "member" ? "memberId" : "companyId"} value={value.id} />}
      <SearchPicker
        label="Customer"
        placeholder="Name of a member or company"
        chosen={value}
        onChoose={(option) => {
          setTerm("")
          onChange(customers.find(({ id }) => id === option.id) ?? null)
        }}
        onClear={() => onChange(null)}
        term={term}
        onTermChange={setTerm}
        options={customers}
        message={message()}
        locked={locked}
      />
    </>
  )
}
