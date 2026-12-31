"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { invoiceTitle } from "@/app/billing/invoices/invoice-actions"
import { useStampDuty } from "@/components/form/billing-defaults"
import { formatSum } from "@/lib/format"
import type { InvoiceDto } from "@/lib/service/HsService"
import { ticketToInvoiceAction } from "./actions"
import { Amounts, DocumentDialog } from "./document-dialog"
import { TO_INVOICE_PROBLEMS } from "./ticket-problems"
import { timbreOf } from "./ticket-values"

export function SwitchToInvoiceDialog({ ticket, onClose }: Readonly<{ ticket: InvoiceDto; onClose: () => void }>) {
  const router = useRouter()
  const label = invoiceTitle(ticket)
  const timbre = timbreOf(useStampDuty())

  return (
    <DocumentDialog
      id={ticket.id}
      title={`Switch ${label} to an invoice?`}
      description="The receipt keeps its number and is marked as replaced."
      save="Switch to invoice"
      payLabel={timbre.asked ? "Timbre paid by" : null}
      action={ticketToInvoiceAction}
      problems={TO_INVOICE_PROBLEMS}
      fallback="The receipt could not be switched to an invoice."
      unsureText={`Could not confirm that ${label} was switched. Look at the receipt before you try again.`}
      onDone={({ id, number }) => {
        toast.success(number ? `${label} is now invoice ${number}` : `${label} is now an invoice`)
        router.push(`/billing/invoices/${id}`)
      }}
      onClose={onClose}
    >
      <Amounts
        rows={[
          { label: "Already paid", amount: formatSum(ticket.totalTtc) },
          ...(timbre.amount ? [{ label: "Timbre to collect now", amount: timbre.amount }] : []),
        ]}
      />
      {timbre.asked && !timbre.amount && (
        <p className="text-sm text-muted-foreground">
          The amount of the timbre could not be loaded. The new invoice shows it: collect it then.
        </p>
      )}
    </DocumentDialog>
  )
}
