"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { Ban, Copy, Plus } from "lucide-react"
import { toast } from "sonner"
import { DataTable } from "@/components/data-table"
import { ListHeader } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import { RecordMenu } from "@/components/record/record-menu"
import { StackedLabel } from "@/components/stacked-label"
import { StatusTag } from "@/components/status-tag"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { copyText } from "@/lib/copy-text"
import { formatCalendarDate } from "@/lib/format"
import type { VoucherDto } from "@/lib/service/HsService"
import { NewVoucherForm } from "./new-voucher-form"
import { cancelVoucherAction } from "./voucher-actions"
import { givenTo, VOUCHER_STATE_TABS, voucherGives, voucherState, voucherUse } from "./voucher-meta"

const columns = (onCancel: (voucher: VoucherDto) => void): ColumnDef<VoucherDto>[] => [
  {
    accessorKey: "code",
    header: "Code",
    meta: { stacked: "col-start-1 row-start-1 min-w-0 self-center" },
    cell: ({ row }) => <span className="text-base font-bold tabular-nums">{row.original.code}</span>,
  },
  {
    accessorKey: "discountCode",
    header: "Discount",
    meta: { className: "whitespace-normal", stacked: "col-span-2 row-start-2" },
    cell: ({ row }) => (
      <>
        <span className="font-bold">{row.original.discountCode}</span>
        <span className="block text-muted-foreground @max-2xl:inline @max-2xl:before:content-[',_']">{voucherGives(row.original)}</span>
      </>
    ),
  },
  {
    id: "givenTo",
    header: "Given to",
    meta: { className: "whitespace-normal", stacked: "col-span-2 row-start-3" },
    cell: ({ row }) => (
      <div className="max-w-prose wrap-anywhere">
        <StackedLabel>Given to</StackedLabel>
        {givenTo(row.original)}
        {row.original.note && <span className="block text-muted-foreground">{row.original.note}</span>}
      </div>
    ),
  },
  {
    accessorKey: "validUntil",
    header: "Last day",
    meta: { stacked: "col-span-2 row-start-4" },
    cell: ({ row }) => {
      const { validUntil } = row.original
      if (!validUntil) return "No last day"
      return (
        <>
          <StackedLabel>Last day</StackedLabel>
          {formatCalendarDate(validUntil)}
        </>
      )
    },
  },
  {
    accessorKey: "state",
    header: "State",
    meta: { stacked: "col-span-2 row-start-5" },
    cell: ({ row }) => {
      const { label, tone } = voucherState(row.original)
      const use = voucherUse(row.original)
      return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusTag tone={tone}>{label}</StatusTag>
          {use && (
            <Link href={use.href} prefetch={false} className="font-bold text-primary hover:underline">
              {use.label}
            </Link>
          )}
        </div>
      )
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: "text-right @2xl:w-px", stacked: "col-start-2 row-start-1 justify-self-end" },
    cell: ({ row }) => {
      const { code, state } = row.original
      return (
        <RecordMenu label={`voucher ${code}`}>
          <DropdownMenuItem onSelect={() => copyText(code, `Voucher ${code}`)}>
            <Copy />
            Copy code
          </DropdownMenuItem>
          {state === "open" && (
            <DropdownMenuItem variant="destructive" onSelect={() => onCancel(row.original)}>
              <Ban />
              Cancel
            </DropdownMenuItem>
          )}
        </RecordMenu>
      )
    },
  },
]

/** `vouchers` is null when they could not be loaded, which must not read as none. */
export function VoucherList({ vouchers, total }: Readonly<{ vouchers: VoucherDto[] | null; total: number }>) {
  const [making, setMaking] = useState(false)
  const [cancelling, setCancelling] = useState<VoucherDto | null>(null)
  const shownColumns = useMemo(() => columns(setCancelling), [])
  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title="Vouchers">
        <ListSearch placeholder="Find a code, a discount or a name" className="min-w-0 flex-1 basis-56 sm:w-80 sm:flex-none" />
        <Button size="touch" onClick={() => setMaking(true)}>
          <Plus />
          New voucher
        </Button>
      </ListHeader>
      <DataTable
        columns={shownColumns}
        data={vouchers}
        totalCount={total}
        showStatusTabs
        statusTabOptions={VOUCHER_STATE_TABS}
        emptyText="There are no vouchers yet."
        serverSearch
        searchElsewhere
        stacked
        framed
      />
      {making && <NewVoucherForm onClose={() => setMaking(false)} />}
      {cancelling && <CancelVoucher voucher={cancelling} onClose={() => setCancelling(null)} />}
    </div>
  )
}

function CancelVoucher({ voucher: { id, code }, onClose }: Readonly<{ voucher: VoucherDto; onClose: () => void }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const cancel = async () => {
    setPending(true)
    try {
      const result = await cancelVoucherAction(id)
      if (result.success) toast.success(`Voucher ${code} cancelled`)
      else {
        toast.error(result.error)
        // The list was behind.
        router.refresh()
      }
      onClose()
    } catch {
      toast.error("No answer came back. Look at the list before you try again.")
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel voucher {code}?</AlertDialogTitle>
          <AlertDialogDescription>The code stops working. This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={cancel}>
            {pending ? "Cancelling…" : "Cancel voucher"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
