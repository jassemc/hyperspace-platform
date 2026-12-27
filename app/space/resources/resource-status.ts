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

export const RESOURCE_STATUS_VALUES = Object.keys(RESOURCE_STATUS_LABELS) as ResourceStatus[]

/** A tab for each status, with how many of these rooms are in it. No numbers when the rooms are not known. */
export function statusTabs(rooms: { status: ResourceStatus }[] | null) {
    return RESOURCE_STATUS_VALUES.map((value) => ({
        value,
        label: RESOURCE_STATUS_LABELS[value],
        count: rooms?.filter(({ status }) => status === value).length,
    }))
}

export function isResourceStatus(value: string | undefined): value is ResourceStatus {
    return !!value && (RESOURCE_STATUS_VALUES as string[]).includes(value)
}
