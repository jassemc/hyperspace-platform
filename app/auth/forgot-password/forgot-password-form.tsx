"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signInProblem } from "@/lib/auth/sign-in-problem"
import { createClient } from "@/lib/supabase/client"
import { AuthCard, AuthError } from "../auth-card"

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

  if (sent) {
    return (
      <AuthCard title="Check Your Email" description="Password reset instructions sent">
        <p role="status" className="text-sm text-muted-foreground">
          If you registered using your email and password, you will receive a password reset email. Open its link in this browser.
        </p>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Reset Your Password" description="Type in your email and we'll send you a link to reset your password">
      <form method="post" onSubmit={send}>
        <div className="flex flex-col gap-6">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="m@example.com"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <AuthError>{error}</AuthError>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Sending..." : "Send reset email"}
          </Button>
        </div>
        <div className="mt-4 text-center text-sm">
          Already have an account?{" "}
          <Link href="/auth/login" className="underline underline-offset-4">
            Login
          </Link>
        </div>
      </form>
    </AuthCard>
  )
}
