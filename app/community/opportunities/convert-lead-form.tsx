"use client"

import { useCallback, useState } from "react"
import { Choices, DayField, TextField, type Choice } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { FormSection } from "@/components/form/form-section"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import type { PickerOption } from "@/components/form/search-picker"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { businessToday, formatSum, formatTtc } from "@/lib/format"
import { getListResources, getPlan } from "@/lib/service"
import type { OpportunityDto, PlanDto, ResourceDto } from "@/lib/service/HsService"
import { CreditBookings } from "../memberships/credit-bookings"
import { runs } from "../memberships/membership-dates"
import { useCreditBookings } from "../memberships/use-credit-bookings"
import { onboardLeadAction, type OnboardState } from "./actions"
import { endAfterStartChange, formatRequestedDates, onboardingDates } from "./requested-dates"
import { useConversionQuote } from "./use-conversion-quote"

type CodeMode = "keep" | "offer" | "drop" | "replace"

interface ConvertLeadFormProps {
  onClose: () => void
  opportunity: OpportunityDto
}

const PROBLEMS = {
  opportunity_already_closed: "This opportunity is already closed. Set its stage back to an open one first.",
  assignment_overlap: "Someone else has this room from that day. Choose another room, or give one later.",
  resource_not_assignable: "This kind of room is booked by time, so it cannot be given to a membership.",
}

const loadRooms = () => getListResources({ limit: 100, offset: 0, sort: "ASC" })

