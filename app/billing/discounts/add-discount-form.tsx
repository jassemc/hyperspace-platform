"use client"

import { useState } from "react"
import { RATE_INTERVAL_LABELS } from "@/app/billing/resource-rates/rate-meta"
import { planRows } from "@/app/space/plan/plan-rows"
import { AddList, type AddRow, inGroups } from "@/components/form/add-list"
import { CheckField, Choices, DayField, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { listMessage } from "@/components/form/form-section"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import type { ActionState } from "@/lib/action-state"
import { useVatDefault } from "@/components/form/billing-defaults"
import { typedTtc } from "@/components/form/price-fields"
import { formatHt, formatHtAsTtc, formatVatRate } from "@/lib/format"
import { getListPlans, getListResourceRates, getListResourceTypes } from "@/lib/service"
import type { DiscountDto, DiscountKind, FreeTimeUnit, PlanDto, ResourceRateDto, ResourceTypeDto } from "@/lib/service/HsService"
import { createDiscountAction, updateDiscountAction } from "./actions"
import { FREE_UNITS, isLimited, startingLasts, startingValueType } from "./discount-body"
import { formatDiscountValue, lastsWords, validity } from "./discount-meta"

interface AddDiscountFormProps {
  isOpen: boolean
  onClose: () => void
  editingDiscount?: DiscountDto | null
}

const PAGE = { limit: 100, offset: 0, sort: "ASC" as const }
const loadPlans = () => getListPlans(PAGE)
const loadRates = () => getListResourceRates(PAGE)
const loadTypes = () => getListResourceTypes(PAGE)

const FREE_ROOM_TIME = "For one booking, by voucher or chosen by staff. For free hours every month, use the credits of a plan."

const KINDS = [
  { value: "plan" as const, label: "Memberships", detail: "Chosen when a membership is made. It lowers what they pay." },
  { value: "resource_rate" as const, label: "Rooms", detail: "For members of the plans you give it to, and for anyone who types the code." },
]

const FREE_KINDS = KINDS.map((option) => (option.value === "resource_rate" ? { ...option, detail: FREE_ROOM_TIME } : option))

export function AddDiscountForm(props: Readonly<AddDiscountFormProps>) {
  return props.isOpen ? <DiscountForm {...props} /> : null
}

function DiscountForm({ onClose, editingDiscount: discount }: Readonly<AddDiscountFormProps>) {
  const [code, setCode] = useState(discount?.code ?? "")
  const [kind, setKind] = useState<DiscountKind>(discount?.kind ?? "plan")
  const [valueType, setValueType] = useState(() => startingValueType(discount))
  const [off, setOff] = useState(String(discount?.percentOff ?? discount?.amountOffHt ?? ""))
  const [freeCount, setFreeCount] = useState(String(discount?.freeCount ?? ""))
  const [chosenUnit, setFreeUnit] = useState<FreeTimeUnit | null>(discount?.freeUnit ?? null)
  const [lasts, setLasts] = useState(startingLasts(discount?.durationCycles))
  const [bills, setBills] = useState(lasts === "some" ? String(discount?.durationCycles) : "")
  const [combinable, setCombinable] = useState(discount?.combinable ?? true)
  const [isPublic, setIsPublic] = useState(discount?.isPublic ?? false)
  const [everything, setEverything] = useState(discount?.appliesToAll ?? false)
  const [planIds, setPlanIds] = useState(discount?.planIds ?? [])
  const [rateIds, setRateIds] = useState(discount?.resourceRateIds ?? [])
  const [validFrom, setValidFrom] = useState(discount?.validFrom ?? "")
  const [validUntil, setValidUntil] = useState(discount?.validUntil ?? "")
  const vatDefault = useVatDefault()
  const forPlans = kind === "plan"
  const units = FREE_UNITS[kind]
  // A unit that rooms and memberships do not share does not follow the choice of kind.
  const freeUnit = units.find(({ value }) => value === chosenUnit)?.value ?? (forPlans ? "week" : "hour")
  const free = valueType === "free"
  const limited = isLimited(kind, valueType, lasts)
  const plans = useList<PlanDto>(forPlans ? loadPlans : null)
  const rates = useList<ResourceRateDto>(forPlans ? null : loadRates)
  const types = useList<ResourceTypeDto>(forPlans ? null : loadTypes)
  const { save, pending, error } = useFormSave<ActionState>({
    action: discount ? updateDiscountAction : createDiscountAction,
    done: discount ? "Discount saved" : "Discount added",
    problems: { discount_code_taken: "Another discount already has this code." },
    fallback: "The discount could not be saved.",
    onClose,
  })

  const targets = forPlans ? planIds : rateIds
  const setTargets = forPlans ? setPlanIds : setRateIds
  const count = targets.length
  const what = forPlans ? (count === 1 ? "plan" : "plans") : count === 1 ? "room price" : "room prices"
  const amount = free
    ? Number(freeCount) > 0 && formatDiscountValue({ freeCount: Number(freeCount), freeUnit })
    : Number(off) > 0 && (valueType === "percent" ? `${Number(off)}%` : formatHt(Number(off)))
  const cycles = lasts === "one" ? 1 : lasts === "some" ? Number(bills) || null : null
  const lasting = free ? lastsWords({ freeCount: 1 }) : (lasts !== "some" || cycles) && lastsWords({ durationCycles: cycles })
  const typeName = (id: string) => types.items?.find((type) => type.id === id)?.name
  const list = forPlans ? plans : rates
  const rows: AddRow[] = forPlans
    ? planRows((plans.items ?? []).filter(({ id, status }) => status === "active" || planIds.includes(id) || discount?.planIds.includes(id)))
    : inGroups(
        (rates.items ?? []).map((rate) => ({
          id: rate.id,
          title: rate.name,
          detail: `${RATE_INTERVAL_LABELS[rate.intervalType]}${rate.isWeekendRate ? ", on weekends" : ""}`,
          amount: formatHtAsTtc(rate.priceHt, rate.vatRate),
          group: typeName(rate.resourceTypeId),
        }))
      ).flatMap((group) => group.rows)
  // One the list does not have stays, so saving never drops it unseen.
  const missing = list.items || list.failed ? targets.filter((id) => !rows.some((row) => row.id === id)) : []
  const chosen = [
    ...rows.filter(({ id }) => targets.includes(id)),
    ...missing.map((id) => ({ id, title: forPlans ? "A plan missing from this list" : "A price missing from this list" })),
  ]

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="name" label="Name" placeholder="Loyal members" defaultValue={discount?.name} required data-autofocus />
            <TextField
              name="code"
              label="Code"
              placeholder="LOYAL10"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="uppercase placeholder:normal-case"
              hint="People type it on the website. It also stands on invoices."
              autoComplete="off"
              required
            />
          </div>

          {discount ? (
            <div className="rounded-lg border bg-secondary px-3.5 py-3">
              <input type="hidden" name="kind" value={kind} />
              <p className="font-bold">For {forPlans ? "memberships" : "rooms"}</p>
              <p className="text-sm text-muted-foreground">This cannot change. For the other kind, add a new discount.</p>
            </div>
          ) : (
            <Choices label="What is it for" name="kind" value={kind} onChange={setKind} options={free ? FREE_KINDS : KINDS} className="sm:grid-cols-2" />
          )}

          {forPlans && (
            <div>
              <CheckField name="combinable" checked={combinable} onChange={(event) => setCombinable(event.target.checked)}>
                Can be combined with other discounts
              </CheckField>
              <CheckField
                name="isPublic"
                checked={isPublic && !limited}
                onChange={(event) => setIsPublic(event.target.checked)}
                disabled={limited}
                className={limited ? "opacity-60" : undefined}
              >
                Show it on the website as an offer for everyone
              </CheckField>
              {limited && <p className="pl-8 text-sm text-muted-foreground">Only for discounts that last always.</p>}
            </div>
          )}
        </>
      ),
    },
    {
      value: "amount",
      label: "Amount",
      content: (
        <>
          <div className="grid gap-3">
            <Choices
              label="How much it takes off"
              name="valueType"
              value={valueType}
              onChange={(type) => {
                setValueType(type)
                if (type === "free") setIsPublic(false)
              }}
              options={[
                { value: "percent" as const, label: "A part of the price" },
                { value: "amount" as const, label: "A fixed amount" },
                { value: "free" as const, label: "Free time" },
              ]}
              className="sm:grid-cols-3"
            />
            {free ? (
              <TextField
                key="free"
                name="freeCount"
                label="How much free time"
                type="number"
                inputMode="numeric"
                min="1"
                max="366"
                step="1"
                value={freeCount}
                onChange={(event) => setFreeCount(event.target.value)}
                fieldClassName="max-w-xs"
                required
              />
            ) : (
              <TextField
                key={valueType}
                name={valueType === "percent" ? "percentOff" : "amountOffHt"}
                label={valueType === "percent" ? "Percent" : "Amount, in TND HT"}
                hint={valueType === "amount" && typedTtc(off, vatDefault) ? `${typedTtc(off, vatDefault)} on a price with ${formatVatRate(vatDefault)} VAT.` : undefined}
                type="number"
                inputMode="decimal"
                min={valueType === "percent" ? "0.01" : "0.001"}
                max={valueType === "percent" ? "100" : undefined}
                step={valueType === "percent" ? "0.01" : "0.001"}
                value={off}
                onChange={(event) => setOff(event.target.value)}
                fieldClassName="max-w-xs"
                required
              />
            )}
          </div>
          {free && (
            <Choices
              label="Counted in"
              labelClassName="text-base font-medium"
              name="freeUnit"
              value={freeUnit}
              onChange={setFreeUnit}
              options={units}
              className={forPlans ? "sm:grid-cols-3" : "sm:grid-cols-2"}
            />
          )}
          {free && !forPlans && <p className="text-sm text-muted-foreground">{FREE_ROOM_TIME}</p>}
          {forPlans && !free && (
            <div className="grid gap-3">
              <Choices
                label="How long it lasts"
                name="lasts"
                value={lasts}
                onChange={(next) => {
                  setLasts(next)
                  if (next !== "always") setIsPublic(false)
                }}
                options={[
                  { value: "always", label: "Always" },
                  { value: "one", label: "One bill" },
                  { value: "some", label: "Some bills" },
                ]}
                className="sm:grid-cols-3"
              />
              {lasts === "some" && (
                <TextField
                  name="bills"
                  label="How many bills"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="120"
                  step="1"
                  value={bills}
                  onChange={(event) => setBills(event.target.value)}
                  fieldClassName="max-w-xs"
                  required
                />
              )}
            </div>
          )}
        </>
      ),
    },
    {
      value: "targets",
      label: forPlans ? "Plans" : "Room prices",
      ticked: everything ? 0 : count,
      content: (
        <>
          <Choices
            label="What it counts for"
            name="scope"
            value={everything ? "all" : "some"}
            onChange={(scope) => setEverything(scope === "all")}
            options={[
              { value: "some", label: `Only the ${forPlans ? "plans" : "prices"} you choose` },
              { value: "all", label: `Every ${forPlans ? "plan" : "room price"}`, detail: "Also ones added later." },
            ]}
            className="sm:grid-cols-2"
          />
          {!everything && (
            <>
              {targets.map((id) => (
                <input key={id} type="hidden" name={forPlans ? "planIds" : "resourceRateIds"} value={id} />
              ))}
              <AddList
                key={kind}
                title={forPlans ? "It counts for these plans" : "It counts for these prices"}
                failed={list.failed}
                message={listMessage({
                  failed: list.failed,
                  loading: list.items === null,
                  empty: rows.length === 0 && count === 0 ? `There are no ${forPlans ? "plans" : "room prices"} yet. Add them under Billing.` : count === 0 && "None yet.",
                  keeps: count > 0,
                })}
                addTitle={forPlans ? "Add a plan" : "Add a room price"}
                findLabel={forPlans ? "Find a plan" : "Find a room price"}
                otherName={forPlans ? "Other plans" : "Other prices"}
                chosen={chosen}
                offered={rows.filter(({ id }) => !targets.includes(id))}
                onAdd={(id) => setTargets([...targets, id])}
                onRemove={(id) => setTargets(targets.filter((other) => other !== id))}
              />
            </>
          )}
        </>
      ),
    },
    {
      value: "dates",
      label: "Dates",
      content: (
        <div className="grid gap-5 sm:grid-cols-2">
          <DayField
            label="First day"
            name="validFrom"
            value={validFrom}
            onChange={(day) => {
              setValidFrom(day)
              if (validUntil && day > validUntil) setValidUntil("")
            }}
            placeholder="Right away"
            clearable
          />
          <DayField label="Last day" name="validUntil" value={validUntil} onChange={setValidUntil} min={validFrom} placeholder="No end" clearable />
        </div>
      ),
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={discount ? "Edit discount" : "New discount"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Code", value: code.trim().toUpperCase() },
              { label: "Takes off", value: amount },
              ...(forPlans ? [{ label: "Lasts", value: lasting }] : []),
              { label: "On", value: everything ? `Every ${forPlans ? "plan" : "room price"}` : count > 0 && `${count} ${what}` },
              { label: "Can be given", value: validity({ validFrom, validUntil }) },
            ]}
          />
          {discount && <p className="text-sm text-muted-foreground">Changes do not reach vouchers already made.</p>}
          <SaveBlock
            label={discount ? "Save changes" : "Add discount"}
            pending={pending}
            missing={chooseFirst([!everything && count === 0 && (forPlans ? "at least one plan" : "at least one room price")])}
            error={error}
          />
        </>
      }
    >
      {discount && <input type="hidden" name="id" value={discount.id} />}
      {everything && <input type="hidden" name="appliesToAll" value="on" />}
    </FormDialog>
  )
}
