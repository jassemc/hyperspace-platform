"use client"

import { useState } from "react"
import { BadgePercent } from "lucide-react"
import { discountsForPlan, formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { ExtrasField } from "@/components/form/extras-field"
import { CheckField, Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { startPrice } from "@/components/form/price-fields"
import { SlugField } from "@/components/form/slug-field"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { TagList } from "@/components/form/tag-list"
import { TickList } from "@/components/form/tick-list"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { useVatDefault } from "@/components/form/billing-defaults"
import type { ActionState } from "@/lib/action-state"
import { formatHt, formatHtAsTtc } from "@/lib/format"
import { getListAmenities, getListDiscounts, getListExtras, getListPlanCategories, getListResourceTypes } from "@/lib/service"
import type { AmenityDto, DiscountDto, ExtraDto, PlanCategoryDto, PlanDto, ResourceTypeDto } from "@/lib/service/HsService"
import { createPlanAction, updatePlanAction } from "./actions"
import { termsOf, withoutUnchangedTerms } from "./plan-changes"
import { PlanFormCredits } from "./plan-form-credits"
import { cadenceOf, includeLines, paidAs, withPayments } from "./plan-form-model"
import { PlanFormPrice, type PlanPrice } from "./plan-form-price"
import { type IncludeOption, includeOptions, startIncludes, toBenefits } from "./plan-includes"
import { everyMonths } from "./plan-words"

interface AddPlanFormProps {
  isOpen: boolean
  onClose: () => void
  editingPlan?: PlanDto | null
}

const PAGE = { limit: 100, offset: 0, sort: "ASC" as const }
const loadCategories = () => getListPlanCategories(PAGE)
const loadAmenities = () => getListAmenities(PAGE)
const loadTypes = () => getListResourceTypes(PAGE)
const loadExtras = () => getListExtras(PAGE)
const loadRoomDiscounts = () => getListDiscounts({ ...PAGE, kind: "resource_rate", status: "active" })

/** So many are named beside the form; the rest are counted. */
const NAMED = 6

export function AddPlanForm(props: Readonly<AddPlanFormProps>) {
  return props.isOpen ? <PlanForm {...props} /> : null
}

function PlanForm({ onClose, editingPlan: plan }: Readonly<AddPlanFormProps>) {
  const [name, setName] = useState(plan?.name ?? "")
  const vatDefault = useVatDefault()
  const [price, setPrice] = useState<PlanPrice>(() => ({
    ...startPrice(plan, vatDefault),
    cadence: cadenceOf(plan),
    otherMonths: String(plan?.cycleMonths ?? ""),
    deposit: String(plan?.deposit ?? 0),
    setupFee: String(plan?.setupFee ?? 0),
  }))
  const [categoryId, setCategoryId] = useState(plan?.categoryId ?? "")
  const [extraIds, setExtraIds] = useState(() => (plan?.extras ?? []).map(({ id }) => id))
  const [roomDiscountIds, setRoomDiscountIds] = useState(() => (plan?.rateDiscounts ?? []).map(({ id }) => id))
  const [includes, setIncludes] = useState(() => startIncludes(plan?.benefits))
  const amenities = useList<AmenityDto>(loadAmenities)
  const types = useList<ResourceTypeDto>(loadTypes)
  const categories = useList<PlanCategoryDto>(loadCategories)
  const extras = useList<ExtraDto>(loadExtras)
  const roomDiscounts = useList<DiscountDto>(loadRoomDiscounts)
  const { save, pending, error } = useFormSave<ActionState>({
    action: plan ? updatePlanAction : createPlanAction,
    done: plan ? "Plan saved" : "Plan added",
    problems: {
      plan_archived: "This plan is no longer sold, so it cannot be changed. Sell it again first.",
      plan_code_taken: "Another plan already has this code.",
      plan_slug_taken: "Another plan already has this slug.",
    },
    fallback: "The plan could not be saved.",
    onClose,
  })

  const { kind, months } = paidAs(price.cadence, price.otherMonths)
  const repeats = kind === "recurring"
  const vatRate = Number(price.vatRate) || 0
  const hasPrice = price.priceHt.trim() !== "" && Number.isFinite(Number(price.priceHt))
  const once = [
    { label: "Deposit", amount: Number(price.deposit) || 0 },
    { label: "Setup fee", amount: Number(price.setupFee) || 0 },
  ].filter(({ amount }) => amount > 0)
  const options = includeOptions(amenities.items ?? [], plan?.benefits)
  const allOptions = [...options.allowed, ...options.amenities]
  // A plan that was one-time already keeps its credits as they are, or saving it would change its terms.
  const given = { ...includes, credits: withPayments(includes.credits, repeats || plan?.kind === "one_off") }
  const benefits = toBenefits(given, allOptions)
  const lines = includeLines(given, allOptions, types.items ?? [])
  const own = (list: IncludeOption[]) => includes.ticked.filter((key) => list.some(({ value }) => value === key))
  // Two lists share the ticks, and each only knows its own.
  const tick = (list: IncludeOption[]) => (next: string[]) =>
    setIncludes((now) => ({ ...now, ticked: [...now.ticked.filter((key) => !list.some(({ value }) => value === key)), ...next] }))
  const before = plan && termsOf(plan)
  const newTerms =
    before &&
    Object.keys(
      withoutUnchangedTerms(
        {
          kind,
          cycleMonths: repeats ? Number(months) : undefined,
          priceHt: Number(price.priceHt),
          vatRate,
          deposit: Number(price.deposit) || 0,
          setupFee: Number(price.setupFee) || 0,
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

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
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

          <Field id="description" label="Description" hint="The website shows it below the name.">
            <TextArea id="description" name="description" defaultValue={plan?.description ?? ""} maxLength={5000} />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="code" label="Code" placeholder="FULL_TIME" defaultValue={plan?.code ?? ""} maxLength={64} hint="A short name for lists and exports." />
            <SlugField slug={plan?.slug} name={name} placeholder="full_time" hint="Say what it is, not its name on the website." />
          </div>

          <CheckField name="hidden" defaultChecked={plan?.hidden}>
            Hide it from the website
          </CheckField>
        </>
      ),
    },
    {
      value: "price",
      label: "Price",
      content: <PlanFormPrice plan={plan} value={price} onChange={setPrice} />,
    },
    {
      value: "credits",
      label: "Credits",
      ticked: includes.credits.length,
      content: (
        <PlanFormCredits
          credits={given.credits}
          onChange={(credits) => setIncludes((now) => ({ ...now, credits }))}
          types={types}
          repeats={repeats}
        />
      ),
    },
    {
      value: "includes",
      label: "Includes",
      ticked: includes.ticked.length,
      content: (
        <>
          <TickList
            label="What the plan allows"
            name="allowed"
            options={options.allowed.map(({ value, label }) => ({ value, label }))}
            empty=""
            value={own(options.allowed)}
            onChange={tick(options.allowed)}
          />
          <TagList
            title="Amenities"
            hint="What people on this plan can use without paying more."
            findLabel="Find an amenity"
            empty="There are no amenities yet. Add them under Settings, Catalog."
            tags={options.amenities.map(({ value, label, icon }) => ({ id: value, name: label, icon }))}
            loading={amenities.items === null}
            failed={amenities.failed}
            keeps={options.amenities.length > 0}
            picked={own(options.amenities)}
            onChange={tick(options.amenities)}
          />
        </>
      ),
    },
    {
      value: "extras",
      label: "Extras and discounts",
      ticked: extraIds.length + roomDiscountIds.length,
      content: (
        <>
          <ExtrasField list={extras} own={plan?.extras} value={extraIds} onChange={setExtraIds} />

          <div>
            <TagList
              title="Cheaper rooms"
              hint="Everyone on this plan pays less for these rooms, starting now."
              findLabel="Find a room discount"
              empty="There are no room discounts yet. Add them under Billing."
              name="rateDiscountIds"
              mark={BadgePercent}
              tags={
                (roomDiscounts.items && discountsForPlan(roomDiscounts.items, (plan?.rateDiscounts ?? []).map(({ id }) => id)))?.map((discount) => ({ id: discount.id, name: discount.name, detail: formatDiscountValue(discount) })) ??
                (plan?.rateDiscounts ?? []).map(({ id, code }) => ({ id, name: code }))
              }
              loading={roomDiscounts.items === null}
              failed={roomDiscounts.failed}
              keeps={Boolean(plan?.rateDiscounts?.length)}
              picked={roomDiscountIds}
              onChange={setRoomDiscountIds}
            />
            {goneDiscounts.length > 0 && (
              <p className="mt-2 text-sm text-muted-foreground">
                {goneDiscounts.map(({ code }) => code).join(", ")} {goneDiscounts.length === 1 ? "is" : "are"} archived and will come off this plan when you save.
              </p>
            )}
          </div>
        </>
      ),
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={plan ? "Edit plan" : "New plan"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Plan", value: name.trim(), empty: "No name yet" },
              { label: "Paid", value: repeats ? Number(months) > 0 && everyMonths(Number(months)) : "One time", empty: "Not said yet" },
              { label: "People get", value: lines.length > 0 && <Lines lines={lines} />, empty: "Nothing yet" },
            ]}
          />
          {hasPrice && (
            <SummarySection>
              <SummaryPrice
                lines={once.map(({ label, amount }) => ({ label, amount: formatHtAsTtc(amount, vatRate) }))}
                totalLabel="Price"
                total={formatHtAsTtc(Number(price.priceHt), vatRate)}
                ht={formatHt(Number(price.priceHt))}
              />
            </SummarySection>
          )}
          {newTerms && (
            <p role="status" className="text-sm">
              People already on this plan keep their price and what they have now. The change is for new memberships. To change one person’s price, use
              Change price on their membership.
            </p>
          )}
          <SaveBlock label={plan ? "Save changes" : "Add plan"} pending={pending} error={error} />
        </>
      }
    >
      {plan && <input type="hidden" name="id" value={plan.id} />}
      {before && <input type="hidden" name="before" value={JSON.stringify(before)} />}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="cycleMonths" value={months} />
      <input type="hidden" name="benefits" value={JSON.stringify(benefits)} />
    </FormDialog>
  )
}

function Lines({ lines }: Readonly<{ lines: string[] }>) {
  return (
    <ul className="space-y-1">
      {lines.slice(0, NAMED).map((line, index) => (
        <li key={index}>{line}</li>
      ))}
      {lines.length > NAMED && <li className="font-normal text-muted-foreground">and {lines.length - NAMED} more</li>}
    </ul>
  )
}
