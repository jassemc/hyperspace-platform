import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListCheckins, getListLocations } from "@/lib/service"
import type { CheckinDto, LocationDto, MemberDetailsDto } from "@/lib/service/HsService"
import { primaryTimeZone } from "@/lib/locations"
import { firstParam, pageQuery, pageResult, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { CheckinTable } from "@/app/booking/checkins/checkin-table"
import { AddCheckinButton } from "@/app/booking/checkins/add-checkin-button"
import { TabHeader } from "@/components/record/tab-header"

export async function CheckinsTab({
  member,
  searchParams,
}: Readonly<{ member: MemberDetailsDto; searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset } = pageQuery(params)
  const from = firstParam(params.from)
  const to = firstParam(params.to)

  const [response, locations, timeZone] = await Promise.all([
    getListCheckins({ limit, offset, sort: "DESC", from, to, memberId: member.id }).catch((error) => {
      escalateAuthError(error)
      console.warn("Failed to load member check-ins", error)
      return null
    }),
    getListLocations({ limit: 100, offset: 0, sort: "ASC" }).catch(() => null),
    primaryTimeZone(),
  ])
  const { results, total } = response ? pageResult<CheckinDto>(response) : { results: null, total: 0 }

  const locationNames: Record<string, string> = {}
  for (const location of (locations?.results ?? []) as LocationDto[]) {
    locationNames[location.id] = location.name
  }

  return (
    <div className="w-full">
      <TabHeader title="Check-ins">
        <AddCheckinButton defaultMemberId={member.id} defaultMemberName={member.fullName} />
      </TabHeader>
      <CheckinTable
        activeFrom={from}
        activeTo={to}
        data={results}
        totalCount={total}
        locationNames={locationNames}
        timeZone={timeZone}
        hideMember
      />
    </div>
  )
}
