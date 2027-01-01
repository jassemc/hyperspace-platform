import { escalateAuthError } from "@/lib/auth/api-auth"
import { getListCheckins } from "@/lib/service"
import type { CheckinDto, MemberDetailsDto } from "@/lib/service/HsService"
import { locationNames, primaryTimeZone } from "@/lib/locations"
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

  const [response, names, timeZone] = await Promise.all([
    getListCheckins({ limit, offset, sort: "DESC", from, to, memberId: member.id }).catch((error) => {
      escalateAuthError(error)
      console.warn("Failed to load member check-ins", error)
      return null
    }),
    locationNames(),
    primaryTimeZone(),
  ])
  const { results, total } = response ? pageResult<CheckinDto>(response) : { results: null, total: 0 }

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
        locationNames={names}
        timeZone={timeZone}
        hideMember
      />
    </div>
  )
}
