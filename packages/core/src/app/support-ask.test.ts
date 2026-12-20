import { describe, expect, it } from "vitest";
import { normalizeSupportAskState, SUPPORT_URL, supportAskDue } from "./support-ask";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 10, 23);

describe("supportAskDue", () => {
	it("never asks before the clock has started", () => {
		expect(supportAskDue({}, NOW)).toBe(false);
	});

	it("first asks 90 days after the clock starts", () => {
		expect(supportAskDue({ startedAt: NOW - 89 * DAY }, NOW)).toBe(false);
		expect(supportAskDue({ startedAt: NOW - 90 * DAY }, NOW)).toBe(true);
	});

	it("asks again 90 days after it was last shown, whether it was dismissed or not", () => {
		const startedAt = NOW - 365 * DAY;
		expect(supportAskDue({ startedAt, askedAt: NOW - 89 * DAY }, NOW)).toBe(false);
		expect(supportAskDue({ startedAt, askedAt: NOW - 90 * DAY }, NOW)).toBe(true);
	});
});

describe("normalizeSupportAskState", () => {
	it("has no clock with nothing stored", () => {
		expect(normalizeSupportAskState(undefined, NOW)).toEqual({});
	});

	it("keeps good times and drops junk", () => {
		expect(
			normalizeSupportAskState({ startedAt: 5, askedAt: "soon", donatedAt: 7, extra: 1 }, NOW),
		).toEqual({ startedAt: 5, askedAt: undefined });
	});

	it("clamps a time from a clock that ran ahead, which would put the ask off for good", () => {
		expect(normalizeSupportAskState({ startedAt: NOW + 400 * DAY }, NOW).startedAt).toBe(NOW);
	});
});

describe("SUPPORT_URL", () => {
	it("is bramble.sh/donate everywhere but iOS, where App Review refuses an external tip link", () => {
		expect(SUPPORT_URL.ios).toBeUndefined();
		for (const target of ["chromium", "firefox", "desktop", "android"] as const)
			expect(SUPPORT_URL[target]).toBe("https://bramble.sh/donate");
	});
});
