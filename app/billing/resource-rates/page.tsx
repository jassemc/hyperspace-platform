import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListResourceRates, getListResourceTypes } from "@/lib/service"
import type { ResourceRateDto, ResourceTypeDto } from "@/lib/service/HsService"
import { RoomPriceList } from "./room-price-list"

export default async function RoomPricesPage() {
  const [rates, types, canManage] = await Promise.all([
    loadAll<ResourceRateDto>("room prices", getListResourceRates),
    loadAll<ResourceTypeDto>("room types", getListResourceTypes),
    isAdmin(),
  ])
  return <RoomPriceList rates={rates} types={types} canManage={canManage} />
}
