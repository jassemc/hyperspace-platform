"use client"

import { useState } from "react"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { CheckField, Choices, Field, MoreFields, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { PriceFields, startPrice } from "@/components/form/price-fields"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { TickList } from "@/components/form/tick-list"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { useVatDefault } from "@/components/form/billing-defaults"
import { formatPriceHt, formatTtc, priceTtc } from "@/lib/format"
import { getListAmenities, getListDiscounts, getListExtras, getListPlanCategories, getListResourceTypes } from "@/lib/service"
import type { AmenityDto, DiscountDto, ExtraDto, PlanCategoryDto, PlanDto, PlanKind, ResourceTypeDto } from "@/lib/service/HsService"
import { createPlanAction, updatePlanAction, type PlanActionState } from "./actions"
import { IncludesField } from "./includes-field"
import { termsOf, withoutUnchangedTerms } from "./plan-changes"
import { includeOptions, startIncludes, toBenefits } from "./plan-includes"
import { everyMonths } from "./plan-words"

interface AddPlanFormProps {
  isOpen: boolean
  onClose: () => void
  editingPlan?: PlanDto | null
  /** With the plan as it is now: one in use gets a new id when its terms change. */
  onSaved?: (id: string) => void
}

const PAGE = { limit: 100, offset: 0, sort: "ASC" as const }
const loadCategories = () => getListPlanCategories(PAGE)
const loadAmenities = () => getListAmenities(PAGE)
const loadTypes = () => getListResourceTypes(PAGE)
const loadExtras = () => getListExtras(PAGE)
const loadRoomDiscounts = () => getListDiscounts({ ...PAGE, kind: "resource_rate", status: "active" })
const extraOption = ({ id, name, priceHt }: ExtraDto) => ({ value: id, label: name, amount: formatPriceHt(priceHt) })

const KINDS = [
  { value: "recurring" as const, label: "Again and again", detail: "Every month, or every few months." },
  { value: "one_off" as const, label: "One time", detail: "Like a day pass." },
]

export function AddPlanForm(props: Readonly<AddPlanFormProps>) {
  return props.isOpen ? <PlanForm {...props} /> : null
}

function PlanForm({ onClose, editingPlan: plan, onSaved }: Readonly<AddPlanFormProps>) {
  const [name, setName] = useState(plan?.name ?? "")
  const [kind, setKind] = useState<PlanKind>(plan?.kind ?? "recurring")
  const [cycleMonths, setCycleMonths] = useState(String(plan?.cycleMonths ?? 1))
  const vatDefault = useVatDefault()
  const [price, setPrice] = useState(() => startPrice(plan, vatDefault))
  const [deposit, setDeposit] = useState(String(plan?.deposit ?? 0))
  const [setupFee, setSetupFee] = useState(String(plan?.setupFee ?? 0))
  const [categoryId, setCategoryId] = useState(plan?.categoryId ?? "")
  const [extraIds, setExtraIds] = useState(() => (plan?.extras ?? []).map(({ id }) => id))
  const [roomDiscountIds, setRoomDiscountIds] = useState(() => (plan?.rateDiscounts ?? []).map(({ id }) => id))
  const [includes, setIncludes] = useState(() => startIncludes(plan?.benefits))
  const amenities = useList<AmenityDto>(loadAmenities)
  const types = useList<ResourceTypeDto>(loadTypes)
  const categories = useList<PlanCategoryDto>(loadCategories)
  const extras = useList<ExtraDto>(loadExtras)
  const roomDiscounts = useList<DiscountDto>(loadRoomDiscounts)
  const { save, pending, error } = useFormSave<PlanActionState>({
    action: async (previous, data) => {
      const answer = await (plan ? updatePlanAction : createPlanAction)(previous, data)
      if (answer.planId) onSaved?.(answer.planId)
      return answer
    },
    done: plan ? "Plan saved" : "Plan added",
    problems: { plan_archived: "This plan is no longer sold, so it cannot be changed. Add a new one instead." },
    fallback: "The plan could not be saved.",
    onClose,
  })

  const repeats = kind === "recurring"
  const vatRate = Number(price.vatRate) || 0
  const hasPrice = price.priceHt.trim() !== "" && Number.isFinite(Number(price.priceHt))
  const once = [
    { label: "Deposit", amount: Number(deposit) || 0 },
    { label: "Setup fee", amount: Number(setupFee) || 0 },
  ].filter(({ amount }) => amount > 0)
  const options = includeOptions(amenities.items ?? [], plan?.benefits)
  const benefits = toBenefits(includes, [...options.allowed, ...options.amenities])
  const before = plan && termsOf(plan)
  const newTerms =
    before &&
    Object.keys(
      withoutUnchangedTerms(
        {
          kind,
          cycleMonths: repeats ? Number(cycleMonths) : undefined,
          priceHt: Number(price.priceHt),
          vatRate,
          deposit: Number(deposit) || 0,
          setupFee: Number(setupFee) || 0,
          extraIds,
          benefits,
        },
        before
      )
    ).length > 0
  // The API refuses an archived discount, so it has to go with the next save.
  const goneDiscounts = roomDiscounts.items
    ? (plan?.rateDiscounts ?? []).filter(({ id }) => !roomDiscounts.items?.some((discount) => discount.id === id))
    : []

  return (
    <FormDialog
      title={plan ? "Edit plan" : "New plan"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Plan", value: name.trim(), empty: "No name yet" },
              { label: "Paid", value: repeats ? everyMonths(Number(cycleMonths) || 1) : "One time" },
              { label: "Includes", value: benefits.length > 0 && `${benefits.length} ${benefits.length === 1 ? "thing" : "things"}`, empty: "Nothing yet" },
            ]}
          />
          {hasPrice && (
            <SummarySection>
              <SummaryPrice
                lines={once.map(({ label, amount }) => ({ label, amount: formatTtc(priceTtc(amount, vatRate)) }))}
                totalLabel="Price"
                total={formatTtc(priceTtc(Number(price.priceHt), vatRate))}
              />
            </SummarySection>
          )}
          {newTerms && (
            <p role="status" className="text-sm">
              People already on this plan keep what they have now. The change is for new memberships.
            </p>
          )}
          <SaveBlock label={plan ? "Save changes" : "Add plan"} pending={pending} error={error} />
        </>
      }
    >
      {plan && <input type="hidden" name="id" value={plan.id} />}
      {before && <input type="hidden" name="before" value={JSON.stringify(before)} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="name"
          label="Name"
          placeholder="Full time"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={255}
          required
          data-autofocus
        />
        <SelectField
          name="categoryId"
          label="Category"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          hint={categories.failed ? "The categories could not be loaded. Close the form and open it again to choose one." : "Its group on the website."}
        >
          <option value="">None</option>
          {plan?.categoryId && !categories.items?.some(({ id }) => id === plan.categoryId) && (
            <option value={plan.categoryId}>{plan.category?.name ?? "The category it has now"}</option>
          )}
          {categories.items?.map(({ id, name: label }) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </SelectField>
      </div>

      {/* The API cannot turn a repeating plan into a one-time one. */}
      {plan?.kind === "recurring" ? (
        <input type="hidden" name="kind" value="recurring" />
      ) : (
        <Choices label="How often it is paid" name="kind" value={kind} onChange={setKind} options={KINDS} className="sm:grid-cols-2" />
      )}
      {repeats && (
        <TextField
          name="cycleMonths"
          label="Months between payments"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={cycleMonths}
          onChange={(event) => setCycleMonths(event.target.value)}
          hint="1 is every month, 12 is every year."
          fieldClassName="max-w-xs"
          required
        />
      )}
      <PriceFields value={price} onChange={setPrice} />

      <Field id="description" label="Description" hint="The website shows it below the name.">
        <TextArea id="description" name="description" defaultValue={plan?.description ?? ""} maxLength={5000} />
      </Field>

      <input type="hidden" name="benefits" value={JSON.stringify(benefits)} />
      <IncludesField value={includes} onChange={setIncludes} options={options} amenities={amenities} types={types} paidOnce={!repeats} />

      <TickList
        label="Extras people can add"
        name="extraIds"
        options={extras.items?.map(extraOption) ?? null}
        own={plan?.extras?.map(extraOption)}
        failed={extras.failed}
        empty="There are no extras yet. Add them under Billing."
        value={extraIds}
        onChange={setExtraIds}
      />

      <div>
        <TickList
          label="Cheaper rooms"
          hint="Everyone on this plan pays less for these rooms, starting now."
          name="rateDiscountIds"
          options={
            roomDiscounts.items?.map((discount) => ({
              value: discount.id,
              label: discount.name,
              detail: `${discount.code}, ${formatDiscountValue(discount)}`,
            })) ?? null
          }
          own={roomDiscounts.items ? undefined : plan?.rateDiscounts?.map(({ id, code }) => ({ value: id, label: code }))}
          failed={roomDiscounts.failed}
          empty="There are no room discounts yet. Add them under Billing."
          value={roomDiscountIds}
          onChange={setRoomDiscountIds}
        />
        {goneDiscounts.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            {goneDiscounts.map(({ code }) => code).join(", ")} {goneDiscounts.length === 1 ? "is" : "are"} archived and will come off this plan when you save.
          </p>
        )}
      </div>

      <MoreFields label="Deposit, setup fee, notice and code">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="deposit"
            label="Deposit, in TND HT"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.001"
            value={deposit}
            onChange={(event) => setDeposit(event.target.value)}
          />
          <TextField
            name="setupFee"
            label="Setup fee, in TND HT"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.001"
            value={setupFee}
            onChange={(event) => setSetupFee(event.target.value)}
          />
          <TextField
            name="cancellationDays"
            label="Notice to cancel, in days"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            defaultValue={plan?.cancellationDays ?? 0}
          />
          <TextField name="code" label="Code" placeholder="FULL_TIME" defaultValue={plan?.code ?? ""} maxLength={64} hint="A short name for lists and exports." />
        </div>
        <CheckField name="hidden" defaultChecked={plan?.hidden}>
          Hide it from the website
        </CheckField>
      </MoreFields>
    </FormDialog>
  )
}
