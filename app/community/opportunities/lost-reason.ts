/** What is missing before an opportunity can be marked as lost, or null. */
export const lostReasonGap = (reason: string): string | null =>
  reason.trim() ? null : "Say why the opportunity is lost."
