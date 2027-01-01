"use client"

import { useState } from "react"
import { TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { HtField, PriceFields, PriceWithVat, startPrice } from "@/components/form/price-fields"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { SlugField } from "@/components/form/slug-field"
import { TagList } from "@/components/form/tag-list"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { useVatDefault } from "@/components/form/billing-defaults"
import type { ActionState } from "@/lib/action-state"
import { formatHtAsTtc } from "@/lib/format"
import { getListAmenities } from "@/lib/service"
import type { AmenityDto, ExtraDto } from "@/lib/service/HsService"
import { createExtraAction, updateExtraAction } from "./actions"

interface AddExtraFormProps {
  isOpen: boolean
  onClose: () => void
  editingExtra?: ExtraDto | null
}

const loadAmenities = () => getListAmenities({ limit: 100, offset: 0, sort: "ASC" })

export function AddExtraForm(props: Readonly<AddExtraFormProps>) {
  return props.isOpen ? <ExtraForm {...props} /> : null
}

function ExtraForm({ onClose, editingExtra: extra }: Readonly<AddExtraFormProps>) {
  const vatDefault = useVatDefault()
  const [name, setName] = useState(extra?.name ?? "")
  const [price, setPrice] = useState(() => startPrice(extra, vatDefault))
  const [deposit, setDeposit] = useState(String(extra?.deposit ?? 0))
  const [amenityId, setAmenityId] = useState(extra?.amenityId ?? "")
  const amenities = useList<AmenityDto>(loadAmenities)
  const { save, pending, error } = useFormSave<ActionState>({
    action: extra ? updateExtraAction : createExtraAction,
    done: extra ? "Extra saved" : "Extra added",
    problems: { extra_slug_taken: "There is already an extra with this slug." },
    fallback: "The extra could not be saved.",
    onClose,
  })
  const listed = amenities.items ?? []
  // What it has now stays on offer when the list does not have it.
  const icons =
    extra?.amenityId && !listed.some(({ id }) => id === extra.amenityId)
      ? [...listed, { id: extra.amenityId, name: extra.amenityName ?? "The amenity it has now", icon: extra.amenityIcon }]
      : listed

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <TextField
            name="name"
            label="Name"
            placeholder="Locker"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={255}
            required
            data-autofocus
          />
          <SlugField slug={extra?.slug} name={name} placeholder="locker" />
          <TextField name="description" label="Description" placeholder="A locker with your own key" defaultValue={extra?.description ?? ""} />
          <TagList
            title="Amenity"
            hint="Choose the one it stands for, and the extra gets its icon. It can also have none."
            findLabel="Find an amenity"
            empty="There are no amenities yet. Add them under Settings, Catalog."
            tags={icons}
            loading={amenities.items === null}
            failed={amenities.failed}
            keeps={Boolean(extra?.amenityId)}
            picked={amenityId ? [amenityId] : []}
            // Only one at a time: a new one takes the place of the last.
            onChange={(next) => setAmenityId(next.find((id) => id !== amenityId) ?? "")}
          />
        </>
      ),
    },
    {
      value: "price",
      label: "Price",
      content: (
        <>
          <PriceFields value={price} onChange={setPrice} />
          <HtField
            name="deposit"
            label="Deposit, in TND HT"
            vatRate={Number(price.vatRate) || 0}
            value={deposit}
            onChange={(event) => setDeposit(event.target.value)}
            hint="Leave it at 0 when there is none."
            fieldClassName="sm:max-w-xs"
          />
        </>
      ),
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={extra ? "Edit extra" : "New extra"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Extra", value: name.trim(), empty: "No name yet" },
              { label: "Amenity", value: icons.find(({ id }) => id === amenityId)?.name, empty: "None" },
              { label: "Deposit", value: Number(deposit) > 0 && formatHtAsTtc(Number(deposit), Number(price.vatRate) || 0), empty: "None" },
            ]}
          />
          <PriceWithVat value={price} />
          <SaveBlock label={extra ? "Save changes" : "Add extra"} pending={pending} error={error} />
        </>
      }
    >
      {extra && <input type="hidden" name="id" value={extra.id} />}
      <input type="hidden" name="amenityId" value={amenityId} />
    </FormDialog>
  )
}
