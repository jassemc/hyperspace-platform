import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { AddCheckinButton } from "./add-checkin-button"
import { CheckinTableSection } from "./table-section"

export default function CheckinsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Check-ins"
      action={
        <>
          <ListSearch placeholder="Find a member" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <AddCheckinButton />
        </>
      }
    >
      <CheckinTableSection searchParams={searchParams} />
    </ListPage>
  )
}
