"use client"

import { useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { referenceField, type RefundMethod } from "@/app/billing/invoices/payment-methods"
import { DESK_METHODS } from "@/components/form/document"
import { SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import type { DocumentState } from "./actions"

type NewDocument = NonNullable<DocumentState["document"]>

/**
 * Refunds or switches one document: all of it, so only how the money moves is
 * asked. Render it only while it is open.
 */
export function DocumentDialog({
  id,
  title,
  description,
  save,
  payLabel,
  action,
  problems,
  fallback,
  unsureText,
  onDone,
  onClose,
  children,
}: Readonly<{
  id: string
  title: string
  description: string
  /** What the button does. */
  save: string
  /** Null when no money moves, so nothing is asked. */
  payLabel: string | null
  action: (prevState: DocumentState, formData: FormData) => Promise<DocumentState>
  problems: Record<string, string>
  fallback: string
  /** Where to look when no clear answer came back. */
  unsureText: string
  onDone: (document: NewDocument) => void
  onClose: () => void
  children?: ReactNode
}>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [method, setMethod] = useState<RefundMethod>("cash")
  const [reference, setReference] = useState("")

  const submit = async () => {
    setPending(true)
    setError(null)
    const formData = new FormData()
    formData.set("id", id)
    if (payLabel) {
      formData.set("method", method)
      if (method !== "cash" && reference) formData.set("reference", reference)
    }
    const result = await action({}, formData).catch((): DocumentState => ({ unsure: true }))
    setPending(false)

    if (result.success && result.document) {
      // Left open, a second click would send it again.
      onClose()
      onDone(result.document)
    } else if (result.unsure) {
      // It may be done, so staff look before they try again, at a page that is read again.
      toast.error(unsureText, { duration: 15_000 })
      onClose()
      router.refresh()
    } else {
      setError(problems[result.problemType ?? ""] ?? result.error ?? fallback)
    }
  }

  return (
    <FormDialog
      small
      title={title}
      description={description}
      // The answer decides what happens next, so it cannot be closed before.
      onClose={() => !pending && onClose()}
      onSubmit={submit}
      aside={<SaveBlock label={save} pending={pending} error={error} />}
    >
      {children}
      {payLabel && (
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField name="method" label={payLabel} value={method} onChange={(event) => setMethod(event.target.value as RefundMethod)}>
            {DESK_METHODS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </SelectField>
          {method !== "cash" && (
            <TextField
              name="reference"
              {...referenceField(method)}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
            />
          )}
        </div>
      )}
    </FormDialog>
  )
}

/** The amounts a switch is about. */
export function Amounts({ rows }: Readonly<{ rows: { label: string; amount: string }[] }>) {
  return (
    <dl className="space-y-1.5">
      {rows.map(({ label, amount }) => (
        <div key={label} className="flex justify-between gap-4">
          <dt>{label}</dt>
          <dd className="text-right font-bold tabular-nums">{amount}</dd>
        </div>
      ))}
    </dl>
  )
}
