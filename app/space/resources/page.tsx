import { CardsSkeleton } from "@/components/cards-skeleton"
import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import { isAdmin } from "@/lib/auth/role"
import { roomTypes } from "@/lib/room-types"
import { firstParam, resolveSearchParams, type ListPageProps } from "@/lib/search-params"
import { AddResourceButton } from "./add-resource-button"
import { ResourceTableSection } from "./table-section"

export default async function SpaceResourcesPage({ searchParams }: Readonly<ListPageProps>) {
  const [params, admin, types] = await Promise.all([resolveSearchParams(searchParams), isAdmin(), roomTypes()])
  const type = types?.find(({ id }) => id === firstParam(params.resourceTypeId))
  const noun = type?.name ?? "room"
  return (
    <ListPage
      title={type?.name ?? "Rooms and desks"}
      action={
        <>
          <ListSearch
            placeholder={`Find ${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}`}
            // On a phone the button goes under it when both do not fit.
            className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none"
          />
          {admin && <AddResourceButton startType={type} />}
        </>
      }
      skeleton={<CardsSkeleton />}
    >
      <ResourceTableSection searchParams={params} />
    </ListPage>
  )
}
