import { DetailTabs } from "@/components/detail-tabs"
import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { loadPage } from "@/lib/load-page"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type ListPageProps } from "@/lib/search-params"
import { getListDiscounts, getListPlans, getListResourceRates, getListVouchers } from "@/lib/service"
import type { DiscountDto, PlanDto, ResourceRateDto, VoucherDto } from "@/lib/service/HsService"
import { DiscountList } from "./discount-list"
import { VoucherList } from "./voucher-list"
import { VOUCHER_STATE_TABS } from "./voucher-meta"

const TABS = [
  { value: "discounts" as const, label: "Discounts" },
  { value: "vouchers" as const, label: "Vouchers" },
]

const names = (rows: { id: string; name: string }[] | null) => Object.fromEntries((rows ?? []).map(({ id, name }) => [id, name]))

export default async function DiscountsPage({ searchParams }: Readonly<ListPageProps>) {
  const params = await resolveSearchParams(searchParams)
  const tab = asEnum(firstParam(params.tab), TABS.map(({ value }) => value)) ?? "discounts"
  return (
    <div className="pt-2">
      <DetailTabs tabs={TABS} activeTab={tab}>
        {/* Each list has its own space above the title. */}
        <div className="-mt-4">{tab === "vouchers" ? <VouchersTab params={params} /> : <DiscountsTab />}</div>
      </DetailTabs>
    </div>
  )
}

async function DiscountsTab() {
  const [discounts, plans, rates, canManage] = await Promise.all([
    loadAll<DiscountDto>("discounts", getListDiscounts),
    // Discounts carry only the ids of what they apply to.
    loadAll<PlanDto>("plans", getListPlans),
    loadAll<ResourceRateDto>("room prices", getListResourceRates),
    isAdmin(),
  ])
  return <DiscountList discounts={discounts} planNames={names(plans)} rateNames={names(rates)} canManage={canManage} />
}

/** All staff hand out vouchers at the desk. */
async function VouchersTab({ params }: Readonly<{ params: Record<string, string | string[] | undefined> }>) {
  const { limit, offset, q } = pageQuery(params)
  const state = asEnum(firstParam(params.status), VOUCHER_STATE_TABS.map(({ value }) => value))
  const { results, total } = await loadPage<VoucherDto>("vouchers", getListVouchers({ limit, offset, q, state }))
  return <VoucherList vouchers={results} total={total} />
}
