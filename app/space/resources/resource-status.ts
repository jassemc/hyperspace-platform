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

/** Pale blue is free, white with a line is taken, grey is out of use. The word says it too. */
export const RESOURCE_STATUS_CLASSES: Record<ResourceStatus, string> = {
    available: "bg-tint text-foreground",
    reserved: "border border-input bg-background text-foreground",
    partially_occupied: "border border-input bg-background text-foreground",
    occupied: "border border-input bg-background text-foreground",
    unavailable: "bg-slate-200 text-foreground",
}

export const RESOURCE_STATUS_VALUES = Object.keys(RESOURCE_STATUS_LABELS) as ResourceStatus[]

export const RESOURCE_STATUS_TABS = RESOURCE_STATUS_VALUES.map((value) => ({
    value,
    label: RESOURCE_STATUS_LABELS[value],
}))

export function isResourceStatus(value: string | undefined): value is ResourceStatus {
    return !!value && (RESOURCE_STATUS_VALUES as string[]).includes(value)
}
