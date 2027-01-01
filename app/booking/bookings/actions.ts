"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import {
  createBooking,
  updateBooking,
  cancelBooking,
  confirmBooking,
  setBookingArrival,
  setBookingCredits,
  undoNoShow,
  bringBackBooking,
  getBringBackPreview,
  getConfirmBookingCreditChoice,
  getCreateBookingCreditChoice,
  getUpdateBookingCreditChoice,
  validateBooking,
  getResource,
  getBookingCalendar,
  getBookingCreditOptions,
  getCompany,
  getListCredits,
  getListOpportunities,
  getMember,
} from "@/lib/service"
import type {
  BookingCalendarDto,
  BookingCreditChoiceDto,
  BookingCreditOptionsDto,
  BookingDto,
  BookingPriceOptionDto,
  BringBackPreviewDto,
  ConfirmBookingDto,
  CreateBookingDto,
  CreditTransactionDto,
  OpportunityDto,
  ResourceDto,
  UpdateBookingDto,
} from "@/lib/service/HsService"
import { postedPerson } from "@/components/form/new-person"
import { lostReasonGap } from "@/app/community/opportunities/lost-reason"
import { differentContact } from "@/app/community/opportunities/request-contact"
import { buildBoard, type Board } from "@/app/today/board"
import { rangeFor } from "@/components/booking/calendar/types"
import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { type ActionState as SaveState, clearableText, problem, text, withDoubt } from "@/lib/action-state"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { dayKey } from "@/lib/format"
import { wallClockToUtcMs } from "@/lib/slots"
import { pageResult } from "@/lib/search-params"
import { BOOKING_DOUBTS, withVoucherSentence } from "./booking-problems"
import { bringBackRefusal } from "./bring-back"
import { unusedVoucher } from "./booking-quote"
import { guestNames } from "./guests"
import { postedChange } from "./posted-discount"

export type ActionState = SaveState & {
  /** Set by the dry-run check so the form can show the quote before committing. */
  quote?: unknown
  /** Nothing is saved yet: the customer has credits this booking could use, and staff say if it does. */
  creditQuestion?: BookingCreditChoiceDto
  /** Said with the news that it is saved. */
  note?: string
}

/** The answer to `creditQuestion`; undefined while it was not asked. */
function creditAnswer(formData: FormData): boolean | undefined {
  const answer = formData.get("useCredits")
  return answer === null ? undefined : answer === "yes"
}

/** The question to put before saving, or null when there is none or it is answered. */
async function questionFor(
  answer: boolean | undefined,
  ask: () => Promise<BookingCreditChoiceDto>,
): Promise<ActionState | null> {
  if (answer !== undefined) return null
  const choice = await ask()
  return choice.newCredits > 0 ? { creditQuestion: choice } : null
}

/**
 * A wall-clock value ("2026-08-26T09:00") has no zone of its own.
 * `new Date(value)` therefore parses it in *this process's* zone, which
 * makes the same string mean a different instant depending on where the
 * server happens to run. The form now writes a hidden `timeZone` on
 * every submission (booking-form-dialog.tsx emits it unconditionally),
 * so the zone-less branch below is unreachable from this app; it stays
 * as a guard for a hand-rolled or partial FormData rather than silently
 * throwing, and costs nothing.
 */
function toUtcIso(value: string, timeZone: string | undefined): string {
  if (timeZone) {
    const [date, hhmm] = value.split("T")
    if (date && hhmm) {
      return new Date(wallClockToUtcMs(date, hhmm.slice(0, 5), timeZone)).toISOString()
    }
  }
  return new Date(value).toISOString()
}

function revalidate() {
  revalidatePath("/today")
  revalidatePath("/booking/bookings")
  // A new booking can bring a new person.
  revalidatePath("/community/members")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  revalidatePath(COMPANY_ROUTE_PATTERN, "page")
  revalidateTag("stats:bookings")
  // Member and company status consider booking charges.
  revalidateTag("stats:members")
  revalidateTag("stats:companies")
  // Answering a website request wins its lead or brings it back.
  revalidatePath("/community/opportunities")
  revalidateTag("stats:opportunities")
  revalidateTag(STATS_CACHE_TAGS.charges)
}

