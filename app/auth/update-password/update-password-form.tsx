"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { PasswordField } from "@/components/form/password-field"
import { SaveBlock } from "@/components/form/summary"
import { Skeleton } from "@/components/ui/skeleton"
import { signInProblem } from "@/lib/auth/sign-in-problem"
import { createClient } from "@/lib/supabase/client"
import { AuthHeading } from "../auth-heading"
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
  const router = useRouter()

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
    toast.success("New password saved")
    router.replace("/today")
    router.refresh()
  }

  return (
    <>
      <AuthHeading title="Choose a new password">
        {email ? (
          <p>
            For <b className="font-bold wrap-anywhere text-foreground">{email}</b>
          </p>
        ) : (
          <Skeleton className="h-7 w-56" />
        )}
      </AuthHeading>
      {email && (
        <form method="post" onSubmit={save} className="grid gap-5">
          <input type="email" autoComplete="username" value={email} readOnly hidden />
          <PasswordField id="password" label="New password" autoComplete="new-password" autoFocus required value={password} onChange={(event) => setPassword(event.target.value)} />
          <SaveBlock label="Save and go to Today" pending={pending} error={error} />
        </form>
      )}
    </>
  )
}
