/** Why the API refuses to give, move or free a room, by its name for it. */
export const ASSIGNMENT_PROBLEMS = {
  assignment_overlap: "Someone else has this room in that time. Choose other days or another room.",
  assignment_end_before_start: "The day it is free again must be after the first day.",
  assignment_starts_after_membership_end: "The membership ends before that first day.",
  resource_not_assignable: "This kind of room is booked by time, so it cannot be given to a membership.",
}
