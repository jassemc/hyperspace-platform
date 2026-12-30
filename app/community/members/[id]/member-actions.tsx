"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { CalendarPlus, Copy, Edit, IdCard, LogIn, LogOut, Receipt, Ticket, UserCog } from "lucide-react"
import { useLeaving } from "@/app/booking/checkins/checkout-button"
import { useBookingForm } from "@/components/shell/booking-form"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { copyText } from "@/lib/copy-text"
import type { MemberDetailsDto } from "@/lib/service/HsService"
import { StatusDialog } from "../status-dialog"
import { useMemberMutations } from "../use-member-mutations"

const AddCheckinForm = dynamic(() =>
  import("@/app/booking/checkins/add-checkin-form").then((m) => m.AddCheckinForm),
)
const SellPassForm = dynamic(() => import("@/app/community/passes/sell-pass-form").then((m) => m.SellPassForm))
const AddChargeForm = dynamic(() =>
  import("@/app/billing/charges/add-charge-form").then((m) => m.AddChargeForm),
)
const MemberFormDialog = dynamic(() => import("../member-form-dialog").then((m) => m.MemberFormDialog))

const MembershipFormDialog = dynamic(() =>
  import("@/app/community/memberships/membership-form-dialog").then((m) => m.MembershipFormDialog),
)

/** Everything the desk does for one member, without leaving their page. */
export function MemberActions({ member }: Readonly<{ member: MemberDetailsDto }>) {
  const [open, setOpen] = useState<"check-in" | "pass" | "membership" | "charge" | "edit" | "status" | null>(null)
  const close = () => setOpen(null)
  const { pending, setStatus } = useMemberMutations(member)
  const { onSite } = member.checkins
  const leaving = useLeaving(onSite ? { id: onSite.id, checkedInAt: onSite.checkedInAt, memberName: member.fullName } : null)
  const { openForm, loading, bookingForm } = useBookingForm({ memberId: member.id, customerName: member.fullName })

  return (
    <>
      <RecordMenu label={member.fullName} head busy={loading || pending !== null || leaving.pending}>
        <DropdownMenuItem onSelect={openForm}>
          <CalendarPlus />
          Book a room
        </DropdownMenuItem>
        {onSite ? (
          <DropdownMenuItem onSelect={leaving.start}>
            <LogOut />
            Check out
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={() => setOpen("check-in")}>
            <LogIn />
            Check in
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => setOpen("pass")}>
          <Ticket />
          Sell a pass
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setOpen("membership")}>
          <IdCard />
          Add membership
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setOpen("charge")}>
          <Receipt />
          Add charge
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setOpen("edit")}>
          <Edit />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setOpen("status")}>
          <UserCog />
          Set status
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => copyText(member.id, "The member ID")}>
          <Copy />
          Copy ID
        </DropdownMenuItem>
      </RecordMenu>
      {leaving.form}

      {bookingForm}
      {open === "check-in" && (
        <AddCheckinForm isOpen onClose={close} defaultMemberId={member.id} defaultMemberName={member.fullName} />
      )}
      {open === "pass" && <SellPassForm onClose={close} defaultMemberId={member.id} defaultMemberName={member.fullName} />}
      {open === "membership" && (
        <MembershipFormDialog
          isOpen
          onClose={close}
          defaultMemberId={member.id}
          defaultCustomerName={member.fullName}
        />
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
