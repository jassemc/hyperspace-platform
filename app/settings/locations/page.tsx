import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddLocationButton } from "./add-location-button"
import { LocationTableSection } from "./table-section"

export default function LocationsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Locations" action={<AddLocationButton />}>
      <LocationTableSection searchParams={searchParams} />
    </ListPage>
  )
}
