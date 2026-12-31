"use client"

import { useEffect, useState } from "react"
import { MIN_TERM } from "@/components/shell/search"
import { customerSearchAction, type CustomerSearch } from "./customer-search"
import { type NewPerson, personFrom } from "./new-person"
import { NewPersonFields } from "./new-person-fields"
import { SearchPicker, type PickerOption } from "./search-picker"

export interface Customer extends PickerOption {
  kind: "member" | "company" | "new"
  /** Set for `new`: they are saved together with the form. */
  person?: NewPerson
}

const NEW = "new"

function newCustomer(person: NewPerson): Customer {
  return { id: NEW, kind: "new", title: person.fullName.trim() || "New person", detail: "New person", person }
}

/** The customer whose page the form was opened from. */
export function openingCustomer(from: { memberId?: string; companyId?: string; name?: string }): Customer | null {
  if (from.memberId) return { id: from.memberId, kind: "member", title: from.name || "This person", detail: "Person" }
  if (from.companyId) return { id: from.companyId, kind: "company", title: from.name || "This company", detail: "Company" }
  return null
}

const KINDS = {
  person: { label: "Person", placeholder: "Name, phone or email", plural: "people", add: "" },
  both: { label: "Customer", placeholder: "Name of a person or company", plural: "people and companies", add: "New customers are added under Community first." },
  member: { label: "Person", placeholder: "Name of a person", plural: "people", add: "New people are added under Community first." },
  company: { label: "Company", placeholder: "Name of a company", plural: "companies", add: "New companies are added under Community first." },
}

/**
 * One field for members and companies. Posts `memberId` or `companyId`, or
 * with `addNew` the fields that `postedPerson` reads.
 */
export function CustomerPicker({
  value,
  onChange,
  only,
  addNew = false,
  askSegment,
  hint,
  locked,
}: Readonly<{
  value: Customer | null
  onChange: (customer: Customer | null) => void
  /** Search just one of the two lists. */
  only?: "member" | "company"
  /** Someone who is not found can be added on the spot. */
  addNew?: boolean
  /** Also asks what a new person does: it decides the document the form starts on. */
  askSegment?: boolean
  /** Said while nothing is typed, after how to search. */
  hint?: string
  locked?: string
}>) {
  const kind = KINDS[addNew && only === "member" ? "person" : (only ?? "both")]
  const [term, setTerm] = useState("")
  // Set once the fields of a new person gave way to the search again.
  const [cameBack, setCameBack] = useState(false)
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

  // Not while people could not be searched: they may be on record.
  const offerNew = addNew && settled?.result && !settled.result.failed.includes("people")
  const options: PickerOption[] = offerNew ? [...customers, { id: NEW, title: `Add “${wanted}” as a new person`, detail: "" }] : customers

  const message = () => {
    if (!searching) return `Type at least two letters to search ${kind.plural}.${hint ? ` ${hint}` : ""}`
    if (!settled) return "Searching…"
    if (!settled.result || settled.result.failed.length === (only ? 1 : 2)) return "The search did not work. Type the name again to retry."
    if (settled.result.failed.length > 0) return `The ${settled.result.failed[0]} could not be searched, so someone may be missing here.`
    if (customers.length === 0) return addNew ? `Nobody found for “${wanted}”. Add them here.` : `Nobody called “${wanted}”. ${kind.add}`
    return null
  }

  if (value?.person) {
    return (
      <NewPersonFields
        label={kind.label}
        person={value.person}
        askSegment={askSegment}
        onChange={(person) => onChange(newCustomer(person))}
        onChoose={(customer) => {
          setCameBack(true)
          setTerm("")
          onChange(customer)
        }}
        onBack={() => {
          setCameBack(true)
          onChange(null)
        }}
      />
    )
  }

  return (
    <>
      {value && <input type="hidden" name={value.kind === "member" ? "memberId" : "companyId"} value={value.id} />}
      <SearchPicker
        label={kind.label}
        placeholder={kind.placeholder}
        chosen={value}
        onChoose={(option) => {
          if (option.id === NEW) return onChange(newCustomer(personFrom(wanted)))
          setTerm("")
          onChange(customers.find(({ id }) => id === option.id) ?? null)
        }}
        onClear={() => onChange(null)}
        term={term}
        onTermChange={setTerm}
        options={options}
        message={message()}
        locked={locked}
        takeFocus={cameBack}
      />
    </>
  )
}
