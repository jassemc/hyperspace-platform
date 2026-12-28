"use client"

import { useState } from "react"
import { CheckField, MoreFields, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { PriceFields, PriceWithVat, startPrice } from "@/components/form/price-fields"
import { SaveBlock } from "@/components/form/summary"
import { TickList } from "@/components/form/tick-list"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { useVatDefault } from "@/components/form/billing-defaults"
import type { ActionState } from "@/lib/action-state"
import { formatPriceHt } from "@/lib/format"
import { getListExtras, getListResourceTypes } from "@/lib/service"
import type { ExtraDto, RateIntervalType, ResourceRateDto, ResourceTypeDto } from "@/lib/service/HsService"
import { createResourceRateAction, updateResourceRateAction } from "./actions"
import { INTERVALS_BY_BOOKING_MODE, RATE_INTERVAL_LABELS, supportsWeekendVariant } from "./rate-meta"

interface AddResourceRateFormProps {
  isOpen: boolean
  onClose: () => void
  editingRate?: ResourceRateDto | null
  resourceTypeNames?: Record<string, string>
}

const loadTypes = () => getListResourceTypes({ limit: 100, offset: 0, sort: "ASC" })
const loadExtras = () => getListExtras({ limit: 100, offset: 0, sort: "ASC" })
const extraOption = ({ id, name, priceHt }: ExtraDto) => ({ value: id, label: name, amount: formatPriceHt(priceHt) })

export function AddResourceRateForm(props: Readonly<AddResourceRateFormProps>) {
  return props.isOpen ? <ResourceRateForm {...props} /> : null
}

function ResourceRateForm({ onClose, editingRate: rate, resourceTypeNames = {} }: Readonly<AddResourceRateFormProps>) {
  const types = useList<ResourceTypeDto>(rate ? null : loadTypes)
  const extras = useList<ExtraDto>(loadExtras)
  const [typeId, setTypeId] = useState("")
  const [wanted, setWanted] = useState<RateIntervalType>("hour")
  const vatDefault = useVatDefault()
  const [price, setPrice] = useState(() => startPrice(rate, vatDefault))
  const [extraIds, setExtraIds] = useState(() => (rate?.extras ?? []).map(({ id }) => id))
  const { save, pending, error } = useFormSave<ActionState>({
    action: rate ? updateResourceRateAction : createResourceRateAction,
    done: rate ? "Price saved" : "Price added",
    problems: { resource_rate_code_taken: "Another price already has this code." },
    fallback: "The price could not be saved.",
    onClose,
  })

  // How a room type is booked decides which prices it can have.
  const type = types.items?.find(({ id }) => id === typeId)
  const intervals = type ? INTERVALS_BY_BOOKING_MODE[type.bookingMode] : []
  const interval = intervals.includes(wanted) ? wanted : intervals[0]
  const shown = rate?.intervalType ?? interval

  return (
    <FormDialog
      small
      title={rate ? "Edit room price" : "New room price"}
      description="A price that rooms of one type can share."
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <PriceWithVat value={price} every={shown && RATE_INTERVAL_LABELS[shown].toLowerCase()} />
          <SaveBlock
            label={rate ? "Save changes" : "Add price"}
            pending={pending}
            missing={chooseFirst([!rate && !type && "a room type"])}
            error={error}
          />
        </>
      }
    >
      {rate && <input type="hidden" name="id" value={rate.id} />}
      <TextField name="name" label="Name" placeholder="Meeting room, by the hour" defaultValue={rate?.name} maxLength={255} required data-autofocus />
      {rate ? (
        <div className="rounded-lg border bg-secondary px-3.5 py-3">
          <p className="font-bold">{resourceTypeNames[rate.resourceTypeId] ?? "Room type"}</p>
          <p className="text-sm text-muted-foreground">
            {RATE_INTERVAL_LABELS[rate.intervalType]}
            {rate.isWeekendRate ? ", on weekends" : ""}. For another room type or time, add a new price.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              name="resourceTypeId"
              label="Room type"
              value={typeId}
              onChange={(event) => setTypeId(event.target.value)}
              disabled={!types.items}
              hint={types.failed ? "The room types could not be loaded. Close the form and open it again." : null}
            >
              <option value="">{types.items || types.failed ? "Choose a room type" : "Loading…"}</option>
              {types.items?.map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </SelectField>
            <SelectField
              name="intervalType"
              label="Paid"
              value={interval ?? ""}
              onChange={(event) => setWanted(event.target.value as RateIntervalType)}
              disabled={!type}
              hint={type?.bookingMode === "none" ? "This type is not booked by time, so it has one price." : null}
            >
              {!type && <option value="">Choose a room type first</option>}
              {intervals.map((value) => (
                <option key={value} value={value}>{RATE_INTERVAL_LABELS[value]}</option>
              ))}
            </SelectField>
          </div>
          {interval && supportsWeekendVariant(interval) && (
            <CheckField name="isWeekendRate">Only on Saturday and Sunday, in place of the usual price</CheckField>
          )}
        </>
      )}
      <PriceFields value={price} onChange={setPrice} />
      <TickList
        label="Extras people can add"
        name="extraIds"
        options={extras.items?.map(extraOption) ?? null}
        own={rate?.extras?.map(extraOption)}
        failed={extras.failed}
        empty="There are no extras yet. Add them under Billing."
        value={extraIds}
        onChange={setExtraIds}
      />
      <MoreFields label="Description and code">
        <TextField name="description" label="Description" placeholder="The usual price on weekdays" defaultValue={rate?.description ?? ""} maxLength={2000} />
        <TextField name="code" label="Code" placeholder="ROOM-H" defaultValue={rate?.code ?? ""} maxLength={64} hint="Stands on the lines of exported invoices." />
      </MoreFields>
    </FormDialog>
  )
}
