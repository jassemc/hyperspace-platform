"use client"

import type { ComponentProps, ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { DayPicker, type DayPickerProps } from "@/components/pickers/day-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

/** A question with its answer below it. The control inside needs the same `id`. */
export function Field({
  id,
  label,
  hint,
  problem,
  className,
  children,
}: Readonly<{
  id: string
  label: string
  hint?: ReactNode
  /** Replaces the hint while the answer cannot be used. */
  problem?: string | null
  className?: string
  children: ReactNode
}>) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={id} className="text-base">{label}</Label>
      {children}
      {problem ? (
        <p id={`${id}-note`} role="alert" className="text-sm font-semibold text-destructive">{problem}</p>
      ) : (
        hint && <p id={`${id}-note`} className="text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

type TextFieldProps = Omit<ComponentProps<typeof Input>, "id"> & {
  name: string
  label: string
  hint?: ReactNode
  problem?: string | null
  fieldClassName?: string
}

export function TextField({ name, label, hint, problem, fieldClassName, className, ...input }: Readonly<TextFieldProps>) {
  return (
    <Field id={name} label={label} hint={hint} problem={problem} className={fieldClassName}>
      <Input id={name} name={name} className={cn("h-11 md:text-base", className)} {...input} />
    </Field>
  )
}

type SelectFieldProps = Omit<ComponentProps<"select">, "id"> & {
  name: string
  label: string
  hint?: ReactNode
  problem?: string | null
  fieldClassName?: string
}

export function SelectField({ name, label, hint, problem, fieldClassName, className, children, ...select }: Readonly<SelectFieldProps>) {
  return (
    <Field id={name} label={label} hint={hint} problem={problem} className={fieldClassName}>
      <NativeSelect id={name} name={name} className={cn("h-11 md:text-base", className)} {...select}>
        {children}
      </NativeSelect>
    </Field>
  )
}

type DayFieldProps = Omit<DayPickerProps, "id" | "title"> & {
  label: string
  hint?: ReactNode
  className?: string
}

/** A day. Its calendar opens under it, in the form. */
export function DayField({ label, hint, className, ...date }: Readonly<DayFieldProps>) {
  return (
    <Field id={date.name} label={label} hint={hint} className={className}>
      <DayPicker id={date.name} title={label} {...date} />
    </Field>
  )
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      rows={3}
      className={cn(
        "w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  )
}

export function CheckField({ children, className, ...input }: Readonly<Omit<ComponentProps<"input">, "type">>) {
  return (
    <label className={cn("flex min-h-11 items-center gap-3", className)}>
      <input type="checkbox" className="size-5 shrink-0 accent-primary" {...input} />
      <span>{children}</span>
    </label>
  )
}

export interface Choice<T extends string> {
  value: T
  label: string
  detail?: ReactNode
  /** In sight, but not possible now. */
  disabled?: boolean
}

/** One of a few answers, all in sight. */
export function Choices<T extends string>({
  label,
  name,
  value,
  onChange,
  options,
  labelClassName,
  className,
}: Readonly<{
  label: string
  name: string
  value: T | ""
  onChange: (value: T) => void
  options: Choice<T>[]
  labelClassName?: string
  /** The columns, e.g. `sm:grid-cols-3`. */
  className?: string
}>) {
  return (
    <fieldset className="min-w-0">
      <legend className={cn("text-lg font-bold", labelClassName)}>{label}</legend>
      <div className={cn("mt-2 grid gap-2", className)}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 transition-colors hover:bg-accent has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:bg-muted/50"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
              className="size-4 shrink-0 accent-primary outline-none"
            />
            <span className="min-w-0">
              <span className={cn("block break-words font-semibold", option.disabled && "opacity-60")}>{option.label}</span>
              {option.detail && <span className={cn("block text-sm", !option.disabled && "text-muted-foreground")}>{option.detail}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** What most people leave alone, folded away. Folded fields are still posted. */
export function MoreFields({
  label,
  defaultOpen = false,
  children,
}: Readonly<{ label: string; defaultOpen?: boolean; children: ReactNode }>) {
  return (
    <details
      open={defaultOpen || undefined}
      // The browser cannot point at a wrong answer it cannot show, and would
      // refuse to send the form without a word.
      onInvalidCapture={(event) => {
        event.currentTarget.open = true
      }}
      className="group border-t pt-2"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        {label}
      </summary>
      <div className="grid gap-5 pb-1 pt-3">{children}</div>
    </details>
  )
}
