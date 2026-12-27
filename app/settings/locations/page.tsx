import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListLocations } from "@/lib/service"
import type { LocationDto } from "@/lib/service/HsService"
import { LocationList } from "./location-list"

export default async function LocationPage() {
  const [locations, canManage] = await Promise.all([loadAll<LocationDto>("locations", getListLocations), isAdmin()])
  return <LocationList locations={locations} canManage={canManage} />
}
