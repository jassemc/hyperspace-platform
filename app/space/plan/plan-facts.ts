import type { PriceTile } from "@/components/cards/parts"
import { formatPriceHt, formatTtc, priceTtc } from "@/lib/format"
import type { PlanDto } from "@/lib/service/HsService"

/** What is paid once when a plan starts. HT is before VAT, TTC with it. */
export function startCosts({ vatRate, deposit, setupFee }: Pick<PlanDto, "vatRate" | "deposit" | "setupFee">): PriceTile[] {
  return [
    { id: "deposit", label: "Deposit", amount: deposit },
    { id: "setup", label: "Setup fee", amount: setupFee },
  ]
    .filter(({ amount }) => amount > 0)
    .map(({ id, label, amount }) => ({ id, label, price: `${formatPriceHt(amount)} HT`, note: formatTtc(priceTtc(amount, vatRate)) }))
}
