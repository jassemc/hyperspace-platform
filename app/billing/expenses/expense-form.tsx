"use client"

import { useRef, useState } from "react"
import { DayField, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { Button } from "@/components/ui/button"
import type { ActionState } from "@/lib/action-state"
import { businessToday, formatCalendarDate, formatSum } from "@/lib/format"
import type { ExpenseCategoryDto, ExpenseDto } from "@/lib/service/HsService"
import { createExpenseAction, updateExpenseAction } from "./actions"
import { DeleteExpenseAlert } from "./delete-expense-alert"
import { EXPENSE_METHODS, parseAmount } from "./expense-values"
import { lastCategory, rememberCategory } from "./last-category"

/** The last one used, or the default while that one is unknown. */
function firstCategory(categories: ExpenseCategoryDto[]): string {
  const last = lastCategory()
  const start = categories.find(({ id }) => id === last) ?? categories.find(({ isDefault }) => isDefault)
  return start?.id ?? ""
}

/** One expense, from the receipt in hand. Mount it only while open: it starts from its props once. */
export function ExpenseForm({
  expense,
  categories: loaded,
  onClose,
}: Readonly<{
  /** The one to change. A new one without it. */
  expense?: ExpenseDto
  /** Null when they could not be loaded. */
  categories: ExpenseCategoryDto[] | null
  onClose: () => void
}>) {
  const categories = loaded ?? (expense ? [expense.category] : [])
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "")
  const [description, setDescription] = useState(expense?.description ?? "")
  const [category, setCategory] = useState(() => expense?.category.id ?? firstCategory(loaded ?? []))
  // Read again on every change, and kept apart from a picked day: the page can stay open overnight.
  const today = businessToday()
  const [picked, setPicked] = useState(expense?.spentOn ?? null)
  const day = picked ?? today
  const [wrongAmount, setWrongAmount] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  /** The form stays for the next receipt once this one is saved. */
  const another = useRef(false)
  const focusAmount = () => form.current?.querySelector<HTMLInputElement>("#amount")?.focus()

  const { save, pending, error } = useFormSave<ActionState>({
    action: expense ? updateExpenseAction : createExpenseAction,
    done: expense ? "Expense saved" : `Expense recorded for ${formatCalendarDate(day)}`,
    problems: {
      expense_date_in_future: "An expense cannot be dated after today.",
      expense_not_found: "This expense was deleted in the meantime.",
      expense_category_not_found: "This category is gone. Reload the page and choose another one.",
    },
    fallback: "Could not save the expense. Try again.",
    onClose: () => {
      if (!expense) rememberCategory(category)
      if (!another.current) return onClose()
      setAmount("")
      setDescription("")
      focusAmount()
    },
  })

  const read = parseAmount(amount)
  const submit = (data: FormData, stay = false) => {
    if (pending) return
    if (read === null) {
      setWrongAmount(true)
      focusAmount()
      return
    }
    another.current = stay
    save(data)
  }
  const recordAnother = () => {
    if (form.current?.reportValidity()) submit(new FormData(form.current), true)
  }

  return (
    <>
      <FormDialog
        small
        title={expense ? "Edit expense" : "Record expense"}
        description={expense ? undefined : "What the space paid, as it is on the receipt."}
        // The answer decides what happens next, so it cannot be closed before.
        onClose={() => !pending && onClose()}
        onSubmit={(data) => submit(data)}
        formRef={form}
        aside={
          <>
            <SaveBlock
              label={expense ? "Save changes" : "Record expense"}
              pending={pending}
              missing={categories.length === 0 ? "Could not load the categories. Reload to try again." : null}
              error={error}
            />
            {expense ? (
              <Button type="button" variant="ghost" size="touch" className="text-destructive" disabled={pending} onClick={() => setDeleting(true)}>
                Delete expense
              </Button>
            ) : (
              <Button type="button" variant="outline" size="touch" disabled={pending || categories.length === 0} onClick={recordAnother}>
                Record and add another
              </Button>
            )}
          </>
        }
      >
        {expense && <input type="hidden" name="id" value={expense.id} />}
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="amount"
            label="Amount, in TND"
            placeholder="86.400"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            readOnly={pending}
            onChange={(event) => {
              setAmount(event.target.value)
              setWrongAmount(false)
            }}
            problem={wrongAmount ? "Type an amount above zero, like 86.400." : null}
            // The list writes 1,200 for a thousand, and here a comma starts the millimes.
            hint={read !== null && amount.includes(",") && `This is ${formatSum(read)}.`}
            required
            data-autofocus
          />
          <SelectField
            name="categoryId"
            label="Category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            hint={expense && loaded === null && "The other categories could not be loaded."}
            required
          >
            {!category && <option value="">Choose one</option>}
            {categories.map(({ id, name }) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </SelectField>
        </div>
        <TextField
          name="description"
          label="What"
          placeholder="Coffee and cups"
          autoComplete="off"
          value={description}
          readOnly={pending}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={255}
          pattern=".*\S.*"
          title="What was bought, and from whom"
          required
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <DayField name="spentOn" label="Date" value={day} onChange={(next) => setPicked(next === today && !expense ? null : next)} max={today} />
          <SelectField name="method" label="Paid by" defaultValue={expense?.method ?? "cash"}>
            {EXPENSE_METHODS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </SelectField>
        </div>
      </FormDialog>
      {expense && <DeleteExpenseAlert expense={expense} open={deleting} onOpenChange={setDeleting} onDeleted={onClose} />}
    </>
  )
}
