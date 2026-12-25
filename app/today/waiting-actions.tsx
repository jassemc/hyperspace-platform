"use client"

import { useState } from "react"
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

export function CreateInvoice({ customer }: Readonly<{ customer: CustomerCharges }>) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button {...action} onClick={() => setOpen(true)} aria-label={`Create invoice for ${customer.name}`}>
        Create invoice
      </Button>
      {open && (
        <AddInvoiceForm
          isOpen
          onClose={() => setOpen(false)}
          defaultMemberId={customer.kind === "member" ? customer.id : undefined}
          defaultCompanyId={customer.kind === "company" ? customer.id : undefined}
          defaultCustomerName={customer.name}
        />
      )}
    </>
  )
}

export function ReviewMembership({ membership }: Readonly<{ membership: MembershipDto }>) {
  const [view, setView] = useState<"details" | "edit" | null>(null)

  return (
    <>
      <Button {...action} onClick={() => setView("details")} aria-label={`Review ${membership.name}`}>
        Review
      </Button>
      {view === "details" && (
        <MembershipDetailsDialog
          membership={membership}
          open
          onOpenChange={(open) => !open && setView(null)}
          onEdit={() => setView("edit")}
        />
      )}
      {view === "edit" && (
        <MembershipFormDialog isOpen onClose={() => setView(null)} editingMembership={membership} />
      )}
    </>
  )
}
