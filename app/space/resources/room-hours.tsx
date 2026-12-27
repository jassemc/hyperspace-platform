"use client"

import { daysText, toGroups } from "@/app/settings/locations/day-groups"
import { hoursText } from "@/app/settings/locations/week"
import { Choices } from "@/components/form/fields"
import { WeekHours } from "@/components/form/week-hours"
import type { LocationDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"

/** When a room is open in a week. Posts `bookingTimes`; null follows the space. */
export function RoomHours({
  location,
  loading,
  failed,
  followsSpace,
  onFollow,
  hours,
  onChange,
}: Readonly<{
  location: LocationDto | undefined
  loading: boolean
  failed: boolean
  followsSpace: boolean
  onFollow: (follows: boolean) => void
  /** Its own hours, or those of the space until they are changed. */
  hours: WeeklyOpeningHoursDto
  onChange: (hours: WeeklyOpeningHoursDto) => void
}>) {
  const ofSpace = location ? weekText(location.openingHours ?? {}) : failed ? "They could not be loaded" : loading ? "Loading…" : "Choose a location to see them"
  return (
    <div>
      <input type="hidden" name="bookingTimes" value={followsSpace ? "null" : JSON.stringify(hours)} />
      <Choices
        label="Opening hours"
        name="hoursFrom"
        value={followsSpace ? "space" : "room"}
        onChange={(from) => onFollow(from === "space")}
        options={[
          { value: "space", label: "Same as the space", detail: ofSpace },
          { value: "room", label: "Its own hours", detail: "Choose the days and times" },
        ]}
        className="sm:grid-cols-2"
      />
      {/* Another location has other hours to start from. */}
      {!followsSpace && (
        <div className="mt-5">
          <WeekHours key={location?.id} hours={hours} onChange={onChange} daysOff="the space's days off" />
        </div>
      )}
    </div>
  )
}

/** "Monday to Friday, 09:00 to 19:00; Saturday, 09:00 to 13:00" */
function weekText(week: WeeklyOpeningHoursDto): string {
  const open = toGroups(week).filter(({ days }) => days.length > 0)
  return open.map(({ days, windows }) => `${daysText(days)}, ${hoursText(windows)}`).join("; ") || "No opening hours yet"
}
