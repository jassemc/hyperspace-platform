import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddMemberButton } from "./add-member-button"
import { MemberTableSection } from "./table-section"

export default function CommunityMembersPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Members" action={<AddMemberButton />}>
      <MemberTableSection searchParams={searchParams} />
    </ListPage>
  )
}
