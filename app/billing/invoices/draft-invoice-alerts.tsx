"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { InvoiceDto } from "@/lib/service/HsService"
import { discardDraftAction, issueInvoiceAction } from "./actions"
import { discardWords, draftProblem, ISSUE_WORDS } from "./invoice-actions"

type Refusal = ReturnType<typeof draftProblem>
type Draft = Pick<InvoiceDto, "id" | "autoRenewal">

interface AlertProps {
  draft: Draft
  open: boolean
  onOpenChange: (open: boolean) => void
  /** After it is done; the lists and the invoice's page load again by themselves. */
  onDone?: () => void
}

const idOf = ({ id }: Draft) => {
  const data = new FormData()
  data.set("id", id)
  return data
}

/** A refusal stays in the dialog: the way out can be a link, which a passing message cannot hold. */
function Refused({ refusal }: Readonly<{ refusal: Refusal | null }>) {
  if (!refusal) return null
  return (
    <p role="alert" className="text-sm font-medium text-destructive">
      {refusal.message}
      {refusal.link && (
        <>
          {" "}
          <Link href={refusal.link.href} prefetch={false} className="underline underline-offset-4">
            {refusal.link.label}
          </Link>
        </>
      )}
    </p>
  )
}

/** Issuing gives the number, which cannot be taken back, so it always confirms first. */
export function IssueDraftAlert({ draft, open, onOpenChange, onDone }: Readonly<AlertProps>) {
  const [pending, setPending] = useState(false)
  const [refusal, setRefusal] = useState<Refusal | null>(null)

  const issue = async () => {
    setPending(true)
    setRefusal(null)
    try {
      const result = await issueInvoiceAction({}, idOf(draft))
      if (result.success) {
        toast.success(result.number ? `Invoice ${result.number} issued` : "Invoice issued")
        onOpenChange(false)
        onDone?.()
      } else {
        setRefusal(draftProblem(result, "The draft could not be issued."))
      }
    } catch {
      setRefusal({ message: "No answer came back, so this may or may not be issued. Check the list before you try again." })
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) setRefusal(null); onOpenChange(next) }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Issue this invoice?</AlertDialogTitle>
          <AlertDialogDescription>{ISSUE_WORDS}</AlertDialogDescription>
        </AlertDialogHeader>
        <Refused refusal={refusal} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Not yet</AlertDialogCancel>
          <Button disabled={pending} onClick={issue}>
            {pending ? "Issuing..." : "Issue invoice"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** A discarded draft is gone, so it always confirms first. */
export function DiscardDraftAlert({ draft, open, onOpenChange, onDone }: Readonly<AlertProps>) {
  const [pending, setPending] = useState(false)
  const [refusal, setRefusal] = useState<Refusal | null>(null)

  const discard = async () => {
    setPending(true)
    setRefusal(null)
    try {
      const result = await discardDraftAction({}, idOf(draft))
      if (result.success) {
        toast.success("Draft discarded")
        onOpenChange(false)
        onDone?.()
      } else {
        setRefusal(draftProblem(result, "The draft could not be discarded."))
      }
    } catch {
      setRefusal({ message: "No answer came back, so this may or may not be discarded. Check the list before you try again." })
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) setRefusal(null); onOpenChange(next) }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard this draft?</AlertDialogTitle>
          <AlertDialogDescription>{discardWords(draft)}</AlertDialogDescription>
        </AlertDialogHeader>
        <Refused refusal={refusal} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={discard}>
            {pending ? "Discarding..." : "Discard draft"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
