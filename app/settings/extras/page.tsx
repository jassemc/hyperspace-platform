import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddExtraButton } from "./add-extra-button"
import { ExtraTableSection } from "./table-section"

export default function ExtrasPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Extras" action={<AddExtraButton />}>
      <ExtraTableSection searchParams={searchParams} />
    </ListPage>
  )
}
