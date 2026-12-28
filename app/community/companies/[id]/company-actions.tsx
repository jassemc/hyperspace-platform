"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { CalendarPlus, Copy, Edit, IdCard, Receipt, UserPlus } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { useBookingForm } from "@/components/shell/booking-form"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { copyText } from "@/lib/copy-text"
import type { CompanyDto } from "@/lib/service/HsService"

const AddChargeForm = dynamic(() =>
  import("@/app/billing/charges/add-charge-form").then((m) => m.AddChargeForm),
)
const AttachMemberForm = dynamic(() => import("./attach-member-button").then((m) => m.AttachMemberForm))
const CompanyFormDialog = dynamic(() => import("../company-form-dialog").then((m) => m.CompanyFormDialog))
const MembershipFormDialog = dynamic(() =>
  import("@/app/community/memberships/membership-form-dialog").then((m) => m.MembershipFormDialog),
)

/** Everything the desk does for one company, without leaving its page. */
export function CompanyActions({ company }: Readonly<{ company: CompanyDto }>) {
  const [open, setOpen] = useState<"member" | "membership" | "charge" | "edit" | null>(null)
  const close = () => setOpen(null)
  const { openForm, loading, bookingForm } = useBookingForm({ companyId: company.id, customerName: company.name })
  const customer = { defaultCompanyId: company.id, defaultCustomerName: company.name }

  return (
    <>
      <RecordMenu label={company.name} head busy={loading}>
        <DropdownMenuItem onSelect={openForm}>
          <CalendarPlus />
          Book a room
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setOpen("member")}>
          <UserPlus />
          Add member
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
        <DropdownMenuItem onSelect={() => copyText(company.id, "The company ID")}>
          <Copy />
          Copy ID
        </DropdownMenuItem>
      </RecordMenu>

      {bookingForm}
      {open === "member" && <AttachMemberForm companyId={company.id} onClose={close} />}
      {open === "membership" && <MembershipFormDialog isOpen onClose={close} {...customer} />}
      {open === "charge" && <AddChargeForm isOpen onClose={close} {...customer} />}
      {open === "edit" && <CompanyFormDialog isOpen onClose={close} editingCompany={company} />}
    </>
  )
}
