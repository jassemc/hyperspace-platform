"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { useBookingForm } from "@/components/shell/booking-form"
import { Button } from "@/components/ui/button"
import type { CompanyDto } from "@/lib/service/HsService"

const AddChargeForm = dynamic(() =>
  import("@/app/billing/charges/add-charge-form").then((m) => m.AddChargeForm),
)
const CompanyFormDialog = dynamic(() => import("../company-form-dialog").then((m) => m.CompanyFormDialog))

const quiet = { variant: "outline", size: "touch" } as const

export function CompanyActions({ company }: Readonly<{ company: CompanyDto }>) {
  const [open, setOpen] = useState<"charge" | "edit" | null>(null)
  const close = () => setOpen(null)
  const { openForm, loading, bookingForm } = useBookingForm({ companyId: company.id, customerName: company.name })

  return (
    <>
      <Button size="touch" disabled={loading} onClick={openForm}>
        {loading ? "Opening..." : "Book a room"}
      </Button>
      <Button {...quiet} onClick={() => setOpen("charge")}>
        Add charge
      </Button>
      <Button {...quiet} onClick={() => setOpen("edit")}>
        Edit
      </Button>
      {bookingForm}
      {open === "charge" && (
        <AddChargeForm
          isOpen
          onClose={close}
          defaultCompanyId={company.id}
          defaultCustomerName={company.name}
        />
      )}
      {open === "edit" && <CompanyFormDialog isOpen onClose={close} editingCompany={company} />}
    </>
  )
}
