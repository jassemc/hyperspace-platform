"use client"

import { useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { REFERENCE_LENGTH, referenceField, type RefundMethod } from "@/app/billing/invoices/payment-methods"
import { DESK_METHODS } from "@/components/form/document"
import { SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import type { DocumentState } from "./actions"
import { OUT_OF_DATE } from "./ticket-problems"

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
  // Beside the state, which only counts once it is drawn: a second click can come before.
  const saving = useRef(false)
  const outOfDate = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const [method, setMethod] = useState<RefundMethod>("cash")
  const [reference, setReference] = useState("")

  const submit = async () => {
    if (saving.current) return
    saving.current = true
    setPending(true)
    setError(null)
    const formData = new FormData()
    formData.set("id", id)
    if (payLabel) {
      formData.set("method", method)
      if (method !== "cash" && reference) formData.set("reference", reference)
    }
    const result = await action({}, formData).catch((): DocumentState => ({ unsure: true }))
    saving.current = false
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
      outOfDate.current ||= OUT_OF_DATE.includes(result.problemType ?? "")
      setError(problems[result.problemType ?? ""] ?? result.error ?? fallback)
    }
  }

  const close = () => {
    // The answer decides what happens next, so it cannot be closed before.
    if (saving.current) return
    onClose()
    // Only now: a list read again under the dialog could drop the row that holds it, and the message with it.
    if (outOfDate.current) router.refresh()
  }

  return (
    <FormDialog
      small
      title={title}
      description={description}
      onClose={close}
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
              maxLength={REFERENCE_LENGTH}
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
