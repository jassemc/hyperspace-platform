"use client"

import { StatusTag } from "@/components/status-tag"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { SetupList } from "@/components/setup/setup-list"
import { rowMenu, SetupName } from "@/components/setup/setup-table"
import { useEditing } from "@/components/setup/use-editing"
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
import type { DiscountDto } from "@/lib/service/HsService"
import { archiveDiscountAction } from "./actions"
import { AddDiscountForm } from "./add-discount-form"
import { DISCOUNT_STATE_TONES, discountState, formatDiscountValue, lastsWords, validity } from "./discount-meta"

type Names = Record<string, string>

/** "Full time, Part time": what the code takes something off. */
function appliesTo(discount: DiscountDto, planNames: Names, rateNames: Names): string {
  const forPlans = discount.kind === "plan"
  if (discount.appliesToAll) return forPlans ? "Every plan" : "Every room price"
  const [ids, names, missing] = forPlans
    ? [discount.planIds, planNames, "a plan not shown here"]
    : [discount.resourceRateIds, rateNames, "a price not shown here"]
  return [...new Set(ids.map((id) => names[id] ?? missing))].join(", ")
}

export function DiscountList({
  discounts,
  planNames,
  rateNames,
  canManage,
}: Readonly<{ discounts: DiscountDto[] | null; planNames: Names; rateNames: Names; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<DiscountDto>()
  const [archiving, setArchiving] = useState<DiscountDto | null>(null)
  const target = (discount: DiscountDto) => appliesTo(discount, planNames, rateNames)
  return (
    <>
      <SetupList
        title="Discounts"
        canManage={canManage}
        addLabel="New discount"
        onAdd={add}
        rows={discounts}
        emptyText="There are no discounts yet."
        searchLabel="Find a code or a name"
        searchText={(discount) => [discount.code, discount.name, target(discount)].join(" ")}
        // The API refuses changes to an archived discount.
        onRowClick={(discount) => (canManage && discount.status === "active" ? () => edit(discount) : undefined)}
        startTab="Active"
        tabs={[
          { label: "All", test: () => true },
          { label: "Active", test: ({ status }) => status === "active" },
          { label: "Archived", test: ({ status }) => status === "archived" },
        ]}
        columns={[
          {
            head: "Code",
            stacked: "col-start-1 row-start-1 min-w-0",
            cell: (discount) => (
              <SetupName
                below={discount.isPublic ? `${discount.name}, shown on the website` : discount.name}
                onEdit={canManage && discount.status === "active" ? () => edit(discount) : undefined}
              >
                {discount.code}
              </SetupName>
            ),
          },
          {
            head: "Takes off",
            stacked: "col-start-1 row-start-2",
            className: "tabular-nums whitespace-nowrap",
            cell: (discount) => (
              <>
                <span className="font-bold">{formatDiscountValue(discount).replace(/ off$/, "")}</span>
                {discount.kind === "plan" && (
                  <span className="block text-muted-foreground @max-2xl:inline @max-2xl:before:content-[',_']">{lastsWords(discount)}</span>
                )}
              </>
            ),
          },
          {
            head: "On",
            stacked: "col-span-2 row-start-3",
            cell: (discount) => (
              <>
                {discount.kind === "plan" ? "Memberships" : "Rooms"}
                <span className="block text-muted-foreground @max-2xl:inline @max-2xl:before:content-[':_']">{target(discount)}</span>
              </>
            ),
          },
          { head: "Can be given", stacked: "col-span-2 row-start-4", cell: validity },
          {
            head: "Status",
            stacked: "col-start-2 row-start-2 justify-self-end",
            cell: (discount) => {
              const state = discountState(discount)
              return (
                <StatusTag tone={DISCOUNT_STATE_TONES[state]}>
                  {state}
                </StatusTag>
              )
            },
          },
          ...rowMenu<DiscountDto>(
            canManage,
            [
              { label: "Edit", onClick: edit },
              { label: "Archive", onClick: setArchiving, danger: true },
            ],
            ({ code }) => code,
            ({ status }) => status === "active"
          ),
        ]}
      />
      <AddDiscountForm key={editing?.id ?? "new"} {...form} editingDiscount={editing} />
      <ArchiveDiscount discount={archiving} onClose={() => setArchiving(null)} />
    </>
  )
}

function ArchiveDiscount({ discount, onClose }: Readonly<{ discount: DiscountDto | null; onClose: () => void }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const archive = async () => {
    if (!discount) return
    setPending(true)
    try {
      const data = new FormData()
      data.set("id", discount.id)
      const result = await archiveDiscountAction({}, data)
      if (!result.success) {
        toast.error(result.error ?? "The discount could not be archived.")
        return
      }
      toast.success(`${discount.code} archived`)
      onClose()
      router.refresh()
    } catch {
      toast.error("No answer came back. Check the list before you try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={discount !== null} onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Archive {discount?.code}?</AlertDialogTitle>
          <AlertDialogDescription>
            Memberships and charges that have it keep it. Nobody can use the code for something new, and it cannot be brought back.
            Vouchers already made still work. Cancel them under Vouchers.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={archive}>
            {pending ? "Archiving…" : "Archive"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
