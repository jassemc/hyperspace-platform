"use client"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Edit, MoreHorizontal, UserPlus } from "lucide-react"
import type { OpportunityDto } from "@/lib/service/HsService"
import { conversionBlocker } from "./opportunity-meta"

interface OpportunityRowActionsProps {
  opportunity: OpportunityDto
  onEdit: (opportunity: OpportunityDto) => void
  onConvert: (opportunity: OpportunityDto) => void
  busy?: boolean
}

/**
 * What can be done with an opportunity, behind one "⋯". The list owns the dialogs, so they outlive the menu.
 */
export function OpportunityRowActions({
  opportunity,
  onEdit,
  onConvert,
  busy,
}: Readonly<OpportunityRowActionsProps>) {
  const blocker = conversionBlocker(opportunity)
  const label = opportunity.member?.fullName ?? "this opportunity"

  return (
    // Non-modal: a modal menu that hands off to a dialog races on the body's
    // pointer-events lock and can leave the whole page unclickable once the
    // dialog closes.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11" disabled={busy}>
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Open actions for {label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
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
