"use client"

import { useEffect, useState } from "react"
import { MIN_TERM } from "@/components/shell/search"
import { customerSearchAction, type CustomerSearch } from "./customer-search"
import { SearchPicker, type PickerOption } from "./search-picker"

export interface Customer extends PickerOption {
  kind: "member" | "company"
}

/** The customer whose page the form was opened from. */
export function openingCustomer(from: { memberId?: string; companyId?: string; name?: string }): Customer | null {
  if (from.memberId) return { id: from.memberId, kind: "member", title: from.name || "This member", detail: "Member" }
  if (from.companyId) return { id: from.companyId, kind: "company", title: from.name || "This company", detail: "Company" }
  return null
}

const KINDS = {
  both: { label: "Customer", placeholder: "Name of a member or company", plural: "members and companies", add: "New customers are added under Community first." },
  member: { label: "Member", placeholder: "Name of a member", plural: "members", add: "New members are added under Community first." },
  company: { label: "Company", placeholder: "Name of a company", plural: "companies", add: "New companies are added under Community first." },
}

/** One field for members and companies. Posts `memberId` or `companyId`. */
export function CustomerPicker({
  value,
  onChange,
  only,
  hint,
  locked,
}: Readonly<{
  value: Customer | null
  onChange: (customer: Customer | null) => void
  /** Search just one of the two lists. */
  only?: Customer["kind"]
  /** Said while nothing is typed, after how to search. */
  hint?: string
  locked?: string
}>) {
  const kind = KINDS[only ?? "both"]
  const [term, setTerm] = useState("")
  // Kept with the term it answers, so an old answer never shows for a new name.
  const [answer, setAnswer] = useState<{ term: string; result: CustomerSearch | null } | null>(null)
  const wanted = term.trim()
  const searching = wanted.length >= MIN_TERM

  useEffect(() => {
    if (!searching) return
    let cancelled = false
    const timer = setTimeout(() => {
      customerSearchAction(wanted, only)
        .catch(() => null)
        .then((result) => !cancelled && setAnswer({ term: wanted, result }))
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [wanted, searching, only])

  const settled = searching && answer?.term === wanted ? answer : null
  const customers = settled?.result?.customers ?? []

  const message = () => {
    if (!searching) return `Type at least two letters to search ${kind.plural}.${hint ? ` ${hint}` : ""}`
    if (!settled) return "Searching…"
    if (!settled.result || settled.result.failed.length === (only ? 1 : 2)) return "The search did not work. Type the name again to retry."
    if (settled.result.failed.length > 0) return `The ${settled.result.failed[0]} could not be searched, so someone may be missing here.`
    if (customers.length === 0) return `Nobody called “${wanted}”. ${kind.add}`
    return null
  }

  return (
    <>
      {value && <input type="hidden" name={value.kind === "member" ? "memberId" : "companyId"} value={value.id} />}
      <SearchPicker
        label={kind.label}
        placeholder={kind.placeholder}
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
