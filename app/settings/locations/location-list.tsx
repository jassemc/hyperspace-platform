"use client"

import { Plus } from "lucide-react"
import { LOAD_FAILED } from "@/app/today/section"
import { ListHeader } from "@/components/list-page"
import { useEditing } from "@/components/setup/use-editing"
import { Button } from "@/components/ui/button"
import { businessToday, formatCalendarDate } from "@/lib/format"
import type { LocationDto } from "@/lib/service/HsService"
import { AddLocationForm } from "./add-location-form"
import { addressLine, comingDaysOff, weekOf } from "./week"

/** There is one location, or a few, so each is shown in full instead of as a row. */
export function LocationList({ locations, canManage }: Readonly<{ locations: LocationDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<LocationDto>()
  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title="Location">
        {canManage && (
          <Button variant="outline" size="touch" onClick={add}>
            <Plus />
            New location
          </Button>
        )}
      </ListHeader>
      <p className="max-w-prose px-4 pb-6 text-muted-foreground">
        Rooms can be booked in the opening hours and not on days off.
        {!canManage && " Only an administrator can change it."}
      </p>
      <div className="grid gap-12 px-4">
        {locations === null && <p className="border-t py-6 text-destructive">{LOAD_FAILED}</p>}
        {locations?.length === 0 && <p className="border-t py-10 text-muted-foreground">There is no location yet.</p>}
        {locations?.map((location) => (
          <Location key={location.id} location={location} onEdit={canManage ? () => edit(location) : undefined} />
        ))}
      </div>
      <AddLocationForm key={editing?.id ?? "new"} {...form} editingLocation={editing} />
    </div>
  )
}

function Location({ location, onEdit }: Readonly<{ location: LocationDto; onEdit?: () => void }>) {
  const { id, name, active, address, timezone, openingHours, closedDays } = location
  const week = weekOf(openingHours)
  const daysOff = comingDaysOff(closedDays, businessToday(timezone))
  return (
    <section aria-labelledby={`location-${id}`} className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="rounded-xl bg-primary p-5 text-primary-foreground sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {!active && <p className="mb-2 inline-block rounded-md bg-white px-2 py-0.5 font-bold text-foreground">Not in use</p>}
            <h2 id={`location-${id}`} className="text-[1.75rem] leading-tight font-extrabold tracking-tight wrap-anywhere">{name}</h2>
            <p>{addressLine(address) || "No address yet"}</p>
          </div>
          {onEdit && (
            <Button variant="sky" size="touch" onClick={onEdit} aria-label={`Edit ${name}`}>
              Edit
            </Button>
          )}
        </div>
        {week ? (
          <div className="pt-6">
            <dl>
              {week.rows.map(({ day, label, hours, bars }) => (
                <div key={day} className="grid grid-cols-[7rem_1fr] items-center gap-x-4 border-t border-white/30 py-2 sm:grid-cols-[7rem_1fr_minmax(8.5rem,auto)]">
                  <dt>{label}</dt>
                  <span aria-hidden className="relative hidden h-7 rounded-md bg-white/15 sm:block">
                    {bars.map(({ left, width }) => (
                      <span key={left} className="absolute inset-y-1 rounded-sm bg-white" style={{ left: `${left}%`, width: `${width}%` }} />
                    ))}
                  </span>
                  <dd className="text-right font-bold tabular-nums">{hours}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p className="pt-6 font-bold">No opening hours yet, so nothing can be booked here.</p>
        )}
        <p className="pt-3 text-sm">Times are in the {timezone.replaceAll("_", " ")} zone.</p>
      </div>
      <div>
        <h3 className="border-b-2 border-foreground pb-2 text-xl font-extrabold tracking-tight">Next days off</h3>
        {daysOff.length === 0 ? (
          <p className="py-4 text-muted-foreground">None planned.</p>
        ) : (
          <ul>
            {daysOff.map(({ from, to, description, yearly }) => (
              <li key={`${from}-${description}`} className="flex flex-wrap justify-between gap-x-6 border-b py-3">
                <span className="font-bold">{description}</span>
                <span className="tabular-nums">
                  {formatCalendarDate(from)}
                  {to !== from && ` to ${formatCalendarDate(to)}`}
                  {yearly && <span className="text-muted-foreground">, every year</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
