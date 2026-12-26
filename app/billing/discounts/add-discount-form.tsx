"use client"

import { useState } from "react"
import { RATE_INTERVAL_LABELS } from "@/app/billing/resource-rates/rate-meta"
import { CheckField, Choices, DayField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { TickList } from "@/components/form/tick-list"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import type { ActionState } from "@/lib/action-state"
import { formatPriceHt } from "@/lib/format"
import { getListPlans, getListResourceRates, getListResourceTypes } from "@/lib/service"
import type { DiscountDto, DiscountKind, PlanDto, ResourceRateDto, ResourceTypeDto } from "@/lib/service/HsService"
import { createDiscountAction, updateDiscountAction } from "./actions"

interface AddDiscountFormProps {
  isOpen: boolean
  onClose: () => void
  editingDiscount?: DiscountDto | null
}

const PAGE = { limit: 100, offset: 0, sort: "ASC" as const }
const loadPlans = () => getListPlans(PAGE)
const loadRates = () => getListResourceRates(PAGE)
const loadTypes = () => getListResourceTypes(PAGE)

const KINDS = [
  { value: "plan" as const, label: "Memberships", detail: "Chosen when a membership is made. It lowers every payment from then on." },
  { value: "resource_rate" as const, label: "Rooms", detail: "For members of the plans you give it to, and for anyone who types the code." },
]

const longDate = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

function runs(from: string, until: string): string {
  if (from && until) return `${longDate(from)} to ${longDate(until)}`
  if (from) return `From ${longDate(from)}`
  return until ? `Until ${longDate(until)}` : "Always"
}

export function AddDiscountForm(props: Readonly<AddDiscountFormProps>) {
  return props.isOpen ? <DiscountForm {...props} /> : null
}

function DiscountForm({ onClose, editingDiscount: discount }: Readonly<AddDiscountFormProps>) {
  const [code, setCode] = useState(discount?.code ?? "")
  const [kind, setKind] = useState<DiscountKind>(discount?.kind ?? "plan")
  const [valueType, setValueType] = useState<"percent" | "amount">(discount?.amountOffHt != null ? "amount" : "percent")
  const [off, setOff] = useState(String(discount?.percentOff ?? discount?.amountOffHt ?? ""))
  const [everything, setEverything] = useState(discount?.appliesToAll ?? false)
  const [planIds, setPlanIds] = useState(discount?.planIds ?? [])
  const [rateIds, setRateIds] = useState(discount?.resourceRateIds ?? [])
  const [validFrom, setValidFrom] = useState(discount?.validFrom ?? "")
  const [validUntil, setValidUntil] = useState(discount?.validUntil ?? "")
  const forPlans = kind === "plan"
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
  const count = targets.length
  const what = forPlans ? (count === 1 ? "plan" : "plans") : count === 1 ? "room rate" : "room rates"
  const amount = Number(off) > 0 ? (valueType === "percent" ? `${Number(off)} %` : formatPriceHt(Number(off))) : null
  const typeName = (id: string) => types.items?.find((type) => type.id === id)?.name

  return (
    <FormDialog
      title={discount ? "Edit discount" : "New discount"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Code", value: code.trim().toUpperCase() },
              { label: "Takes off", value: amount },
              { label: "On", value: everything ? `Every ${forPlans ? "plan" : "room rate"}` : count > 0 && `${count} ${what}` },
              { label: "Can be used", value: runs(validFrom, validUntil) },
            ]}
          />
          <SaveBlock
            label={discount ? "Save changes" : "Add discount"}
            pending={pending}
            missing={chooseFirst([!everything && count === 0 && (forPlans ? "at least one plan" : "at least one room rate")])}
            error={error}
          />
        </>
      }
    >
      {discount && <input type="hidden" name="id" value={discount.id} />}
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
        <Choices label="What is it for" name="kind" value={kind} onChange={setKind} options={KINDS} className="sm:grid-cols-2" />
      )}

      <div className="grid gap-3">
        <Choices
          label="How much it takes off"
          name="valueType"
          value={valueType}
          onChange={setValueType}
          options={[
            { value: "percent", label: "A part of the price" },
            { value: "amount", label: "A fixed amount" },
          ]}
          className="sm:grid-cols-2"
        />
        <TextField
          key={valueType}
          name={valueType === "percent" ? "percentOff" : "amountOffHt"}
          label={valueType === "percent" ? "Percent" : "Amount before VAT, in TND"}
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
      </div>

      <div className="grid gap-3">
        <CheckField name="appliesToAll" checked={everything} onChange={(event) => setEverything(event.target.checked)}>
          {forPlans ? "For every plan, also ones added later" : "For every room rate, also ones added later"}
        </CheckField>
        {!everything &&
          (forPlans ? (
            <TickList
              label="Plans"
              name="planIds"
              options={
                plans.items
                  ?.filter(({ id, status }) => status === "active" || planIds.includes(id) || discount?.planIds.includes(id))
                  .map(({ id, name, priceHt, status }) => ({
                    value: id,
                    label: name,
                    detail: status === "active" ? formatPriceHt(priceHt) : `${formatPriceHt(priceHt)}, no longer sold`,
                  })) ?? null
              }
              own={discount?.planIds.map((id) => ({ value: id, label: plans.items || plans.failed ? "A plan missing from this list" : "…" }))}
              failed={plans.failed}
              empty="There are no plans yet. Add them under Spaces."
              value={planIds}
              onChange={setPlanIds}
            />
          ) : (
            <TickList
              label="Room rates"
              name="resourceRateIds"
              options={
                rates.items?.map((rate) => ({
                  value: rate.id,
                  label: rate.name,
                  detail: [
                    typeName(rate.resourceTypeId),
                    `${formatPriceHt(rate.priceHt)} ${RATE_INTERVAL_LABELS[rate.intervalType].toLowerCase()}`,
                    rate.isWeekendRate && "weekends",
                  ]
                    .filter(Boolean)
                    .join(", "),
                })) ?? null
              }
              own={discount?.resourceRateIds.map((id) => ({ value: id, label: rates.items || rates.failed ? "A rate missing from this list" : "…" }))}
              failed={rates.failed}
              empty="There are no room rates yet. Add them under Money."
              value={rateIds}
              onChange={setRateIds}
            />
          ))}
      </div>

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

      {forPlans && (
        <CheckField name="isPublic" defaultChecked={discount?.isPublic}>
          Show it on the website as an offer for everyone
        </CheckField>
      )}
    </FormDialog>
  )
}
