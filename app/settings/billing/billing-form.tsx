"use client"

import { useState } from "react"
import { CheckField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { ActionState } from "@/lib/action-state"
import type { BusinessSettingsDto } from "@/lib/service/HsService"
import { updateBillingAction } from "./actions"
import { AUTO_RENEW_CONFIRM, AUTO_RENEW_FIELD, AUTO_RENEW_WORDS, turnsAutoRenewOn } from "./auto-renewal"
import { exampleNumber } from "./invoice-number"

export function EditBillingButton({ settings }: Readonly<{ settings: BusinessSettingsDto }>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="touch" onClick={() => setOpen(true)}>
        Edit
      </Button>
      {open && <BillingForm settings={settings} onClose={() => setOpen(false)} />}
    </>
  )
}

function BillingForm({ settings, onClose }: Readonly<{ settings: BusinessSettingsDto; onClose: () => void }>) {
  const [prefix, setPrefix] = useState(settings.invoicePrefix)
  // What waits to be saved while the form asks about switching the renewal on.
  const [asked, setAsked] = useState<FormData | null>(null)
  const { save, pending, error } = useFormSave<ActionState>({
    action: (previous, data) => updateBillingAction(previous, data, settings),
    done: "Billing settings saved",
    fallback: "The billing settings could not be saved.",
    onClose,
  })

  return (
    <FormDialog
      small
      title="Edit billing"
      description="Changes count for new invoices and new prices. Those you already have stay as they are."
      onClose={onClose}
      onSubmit={(data) => (turnsAutoRenewOn(data, settings) ? setAsked(data) : save(data))}
      aside={<SaveBlock label="Save changes" pending={pending} error={error} />}
    >
      <div role="group" aria-labelledby="billing-taxes" className="grid gap-5">
        <p id="billing-taxes" className="text-lg font-bold">Taxes</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="vatRate"
            label="VAT for new prices, in %"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.01"
            required
            data-autofocus
            defaultValue={settings.vatRate}
            hint="Prices you already have keep their VAT."
          />
          <TextField
            name="stampDuty"
            label="Stamp duty (timbre), in TND"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.001"
            required
            defaultValue={settings.stampDuty}
            hint="Added once to each invoice."
          />
        </div>
      </div>

      <div role="group" aria-labelledby="billing-due" className="grid gap-5">
        <p id="billing-due" className="text-lg font-bold">Payment</p>
        <TextField
          name="paymentDays"
          label="Days to pay"
          type="number"
          inputMode="numeric"
          min="0"
          max="365"
          step="1"
          required
          defaultValue={settings.paymentDays}
          hint="Counted from the invoice date. 0 means due the same day. You can still choose another date on an invoice."
        />
      </div>

      <div role="group" aria-labelledby="billing-numbers" className="grid gap-5">
        <p id="billing-numbers" className="text-lg font-bold">Invoice numbers</p>
        <TextField
          name="invoicePrefix"
          label="Prefix"
          value={prefix}
          onChange={(event) => setPrefix(event.target.value)}
          maxLength={10}
          required
          hint={prefix.trim() ? `New invoices get a number like ${exampleNumber(prefix)}.` : "1 to 10 letters or digits."}
          autoComplete="off"
        />
      </div>

      <div role="group" aria-labelledby="billing-memberships" className="grid gap-3">
        <p id="billing-memberships" className="text-lg font-bold">Memberships</p>
        <CheckField name={AUTO_RENEW_FIELD} defaultChecked={settings.autoRenewMemberships} aria-describedby="billing-auto-renew">
          Renew memberships automatically
        </CheckField>
        <p id="billing-auto-renew" className="text-sm text-muted-foreground">{AUTO_RENEW_WORDS.join(" ")}</p>
      </div>

      <AlertDialog open={asked !== null} onOpenChange={(open) => !open && setAsked(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Renew memberships automatically?</AlertDialogTitle>
            <AlertDialogDescription>{AUTO_RENEW_CONFIRM}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <Button
              type="button"
              onClick={() => {
                if (asked) save(asked)
                setAsked(null)
              }}
            >
              Switch it on
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FormDialog>
  )
}
