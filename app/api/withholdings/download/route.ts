import { withholdingsCsv } from "@/app/billing/withholdings/csv"
import { periodOf } from "@/app/billing/withholdings/period"
import { NoRoleError, SessionExpiredError } from "@/lib/auth/api-auth"
import { businessToday } from "@/lib/format"
import { hsService } from "@/lib/service/api"
import type { WithholdingReportDto } from "@/lib/service/HsService"

/** The list on screen as a file. The API refuses anyone but an admin. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const period = periodOf(params.get("from"), params.get("to"), businessToday())
  try {
    const report = (await hsService.api.listWithholdings(period)) as WithholdingReportDto
    return new Response(withholdingsCsv(report), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="retenue-a-la-source-${period.from}-${period.to}.csv"`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    console.warn("Failed to download the retenues à la source", error)
    if (error instanceof SessionExpiredError) return new Response("Your session has expired. Log in again.", { status: 401 })
    if (error instanceof NoRoleError) return new Response(error.message, { status: 403 })
    const status = Number((error as { status?: unknown } | null)?.status)
    return new Response("Could not make the file.", { status: status >= 400 ? status : 502 })
  }
}
