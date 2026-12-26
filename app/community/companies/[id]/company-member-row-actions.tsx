"use client"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ArrowLeftRight, Edit, Eye, MoreHorizontal, UserMinus } from "lucide-react"
import type { MemberDto } from "@/lib/service/HsService"

interface CompanyMemberRowActionsProps {
  member: MemberDto
  onDetails: (member: MemberDto) => void
  onEdit: (member: MemberDto) => void
  onReassign: (member: MemberDto) => void
  onDetach: (member: MemberDto) => void
}

/**
 * One "⋯" trigger per row; the actions live in a dropdown. Moving and
 * taking out both open the same dialog — the table owns it.
 */
export function CompanyMemberRowActions({
  member,
  onDetails,
  onEdit,
  onReassign,
  onDetach,
}: Readonly<CompanyMemberRowActionsProps>) {
  return (
    // Non-modal: a modal menu that hands off to a dialog races on the
    // body's pointer-events lock and can leave the whole page unclickable
    // once the dialog closes.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Open actions for {member.fullName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onDetails(member)}>
          <Eye />
          Details
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onEdit(member)}>
          <Edit />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onReassign(member)}>
          <ArrowLeftRight />
          Move to another company
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => onDetach(member)}
        >
          <UserMinus />
          Take out of the company
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
