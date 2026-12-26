import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import type { BookingDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { BookingPanel } from "./booking-panel"
import type { useSelectedBooking } from "./use-selected-booking"
import { useWideScreen } from "./use-wide-screen"

/**
 * The open booking at the side of the list or the calendar, or in a sheet over
 * it where there is no room. What opens it carries `data-booking`, so focus can
 * go back there.
 */
export function useBookingBeside({
  selected,
  timeZone,
  onEdit,
}: Readonly<{
  selected: ReturnType<typeof useSelectedBooking>
  timeZone: string
  onEdit: (booking: BookingDto) => void
}>) {
  const wide = useWideScreen()
  // A booking opened from here or from the search takes the focus; one the
  // page was loaded with does not.
  const [loadedWith] = useState(selected.id)
  const [clicked, setClicked] = useState<string | null>(null)

  const open = (id: string) => {
    setClicked(id)
    selected.select(id)
  }

  const close = () => {
    const id = selected.id
    selected.select(null)
    setClicked(null)
    requestAnimationFrame(() => {
      const openers = document.querySelectorAll<HTMLElement>(`[data-booking="${id}"]`)
      // The one for the other screen size is on the page too, but hidden.
      Array.from(openers).find((opener) => opener.offsetParent)?.focus()
    })
  }

  const panel =
    selected.booking === undefined ? (
      <Skeleton className="h-96 w-full rounded-xl" />
    ) : selected.booking === null ? (
      <div className="rounded-xl bg-accent p-5">
        {wide === false && <SheetTitle>Booking</SheetTitle>}
        <p className="pb-3">Could not open this booking. It may no longer exist.</p>
        <Button variant="outline" size="touch" onClick={close}>
          Close
        </Button>
      </div>
    ) : (
      <BookingPanel
        key={selected.booking.id}
        booking={selected.booking}
        timeZone={timeZone}
        inSheet={wide === false}
        focusOnOpen={clicked === selected.booking.id || selected.booking.id !== loadedWith}
        checking={selected.checking}
        onEdit={onEdit}
        onClose={close}
      />
    )

  return {
    open,
    aside:
      selected.id && wide ? (
        <aside aria-label="Booking" className="sticky top-4 max-h-[calc(100dvh-2rem)] w-96 shrink-0 overflow-y-auto pr-4">
          {panel}
        </aside>
      ) : undefined,
    sheet: selected.id && wide === false && (
      <Sheet open onOpenChange={(next) => !next && close()}>
        <SheetContent
          aria-describedby={undefined}
          className={cn(
            "w-full gap-0 overflow-y-auto sm:max-w-md [&>button:last-child]:top-3 [&>button:last-child]:right-3 [&>button:last-child]:flex [&>button:last-child]:size-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:opacity-100",
            // The close button sits on the blue head once the booking is there.
            selected.booking && "[&>button:last-child]:text-white",
          )}
        >
          {selected.booking === undefined && <SheetTitle className="sr-only">Booking</SheetTitle>}
          {panel}
        </SheetContent>
      </Sheet>
    ),
  }
}