/** Why a booking was not saved. Once it was `sent`, a failure without a clear answer may have saved it all the same. */
function refused(error: unknown, fallback: string, sent: boolean, unclear: string): ActionState {
  const state = withVoucherSentence(problem(error, fallback))
  if (!sent || !mayBeSaved(error)) return state
  revalidate()
  return { ...state, error: `No clear answer came back, so ${unclear} before you try again.`, unsure: true }
}

function bookingPayload(formData: FormData): CreateBookingDto | { error: string } {
  const resourceId = text(formData, "resourceId")
  const startsAt = text(formData, "startsAt")
  const endsAt = text(formData, "endsAt")
  const memberId = text(formData, "memberId")
  const companyId = text(formData, "companyId")
  const newPerson = postedPerson(formData)
  // Written unconditionally by the form — see booking-form-dialog.tsx.
  const timeZone = text(formData, "timeZone")

  if (!resourceId) return { error: "Select a resource" }
  if (!startsAt) return { error: "Start time is required" }
  if (!endsAt) return { error: "End time is required" }

  const startsAtUtc = toUtcIso(startsAt, timeZone)
  const endsAtUtc = toUtcIso(endsAt, timeZone)
  if (new Date(endsAtUtc) <= new Date(startsAtUtc)) {
    return { error: "The end time must be after the start time" }
  }
  // The customer is a member XOR a company — the API refuses both AND
  // neither, so the form has to as well. Neither was reachable through
  // the "walk-in" option, which always 422'd.
  if (memberId && companyId) {
    return { error: "A booking belongs to a person or a company, not both" }
  }
  if (!memberId && !companyId && !newPerson) {
    return { error: "Choose a person or a company" }
  }
  const isFree = formData.get("isFree") === "on"
  const freeReason = text(formData, "freeReason")
  if (isFree && !freeReason) return { error: "Pick a reason for the free booking" }

  return {
    resourceId,
    memberId,
    companyId,
    newPerson,
    startsAt: startsAtUtc,
    endsAt: endsAtUtc,
    title: text(formData, "title"),
    notes: text(formData, "notes"),
    guests: guestNames(text(formData, "guests") ?? ""),
    extraIds: formData.getAll("extraIds").map(String).filter(Boolean),
    isFree,
    freeReason: isFree ? (freeReason as CreateBookingDto["freeReason"]) : undefined,
    // "No discount" posts "" — `text` turns that into `undefined`, which
    // is exactly what an absent discountId means to the API.
    discountId: text(formData, "discountId"),
    voucherCode: isFree ? undefined : text(formData, "voucherCode"),
    useCredits: creditAnswer(formData),
  }
}

/** Dry run: prices the booking and surfaces conflicts without creating it. */
export async function validateBookingAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const payload = bookingPayload(formData)
    if ("error" in payload) return { success: false, error: payload.error }

    const quote = await validateBooking(payload)
    return { success: true, quote }
  } catch (error) {
    return withVoucherSentence(problem(error, "The booking is not valid"))
  }
}

export async function createBookingAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  return withDoubt(await create(formData), prevState.unsure, BOOKING_DOUBTS.create)
}

async function create(formData: FormData): Promise<ActionState> {
  let sent = false
  try {
    const payload = bookingPayload(formData)
    if ("error" in payload) return { success: false, error: payload.error }

    // A free booking uses no credits, and someone new has none.
    const question = payload.isFree || payload.newPerson
      ? null
      : await questionFor(payload.useCredits, () => getCreateBookingCreditChoice(payload))
    if (question) return question

    sent = true
    const booking = await createBooking(payload)
    revalidate()
    return { success: true, note: unusedVoucher(booking, payload) ?? undefined }
  } catch (error) {
    return refused(error, "Failed to create booking", sent, "the booking may or may not be saved. Look at the bookings")
  }
}

