"use client"

import { useState } from "react"
import { ExtrasField } from "@/components/form/extras-field"
import { Choices, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { FormSection } from "@/components/form/form-section"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import { PriceFields, PriceWithVat, startPrice } from "@/components/form/price-fields"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { useVatDefault } from "@/components/form/billing-defaults"
import type { ActionState } from "@/lib/action-state"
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
const typeOption = ({ id, name }: ResourceTypeDto) => ({ id, title: name, detail: "" })

export function AddResourceRateForm(props: Readonly<AddResourceRateFormProps>) {
  return props.isOpen ? <ResourceRateForm {...props} /> : null
}

function ResourceRateForm({ onClose, editingRate: rate, resourceTypeNames = {} }: Readonly<AddResourceRateFormProps>) {
  const types = useList<ResourceTypeDto>(rate ? null : loadTypes)
  const extras = useList<ExtraDto>(loadExtras)
  const [name, setName] = useState(rate?.name ?? "")
  const [typeId, setTypeId] = useState("")
  const [wanted, setWanted] = useState<RateIntervalType>("hour")
  const [onWeekends, setOnWeekends] = useState(false)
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
  const weekend = rate ? rate.isWeekendRate : Boolean(interval && supportsWeekendVariant(interval) && onWeekends)
  const typeName = rate ? (resourceTypeNames[rate.resourceTypeId] ?? "Room type") : type?.name
  const paid = shown && `${RATE_INTERVAL_LABELS[shown]}${weekend ? ", on weekends" : ""}`

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <TextField
            name="name"
            label="Name"
            placeholder="Meeting room, by the hour"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={255}
            required
            data-autofocus
          />
          {rate ? (
            <Fixed title={typeName!} note="For another room type, add a new price." />
          ) : (
            <ListPicker
              label="Room type"
              placeholder="Name of a room type"
              name="resourceTypeId"
              options={types.items?.map(typeOption) ?? null}
              failed={types.failed}
              empty="There are no room types yet. Add them under Settings, Catalog."
              value={type ? typeOption(type) : null}
              onChange={(next) => setTypeId(next?.id ?? "")}
              hint="Every room of this type can use the price."
            />
          )}
          <TextField name="description" label="Description" placeholder="The usual price on weekdays" defaultValue={rate?.description ?? ""} maxLength={2000} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="code" label="Code" placeholder="ROOM-H" defaultValue={rate?.code ?? ""} maxLength={64} hint="Stands on the lines of exported invoices." />
          </div>
        </>
      ),
    },
    {
      value: "price",
      label: "Price",
      content: (
        <>
          {rate ? (
            <Fixed title={paid!} note="To charge for another length of time, add a new price." />
          ) : interval ? (
            <>
              <div>
                <Choices
                  label="How it is paid"
                  name="intervalType"
                  value={interval}
                  onChange={setWanted}
                  options={intervals.map((value) => ({ value, label: RATE_INTERVAL_LABELS[value] }))}
                  className="grid-cols-2"
                />
                {type?.bookingMode === "none" && (
                  <p className="mt-2 text-sm text-muted-foreground">This type is not booked by time, so it has one price.</p>
                )}
              </div>
              {supportsWeekendVariant(interval) && (
                <Choices
                  label="When it counts"
                  name="isWeekendRate"
                  value={onWeekends ? "on" : "off"}
                  onChange={(when) => setOnWeekends(when === "on")}
                  options={[
                    { value: "off", label: "The usual price" },
                    { value: "on", label: "Only Saturday and Sunday", detail: "In place of the usual price." },
                  ]}
                  className="sm:grid-cols-2"
                />
              )}
            </>
          ) : (
            <FormSection title="How it is paid" message="Choose a room type under Details first. It decides how the price can be paid." />
          )}
          <PriceFields value={price} onChange={setPrice} />
        </>
      ),
    },
    {
      value: "extras",
      label: "Extras",
      ticked: extraIds.length,
      content: <ExtrasField list={extras} own={rate?.extras} value={extraIds} onChange={setExtraIds} />,
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={rate ? "Edit room price" : "New room price"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Name", value: name.trim(), empty: "No name yet" },
              { label: "Room type", value: typeName, empty: "Not chosen yet" },
              { label: "Paid", value: paid, empty: "Not chosen yet" },
            ]}
          />
          <PriceWithVat value={price} />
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
    </FormDialog>
  )
}

/** Something a price keeps for good. */
function Fixed({ title, note }: Readonly<{ title: string; note: string }>) {
  return (
    <div className="rounded-lg border bg-secondary px-3.5 py-3">
      <p className="font-bold">{title}</p>
      <p className="text-sm text-muted-foreground">{note}</p>
    </div>
  )
}
