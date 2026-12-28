"use client"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { busiest, hoursText, type HourOfDay } from "./day-hours"

const peopleText = (count: number) => `${count} ${count === 1 ? "person" : "people"}`
const seatsText = (seats: number) => `${seats} hot ${seats === 1 ? "desk" : "desks"}`

/** How many people were there each hour of today, against the hot desks. */
export function HoursChart({ hours, seats }: Readonly<{ hours: HourOfDay[]; seats: number }>) {
  const most = busiest(hours)
  const top = Math.max(most.people, seats)
  const height = (count: number) => `${(count / top) * 100}%`
  const every = Math.ceil(hours.length / 6)
  return (
    <figure className="pt-3">
      <figcaption className="pb-3 text-muted-foreground">{hoursText(hours)}</figcaption>
      <div aria-hidden="true">
        <div className="relative mt-5 flex h-28 items-end border-b border-input">
          {hours.map(({ from, to, people, when }) => (
            <Tooltip key={from}>
              <TooltipTrigger asChild>
                <div className="group flex h-full min-w-0 flex-1 items-end justify-center px-px hover:bg-secondary">
                  {people > 0 && (
                    <div
                      className={cn("min-h-1 w-full max-w-6 rounded-t-sm", when === "now" ? "bg-primary" : "bg-primary/45")}
                      style={{ height: height(people) }}
                    />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent className="text-sm tabular-nums">
                <span className="block font-bold">{when === "later" ? "Still to come" : peopleText(people)}</span>
                {from} to {to}
                {seats > 0 && `, ${seatsText(seats)}`}
              </TooltipContent>
            </Tooltip>
          ))}
          {seats > 0 && (
            <div className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-muted-foreground" style={{ bottom: height(seats) }}>
              <span className="absolute right-0 bottom-0.5 bg-background/80 pl-1 text-xs text-muted-foreground">{seatsText(seats)}</span>
            </div>
          )}
        </div>
        <div className="flex pt-1 text-xs text-muted-foreground tabular-nums">
          {hours.map(({ from, when }, index) => (
            <span key={from} className={cn("min-w-0 flex-1 text-center", when === "now" && "font-bold text-foreground")}>
              {index % every === 0 && <span className="-mx-4">{from.slice(0, 2)}</span>}
            </span>
          ))}
        </div>
      </div>
      {/* A table does not shrink, so what hides it goes around it. */}
      <div className="sr-only">
        <table>
          <caption>People in the space today, by hour{seats > 0 && `. There are ${seatsText(seats)}`}</caption>
          <tbody>
            {hours
              .filter(({ when }) => when !== "later")
              .map(({ from, to, people }) => (
                <tr key={from}>
                  <th scope="row">{from} to {to}</th>
                  <td>{peopleText(people)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
