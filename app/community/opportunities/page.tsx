import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddOpportunityButton } from "./add-opportunity-button"
import { OpportunityTableSection } from "./table-section"

export default function LeadsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Leads" action={<AddOpportunityButton />}>
      <OpportunityTableSection searchParams={searchParams} />
    </ListPage>
  )
}
