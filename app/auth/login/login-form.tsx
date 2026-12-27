"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signInProblem } from "@/lib/auth/sign-in-problem"
import { createClient } from "@/lib/supabase/client"
import { AuthCard, AuthError } from "../auth-card"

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
    <AuthCard title="Login" description="Enter your email below to login to your account">
      {/* No field has a name, so a page still loading can never put the password in the address bar. */}
      <form method="post" onSubmit={logIn} className="flex flex-col gap-6">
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
        <div className="grid gap-2">
          <div className="flex items-center">
            <Label htmlFor="password">Password</Label>
            <Link href="/auth/forgot-password" className="ml-auto inline-block text-sm underline-offset-4 hover:underline">
              Forgot your password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <AuthError>{error}</AuthError>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Logging in..." : "Login"}
        </Button>
      </form>
    </AuthCard>
  )
}
