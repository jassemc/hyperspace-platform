import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { AddChargeButton } from "./add-charge-button"
import { ChargeTableSection } from "./table-section"

export default function ChargesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Charges"
      action={
        <>
          <ListSearch placeholder="Find a charge or customer" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <AddChargeButton />
        </>
      }
    >
      <ChargeTableSection searchParams={searchParams} />
    </ListPage>
  )
}
