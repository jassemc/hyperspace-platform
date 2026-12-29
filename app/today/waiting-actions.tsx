"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { useOpportunityStage } from "@/app/community/opportunities/use-opportunity-stage"
import { RenewMembershipAlert } from "@/app/community/memberships/renew-membership-alert"
import { useMembershipMutations } from "@/app/community/memberships/use-membership-mutations"
import { Button } from "@/components/ui/button"
import type { MembershipDto } from "@/lib/service/HsService"
import type { InvoiceToPay } from "@/app/billing/invoices/record-payment-dialog"
import type { CustomerCharges } from "./waiting"

const AddInvoiceForm = dynamic(() =>
  import("@/app/billing/invoices/add-invoice-form").then((m) => m.AddInvoiceForm),
)

const RecordPaymentDialog = dynamic(() =>
  import("@/app/billing/invoices/record-payment-dialog").then((m) => m.RecordPaymentDialog),
)

const action = { variant: "outline", size: "touch", className: "max-md:flex-1" } as const

export function MarkContacted({ id, name }: Readonly<{ id: string; name: string }>) {
  const { pending, moveTo } = useOpportunityStage({ id, name })

  return (
    <Button {...action} disabled={pending} onClick={() => moveTo("contacted")} aria-label={`Mark ${name} contacted`}>
      Mark contacted
    </Button>
  )
}

export function Renew({ membership }: Readonly<{ membership: MembershipDto }>) {
  const [open, setOpen] = useState(false)
  const { label, pending, renew } = useMembershipMutations(membership)

  return (
    <>
      <Button {...action} onClick={() => setOpen(true)} aria-label={`Renew ${label}`}>
        Renew
      </Button>
      <RenewMembershipAlert
        open={open}
        onOpenChange={setOpen}
        label={label}
        pending={pending === "renew"}
        onConfirm={async () => {
          if (await renew()) setOpen(false)
        }}
      />
    </>
  )
}

const OpenForm = createContext<{
  invoice: (customer: CustomerCharges) => void
  payment: (invoice: InvoiceToPay) => void
}>({ invoice: () => {}, payment: () => {} })

/** Holds the open form above the rows: finishing the work, or a refresh, can remove the row. */
export function WaitingForms({ children }: Readonly<{ children: ReactNode }>) {
  const [customer, setCustomer] = useState<CustomerCharges | null>(null)
  const [unpaid, setUnpaid] = useState<InvoiceToPay | null>(null)
  const [open] = useState({ invoice: setCustomer, payment: setUnpaid })

  return (
    <OpenForm.Provider value={open}>
      {children}
      {customer && (
        <AddInvoiceForm
          isOpen
          onClose={() => setCustomer(null)}
          defaultMemberId={customer.kind === "member" ? customer.id : undefined}
          defaultCompanyId={customer.kind === "company" ? customer.id : undefined}
          defaultCustomerName={customer.name}
        />
      )}
      {unpaid && <RecordPaymentDialog invoice={unpaid} onClose={() => setUnpaid(null)} />}
    </OpenForm.Provider>
  )
}

export function CreateInvoice({ customer }: Readonly<{ customer: CustomerCharges }>) {
  const open = useContext(OpenForm)
  return (
    <Button {...action} onClick={() => open.invoice(customer)} aria-label={`Create invoice for ${customer.name}`}>
      Create invoice
    </Button>
  )
}

export function RecordPayment({ invoice, customer }: Readonly<{ invoice: InvoiceToPay; customer: string }>) {
  const open = useContext(OpenForm)
  return (
    <Button {...action} onClick={() => open.payment(invoice)} aria-label={`Record payment from ${customer}, ${invoice.label}`}>
      Record payment
    </Button>
  )
}
