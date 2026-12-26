import { AlertTriangleIcon, CoinsIcon } from "lucide-react"
import { StatCards } from "@/components/stat-cards"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { formatPriceHt } from "@/lib/format"
import { getInvoiceStats } from "@/lib/service"
import type { InvoiceStatsDto } from "@/lib/service/HsService"

/** Totals are the owner's; staff get the list without them. */
export async function SectionCards() {
  if (!(await isAdmin())) return null
  const stats = await loadOrNull("invoice totals", getInvoiceStats() as Promise<InvoiceStatsDto>)

  return (
    <StatCards
      cards={[
        { label: "To collect", value: formatPriceHt(stats?.outstandingTtc), icon: CoinsIcon, footer: "Sent and not paid, less credit notes" },
        {
          label: "Overdue",
          value: formatPriceHt(stats?.overdueTtc),
          icon: AlertTriangleIcon,
          footer: stats ? `${stats.overdueCount} ${stats.overdueCount === 1 ? "invoice" : "invoices"} past the due date` : "Past the due date",
        },
      ]}
    />
  )
}
