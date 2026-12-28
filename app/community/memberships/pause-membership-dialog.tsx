"use client"

import { useState } from "react"
import { DayField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock } from "@/components/form/summary"
import { businessToday, nextDay } from "@/lib/format"
import type { PauseFields } from "./use-membership-mutations"

/** Mount it only while open, so an earlier pause's answers never come back. */
export function PauseMembershipDialog({
  onOpenChange,
  pending,
  onConfirm,
}: Readonly<{
  onOpenChange: (open: boolean) => void
  pending: boolean
  onConfirm: (fields: PauseFields) => void
}>) {
  const [startsAt, setStartsAt] = useState(() => businessToday())
  const [endsAt, setEndsAt] = useState("")
  const [reason, setReason] = useState("")

  return (
    <FormDialog
      small
      title="Pause this membership?"
      description="Nothing is charged for the time it is paused."
      onClose={() => onOpenChange(false)}
      onSubmit={() => onConfirm({ startsAt, endsAt, reason })}
      aside={
        <SaveBlock
          label="Pause membership"
          pending={pending}
          pendingLabel="Pausing…"
          missing={chooseFirst([!startsAt && "when it starts"])}
          error={null}
        />
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <DayField
          label="Pause starts"
          name="startsAt"
          value={startsAt}
          onChange={(day) => {
            setStartsAt(day)
            if (endsAt && endsAt <= day) setEndsAt("")
          }}
        />
        <DayField
          label="Runs again on"
          hint="Leave it empty to pause until someone resumes it."
          name="endsAt"
          value={endsAt}
          onChange={setEndsAt}
          min={startsAt && nextDay(startsAt)}
          placeholder="Not known yet"
          clearable
        />
      </div>
      <TextField name="reason" label="Why" hint="Only staff see this." value={reason} onChange={(event) => setReason(event.target.value)} />
    </FormDialog>
  )
}
