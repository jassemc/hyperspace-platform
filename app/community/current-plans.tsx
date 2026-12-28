import { RowLink } from "@/components/row-link"
import { NoValue } from "@/components/stacked-label"
import type { CurrentPlanDto } from "@/lib/service/HsService"
import { currentPlanNotes } from "./current-plan-notes"
import { membershipPath } from "./memberships/[id]/membership-route"

/** The plan of a member or company in their list, linked to its membership; the others only by number. */
export function CurrentPlans({ plans, row }: Readonly<{ plans?: CurrentPlanDto[]; row: "member" | "company" }>) {
  const [first, ...others] = plans ?? []
  if (!first) return <NoValue />
  return (
    <div className="flex flex-col items-start">
      <span>
        <RowLink href={membershipPath(first.membershipId)} className="font-normal">
          {first.name}
        </RowLink>
        {others.length > 0 && (
          <span className="text-muted-foreground" title={others.map(({ name }) => name).join(", ")}>
            {" "}
            and {others.length} more
          </span>
        )}
      </span>
      {currentPlanNotes(first, row).map((note) => (
        <span key={note} className="text-xs text-muted-foreground">
          {note}
        </span>
      ))}
    </div>
  )
}
