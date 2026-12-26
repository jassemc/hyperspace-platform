import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddCompanyButton } from "./add-company-button"
import { CompanyTableSection } from "./table-section"

export default function CommunityCompaniesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Companies" action={<AddCompanyButton />}>
      <CompanyTableSection searchParams={searchParams} />
    </ListPage>
  )
}
