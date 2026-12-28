import type { StatusTone } from "@/components/status-tag"
import type { MemberStatus, MemberStatusUpdate } from "@/lib/service/HsService"

/**
 * `status` is derived by the API on read from the member's lifecycle. Staff can
 * pin it to `former` or `contact` via PUT /members/:id/status; `auto` clears the
 * pin and hands the value back to the derivation.
 */
export const MEMBER_STATUS_LABELS: Record<MemberStatus, string> = {
    lead: "Lead",
    "drop-in": "Drop-in",
    pending: "Pending",
    active: "Active",
    former: "Former",
    contact: "Contact",
}

export const MEMBER_STATUS_TONES: Record<MemberStatus, StatusTone> = {
    active: "good",
    lead: "coming",
    "drop-in": "plain",
    pending: "waiting",
    former: "bad",
    contact: "off",
}

export const MEMBER_STATUS_VALUES = Object.keys(MEMBER_STATUS_LABELS) as MemberStatus[]

export const MEMBER_STATUS_TABS = MEMBER_STATUS_VALUES.map((value) => ({
    value,
    label: MEMBER_STATUS_LABELS[value],
}))

/** The values PUT /members/:id/status accepts. */
export const MEMBER_STATUS_OVERRIDE_OPTIONS: { value: MemberStatusUpdate; label: string; hint: string }[] = [
    { value: "auto", label: "Automatic", hint: "Follows their memberships, bookings and visits" },
    { value: "former", label: "Former", hint: "Stays a past member, whatever they do" },
    { value: "contact", label: "Contact", hint: "Stays someone you know, not a member" },
]
