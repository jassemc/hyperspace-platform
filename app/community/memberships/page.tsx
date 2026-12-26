import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddMembershipButton } from "./add-membership-button"
import { MembershipTableSection } from "./table-section"

export default function MembershipsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Memberships" action={<AddMembershipButton />}>
      <MembershipTableSection searchParams={searchParams} />
    </ListPage>
  )
}
