"use client"
import {
    ColumnDef,
    ColumnFiltersState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    PaginationState,
    SortingState,
    useReactTable,
} from "@tanstack/react-table"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { SearchBox } from "@/components/list-search"
import { NativeSelect } from "@/components/ui/native-select"
import { LOAD_FAILED } from "@/app/today/section"
import { listButton, listTab } from "@/components/list-button"
import { isRowClick } from "@/components/row-click"
import { cn } from "@/lib/utils"
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationPrevious,
    PaginationNext,
    PaginationEllipsis,
} from "@/components/ui/pagination"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Loader2, SlidersHorizontal } from "lucide-react"
import { DateRangeFilter } from "@/components/pickers/date-range-filter"

declare module "@tanstack/react-table" {
    // The type parameters must match the declaration this extends.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    interface ColumnMeta<TData, TValue> {
        /** On the heading and on every cell, e.g. right-aligned figures. */
        className?: string
        /** Where the cell goes in a stacked row, e.g. "col-start-2 row-start-1". */
        stacked?: string
    }
}

interface StatusTabOption {
    value: string
    label: string
    /** Rows in this status, when the caller can count them. */
    count?: number
}

export interface TableFilterOption {
    value: string
    label: string
    count?: number
}

/** A dropdown that narrows the list through its own URL param. */
export interface TableSelectFilter {
    /** Defaults to "select" so every existing call site is unchanged. */
    kind?: "select"
    /** The query-string key it owns, e.g. "interest". */
    key: string
    label: string
    value?: string
    options: TableFilterOption[]
}

/**
 * A from/to pair owning two URL params. The control writes ISO instants,
 * not date strings: the API takes instants and refuses to guess what a
 * "day" means, because the answer depends on where the reader is.
 */
export interface TableDateRangeFilter {
    kind: "dateRange"
    label: string
    fromKey: string
    toKey: string
    fromValue?: string
    toValue?: string
    /** Named shortcuts, e.g. "Last 7 days". Values are computed on click. */
    presets?: { label: string; days: number }[]
}

export type TableFilter = TableSelectFilter | TableDateRangeFilter

interface DataTableProps<TData, TValue> {
    /** Left out by a list that draws cards. */
    columns?: ColumnDef<TData, TValue>[]
    /**
     * Draws each row as a card, one under the other, instead of a table. Such a
     * list has no "name" column to filter, so it needs `serverSearch`.
     */
    card?: (row: TData) => React.ReactNode
    /** A card over the list, for a record that is not on this page of it. */
    pinned?: React.ReactNode
    /** Null when the rows could not be loaded, which must not read as none. */
    data: TData[] | null
    totalCount?: number
    showStatusTabs?: boolean
    statusTabOptions?: StatusTabOption[]
    /**
     * The tab shown, for a list that picks one itself when the URL names
     * none. Every change made here then writes it to the URL, so typing a
     * search or turning a page never lands on another tab.
     */
    statusTab?: string
    /** What an unfiltered list says when it has no rows. */
    emptyText?: string
    /** Lay each row out as a block when the table is narrower than 42rem. */
    stacked?: boolean
    /** Draw the table in a frame, as the lists of cards are. */
    framed?: boolean
    /** More buttons over the list, beside the filters. */
    tools?: React.ReactNode
    /** Sits beside the rows, under the tabs and the search, so opening it moves neither. */
    aside?: React.ReactNode
    /** The row whose record is open beside the list. */
    selectedRow?: (row: TData) => boolean
    /** Opens the record from anywhere on its row. The name stays the way in by keyboard. */
    onRowClick?: (row: TData) => void
    /**
     * The search box filters a client-side column named "name" by default,
     * which does nothing for a table that has no such column. Set this when the
     * endpoint searches instead: the term goes to the URL as `name` and the
     * server decides what matches.
     */
    serverSearch?: boolean
    searchPlaceholder?: string
    /** The page has its own ListSearch, so the list draws none. Needs `serverSearch`. */
    searchElsewhere?: boolean
    /** Query params that say which list this is, so "Clear filters" keeps them. */
    keepParams?: string[]
    /** The query param of the record open beside the list. It closes when the list changes to other rows. */
    recordParam?: string
    /** Rows across every status, for the "All" tab. */
    statusAllCount?: number
    /** Extra dropdown filters, each owning one query param. */
    filters?: TableFilter[]
    /**
     * Render the filters inline in the toolbar row — the booking
     * calendar's pattern (visible labelled selects, controls grouped
     * right) — instead of folded into a "Filters" popover. Opt-in so
     * the popover stays the default for every existing table.
     */
    inlineFilters?: boolean
    /**
     * Zone in which a picked day is converted to instants. Pass the
     * location's when one is in scope; the reader's own is the right
     * answer when nothing is (an opportunity has no location).
     */
    timeZone?: string
}

