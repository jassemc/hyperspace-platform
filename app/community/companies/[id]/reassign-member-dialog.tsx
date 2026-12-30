"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CustomerPicker, type Customer } from "@/components/form/customer-picker"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { ActionState } from "@/lib/action-state"
import type { MemberDto } from "@/lib/service/HsService"
import { reassignMemberAction } from "./actions"

interface ReassignMemberDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: MemberDto
  currentCompanyId: string
  /** Take the member out of the company, instead of moving them to another. */
  detach: boolean
  onDone: () => void
}

export function ReassignMemberDialog(props: Readonly<ReassignMemberDialogProps>) {
  return props.open ? <ReassignForm {...props} /> : null
}

function ReassignForm({ onOpenChange, member, currentCompanyId, detach, onDone }: Readonly<ReassignMemberDialogProps>) {
  const router = useRouter()
  const [company, setCompany] = useState<Customer | null>(null)
  const { save, pending, error } = useFormSave<ActionState>({
    action: reassignMemberAction,
    done: detach ? "Person taken out of the company" : "Person moved",
    fallback: "The person could not be moved.",
    onClose: () => {
      router.refresh()
      onDone()
    },
  })
  const same = company?.id === currentCompanyId

  return (
    <FormDialog
      small
      title={detach ? `Take ${member.fullName} out of the company?` : `Move ${member.fullName} to another company`}
      onClose={() => onOpenChange(false)}
      onSubmit={(data) => {
        if (company) data.set("targetCompanyId", company.id)
        save(data)
      }}
      aside={
        <SaveBlock
          label={detach ? "Take out" : "Move person"}
          pending={pending}
          missing={same ? "They already belong to this company." : chooseFirst([!detach && !company && "a company"])}
          error={error}
        />
      }
    >
      <input type="hidden" name="memberId" value={member.id} />
      <input type="hidden" name="currentCompanyId" value={currentCompanyId} />
      {detach ? (
        <p>
          <input type="hidden" name="detach" value="on" />
          They stay on record, without a company. Nothing else about them changes.
        </p>
      ) : (
        <CustomerPicker only="company" value={company} onChange={setCompany} />
      )}
    </FormDialog>
  )
}
