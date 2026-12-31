import { ticketsCsv } from "@/app/billing/tickets/csv"
import { isDay } from "@/app/billing/withholdings/period"
import { NoRoleError, SessionExpiredError } from "@/lib/auth/api-auth"
import { hsService } from "@/lib/service/api"
import type { TicketReportDto } from "@/lib/service/HsService"

/** The sums on screen as a file, day by day. The API refuses anyone but an admin. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const from = params.get("from")
  const to = params.get("to")
  // Other days than the ones asked for would go unnoticed in the accountant's file.
  if (!isDay(from) || !isDay(to) || from > to) return new Response("Choose a first and a last day.", { status: 400 })

  try {
    const report = (await hsService.api.getTicketReport({ from, to })) as TicketReportDto
    return new Response(ticketsCsv(report), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tickets-${from}-${to}.csv"`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    console.warn("Failed to download the receipts", error)
    if (error instanceof SessionExpiredError) return new Response("Your session has expired. Log in again.", { status: 401 })
    if (error instanceof NoRoleError) return new Response(error.message, { status: 403 })
    const status = Number((error as { status?: unknown } | null)?.status)
    return new Response("Could not make the file.", { status: status >= 400 ? status : 502 })
  }
}
