import { loadNames, loadPage } from "@/lib/load-page"
import { primaryTimeZone } from "@/lib/locations"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListCheckins, getListLocations } from "@/lib/service"
import type { CheckinDto } from "@/lib/service/HsService"
import { CheckinTable } from "./checkin-table"

export async function CheckinTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const from = firstParam(params.from)
  const to = firstParam(params.to)
  const hereNow = firstParam(params.status) === "open"

  const [{ results, total }, locationNames, timeZone] = await Promise.all([
    loadPage<CheckinDto>(
      "check-ins",
      getListCheckins({
        limit,
        offset,
        sort: "DESC",
        q,
        from,
        to,
        memberId: firstParam(params.memberId),
        open: hereNow || undefined,
      }),
    ),
    loadNames("locations", getListLocations({ limit: 100, offset: 0, sort: "ASC" })),
    primaryTimeZone(),
  ])

  return (
    <CheckinTable
      // Remount on tab change so pagination is re-read from the URL.
      key={hereNow ? "open" : "all"}
      data={results}
      totalCount={total}
      locationNames={locationNames}
      timeZone={timeZone}
      activeFrom={from}
      activeTo={to}
    />
  )
}
