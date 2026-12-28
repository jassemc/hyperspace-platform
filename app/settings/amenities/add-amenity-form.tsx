"use client"

import { useState } from "react"
import { TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { IconPicker } from "@/components/form/icon-picker"
import { SlugField } from "@/components/form/slug-field"
import { AMENITY_ICONS } from "@/components/named-icon"
import type { ActionState } from "@/lib/action-state"
import type { AmenityDto } from "@/lib/service/HsService"
import { createAmenityAction, updateAmenityAction } from "./actions"

interface AddAmenityFormProps {
  isOpen: boolean
  onClose: () => void
  editingAmenity?: AmenityDto | null
}

export function AddAmenityForm(props: Readonly<AddAmenityFormProps>) {
  return props.isOpen ? <AmenityForm {...props} /> : null
}

function AmenityForm({ onClose, editingAmenity: amenity }: Readonly<AddAmenityFormProps>) {
  const [name, setName] = useState(amenity?.name ?? "")
  const { save, pending, error } = useFormSave<ActionState>({
    action: amenity ? updateAmenityAction : createAmenityAction,
    done: amenity ? "Amenity saved" : "Amenity added",
    problems: { amenity_slug_taken: "There is already an amenity with this slug." },
    fallback: "The amenity could not be saved.",
    onClose,
  })

  return (
    <FormDialog
      small
      title={amenity ? "Edit amenity" : "New amenity"}
      description="Something a room has, or an extra gives, like a projector or a locker."
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label={amenity ? "Save changes" : "Add amenity"} pending={pending} error={error} />}
    >
      {amenity && <input type="hidden" name="id" value={amenity.id} />}
      <TextField name="name" label="Name" placeholder="Projector" value={name} onChange={(event) => setName(event.target.value)} maxLength={255} required data-autofocus />
      <SlugField slug={amenity?.slug} name={name} />
      <IconPicker
        icons={AMENITY_ICONS}
        saved={amenity?.icon}
        hint="The website and the rooms show it beside the name. Without one they show a hexagon."
      />
    </FormDialog>
  )
}
