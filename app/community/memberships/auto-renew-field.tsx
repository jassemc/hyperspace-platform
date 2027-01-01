"use client"

import { CheckField } from "@/components/form/fields"

/** Whether it renews without a click. Posts "false" too: left out, the API ticks a new one. */
export function AutoRenewField({
  value,
  saved,
  onChange,
}: Readonly<{
  value: boolean
  /** What an edited membership has. Unchanged it is not posted, so an old form undoes nobody's choice. */
  saved?: boolean
  onChange: (value: boolean) => void
}>) {
  return (
    <div>
      {value !== saved && <input type="hidden" name="autoRenew" value={String(value)} />}
      <CheckField checked={value} onChange={(event) => onChange(event.target.checked)} aria-describedby="auto-renew-hint">
        Renew automatically
      </CheckField>
      <p id="auto-renew-hint" className="text-sm text-muted-foreground">
        {value
          ? "When the next period is due, its fee and credits are added and a draft invoice is prepared for you to check."
          : "It does not end. When the next period is due, it waits on Today until you press Renew."}
      </p>
    </div>
  )
}

/** The choice as a line of the summary. */
export const autoRenewFact = (value: boolean) => ({ label: "Renewal", value: value ? "Automatic" : "By hand" })
