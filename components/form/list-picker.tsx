"use client"

import { useState } from "react"
import { SearchPicker, type PickerOption } from "./search-picker"

/** Choose one from a list that is already here, by typing part of its name. Posts its id under `name`. */
export function ListPicker({
  label,
  placeholder,
  name,
  options,
  failed,
  empty,
  value,
  onChange,
  locked,
  hint,
  about,
}: Readonly<{
  label: string
  placeholder: string
  name: string
  /** Null while they load. */
  options: PickerOption[] | null
  failed: boolean
  /** Said when there is nothing to choose. */
  empty: string
  value: PickerOption | null
  onChange: (option: PickerOption | null) => void
  locked?: string
  hint?: string
  /** Said above the list while nothing is chosen. */
  about?: string
}>) {
  const [term, setTerm] = useState("")
  const wanted = term.trim().toLowerCase()
  const found = (options ?? []).filter(({ title, detail }) => `${title} ${detail}`.toLowerCase().includes(wanted))
  const message = () => {
    if (failed) return "This list could not be loaded. Close the form and open it again."
    if (options === null) return "Loading…"
    if (options.length === 0) return empty
    return found.length === 0 ? `Nothing called “${term.trim()}”.` : null
  }

  return (
    <div className="min-w-0">
      <input type="hidden" name={name} value={value?.id ?? ""} />
      <SearchPicker
        label={label}
        placeholder={placeholder}
        chosen={value}
        onChoose={(option) => {
          setTerm("")
          onChange(option)
        }}
        onClear={() => onChange(null)}
        term={term}
        onTermChange={setTerm}
        options={found}
        message={message()}
        locked={locked}
        about={about}
      />
      {hint && <p className="mt-1.5 text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}
