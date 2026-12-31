import { MenuEntry } from "@/components/shell/menu-entry"
import { StatusTag } from "@/components/status-tag"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Download } from "lucide-react"

import { getInvoice, getMember, getCompany } from "@/lib/service"
import type { ChargeDto, CompanyDto, InvoiceDto, InvoiceRefDto, MemberDto } from "@/lib/service/HsService"
import { payerInvoicesPath } from "@/app/community/memberships/membership-customer"
import { apiString } from "@/lib/api-value"
import { currentRole } from "@/lib/auth/role"
import { formatDate, formatPriceHt, formatSum, formatVatRate } from "@/lib/format"
import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { customerLabel, invoiceStatusLabel, invoiceStatusTone, isCreditNote, owedBack } from "../credit-note"
import { autoRenewalTag, invoiceActions, invoiceTitle } from "../invoice-actions"
import { leftToPay } from "../left-to-pay"
import { DraftButtons } from "./draft-buttons"
import { RefundButton } from "./refund-button"
import { TicketButtons } from "./ticket-buttons"

/** VAT is a percentage, so the per-line tax is derived when not sent. */
function lineVat(charge: ChargeDto): number {
    return charge.vat ?? charge.amountHt * (charge.vatRate / 100)
}

function OtherDocument({ words, document }: Readonly<{ words: string; document: InvoiceRefDto }>) {
    return (
        <p className="pt-1 text-sm">
            {words}{" "}
            <Link href={`/billing/invoices/${document.id}`} prefetch={false} className="font-semibold underline underline-offset-4">
                {document.number}
            </Link>
        </p>
    )
}

