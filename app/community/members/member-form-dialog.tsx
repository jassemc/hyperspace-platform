"use client"

import { useState } from "react"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { CheckField, Field, MoreFields, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { ActionState } from "@/lib/action-state"
import type { MemberDto, MemberSegment } from "@/lib/service/HsService"
import { createMemberAction, updateMemberAction } from "./actions"

const SEGMENT_OPTIONS: { value: MemberSegment; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "freelancer", label: "Freelancer" },
  { value: "remote_employee", label: "Remote employee" },
  { value: "entrepreneur", label: "Entrepreneur" },
  { value: "company_team", label: "Company team" },
  { value: "visiting_professional", label: "Visiting professional" },
  { value: "other", label: "Other" },
]

const PROBLEMS: Record<string, string> = {
  member_company_role_requires_company: "Only someone with a company can get its invoices or be its contact. Choose the company first.",
  company_not_found: "That company no longer exists. Choose another one.",
  member_not_found: "This member no longer exists.",
}

interface MemberFormDialogProps {
  isOpen: boolean
  onClose: () => void
  editingMember?: MemberDto | null
}

/** Mount it only while open: it starts from its props once. */
export function MemberFormDialog(props: Readonly<MemberFormDialogProps>) {
  return props.isOpen ? <MemberForm key={props.editingMember?.id ?? "new"} {...props} /> : null
}

function MemberForm({ onClose, editingMember: member }: Readonly<MemberFormDialogProps>) {
  const [company, setCompany] = useState(() =>
    openingCustomer({ companyId: member?.companyId ?? undefined, name: member?.company?.name })
  )
  const { save, pending, error } = useFormSave<ActionState>({
    action: member ? updateMemberAction : createMemberAction,
    done: member ? "Member saved" : "Member added",
    problems: PROBLEMS,
    fallback: "The member could not be saved.",
    onClose,
  })

  return (
    <FormDialog
      small
      title={member ? "Edit member" : "New member"}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label={member ? "Save changes" : "Add member"} pending={pending} error={error} />}
    >
      {member && (
        <>
          <input type="hidden" name="id" value={member.id} />
          <input type="hidden" name="previousCompanyId" value={member.companyId ?? ""} />
        </>
      )}
      <TextField name="fullName" label="Full name" defaultValue={member?.fullName ?? ""} required autoComplete="off" data-autofocus />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="phone" label="Phone" type="tel" placeholder="+216 22 123 456" defaultValue={member?.phone ?? ""} autoComplete="off" />
        <TextField name="email" label="Email" type="email" defaultValue={member?.email ?? ""} autoComplete="off" />
      </div>

      <div>
        <CustomerPicker only="company" value={company} onChange={setCompany} hint="Leave it empty for someone on their own." />
        {/* The API refuses both roles for someone without a company. */}
        {company && (
          <div className="mt-2">
            <CheckField name="isBillingPerson" defaultChecked={member?.isBillingPerson}>Gets the company’s invoices</CheckField>
            <CheckField name="isContactPerson" defaultChecked={member?.isContactPerson}>Is the company’s contact person</CheckField>
          </div>
        )}
      </div>

      <MoreFields label="Occupation, tags and notes" defaultOpen={Boolean(member)}>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField name="segment" label="Occupation" defaultValue={member?.segment ?? ""}>
            <option value="">Not known</option>
            {SEGMENT_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </SelectField>
          <TextField name="tags" label="Tags" placeholder="founder, press" defaultValue={(member?.tags ?? []).join(", ")} hint="Separate them with commas." />
        </div>
        <Field id="notes" label="Notes" hint="Only staff see these.">
          <TextArea id="notes" name="notes" defaultValue={member?.notes ?? ""} />
        </Field>
      </MoreFields>
    </FormDialog>
  )
}
