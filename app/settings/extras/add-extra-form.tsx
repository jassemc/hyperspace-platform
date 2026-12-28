"use client"

import { useState } from "react"
import { MoreFields, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { PriceFields, PriceWithVat, startPrice } from "@/components/form/price-fields"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { useVatDefault } from "@/components/form/billing-defaults"
import type { ActionState } from "@/lib/action-state"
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
  const [price, setPrice] = useState(() => startPrice(extra, vatDefault))
  const [amenityId, setAmenityId] = useState(extra?.amenityId ?? "")
  const amenities = useList<AmenityDto>(loadAmenities)
  const { save, pending, error } = useFormSave<ActionState>({
    action: extra ? updateExtraAction : createExtraAction,
    done: extra ? "Extra saved" : "Extra added",
    fallback: "The extra could not be saved.",
    onClose,
  })
  const listed = amenities.items ?? []

  return (
    <FormDialog
      small
      title={extra ? "Edit extra" : "New extra"}
      description="Something people can add to a plan or a booking and pay for."
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <PriceWithVat value={price} />
          <SaveBlock label={extra ? "Save changes" : "Add extra"} pending={pending} error={error} />
        </>
      }
    >
      {extra && <input type="hidden" name="id" value={extra.id} />}
      <TextField name="name" label="Name" placeholder="Locker" defaultValue={extra?.name} maxLength={255} required data-autofocus />
      <TextField name="description" label="Description" placeholder="A locker with your own key" defaultValue={extra?.description ?? ""} />
      <PriceFields value={price} onChange={setPrice} />
      <MoreFields label="Deposit and amenity" defaultOpen={Boolean(extra && (extra.deposit > 0 || extra.amenityId))}>
        <TextField
          name="deposit"
          label="Deposit, in TND"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.001"
          defaultValue={extra?.deposit ?? 0}
        />
        <SelectField
          name="amenityId"
          label="Amenity"
          value={amenityId}
          onChange={(event) => setAmenityId(event.target.value)}
          hint={amenities.failed ? "The amenities could not be loaded. Close the form and open it again to choose one." : "Gives the extra the same icon as the amenity."}
        >
          <option value="">None</option>
          {extra?.amenityId && !listed.some(({ id }) => id === extra.amenityId) && (
            <option value={extra.amenityId}>{extra.amenityName ?? "The amenity it has now"}</option>
          )}
          {listed.map(({ id, name }) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </SelectField>
      </MoreFields>
    </FormDialog>
  )
}
