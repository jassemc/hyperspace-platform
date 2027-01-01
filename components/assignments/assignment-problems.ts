/** Why the API refuses to give, move or free a room, by its name for it. */
export const ASSIGNMENT_PROBLEMS = {
  assignment_overlap: "Someone else has this room in that time. Choose other days or another room.",
  resource_held: "This room is marked as taken in that time. Choose other days or another room, or free it first.",
  assignment_end_before_start: "The day it is free again must be after the first day.",
  assignment_end_after_planned: "They have it until an earlier day already. Reload the page to see it.",
  assignment_effective_date_invalid: "The move must be on a day they have the room.",
  assignment_already_ended: "They no longer have this room. Reload the page to see it.",
  assignment_already_started: "They have this room already, so it can only be given back.",
  assignment_starts_after_membership_end: "The membership ends before that first day.",
  resource_not_assignable: "This kind of room is booked by time, so it cannot be given to a membership.",
}
