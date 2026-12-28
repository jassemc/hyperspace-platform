"use client"

import { useState } from "react"
import type { LucideIcon } from "lucide-react"
import { matches } from "@/components/setup/find"
import { FindField, FormSection, listMessage, SHORT } from "./form-section"
import { TagButton } from "./tag-button"

export interface Tag {
  id: string
  name: string
  icon?: string | null
  /** After the name, e.g. what it costs. */
  detail?: string
}

/** Things to have or not, as the tags of the booking page. One click puts a tag on or takes it off. */
export function TagList({
  title,
  hint,
  findLabel,
  empty,
  name: field,
  mark,
  tags,
  loading,
  failed,
  keeps,
  picked,
  onChange,
}: Readonly<{
  title: string
  hint: string
  findLabel: string
  /** Said when there is nothing to choose. */
  empty: string
  /** Posts the chosen ones under this name. */
  name?: string
  /** One drawing for every tag, when they have none of their own. */
  mark?: LucideIcon
  tags: Tag[]
  loading: boolean
  failed: boolean
  /** Some were chosen before, and stay on offer when the list could not be loaded. */
  keeps: boolean
  picked: string[]
  onChange: (picked: string[]) => void
}>) {
  const [typed, setTyped] = useState("")
  const all = tags.toSorted((a, b) => a.name.localeCompare(b.name))
  const found = all.filter(({ name, detail }) => matches(`${name} ${detail ?? ""}`, typed))
  const toggle = (id: string) => onChange(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id])

  return (
    <FormSection
      title={title}
      hint={hint}
      failed={failed}
      message={listMessage({ failed, loading, empty: all.length === 0 && empty, keeps })}
    >
      {field && all.filter(({ id }) => picked.includes(id)).map(({ id }) => <input key={id} type="hidden" name={field} value={id} />)}
      {all.length > SHORT && (
        <FindField
          label={findLabel}
          value={typed}
          onChange={setTyped}
          onEnter={() => {
            if (!found[0]) return
            toggle(found[0].id)
            setTyped("")
          }}
        />
      )}
      {all.length > 0 && found.length === 0 && <p role="status" className="mt-3 text-sm text-muted-foreground">Nothing matches your search.</p>}
      <ul className="mt-4 flex flex-wrap gap-2">
        {found.map(({ id, name, icon, detail }) => (
          <li key={id}>
            <TagButton name={name} icon={icon} mark={mark} detail={detail} on={picked.includes(id)} onToggle={() => toggle(id)} />
          </li>
        ))}
      </ul>
    </FormSection>
  )
}
