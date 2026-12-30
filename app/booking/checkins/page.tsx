import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { SellPassButton } from "@/app/community/passes/sell-pass-button"
import { AddCheckinButton } from "./add-checkin-button"
import { CheckinTableSection } from "./table-section"

export default function CheckinsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Check-ins"
      action={
        <>
          <ListSearch placeholder="Find a person" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <SellPassButton />
          <AddCheckinButton />
        </>
      }
    >
      <CheckinTableSection searchParams={searchParams} />
    </ListPage>
  )
}
