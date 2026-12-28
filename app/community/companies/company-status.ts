import type { StatusTone } from "@/components/status-tag"
import type { CompanyStatus } from "@/lib/service/HsService"

/**
 * Derived on read from the company's memberships; display-only, the list
 * has no status filter.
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
