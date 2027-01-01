"use client"

import { useState } from "react"
import { ArrowLeftRight, Ban, CircleDollarSign, Copy, Edit, Pause, Play, RotateCw, Undo2, X } from "lucide-react"
import { AssignmentsSection } from "@/components/assignments/assignments-section"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { copyText } from "@/lib/copy-text"
import type { MembershipDto } from "@/lib/service/HsService"
import { CancelMembershipAlert } from "../cancel-membership-alert"
import { ChangePlanForm } from "../change-plan-form"
import { ChangePriceForm } from "../change-price-form"
import { depositHeld, depositVatRate } from "../deposit-return"
import { MembershipFormDialog } from "../membership-form-dialog"
import { membershipSnapshot } from "../membership-snapshot"
import { PauseMembershipDialog } from "../pause-membership-dialog"
import { planChangeBlocker } from "../plan-change"
import { RenewMembershipAlert } from "../renew-membership-alert"
import { ResumeMembershipAlert } from "../resume-membership-alert"
import { ReturnDepositDialog } from "../return-deposit-dialog"
import { assignBlocker, useMembershipMutations } from "../use-membership-mutations"

/** Only what this membership allows now. */
export function MembershipActions({ membership }: Readonly<{ membership: MembershipDto }>) {
  const [open, setOpen] = useState<"edit" | "plan" | "price" | "renew" | "pause" | "resume" | "deposit" | "cancel" | null>(null)
  const close = () => setOpen(null)
  const toggle = (next: boolean) => !next && close()
  const { label, pending, canRenew, canPause, canResume, canCancel, renew, pause, resume, cancel, dropPlanChange } =
    useMembershipMutations(membership)
  const held = depositHeld(membership)
  const closeWhen = async (done: Promise<boolean>) => {
    if (await done) close()
  }

  return (
    <>
      <RecordMenu label={label} head busy={pending !== null}>
        <DropdownMenuItem onSelect={() => setOpen("edit")}>
          <Edit />
          Edit
        </DropdownMenuItem>
        {planChangeBlocker(membership) === null && (
          <>
            <DropdownMenuItem onSelect={() => setOpen("plan")}>
              <ArrowLeftRight />
              Change plan
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setOpen("price")}>
              <CircleDollarSign />
              Change price
            </DropdownMenuItem>
          </>
        )}
        {membership.plannedChange && (
          <DropdownMenuItem onSelect={() => void dropPlanChange()}>
            <X />
            Drop the planned change
          </DropdownMenuItem>
        )}
        {canRenew && (
          <DropdownMenuItem onSelect={() => setOpen("renew")}>
            <RotateCw />
            Renew
          </DropdownMenuItem>
        )}
        {canPause && (
          <DropdownMenuItem onSelect={() => setOpen("pause")}>
            <Pause />
            Pause
          </DropdownMenuItem>
        )}
        {canResume && (
          <DropdownMenuItem onSelect={() => setOpen("resume")}>
            <Play />
            Resume
          </DropdownMenuItem>
        )}
        {held > 0 && (
          <DropdownMenuItem onSelect={() => setOpen("deposit")}>
            <Undo2 />
            Give back deposit
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => copyText(membership.id, "The membership ID")}>
          <Copy />
          Copy ID
        </DropdownMenuItem>
        {canCancel && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setOpen("cancel")}>
              <Ban />
              Cancel membership
            </DropdownMenuItem>
          </>
        )}
      </RecordMenu>

      {open === "edit" && <MembershipFormDialog isOpen onClose={close} editingMembership={membership} />}
      {open === "plan" && <ChangePlanForm membership={membership} onClose={close} />}
      {open === "price" && <ChangePriceForm membership={membership} onClose={close} />}
      <RenewMembershipAlert
        open={open === "renew"}
        onOpenChange={toggle}
        membership={membership}
        pending={pending === "renew"}
        onConfirm={() => closeWhen(renew())}
      />
      {open === "pause" && (
        <PauseMembershipDialog
          onOpenChange={toggle}
          pending={pending === "pause"}
          onConfirm={(fields) => closeWhen(pause(fields))}
        />
      )}
      {open === "resume" && (
        <ResumeMembershipAlert
          onOpenChange={toggle}
          label={label}
          pending={pending === "resume"}
          onConfirm={(fields) => closeWhen(resume(fields))}
        />
      )}
      {open === "deposit" && <ReturnDepositDialog membershipId={membership.id} label={label} held={held} heldTtc={membership.depositHeldTtc ?? null} vatRate={depositVatRate(membershipSnapshot(membership))} onClose={close} />}
      <CancelMembershipAlert
        open={open === "cancel"}
        onOpenChange={toggle}
        membership={membership}
        label={label}
        pending={pending === "cancel"}
        onConfirm={() => closeWhen(cancel())}
      />
    </>
  )
}

/** The desks and rooms this membership holds. */
export function MembershipAssignments({ membership }: Readonly<{ membership: MembershipDto }>) {
  return (
    <AssignmentsSection
      // Cancelling or moving the end date ends assignments too, so load them again.
      key={`${membership.updatedAt} ${membership.status} ${membership.endsAt} ${membership.cancelledAt}`}
      membership={membership}
      assignBlocker={assignBlocker(membership)}
    />
  )
}
