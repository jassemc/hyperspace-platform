"use client"

import { useRef } from "react"
import { panelIconButton } from "@/components/beside/panel"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ArrowRight, Edit, Loader2, MoreHorizontal, UserPlus } from "lucide-react"
import type { OpportunityDto } from "@/lib/service/HsService"
import { conversionBlocker, OPPORTUNITY_STAGE_EDITABLE_VALUES, OPPORTUNITY_STAGE_LABELS } from "./opportunity-meta"
import { useOpportunityStage } from "./use-opportunity-stage"

interface OpportunityRowActionsProps {
  opportunity: OpportunityDto
  onEdit: (opportunity: OpportunityDto) => void
  onConvert: (opportunity: OpportunityDto) => void
  /** Lost asks why first; the second part puts the keyboard back afterwards. */
  onLose: (opportunity: OpportunityDto, focusBack: () => void) => void
  /** Drawn on the blue head of the panel instead of in a row. */
  onPanel?: boolean
  /** It is being read again, so what can be done may change. */
  disabled?: boolean
  /** It was moved to another stage. */
  onDone?: () => void
}

/**
 * What can be done with an opportunity, behind one "⋯", in its row and in its
 * panel. The table owns the dialogs, so they outlive the menu.
 */
export function OpportunityRowActions({
  opportunity,
  onEdit,
  onConvert,
  onLose,
  onPanel = false,
  disabled = false,
  onDone,
}: Readonly<OpportunityRowActionsProps>) {
  const { id, member, stage } = opportunity
  const { pending, moveTo } = useOpportunityStage({ id, name: member?.fullName || "Unnamed customer" })
  const trigger = useRef<HTMLButtonElement>(null)
  const busy = disabled || pending
  const Icon = pending ? Loader2 : MoreHorizontal
  const label = <span className="sr-only">Open actions for {member?.fullName || "this opportunity"}</span>

  return (
    // Non-modal: a modal menu that hands off to a dialog races on the body's
    // pointer-events lock and can leave the whole page unclickable once the
    // dialog closes.
    <DropdownMenu modal={false}>
      {onPanel ? (
        <DropdownMenuTrigger ref={trigger} disabled={busy} className={panelIconButton}>
          <Icon className={pending ? "size-5 animate-spin" : "size-5"} />
          {label}
        </DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger asChild>
          <Button ref={trigger} variant="ghost" size="icon" className="size-11" disabled={busy}>
            <Icon className={pending ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            {label}
          </Button>
        </DropdownMenuTrigger>
      )}
      {/* On a phone the panel is a sheet, which turns off clicks on all that is drawn outside it. */}
      <DropdownMenuContent align="end" className="pointer-events-auto">
        <DropdownMenuItem onSelect={() => onEdit(opportunity)}>
          <Edit />
          Edit
        </DropdownMenuItem>
        {!conversionBlocker(opportunity) && (
          <DropdownMenuItem onSelect={() => onConvert(opportunity)}>
            <UserPlus />
            Turn into a membership
          </DropdownMenuItem>
        )}
        {/* Won comes from a membership, and is never left from here. */}
        {stage !== "won" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Move to</DropdownMenuLabel>
            {OPPORTUNITY_STAGE_EDITABLE_VALUES.filter((value) => value !== stage).map((value) => (
              <DropdownMenuItem
                key={value}
                onSelect={async () => {
                  if (value === "lost") onLose(opportunity, () => trigger.current?.focus())
                  else if (await moveTo(value)) onDone?.()
                }}
              >
                <ArrowRight />
                {OPPORTUNITY_STAGE_LABELS[value]}
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
