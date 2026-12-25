import Link from "next/link"
import { membershipSnapshot } from "@/app/community/memberships/membership-snapshot"
import { membershipValue } from "@/app/community/memberships/membership-value"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import type { MembershipDto } from "@/lib/service/HsService"
import { formatPriceHt } from "@/lib/format"
import { cycleWords, termLine } from "./account"
import { BandItem } from "./account-band"

/** The plan a customer is on: its name, what it costs, and how long it runs. */
export function PlanItem({
  plan,
  today,
}: Readonly<{ plan: { membership: MembershipDto; more: number } | null; today: string }>) {
  if (!plan) {
    return (
      <BandItem label="Plan" value="None">
        No current membership.
      </BandItem>
    )
  }
  const { membership, more } = plan
  const value = membershipValue(membership)
  return (
    <BandItem
      label="Plan"
      value={
        <Link href={membershipPath(membership.id)} prefetch={false} className="no-underline! hover:underline!">
          {membership.name}
        </Link>
      }
      light={more > 0 ? `and ${more} more` : undefined}
    >
      {value.planListHt !== null && (
        <p>
          {formatPriceHt(value.totalHt)} {cycleWords(membershipSnapshot(membership).plan?.cycleMonths)}, before tax
        </p>
      )}
      <p>{termLine(membership, today)}</p>
    </BandItem>
  )
}
