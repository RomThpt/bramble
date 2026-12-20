/** @vitest-environment happy-dom */
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { type Platform, PlatformProvider } from "../../../../context/PlatformContext";
import type { Target } from "../../../../flags";
import { SupportSection } from "./SupportSection";

beforeAll(() => {
	i18n.load("en", {});
	i18n.activate("en");
});

afterEach(cleanup);

function mount(target: Target) {
	const platform = { target } as unknown as Platform;
	render(
		<I18nProvider i18n={i18n}>
			<PlatformProvider platform={platform}>
				<SupportSection />
			</PlatformProvider>
		</I18nProvider>,
	);
}

describe("SupportSection", () => {
	it("links Donate to bramble.sh/donate, and nothing else", () => {
		mount("chromium");
		const donate = screen.getByRole("link", { name: /Donate/ });
		expect(donate.getAttribute("href")).toBe("https://bramble.sh/donate");
		expect(donate.getAttribute("target")).toBe("_blank");
		expect(screen.getAllByRole("link")).toHaveLength(1);
		expect(screen.queryByRole("button")).toBeNull();
	});

	it("is not there on iOS, where App Review refuses an external tip link", () => {
		mount("ios");
		expect(screen.queryByText("Support")).toBeNull();
		expect(screen.queryByRole("link")).toBeNull();
	});
});
