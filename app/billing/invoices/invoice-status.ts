import { asEnum } from "@/lib/search-params"
import type { InvoiceStatus } from "@/lib/service/HsService"

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
    draft: "Draft",
    sent: "Sent",
    paid: "Paid",
    void: "Void",
}

export const INVOICE_STATUS_CLASSES: Record<InvoiceStatus, string> = {
    draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
    sent: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    paid: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    void: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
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
