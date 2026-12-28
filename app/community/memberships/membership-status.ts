import type { StatusTone } from "@/components/status-tag"
import type { MembershipStatus } from "@/lib/service/HsService"

/** Derived from the membership's dates on every read, so it is display-only. */
export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
    pending: "Pending",
    active: "Active",
    paused: "Paused",
    ended: "Ended",
}

export const MEMBERSHIP_STATUS_TONES: Record<MembershipStatus, StatusTone> = {
    pending: "waiting",
    active: "good",
    paused: "coming",
    ended: "off",
}

export const MEMBERSHIP_STATUS_VALUES = Object.keys(MEMBERSHIP_STATUS_LABELS) as MembershipStatus[]

export const MEMBERSHIP_STATUS_TABS = MEMBERSHIP_STATUS_VALUES.map((value) => ({
    value,
    label: MEMBERSHIP_STATUS_LABELS[value],
}))
