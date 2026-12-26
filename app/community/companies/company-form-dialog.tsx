"use client"

import { useState } from "react"
import { DayField, Field, MoreFields, TextArea, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { ActionState } from "@/lib/action-state"
import type { CompanyDto } from "@/lib/service/HsService"
import { createCompanyAction, updateCompanyAction } from "./actions"

const PROBLEMS: Record<string, string> = {
  company_not_found: "This company no longer exists.",
}

interface CompanyFormDialogProps {
  isOpen: boolean
  onClose: () => void
  editingCompany?: CompanyDto | null
}

/** Mount it only while open: it starts from its props once. */
export function CompanyFormDialog(props: Readonly<CompanyFormDialogProps>) {
  return props.isOpen ? <CompanyForm key={props.editingCompany?.id ?? "new"} {...props} /> : null
}

function CompanyForm({ onClose, editingCompany: company }: Readonly<CompanyFormDialogProps>) {
  const [startDate, setStartDate] = useState(company?.startDate?.slice(0, 10) ?? "")
  const { save, pending, error } = useFormSave<ActionState>({
    action: company ? updateCompanyAction : createCompanyAction,
    done: company ? "Company saved" : "Company added",
    problems: PROBLEMS,
    fallback: "The company could not be saved.",
    onClose,
  })
  const address = company?.billingAddress

  return (
    <FormDialog
      small
      title={company ? "Edit company" : "New company"}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label={company ? "Save changes" : "Add company"} pending={pending} error={error} />}
    >
      {company && <input type="hidden" name="id" value={company.id} />}
      <TextField name="name" label="Company name" defaultValue={company?.name ?? ""} required autoComplete="off" data-autofocus />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="phone" label="Phone" type="tel" placeholder="+216 22 123 456" defaultValue={company?.phone ?? ""} autoComplete="off" />
        <TextField name="email" label="Email" type="email" defaultValue={company?.email ?? ""} autoComplete="off" />
      </div>

      <div role="group" aria-labelledby="company-invoices" className="grid gap-5">
        <p id="company-invoices" className="text-lg font-bold">For its invoices</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="taxId" label="Tax ID" placeholder="1234567/A/M/000" defaultValue={company?.taxId ?? ""} autoComplete="off" />
          <TextField name="registrationNumber" label="Registration number" defaultValue={company?.registrationNumber ?? ""} autoComplete="off" />
          <TextField
            name="billingName"
            label="Name on invoices"
            fieldClassName="sm:col-span-2"
            defaultValue={company?.billingName ?? ""}
            hint="Only if it differs from the company name."
            autoComplete="off"
          />
          <TextField name="street" label="Street" fieldClassName="sm:col-span-2" defaultValue={address?.street ?? ""} autoComplete="off" />
          <TextField name="zip" label="Postcode" defaultValue={address?.zip ?? ""} autoComplete="off" />
          <TextField name="city" label="City" defaultValue={address?.city ?? ""} autoComplete="off" />
          <TextField name="state" label="Region" defaultValue={address?.state ?? ""} autoComplete="off" />
          <TextField name="country" label="Country" defaultValue={address?.country ?? ""} autoComplete="off" />
        </div>
      </div>

      <MoreFields label="Website, start date, tags and notes" defaultOpen={Boolean(company)}>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="website" label="Website" type="url" placeholder="https://" defaultValue={company?.website ?? ""} />
          <DayField
            label="Customer since"
            hint="Its memberships cannot start before this day."
            name="startDate"
            value={startDate}
            onChange={setStartDate}
            placeholder="No date"
            clearable
          />
        </div>
        <TextField name="tags" label="Tags" placeholder="partner, press" defaultValue={company?.tags?.join(", ") ?? ""} hint="Separate them with commas." />
        <Field id="description" label="Notes" hint="Only staff see these.">
          <TextArea id="description" name="description" defaultValue={company?.description ?? ""} />
        </Field>
      </MoreFields>
    </FormDialog>
  )
}
