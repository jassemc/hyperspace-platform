"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ArrowLeftRight, Armchair, Ban, CircleDollarSign, Edit, Loader2, MoreHorizontal, Pause, Play, RotateCw } from "lucide-react"
import type { MembershipDto } from "@/lib/service/HsService"
import { AssignmentFormDialog } from "@/components/assignments/assignment-form-dialog"
import { CancelMembershipAlert } from "./cancel-membership-alert"
import { ChangePlanForm } from "./change-plan-form"
import { ChangePriceForm } from "./change-price-form"
import { PauseMembershipDialog } from "./pause-membership-dialog"
import { planChangeBlocker } from "./plan-change"
import { RenewMembershipAlert } from "./renew-membership-alert"
import { ResumeMembershipAlert } from "./resume-membership-alert"
import type { MembershipActions } from "./use-membership-mutations"
import { assignBlocker, useMembershipMutations } from "./use-membership-mutations"

interface MembershipRowActionsProps {
  membership: MembershipDto
  onEdit: (membership: MembershipDto) => void
  actions?: MembershipActions
  companyId?: string
}

/**
 * One "⋯" trigger per row; the actions live in a dropdown. The lifecycle
 * dialogs are controlled from here rather than nested in menu items,
 * because the menu unmounts its content on close and would take an inline
 * dialog down with it.
 */
export function MembershipRowActions({
  membership,
  onEdit,
  actions,
  companyId,
}: Readonly<MembershipRowActionsProps>) {
  const {
    label,
    pending,
    canRenew,
    renewHint,
    canPause,
    pauseHint,
    canResume,
    resumeHint,
    canCancel,
    cancelHint,
    renew,
    pause,
    resume,
    cancel,
  } = useMembershipMutations(membership, actions, companyId)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [renewOpen, setRenewOpen] = useState(false)
  const [pauseOpen, setPauseOpen] = useState(false)
  const [resumeOpen, setResumeOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [planOpen, setPlanOpen] = useState(false)
  const [priceOpen, setPriceOpen] = useState(false)

  const isPaused = membership.status === "paused"
  const assignHint = assignBlocker(membership)
  const planHint = planChangeBlocker(membership)

  return (
    <>
      {/* Non-modal: a modal menu that hands off to a dialog races on the
          body's pointer-events lock and can leave the whole page unclickable
          once the dialog closes. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-11" disabled={pending !== null}>
            {pending !== null ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
            <span className="sr-only">Open actions for {label}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onEdit(membership)}>
            <Edit />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem disabled={planHint !== null} title={planHint ?? "Move to another plan"} onSelect={() => setPlanOpen(true)}>
            <ArrowLeftRight />
            <span className="flex flex-col">
              <span>Change plan</span>
              {planHint && <span className="text-xs text-muted-foreground">{planHint}</span>}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={planHint !== null} title={planHint ?? "For this membership only"} onSelect={() => setPriceOpen(true)}>
            <CircleDollarSign />
            <span className="flex flex-col">
              <span>Change price</span>
              {planHint && <span className="text-xs text-muted-foreground">{planHint}</span>}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={assignHint !== null} title={assignHint ?? "Give a room or desk for a while"} onSelect={() => setAssignOpen(true)}>
            <Armchair />
            <span className="flex flex-col">
              <span>Give a room or desk</span>
              {assignHint && <span className="text-xs text-muted-foreground">{assignHint}</span>}
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {/* `title` still helps on the enabled case, but dropdown-menu.tsx sets
              data-[disabled]:pointer-events-none on disabled items, which swallows
              hover entirely — so a disabled item's reason is also rendered as a
              muted second line inside the item, where it stays visible. */}
          <DropdownMenuItem disabled={!canRenew} title={renewHint ?? "Append another billing cycle"} onSelect={() => setRenewOpen(true)}>
            <RotateCw />
            <span className="flex flex-col">
              <span>Renew</span>
              {!canRenew && renewHint && <span className="text-xs text-muted-foreground">{renewHint}</span>}
            </span>
          </DropdownMenuItem>
          {isPaused ? (
            <DropdownMenuItem disabled={!canResume} title={resumeHint ?? "Start billing again"} onSelect={() => setResumeOpen(true)}>
              <Play />
              <span className="flex flex-col">
                <span>Resume</span>
                {!canResume && resumeHint && <span className="text-xs text-muted-foreground">{resumeHint}</span>}
              </span>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled={!canPause} title={pauseHint ?? "Stop billing for a while"} onSelect={() => setPauseOpen(true)}>
              <Pause />
              <span className="flex flex-col">
                <span>Pause</span>
                {!canPause && pauseHint && <span className="text-xs text-muted-foreground">{pauseHint}</span>}
              </span>
            </DropdownMenuItem>
          )}
          {/* Cancelling stops renewal for good, so it asks first. */}
          <DropdownMenuItem
            variant="destructive"
            disabled={!canCancel}
            title={cancelHint ?? "Stop this membership renewing"}
            onSelect={() => setCancelOpen(true)}
          >
            <Ban />
            <span className="flex flex-col">
              <span>Cancel</span>
              {!canCancel && cancelHint && <span className="text-xs text-muted-foreground">{cancelHint}</span>}
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CancelMembershipAlert
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        membership={membership}
        label={label}
        pending={pending === "cancel"}
        onConfirm={async () => {
          if (await cancel()) setCancelOpen(false)
        }}
      />

      <RenewMembershipAlert
        open={renewOpen}
        onOpenChange={setRenewOpen}
        membership={membership}
        pending={pending === "renew"}
        onConfirm={async () => {
          if (await renew()) setRenewOpen(false)
        }}
      />

      {/* Mounted only while open so its fields reset by unmounting rather
          than needing an effect to clear them for the next row. */}
      {pauseOpen && (
        <PauseMembershipDialog
          onOpenChange={setPauseOpen}
          pending={pending === "pause"}
          onConfirm={async (fields) => {
            if (await pause(fields)) setPauseOpen(false)
          }}
        />
      )}

      {resumeOpen && (
        <ResumeMembershipAlert
          onOpenChange={setResumeOpen}
          label={label}
          pending={pending === "resume"}
          onConfirm={async (fields) => {
            if (await resume(fields)) setResumeOpen(false)
          }}
        />
      )}

      {planOpen && <ChangePlanForm membership={membership} onClose={() => setPlanOpen(false)} />}

      {priceOpen && <ChangePriceForm membership={membership} onClose={() => setPriceOpen(false)} />}

      {assignOpen && (
        <AssignmentFormDialog anchor={{ kind: "membership", membership }} open={assignOpen} onOpenChange={setAssignOpen} />
      )}
    </>
  )
}
