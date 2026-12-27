"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Field } from "@/components/form/fields"
import { SaveBlock } from "@/components/form/summary"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { signInProblem } from "@/lib/auth/sign-in-problem"
import { createClient } from "@/lib/supabase/client"
import { AuthHeading, textLink } from "../auth-heading"

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const send = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError(null)
    // Supabase has to allow this address, under Authentication, URL Configuration.
    const { error } = await createClient()
      .auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/update-password` })
      .catch((error: unknown) => ({ error }))
    setPending(false)
    if (error) setError(signInProblem(error))
    else setSent(true)
  }

  const back = (
    <Link href="/auth/login" className={textLink}>
      Back to log in
    </Link>
  )

  if (sent) {
    return (
      <div role="status" className="grid">
        <AuthHeading title="Look in your email">
          <p>
            If <b className="font-bold wrap-anywhere text-foreground">{email.trim()}</b> has an account, a link is on its way.
          </p>
          <p>Open it on this device and in this browser. It works once, and only for a short time.</p>
          <p>Nothing after a few minutes? Look in the spam folder.</p>
        </AuthHeading>
        <Button type="button" variant="outline" size="touch" className="justify-self-start" onClick={() => setSent(false)}>
          Use another email
        </Button>
        <div className="mt-3">{back}</div>
      </div>
    )
  }

  return (
    <>
      <AuthHeading title="Forgot your password?">
        <p>We send you a link to choose a new one.</p>
      </AuthHeading>
      <form method="post" onSubmit={send} className="grid gap-5">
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
        <SaveBlock label="Send the link" pending={pending} pendingLabel="Sending…" error={error} />
        {back}
      </form>
    </>
  )
}
