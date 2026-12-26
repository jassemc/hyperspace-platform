import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddCheckinButton } from "./add-checkin-button"
import { CheckinTableSection } from "./table-section"

export default function CheckinsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Check-ins" action={<AddCheckinButton />}>
      <CheckinTableSection searchParams={searchParams} />
    </ListPage>
  )
}
