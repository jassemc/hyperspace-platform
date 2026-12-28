"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signInProblem } from "@/lib/auth/sign-in-problem"
import { createClient } from "@/lib/supabase/client"
import { AuthCard, AuthError } from "../auth-card"
import { BrokenLink } from "../broken-link"

/**
 * Whose password this is, or null when the link did not work. A link that
 * failed must not fall back on whoever else is logged in on this computer.
 */
async function whose(): Promise<string | null> {
  const { auth } = createClient()
  const { error } = await auth.initialize()
  // Supabase takes the code out of the address once it has used it.
  const left = new URLSearchParams(window.location.search)
  if (error || left.has("code") || left.has("error")) return null
  const { data } = await auth.getSession()
  return data.session?.user.email ?? null
}

export function UpdatePasswordForm() {
  const [email, setEmail] = useState<string | null>()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    whose().then(setEmail, () => setEmail(null))
  }, [])

  if (email === null) return <BrokenLink />

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError(null)
    const { error } = await createClient()
      .auth.updateUser({ password })
      .catch((error: unknown) => ({ error }))
    if (error) {
      setError(signInProblem(error))
      setPending(false)
      return
    }
    window.location.replace("/today")
  }

  return (
    <AuthCard title="Reset Your Password" description="Please enter your new password below.">
      <form method="post" onSubmit={save} className="flex flex-col gap-6">
        {/* Tells the browser whose password it keeps. */}
        <input type="email" autoComplete="username" value={email ?? ""} readOnly hidden />
        <div className="grid gap-2">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="New password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <AuthError>{error}</AuthError>
        {/* Waits until the link has been checked. */}
        <Button type="submit" className="w-full" disabled={!email || pending}>
          {pending ? "Saving..." : "Save new password"}
        </Button>
      </form>
    </AuthCard>
  )
}
