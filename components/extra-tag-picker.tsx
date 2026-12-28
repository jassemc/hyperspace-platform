"use client"

import { TagButton } from "@/components/form/tag-button"
import { formatHt } from "@/lib/format"

export interface ExtraTagOption {
  id: string
  name: string
  /** Left out when it is not known any more. */
  priceHt?: number
  amenityIcon?: string | null
}

/** The extras on offer, as tags. With a `name`, the chosen ones are posted under it. */
export function ExtraTagPicker({
  extras,
  value,
  onChange,
  name,
}: Readonly<{
  extras: ExtraTagOption[]
  value: string[]
  onChange: (next: string[]) => void
  name?: string
}>) {
  return (
    <div className="flex flex-wrap gap-2">
      {extras.map(({ id, name: label, priceHt, amenityIcon }) => {
        const on = value.includes(id)
        return (
          <TagButton
            key={id}
            name={label}
            icon={amenityIcon}
            detail={priceHt === undefined ? undefined : formatHt(priceHt)}
            on={on}
            onToggle={() => onChange(on ? value.filter((other) => other !== id) : [...value, id])}
          />
        )
      })}
      {/* Only ids the current list offers: a selection made under a previous
          resource must not be posted once that resource is swapped out. */}
      {name && extras.filter(({ id }) => value.includes(id)).map(({ id }) => <input key={id} type="hidden" name={name} value={id} />)}
    </div>
  )
}
