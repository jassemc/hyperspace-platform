"use client"

import { useState } from "react"
import { DayField, Field, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { FormSection } from "@/components/form/form-section"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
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
  const [about, setAbout] = useState({
    name: company?.name ?? "",
    phone: company?.phone ?? "",
    email: company?.email ?? "",
    taxId: company?.taxId ?? "",
    billingName: company?.billingName ?? "",
  })
  const field = (name: keyof typeof about) => ({
    name,
    value: about[name],
    onChange: (event: { target: { value: string } }) => setAbout({ ...about, [name]: event.target.value }),
  })
  const [startDate, setStartDate] = useState(company?.startDate?.slice(0, 10) ?? "")
  const { save, pending, error } = useFormSave<ActionState>({
    action: company ? updateCompanyAction : createCompanyAction,
    done: company ? "Company saved" : "Company added",
    problems: PROBLEMS,
    fallback: "The company could not be saved.",
    onClose,
  })
  const address = company?.billingAddress

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <TextField label="Company name" required autoComplete="off" data-autofocus {...field("name")} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Phone" type="tel" placeholder="+216 22 123 456" autoComplete="off" {...field("phone")} />
            <TextField label="Email" type="email" autoComplete="off" {...field("email")} />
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
        </>
      ),
    },
    {
      value: "invoices",
      label: "Invoices",
      content: (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Tax ID" placeholder="1234567/A/M/000" autoComplete="off" {...field("taxId")} />
            <TextField name="registrationNumber" label="Registration number" defaultValue={company?.registrationNumber ?? ""} autoComplete="off" />
            <TextField
              label="Name on invoices"
              fieldClassName="sm:col-span-2"
              hint="Only if it differs from the company name."
              autoComplete="off"
              {...field("billingName")}
            />
          </div>
          <FormSection title="Address">
            <div className="mt-3 grid gap-5 sm:grid-cols-2">
              <TextField name="street" label="Street" fieldClassName="sm:col-span-2" defaultValue={address?.street ?? ""} autoComplete="off" />
              <TextField name="zip" label="Postcode" defaultValue={address?.zip ?? ""} autoComplete="off" />
              <TextField name="city" label="City" defaultValue={address?.city ?? ""} autoComplete="off" />
              <TextField name="state" label="Region" defaultValue={address?.state ?? ""} autoComplete="off" />
              <TextField name="country" label="Country" defaultValue={address?.country ?? ""} autoComplete="off" />
            </div>
          </FormSection>
        </>
      ),
    },
    {
      value: "notes",
      label: "Tags and notes",
      content: (
        <>
          <TextField name="tags" label="Tags" placeholder="partner, press" defaultValue={company?.tags?.join(", ") ?? ""} hint="Separate them with commas." />
          <Field id="description" label="Notes" hint="Only staff see these.">
            <TextArea id="description" name="description" rows={6} defaultValue={company?.description ?? ""} />
          </Field>
        </>
      ),
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={company ? "Edit company" : "New company"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Company", value: about.name.trim(), empty: "No name yet" },
              { label: "Phone", value: about.phone.trim(), empty: "None" },
              { label: "Email", value: about.email.trim(), empty: "None" },
              { label: "Tax ID", value: about.taxId.trim(), empty: "None" },
              { label: "Name on invoices", value: about.billingName.trim() || about.name.trim(), empty: "No name yet" },
            ]}
          />
          <SaveBlock label={company ? "Save changes" : "Add company"} pending={pending} error={error} />
        </>
      }
    >
      {company && <input type="hidden" name="id" value={company.id} />}
    </FormDialog>
  )
}
