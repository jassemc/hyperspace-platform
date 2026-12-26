"use client"

import { MoreFields, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { WebNameField } from "@/components/form/web-name-field"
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
  const { save, pending, error } = useFormSave<ActionState>({
    action: amenity ? updateAmenityAction : createAmenityAction,
    done: amenity ? "Amenity saved" : "Amenity added",
    problems: { amenity_slug_taken: "There is already an amenity with this name." },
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
      <TextField name="name" label="Name" placeholder="Projector" defaultValue={amenity?.name} maxLength={255} required data-autofocus />
      <MoreFields label="Icon and website name">
        <TextField name="icon" label="Icon" placeholder="projector" defaultValue={amenity?.icon ?? ""} maxLength={64} hint="The name of the picture the website shows beside it." />
        <WebNameField slug={amenity?.slug} />
      </MoreFields>
    </FormDialog>
  )
}
