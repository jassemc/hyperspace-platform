"use client"

import { useState } from "react"
import { Choices, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { IconPicker } from "@/components/form/icon-picker"
import { SlugField } from "@/components/form/slug-field"
import { ROOM_ICONS } from "@/components/named-icon"
import type { ActionState } from "@/lib/action-state"
import type { ResourceTypeDto } from "@/lib/service/HsService"
import { createResourceTypeAction, updateResourceTypeAction } from "./actions"
import { TYPE_USES, typeUseOf, type TypeUse } from "./type-use"

interface AddResourceTypeFormProps {
  isOpen: boolean
  onClose: () => void
  editingResourceType?: ResourceTypeDto | null
}

export function AddResourceTypeForm(props: Readonly<AddResourceTypeFormProps>) {
  return props.isOpen ? <ResourceTypeForm {...props} /> : null
}

function ResourceTypeForm({ onClose, editingResourceType: type }: Readonly<AddResourceTypeFormProps>) {
  const before = type ? typeUseOf(type) : ""
  const [name, setName] = useState(type?.name ?? "")
  const [use, setUse] = useState<TypeUse | "">(before)
  const { save, pending, error } = useFormSave<ActionState>({
    action: type ? updateResourceTypeAction : createResourceTypeAction,
    done: type ? "Room type saved" : "Room type added",
    problems: { resource_type_slug_taken: "There is already a room type with this slug." },
    fallback: "The room type could not be saved.",
    onClose,
  })

  return (
    <FormDialog
      small
      title={type ? "Edit room type" : "New room type"}
      onClose={onClose}
      onSubmit={save}
      aside={
        <SaveBlock
          label={type ? "Save changes" : "Add room type"}
          pending={pending}
          missing={chooseFirst([!type && !use && "how it is used"])}
          error={error}
        />
      }
    >
      {type && <input type="hidden" name="id" value={type.id} />}
      <TextField name="name" label="Name" placeholder="Meeting room" value={name} onChange={(event) => setName(event.target.value)} maxLength={255} required data-autofocus />
      <SlugField slug={type?.slug} name={name} />
      <div>
        <Choices label="How it is used" name="use" value={use} onChange={setUse} options={[...TYPE_USES]} className="sm:grid-cols-2" />
        {type && use !== before && (
          <p role="status" className="mt-2 text-sm text-muted-foreground">
            This changes every room of this type. Check the prices of the rooms afterwards.
          </p>
        )}
      </div>
      <IconPicker icons={ROOM_ICONS} saved={type?.icon} hint="Shown for its rooms and desks that have no photo. Without one they show their first letter." />
    </FormDialog>
  )
}
