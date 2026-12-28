"use client"

import { useState, type ComponentProps } from "react"
import { ArrowLeftRight, Edit, UserMinus } from "lucide-react"
import { MemberTable } from "@/app/community/members/member-table"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import type { MemberDto } from "@/lib/service/HsService"
import { ReassignMemberDialog } from "./reassign-member-dialog"

/** The members list, with what is about the employment in the menu of each row. */
export function CompanyMembersTable({
  companyId,
  ...table
}: Readonly<{ companyId: string } & Omit<ComponentProps<typeof MemberTable>, "actions" | "hideCompany">>) {
  const [reassign, setReassign] = useState<{ member: MemberDto; detach: boolean } | null>(null)

  return (
    <>
      <MemberTable
        {...table}
        hideCompany
        actions={(member, onEdit) => (
          <RecordMenu label={member.fullName}>
            <DropdownMenuItem onSelect={onEdit}>
              <Edit />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setReassign({ member, detach: false })}>
              <ArrowLeftRight />
              Move to another company
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setReassign({ member, detach: true })}>
              <UserMinus />
              Take out of the company
            </DropdownMenuItem>
          </RecordMenu>
        )}
      />
      {reassign && (
        <ReassignMemberDialog
          key={reassign.member.id}
          open
          onOpenChange={(next) => {
            if (!next) setReassign(null)
          }}
          member={reassign.member}
          currentCompanyId={companyId}
          detach={reassign.detach}
          onDone={() => setReassign(null)}
        />
      )}
    </>
  )
}
