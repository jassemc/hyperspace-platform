import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { SellPassButton } from "./sell-pass-button"
import { PassTableSection } from "./table-section"

export default function DayPassesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Day passes"
      action={
        <>
          <ListSearch placeholder="Find a person" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <SellPassButton main />
        </>
      }
    >
      <PassTableSection searchParams={searchParams} />
    </ListPage>
  )
}
