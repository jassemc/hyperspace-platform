import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddResourceButton } from "./add-resource-button"
import { ResourceTableSection } from "./table-section"

export default function SpaceResourcesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Rooms and desks" action={<AddResourceButton />}>
      <ResourceTableSection searchParams={searchParams} />
    </ListPage>
  )
}
