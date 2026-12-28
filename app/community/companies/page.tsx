import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { AddCompanyButton } from "./add-company-button"
import { CompanyTableSection } from "./table-section"

export default function CommunityCompaniesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Companies"
      action={
        <>
          <ListSearch placeholder="Find a company" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <AddCompanyButton />
        </>
      }
    >
      <CompanyTableSection searchParams={searchParams} />
    </ListPage>
  )
}
