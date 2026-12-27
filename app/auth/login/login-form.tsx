"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Field } from "@/components/form/fields"
import { PasswordField } from "@/components/form/password-field"
import { SaveBlock } from "@/components/form/summary"
import { Input } from "@/components/ui/input"
import { signInProblem } from "@/lib/auth/sign-in-problem"
import { createClient } from "@/lib/supabase/client"

export function LoginForm({ next }: Readonly<{ next: string }>) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const logIn = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError(null)
    const { error } = await createClient()
      .auth.signInWithPassword({ email: email.trim(), password })
      .catch((error: unknown) => ({ error }))
    if (error) {
      setError(signInProblem(error))
      setPending(false)
      return
    }
    // A full load: nothing the last person saw is kept, and the button waits for it.
    window.location.replace(next)
  }

  return (
    <form method="post" onSubmit={logIn} className="grid gap-5">
      <Field id="email" label="Email">
        <Input
          id="email"
          type="email"
          autoComplete="username"
          autoFocus
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-11 md:text-base"
        />
      </Field>
      <div className="relative">
        <PasswordField id="password" label="Password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        {/* Beside the label, but after the password for the keyboard. */}
        <Link
          href="/auth/forgot-password"
          className="absolute -top-1.5 right-0 inline-flex min-h-9 items-center text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-foreground"
        >
          Forgot your password?
        </Link>
      </div>
      <SaveBlock label="Log in" pending={pending} pendingLabel="Logging in…" error={error} />
    </form>
  )
}
