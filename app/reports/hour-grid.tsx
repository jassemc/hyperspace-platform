import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DAY_LABELS } from "@/app/settings/locations/location-meta"
import { formatAmount } from "@/lib/format"
import type { OpenSpaceDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { shade } from "./space"

/** By step of `shade`. The number stays at least 4.5 to 1 against each. */
const SHADES = ["", "bg-chart-1/12", "bg-chart-1/30", "bg-chart-1/55", "bg-chart-1 text-primary-foreground"]

/** The average of each hour, a row per weekday. */
export function HourGrid({ hours, days, seats }: Readonly<Pick<OpenSpaceDto, "hours" | "days" | "seats">>) {
  return (
    <div className="w-full rounded-md border">
      <Table className="tabular-nums">
        <TableCaption className="sr-only">People there on average, by weekday and hour</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className="sticky left-0 bg-background">Day</TableHead>
            {hours.map((hour) => (
              <TableHead key={hour} scope="col" className="text-center">{`${String(hour).padStart(2, "0")}:00`}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {days.map(({ weekday, average }) => (
            <TableRow key={weekday}>
              <TableHead scope="row" className="sticky left-0 bg-background">{DAY_LABELS[weekday]}</TableHead>
              {hours.map((hour, index) => (
                <TableCell key={hour} className={cn("text-center", SHADES[shade(average[index], seats)])}>
                  {formatAmount(average[index])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
