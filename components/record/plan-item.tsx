import Link from "next/link"
import { membershipSnapshot } from "@/app/community/memberships/membership-snapshot"
import { membershipValue } from "@/app/community/memberships/membership-value"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { formatHt } from "@/lib/format"
import { roomUrl } from "@/lib/navigation-config"
import { cycleWords, longDate, termLine, type PlanNow } from "./account"
import { BandItem } from "./account-band"

/** The plan a customer is on: its name, what it costs, and how long it runs. */
export function PlanItem({
  loaded,
  plan,
  today,
  showRooms = false,
}: Readonly<{ loaded: boolean; plan: PlanNow | null; today: string; showRooms?: boolean }>) {
  if (!loaded) {
    return (
      <BandItem label="Plan" value="Unknown">
        Could not load the plan. Reload to try again.
      </BandItem>
    )
  }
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
          {formatHt(value.totalHt)} {cycleWords(membershipSnapshot(membership).plan?.cycleMonths)}
        </p>
      )}
      <p>{termLine(membership, today)}</p>
      {showRooms &&
        membership.resources?.map(({ id, name, typeSlug, startsAt }) => (
          <p key={`${id}-${startsAt}`}>
            <Link href={roomUrl(id, typeSlug)} prefetch={false}>
              {name}
            </Link>
            {startsAt.slice(0, 10) > today && ` from ${longDate(startsAt, today)}`}
          </p>
        ))}
    </BandItem>
  )
}
