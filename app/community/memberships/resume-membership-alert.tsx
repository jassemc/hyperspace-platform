"use client"

import { useState } from "react"
import { DayField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import type { ResumeFields } from "./use-membership-mutations"

/** Mount it only while open. The one thing to ask is when it runs again. */
export function ResumeMembershipAlert({
  onOpenChange,
  label,
  pending,
  onConfirm,
}: Readonly<{
  onOpenChange: (open: boolean) => void
  label: string
  pending: boolean
  onConfirm: (fields: ResumeFields) => void
}>) {
  const [endsAt, setEndsAt] = useState("")

  return (
    <FormDialog
      small
      title="Resume this membership?"
      description={`${label} is charged again from then on.`}
      onClose={() => onOpenChange(false)}
      onSubmit={() => onConfirm({ endsAt: endsAt || undefined })}
      aside={<SaveBlock label="Resume membership" pending={pending} pendingLabel="Resuming…" error={null} />}
    >
      <DayField
        label="Runs again on"
        hint="Leave it empty to run from today."
        name="endsAt"
        value={endsAt}
        onChange={setEndsAt}
        placeholder="Today"
        clearable
        className="sm:max-w-xs"
      />
    </FormDialog>
  )
}
