import type { StatusTone } from "@/components/status-tag"
import type { CompanyStatus } from "@/lib/service/HsService"

/**
 * Derived by the API on read, from the memberships, charges and open leads of
 * the company and its members; never set by hand.
 */
export const COMPANY_STATUS_LABELS: Record<CompanyStatus, string> = {
    lead: "Lead",
    "drop-in": "Drop-in",
    pending: "Pending",
    active: "Active",
    former: "Former",
    inactive: "Inactive",
}

export const COMPANY_STATUS_TONES: Record<CompanyStatus, StatusTone> = {
    active: "good",
    lead: "coming",
    "drop-in": "plain",
    pending: "waiting",
    former: "bad",
    inactive: "off",
}

export const COMPANY_STATUS_VALUES = Object.keys(COMPANY_STATUS_LABELS) as CompanyStatus[]

export const COMPANY_STATUS_TABS = COMPANY_STATUS_VALUES.map((value) => ({
    value,
    label: COMPANY_STATUS_LABELS[value],
}))
