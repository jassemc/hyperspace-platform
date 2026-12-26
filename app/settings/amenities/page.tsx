import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddAmenityButton } from "./add-amenity-button"
import { AmenityTableSection } from "./table-section"

export default function AmenitiesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Amenities" action={<AddAmenityButton />}>
      <AmenityTableSection searchParams={searchParams} />
    </ListPage>
  )
}
