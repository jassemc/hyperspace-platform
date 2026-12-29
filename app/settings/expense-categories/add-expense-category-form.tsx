"use client"

import { CheckField, Field, TextArea, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import type { ActionState } from "@/lib/action-state"
import type { ExpenseCategoryDto } from "@/lib/service/HsService"
import { createExpenseCategoryAction, updateExpenseCategoryAction } from "./actions"

interface AddExpenseCategoryFormProps {
  isOpen: boolean
  onClose: () => void
  editingCategory: ExpenseCategoryDto | null
  /** Where a new category goes: after the others. */
  nextPlace: number
}

export function AddExpenseCategoryForm(props: Readonly<AddExpenseCategoryFormProps>) {
  return props.isOpen ? <ExpenseCategoryForm {...props} /> : null
}

function ExpenseCategoryForm({ onClose, editingCategory: category, nextPlace }: Readonly<AddExpenseCategoryFormProps>) {
  const { save, pending, error } = useFormSave<ActionState>({
    action: category ? updateExpenseCategoryAction : createExpenseCategoryAction,
    done: category ? "Category saved" : "Category added",
    problems: { expense_category_name_taken: "There is already a category with this name." },
    fallback: "The category could not be saved.",
    onClose,
  })

  return (
    <FormDialog
      small
      title={category ? "Edit category" : "New category"}
      description="The front desk picks one of these for each expense."
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label={category ? "Save changes" : "Add category"} pending={pending} error={error} />}
    >
      {category && <input type="hidden" name="id" value={category.id} />}
      <TextField
        name="name"
        label="Name"
        placeholder="Supplies"
        defaultValue={category?.name}
        hint={category && "A new name also shows on past expenses and in Reports."}
        maxLength={255}
        required
        data-autofocus
      />
      <Field id="description" label="Description">
        <TextArea id="description" name="description" defaultValue={category?.description ?? ""} maxLength={5000} />
      </Field>
      <TextField
        name="sortOrder"
        label="Place in the list"
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        defaultValue={category?.sortOrder ?? nextPlace}
        hint="The lowest number comes first."
      />
      <div>
        <CheckField name="isDefault" defaultChecked={category?.isDefault} disabled={category?.isDefault}>
          Use as the default
        </CheckField>
        <p className="text-sm text-muted-foreground">
          {category?.isDefault
            ? "To change this, make another category the default."
            : "A new expense starts with the default. It takes the place of the current one."}
        </p>
      </div>
    </FormDialog>
  )
}
