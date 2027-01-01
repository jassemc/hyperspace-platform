"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Copy } from "lucide-react"
import { type Customer, CustomerPicker } from "@/components/form/customer-picker"
import { Choices, DayField, Field, TextArea, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { ListPicker } from "@/components/form/list-picker"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { Button } from "@/components/ui/button"
import { allPages } from "@/lib/all-pages"
import { copyText } from "@/lib/copy-text"
import { businessToday, formatCalendarDate } from "@/lib/format"
import { getListDiscounts } from "@/lib/service"
import type { DiscountDto } from "@/lib/service/HsService"
import { createVouchersAction, type NewVouchersState } from "./voucher-actions"
import { startingLastDay, voucherGives, voucherOptions } from "./voucher-meta"

const loadDiscounts = async () => ({
  results: await allPages<DiscountDto>((page) => getListDiscounts({ ...page, sort: "ASC", status: "active" })),
})

type GivenTo = "nobody" | "person" | "other"

const GIVEN_TO: { value: GivenTo; label: string }[] = [
  { value: "nobody", label: "Nobody in particular" },
  { value: "person", label: "A person on record" },
  { value: "other", label: "Someone else" },
]

const vouchers = (count: number) => (count === 1 ? "voucher" : `${count} vouchers`)

/** Mount it only while open. Once saved it shows the codes, until staff close it. */
export function NewVoucherForm({ onClose }: Readonly<{ onClose: () => void }>) {
  const [discountId, setDiscountId] = useState("")
  const [typedCount, setCount] = useState("1")
  const [givenTo, setGivenTo] = useState<GivenTo>("nobody")
  const [person, setPerson] = useState<Customer | null>(null)
  const [holderName, setHolderName] = useState("")
  // Null until staff choose or clear it: then it follows the discount.
  const [chosenDay, setLastDay] = useState<string | null>(null)
  const discounts = useList<DiscountDto>(loadDiscounts)
  const router = useRouter()
  const { save, pending, error, state } = useFormSave<NewVouchersState>({
    action: createVouchersAction,
    done: ({ codes = [] }) => (codes.length === 1 ? "Voucher made" : `${codes.length} vouchers made`),
    fallback: "The vouchers could not be made.",
    // It stays open to show the codes.
    onClose: () => {},
  })
  // Staff are sent to the list behind the form, which a lost connection left as it was.
  useEffect(() => {
    if (state.unsure) router.refresh()
  }, [state, router])

  const discount = discounts.items?.find(({ id }) => id === discountId)
  const options = discounts.items && voucherOptions(discounts.items)
  const lastDay = chosenDay ?? startingLastDay(discount)
  const count = Number(typedCount) || 0
  const until = lastDay ? formatCalendarDate(lastDay) : "No last day"
  const { codes } = state

  if (codes) {
    return (
      <FormDialog
        title={codes.length === 1 ? "Voucher made" : `${codes.length} vouchers made`}
        onClose={onClose}
        onSubmit={() => {}}
        small
        stays
        aside={
          <Button type="button" variant="outline" size="touch" onClick={onClose}>
            Close
          </Button>
        }
      >
        <NewCodes codes={codes} terms={discount && `${discount.code}: ${voucherGives(discount)}. ${lastDay ? `Last day ${until}.` : "It has no last day."}`} />
      </FormDialog>
    )
  }

  return (
    <FormDialog
      title="New voucher"
      description="A code that gives a discount one time. Whoever has it can use it."
      // Closed while it saves, nobody would read the codes or the refusal.
      onClose={() => !pending && onClose()}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Discount", value: discount?.code },
              { label: "Gives", value: discount && voucherGives(discount) },
              { label: "How many", value: count },
              { label: "Given to", value: givenTo === "person" ? person?.title : givenTo === "other" ? holderName.trim() : "Nobody in particular" },
              { label: "Last day", value: until },
            ]}
          />
          <SaveBlock
            label={`Make ${vouchers(count || 1)}`}
            pending={pending}
            pendingLabel="Making…"
            missing={chooseFirst([!discount && "a discount", givenTo === "person" && !person && "a person"])}
            error={error}
          />
        </>
      }
    >
      <ListPicker
        label="Discount"
        placeholder="Code or name of a discount"
        name="discountId"
        options={options}
        failed={discounts.failed}
        empty="No discount can be given now. Add one under Discounts first."
        value={options?.find(({ id }) => id === discountId) ?? null}
        onChange={(option) => setDiscountId(option?.id ?? "")}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="count"
          label="How many"
          type="number"
          inputMode="numeric"
          min="1"
          max="100"
          step="1"
          value={typedCount}
          onChange={(event) => setCount(event.target.value)}
          hint="Each has its own code. Up to 100."
          required
        />
        <DayField label="Last day" name="validUntil" value={lastDay} onChange={setLastDay} min={businessToday()} placeholder="No last day" clearable />
      </div>
      <Choices label="Given to" name="givenTo" value={givenTo} onChange={setGivenTo} options={GIVEN_TO} className="sm:grid-cols-3" />
      {givenTo === "person" && <CustomerPicker value={person} onChange={setPerson} only="member" />}
      {givenTo === "other" && (
        <TextField
          name="holderName"
          label="Who"
          placeholder="Sara's friend"
          maxLength={120}
          value={holderName}
          onChange={(event) => setHolderName(event.target.value)}
          autoComplete="off"
          required
        />
      )}
      <Field id="note" label="Note" hint="Only staff see it.">
        <TextArea id="note" name="note" aria-describedby="note-note" maxLength={500} rows={2} />
      </Field>
    </FormDialog>
  )
}

function NewCodes({ codes, terms }: Readonly<{ codes: string[]; terms: string | undefined }>) {
  const one = codes.length === 1
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {terms && <p className="min-w-0 wrap-anywhere">{terms}</p>}
        <Button
          type="button"
          size="touch"
          autoFocus
          onClick={() => copyText(codes.join("\n"), one ? `Voucher ${codes[0]}` : `${codes.length} codes`)}
        >
          <Copy />
          {one ? "Copy code" : "Copy all codes"}
        </Button>
      </div>
      <ul className={one ? "text-3xl" : "grid grid-cols-2 gap-x-6 gap-y-2 text-lg sm:grid-cols-3"}>
        {codes.map((code) => (
          <li key={code} className="font-bold tabular-nums">
            {code}
          </li>
        ))}
      </ul>
    </>
  )
}