function TabCount({ value }: Readonly<{ value?: number }>) {
    if (typeof value !== "number") return null
    return <span className="font-normal tabular-nums">{value}</span>
}

/** One array for every render: the table recomputes its rows when it changes. */
const NO_ROWS: unknown[] = []
const NO_COLUMNS: never[] = []

/** Matches pageQuery() in lib/search-params, which assumes it when absent. */
const DEFAULT_PAGE_SIZE = 10

const DEFAULT_STATUS_TAB_OPTIONS: StatusTabOption[] = [
    { value: "AVAILABLE", label: "Available" },
    { value: "OCCUPIED", label: "Occupied" },
    { value: "UNAVAILABLE", label: "Unavailable" },
    { value: "AVAILABLE_SOON", label: "Available Soon" },
    { value: "RESERVED", label: "Reserved" },
]

export function DataTable<TData, TValue>({
    columns = NO_COLUMNS,
    card,
    pinned,
    data: loadedData,
    totalCount,
    showStatusTabs = false,
    statusTabOptions = DEFAULT_STATUS_TAB_OPTIONS,
    statusTab,
    emptyText = "Nothing here yet.",
    stacked = false,
    framed = false,
    tools,
    aside,
    selectedRow,
    onRowClick,
    serverSearch = false,
    searchPlaceholder = "Find a name",
    searchElsewhere = false,
    keepParams = [],
    recordParam,
    statusAllCount,
    filters = [],
    inlineFilters = false,
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
}: DataTableProps<TData, TValue>) {
    const data = loadedData ?? (NO_ROWS as TData[])
    const searchParams = useSearchParams()
    const router = useRouter()
    const pathname = usePathname()
    // Status, page and search all refetch on the server; without this the table
    // sits on stale rows with nothing to show for the click.
    const [isPending, startTransition] = React.useTransition()

    /** The query to change, naming the tab on screen when the list chose it. */
    const currentParams = () => {
        const params = new URLSearchParams(searchParams.toString())
        if (statusTab && !params.has("status")) params.set("status", statusTab)
        return params
    }

    /** The query for other rows: from their first page, with no record of the old ones open. */
    const otherRowsParams = () => {
        const params = currentParams()
        params.delete("page") // absent means the first page
        if (recordParam) params.delete(recordParam)
        return params
    }

    const [sorting, setSorting] = React.useState<SortingState>([])
    // Read from the URL, never copied: Back, a menu link or a closed panel can
    // change the page without this table being mounted again.
    const page = Number(searchParams.get("page")) || 1
    const pageSize = Number(searchParams.get("pageSize")) || DEFAULT_PAGE_SIZE
    const pagination = React.useMemo<PaginationState>(
        () => ({ pageIndex: Math.max(0, page - 1), pageSize }),
        [page, pageSize]
    )
    const goTo = (next: PaginationState) => {
        const params = currentParams()
        // Defaults stay out of the URL, as pageQuery() assumes them.
        if (next.pageIndex > 0) params.set("page", String(next.pageIndex + 1))
        else params.delete("page")
        if (next.pageSize !== DEFAULT_PAGE_SIZE) params.set("pageSize", String(next.pageSize))
        else params.delete("pageSize")
        const query = params.toString()
        startTransition(() => router.replace(query ? `?${query}` : pathname))
    }

    // Initialize filters from URL params. With serverSearch the term belongs to
    // the endpoint, and there is no "name" column to hang a filter on — passing
    // one makes the table complain about a column that does not exist.
    const initialFilters: ColumnFiltersState = React.useMemo(() => {
        const nameFilter = serverSearch ? "" : searchParams.get("name") || ""
        const filters: ColumnFiltersState = []
        if (nameFilter) {
            filters.push({ id: "name", value: nameFilter })
        }
        return filters
    }, [searchParams, serverSearch])

    const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(initialFilters)
    const [search, setSearch] = React.useState(searchParams.get("name") ?? "")
    const isInitialMount = React.useRef(true)
    // The search this table last put in the URL. Any other value came from
    // outside, from Back or a menu link, and the box follows it.
    const urlSearch = searchParams.get("name") ?? ""
    const ownSearch = React.useRef(urlSearch)
    React.useEffect(() => {
        if (urlSearch === ownSearch.current) return
        ownSearch.current = urlSearch
        setSearch(urlSearch)
    }, [urlSearch])

    // One request per pause in typing, not per keystroke.
    React.useEffect(() => {
        if (!serverSearch) return
        const current = searchParams.get("name") ?? ""
        if (search === current) return

        const timer = setTimeout(() => {
            const params = otherRowsParams()
            if (search) {
                params.set("name", search)
            } else {
                params.delete("name")
            }
            ownSearch.current = search
            startTransition(() => router.replace(`?${params.toString()}`))
        }, 300)

        return () => clearTimeout(timer)
        // eslint-disable-next-line react-hooks/exhaustive-deps -- currentParams reads what is listed
    }, [search, serverSearch, searchParams, router])

    // Update filters when URL params change (e.g., browser back/forward)
    React.useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false
            return
        }
        const nameFilter = serverSearch ? "" : searchParams.get("name") || ""
        const filters: ColumnFiltersState = []
        if (nameFilter) {
            filters.push({ id: "name", value: nameFilter })
        }
        setColumnFilters(filters)
    }, [searchParams, serverSearch])

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        // Server-side pagination: do not paginate again client-side
        manualPagination: true,
        onPaginationChange: (change) =>
            goTo(typeof change === "function" ? change(pagination) : change),
        onSortingChange: setSorting,
        getSortedRowModel: getSortedRowModel(),
        onColumnFiltersChange: setColumnFilters,
        getFilteredRowModel: getFilteredRowModel(),
        state: {
            sorting,
            pagination,
            columnFilters,
        },
    })

    const getTableColumn = React.useCallback((id: string) => {
        return table.getAllFlatColumns().find((column) => column.id === id)
    }, [table])

    // Sync the filters of a table that filters its own rows to the URL
    React.useEffect(() => {
        const params = new URLSearchParams(searchParams.toString())

        // Sync name filter — owned by the debounced effect when the server searches
        if (!serverSearch) {
            const nameFilter = getTableColumn("name")?.getFilterValue() as string
            if (nameFilter) {
                params.set("name", nameFilter)
            } else {
                params.delete("name")
            }
        }

        // Nothing to say? Then say nothing: an identical replace still costs a
        // render on the server.
        const next = params.toString()
        if (next === searchParams.toString()) return
        params.delete("page") // a narrower list starts at the first page
        if (statusTab && !params.has("status")) params.set("status", statusTab)
        const query = params.toString()
        startTransition(() => router.replace(query ? `?${query}` : pathname))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [columnFilters, serverSearch])

    const total = totalCount ?? data.length
    const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize))
    const firstRow = total === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1
    // Answering the only request on the last page, or an old link, can leave the
    // list on a page that no longer exists: go to the last one that does.
    const pastEnd =
        loadedData !== null && totalCount !== undefined && pagination.pageIndex >= pageCount
    React.useEffect(() => {
        if (pastEnd) goTo({ pageIndex: pageCount - 1, pageSize })
        // eslint-disable-next-line react-hooks/exhaustive-deps -- goTo reads the URL of this render
    }, [pastEnd, pageCount, pageSize])
    const lastRow = total === 0 ? 0 : Math.min(firstRow + (data.length || 0) - 1, total)

    const searchValue = serverSearch
        ? search
        : ((getTableColumn("name")?.getFilterValue() as string) ?? "")
    const activeStatus = statusTab ?? searchParams.get("status")
    // Radix Tabs calls onValueChange from mousedown AND again from focus while
    // the clicked trigger still reads as unselected. With `value` controlled
    // from the URL that stays true until the navigation lands, so a click
    // pushed the same URL twice and the page rendered (and fetched) twice.
    // Selecting optimistically makes the focus call see the tab as selected.
    // Dropped when loading ends: closing a panel can call the change off.
    const [pendingStatus, setPendingStatus] = React.useState<string | null>(null)
    React.useEffect(() => {
        if (!isPending) setPendingStatus(null)
    }, [isPending])
    const selectedStatus = pendingStatus ?? (activeStatus || "all")
    const activeFilters = filters.filter((filter) =>
        filter.kind === "dateRange"
            ? Boolean(filter.fromValue || filter.toValue)
            : Boolean(filter.value)
    )
    const activeCount =
        activeFilters.length +
        (searchValue ? 1 : 0) +
        (activeStatus && !statusTab ? 1 : 0)
    const hasFilters = activeCount > 0

    const allTab: StatusTabOption = { value: "all", label: "All", count: statusAllCount }
    const statusTabs = [allTab, ...statusTabOptions]

    const applyFilter = (key: string, value: string) => {
        const params = otherRowsParams()
        if (value) {
            params.set(key, value)
        } else {
            params.delete(key)
        }
        startTransition(() => router.replace(`?${params.toString()}`))
    }

    const applyRange = (
        filter: TableDateRangeFilter,
        value: { fromIso?: string; toIso?: string }
    ) => {
        const params = otherRowsParams()
        for (const [key, next] of [
            [filter.fromKey, value.fromIso],
            [filter.toKey, value.toIso],
        ] as const) {
            if (next) {
                params.set(key, next)
            } else {
                params.delete(key)
            }
        }
        startTransition(() => router.replace(`?${params.toString()}`))
    }

    const changeSearch = (value: string) => {
        if (serverSearch) {
            setSearch(value)
            return
        }
        getTableColumn("name")?.setFilterValue(value)
    }

    const clearFilters = () => {
        setSearch("")
        setColumnFilters([])
        // Kept: the tab the table sits in, on a member's or company's page, and
        // the status tab of a list that chooses its own.
        const kept = new URLSearchParams()
        for (const key of ["tab", ...keepParams]) {
            const value = searchParams.get(key)
            if (value) kept.set(key, value)
        }
        if (statusTab) kept.set("status", statusTab)
        if (pageSize !== DEFAULT_PAGE_SIZE) kept.set("pageSize", String(pageSize))
        const query = kept.toString()
        // A bare URL, rather than deleting keys one by one: the effects that
        // write the query back cannot then restore a filter mid-navigation.
        startTransition(() => router.replace(query ? `?${query}` : pathname))
    }

    const perPage = card ? "Per page" : "Rows per page"
    const noRows = (
        <div className="flex flex-col items-center justify-center gap-3">
            <div className="text-sm text-muted-foreground">
                {pastEnd && total > 0
                    ? "Loading the last page..."
                    : hasFilters
                      ? card ? "Nothing matches these filters." : "No rows match these filters."
                      : emptyText}
            </div>
            {hasFilters && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear filters
                </Button>
            )}
        </div>
    )

    return (
        <div className="w-full">
            <div className="flex flex-wrap items-center gap-3 px-4 pb-4">
                {showStatusTabs && (
                    <Tabs
                        value={selectedStatus}
                        onValueChange={(value) => {
                            if (value === selectedStatus) return // the focus echo
                            setPendingStatus(value)
                            const params = otherRowsParams()
                            if (value !== "all" || statusTab) {
                                params.set("status", value)
                            } else {
                                params.delete("status")
                            }
                            startTransition(() => router.push(`?${params.toString()}`))
                        }}
                        className="max-w-full"
                    >
                        <TabsList className="h-auto max-w-full justify-start gap-2 overflow-x-auto bg-transparent p-0">
                            {statusTabs.map((option) => (
                                <TabsTrigger key={option.value} value={option.value} className={listTab}>
                                    {option.label}
                                    <TabCount value={option.count} />
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>
                )}

                {!searchElsewhere && (
                    <SearchBox
                        value={searchValue}
                        onChange={changeSearch}
                        placeholder={searchPlaceholder}
                        className="w-full sm:w-auto sm:max-w-72 sm:flex-1 sm:basis-48"
                    />
                )}

                {filters.length > 0 && inlineFilters && (
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                        {filters.map((filter) =>
                            filter.kind === "dateRange" ? (
                                <Popover key={`${filter.fromKey}-${filter.toKey}`}>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" size="sm" className="h-8">
                                            {filter.label}
                                            {(filter.fromValue || filter.toValue) && (
                                                <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs tabular-nums text-primary">
                                                    1
                                                </span>
                                            )}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent align="end" className="max-h-(--radix-popover-content-available-height) w-88 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl">
                                        <DateRangeFilter
                                            label={filter.label}
                                            fromValue={filter.fromValue}
                                            toValue={filter.toValue}
                                            timeZone={timeZone}
                                            presets={filter.presets}
                                            onChange={(value) => applyRange(filter, value)}
                                        />
                                    </PopoverContent>
                                </Popover>
                            ) : (
                                <div key={filter.key} className="flex items-center gap-1.5">
                                    <span className="text-xs text-muted-foreground">
                                        {filter.label}
                                    </span>
                                    <div className="w-40">
                                        <NativeSelect
                                            aria-label={filter.label}
                                            className="h-8"
                                            value={filter.value ?? ""}
                                            onChange={(event) =>
                                                applyFilter(filter.key, event.target.value)
                                            }
                                        >
                                            <option value="">Any</option>
                                            {filter.options.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                    {typeof option.count === "number"
                                                        ? ` (${option.count})`
                                                        : ""}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                    </div>
                                </div>
                            )
                        )}
                        {hasFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearFilters}
                                className="h-8 text-muted-foreground"
                            >
                                Clear
                            </Button>
                        )}
                    </div>
                )}

                {(tools || (filters.length > 0 && !inlineFilters)) && (
                    <div className="ml-auto flex items-center gap-2">
                        {tools}
                        {filters.length > 0 && !inlineFilters && (
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            listButton,
                                            activeFilters.length > 0 &&
                                                "border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background"
                                        )}
                                    >
                                        <SlidersHorizontal className="size-4" />
                                        Filters
                                        {activeFilters.length > 0 && <TabCount value={activeFilters.length} />}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    align="end"
                                    className="max-h-(--radix-popover-content-available-height) w-88 max-w-[calc(100vw-2rem)] space-y-4 overflow-y-auto rounded-xl"
                                >
                                    {filters.map((filter) =>
                                        filter.kind === "dateRange" ? (
                                            <DateRangeFilter
                                                key={`${filter.fromKey}-${filter.toKey}`}
                                                label={filter.label}
                                                fromValue={filter.fromValue}
                                                toValue={filter.toValue}
                                                timeZone={timeZone}
                                                presets={filter.presets}
                                                onChange={(value) => applyRange(filter, value)}
                                            />
                                        ) : (
                                            <label key={filter.key} className="grid gap-1.5">
                                                <span className="text-sm font-bold">{filter.label}</span>
                                                <NativeSelect
                                                    className="h-11 rounded-lg"
                                                    value={filter.value ?? ""}
                                                    onChange={(event) =>
                                                        applyFilter(filter.key, event.target.value)
                                                    }
                                                >
                                                    <option value="">Any</option>
                                                    {filter.options.map((option) => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                            {typeof option.count === "number"
                                                                ? ` (${option.count})`
                                                                : ""}
                                                        </option>
                                                    ))}
                                                </NativeSelect>
                                            </label>
                                        )
                                    )}
                                    {hasFilters && (
                                        <Button variant="outline" size="touch" onClick={clearFilters} className="w-full">
                                            Clear all filters
                                        </Button>
                                    )}
                                </PopoverContent>
                            </Popover>
                        )}
                    </div>
                )}
            </div>

            {/* #90 (X-03): a wide table must scroll inside its own box,
                not push the page sideways. Table brings that box; a stacked
                list has nothing left to scroll. */}
            <div className="lg:flex lg:items-start">
            <div className="@container relative mx-4 min-w-0 flex-1">
                {isPending && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/60">
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                )}
                {pinned && <div className="pb-3">{pinned}</div>}
                {loadedData === null ? (
                    <p className="border-t py-6 text-destructive">{LOAD_FAILED}</p>
                ) : (
                <>
                {card ? (
                    data.length > 0 ? (
                        <ul className="grid gap-3 pb-4">
                            {table.getRowModel().rows.map((row) => (
                                <li key={(row.original as { id?: string }).id ?? row.id}>{card(row.original)}</li>
                            ))}
                        </ul>
                    ) : (
                        <div className="grid h-40 place-items-center border-t text-center">{noRows}</div>
                    )
                ) : (
                <div className={cn(framed && "overflow-hidden rounded-xl border")}>
                <Table
                    role="table"
                    className={cn(
                        stacked && "@max-2xl:block",
                        framed && "@2xl:[&_:is(th,td):first-child]:pl-4 @2xl:[&_:is(th,td):last-child]:pr-4"
                    )}
                >
                    <TableHeader role="rowgroup" className={cn(stacked && "@max-2xl:hidden")}>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} role="row" className={cn("hover:bg-transparent", !framed && "border-b-2 border-foreground")}>
                                {headerGroup.headers.map((header) => (
                                    <TableHead key={header.id} role="columnheader" className={header.column.columnDef.meta?.className}>
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                header.column.columnDef.header,
                                                header.getContext()
                                            )}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody role="rowgroup" className={cn(stacked && "@max-2xl:block")}>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    role="row"
                                    aria-current={selectedRow?.(row.original) || undefined}
                                    onClick={onRowClick && ((event) => {
                                        if (isRowClick(event)) onRowClick(row.original)
                                    })}
                                    className={cn(
                                        onRowClick && "cursor-pointer",
                                        "aria-[current]:bg-tint",
                                        stacked && "@max-2xl:grid @max-2xl:grid-cols-[1fr_auto] @max-2xl:gap-x-3 @max-2xl:gap-y-1 @max-2xl:py-3",
                                        stacked && framed && "@max-2xl:px-4"
                                    )}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell
                                            key={cell.id}
                                            role="cell"
                                            className={cn(
                                                "py-3",
                                                cell.column.columnDef.meta?.className,
                                                stacked && "@max-2xl:p-0 @max-2xl:text-left @max-2xl:whitespace-normal",
                                                stacked && cell.column.columnDef.meta?.stacked
                                            )}
                                        >
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow role="row" className={cn(stacked && "@max-2xl:block")}>
                                <TableCell role="cell" colSpan={columns.length} className={cn("h-40 text-center", stacked && "@max-2xl:block")}>
                                    {noRows}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
                </div>
                )}

                {/* Range, page and page size answer the same question, so they
                    sit together rather than at opposite corners of the screen. */}
                <div className={cn("flex flex-wrap items-center justify-between gap-3 py-3 text-sm text-muted-foreground", !framed && "border-t")}>
                    <div className="whitespace-nowrap">
                        {pastEnd ? "Loading the last page..." : `Showing ${firstRow}–${lastRow} of ${total}`}
                    </div>

                    {/* The nav is w-full by default, which pushed the count and
                        the page size onto lines of their own. */}
                    <Pagination className="mx-0 w-auto">
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious
                                    onClick={() =>
                                        table.setPageIndex(Math.max(0, pagination.pageIndex - 1))
                                    }
                                    disabled={pagination.pageIndex === 0}
                                >
                                    Previous
                                </PaginationPrevious>
                            </PaginationItem>
                            {Array.from({ length: pageCount }).map((_, index) => {
                                const current = pagination.pageIndex
                                const show =
                                    index === 0 ||
                                    index === pageCount - 1 ||
                                    Math.abs(index - current) <= 1
                                if (!show) {
                                    const leadingGap = index === 1 && current > 2
                                    const trailingGap =
                                        index === pageCount - 2 && current < pageCount - 3
                                    return leadingGap || trailingGap ? (
                                        <PaginationItem key={index}>
                                            <PaginationEllipsis />
                                        </PaginationItem>
                                    ) : null
                                }
                                return (
                                    <PaginationItem key={index}>
                                        <PaginationLink
                                            isActive={current === index}
                                            onClick={() => table.setPageIndex(index)}
                                        >
                                            {index + 1}
                                        </PaginationLink>
                                    </PaginationItem>
                                )
                            })}
                            <PaginationItem>
                                <PaginationNext
                                    onClick={() =>
                                        table.setPageIndex(
                                            Math.min(pageCount - 1, pagination.pageIndex + 1)
                                        )
                                    }
                                    disabled={pagination.pageIndex >= pageCount - 1}
                                >
                                    Next
                                </PaginationNext>
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>

                    <div className="flex items-center gap-2">
                        <span className="whitespace-nowrap">{perPage}</span>
                        <select
                            aria-label={perPage}
                            className="h-9 rounded-md border border-input bg-transparent px-2 text-sm shadow-xs dark:bg-input/30"
                            value={pagination.pageSize}
                            onChange={(event) =>
                                // Page 3 of ten-row pages does not exist once the
                                // rows per page grows, so start over at the top.
                                goTo({
                                    pageIndex: 0,
                                    pageSize: Number(event.target.value),
                                })
                            }
                        >
                            {[10, 25, 50, 100].map((size) => (
                                <option key={size} value={size}>
                                    {size}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
                </>
                )}
            </div>
            {aside}
            </div>
        </div>
    )
}
