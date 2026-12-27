"use client"

import { useState, type ComponentProps, type ReactNode } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Field } from "./fields"

/** A password, hidden until asked. It has no `name`, so a page still loading can never put it in the address bar. */
export function PasswordField({
  id,
  label,
  hint,
  problem,
  ...input
}: Readonly<Omit<ComponentProps<typeof Input>, "type" | "name"> & { id: string; label: string; hint?: ReactNode; problem?: string | null }>) {
  const [shown, setShown] = useState(false)
  return (
    <Field id={id} label={label} hint={hint} problem={problem}>
      <div className="relative">
        <Input id={id} type={shown ? "text" : "password"} autoCapitalize="none" spellCheck={false} aria-invalid={Boolean(problem)} className="h-11 pr-12 md:text-base" {...input} />
        <button
          type="button"
          aria-controls={id}
          aria-label={shown ? "Hide the password" : "Show the password"}
          title={shown ? "Hide the password" : "Show the password"}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
        >
          {shown ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
        </button>
      </div>
    </Field>
  )
}
