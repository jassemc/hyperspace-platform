import { formatDate } from "@/lib/format"
import type { CurrentPlanDto } from "@/lib/service/HsService"

/** What the name of a plan leaves out: when it starts or ends, that it is paused, or that the company holds it. */
export function currentPlanNotes(
  { endsAt, heldBy, startsAt, status }: CurrentPlanDto,
  row: "member" | "company"
): string[] {
  return [
    status === "paused" && "Paused",
    status === "pending" && `From ${formatDate(startsAt)}`,
    endsAt && `Until ${formatDate(endsAt)}`,
    // On its own row the holder goes without saying.
    heldBy !== row && (heldBy === "company" ? "Through the company" : "Held by one person"),
  ].filter(Boolean) as string[]
}