/** Mount it only while open: it starts from the opportunity once. */
export function ConvertLeadForm({ onClose, opportunity }: Readonly<ConvertLeadFormProps>) {
  const wishedStart = opportunity.requestedDate ?? null
  const wishedEnd = opportunity.requestedEndDate ?? null
  const [first] = useState(() => onboardingDates(wishedStart, wishedEnd, businessToday()))
  const [startsAt, setStartsAt] = useState(first.startsAt)
  const [endsAt, setEndsAt] = useState(first.endsAt)
  const ownRoom = opportunity.requestedResource ?? null
  const [roomId, setRoomId] = useState(ownRoom?.id ?? "")
  // A code they typed counts before the offer the website showed everyone.
  const theirCode = opportunity.requestedDiscountCode || null
  const offerCode = opportunity.publicOfferCode || null
  const [codeMode, setCodeMode] = useState<CodeMode>(theirCode ? "keep" : offerCode ? "offer" : "drop")
  const [typedCode, setTypedCode] = useState("")

  const sold = opportunity.requestedPlan ?? null
  const planId = sold?.id
  const loadPlan = useCallback(async () => ({ results: [await getPlan(planId!)] }), [planId])
  const plan = useList<PlanDto>(planId ? loadPlan : null).items?.[0]
  const rooms = useList<ResourceDto>(planId ? loadRooms : null)
  const fitting = (rooms.items ?? []).filter(
    ({ id, active, resourceType, targetPlanIds }) => id === ownRoom?.id || (active && resourceType?.canAssign && targetPlanIds.includes(planId ?? ""))
  )
  // The one kept for them stays on offer when the list does not have it.
  const roomOptions: PickerOption[] = [
    ...(ownRoom && !fitting.some(({ id }) => id === ownRoom.id) ? [{ id: ownRoom.id, title: ownRoom.name, detail: "" }] : []),
    ...fitting.map(({ id, name, resourceType }) => ({ id, title: name, detail: resourceType?.name ?? "" })),
  ]
  const noRooms = rooms.items !== null && fitting.length === 0 && !ownRoom

  const code = { keep: theirCode, offer: offerCode, drop: null, replace: typedCode.trim().toUpperCase() || null }[codeMode]
  const { quote, error: quoteError, settled } = useConversionQuote({ opportunityId: opportunity.id, startsAt, discountCode: code }, !sold)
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
  const { save, pending, error } = useFormSave<OnboardState>({
    action: onboardLeadAction,
    done: ({ roomGiven }) => (roomGiven ? "Membership created and room given" : "Membership created"),
    problems: PROBLEMS,
    fallback: "The membership could not be created.",
    onClose,
  })

  const withVat = (kinds: (kind: string) => boolean) =>
    (quote?.lines ?? []).filter(({ kind }) => kinds(kind)).reduce((sum, { amountHt, vatRate }) => sum + amountHt + Math.round(amountHt * vatRate * 10) / 1000, 0)
  const isOnce = (kind: string) => kind === "deposit" || kind === "setup_fee"
  const fees = quote?.lines.filter(({ kind }) => kind === "plan_fee") ?? []
  const asked = opportunity.requestedExtras ?? []
  const vat = withVat((kind) => !isOnce(kind)) - (quote?.cycleNetHt ?? 0)
  const lines = quote
    ? [
        ...fees.map(({ amountHt }, index) => ({ label: index === 0 ? "Plan" : (asked[index - 1]?.name ?? "Extra"), amount: formatSum(amountHt) })),
        ...(quote.discount ? [{ label: `Discount ${quote.discount.code}`, amount: formatSum(quote.cycleDiscountHt) }] : []),
        ...(vat !== 0 ? [{ label: "VAT", amount: formatSum(vat) }] : []),
        ...(quote.depositHt > 0 ? [{ label: "Deposit", amount: formatTtc(withVat((kind) => kind === "deposit")) }] : []),
        ...(quote.setupFeeHt > 0 ? [{ label: "Setup fee", amount: formatTtc(withVat((kind) => kind === "setup_fee")) }] : []),
      ]
    : []

  const codes: Choice<CodeMode>[] = [
    ...(theirCode ? [{ value: "keep" as const, label: theirCode, detail: "The code they gave" }] : []),
    ...(offerCode ? [{ value: "offer" as const, label: offerCode, detail: "The offer the website showed them" }] : []),
    { value: "drop", label: "No discount" },
    { value: "replace", label: "Another code" },
  ]
  const missing = sold
    ? (chooseFirst([!startsAt && "a first day"]) ?? (codeMode === "replace" && !code ? "Type the other code, or choose no discount." : quoteError) ??
      (credits.checking ? "Checking their bookings…" : null))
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
                `For ${opportunity.member?.fullName ?? "an unknown member"}`,
                asked.length > 0 && `with ${asked.map(({ name }) => name).join(", ")}`,
              ]
                .filter(Boolean)
                .join(", ")}
              . To change what they get, close this and choose Edit.
            </p>
            {plan && plan.benefits.length > 0 && <p className="mt-1.5 text-sm">Includes {sortBenefits(plan.benefits).map(benefitLabel).join(", ")}.</p>}
          </div>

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
              placeholder="Until cancelled"
              hint="Leave it empty to run until it is cancelled."
              clearable
            />
          </div>

          {sold &&
            (noRooms ? (
              <FormSection title="Room or desk" message="This plan comes without a room of their own." />
            ) : (
              <ListPicker
                label="Room or desk"
                placeholder="Name or type of a room or desk"
                name="requestedResourceId"
                options={rooms.items && roomOptions}
                failed={rooms.failed}
                empty=""
                value={roomOptions.find(({ id }) => id === roomId) ?? null}
                onChange={(next) => setRoomId(next?.id ?? "")}
                hint={roomId ? "It is theirs from the first day." : "Choose none to give one later, from the membership."}
              />
            ))}

          <CreditBookings {...credits} />
        </>
      ),
    },
    ...(sold
      ? [
          {
            value: "discount",
            label: "Discount",
            content: (
              <div className="grid gap-3">
                <Choices label="Discount" name="codeMode" value={codeMode} onChange={setCodeMode} options={codes} className="sm:grid-cols-2" />
                {codeMode === "replace" && (
                  <TextField
                    name="typedCode"
                    label="Code"
                    placeholder="LOYAL10"
                    value={typedCode}
                    onChange={(event) => setTypedCode(event.target.value)}
                    className="uppercase"
                    fieldClassName="max-w-xs"
                    autoComplete="off"
                  />
                )}
              </div>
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
              { label: "Member", value: opportunity.member?.fullName, empty: "Unknown" },
              { label: "Plan", value: sold?.name, empty: "None yet" },
              { label: "Runs", value: runs(startsAt, endsAt) },
            ]}
          />
          {quote ? (
            <SummarySection>
              <div className={settled && !quoteError ? undefined : "opacity-50"}>
                <SummaryPrice lines={lines} totalLabel="First payment" total={formatSum(withVat(() => true))} />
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
      <input type="hidden" name="previousResourceId" value={ownRoom?.id ?? ""} />
      <input type="hidden" name="discountCode" value={code ?? ""} />
    </FormDialog>
  )
}
