"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { CustomerPicker } from "@/components/form/customer-picker"
import { FormDialog } from "@/components/form/form-dialog"
import { newPersonGap } from "@/components/form/new-person"
import { readList } from "@/components/form/read-list"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import type { BookingDto, BookingQuoteDto, ResourceDto } from "@/lib/service/HsService"
import { withDoubt } from "@/lib/action-state"
import { wallClockToUtcMs } from "@/lib/slots"
import { checkFreeChangeAction, createBookingAction, updateBookingAction, validateBookingAction, type ActionState, type FreeChangeState } from "./actions"
import { BookingDiscount } from "./booking-discount"
import { BookingExtras } from "./booking-extras"
import { seedCustomer, seedSlot, type BookingPrefill } from "./booking-form-seed"
import { BookingMoreFields } from "./booking-more-fields"
import { FreeBooking, type FreeReasonChoice } from "./free-booking"
import { freeChangeNote, freeChangeSummary, withoutCreditsLabel } from "./free-change"
import { CreditQuestionDialog } from "./credit-question-dialog"
import { blockingProblem, BOOKING_DOUBTS, BOOKING_FORM_PROBLEMS } from "./booking-problems"
import { missingParts, quoteSummary } from "./booking-quote"
import { choiceOf, choiceProblem } from "./discount-lookup"
import { BookingRoomPicker } from "./booking-room-picker"
import { pastQuestion } from "./booking-rules"
import { PastBookingAlert } from "./past-booking-alert"
import { guestsProblem } from "./guests"
import type { SlotDraft } from "./slot-draft"
import { BOOKING_STATUS_LABELS } from "./booking-status"
import { BookingSummary, type PriceCheck } from "./booking-summary"
import { BookingTimeField } from "./booking-time-field"
import { askedCode } from "./booking-value"
import { bookingDuration, bookingWhen } from "./booking-when"
import { useBookingDiscounts } from "./use-booking-discounts"
import { noShowBlocker } from "./use-booking-mutations"

const loadRooms = () => readList("roomsToBook")

interface BookingFormDialogProps {
  isOpen: boolean
  onClose: () => void
  editingBooking?: BookingDto | null
  prefill?: BookingPrefill
  /** Zone every wall-clock string in this form is written in. */
  timeZone: string
}

function messageFor(state: ActionState, fallback: string): string {
  return (state.problemType && BOOKING_FORM_PROBLEMS[state.problemType]) || state.error || fallback
}

/** New and edited bookings. Mount it only while open: it starts from its props once. */
export function BookingFormDialog(props: Readonly<BookingFormDialogProps>) {
  return props.isOpen ? <BookingForm {...props} /> : null
}

