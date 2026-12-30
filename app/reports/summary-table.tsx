import type { ReactNode } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { LOAD_FAILED, SectionTitle } from "@/app/today/section"

interface SummaryTableProps {
    title: string
    subtitle?: string
    headers: string[]
    /** Absent when they could not be loaded. */
    rows: string[][] | null | undefined
    emptyMessage: string
    /** Drawn over the table, from the same figures. */
    chart?: ReactNode
}

/**
 * The table is the report: the API returns small series and breakdowns that
 * read fine as one. A chart over it, from bars.tsx, is hidden from screen readers.
 */
export function SummaryTable({
    title,
    subtitle,
    headers,
    rows,
    emptyMessage,
    chart,
}: Readonly<SummaryTableProps>) {
    return (
        <section className="px-4">
            <div className="mb-3">
                <SectionTitle>{title}</SectionTitle>
                {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
            </div>

            {chart}
            {!rows ? (
                <p className="text-destructive">{LOAD_FAILED}</p>
            ) : (
                <div className="w-full overflow-x-auto rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {headers.map((header) => (
                                    <TableHead key={header}>{header}</TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={headers.length} className="text-muted-foreground">
                                        {emptyMessage}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                /* Rows are plain strings with no id, and two of them can be
                                   identical — two uninvoiced charges for the same room, at the
                                   same rate, read the same. Nothing here reorders or edits in
                                   place, so position is the only identity available, and the
                                   right one. */
                                rows.map((row, rowIndex) => (
                                    <TableRow key={rowIndex}>
                                        {row.map((cell, cellIndex) => (
                                            <TableCell key={cellIndex}>{cell}</TableCell>
                                        ))}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            )}
        </section>
    )
}
