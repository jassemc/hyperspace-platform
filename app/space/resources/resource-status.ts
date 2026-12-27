import type { ResourceStatus } from "@/lib/service/HsService"

/**
 * `status` is derived by the API at read time from the resource's own
 * occupancy plus its parent chain and children, so it is display-only.
 */
export const RESOURCE_STATUS_LABELS: Record<ResourceStatus, string> = {
    available: "Available",
    reserved: "Reserved",
    // Taken now, and free again within 90 days.
    partially_occupied: "Free soon",
    occupied: "Occupied",
    unavailable: "Unavailable",
}

export const OUT_OF_USE = "bg-slate-200 text-slate-700"

/** Green is free, blue is promised to someone, amber is free soon, red is taken, grey is out of use. */
export const RESOURCE_STATUS_CLASSES: Record<ResourceStatus, string> = {
    available: "bg-free-tint text-free",
    reserved: "bg-later-tint text-later",
    partially_occupied: "bg-soon-tint text-soon",
    occupied: "bg-taken-tint text-taken",
    unavailable: OUT_OF_USE,
}

/** The colours and the word for how a room stands. An archived room says only that. */
export function statusLook({ active, status }: { active: boolean; status: ResourceStatus }) {
    if (!active) return { className: OUT_OF_USE, text: "Archived" }
    return { className: RESOURCE_STATUS_CLASSES[status] ?? OUT_OF_USE, text: RESOURCE_STATUS_LABELS[status] ?? "Unknown" }
}

export const RESOURCE_STATUS_VALUES = Object.keys(RESOURCE_STATUS_LABELS) as ResourceStatus[]

/** A tab for each status, with how many of these rooms are in it. No numbers when the rooms are not known. */
export function statusTabs(rooms: { status: ResourceStatus }[] | null) {
    return RESOURCE_STATUS_VALUES.map((value) => ({
        value,
        label: RESOURCE_STATUS_LABELS[value],
        count: rooms?.filter(({ status }) => status === value).length,
    }))
}

/** One page of the rooms with a status, out of all of them. `results` is null when they could not be loaded. */
export function roomsOnPage<R extends { status: ResourceStatus }>(
    rooms: R[] | null,
    { status, limit, offset }: { status?: ResourceStatus; limit: number; offset: number },
): { results: R[] | null; total: number } {
    if (!rooms) return { results: null, total: 0 }
    const found = status ? rooms.filter((room) => room.status === status) : rooms
    return { results: found.slice(offset, offset + limit), total: found.length }
}

export function isResourceStatus(value: string | undefined): value is ResourceStatus {
    return !!value && (RESOURCE_STATUS_VALUES as string[]).includes(value)
}
