"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Field } from "@/components/form/fields"
import { PasswordField } from "@/components/form/password-field"
import { SaveBlock } from "@/components/form/summary"
import { Input } from "@/components/ui/input"
import { signInProblem } from "@/lib/auth/sign-in-problem"
import { createClient } from "@/lib/supabase/client"
import { AuthCard } from "../auth-card"

interface Wrong {
  email?: string | null
  password?: string | null
}

export function LoginForm({ next }: Readonly<{ next: string }>) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [wrong, setWrong] = useState<Wrong>({})
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const logIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const typed = event.currentTarget.querySelector<HTMLInputElement>("#email")
    const found: Wrong = {
      email: !email.trim() ? "Enter your email." : typed?.validity.valid ? null : "Enter a full email address, like name@example.com.",
      password: password ? null : "Enter your password.",
    }
    setWrong(found)
    if (found.email || found.password) {
      setError(null)
      event.currentTarget.querySelector<HTMLInputElement>(found.email ? "#email" : "#password")?.focus()
      return
    }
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
    <AuthCard title="Log in to the staff app">
      {/* No field has a name, so a page still loading can never put the password in the address bar. */}
      <form method="post" noValidate onSubmit={logIn} className="grid gap-5">
        <Field id="email" label="Email" problem={wrong.email}>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="name@example.com"
            autoFocus
            required
            aria-invalid={Boolean(wrong.email)}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setWrong({ ...wrong, email: null })
            }}
            className="h-11 md:text-base"
          />
        </Field>
        <div className="relative">
          <PasswordField
            id="password"
            label="Password"
            autoComplete="current-password"
            required
            problem={wrong.password}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              setWrong({ ...wrong, password: null })
            }}
          />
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
    </AuthCard>
  )
}
