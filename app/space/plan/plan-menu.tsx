import { CircleOff, Edit } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import type { PlanDto } from "@/lib/service/HsService"

/** What can be done with a plan, in its row and on its panel. None for staff, or once it is no longer sold. */
export function PlanMenu({
  plan,
  onEdit,
  onStop,
  onPanel,
  busy,
}: Readonly<{
  plan: PlanDto
  /** Undefined for staff, whom the API refuses. */
  onEdit?: (plan: PlanDto) => void
  onStop?: (plan: PlanDto) => void
  onPanel?: boolean
  busy?: boolean
}>) {
  if (!onEdit || plan.status === "archived") return null
  return (
    <RecordMenu label={plan.name} onPanel={onPanel} busy={busy}>
      <DropdownMenuItem onSelect={() => onEdit(plan)}>
        <Edit />
        Edit
      </DropdownMenuItem>
      {onStop && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onStop(plan)}>
            <CircleOff />
            Stop selling
          </DropdownMenuItem>
        </>
      )}
    </RecordMenu>
  )
}
