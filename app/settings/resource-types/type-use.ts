import type { ResourceTypeDto } from "@/lib/service/HsService"

type TypeFlags = Pick<ResourceTypeDto, "bookingMode" | "canBook" | "canAssign">

/** What is done with a kind of room, in place of three settings that only go together in these ways. */
export const TYPE_USES = [
  { value: "hourly", label: "Booked by the hour", detail: "Meeting rooms, phone booths.", flags: { bookingMode: "hourly", canBook: true, canAssign: false } },
  { value: "daily", label: "Booked by the day", detail: "Event rooms, day offices.", flags: { bookingMode: "daily", canBook: true, canAssign: false } },
  { value: "assigned", label: "Given to a membership", detail: "Offices, and desks that are shared or someone keeps.", flags: { bookingMode: "none", canBook: false, canAssign: true } },
  { value: "open", label: "Neither", detail: "Places people just walk into, such as a lounge.", flags: { bookingMode: "none", canBook: false, canAssign: false } },
] as const satisfies { value: string; label: string; detail: string; flags: TypeFlags }[]

export type TypeUse = (typeof TYPE_USES)[number]["value"]

const NOT_USED = "Not booked or given out"

/** "Booked by the hour", or what of it applies when the settings are an unusual mix. */
export function usedAs(type: TypeFlags): string {
  const use = TYPE_USES.find(({ value }) => value === typeUseOf(type))
  if (use) return use.value === "open" ? NOT_USED : use.label
  return [type.canBook && "Can be booked", type.canAssign && "Can be given to a membership"].filter(Boolean).join(", ") || NOT_USED
}

/** "" for a mix that is none of these. */
export function typeUseOf(flags: TypeFlags): TypeUse | "" {
  const use = TYPE_USES.find(
    ({ flags: own }) => own.bookingMode === flags.bookingMode && own.canBook === flags.canBook && own.canAssign === flags.canAssign
  )
  return use?.value ?? ""
}
