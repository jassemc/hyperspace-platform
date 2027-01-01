"use client"

import { useRef, useState, type FormEvent, type ReactNode, type Ref } from "react"
import { flushSync } from "react-dom"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export interface FormTab {
  value: string
  label: string
  /** How many are ticked in it. */
  ticked?: number
  content: ReactNode
}

/**
 * The frame every form opens in: the questions on the left, what they add up
 * to on the right. On a phone it fills the screen and the right side becomes a
 * bar at the bottom. A `small` form adds nothing up and always has the bar.
 * A long form can be split into `tabs`, all saved together.
 */
export function FormDialog({
  title,
  description,
  onClose,
  onSubmit,
  formRef,
  small = false,
  stays = false,
  aside,
  tabs,
  children,
}: Readonly<{
  title: string
  description?: string
  onClose: () => void
  /** Gets the fields directly: a form `action` would empty them after a refusal. */
  onSubmit: (data: FormData) => void
  formRef?: Ref<HTMLFormElement>
  small?: boolean
  /** Only its buttons and Escape close it, not a click beside it. */
  stays?: boolean
  aside: ReactNode
  tabs?: FormTab[]
  children?: ReactNode
}>) {
  // Forms are opened without a trigger of their own, so they hand focus back themselves.
  const [opener] = useState(() => document.activeElement as HTMLElement | null)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // A dialog opened from inside another form must not submit that one too.
    event.stopPropagation()
    onSubmit(new FormData(event.currentTarget))
  }

  const frame = (questions: ReactNode) => (
    <div className={cn("flex min-h-0 flex-1 flex-col", !small && "lg:flex-row")}>
      {questions}
      <aside className={cn(
          "flex shrink-0 flex-col gap-3 border-t bg-secondary px-5 py-4 sm:px-7",
          !small && "lg:w-80 lg:gap-5 lg:overflow-y-auto lg:border-l lg:border-t-0 lg:px-6 lg:py-6"
        )}>
        {aside}
      </aside>
    </div>
  )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        {...(description ? {} : { "aria-describedby": undefined })}
        onInteractOutside={(event) => stays && event.preventDefault()}
        // Something open inside the form closes first, and does so itself.
        onEscapeKeyDown={(event) => {
          if ((event.target as Element | null)?.closest?.("[data-own-escape]")) event.preventDefault()
        }}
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
          "flex h-dvh max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 outline-none sm:max-h-[92dvh] sm:rounded-xl",
          // Tabs differ in length, and the window should not jump between them.
          tabs ? "sm:h-[46rem]" : "sm:h-auto",
          small ? "sm:max-w-[min(42rem,calc(100vw-2rem))]" : "sm:max-w-[min(64rem,calc(100vw-2rem))]"
        )}
      >
        <form ref={formRef} onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <header className={cn("shrink-0 px-5 py-4 pr-14 sm:px-7 sm:py-5", tabs ? "pb-2 sm:pb-2" : "border-b")}>
            <DialogTitle className="text-2xl font-extrabold tracking-tight">{title}</DialogTitle>
            {description && <DialogDescription className="mt-1.5">{description}</DialogDescription>}
          </header>
          {tabs ? (
            <TabbedQuestions tabs={tabs} frame={frame}>{children}</TabbedQuestions>
          ) : (
            frame(<div className={QUESTIONS}>{children}</div>)
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}

const QUESTIONS = "min-h-0 min-w-0 flex-1 space-y-7 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"

/** Every tab stays in the form, so all of them are posted and nothing typed is lost. */
function TabbedQuestions({
  tabs,
  frame,
  children,
}: Readonly<{ tabs: FormTab[]; frame: (questions: ReactNode) => ReactNode; children?: ReactNode }>) {
  const [chosen, setCurrent] = useState(tabs[0].value)
  // A tab can go away while it is open.
  const current = tabs.some(({ value }) => value === chosen) ? chosen : tabs[0].value
  const pointed = useRef(false)
  /** The browser cannot point at a wrong answer it cannot show, so its tab opens first. */
  const showWrong = (value: string) => {
    if (pointed.current) return
    // One save reports every wrong answer at once. The browser points at the first.
    pointed.current = true
    setTimeout(() => (pointed.current = false))
    flushSync(() => setCurrent(value))
  }

  return (
    <Tabs value={current} onValueChange={setCurrent} className="min-h-0 flex-1 gap-0">
      <div className="shrink-0 overflow-x-auto border-b px-5 sm:px-7">
        <TabsList variant="line" className="gap-6 border-b-0">
          {tabs.map(({ value, label, ticked }) => (
            <TabsTrigger
              key={value}
              value={value}
              // On a phone the strip is wider than the screen.
              onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
              className="min-h-11 text-base font-semibold"
            >
              {label}
              {Boolean(ticked) && (
                <span className="rounded bg-secondary px-1.5 py-0.5 text-xs tabular-nums text-foreground">
                  {ticked}
                  <span className="sr-only"> ticked</span>
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {frame(
        <>
          {children}
          {tabs.map(({ value, content }) => (
            <TabsContent
              key={value}
              value={value}
              forceMount
              onInvalidCapture={() => showWrong(value)}
              className={cn(QUESTIONS, "data-[state=inactive]:hidden")}
            >
              {content}
            </TabsContent>
          ))}
        </>
      )}
    </Tabs>
  )
}
