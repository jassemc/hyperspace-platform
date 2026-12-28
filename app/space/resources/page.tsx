import { redirect } from "next/navigation"
import { CardsSkeleton } from "@/components/cards-skeleton"
import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import { isAdmin } from "@/lib/auth/role"
import { roomTypeUrl } from "@/lib/navigation-config"
import { roomTypes } from "@/lib/room-types"
import { firstParam, resolveSearchParams, type ListPageProps } from "@/lib/search-params"
import { AddResourceButton } from "./add-resource-button"
import { ResourceTableSection } from "./table-section"

export default async function SpaceResourcesPage({ searchParams }: Readonly<ListPageProps>) {
  const [params, admin, types] = await Promise.all([resolveSearchParams(searchParams), isAdmin(), roomTypes()])
  // Links from before the slug named the type by its id.
  const old = types?.find(({ id }) => id === firstParam(params.resourceTypeId))
  const room = firstParam(params.room)
  if (old) redirect(`${roomTypeUrl(old.slug)}${room ? `&room=${encodeURIComponent(room)}` : ""}`)

  const type = types?.find(({ slug }) => slug === firstParam(params.type))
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