/**
 * Free or paid, only when the edit changed it: the form posts how the booking
 * was, and nothing for one that waits, which becomes free or paid on confirming.
 */
function freeChange(formData: FormData): Pick<UpdateBookingDto, "isFree" | "freeReason"> | { error: string } {
  const was = text(formData, "currentIsFree")
  if (!was) return {}
  const isFree = formData.get("isFree") === "on"
  if (!isFree) return was === "yes" ? { isFree } : {}

  const freeReason = text(formData, "freeReason") as UpdateBookingDto["freeReason"]
  if (!freeReason) return { error: "Pick a reason for the free booking" }
  return was === "yes" && freeReason === text(formData, "currentFreeReason") ? {} : { isFree, freeReason }
}

function updatePayload(formData: FormData): UpdateBookingDto | { error: string } {
  const startsAt = text(formData, "startsAt")
  const endsAt = text(formData, "endsAt")
  const timeZone = text(formData, "timeZone")

  // Both or neither. The API refuses one alone with
  // `reschedule_requires_both`, so failing here saves a round trip and
  // says it in the form's own words.
  if (Boolean(startsAt) !== Boolean(endsAt)) {
    return { error: "Pick both a start and an end time" }
  }
  if (startsAt && endsAt) {
    const startUtc = toUtcIso(startsAt, timeZone)
    const endUtc = toUtcIso(endsAt, timeZone)
    if (new Date(endUtc) <= new Date(startUtc)) {
      return { error: "The end time must be after the start time" }
    }
  }

  const free = freeChange(formData)
  if ("error" in free) return free
  const change = postedChange(formData)
  // A free booking uses no voucher, so a new one is not sent.
  if (change.voucherCode && formData.get("isFree") === "on") delete change.voucherCode

  return {
    // `clearableText`, not `text`: an emptied note must reach the API
    // as "" so it actually clears — see the helper above.
    title: clearableText(formData, "title"),
    notes: clearableText(formData, "notes"),
    guests: formData.has("guests") ? guestNames(clearableText(formData, "guests") ?? "") : undefined,
    status: formData.get("markNoShow") === "on" ? "no_show" : undefined,
    startsAt: startsAt ? toUtcIso(startsAt, timeZone) : undefined,
    endsAt: endsAt ? toUtcIso(endsAt, timeZone) : undefined,
    // Only when they were changed: `[]` then means "remove all". Sent as
    // they were, a booking marked as a no-show would refuse the whole edit.
    extraIds:
      formData.get("extrasEdited") === "1"
        ? formData.getAll("extraIds").map(String).filter(Boolean)
        : undefined,
    ...change,
    useCredits: creditAnswer(formData),
    ...free,
  }
}

export interface FreeChangeState extends ActionState {
  /** What the booking would cost then, and whether a document already holds its charge. */
  freeChange?: { price: BookingPriceOptionDto | null; billed: boolean }
}

/** Dry run of an edit that makes a booking free, or paid again. */
export async function checkFreeChangeAction(formData: FormData): Promise<FreeChangeState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Booking ID is required" }
    // The reason changes no price, and may not be chosen yet.
    if (!text(formData, "freeReason")) formData.set("freeReason", "goodwill")
    const payload = updatePayload(formData)
    if ("error" in payload) return { success: false, error: payload.error }

    const { withoutCredits, withCredits, invoiceNumber } = await getUpdateBookingCreditChoice(id, payload)
    return { success: true, freeChange: { price: withoutCredits ?? withCredits, billed: invoiceNumber !== null } }
  } catch (error) {
    return withVoucherSentence(problem(error, "The price could not be checked"))
  }
}

/**
 * Title, notes, a no-show mark, free or paid, and — when both times are
 * present — a reschedule. Confirming and cancelling keep their own endpoints.
 */
export async function updateBookingAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  return withDoubt(await update(formData), prevState.unsure, BOOKING_DOUBTS.update)
}

