import { EyeOff } from "lucide-react"

/** Above the button that covers the card, so that pointing at it says what it means. */
export function HiddenMark() {
  return (
    <span title="Hidden from the website" className="relative z-10">
      <EyeOff aria-hidden="true" className="size-4.5" />
      <span className="sr-only">Hidden from the website</span>
    </span>
  )
}
