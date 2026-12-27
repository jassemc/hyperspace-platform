"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Field } from "@/components/form/fields"
import { PasswordField } from "@/components/form/password-field"
import { SaveBlock } from "@/components/form/summary"
import { Input } from "@/components/ui/input"
import { signInProblem } from "@/lib/auth/sign-in-problem"
import { createClient } from "@/lib/supabase/client"
import { textLink } from "../auth-heading"

export function LoginForm({ next }: Readonly<{ next: string }>) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const router = useRouter()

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
    // Stays pending until the next page is there.
    router.replace(next)
    router.refresh()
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
      <PasswordField id="password" label="Password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
      <SaveBlock label="Log in" pending={pending} pendingLabel="Logging in…" error={error} />
      <Link href="/auth/forgot-password" className={textLink}>
        I forgot my password
      </Link>
    </form>
  )
}
