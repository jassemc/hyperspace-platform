import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListAmenities } from "@/lib/service"
import type { AmenityDto } from "@/lib/service/HsService"
import { AmenityList } from "./amenity-list"

export default async function AmenitiesPage() {
  const [amenities, canManage] = await Promise.all([loadAll<AmenityDto>("amenities", getListAmenities), isAdmin()])
  return <AmenityList amenities={amenities} canManage={canManage} />
}
