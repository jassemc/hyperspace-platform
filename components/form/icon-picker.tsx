"use client"

import { useState } from "react"
import { NamedIcon, sameIcon, type IconChoice } from "@/components/named-icon"

/** The drawings to choose one from. Posts `icon`, empty for none. */
export function IconPicker({ icons, saved, hint }: Readonly<{ icons: IconChoice[]; saved?: string | null; hint: string }>) {
  const known = icons.find(({ value }) => sameIcon(value, saved))
  const [picked, setPicked] = useState(known?.value ?? "")
  const options = [...icons, { value: "", label: "No icon" }]
  return (
    <fieldset className="min-w-0">
      <legend className="text-base font-medium">Icon</legend>
      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
        {options.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border px-1 py-2 text-center text-sm leading-tight transition-colors hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:font-semibold has-checked:text-primary-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="icon"
              // What it had stays as it was written, also a name there is no drawing for.
              value={value === (known?.value ?? "") ? (saved ?? "") : value}
              checked={picked === value}
              onChange={() => setPicked(value)}
              className="sr-only"
            />
            <NamedIcon icon={value} className="size-6 shrink-0" />
            {label}
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{hint}</p>
    </fieldset>
  )
}
