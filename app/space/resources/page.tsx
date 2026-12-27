import { ListPage } from "@/components/list-page"
import { isAdmin } from "@/lib/auth/role"
import type { ListPageProps } from "@/lib/search-params"
import { AddResourceButton } from "./add-resource-button"
import { ResourceTableSection } from "./table-section"

export default async function SpaceResourcesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Rooms and desks" action={(await isAdmin()) && <AddResourceButton />}>
      <ResourceTableSection searchParams={searchParams} />
    </ListPage>
  )
}
