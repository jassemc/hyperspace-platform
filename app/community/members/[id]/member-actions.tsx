"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { CheckoutButton } from "@/app/booking/checkins/checkout-button"
import { useBookingForm } from "@/components/shell/booking-form"
import { Button } from "@/components/ui/button"
import type { MemberDetailsDto } from "@/lib/service/HsService"
import { StatusDialog } from "../status-dialog"
import { useMemberMutations } from "../use-member-mutations"

const AddCheckinForm = dynamic(() =>
  import("@/app/booking/checkins/add-checkin-form").then((m) => m.AddCheckinForm),
)
const AddChargeForm = dynamic(() =>
  import("@/app/billing/charges/add-charge-form").then((m) => m.AddChargeForm),
)
const MemberFormDialog = dynamic(() => import("../member-form-dialog").then((m) => m.MemberFormDialog))

const quiet = { variant: "outline", size: "touch" } as const

/** Everything the desk does for one member, without leaving their page. */
export function MemberActions({ member }: Readonly<{ member: MemberDetailsDto }>) {
  const [open, setOpen] = useState<"check-in" | "charge" | "edit" | "status" | null>(null)
  const close = () => setOpen(null)
  const { pending, setStatus } = useMemberMutations(member)
  const { openForm, loading, bookingForm } = useBookingForm({ memberId: member.id, customerName: member.fullName })

  return (
    <>
      <Button size="touch" disabled={loading} onClick={openForm}>
        {loading ? "Opening..." : "Book a room"}
      </Button>
      {member.checkins.onSite ? (
        <CheckoutButton checkinId={member.checkins.onSite.id} memberName={member.fullName} labelled />
      ) : (
        <Button {...quiet} onClick={() => setOpen("check-in")}>
          Check in
        </Button>
      )}
      <Button {...quiet} onClick={() => setOpen("charge")}>
        Add charge
      </Button>
      <Button {...quiet} onClick={() => setOpen("edit")}>
        Edit
      </Button>
      <Button {...quiet} disabled={pending !== null} onClick={() => setOpen("status")}>
        Set status
      </Button>

      {bookingForm}
      {open === "check-in" && (
        <AddCheckinForm isOpen onClose={close} defaultMemberId={member.id} defaultMemberName={member.fullName} />
      )}
      {open === "charge" && (
        <AddChargeForm
          isOpen
          onClose={close}
          defaultMemberId={member.id}
          defaultCustomerName={member.fullName}
        />
      )}
      {open === "edit" && <MemberFormDialog isOpen onClose={close} editingMember={member} />}
      <StatusDialog
        open={open === "status"}
        onOpenChange={(next) => !next && close()}
        member={member}
        pending={pending === "status"}
        onApply={async (choice) => {
          if (await setStatus(choice)) close()
        }}
      />
    </>
  )
}
