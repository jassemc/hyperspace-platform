import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddResourceTypeButton } from "./add-resource-type-button"
import { ResourceTypeTableSection } from "./table-section"

export default function SpaceResourceTypesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Resource types" action={<AddResourceTypeButton />}>
      <ResourceTypeTableSection searchParams={searchParams} />
    </ListPage>
  )
}