export default async function InvoicePage({
    params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
    const { id } = await params

    let invoice: InvoiceDto
    try {
        invoice = (await getInvoice(id)) as InvoiceDto
    } catch (error) {
        console.warn(`Failed to load invoice ${id}`, error)
        notFound()
    }

    // An invoice is billed to a member XOR a company, carried as an id only.
    const memberId = apiString(invoice.memberId)
    const companyId = apiString(invoice.companyId)

    const [member, company] = await Promise.all([
        memberId ? (getMember(memberId).catch(() => null) as Promise<MemberDto | null>) : null,
        companyId ? (getCompany(companyId).catch(() => null) as Promise<CompanyDto | null>) : null,
    ])

    const billedTo = company?.billingName || company?.name || member?.fullName || "Unknown customer"
    const ticket = invoice.kind === "ticket"
    const { replacedBy, replaces } = invoice
    // A ticket is settled as it is made. Of a replaced document, the new one says what is paid.
    const showsDebt = !ticket && !replacedBy
    const refundWaits = ticket && !replacedBy && invoice.takenBack.waiting !== 0
    const creditNote = isCreditNote(invoice)
    // A credit note that is void or still a draft owes nothing back.
    const outstanding = creditNote ? (invoice.status === "sent" ? owedBack(invoice) : 0) : leftToPay(invoice)
    const withholdings = invoice.withholdings ?? []
    const withheld = withholdings.reduce((sum, { amount }) => sum + amount, 0)
    const offered = invoiceActions(invoice, await currentRole())
    const renewalTag = autoRenewalTag(invoice)

    return (
        <div className="w-full py-6">
            {ticket && <MenuEntry url="/billing/tickets" />}
            <div className="flex items-center justify-between gap-4 px-4 pb-6">
                <Button variant="ghost" asChild>
                    <Link href={ticket ? "/billing/tickets" : "/billing/invoices"} prefetch={false}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        {ticket ? "Back to tickets" : "Back to invoices"}
                    </Link>
                </Button>

                {/*
                 * The PDF is rendered by the API — a French VAT facture, with
                 * void invoices marked ANNULÉE, or a till receipt. This is a plain link so the
                 * browser handles the download.
                 */}
                <div className="flex flex-wrap items-center justify-end gap-3">
                    <TicketButtons invoice={invoice} offered={offered} />
                    {offered.includes("issue") && <DraftButtons draft={{ id: invoice.id, autoRenewal: invoice.autoRenewal }} />}
                    {offered.includes("refund") && (
                        <RefundButton
                            creditNote={{ id: invoice.id, label: invoice.number ?? "this credit note", owed: owedBack(invoice) }}
                        />
                    )}
                    {offered.includes("download") && (
                        <Button asChild>
                            <a href={`/api/invoices/${invoice.id}/download`}>
                                <Download className="mr-2 h-4 w-4" />
                                Download PDF
                            </a>
                        </Button>
                    )}
                </div>
            </div>

            <div className="space-y-6 px-4">
                <section className="rounded-md border p-6">
                    <div className="flex flex-wrap items-start justify-between gap-6">
                        <div>
                            <h1 className="font-mono text-2xl font-semibold">{invoiceTitle(invoice)}</h1>
                            <p className="pt-1 text-sm text-muted-foreground">
                                {customerLabel(invoice)} {billedTo}
                            </p>
                            {replacedBy && <OtherDocument words="Replaced by" document={replacedBy} />}
                            {refundWaits && (
                                <p className="pt-1 text-sm">
                                    The refund still has to be billed. Use New invoice under{" "}
                                    <Link href={payerInvoicesPath({ memberId: memberId ?? undefined, companyId: companyId ?? undefined })} prefetch={false} className="font-semibold underline underline-offset-4">
                                        their invoices
                                    </Link>
                                    .
                                </p>
                            )}
                            {replaces && <OtherDocument words="Replaces" document={replaces} />}
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                            {renewalTag && <StatusTag tone="plain">{renewalTag}</StatusTag>}
                            <StatusTag tone={invoiceStatusTone(invoice)}>
                                {invoiceStatusLabel(invoice)}
                            </StatusTag>
                        </div>
                    </div>

                    <dl className="grid grid-cols-2 gap-4 pt-6 sm:grid-cols-4">
                        <div>
                            <dt className="text-xs uppercase tracking-wide text-muted-foreground">{offered.includes("issue") ? "Prepared" : "Issued"}</dt>
                            <dd className="pt-0.5">{formatDate(invoice.issuedAt ?? invoice.createdAt)}</dd>
                        </div>
                        {showsDebt && (
                            <div>
                                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Due</dt>
                                <dd className="pt-0.5">{formatDate(invoice.dueAt)}</dd>
                            </div>
                        )}
                        <div>
                            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Total TTC</dt>
                            <dd className="pt-0.5 tabular-nums">{formatPriceHt(invoice.totalTtc)}</dd>
                        </div>
                        {showsDebt && (
                            <div>
                                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                                    {creditNote ? "Still to give back" : "Outstanding"}
                                </dt>
                                <dd className="pt-0.5 tabular-nums">{formatPriceHt(outstanding)}</dd>
                            </div>
                        )}
                    </dl>
                </section>

                <section className="rounded-md border">
                    <div className="w-full overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Code</TableHead>
                                    <TableHead className="text-right">Amount HT</TableHead>
                                    <TableHead className="text-right">VAT</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {invoice.charges.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-muted-foreground">
                                            {replacedBy
                                                ? `Its lines are on ${replacedBy.number} now.`
                                                : `This ${ticket ? "ticket" : "invoice"} has no lines.`}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    invoice.charges.map((charge) => (
                                        <TableRow key={charge.id}>
                                            <TableCell>{charge.description}</TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {apiString(charge.accountingCode) ?? "—"}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatPriceHt(charge.amountHt)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatVatRate(charge.vatRate)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatPriceHt(charge.amountHt + lineVat(charge))}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    <dl className="flex flex-col items-end gap-1 border-t p-6 text-sm">
                        <div className="flex w-56 justify-between">
                            <dt className="text-muted-foreground">Subtotal HT</dt>
                            <dd className="tabular-nums">{formatPriceHt(invoice.totalHt)}</dd>
                        </div>
                        <div className="flex w-56 justify-between">
                            <dt className="text-muted-foreground">VAT</dt>
                            <dd className="tabular-nums">{formatPriceHt(invoice.totalVat)}</dd>
                        </div>
                        {invoice.stampDuty > 0 && (
                            <div className="flex w-56 justify-between">
                                <dt className="text-muted-foreground">Timbre fiscal</dt>
                                <dd className="tabular-nums">{formatPriceHt(invoice.stampDuty)}</dd>
                            </div>
                        )}
                        <div className="flex w-56 justify-between font-medium">
                            <dt>Total TTC</dt>
                            <dd className="tabular-nums">{formatPriceHt(invoice.totalTtc)}</dd>
                        </div>
                        {withholdings.map(({ certificateNumber, amount }, index) => (
                            <div key={index} className="flex w-56 justify-between gap-4">
                                <dt className="min-w-0 text-muted-foreground">
                                    Retenue à la source
                                    <span className="block text-xs wrap-anywhere">Certificate {certificateNumber}</span>
                                </dt>
                                <dd className="shrink-0 tabular-nums">{formatPriceHt(amount)}</dd>
                            </div>
                        ))}
                        {replacedBy ? null : creditNote ? (
                            <div className="flex w-56 justify-between">
                                <dt className="text-muted-foreground">Refunded</dt>
                                <dd className="tabular-nums">{formatSum(invoice.refunded)}</dd>
                            </div>
                        ) : (
                            <div className="flex w-56 justify-between">
                                <dt className="text-muted-foreground">{withholdings.length > 0 ? "Received" : "Paid"}</dt>
                                <dd className="tabular-nums">{formatSum(invoice.paid - withheld)}</dd>
                            </div>
                        )}
                    </dl>
                </section>
            </div>
        </div>
    )
}
