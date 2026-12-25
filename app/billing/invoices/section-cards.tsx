import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { getListInvoices } from "@/lib/service"
import type { InvoiceDto } from "@/lib/service/HsService"
import { pageResult } from "@/lib/search-params"
import { StatCards } from "@/components/stat-cards"
import { formatPriceHt } from "@/lib/format"
import { outstandingOf } from "./outstanding"
import { FileTextIcon, CoinsIcon, AlertTriangleIcon, CheckCircle2Icon } from "lucide-react"

export async function SectionCards() {
  const [latest, sent] = await Promise.all([
    loadOrNull("invoice stats", getListInvoices({ limit: 100, offset: 0, sort: "DESC" })),
    // Every issued invoice, not the latest 100: this one is money owed.
    loadOrNull(
      "sent invoices",
      allPages<InvoiceDto>((page) => getListInvoices({ ...page, sort: "DESC", status: "sent" }))
    ),
  ])
  const { results: invoices, total } = pageResult<InvoiceDto>(latest)

  const live = invoices.filter((invoice) => invoice.status !== "void")
  const billed = live.reduce((sum, invoice) => sum + invoice.totalTtc, 0)

  return (
    <StatCards
      cards={[
        { label: "Total invoices", value: total, badge: "All", icon: FileTextIcon, footer: "Issued to members and companies" },
        { label: "Billed", value: formatPriceHt(billed), badge: "TTC", icon: CoinsIcon, footer: "Excluding voided invoices" },
        { label: "Outstanding", value: sent ? formatPriceHt(outstandingOf(sent)) : "-", badge: "Unpaid", icon: AlertTriangleIcon, footer: "Still to be collected" },
        { label: "Paid", value: live.filter((invoice) => invoice.status === "paid").length, badge: "Settled", icon: CheckCircle2Icon, footer: "Fully settled invoices" },
      ]}
    />
  )
}