async function update(formData: FormData): Promise<ActionState> {
  let sent = false
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Booking ID is required" }

    const data = updatePayload(formData)
    if ("error" in data) return { success: false, error: data.error }

    const question = await questionFor(data.useCredits, () => getUpdateBookingCreditChoice(id, data))
    if (question) return question

    sent = true
    const booking = await updateBooking(id, data)
    revalidate()
    const voucher = { voucherCode: text(formData, "voucherCode"), before: text(formData, "currentVoucherCode") }
    return { success: true, note: unusedVoucher(booking, voucher) ?? undefined }
  } catch (error) {
    return refused(error, "Failed to update booking", sent, "the changes may or may not be saved. Look at the booking")
  }
}

export async function confirmBookingAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  return withDoubt(await confirm(formData), prevState.unsure, BOOKING_DOUBTS.confirm)
}

async function confirm(formData: FormData): Promise<ActionState> {
  let sent = false
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Booking ID is required" }

    const isFree = formData.get("isFree") === "on"
    const freeReason = text(formData, "freeReason")
    if (isFree && !freeReason) return { success: false, error: "Pick a reason for the free booking" }
    // Without either, the API keeps the discount that was chosen while the
    // request waited; "" takes that one off. Never sends `discountCode`: the
    // code the customer typed is already one of these two.
    const voucherCode = text(formData, "voucherCode")
    const discountId = clearableText(formData, "discountId")
    const data: ConfirmBookingDto = {
      ...(isFree ? { isFree, freeReason: freeReason as ConfirmBookingDto["freeReason"] } : {}),
      ...(voucherCode ? { voucherCode } : discountId === undefined ? {} : { discountId: discountId || null }),
      useCredits: creditAnswer(formData),
    }
    const question = isFree
      ? null
      : await questionFor(data.useCredits, () => getConfirmBookingCreditChoice(id, data))
    if (question) return question

    sent = true
    const booking = await confirmBooking(id, data)
    revalidate()
    return { success: true, note: unusedVoucher(booking, data) ?? undefined }
  } catch (error) {
    return refused(error, "Failed to confirm booking", sent, "the booking may or may not be confirmed. Look at it")
  }
}

/** Read again when it is asked: another booking may have used the credits since the panel opened. */
export async function getCreditOptionsAction(id: string): Promise<BookingCreditOptionsDto | null> {
  return loadOrNull("the credits of the booking", getBookingCreditOptions(id))
}

/** Pays a confirmed booking with credits, or in money again. */
export async function setBookingCreditsAction(id: string, useCredits: boolean): Promise<ActionState> {
  try {
    await setBookingCredits(id, { useCredits })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to change the credits")
  }
}

/**
 * Flags a past booking as a no-show. PATCH /bookings is the only route
 * that writes this status; the API itself refuses members
 * (`no_show_requires_staff`) and future bookings (`no_show_before_start`).
 */
export async function markNoShowAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Booking ID is required" }

    await updateBooking(id, { status: "no_show" })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to mark as no-show")
  }
}

/** Notes that the people of a booking are here, or takes it back. */
export async function arrivalAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Booking ID is required" }

    await setBookingArrival(id, { arrived: formData.get("arrived") === "yes" })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to change the arrival")
  }
}

/** Takes a no-show back: the booking is again what it was before. */
export async function undoNoShowAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Booking ID is required" }

    await undoNoShow(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to take the no-show back")
  }
}

/** What bringing a cancelled booking back would do, or why it cannot come back. */
export async function previewBringBackAction(id: string): Promise<{ preview?: BringBackPreviewDto; error?: string }> {
  try {
    return { preview: (await getBringBackPreview(id)) as BringBackPreviewDto }
  } catch (error) {
    return { error: bringBackRefusal(problem(error, "This could not be checked. Close it and try again.")) }
  }
}

/** Makes a cancelled booking what it was, at the price that was agreed. */
export async function bringBackAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Booking ID is required" }

    await bringBackBooking(id, { useCredits: creditAnswer(formData) ?? false })
    revalidate()
    return { success: true }
  } catch (error) {
    return { success: false, error: bringBackRefusal(problem(error, "Failed to bring the booking back")) }
  }
}

