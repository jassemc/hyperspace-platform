import { toast } from "sonner"

/** Copies `text` and says so; `what` starts the message. */
export async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  } catch {
    toast.error("Could not copy")
  }
}
