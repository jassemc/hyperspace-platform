import Link from "next/link"
import { Nothing } from "@/components/record/record-section"

export const LOCATIONS_URL = "/settings/locations"

/** In place of the figures of a space that has no location yet. Only an administrator can add one. */
export function NoLocation({ canAdd = true }: Readonly<{ canAdd?: boolean }>) {
  if (!canAdd) return <Nothing>No location yet. An administrator can add one in Settings.</Nothing>
  return (
    <Nothing>
      No location yet.{" "}
      <Link href={LOCATIONS_URL} prefetch={false} className="font-semibold underline underline-offset-3">
        Add one in Settings
      </Link>
    </Nothing>
  )
}
