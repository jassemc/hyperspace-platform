import type { StatusTone } from "@/components/status-tag"
import { countOf } from "@/lib/list-counts"
import type { ListCountsDto, ResourceStatus } from "@/lib/service/HsService"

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

/** Green is free, blue is promised to someone, amber is free soon, red is taken, grey is out of use. */
export const RESOURCE_STATUS_TONES: Record<ResourceStatus, StatusTone> = {
    available: "good",
    reserved: "coming",
    partially_occupied: "waiting",
    occupied: "bad",
    unavailable: "off",
}

/** The colour and the word for how a room stands. An archived room says only that. */
export function statusLook({ active, status }: { active: boolean; status: ResourceStatus }): { tone: StatusTone; text: string } {
    if (!active) return { tone: "off", text: "Archived" }
    return { tone: RESOURCE_STATUS_TONES[status] ?? "off", text: RESOURCE_STATUS_LABELS[status] ?? "Unknown" }
}

export const RESOURCE_STATUS_VALUES = Object.keys(RESOURCE_STATUS_LABELS) as ResourceStatus[]

/** A tab for each status, with how many rooms are in it. No numbers when they could not be counted. */
export function statusTabs(counts: Pick<ListCountsDto, "counts"> | null) {
    return RESOURCE_STATUS_VALUES.map((value) => ({
        value,
        label: RESOURCE_STATUS_LABELS[value],
        count: countOf(counts, value),
    }))
}

export function isResourceStatus(value: string | undefined): value is ResourceStatus {
    return !!value && (RESOURCE_STATUS_VALUES as string[]).includes(value)
}
