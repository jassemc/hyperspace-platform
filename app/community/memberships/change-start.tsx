import { Choices } from "@/components/form/fields"
import { Notice } from "@/components/form/notice"
import { longDate } from "@/components/record/account"
import { formatTtc } from "@/lib/format"
import type { ChangePlanDto, MembershipDto, PlanChangeDto } from "@/lib/service/HsService"
import { BILL_WHAT_GOES_BACK } from "./deposit-return"

export type Start = ChangePlanDto["startsFrom"]

/** When a new plan or price counts. */
export function ChangeStart({
  membership,
  today,
  now,
  value,
  onChange,
}: Readonly<{ membership: MembershipDto; today: string; now: string; value: Start | ""; onChange: (start: Start) => void }>) {
  const next = membership.nextRenewalAt
  return (
    <Choices<Start>
      label="When does it count?"
      name="startsFrom"
      value={value}
      onChange={onChange}
      className="sm:grid-cols-2"
      options={[
        { value: "now", label: "Now", detail: now },
        {
          value: "next_renewal",
          label: "From the next renewal",
          detail: next ? `Nothing changes before ${longDate(next, today)}.` : "This membership has no renewal to come.",
        },
      ]}
    />
  )
}

/** The change that waits already, and what an invoiced period gives back. */
export function ChangeNotices({ membership, change }: Readonly<{ membership: MembershipDto; change?: PlanChangeDto }>) {
  const planned = membership.plannedChange
  return (
    <>
      {planned && (
        <Notice>
          {planned.priceOnly ? "A new price is already planned." : `A change to ${planned.planName} is already planned.`} This one replaces it.
        </Notice>
      )}
      {change?.startsFrom === "now" && change.totalHt < 0 && (
        <Notice warn={false}>
          The current period is already billed. A line of {formatTtc(change.totalTtc)} is added to Charges. {BILL_WHAT_GOES_BACK}
        </Notice>
      )}
    </>
  )
}
