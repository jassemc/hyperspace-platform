"use client"

import { useState } from "react"
import { TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { Button } from "@/components/ui/button"
import type { ActionState } from "@/lib/action-state"
import type { BusinessSettingsDto } from "@/lib/service/HsService"
import { updateBusinessAction } from "./actions"

export function EditBusinessButton({ settings }: Readonly<{ settings: BusinessSettingsDto }>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="touch" onClick={() => setOpen(true)}>
        Edit
      </Button>
      {open && <BusinessForm settings={settings} onClose={() => setOpen(false)} />}
    </>
  )
}

function BusinessForm({ settings, onClose }: Readonly<{ settings: BusinessSettingsDto; onClose: () => void }>) {
  const { save, pending, error } = useFormSave<ActionState>({
    action: (previous, data) => updateBusinessAction(previous, data, settings),
    done: "Business details saved",
    fallback: "The business details could not be saved.",
    onClose,
  })
  const { address } = settings

  return (
    <FormDialog
      small
      title="Edit business"
      description="New invoices keep the details they were issued with. Invoices from before this page show the details as they are now."
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Save changes" pending={pending} error={error} />}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="legalName"
          label="Legal name"
          fieldClassName="sm:col-span-2"
          defaultValue={settings.legalName ?? ""}
          maxLength={255}
          autoComplete="off"
          data-autofocus
        />
        <TextField name="taxId" label="Tax number (MF)" placeholder="1234567/A/M/000" defaultValue={settings.taxId ?? ""} maxLength={255} autoComplete="off" />
        <TextField name="registrationNumber" label="Registration number (RC)" defaultValue={settings.registrationNumber ?? ""} maxLength={255} autoComplete="off" />
        <TextField name="street" label="Street" fieldClassName="sm:col-span-2" defaultValue={address?.street ?? ""} maxLength={255} autoComplete="off" />
        <TextField name="zip" label="Postcode" defaultValue={address?.zip ?? ""} maxLength={20} autoComplete="off" />
        <TextField name="city" label="City" defaultValue={address?.city ?? ""} maxLength={120} autoComplete="off" />
        <TextField name="country" label="Country" fieldClassName="sm:col-span-2" defaultValue={address?.country ?? ""} maxLength={120} autoComplete="off" />
        <TextField name="email" label="Email" type="email" defaultValue={settings.email ?? ""} maxLength={255} autoComplete="off" />
        <TextField name="phone" label="Phone" type="tel" defaultValue={settings.phone ?? ""} maxLength={255} autoComplete="off" />
        <TextField
          name="iban"
          label="IBAN"
          fieldClassName="sm:col-span-2"
          defaultValue={settings.iban ?? ""}
          hint="TN and 22 digits."
          autoComplete="off"
        />
      </div>
    </FormDialog>
  )
}
