"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { updateOpportunityAction } from "@/app/community/opportunities/actions"
import { Button } from "@/components/ui/button"
import type { CustomerCharges } from "./waiting"

const AddInvoiceForm = dynamic(() =>
  import("@/app/billing/invoices/add-invoice-form").then((m) => m.AddInvoiceForm),
)

const action = { variant: "outline", size: "touch", className: "max-md:flex-1" } as const

export function MarkContacted({ id, name }: Readonly<{ id: string; name: string }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const mark = async () => {
    setPending(true)
    try {
      const formData = new FormData()
      formData.set("id", id)
      formData.set("stage", "contacted")
      const result = await updateOpportunityAction({}, formData)
      if (result.success) {
        toast.success(`${name} marked as contacted`)
        router.refresh()
      } else {
        toast.error(result.error ?? "Could not mark this lead as contacted")
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <Button {...action} disabled={pending} onClick={mark} aria-label={`Mark ${name} contacted`}>
      Mark contacted
    </Button>
  )
}

const OpenInvoice = createContext<(customer: CustomerCharges) => void>(() => {})

/** Holds the open form above the rows: finishing the work, or a refresh, can remove the row. */
export function WaitingForms({ children }: Readonly<{ children: ReactNode }>) {
  const [customer, setCustomer] = useState<CustomerCharges | null>(null)

  return (
    <OpenInvoice.Provider value={setCustomer}>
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
    </OpenInvoice.Provider>
  )
}

export function CreateInvoice({ customer }: Readonly<{ customer: CustomerCharges }>) {
  const openInvoice = useContext(OpenInvoice)
  return (
    <Button {...action} onClick={() => openInvoice(customer)} aria-label={`Create invoice for ${customer.name}`}>
      Create invoice
    </Button>
  )
}
