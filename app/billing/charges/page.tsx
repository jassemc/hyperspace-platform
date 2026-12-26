import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddChargeButton } from "./add-charge-button"
import { ChargeTableSection } from "./table-section"

export default function ChargesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Charges" action={<AddChargeButton />}>
      <ChargeTableSection searchParams={searchParams} />
    </ListPage>
  )
}
