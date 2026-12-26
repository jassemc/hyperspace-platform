import { CoinsIcon } from "lucide-react"
import { StatCards } from "@/components/stat-cards"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { formatPriceHt } from "@/lib/format"
import { getChargeStats } from "@/lib/service"
import type { ChargeStatsDto } from "@/lib/service/HsService"

/** The total is the owner's; staff get the list without it. */
export async function SectionCards() {
  if (!(await isAdmin())) return null
  const stats = await loadOrNull("charge totals", getChargeStats() as Promise<ChargeStatsDto>)

  return (
    <StatCards
      cards={[
        {
          label: "Ready to invoice",
          value: formatPriceHt(stats?.uninvoicedHt),
          icon: CoinsIcon,
          footer: stats
            ? `${stats.uninvoicedCount} ${stats.uninvoicedCount === 1 ? "charge" : "charges"} not on an invoice, before tax`
            : "Not on an invoice, before tax",
        },
      ]}
    />
  )
}
