import type { StatusTone } from "@/components/status-tag"
import { asEnum } from "@/lib/search-params"
import type { InvoiceStatus } from "@/lib/service/HsService"

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
    draft: "Draft",
    sent: "Sent",
    paid: "Paid",
    void: "Void",
}

export const INVOICE_STATUS_TONES: Record<InvoiceStatus, StatusTone> = {
    draft: "off",
    sent: "coming",
    paid: "good",
    void: "bad",
}

/** The list's tabs: the statuses, and the sent ones that are past their due date. */
export type InvoiceTab = InvoiceStatus | "overdue"

export const INVOICE_STATUS_TABS: { value: InvoiceTab; label: string }[] = [
    { value: "draft", label: "Draft" },
    { value: "sent", label: "Sent" },
    { value: "overdue", label: "Overdue" },
    { value: "paid", label: "Paid" },
    { value: "void", label: "Void" },
]

/** What a tab asks the API for; an unknown value asks for everything. */
export function invoiceTab(value: string | undefined): {
    tab?: InvoiceTab
    filter: { status?: InvoiceStatus; overdue?: true }
} {
    const tab = asEnum(value, INVOICE_STATUS_TABS.map((option) => option.value))
    return { tab, filter: tab === "overdue" ? { overdue: true } : { status: tab } }
}
