"use client"

import { useCallback, useState } from "react"
import { loadRoomsToGive } from "@/components/assignments/load-rooms"
import { endWithin, stillFree } from "@/components/assignments/room-choice"
import { ownRoomOf } from "@/components/assignments/room-missing"
import { DiscountsField } from "@/components/form/discounts-field"
import { DayField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { FormSection } from "@/components/form/form-section"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import { Notice } from "@/components/form/notice"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { lookUpCode } from "@/components/form/voucher-field"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { businessToday } from "@/lib/format"
import { getPlan } from "@/lib/service"
import type { DiscountCodeDto, OpportunityDto, PlanDto, ResourceDto } from "@/lib/service/HsService"
import { CreditBookings } from "../memberships/credit-bookings"
import { HasPlanAlready } from "../memberships/buyer-records"
import { openEnd, runs } from "../memberships/membership-dates"
import { priceError } from "../memberships/membership-problems"
import { useChosenDiscounts } from "../memberships/use-chosen-discounts"
import { useCreditBookings } from "../memberships/use-credit-bookings"
import { onboardLeadAction, type OnboardState } from "./actions"
import { endAfterStartChange, formatRequestedDates, onboardingDates } from "./requested-dates"
import { quotePrice } from "@/app/community/memberships/quote-price"
import { noRoomHint, roomsToSell } from "./rooms-to-sell"
import { hasCode, startingDiscounts, typedCode, unusableCode } from "./starting-discounts"
import { useConversionQuote } from "./use-conversion-quote"

interface ConvertLeadFormProps {
  onClose: () => void
  opportunity: OpportunityDto
}

const PROBLEMS = {
  assignment_overlap: "Someone else has this room from that day. Choose another room, or give one later.",
  resource_held: "This room is marked as taken from that day. Choose another room, or give one later.",
}

/** Mount it only while open: it starts from the opportunity once. */
export function ConvertLeadForm({ onClose, opportunity }: Readonly<ConvertLeadFormProps>) {
  const wishedStart = opportunity.requestedDate ?? null
  const wishedEnd = opportunity.requestedEndDate ?? null
  const [first] = useState(() => onboardingDates(wishedStart, wishedEnd, businessToday()))
  const [startsAt, setStartsAt] = useState(first.startsAt)
  const [endsAt, setEndsAt] = useState(first.endsAt)
  const ownRoom = opportunity.requestedResource ?? null
  const [roomId, setRoomId] = useState(ownRoom?.id ?? "")
  const theirCode = opportunity.requestedDiscountCode || null
  const offerCode = opportunity.publicOfferCode || null

  const sold = opportunity.requestedPlan ?? null
  const planId = sold?.id
  const loadPlan = useCallback(async () => ({ results: [await getPlan(planId!)] }), [planId])
  const plans = useList<PlanDto>(planId ? loadPlan : null)
  const plan = plans.items?.[0]
  const loadCode = useCallback(async () => ({ results: [await lookUpCode(theirCode!)] }), [theirCode])
  const codes = useList<DiscountCodeDto>(theirCode ? loadCode : null)
  const readingCode = Boolean(theirCode) && !codes.items && !codes.failed
  const typed = { theirCode, answer: codes.items?.[0], plan }
  const discounts = useChosenDiscounts({
    // What they start with needs both.
    plan: readingCode ? undefined : plan,
    planState: plans.failed ? "failed" : plan && !readingCode ? "chosen" : "loading",
    firstDay: startsAt,
    start: (offered) => startingDiscounts(offered, { ...typed, offerCode }),
  })
  const readingDiscounts = discounts.loading || readingCode || (!plan && !plans.failed)
  const unread = discounts.failed || plans.failed || (codes.failed && !hasCode(discounts.offered, theirCode))
  const unusable = readingDiscounts || unread ? null : unusableCode(discounts.offered, typed)
  // A new function reads them again, as a refusal can mean that someone just took one.
  const [loadRooms, setLoadRooms] = useState(() => loadRoomsToGive)
  const rooms = useList<ResourceDto>(planId ? loadRooms : null)
  // A place booked by time cannot be given: it stays on the opportunity as what they asked for.
  const ownCannotBeGiven = Boolean(ownRoom && rooms.items && !rooms.items.some(({ id }) => id === ownRoom.id))
  const roomOptions = roomsToSell({ rooms: rooms.items, ownRoom, planId, days: { startsAt, endsAt: endWithin(endsAt, "") }, today: businessToday() })
  const noRooms = rooms.items !== null && roomOptions.length === 0
  const wanted = roomOptions.find(({ id }) => id === roomId) ?? null
  const room = stillFree(roomOptions, wanted)
  const once = plan?.kind === "one_off"

  // Without the discounts, the price would leave out the one they start with.
  const priced = useConversionQuote(
    sold && startsAt && !readingDiscounts ? { opportunityId: opportunity.id, startsAt, discounts: discounts.given } : null
  )
  const memberId = opportunity.member?.id
  const credits = useCreditBookings(
    planId && memberId && startsAt
      ? {
          memberId,
          planId,
          startsAt,
          endsAt: endsAt || undefined,
          extraIds: (opportunity.requestedExtras ?? []).map(({ extraId }) => extraId),
        }
      : null
  )
  const { save, pending, error, state } = useFormSave<OnboardState>({
    action: async (previous, data) => {
      const next = await onboardLeadAction(previous, data)
      if (!next.success) setLoadRooms(() => () => loadRoomsToGive())
      return next
    },
    done: ({ roomGiven }) => (roomGiven ? "Membership created and room given" : "Membership created"),
    problems: PROBLEMS,
    fallback: "The membership could not be created.",
    onClose,
  })

  const { quote, settled } = priced
  const quoteError = priceError(priced, state.unsure)
  const asked = opportunity.requestedExtras ?? []
  const price = quote ? quotePrice(quote, asked.map(({ name }) => name)) : null
  const lines = price ? [...price.lines, ...price.once] : []

  const startHint = [
    theirCode && !unusable && `They typed ${typedCode(theirCode, typed.answer)}.`,
    offerCode && `The website offered them ${offerCode}.`,
  ]
    .filter(Boolean)
    .join(" ")
  const discountMissing = () => {
    if (readingDiscounts) return "Loading the discounts…"
    // Saved without them, the one they were promised would be lost unseen.
    if (unread && (theirCode || offerCode)) return "The discounts could not be loaded. Close the form and open it again."
    return discounts.problem
  }
  const missing = sold
    ? (chooseFirst([!startsAt && "a first day"]) ?? (roomId && !rooms.items && !rooms.failed ? "Checking the rooms…" : null) ?? discountMissing() ?? quoteError ?? (credits.checking ? "Checking their bookings…" : null))
    : "Add a plan to this opportunity first. Close this and choose Edit."

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <div className="rounded-lg border bg-secondary px-3.5 py-3">
            <p className="font-bold">{sold?.name ?? "No plan yet"}</p>
            <p className="text-sm text-muted-foreground">
              {[
                `For ${opportunity.member?.fullName ?? "an unknown person"}`,
                asked.length > 0 && `with ${asked.map(({ name }) => name).join(", ")}`,
              ]
                .filter(Boolean)
                .join(", ")}
              . To change what they get, close this and choose Edit.
            </p>
            {plan && plan.benefits.length > 0 && <p className="mt-1.5 text-sm">Includes {sortBenefits(plan.benefits).map(benefitLabel).join(", ")}.</p>}
          </div>

          {planId && memberId && <HasPlanAlready memberId={memberId} planId={planId} startsAt={startsAt} />}

          <div className="grid gap-5 sm:grid-cols-2">
            <DayField
              label="First day"
              name="startsAt"
              value={startsAt}
              onChange={(day) => {
                setStartsAt(day)
                setEndsAt(endAfterStartChange(day, endsAt))
              }}
              hint={
                first.adjusted
                  ? `They asked for ${formatRequestedDates(wishedStart, wishedEnd)}.${startsAt === first.startsAt ? " That has passed, so it starts today." : ""}`
                  : null
              }
            />
            <DayField
              label="Last day"
              name="endsAt"
              value={endsAt}
              onChange={setEndsAt}
              min={startsAt}
              {...openEnd(once)}
              clearable
            />
          </div>

          {sold &&
            (noRooms ? (
              <FormSection
                title="Room or desk"
                message={plan && ownRoomOf(plan, []) ? "No desk is set up for this plan yet. Give one later, from the membership." : "This plan comes without a room or desk."}
              />
            ) : (
              <>
                <ListPicker
                  label="Room or desk"
                  placeholder="Name or type of a room or desk"
                  name="requestedResourceId"
                  options={rooms.items && roomOptions}
                  failed={rooms.failed}
                  empty=""
                  value={room}
                  onChange={(next) => setRoomId(next?.id ?? "")}
                  about={plan && rooms.items ? noRoomHint(plan, rooms.items) : undefined}
                  hint={room ? "It is theirs from the first day." : undefined}
                />
                {wanted && !room && <Notice>{`${wanted.title}: ${wanted.note}. Choose another one, or give one later.`}</Notice>}
              </>
            ))}

          <CreditBookings {...credits} />
        </>
      ),
    },
    ...(sold
      ? [
          {
            value: "discount",
            label: "Discounts",
            ticked: discounts.given.length,
            content: (
              <>
                {unusable && <Notice>{unusable}</Notice>}
                <DiscountsField {...discounts.field} hint={startHint} />
              </>
            ),
          },
        ]
      : []),
  ]

  return (
    <FormDialog
      tabs={tabs}
      title="Turn into a membership"
      description="This creates the membership with its credits and charges, and marks the opportunity as won."
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Person", value: opportunity.member?.fullName, empty: "Unknown" },
              { label: "Plan", value: sold?.name, empty: "None yet" },
              { label: "Runs", value: runs(startsAt, endsAt, once) },
            ]}
          />
          {quote ? (
            <SummarySection>
              <div className={settled && !quoteError ? undefined : "opacity-50"}>
                <SummaryPrice lines={lines} totalLabel="First payment" total={price?.first ?? ""} then={price?.usual} />
              </div>
              {!settled && <p className="mt-1 text-sm text-muted-foreground">Working out the price…</p>}
            </SummarySection>
          ) : (
            sold && !quoteError && <p className="text-sm text-muted-foreground">Working out the price…</p>
          )}
          <SaveBlock label="Create membership" pending={pending} missing={missing} error={error} />
        </>
      }
    >
      <input type="hidden" name="opportunityId" value={opportunity.id} />
      {ownCannotBeGiven && <input type="hidden" name="keepRequestedRoom" value="true" />}
    </FormDialog>
  )
}
