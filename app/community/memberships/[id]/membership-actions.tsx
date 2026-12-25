"use client"

import { useState } from "react"
import { AssignmentsSection } from "@/components/assignments/assignments-section"
import { Button } from "@/components/ui/button"
import type { MembershipDto } from "@/lib/service/HsService"
import { CancelMembershipAlert } from "../cancel-membership-alert"
import { MembershipFormDialog } from "../membership-form-dialog"
import { PauseMembershipDialog } from "../pause-membership-dialog"
import { RenewMembershipAlert } from "../renew-membership-alert"
import { ResumeMembershipAlert } from "../resume-membership-alert"
import { assignBlocker, useMembershipMutations } from "../use-membership-mutations"

const quiet = { variant: "outline", size: "touch" } as const

/** Only what this membership allows now. */
export function MembershipActions({ membership }: Readonly<{ membership: MembershipDto }>) {
  const [open, setOpen] = useState<"edit" | "renew" | "pause" | "resume" | "cancel" | null>(null)
  const close = () => setOpen(null)
  const toggle = (next: boolean) => !next && close()
  const { label, pending, canRenew, canPause, canResume, canCancel, renew, pause, resume, cancel } =
    useMembershipMutations(membership)
  const closeWhen = async (done: Promise<boolean>) => {
    if (await done) close()
  }

  return (
    <>
      <Button size="touch" onClick={() => setOpen("edit")}>
        Edit
      </Button>
      {canRenew && (
        <Button {...quiet} onClick={() => setOpen("renew")}>
          Renew
        </Button>
      )}
      {canPause && (
        <Button {...quiet} onClick={() => setOpen("pause")}>
          Pause
        </Button>
      )}
      {canResume && (
        <Button {...quiet} onClick={() => setOpen("resume")}>
          Resume
        </Button>
      )}
      {canCancel && (
        <Button {...quiet} className="text-destructive" onClick={() => setOpen("cancel")}>
          Cancel membership
        </Button>
      )}

      {open === "edit" && <MembershipFormDialog isOpen onClose={close} editingMembership={membership} />}
      <RenewMembershipAlert
        open={open === "renew"}
        onOpenChange={toggle}
        label={label}
        pending={pending === "renew"}
        onConfirm={() => closeWhen(renew())}
      />
      {open === "pause" && (
        <PauseMembershipDialog
          open
          onOpenChange={toggle}
          pending={pending === "pause"}
          onConfirm={(fields) => closeWhen(pause(fields))}
        />
      )}
      {open === "resume" && (
        <ResumeMembershipAlert
          open
          onOpenChange={toggle}
          label={label}
          pending={pending === "resume"}
          onConfirm={(fields) => closeWhen(resume(fields))}
        />
      )}
      <CancelMembershipAlert
        open={open === "cancel"}
        onOpenChange={toggle}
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
      anchor={{ kind: "membership", membership }}
      open
      assignBlocker={assignBlocker(membership)}
    />
  )
}