export async function cancelBookingAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Booking ID is required" }

    const reason = text(formData, "reason")
    const closeLead = formData.get("closeLead") === "yes"
    const gap = closeLead ? lostReasonGap(reason ?? "") : null
    if (gap) return { success: false, error: gap }

    await cancelBooking(id, { reason, ...(closeLead && { closeLead }) })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to cancel booking")
  }
}

export type BookingDetails = {
  /** Null when the room could not be loaded (deleted, or the request failed). */
  resource: ResourceDto | null
  /** Consumption rows linked to the booking; empty when it was paid in money. */
  credits: CreditTransactionDto[]
  /** Set when either read failed, so the dialog can say so instead of showing blanks. */
  error?: string
}

/**
 * The booking row only carries `resource: { id, name }` and nothing
 * about credits, so the panel fetches both on open. The two
 * reads are independent and fail independently — a missing photo must
 * not hide the credit ledger and vice versa.
 */
export async function getBookingDetailsAction(
  bookingId: string,
  resourceId: string
): Promise<BookingDetails> {
  const [resource, credits] = await Promise.allSettled([
    getResource(resourceId),
    getListCredits({ bookingId, kind: "consumption", offset: 0, limit: 100, sort: "ASC" }),
  ])
  const failed = [resource, credits].filter((r) => r.status === "rejected")
  return {
    resource: resource.status === "fulfilled" ? resource.value : null,
    credits: credits.status === "fulfilled" ? pageResult<CreditTransactionDto>(credits.value).results : [],
    error: failed.length ? "Some details could not be loaded" : undefined,
  }
}

export type BookingPanelData = {
  details: BookingDetails
  /** Undefined when it could not be loaded, null when the customer gave none. */
  phone: string | null | undefined
  /** The booked room on the day the booking starts; null when it could not be loaded. */
  day: Board | null
  /**
   * What the website request typed where it differs from the member's record.
   * It is kept on the lead, which is not listed while the booking waits.
   */
  typed: ReturnType<typeof differentContact> | null
  /** What can change about its credits; null when nothing can, or it could not be loaded. */
  creditOptions: BookingCreditOptionsDto | null
}

/** Everything the panel shows beyond the row itself. Each part fails on its own. */
export async function getBookingPanelAction(
  booking: Pick<BookingDto, "id" | "resourceId" | "memberId" | "companyId" | "startsAt" | "source" | "status" | "isFree">,
  timeZone: string
): Promise<BookingPanelData> {
  const date = dayKey(booking.startsAt, timeZone)
  const customer = booking.memberId
    ? getMember(booking.memberId)
    : booking.companyId
      ? getCompany(booking.companyId)
      : Promise.resolve({ phone: null })

  const [details, reached, calendar, leads, creditOptions] = await Promise.all([
    getBookingDetailsAction(booking.id, booking.resourceId),
    loadOrNull("the customer's phone number", customer as Promise<{ phone?: string | null }>),
    loadOrNull(
      "the room's day",
      getBookingCalendar({
        ...rangeFor({ view: "day", date }, timeZone),
        resourceIds: booking.resourceId,
      }) as Promise<BookingCalendarDto>
    ),
    booking.source === "public" && booking.memberId
      ? loadOrNull(
          "the website request",
          getListOpportunities({ memberId: booking.memberId, limit: 100, offset: 0, sort: "DESC" })
        )
      : null,
    // The API offers nothing on any other booking, so there is no need to ask.
    booking.status === "confirmed" && !booking.isFree && new Date(booking.startsAt) > new Date()
      ? getCreditOptionsAction(booking.id)
      : null,
  ])
  const lead =
    leads && pageResult<OpportunityDto>(leads).results.find((one) => one.booking?.id === booking.id)

  return {
    details,
    phone: reached === null ? undefined : reached.phone || null,
    day: calendar && buildBoard(calendar, date),
    typed: lead ? differentContact(lead) : null,
    creditOptions,
  }
}
