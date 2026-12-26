import { Suspense } from "react"
import { getCompany } from "@/lib/service"
import type { CompanyDetailsDto } from "@/lib/service/HsService"
import { splitName } from "@/components/record/account"
import { RecordFailed, RecordHeader } from "@/components/record/record-header"
import { loadRecord } from "@/lib/auth/load-or-null"
import { TableSkeleton } from "@/components/table-skeleton"
import { firstParam } from "@/lib/search-params"
import { resolveCompanyTab } from "./company-route"
import { CompanyTabs, type CompanyTabCounts } from "./company-tabs"
import { COMPANY_STATUS_LABELS } from "../company-status"
import { CompanyActions } from "./company-actions"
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
  const company = await loadRecord("company", getCompany(id) as Promise<CompanyDetailsDto>)
  if (!company) return <RecordFailed what="company" />
  const [first, rest] = splitName(company.name)

  const counts: CompanyTabCounts = {
    members: company.members.total,
    memberships: company.memberships.total,
    bookings: company.bookings.upcoming,
    credits: company.credits.recent.length,
    charges: company.charges.uninvoiced,
    invoices: company.invoices.open,
  }

  return (
    <div className="w-full">
      <RecordHeader title={first} light={rest} actions={<CompanyActions company={company} />}>
        <p>
          {COMPANY_STATUS_LABELS[company.status] ?? company.status}.{company.phone && ` Phone ${company.phone}`}
        </p>
      </RecordHeader>

      <div className="min-w-0">
        <CompanyTabs activeTab={activeTab} counts={counts}>
          {activeTab === "overview" && <OverviewTab company={company} />}
          {activeTab === "members" && (
            <Suspense fallback={<TableSkeleton rows={5} />}>
              <MembersTab companyId={id} searchParams={resolvedSearchParams} />
            </Suspense>
          )}
          {activeTab === "memberships" && (
            <Suspense fallback={<TableSkeleton rows={5} />}>
              <MembershipsTab
                companyId={id}
                companyName={company.name}
                searchParams={resolvedSearchParams}
              />
            </Suspense>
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
