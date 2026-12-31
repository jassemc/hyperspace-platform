"use client"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { BookingCreditChoiceDto, BookingCreditReturnDto } from "@/lib/service/HsService"
import { creditQuestion, creditReturn, type AnswerPrice } from "./credit-question"

function Answer({ label, price }: Readonly<{ label: string; price: AnswerPrice }>) {
  return (
    <div className="flex items-start justify-between gap-4 border-t py-2.5">
      <dt>{label}</dt>
      <dd className="min-w-0 text-right">
        <span className="block font-extrabold tabular-nums">{price.total}</span>
        {price.parts && <span className="block text-sm text-muted-foreground wrap-anywhere">{price.parts}</span>}
      </dd>
    </div>
  )
}

/** Credits are never spent without someone agreeing, so a booking that could use them asks. */
export function CreditQuestionDialog({
  choice,
  customer,
  payLabel,
  pending,
  onAnswer,
  onBack,
}: Readonly<{
  choice: BookingCreditChoiceDto
  customer: string | null
  /** The answer that uses no credits: "Keep the price" on a booking that has one. Left out when nothing else is saved. */
  payLabel?: string
  pending: boolean
  onAnswer: (useCredits: boolean) => void
  /** Closed without an answer: nothing is saved. */
  onBack: () => void
}>) {
  const asked = creditQuestion(choice, customer)
  return (
    <AlertDialog open onOpenChange={(open) => !open && !pending && onBack()}>
      <AlertDialogContent>
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle className="text-2xl font-extrabold tracking-tight">Use credits for this booking?</AlertDialogTitle>
          <AlertDialogDescription className="text-base text-foreground">
            {asked.have} {asked.take}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <dl className="border-b">
          {asked.withCredits && <Answer label="With credits" price={asked.withCredits} />}
          {asked.withoutCredits && <Answer label="Without credits" price={asked.withoutCredits} />}
        </dl>
        {!asked.withoutCredits && <p>This room has no price, so it can only be booked with credits.</p>}
        {asked.invoice && <p className="text-sm">{asked.invoice}</p>}
        <div className="flex flex-wrap gap-2.5">
          {asked.withoutCredits && payLabel && (
            <Button type="button" variant="outline" size="touch" className="flex-1" disabled={pending} onClick={() => onAnswer(false)}>
              {payLabel}
            </Button>
          )}
          <Button type="button" size="touch" className="flex-1" disabled={pending} onClick={() => onAnswer(true)}>
            {asked.use}
          </Button>
        </div>
        <Button type="button" variant="ghost" size="touch" disabled={pending} onClick={onBack}>
          {pending ? "Saving…" : payLabel ? "Go back without saving" : "Keep the price"}
        </Button>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** The other way round: the booking is paid in money again. */
export function CreditReturnDialog({
  choice,
  pending,
  onConfirm,
  onBack,
}: Readonly<{ choice: BookingCreditReturnDto; pending: boolean; onConfirm: () => void; onBack: () => void }>) {
  const asked = creditReturn(choice)
  return (
    <AlertDialog open onOpenChange={(open) => !open && !pending && onBack()}>
      <AlertDialogContent>
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle className="text-2xl font-extrabold tracking-tight">Give the credits back?</AlertDialogTitle>
          <AlertDialogDescription className="text-base text-foreground">{asked.back}</AlertDialogDescription>
        </AlertDialogHeader>
        {asked.lost && <p className="font-bold">{asked.lost}</p>}
        <dl className="border-b">
          <Answer label="Price now" price={asked.now} />
          <Answer label="Price after" price={asked.after} />
        </dl>
        <p className="text-sm">The next invoice or receipt takes the new price into account.</p>
        <Button type="button" size="touch" disabled={pending} onClick={onConfirm}>
          {asked.giveBack}
        </Button>
        <Button type="button" variant="ghost" size="touch" disabled={pending} onClick={onBack}>
          {pending ? "Saving…" : "Keep the credits"}
        </Button>
      </AlertDialogContent>
    </AlertDialog>
  )
}
