import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { AddMembershipButton } from "./add-membership-button"
import { MembershipTableSection } from "./table-section"

export default function MembershipsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Memberships"
      action={
        <>
          <ListSearch placeholder="Find a membership" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <AddMembershipButton />
        </>
      }
    >
      <MembershipTableSection searchParams={searchParams} />
    </ListPage>
  )
}
