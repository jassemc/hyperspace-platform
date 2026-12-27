import type { Metadata } from "next"
import { AuthPage } from "../auth-card"
import { UpdatePasswordForm } from "./update-password-form"

export const metadata: Metadata = { title: "Reset your password" }

export default function UpdatePasswordPage() {
  return (
    <AuthPage>
      <UpdatePasswordForm />
    </AuthPage>
  )
}
