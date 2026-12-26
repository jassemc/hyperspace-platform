import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddResourceRateButton } from "./add-resource-rate-button"
import { ResourceRateTableSection } from "./table-section"

export default function BillingResourceRatesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Rates" action={<AddResourceRateButton />}>
      <ResourceRateTableSection searchParams={searchParams} />
    </ListPage>
  )
}
