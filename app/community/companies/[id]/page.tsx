import { getCompany } from "@/lib/service"
import type { CompanyDetailsDto } from "@/lib/service/HsService"
import { RecordFailed } from "@/components/record/record-header"
import { tabCounts } from "@/components/record/tab-counts"
import { loadRecord } from "@/lib/auth/load-or-null"
import { primaryTimeZone } from "@/lib/locations"
import { firstParam } from "@/lib/search-params"
import { resolveCompanyTab } from "./company-route"
import { CompanyTabs } from "./company-tabs"
import { CompanyHeader } from "./company-header"
import { OverviewTab } from "./overview-tab"
import { MembersTab } from "./members-tab"
import { MembershipsTab } from "./memberships-tab"
import { BookingsTab } from "./bookings-tab"
import { CreditsTab } from "./credits-tab"
import { ChargesTab } from "./charges-tab"
import { InvoicesTab } from "./invoices-tab"

export default async function CompanyDetailsPage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ id: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}>) {
  const { id } = await params
  const resolvedSearchParams = await searchParams
  const activeTab = resolveCompanyTab(firstParam(resolvedSearchParams?.tab))

  // One request: the company row plus every Overview block.
  const [company, timeZone] = await Promise.all([
    loadRecord("company", getCompany(id) as Promise<CompanyDetailsDto>),
    primaryTimeZone(),
  ])
  if (!company) return <RecordFailed what="company" />

  return (
    <div className="w-full">
      <CompanyHeader company={company} timeZone={timeZone} />

      <div className="min-w-0">
        <CompanyTabs activeTab={activeTab} counts={tabCounts(company)}>
          {activeTab === "overview" && <OverviewTab company={company} />}
          {activeTab === "members" && (
            <MembersTab companyId={id} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "memberships" && (
            <MembershipsTab company={company} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "bookings" && (
            <BookingsTab company={company} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "credits" && (
            <CreditsTab company={company} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "charges" && (
            <ChargesTab company={company} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "invoices" && (
            <InvoicesTab company={company} searchParams={resolvedSearchParams} />
          )}
        </CompanyTabs>
      </div>
    </div>
  )
}
