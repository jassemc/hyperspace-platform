"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { BookingFormDialog } from "./booking-form-dialog"

export function AddBookingButton({
  timeZone,
  defaultMemberId,
  defaultCompanyId,
  defaultCustomerName,
}: Readonly<{
  /** The location's zone, from the page — every time in the form is
   *  written and read in it, so there is nothing sane to default to. */
  timeZone: string
  /** Opened from a member's page: the member select starts on them. */
  defaultMemberId?: string
  /** Opened from a company's page: the customer starts on the company. */
  defaultCompanyId?: string
  /** Their name. */
  defaultCustomerName?: string
}>) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsOpen(true)}>
        <Plus />
        New booking
      </Button>
      {isOpen && (
        <BookingFormDialog
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          timeZone={timeZone}
          prefill={
            defaultMemberId || defaultCompanyId
              ? { memberId: defaultMemberId, companyId: defaultCompanyId, customerName: defaultCustomerName }
              : undefined
          }
        />
      )}
    </>
  )
}
