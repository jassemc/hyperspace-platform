import type { HttpError, Problem } from "@hscowork/service-generator/runtime"
import { isAuthError } from "@/lib/auth/api-auth"
import { toSlug } from "@/lib/slug"

/**
 * The state every server action returns, and the readers they parse FormData with.
 */
export type ActionState = {
    success?: boolean
    error?: string
    /** RFC 9457 `type`, e.g. "membership_already_cancelled" — so the UI can react, not just report. */
    problemType?: string
    status?: number
    /** No clear answer came back, now or at an earlier try, so it may be saved all the same. */
    unsure?: boolean
}

/** Refusals whose own words mean nothing to the person at the desk. */
const PLAIN: Record<string, string> = {
    insufficient_role: "Only an administrator can do this.",
}

/** A field staff filled in wrong, found before anything is sent. Its message is written for them. */
export class FormError extends Error {}

/**
 * Why a save failed, for the form that asked. The reason is in the RFC 9457
 * payload the API answers with. An error's own `message` is for developers, so
 * only the ones written for staff are shown; `fallback` says the rest.
 */
export function problem(error: unknown, fallback: string): ActionState {
    const { status, error: refusal } = (error ?? {}) as Partial<HttpError>
    const written = error instanceof FormError || isAuthError(error) ? error.message : undefined
    return {
        success: false,
        error: refusalReason(status, refusal) || written || fallback,
        problemType: refusal?.type,
        status,
    }
}

/**
 * After a try without a clear answer, a refusal named in `doubts` can mean that it went through. It then loses its
 * name, so no form says its usual words. The doubt goes on with every further try of the same form.
 */
export function withDoubt<S extends ActionState>(state: S, unsure: boolean | undefined, doubts: Record<string, string>): S {
    if (!unsure || state.success) return state
    const error = doubts[state.problemType ?? ""]
    return { ...state, unsure: true, ...(error && { error, problemType: undefined }) }
}

/** A server that broke down (5xx) gives no reason staff could act on. */
function refusalReason(status: number | undefined, refusal: Problem | undefined): string | undefined {
    if (!refusal || !status || status >= 500) return undefined
    return PLAIN[refusal.type ?? ""] || wrongFields((refusal as { properties?: unknown }).properties) || refusal.detail
}

/**
 * What is wrong with each field, as sentences. The API lists them as
 * `{ field: message }`, and packs those of a nested field into JSON strings.
 */
function wrongFields(properties: unknown): string {
    if (!Array.isArray(properties)) return ""
    const messages = (value: unknown): string[] => {
        if (Array.isArray(value)) return value.flatMap(messages)
        if (typeof value === "object" && value !== null) return Object.values(value).flatMap(messages)
        if (typeof value !== "string") return []
        if (!value.startsWith("{")) return [value]
        try {
            return messages(JSON.parse(value))
        } catch {
            return [value]
        }
    }
    return messages(properties).map((message) => `${message}.`).join(" ")
}

/** Trimmed string, or undefined when absent or blank. */
export function text(formData: FormData, field: string): string | undefined {
    const value = formData.get(field)
    return typeof value === "string" && value.trim() ? value.trim() : undefined
}

/**
 * Like `text`, but an emptied field stays "" instead of vanishing. PATCH
 * endpoints assign on `!== undefined`, so `undefined` means "leave it alone",
 * which made clearing a note a silent no-op.
 */
export function clearableText(formData: FormData, field: string): string | undefined {
    const value = formData.get(field)
    return typeof value === "string" ? value.trim() : undefined
}

/**
 * For an update: an emptied field as null. The API checks the format of an
 * email or a website, so it refuses "", and skips a missing field.
 */
export function textOrNull(formData: FormData, field: string): string | null | undefined {
    return formData.has(field) ? (text(formData, field) ?? null) : undefined
}

export function num(formData: FormData, field: string): number | undefined {
    const raw = text(formData, field)
    if (raw === undefined) return undefined
    const value = Number(raw)
    return Number.isFinite(value) ? value : undefined
}

/** A comma-separated field into a list; undefined when the field is blank. */
export function tags(formData: FormData, field = "tags"): string[] | undefined {
    const raw = text(formData, field)
    if (!raw) return undefined
    return raw.split(",").map((tag) => tag.trim()).filter(Boolean)
}

/** Every ticked answer of one name. */
export function textList(formData: FormData, field: string): string[] {
    return formData.getAll(field).map((value) => String(value).trim()).filter(Boolean)
}

/** The slug of a new item, or undefined when no Latin letter is left: the API makes one then. */
export const newSlug = (formData: FormData, name: string) => toSlug(text(formData, "slug") ?? name) || undefined
