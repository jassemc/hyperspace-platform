import { LOAD_FAILED } from "@/app/today/section"
import { ListHeader } from "@/components/list-page"
import { Fact, Facts, RecordCards, RecordSection } from "@/components/record/record-section"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { formatPriceHt, formatVatRate } from "@/lib/format"
import { getBusinessSettings } from "@/lib/service"
import type { BusinessSettingsDto } from "@/lib/service/HsService"
import { EditBillingButton } from "./billing-form"
import { AUTO_RENEW_WORDS, autoRenewStanding } from "./auto-renewal"
import { exampleNumber } from "./invoice-number"

export default async function BillingSettingsPage() {
  const [settings, canManage] = await Promise.all([
    // Not the cached copy: the form has to open with what is saved now.
    loadOrNull<BusinessSettingsDto>("billing settings", getBusinessSettings()),
    isAdmin(),
  ])
  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title="Billing">{canManage && settings && <EditBillingButton settings={settings} />}</ListHeader>
      <p className="max-w-prose px-4 pb-6 text-muted-foreground">
        What new invoices and new prices start with, and whether memberships renew by themselves.
        {!canManage && " Only an administrator can change it."}
      </p>
      {settings ? <Details settings={settings} /> : <p className="mx-4 border-t py-6 text-destructive">{LOAD_FAILED}</p>}
    </div>
  )
}

function Details({ settings }: Readonly<{ settings: BusinessSettingsDto }>) {
  const { vatRate, stampDuty, paymentDays, invoicePrefix } = settings
  return (
    <div className="px-4">
      <RecordCards className="max-w-3xl">
        <RecordSection title="Taxes">
          <Facts>
            <Fact label="VAT for new prices">{formatVatRate(vatRate)}</Fact>
            <Fact label="Stamp duty (timbre) per invoice">{formatPriceHt(stampDuty)}</Fact>
          </Facts>
        </RecordSection>
        <RecordSection title="Payment">
          <Facts>
            <Fact label="Days to pay">{daysToPay(paymentDays)}</Fact>
          </Facts>
        </RecordSection>
        <RecordSection title="Memberships">
          <Facts>
            <Fact label="Renew memberships automatically">{autoRenewStanding(settings)}</Fact>
          </Facts>
          <p className="max-w-prose py-2.5 text-sm text-muted-foreground">{AUTO_RENEW_WORDS.join(" ")}</p>
        </RecordSection>
        <RecordSection title="Invoice numbers">
          <Facts>
            <Fact label="Prefix">{invoicePrefix}</Fact>
            <Fact label="Example">{exampleNumber(invoicePrefix)}</Fact>
          </Facts>
        </RecordSection>
      </RecordCards>
    </div>
  )
}

function daysToPay(days: number): string {
  if (days === 0) return "Due the same day"
  return days === 1 ? "1 day" : `${days} days`
}
