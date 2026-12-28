"use client"

import { useState } from "react"
import { Choices } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import type { MemberDto, MemberStatusUpdate } from "@/lib/service/HsService"
import { MEMBER_STATUS_OVERRIDE_OPTIONS } from "./member-status"

interface StatusDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: MemberDto
  pending: boolean
  onApply: (choice: MemberStatusUpdate) => void
}

export function StatusDialog(props: Readonly<StatusDialogProps>) {
  return props.open ? <StatusForm {...props} /> : null
}

function StatusForm({ onOpenChange, member, pending, onApply }: Readonly<StatusDialogProps>) {
  // No override means the status is derived; "auto" is how the API says that.
  const [choice, setChoice] = useState<MemberStatusUpdate>(member.statusOverride ?? "auto")

  return (
    <FormDialog
      small
      title={`Status of ${member.fullName}`}
      onClose={() => onOpenChange(false)}
      onSubmit={() => onApply(choice)}
      aside={<SaveBlock label="Save changes" pending={pending} error={null} />}
    >
      <Choices
        label="Status"
        name="memberStatus"
        value={choice}
        onChange={setChoice}
        options={MEMBER_STATUS_OVERRIDE_OPTIONS.map(({ value, label, hint }) => ({ value, label, detail: hint }))}
      />
    </FormDialog>
  )
}
