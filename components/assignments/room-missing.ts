import { membershipSnapshot } from "@/app/community/memberships/membership-snapshot"
import type { AssignmentDto, MembershipDto, ResourceDto } from "@/lib/service/HsService"
import { assignmentState } from "./assignment-state"

type SoldRoom = Pick<ResourceDto, "active" | "capacity" | "targetPlanIds" | "resourceType">

/** One desk is like another: a room for one person that a plan sells. Offices are rented whole. Mirrors the API's rule. */
export const isDesk = ({ capacity, targetPlanIds }: Pick<SoldRoom, "capacity" | "targetPlanIds">): boolean =>
  capacity === 1 && targetPlanIds.length > 0

/** What a plan promises to one person or company alone. Null when it only shares desks, or has no room at all. */
export function ownRoomOf(plan: { id: string; benefits: { benefitType: string }[] }, rooms: SoldRoom[]): "desk" | "room" | null {
  if (plan.benefits.some(({ benefitType }) => benefitType === "dedicated_desk")) return "desk"
  const linked = rooms.filter(({ active, resourceType, targetPlanIds }) => active && resourceType?.canAssign && targetPlanIds.includes(plan.id))
  return linked.length > 0 && !linked.some(isDesk) ? "room" : null
}

/** Whether only the rooms of its plan can tell what a membership was promised. */
export const needsRooms = (membership: MembershipDto): boolean =>
  membership.status !== "ended" && ownRoomOf({ id: membership.planId, benefits: membershipSnapshot(membership).benefits }, []) === null

/** What a membership was promised and has not been given, now or from a later day. */
export function roomMissing(
  membership: MembershipDto,
  rooms: SoldRoom[],
  assignments: Pick<AssignmentDto, "startsAt" | "endsAt">[],
  today: string,
): "desk" | "room" | null {
  if (membership.status === "ended" || assignments.some((one) => assignmentState(one, today) !== "over")) return null
  return ownRoomOf({ id: membership.planId, benefits: membershipSnapshot(membership).benefits }, rooms)
}