function BookingForm({
  onClose,
  editingBooking,
  prefill,
  timeZone,
}: Readonly<BookingFormDialogProps>) {
  const editing = Boolean(editingBooking)
  const { save, pending, error, state } = useFormSave<ActionState>({
    action: editing ? updateBookingAction : createBookingAction,
    done: ({ note }) => {
      const words = editing ? "Booking saved" : "Booking created"
      return note ? `${words}. ${note}` : words
    },
    problems: BOOKING_FORM_PROBLEMS,
    fallback: "The booking could not be saved.",
    onClose,
  })

  const router = useRouter()
  // So the page behind shows if it is saved after all.
  useEffect(() => {
    if (state.unsure) router.refresh()
  }, [state, router])

  const { items, failed: roomsFailed } = useList<ResourceDto>(loadRooms)
  const rooms = items ?? []
  const [resourceId, setResourceId] = useState(editingBooking?.resourceId ?? prefill?.resourceId ?? "")
  const [customer, setCustomer] = useState(() => seedCustomer(editingBooking, prefill))
  const [slot, setSlot] = useState<SlotDraft | null>(() => seedSlot(editingBooking, prefill, timeZone))
  const [timeWrong, setTimeWrong] = useState<string | null>(null)
  const [extraIds, setExtraIds] = useState(() => (editingBooking?.extras ?? []).map(({ extraId }) => extraId))
  const heldVoucher = editingBooking?.voucherCode ?? null
  const [choice, setChoice] = useState(() => (editingBooking ? choiceOf(editingBooking) : null))
  const [title, setTitle] = useState(editingBooking?.title ?? "")
  const [notes, setNotes] = useState(editingBooking?.notes ?? "")
  const [guests, setGuests] = useState((editingBooking?.guests ?? []).join("\n"))
  const [isFree, setIsFree] = useState(editingBooking?.isFree ?? false)
  const [freeReason, setFreeReason] = useState<FreeReasonChoice>(editingBooking?.freeReason ?? "")
  // What was sent when the question came back: the answer goes with the same fields.
  const [sent, setSent] = useState<FormData | null>(null)
  /** Waits for a yes, because its time has passed. */
  const [held, setHeld] = useState<FormData | null>(null)
  const [leftOpen, setLeftOpen] = useState<ActionState["creditQuestion"]>()
  const question = state.creditQuestion === leftOpen ? undefined : state.creditQuestion

  const room = rooms.find(({ id }) => id === resourceId)
  const discounts = useBookingDiscounts(room, editingBooking ? (askedCode(editingBooking)?.code ?? null) : null)
  const unfit = choiceProblem(choice, room, heldVoucher)
  const roomName = room?.name ?? editingBooking?.resource.name ?? prefill?.resourceName ?? null
  // The typed times can be half a pair, which is not a time to book.
  const time = slot?.startsAt && slot.endsAt ? slot : null

  // An edit sends its times only when they moved: any time sent counts as a
  // move, which re-prices the booking and is refused on one that is over.
  const original = useMemo(() => seedSlot(editingBooking, undefined, timeZone), [editingBooking, timeZone])
  const timesChanged = time !== null && (time.startsAt !== original?.startsAt || time.endsAt !== original?.endsAt)

  // Price check for a new booking, and for an edit that makes it free or paid.
  // Any other edit has none.
  const freeChanged = editingBooking !== null && editingBooking !== undefined && isFree !== editingBooking.isFree
  const formRef = useRef<HTMLFormElement>(null)
  const [answer, setAnswer] = useState<{ asked: string; result: FreeChangeState } | null>(null)
  const missing = missingParts({ room: resourceId !== "", customer: customer !== null || editing, time: time !== null }) ?? newPersonGap(customer?.person)
  const choices = JSON.stringify([resourceId, customer?.id, customer?.person?.email, time, [...extraIds].sort(), choice && ("voucherCode" in choice ? choice.voucherCode : choice.discountId), freeChanged])
  // Nothing to price at a time the form already marks wrong.
  const asked = (editing && !freeChanged) || missing || blockingProblem(timeWrong, { editing, timesChanged }) || unfit ? null : choices
  // A refusal stands only until something it may have been about changes.
  const [savedWith, setSavedWith] = useState<string | null>(null)
  const refusal = savedWith === choices ? error : null
  const check = useCallback(async (question: string, isCancelled: () => boolean) => {
    if (!formRef.current) return
    const data = new FormData(formRef.current)
    const ask = () => {
      if (editing) return checkFreeChangeAction(data)
      // The check gives the normal price, also while a free booking has no reason yet.
      data.delete("isFree")
      return validateBookingAction({}, data)
    }
    const result = await ask().catch((): FreeChangeState => ({ error: "The price could not be checked." }))
    if (!isCancelled()) setAnswer({ asked: question, result })
  }, [editing])
  useEffect(() => {
    if (!asked) return
    let cancelled = false
    const timer = setTimeout(() => check(asked, () => cancelled), 400)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [asked, check])

  const priceCheck = (): PriceCheck | null => {
    if (unfit || (editing ? !freeChanged : timeWrong)) return null
    if (!asked) return { state: "idle" }
    // An answer to an earlier choice never shows as the price of this one.
    if (answer?.asked !== asked) return { state: "checking" }
    if (!answer.result.success) return { state: "refused", message: messageFor(withDoubt(answer.result, state.unsure, editing ? BOOKING_DOUBTS.update : BOOKING_DOUBTS.create), "This booking is not possible.") }
    if (editing) return { state: "ready", summary: freeChangeSummary(isFree, answer.result.freeChange?.price ?? null) }
    return { state: "ready", summary: quoteSummary(answer.result.quote as BookingQuoteDto, isFree, choice && "code" in choice ? choice.code : undefined) }
  }

  const iso = (wallClock: string) =>
    new Date(wallClockToUtcMs(wallClock.slice(0, 10), wallClock.slice(11), timeZone)).toISOString()
  const period = time && { startsAt: iso(time.startsAt), endsAt: iso(time.endsAt) }
  const words = period && bookingWhen(period, timeZone)

  const when = () => {
    if (!period || !words) return null
    if (period.endsAt <= period.startsAt) return "The end is before the start"
    return (
      <>
        {words.day}
        <br />
        {words.time}, {bookingDuration(period)}
      </>
    )
  }

  const send = (data: FormData) => {
    setHeld(null)
    setSavedWith(choices)
    setSent(data)
    save(data)
  }
  // An edit that leaves the time alone has nothing to ask.
  const passed = () => (period && period.endsAt > period.startsAt && (!editing || timesChanged) ? pastQuestion(period) : null)
  const heldQuestion = held && passed()

  // Companies are who gets rooms for free, so there it stands in sight.
  const forCompany = customer?.kind === "company"
  const changeCustomer = (next: typeof customer) => {
    // The question moves out of sight with the company, and its answer must not stay behind.
    if (forCompany !== (next?.kind === "company")) {
      setIsFree(false)
      setFreeReason("")
    }
    setCustomer(next)
  }
  const waits = editingBooking?.status === "pending"
  const freeBooking =
    !editing || editingBooking?.status === "confirmed" ? (
      <FreeBooking checked={isFree} onCheckedChange={setIsFree} reason={freeReason} onReasonChange={setFreeReason} was={editingBooking ?? undefined} />
    ) : waits ? (
      <p className="text-sm text-muted-foreground">Free or paid is chosen when you confirm.</p>
    ) : undefined
  const change = freeChanged && answer?.asked === asked ? answer?.result.freeChange : undefined
  const changeNote = change && freeChangeNote(!isFree, isFree, change.billed)

  return (
    <FormDialog
      title={editing ? "Edit booking" : "New booking"}
      onClose={onClose}
      onSubmit={(data) => (passed() ? setHeld(data) : send(data))}
      formRef={formRef}
      aside={
        <BookingSummary
          room={roomName}
          customer={customer?.title ?? null}
          when={when()}
          price={priceCheck()}
          missing={missing ?? blockingProblem(timeWrong, { editing, timesChanged }) ?? unfit ?? (isFree && !freeReason ? "Choose why it is free." : null) ?? (guestsProblem(guests) && "Correct the list of guests.")}
          error={state.unsure ? null : refusal}
          submitLabel={editing ? "Save changes" : "Create booking"}
          pending={pending}
        >
          {/* Here and not as the error, which goes with the next click: then staff would book a second time. */}
          {state.unsure && !pending && (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {refusal ?? "An earlier try may be saved already. Look at the bookings before you save again."}
            </p>
          )}
          {changeNote && <p className="text-sm font-semibold">{changeNote}</p>}
          {editing && timesChanged && !isFree && (
            <p className="text-sm font-semibold">The new time is priced at today’s rates, so the price can change.</p>
          )}
        </BookingSummary>
      }
    >
      {held && heldQuestion && words && (
        <PastBookingAlert
          question={heldQuestion}
          when={`${words.day}, ${words.time}`}
          onConfirm={() => send(held)}
          onBack={() => setHeld(null)}
        />
      )}
      {question && sent && (
        <CreditQuestionDialog
          choice={question}
          customer={customer?.title ?? null}
          payLabel={withoutCreditsLabel({ editing, freeChanged })}
          pending={pending}
          onAnswer={(useCredits) => {
            sent.set("useCredits", useCredits ? "yes" : "no")
            save(sent)
          }}
          onBack={() => setLeftOpen(question)}
        />
      )}
      {editingBooking && (
        <>
          <input type="hidden" name="id" value={editingBooking.id} />
          {/* Tell one that was left alone from one that was taken off. */}
          <input type="hidden" name="currentDiscountId" value={editingBooking.discount?.discountId ?? ""} />
          <input type="hidden" name="currentVoucherCode" value={heldVoucher ?? ""} />
        </>
      )}
      {/* The times carry no zone, so the action needs to be told (actions.ts:toUtcIso). */}
      <input type="hidden" name="timeZone" value={timeZone} />
      {timesChanged && (
        <>
          <input type="hidden" name="startsAt" value={time.startsAt} />
          <input type="hidden" name="endsAt" value={time.endsAt} />
        </>
      )}

      <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
        <BookingRoomPicker
          rooms={rooms}
          failed={roomsFailed}
          value={resourceId}
          fallbackName={roomName ?? undefined}
          onChange={(id) => {
            setResourceId(id)
            // A time, or a discount, of another room means nothing here. A voucher stays, and says if it does not fit.
            setSlot(null)
            setChoice((now) => (now && "voucherCode" in now ? now : null))
          }}
          locked={editing ? "To change the room, cancel this booking and make a new one." : undefined}
        />
        {(customer || !editing) && (
          <CustomerPicker addNew value={customer} onChange={changeCustomer} locked={editing ? "The customer stays the same." : undefined} />
        )}
      </div>
      {forCompany && freeBooking}

      <BookingTimeField
        resourceId={resourceId}
        timeZone={timeZone}
        value={slot}
        onChange={setSlot}
        excludeBookingId={editingBooking?.id}
        reloadOn={state}
        maybeSaved={state.unsure && !editing}
        onProblem={setTimeWrong}
      />

      {/* While the rooms load, every booked extra would read as no longer offered. */}
      {(items || roomsFailed) && (
        <BookingExtras
          room={room}
          value={extraIds}
          onChange={setExtraIds}
          editing={editing}
          initialExtraIds={(editingBooking?.extras ?? []).map(({ extraId }) => extraId)}
        />
      )}

      {editingBooking && (
        <div>
          <p className="text-lg font-bold">Status</p>
          <p className="mt-1">{BOOKING_STATUS_LABELS[editingBooking.status] ?? editingBooking.status}</p>
          {noShowBlocker(editingBooking) === null && (
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" name="markNoShow" className="size-5 accent-primary" />
              The customer did not come
            </label>
          )}
        </div>
      )}

      <BookingMoreFields
        defaultOpen={editing}
        title={title}
        onTitleChange={setTitle}
        notes={notes}
        onNotesChange={setNotes}
        guests={guests}
        onGuestsChange={setGuests}
        free={forCompany ? undefined : freeBooking}
      >
        <BookingDiscount
          room={room}
          offered={discounts.offered}
          loading={discounts.loading}
          failed={discounts.failed}
          note={discounts.note}
          problem={unfit}
          value={choice}
          onChange={setChoice}
          kept={editingBooking?.discount}
          held={heldVoucher}
          waiting={waits}
        />
      </BookingMoreFields>
    </FormDialog>
  )
}
