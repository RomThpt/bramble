/** @vitest-environment happy-dom */
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type Platform, PlatformProvider } from "../../../../context/PlatformContext";
import type { Target } from "../../../../flags";
import { PrefsProvider } from "../../../../hooks/usePrefs";
import { SupportSection } from "./SupportSection";

vi.mock("../../../../hooks/useVaultRegistry", () => ({
	useVaultRegistry: () => ({ activeId: "v1", vaults: [{ id: "v1" }], ready: true }),
}));

beforeAll(() => {
	i18n.load("en", {});
	i18n.activate("en");
});

afterEach(cleanup);

async function mount(target: Target, store = new Map<string, unknown>()) {
	const storage = {
		getMeta: vi.fn(async (k: string) => store.get(k)),
		setMeta: vi.fn(async (k: string, v: unknown) => void store.set(k, v)),
		removeMeta: vi.fn(async (k: string) => void store.delete(k)),
	};
	const platform = {
		storage,
		target,
		shell: { version: "1.42.0" },
		clipboard: {},
	} as unknown as Platform;
	render(
		<I18nProvider i18n={i18n}>
			<PlatformProvider platform={platform}>
				<PrefsProvider>
					<SupportSection />
				</PrefsProvider>
			</PlatformProvider>
		</I18nProvider>,
	);
	await act(async () => {});
	return store;
}

const reminder = () => screen.queryByRole("button", { name: "Remind me every 90 days" });

describe("SupportSection", () => {
	it("links Donate to bramble.sh/donate, with the reminder's switch on by default", async () => {
		await mount("chromium");
		const donate = screen.getByRole("link", { name: /Donate/ });
		expect(donate.getAttribute("href")).toBe("https://bramble.sh/donate");
		expect(donate.getAttribute("target")).toBe("_blank");
		expect(reminder()?.getAttribute("aria-pressed")).toBe("true");
		expect(screen.queryByText("Monero")).toBeNull();
		expect(screen.queryByRole("button", { name: /Copy address/ })).toBeNull();
	});

	it("turns the reminder off on this device", async () => {
		const store = await mount("android");
		fireEvent.click(reminder() as HTMLElement);
		await act(async () => {});
		expect(store.get("pref.supportAskEnabled")).toBe(false);
		expect(reminder()?.getAttribute("aria-pressed")).toBe("false");
	});

	it("is not there on iOS, where App Review refuses an external tip link", async () => {
		await mount("ios");
		expect(screen.queryByText("Support")).toBeNull();
		expect(screen.queryByRole("link")).toBeNull();
		expect(reminder()).toBeNull();
	});
});
