"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { updateOpportunityAction } from "@/app/community/opportunities/actions"
import { Button } from "@/components/ui/button"
import type { MembershipDto } from "@/lib/service/HsService"
import type { CustomerCharges } from "./waiting"

const AddInvoiceForm = dynamic(() =>
  import("@/app/billing/invoices/add-invoice-form").then((m) => m.AddInvoiceForm),
)
const MembershipDetailsDialog = dynamic(() =>
  import("@/app/community/memberships/membership-details-dialog").then((m) => m.MembershipDetailsDialog),
)
const MembershipFormDialog = dynamic(() =>
  import("@/app/community/memberships/membership-form-dialog").then((m) => m.MembershipFormDialog),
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

type WaitingForm =
  | { kind: "invoice"; customer: CustomerCharges }
  | { kind: "review" | "edit"; membership: MembershipDto }

const OpenForm = createContext<(form: WaitingForm) => void>(() => {})

/** Holds the open form above the rows: finishing the work, or a refresh, can remove the row. */
export function WaitingForms({ children }: Readonly<{ children: ReactNode }>) {
  const [form, setForm] = useState<WaitingForm | null>(null)
  const close = () => setForm(null)

  return (
    <OpenForm.Provider value={setForm}>
      {children}
      {form?.kind === "invoice" && (
        <AddInvoiceForm
          isOpen
          onClose={close}
          defaultMemberId={form.customer.kind === "member" ? form.customer.id : undefined}
          defaultCompanyId={form.customer.kind === "company" ? form.customer.id : undefined}
          defaultCustomerName={form.customer.name}
        />
      )}
      {form?.kind === "review" && (
        <MembershipDetailsDialog
          membership={form.membership}
          open
          onOpenChange={(open) => !open && close()}
          onEdit={() => setForm({ ...form, kind: "edit" })}
          onChanged={close}
        />
      )}
      {form?.kind === "edit" && (
        <MembershipFormDialog isOpen onClose={close} editingMembership={form.membership} />
      )}
    </OpenForm.Provider>
  )
}

export function CreateInvoice({ customer }: Readonly<{ customer: CustomerCharges }>) {
  const openForm = useContext(OpenForm)
  return (
    <Button
      {...action}
      onClick={() => openForm({ kind: "invoice", customer })}
      aria-label={`Create invoice for ${customer.name}`}
    >
      Create invoice
    </Button>
  )
}

export function ReviewMembership({ membership }: Readonly<{ membership: MembershipDto }>) {
  const openForm = useContext(OpenForm)
  return (
    <Button {...action} onClick={() => openForm({ kind: "review", membership })} aria-label={`Review ${membership.name}`}>
      Review
    </Button>
  )
}
