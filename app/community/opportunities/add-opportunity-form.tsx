"use client"

import { useState } from "react"
import { loadRoomsToGive } from "@/components/assignments/load-rooms"
import { givenWith, roomChoice } from "@/components/assignments/room-choice"
import { ExtraTagPicker } from "@/components/extra-tag-picker"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { DayField, Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { FormSection } from "@/components/form/form-section"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import { EMAIL_TAKEN, newPersonGap } from "@/components/form/new-person"
import { Notice } from "@/components/form/notice"
import type { PickerOption } from "@/components/form/search-picker"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { periodWords } from "@/components/record/account"
import type { ActionState } from "@/lib/action-state"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { useVatDefault } from "@/components/form/billing-defaults"
import { HtField } from "@/components/form/price-fields"
import { businessToday, formatHt, formatHtAsTtc, formatTtc, formatTtcAmount, priceTtc } from "@/lib/format"
import { getListPlans } from "@/lib/service"
import type { OpportunityDto, OpportunityInterest, OpportunityStage, PlanDto, ResourceDto } from "@/lib/service/HsService"
import { createOpportunityAction, updateOpportunityAction } from "./actions"
import { formReasonGap } from "./lost-reason"
import {
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_INTEREST_VALUES,
  OPPORTUNITY_STAGE_EDITABLE_VALUES,
  OPPORTUNITY_STAGE_LABELS,
  opportunityValue,
} from "./opportunity-meta"
import { endAfterStartChange } from "./requested-dates"
import { offeredExtras } from "./requested-extras"

interface AddOpportunityFormProps {
  isOpen: boolean
  onClose: () => void
  editingOpportunity?: OpportunityDto | null
}

const loadPlans = () => getListPlans({ limit: 100, offset: 0, sort: "ASC", status: "active" })

export function AddOpportunityForm(props: Readonly<AddOpportunityFormProps>) {
  return props.isOpen ? <OpportunityForm {...props} /> : null
}

function OpportunityForm({ onClose, editingOpportunity: opportunity }: Readonly<AddOpportunityFormProps>) {
  const asked = opportunity?.requestedExtras ?? []
  const [member, setMember] = useState(() => openingCustomer({ memberId: opportunity?.memberId, name: opportunity?.member?.fullName }))
  const [interest, setInterest] = useState<OpportunityInterest>(opportunity?.interest ?? "coworking")
  const [stage, setStage] = useState<OpportunityStage>(opportunity?.stage ?? "new")
  const [lostReason, setLostReason] = useState(opportunity?.lostReason ?? "")
  const [plan, setPlan] = useState<PickerOption | null>(() => {
    const own = opportunity?.requestedPlan
    return own ? { id: own.id, title: own.name, detail: formatHtAsTtc(own.priceHt, own.vatRate) } : null
  })
  const [extraIds, setExtraIds] = useState(() => asked.map(({ extraId }) => extraId))
  const [quoted, setQuoted] = useState(String(opportunity?.requestedPlanPriceHt ?? ""))
  const [roomId, setRoomId] = useState(opportunity?.requestedResourceId ?? "")
  const [start, setStart] = useState(opportunity?.requestedDate ?? "")
  const [end, setEnd] = useState(opportunity?.requestedEndDate ?? "")
  const vatDefault = useVatDefault()
  const plans = useList<PlanDto>(loadPlans)
  const rooms = useList<ResourceDto>(loadRoomsToGive)
  const { save, pending, error } = useFormSave<ActionState>({
    action: opportunity ? updateOpportunityAction : createOpportunityAction,
    done: opportunity ? "Opportunity saved" : "Opportunity added",
    problems: { member_email_taken: EMAIL_TAKEN },
    fallback: "The opportunity could not be saved.",
    onClose,
  })

  const planChanged = (plan?.id ?? "") !== (opportunity?.requestedPlanId ?? "")
  const details = plans.items?.find(({ id }) => id === plan?.id)
  const offered = plan ? offeredExtras(details?.extras ?? [], planChanged ? [] : asked) : []
  const extras = offered.filter(({ extraId }) => extraIds.includes(extraId))
  const planFee = quoted.trim() !== "" ? Number(quoted) : (details?.priceHt ?? (planChanged ? undefined : opportunity?.requestedPlan?.priceHt))
  const vatRate = details?.vatRate ?? opportunity?.requestedPlan?.vatRate ?? vatDefault
  const known = plan !== null && planFee !== undefined && Number.isFinite(planFee)
  const value = known ? planFee + extras.reduce((sum, { priceHt }) => sum + priceHt, 0) : null
  const valueTtc = known ? priceTtc(planFee, vatRate) + extras.reduce((sum, extra) => sum + priceTtc(extra.priceHt, extra.vatRate), 0) : null
  // The website works out its own value, less its offer. Only a new price replaces it.
  const revalued =
    !opportunity ||
    planChanged ||
    quoted !== String(opportunity.requestedPlanPriceHt ?? "") ||
    extras.length !== asked.length ||
    extras.some(({ extraId }) => !asked.some((other) => other.extraId === extraId))

  const ownRoom = opportunity?.requestedResource
  const keptRooms = (rooms.items ?? []).filter(({ id, active }) => id === ownRoom?.id || active)
  const wishedDays = givenWith(details, start, end)
  // The one they have now stays on offer when the list does not have it.
  const roomOptions: PickerOption[] = [
    ...(ownRoom && !keptRooms.some(({ id }) => id === ownRoom.id) ? [{ id: ownRoom.id, title: ownRoom.name, detail: "" }] : []),
    // Only said, never refused: it is a wish, and the room can be free by then.
    ...keptRooms.map((room) => ({ ...roomChoice(room, wishedDays, null, businessToday()), disabled: false })),
  ]
  const wishedRoom = roomOptions.find(({ id }) => id === roomId) ?? null
  const longDate = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <CustomerPicker
            only="member"
            addNew
            value={member}
            onChange={setMember}
            locked={opportunity ? "An opportunity stays with its person." : undefined}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField name="interest" label="Interested in" value={interest} onChange={(event) => setInterest(event.target.value as OpportunityInterest)}>
              {OPPORTUNITY_INTEREST_VALUES.map((option) => (
                <option key={option} value={option}>{OPPORTUNITY_INTEREST_LABELS[option]}</option>
              ))}
            </SelectField>
            {opportunity?.stage !== "won" && (
              <SelectField name="stage" label="Stage" value={stage} onChange={(event) => setStage(event.target.value as OpportunityStage)} hint="It becomes won when you turn it into a membership.">
                {OPPORTUNITY_STAGE_EDITABLE_VALUES.map((option) => (
                  <option key={option} value={option}>{OPPORTUNITY_STAGE_LABELS[option]}</option>
                ))}
              </SelectField>
            )}
          </div>

          {stage === "lost" && (
            <Field id="lostReason" label="Why it is lost" hint="For your team. It is not sent to the customer.">
              <TextArea id="lostReason" name="lostReason" maxLength={500} value={lostReason} onChange={(event) => setLostReason(event.target.value)} />
            </Field>
          )}

          <TextField name="source" label="How they found us" placeholder="Website, a friend, walked in" defaultValue={opportunity?.source ?? ""} />
        </>
      ),
    },
    {
      value: "plan",
      label: "Plan and days",
      content: (
        <>
          <div>
            <ListPicker
              label="Plan they want"
              placeholder="Name of a plan"
              name="requestedPlanId"
              options={plans.items?.map((option) => ({ id: option.id, title: option.name, detail: `${formatHtAsTtc(option.priceHt, option.vatRate)} ${periodWords(option)}` })) ?? null}
              failed={plans.failed}
              empty="No plan is on sale. Plans are added under Billing."
              value={plan}
              onChange={(next) => {
                setPlan(next)
                // A price and extras belong to the plan they were agreed for.
                setExtraIds([])
                setQuoted("")
              }}
            />
            {details && details.benefits.length > 0 && (
              <p className="mt-1.5 text-sm text-muted-foreground">Includes {sortBenefits(details.benefits).map(benefitLabel).join(", ")}.</p>
            )}
          </div>

          {offered.length > 0 && (
            <FormSection title="Extras">
              <div className="mt-2">
                <ExtraTagPicker
                  extras={offered.map(({ extraId, ...extra }) => ({
                    id: extraId,
                    ...extra,
                    amenityIcon: details?.extras.find(({ id }) => id === extraId)?.amenityIcon,
                  }))}
                  value={extraIds}
                  onChange={setExtraIds}
                />
              </div>
            </FormSection>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <DayField
              label="First day they asked for"
              hint="A wish, not a booking."
              name="requestedDate"
              value={start}
              onChange={(day) => {
                setStart(day)
                setEnd(endAfterStartChange(day, end))
              }}
              placeholder="No day yet"
              clearable
            />
            <DayField
              label="Last day"
              hint={start ? "The same day for one day only. Empty if there is no end yet." : "Choose the first day before this."}
              name="requestedEndDate"
              value={end}
              onChange={setEnd}
              min={start}
              placeholder="No end yet"
              disabled={!start}
              clearable
            />
          </div>

          <ListPicker
            label="Room or desk to keep for them"
            placeholder="Name or type of a room or desk"
            name="requestedResourceId"
            options={rooms.items && roomOptions}
            failed={rooms.failed}
            empty="No room or desk can be given to a membership yet. Add them under Space."
            value={wishedRoom}
            onChange={(next) => setRoomId(next?.id ?? "")}
            hint={wishedRoom?.note ? undefined : "They get it when this becomes a membership."}
          />
          {wishedRoom?.note && <Notice>{`${wishedRoom.note}. ${keptRooms.find(({ id }) => id === roomId)?.active ? "They only get it if it is free when this becomes a membership." : "Choose another one."}`}</Notice>}
        </>
      ),
    },
    {
      value: "price",
      label: "Price",
      content: (
        <>
          <HtField
            name="requestedPlanPriceHt"
            label="Agreed price of the plan, in TND HT"
            vatRate={vatRate}
            value={quoted}
            onChange={(event) => setQuoted(event.target.value)}
            usual={details?.priceHt}
            disabled={!plan}
            hint={plan ? "Empty keeps the usual price." : "Choose a plan first."}
          />
          <TextField
            name="requestedDiscountCode"
            label="Discount code"
            defaultValue={opportunity?.requestedDiscountCode ?? ""}
            autoComplete="off"
            hint="The code they gave. It is checked when this becomes a membership."
          />
        </>
      ),
    },
    {
      value: "notes",
      label: "Notes",
      content: (
        <Field id="notes" label="Notes" hint="Only staff see these.">
          <TextArea id="notes" name="notes" rows={6} defaultValue={opportunity?.notes ?? ""} />
        </Field>
      ),
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={opportunity ? "Edit opportunity" : "New opportunity"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Person", value: member?.title },
              { label: "Interested in", value: OPPORTUNITY_INTEREST_LABELS[interest] },
              { label: "Plan", value: plan?.title, empty: "None yet" },
              { label: "Days", value: start && (end && end !== start ? `${longDate(start)} to ${longDate(end)}` : longDate(start)), empty: "None yet" },
            ]}
          />
          {known && value !== null && (
            <SummarySection>
              {revalued ? (
                <SummaryPrice
                  lines={[{ label: "Plan", amount: formatTtcAmount(priceTtc(planFee, vatRate)) }, ...extras.map((extra) => ({ label: extra.name, amount: formatTtcAmount(priceTtc(extra.priceHt, extra.vatRate)) }))]}
                  totalLabel="Worth"
                  total={formatTtc(valueTtc ?? 0)}
                  ht={formatHt(value)}
                  note={details?.cycleMonths || details?.periodValue ? `The price is ${periodWords(details)}.` : undefined}
                />
              ) : (
                <SummaryPrice lines={[]} totalLabel="Worth" total={formatTtc(opportunityValue(opportunity).totalTtc ?? 0)} ht={formatHt(opportunity.expectedValue ?? value)} />
              )}
            </SummarySection>
          )}
          <SaveBlock
            label={opportunity ? "Save changes" : "Add opportunity"}
            pending={pending}
            missing={chooseFirst([!member && "a person"]) ?? newPersonGap(member?.person) ?? formReasonGap(stage, lostReason, opportunity)}
            error={error}
          />
        </>
      }
    >
      {opportunity && <input type="hidden" name="id" value={opportunity.id} />}
      {opportunity && <input type="hidden" name="previousStage" value={opportunity.stage} />}
      <input type="hidden" name="requestedExtras" value={JSON.stringify(extras)} />
      {revalued && <input type="hidden" name="expectedValue" value={value ?? ""} />}
      {/* A disabled field is not sent, and a price without a plan must go. */}
      {!plan && <input type="hidden" name="requestedPlanPriceHt" value="" />}
    </FormDialog>
  )
}
