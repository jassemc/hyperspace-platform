const PROBLEMS: Record<string, string> = {
  invalid_credentials: "The email or the password is not right.",
  email_not_confirmed: "This email address is not confirmed yet. Open the link in the email you received, or ask the owner.",
  user_banned: "This account is blocked. Ask the owner.",
  same_password: "That is the password you have now. Choose a new one.",
  session_not_found: "This link no longer works. Ask for a new one.",
}

interface Problem {
  name?: string
  code?: string
  status?: number
  message?: string
}

/** What Supabase refused, in words for the person at the desk. */
export function signInProblem(error: unknown): string {
  const { name, code, status, message } = (error ?? {}) as Problem
  if (code && Object.hasOwn(PROBLEMS, code)) return PROBLEMS[code]
  // Only Supabase knows the rules for passwords, so its own words say more.
  if (code === "weak_password" && message) return message
  if (status === 429) return "Too many tries. Wait a few minutes, then try again."
  if (name === "AuthRetryableFetchError" || error instanceof TypeError) return "No answer came back. Check your connection, then try again."
  if (name === "AuthSessionMissingError") return PROBLEMS.session_not_found
  return "That did not work. Try again in a moment."
}
