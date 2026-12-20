// The every-90-days donation card. See docs/support-ask.md.

import type { Target } from "../flags";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days between asks, whether the last one was dismissed or answered with Donate. */
export const SUPPORT_ASK = { everyDays: 90 };

export const KOFI_URL = "https://ko-fi.com/bramble_sh";
const DONATE = "https://bramble.sh/donate";

/**
 * Where Donate goes, per target: the website's list of every way to give. Presence here IS the
 * capability: iOS has none (App Review 3.1.1).
 */
export const SUPPORT_URL: Partial<Record<Target, string>> = {
	chromium: DONATE,
	firefox: DONATE,
	desktop: DONATE,
	android: DONATE,
};

export interface SupportAskState {
	/** When this device started the clock: its first vault list on a build that asks. */
	startedAt?: number;
	/** When the card was last shown. */
	askedAt?: number;
}

/** Field by field, like normalizeReviewNudgeState. A time in the future (a clock that was wrong)
 * is clamped to now, or it would put the next ask off indefinitely. */
export function normalizeSupportAskState(raw: unknown, now: number): SupportAskState {
	const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
	const time = (v: unknown) => (typeof v === "number" && v > 0 ? Math.min(v, now) : undefined);
	return { startedAt: time(r.startedAt), askedAt: time(r.askedAt) };
}

export function supportAskDue(state: SupportAskState, now: number): boolean {
	if (state.startedAt === undefined) return false;
	const since = Math.max(state.startedAt, state.askedAt ?? 0);
	return now - since >= SUPPORT_ASK.everyDays * DAY_MS;
}
