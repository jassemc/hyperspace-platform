import { addressLine } from "@/app/settings/locations/week"
import { LOAD_FAILED } from "@/app/today/section"
import { ListHeader } from "@/components/list-page"
import { Fact, Facts, RecordCards, RecordSection } from "@/components/record/record-section"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { formatPriceHt, formatVatRate } from "@/lib/format"
import { getBusinessSettings } from "@/lib/service"
import type { BusinessSettingsDto } from "@/lib/service/HsService"
import { EditBusinessButton } from "./business-form"
import { exampleNumber } from "./invoice-number"

export default async function BusinessPage() {
  const [settings, canManage] = await Promise.all([
    // Not the cached copy: the form sends every field back, so an old one would undo a change.
    loadOrNull<BusinessSettingsDto>("business settings", getBusinessSettings()),
    isAdmin(),
  ])
  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title="Business">{canManage && settings && <EditBusinessButton settings={settings} />}</ListHeader>
      <p className="max-w-prose px-4 pb-6 text-muted-foreground">
        What your invoices say about you, and what new prices start with.
        {!canManage && " Only an administrator can change it."}
      </p>
      {settings ? <Details settings={settings} /> : <p className="mx-4 border-t py-6 text-destructive">{LOAD_FAILED}</p>}
    </div>
  )
}

function Details({ settings }: Readonly<{ settings: BusinessSettingsDto }>) {
  const { legalName, taxId, registrationNumber, email, phone, iban, vatRate, stampDuty, invoicePrefix } = settings
  const address = addressLine(settings.address)
  return (
    <>
      {!(legalName && taxId && address) && (
        <p className="px-4 pb-6 font-semibold text-destructive">
          Invoices cannot be issued until the legal name, tax number and address are filled in.
        </p>
      )}
      <div className="flex flex-wrap items-start gap-4 px-4">
        <RecordCards className="min-w-0 flex-[3_1_26rem] max-md:basis-full">
          <RecordSection title="On your invoices">
            <Facts>
              <Fact label="Legal name">{legalName || "None"}</Fact>
              <Fact label="Tax number (MF)">{taxId || "None"}</Fact>
              <Fact label="Registration number (RC)">{registrationNumber || "None"}</Fact>
              <Fact label="Address">{address || "None"}</Fact>
              <Fact label="Email">{email || "None"}</Fact>
              <Fact label="Phone">{phone || "None"}</Fact>
              <Fact label="IBAN">{iban || "None"}</Fact>
            </Facts>
          </RecordSection>
        </RecordCards>
        <RecordCards className="min-w-0 flex-[2_1_19rem] max-md:basis-full">
          <RecordSection title="Taxes">
            <Facts>
              <Fact label="VAT for new prices">{formatVatRate(vatRate)}</Fact>
              <Fact label="Stamp duty (timbre) per invoice">{formatPriceHt(stampDuty)}</Fact>
            </Facts>
          </RecordSection>
          <RecordSection title="Invoice numbers">
            <Facts>
              <Fact label="Prefix">{invoicePrefix}</Fact>
              <Fact label="Example">{exampleNumber(invoicePrefix)}</Fact>
            </Facts>
          </RecordSection>
        </RecordCards>
      </div>
    </>
  )
}
