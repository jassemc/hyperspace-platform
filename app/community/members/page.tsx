import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { AddMemberButton } from "./add-member-button"
import { MemberTableSection } from "./table-section"

export default function CommunityMembersPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Members"
      action={
        <>
          <ListSearch placeholder="Find a member" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <AddMemberButton />
        </>
      }
    >
      <MemberTableSection searchParams={searchParams} />
    </ListPage>
  )
}
