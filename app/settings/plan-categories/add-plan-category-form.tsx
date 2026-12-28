"use client"

import { useState } from "react"
import { Field, MoreFields, TextArea, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { SlugField } from "@/components/form/slug-field"
import type { ActionState } from "@/lib/action-state"
import type { PlanCategoryDto } from "@/lib/service/HsService"
import { createPlanCategoryAction, updatePlanCategoryAction } from "./actions"

interface AddPlanCategoryFormProps {
  isOpen: boolean
  onClose: () => void
  editingCategory?: PlanCategoryDto | null
}

export function AddPlanCategoryForm(props: Readonly<AddPlanCategoryFormProps>) {
  return props.isOpen ? <PlanCategoryForm {...props} /> : null
}

function PlanCategoryForm({ onClose, editingCategory: category }: Readonly<AddPlanCategoryFormProps>) {
  const [name, setName] = useState(category?.name ?? "")
  const { save, pending, error } = useFormSave<ActionState>({
    action: category ? updatePlanCategoryAction : createPlanCategoryAction,
    done: category ? "Category saved" : "Category added",
    problems: { plan_category_slug_taken: "There is already a category with this slug." },
    fallback: "The category could not be saved.",
    onClose,
  })

  return (
    <FormDialog
      small
      title={category ? "Edit category" : "New category"}
      description="The website shows plans in groups. Each category is one group."
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label={category ? "Save changes" : "Add category"} pending={pending} error={error} />}
    >
      {category && <input type="hidden" name="id" value={category.id} />}
      <TextField name="name" label="Name" placeholder="Private offices" value={name} onChange={(event) => setName(event.target.value)} maxLength={255} required data-autofocus />
      <Field id="description" label="Description">
        <TextArea id="description" name="description" defaultValue={category?.description ?? ""} maxLength={5000} />
      </Field>
      <MoreFields label="Order and slug">
        <TextField
          name="sortOrder"
          label="Place in the list"
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          defaultValue={category?.sortOrder ?? 0}
          hint="The lowest number comes first."
        />
        <SlugField slug={category?.slug} name={name} />
      </MoreFields>
    </FormDialog>
  )
}
