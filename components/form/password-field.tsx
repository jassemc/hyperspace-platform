"use client"

import { useState, type ComponentProps, type ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { Field } from "./fields"

/** A password, hidden until asked. It has no `name`, so a page still loading can never put it in the address bar. */
export function PasswordField({
  id,
  label,
  hint,
  ...input
}: Readonly<Omit<ComponentProps<typeof Input>, "type" | "name"> & { id: string; label: string; hint?: ReactNode }>) {
  const [shown, setShown] = useState(false)
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="relative">
        <Input id={id} type={shown ? "text" : "password"} autoCapitalize="none" spellCheck={false} className="h-11 pr-18 md:text-base" {...input} />
        <button
          type="button"
          aria-controls={id}
          aria-label={shown ? "Hide the password" : "Show the password"}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-0 right-0 min-w-16 rounded-md px-3 font-bold text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
    </Field>
  )
}
