import { NoLocation } from "@/components/no-location"
import { noLocationYet } from "@/lib/locations"

/** What a card of the space says when it did not load only because there is no location. */
export async function withoutLocation(failed: boolean) {
  return failed && (await noLocationYet()) ? <NoLocation /> : undefined
}
