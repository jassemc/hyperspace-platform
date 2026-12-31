import { CircleOff, Edit, Undo2 } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import type { PlanDto } from "@/lib/service/HsService"

/** What can be done with a plan, in its row and on its panel. None for staff. One no longer sold can only be sold again. */
export function PlanMenu({
  plan,
  onEdit,
  onSale,
  onPanel,
  busy,
}: Readonly<{
  plan: PlanDto
  /** Undefined for staff, whom the API refuses. */
  onEdit?: (plan: PlanDto) => void
  /** Asks before the sale stops, or starts again. */
  onSale?: (plan: PlanDto) => void
  onPanel?: boolean
  busy?: boolean
}>) {
  if (!onEdit) return null
  if (plan.status === "archived") {
    return (
      onSale && (
        <RecordMenu label={plan.name} onPanel={onPanel} busy={busy}>
          <DropdownMenuItem onSelect={() => onSale(plan)}>
            <Undo2 />
            Sell again
          </DropdownMenuItem>
        </RecordMenu>
      )
    )
  }
  return (
    <RecordMenu label={plan.name} onPanel={onPanel} busy={busy}>
      <DropdownMenuItem onSelect={() => onEdit(plan)}>
        <Edit />
        Edit
      </DropdownMenuItem>
      {onSale && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onSale(plan)}>
            <CircleOff />
            Stop selling
          </DropdownMenuItem>
        </>
      )}
    </RecordMenu>
  )
}
