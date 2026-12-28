"use client"

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import { DayField, SelectField, TextField } from "@/components/form/fields"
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

/** One expense, from the receipt in hand. For a new one it stays open for the next receipt. */
export function ExpenseLine({
  expense,
  categories: loaded,
  onClose,
}: Readonly<{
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
  const focusAmount = () => form.current?.querySelector<HTMLInputElement>("#amount")?.focus()
  useEffect(focusAmount, [])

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
      if (expense) return onClose()
      rememberCategory(category)
      setAmount("")
      setDescription("")
      focusAmount()
    },
  })

  const read = parseAmount(amount)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    if (read === null) {
      setWrongAmount(true)
      focusAmount()
      return
    }
    save(new FormData(event.currentTarget))
  }
  const closeOnEscape = (event: KeyboardEvent<HTMLFormElement>) => {
    // An open calendar closes first, and does so itself.
    const inCalendar = (event.target as Element).closest("[data-own-escape]")
    if (event.key === "Escape" && !inCalendar && !deleting && !pending) onClose()
  }

  return (
    <>
      <form
        ref={form}
        aria-label={expense ? "Change the expense" : "Record an expense"}
        onSubmit={submit}
        onKeyDown={closeOnEscape}
        className="grid gap-4 @2xl:grid-cols-[10rem_14rem_1fr]"
      >
        {expense && <input type="hidden" name="id" value={expense.id} />}
        <TextField
          name="amount"
          label="Amount in TND"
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
        />
        <SelectField name="categoryId" label="Category" value={category} onChange={(event) => setCategory(event.target.value)} required>
          {!category && <option value="">Choose one</option>}
          {categories.map(({ id, name }) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </SelectField>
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
        <div className="grid items-start gap-4 @lg:grid-cols-2 @2xl:col-span-2">
          {/* The calendar needs more room than its column has. Nothing is drawn beside it there. */}
          <DayField name="spentOn" label="Date" value={day} onChange={(next) => setPicked(next === today && !expense ? null : next)} max={today} className="grid-cols-1 @2xl:[&_[data-own-escape]]:w-80" />
          <SelectField name="method" label="Paid by" defaultValue={expense?.method ?? "cash"}>
            {EXPENSE_METHODS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </SelectField>
        </div>
        <div className="flex flex-wrap items-center gap-3 @2xl:justify-end @2xl:self-end">
          {expense && (
            <Button type="button" variant="ghost" size="touch" className="text-destructive" disabled={pending} onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
          <Button type="button" variant="outline" size="touch" onClick={onClose}>
            {expense ? "Cancel" : "Close"}
          </Button>
          <Button type="submit" size="touch" disabled={pending || categories.length === 0} className="min-w-24">
            {pending ? "Saving…" : expense ? "Save" : "Add"}
          </Button>
        </div>
        {(error || loaded === null) && (
          <p role="alert" className="font-semibold text-destructive @2xl:col-span-3">
            {error ?? "Could not load the categories. Reload to try again."}
          </p>
        )}
      </form>
      {expense && <DeleteExpenseAlert expense={expense} open={deleting} onOpenChange={setDeleting} onDeleted={onClose} />}
    </>
  )
}
