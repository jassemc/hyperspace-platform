import { byName } from "@/app/space/resources/room-form-place"
import { allPages } from "@/lib/all-pages"
import { getListResources } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"

/** Only rooms people keep; the rest is booked by time. Outside the forms, as `useList` asks. */
export const loadRoomsToGive = async () => ({
  results: (await allPages<ResourceDto>((page) => getListResources({ ...page, sort: "ASC", canAssign: true }))).toSorted(byName),
})
