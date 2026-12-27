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
import { conversionBlocker } from "./opportunity-meta"

interface OpportunityRowActionsProps {
  opportunity: OpportunityDto
  onDetails: (opportunity: OpportunityDto) => void
  onEdit: (opportunity: OpportunityDto) => void
  onConvert: (opportunity: OpportunityDto) => void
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
  const blocker = conversionBlocker(opportunity)
  const label = opportunity.member?.fullName ?? "this opportunity"

  return (
    // Non-modal: a modal menu that hands off to a dialog races on the body's
    // pointer-events lock and can leave the whole page unclickable once the
    // dialog closes.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11">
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
          disabled={blocker !== null}
          onSelect={() => onConvert(opportunity)}
        >
          <UserPlus />
          <span className="flex flex-col">
            <span>Turn into a membership</span>
            {blocker && <span className="text-xs text-muted-foreground">{blocker}</span>}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
