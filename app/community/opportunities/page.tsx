import { CardsSkeleton } from "@/components/cards-skeleton"
import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { AddOpportunityButton } from "./add-opportunity-button"
import { OpportunityTableSection } from "./table-section"

export default function LeadsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Opportunities"
      action={
        <>
          <ListSearch placeholder="Find a customer" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <AddOpportunityButton />
        </>
      }
      skeleton={<CardsSkeleton />}
    >
      <OpportunityTableSection searchParams={searchParams} />
    </ListPage>
  )
}
