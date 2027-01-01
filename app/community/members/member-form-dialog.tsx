"use client"

import { useState } from "react"
import { AddressFields } from "@/components/form/address-fields"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { CheckField, Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { EMAIL_TAKEN } from "@/components/form/new-person"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { ActionState } from "@/lib/action-state"
import type { MemberDto, MemberSegment } from "@/lib/service/HsService"
import { createMemberAction, updateMemberAction } from "./actions"
import { memberGap } from "./member-gap"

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
  member_not_found: "This person no longer exists.",
  member_email_taken: EMAIL_TAKEN,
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
  const [about, setAbout] = useState({
    fullName: member?.fullName ?? "",
    phone: member?.phone ?? "",
    email: member?.email ?? "",
    segment: member?.segment ?? "",
    billingName: member?.billingName ?? "",
    taxId: member?.taxId ?? "",
  })
  const field = (name: keyof typeof about) => ({
    name,
    value: about[name],
    onChange: (event: { target: { value: string } }) => setAbout({ ...about, [name]: event.target.value }),
  })
  const [company, setCompany] = useState(() =>
    openingCustomer({ companyId: member?.companyId ?? undefined, name: member?.company?.name })
  )
  const { save, pending, error } = useFormSave<ActionState>({
    action: member ? updateMemberAction : createMemberAction,
    done: member ? "Person saved" : "Person added",
    problems: PROBLEMS,
    fallback: "The person could not be saved.",
    onClose,
  })

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <TextField label="Full name" required autoComplete="off" data-autofocus {...field("fullName")} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Phone" type="tel" placeholder="+216 22 123 456" autoComplete="off" {...field("phone")} />
            <TextField label="Email" type="email" autoComplete="off" {...field("email")} />
            {!member && <p className="-mt-3 text-sm text-muted-foreground sm:col-span-2">A phone number or an email is needed.</p>}
            <SelectField label="Occupation" {...field("segment")}>
              <option value="">Not known</option>
              {SEGMENT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </SelectField>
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
        </>
      ),
    },
    {
      value: "billing",
      label: "Billing details",
      content: (
        <>
          <p className="text-muted-foreground">For invoices to this person. An invoice to their company uses the details of the company.</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Name on invoices" hint="Only if it differs from their name." autoComplete="off" {...field("billingName")} />
            <TextField label="Tax ID" placeholder="1234567/A/M/000" autoComplete="off" {...field("taxId")} />
          </div>
          <AddressFields address={member?.billingAddress} />
        </>
      ),
    },
    {
      value: "notes",
      label: "Tags and notes",
      content: (
        <>
          <TextField name="tags" label="Tags" placeholder="founder, press" defaultValue={(member?.tags ?? []).join(", ")} hint="Separate them with commas." />
          <Field id="notes" label="Notes" hint="Only staff see these.">
            <TextArea id="notes" name="notes" rows={6} defaultValue={member?.notes ?? ""} />
          </Field>
        </>
      ),
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={member ? "Edit person" : "New person"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Name", value: about.fullName.trim(), empty: "No name yet" },
              { label: "Phone", value: about.phone.trim(), empty: "None" },
              { label: "Email", value: about.email.trim(), empty: "None" },
              { label: "Occupation", value: SEGMENT_OPTIONS.find(({ value }) => value === about.segment)?.label, empty: "Not known" },
              { label: "Company", value: company?.title, empty: "On their own" },
              { label: "Name on invoices", value: about.billingName.trim() || about.fullName.trim(), empty: "No name yet" },
            ]}
          />
          <SaveBlock label={member ? "Save changes" : "Add person"} pending={pending} missing={memberGap(about, !member)} error={error} />
        </>
      }
    >
      {member && (
        <>
          <input type="hidden" name="id" value={member.id} />
          <input type="hidden" name="previousCompanyId" value={member.companyId ?? ""} />
        </>
      )}
    </FormDialog>
  )
}
