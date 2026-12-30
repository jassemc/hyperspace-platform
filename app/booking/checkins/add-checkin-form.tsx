"use client"

import { useEffect, useState } from "react"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { Choices, Field, SelectField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { EMAIL_TAKEN, newPersonGap } from "@/components/form/new-person"
import { Notice } from "@/components/form/notice"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { DateTimeField } from "@/components/pickers/date-time-field"
import { getListLocations } from "@/lib/service"
import type { LocationDto } from "@/lib/service/HsService"
import { toWallClock } from "@/lib/slots"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { checkInAction, type CheckInState } from "./actions"
import { FreeVisits, FullNow, useSeats, useVisitHistory } from "./visit-hints"
import { VISIT_TIMES, visitInstant, visitProblem } from "./visit-window"

const PROBLEMS: Record<string, string> = {
  member_email_taken: EMAIL_TAKEN,
  already_checked_in: "They are already checked in. Check them out first.",
  outside_opening_hours:
    "The space is closed at that time and their plan does not cover it. Choose Visitor or Trial day to let them in anyway.",
  location_closed_today: "The space is closed that day. Choose Visitor or Trial day to let them in anyway.",
  location_required: "Say at which location. If none is offered here, close the form and open it again.",
  no_entitlement_or_credits:
    "No plan and no half-day credit covers this visit. Sell them a membership first, or choose Visitor or Trial day.",
}

interface AddCheckinFormProps {
  /** Opened from a member's page: it starts on them. */
  defaultMemberId?: string
  defaultMemberName?: string
  /** What "Covered by" starts on; "Their plan" without it. */
  defaultBasis?: "plan" | "visitor" | "trial"
  isOpen: boolean
  onClose: () => void
}

/** Mount it only while open: it starts from its props once. */
export function AddCheckinForm(props: Readonly<AddCheckinFormProps>) {
  return props.isOpen ? <CheckinForm {...props} /> : null
}

function CheckinForm({ onClose, defaultMemberId, defaultMemberName, defaultBasis = "plan" }: Readonly<AddCheckinFormProps>) {
  const [member, setMember] = useState(() => openingCustomer({ memberId: defaultMemberId, name: defaultMemberName }))
  const [when, setWhen] = useState<"now" | "earlier">("now")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [chosenBasis, setBasis] = useState(defaultBasis)
  // Whom the tick for another trial day was for.
  const [againFor, setAgainFor] = useState("")
  const [locations, setLocations] = useState<LocationDto[]>([])
  const [locationsFailed, setLocationsFailed] = useState(false)
  const [locationId, setLocationId] = useState("")

  const { save, pending, error, state } = useFormSave<CheckInState>({
    action: checkInAction,
    done: member ? `${member.title} is checked in` : "Checked in",
    problems: PROBLEMS,
    fallback: "The check-in could not be saved.",
    onClose,
  })

  useEffect(() => {
    let cancelled = false
    getListLocations({ limit: 100, offset: 0, sort: "ASC" })
      .then((page) => !cancelled && setLocations(((page.results ?? []) as LocationDto[]).filter(({ active }) => active)))
      .catch((failure) => {
        console.error("Failed to load the locations", failure)
        if (!cancelled) setLocationsFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // With one location the API knows which; only several need a question.
  const askLocation = locations.length > 1
  const location = locations.find(({ id }) => id === locationId) ?? locations[0]
  const timeZone = location?.timezone || DEFAULT_TIMEZONE
  const now = toWallClock(new Date().toISOString(), timeZone)
  const earlier = when === "earlier"
  const wrong = earlier ? visitProblem({ from, to }, now) : null
  // Somebody new holds no plan and no credits, and has no visits to look up.
  const isNew = Boolean(member?.person)
  const basis = isNew && chosenBasis === "plan" ? "trial" : chosenBasis
  const history = useVisitHistory(isNew ? undefined : member?.id)
  const seats = useSeats(now.slice(0, 10), askLocation ? locationId : undefined)
  const again = againFor !== "" && againFor === member?.id
  const secondTrial = basis === "trial" && Boolean(history?.trialDays) && !again
  const missing = chooseFirst([
    !member && "a person",
    askLocation && !locationId && "a location",
    earlier && !from && "when they arrived",
  ])

  return (
    <FormDialog
      small
      title="Check in"
      onClose={onClose}
      onSubmit={(data) => !wrong && save(data)}
      aside={
        <SaveBlock
          label={earlier && to ? "Record visit" : "Check in"}
          pending={pending}
          missing={missing ?? newPersonGap(member?.person) ?? wrong?.from ?? wrong?.to ?? (secondTrial ? "Tick that they get another trial day, or choose something else." : null)}
          error={error}
        />
      }
    >
      <CustomerPicker only="member" addNew value={member} onChange={setMember} />
      {isNew && error && state.onRecord && <Notice>They are on record under People now, but not checked in yet.</Notice>}

      {askLocation && (
        <SelectField name="locationId" label="Location" value={locationId} onChange={(event) => setLocationId(event.target.value)}>
          <option value="">Choose a location</option>
          {locations.map(({ id, name }) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </SelectField>
      )}
      {locationsFailed && (
        <p className="text-sm text-muted-foreground">
          The locations could not be loaded. With more than one location, close the form and open it again.
        </p>
      )}

      <Choices
        label="When"
        name="when"
        value={when}
        onChange={(next) => {
          setWhen(next)
          if (next === "earlier" && !from) setFrom(now)
        }}
        options={[
          { value: "now", label: "Now" },
          { value: "earlier", label: "Earlier", detail: "They already arrived, or left" },
        ]}
        className="sm:grid-cols-2"
      />
      {earlier && (
        <div className="grid gap-5">
          <Field id="from" label="Arrived" problem={wrong?.from}>
            <DateTimeField
              id="from"
              label="Arrived"
              name="from"
              value={from}
              onChange={setFrom}
              until={now}
              today={now.slice(0, 10)}
              times={VISIT_TIMES}
            />
          </Field>
          <Field id="to" label="Left" problem={wrong?.to} hint="Leave it empty if they are still here.">
            <DateTimeField
              id="to"
              label="Left"
              name="to"
              value={to}
              onChange={setTo}
              after={from}
              today={now.slice(0, 10)}
              times={VISIT_TIMES}
              clearable
            />
          </Field>
          <input type="hidden" name="checkedInAt" value={visitInstant(from, timeZone)} />
          <input type="hidden" name="checkedOutAt" value={visitInstant(to, timeZone)} />
        </div>
      )}

      <Choices
        label="Covered by"
        name="force"
        value={basis}
        onChange={setBasis}
        options={[
          ...(isNew ? [] : [{ value: "plan" as const, label: "Their plan", detail: "Or a half-day credit" }]),
          { value: "visitor", label: "Visitor", detail: "Takes nothing from a plan" },
          { value: "trial", label: "Trial day", detail: "Takes nothing from a plan" },
        ]}
        className={isNew ? "sm:grid-cols-2" : "sm:grid-cols-3"}
      />
      {isNew && <Notice warn={false}>This visit is free. If they pay for the day, use “Sell a pass” on the Check-ins page instead.</Notice>}
      {member && !isNew && (
        <FreeVisits history={history} trial={basis === "trial"} again={again} onAgain={(next) => setAgainFor(next ? member.id : "")} />
      )}
      {!earlier && <FullNow seats={seats} />}
    </FormDialog>
  )
}
