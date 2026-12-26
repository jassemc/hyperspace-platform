"use client"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Edit, Eye, MoreHorizontal, UserPlus } from "lucide-react"
import type { OpportunityDto } from "@/lib/service/HsService"
import { apiString } from "@/lib/api-value"

interface OpportunityRowActionsProps {
  opportunity: OpportunityDto
  onDetails: (opportunity: OpportunityDto) => void
  onEdit: (opportunity: OpportunityDto) => void
  onConvert: (opportunity: OpportunityDto) => void
}

/** Why the conversion is unavailable matters more than that it is. */
function convertHint(closed: boolean, hasPlan: boolean): string {
  if (closed) return "Already closed. Set it back to an open stage first."
  if (!hasPlan) return "Add a plan first."
  return "Creates the membership and its charges."
}

/**
 * One "⋯" trigger per row; the actions live in a dropdown, matching the
 * bookings table. The table owns the dialogs, so they outlive the menu.
 */
export function OpportunityRowActions({
  opportunity,
  onDetails,
  onEdit,
  onConvert,
}: Readonly<OpportunityRowActionsProps>) {
  // Converting a closed lead is refused: won/lost stamps closed_at.
  const closed = Boolean(opportunity.closedAt)
  // No plan, nothing to bill — onboarding refuses it. Shown but disabled,
  // so the action stays discoverable and the hint says what is missing.
  const hasPlan = Boolean(apiString(opportunity.requestedPlanId))
  const label = opportunity.member?.fullName ?? "this opportunity"

  return (
    // Non-modal: a modal menu that hands off to a dialog races on the body's
    // pointer-events lock and can leave the whole page unclickable once the
    // dialog closes.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Open actions for {label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onDetails(opportunity)}>
          <Eye />
          Details
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onEdit(opportunity)}>
          <Edit />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={closed || !hasPlan}
          onSelect={() => onConvert(opportunity)}
          title={convertHint(closed, hasPlan)}
        >
          <UserPlus />
          Turn into a membership
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
