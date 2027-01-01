import type { OpportunityDto, OpportunityStage } from "@/lib/service/HsService"

/** What is missing before an opportunity can be marked as lost, or null. */
export const lostReasonGap = (reason: string): string | null =>
  reason.trim() ? null : "Say why the opportunity is lost."

/** The same in the form, where one lost before reasons were kept can be saved without giving one. */
export const formReasonGap = (
  stage: OpportunityStage,
  reason: string,
  before: Pick<OpportunityDto, "stage" | "lostReason"> | null | undefined,
): string | null => (stage === "lost" && (before?.stage !== "lost" || before.lostReason) ? lostReasonGap(reason) : null)
