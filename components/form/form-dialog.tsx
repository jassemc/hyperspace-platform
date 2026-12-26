"use client"

import { useState, type FormEvent, type ReactNode, type Ref } from "react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

/**
 * The frame every form opens in: the questions on the left, what they add up
 * to on the right. On a phone it fills the screen and the right side becomes a
 * bar at the bottom. A `small` form adds nothing up and always has the bar.
 */
export function FormDialog({
  title,
  description,
  onClose,
  onSubmit,
  formRef,
  small = false,
  aside,
  children,
}: Readonly<{
  title: string
  description?: string
  onClose: () => void
  /** Gets the fields directly: a form `action` would empty them after a refusal. */
  onSubmit: (data: FormData) => void
  formRef?: Ref<HTMLFormElement>
  small?: boolean
  aside: ReactNode
  children: ReactNode
}>) {
  // Forms are opened without a trigger of their own, so they hand focus back themselves.
  const [opener] = useState(() => document.activeElement as HTMLElement | null)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // A dialog opened from inside another form must not submit that one too.
    event.stopPropagation()
    onSubmit(new FormData(event.currentTarget))
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        {...(description ? {} : { "aria-describedby": undefined })}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          opener?.focus()
        }}
        onOpenAutoFocus={(event) => {
          const dialog = event.currentTarget as HTMLElement
          event.preventDefault()
          // Start on the first open question. Not on touch, where it would
          // raise the keyboard over the form.
          const fine = window.matchMedia("(pointer: fine)").matches
          const first = fine ? dialog.querySelector<HTMLElement>("[role=combobox], [data-autofocus]") : null
          ;(first ?? dialog).focus()
        }}
        className={cn(
          "flex h-dvh max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 outline-none sm:h-auto sm:max-h-[92dvh] sm:rounded-xl",
          small ? "sm:max-w-[min(42rem,calc(100vw-2rem))]" : "sm:max-w-[min(64rem,calc(100vw-2rem))]"
        )}
      >
        <form ref={formRef} onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <header className="shrink-0 border-b px-5 py-4 pr-14 sm:px-7 sm:py-5">
            <DialogTitle className="text-2xl font-extrabold tracking-tight">{title}</DialogTitle>
            {description && <DialogDescription className="mt-1.5">{description}</DialogDescription>}
          </header>
          <div className={cn("flex min-h-0 flex-1 flex-col", !small && "lg:flex-row")}>
            <div className="min-h-0 min-w-0 flex-1 space-y-7 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>
            <aside className={cn(
                "flex shrink-0 flex-col gap-3 border-t bg-secondary px-5 py-4 sm:px-7",
                !small && "lg:w-80 lg:gap-5 lg:overflow-y-auto lg:border-l lg:border-t-0 lg:px-6 lg:py-6"
              )}>
              {aside}
            </aside>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
