import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListExtras } from "@/lib/service"
import type { ExtraDto } from "@/lib/service/HsService"
import { ExtraList } from "./extra-list"

export default async function ExtrasPage() {
  const [extras, canManage] = await Promise.all([loadAll<ExtraDto>("extras", getListExtras), isAdmin()])
  return <ExtraList extras={extras} canManage={canManage} />
}
