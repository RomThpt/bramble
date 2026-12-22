import type { BrowserContext, Frame, Page } from "@playwright/test";

const ORIGIN = "https://sign-in.example.test";
const LOGIN = `${ORIGIN}/login`;
const SESSION = `${ORIGIN}/session`;
const ACCOUNT = `${ORIGIN}/account`;
export const OTHER_LOGIN = "https://other.example.test/login";

const ENTRY = {
	id: "fixture-login",
	username: "owner@example.test",
	password: "fixture-password",
};

const FORM = `<!doctype html><title>Sign in</title>
	<form action="/session" method="post">
		<input name="username" autocomplete="username">
		<input name="password" type="password" autocomplete="current-password">
		<button>Sign in</button>
	</form>`;

type Decision = "approved" | "denied" | "expired" | "document-changed" | "tab-closed";
type Outcome = Exclude<Decision, "approved"> | "signed-in" | "unconfirmed" | "failed";

// Fail closed for every host outside the fixture. The session endpoint checks both fields, and
// the account endpoint checks the session cookie independently of the sign-in tab.
async function routeSite(context: BrowserContext, acceptPassword: boolean) {
	let submissions = 0;
	await context.route("**/*", async (route) => {
		const request = route.request();
		const url = new URL(request.url());
		if (request.method() === "GET" && url.href === OTHER_LOGIN) {
			return route.fulfill({ contentType: "text/html", body: FORM });
		}
		if (url.origin !== ORIGIN) return route.abort();
		if (request.method() === "GET" && url.pathname === "/login") {
			return route.fulfill({ contentType: "text/html", body: FORM });
		}
		if (request.method() === "POST" && url.pathname === "/session") {
			submissions++;
			const body = new URLSearchParams(request.postData() ?? "");
			if (
				!acceptPassword ||
				body.get("username") !== ENTRY.username ||
				body.get("password") !== ENTRY.password
			) {
				return route.fulfill({ status: 401, body: "Sign-in failed" });
			}
			return route.fulfill({
				headers: {
					"set-cookie": "fixture_session=active; HttpOnly; Secure; SameSite=Strict; Path=/",
				},
				body: "Credentials accepted",
			});
		}
		if (request.method() === "GET" && url.pathname === "/account") {
			const cookie = await request.headerValue("cookie");
			const signedIn = cookie?.split("; ").includes("fixture_session=active");
			return route.fulfill({
				status: signedIn ? 200 : 401,
				contentType: "text/plain",
				body: signedIn ? "Signed in" : "Sign-in required",
			});
		}
		return route.fulfill({ status: 404 });
	});
	return () => submissions;
}

export async function beginSignIn(
	context: BrowserContext,
	{ timeoutMs = 15_000, acceptPassword = true } = {},
) {
	const submissionCount = await routeSite(context, acceptPassword);
	const protectedPage = await context.newPage();
	const loginResponse = await protectedPage.goto(LOGIN);
	if (loginResponse?.url() !== LOGIN || !loginResponse.ok()) {
		throw new Error("Missing sign-in document");
	}
	// A handle stays in the prepared document. A locator would resolve again after a reload.
	const preparedForm = await protectedPage.$("form");
	if (!preparedForm) throw new Error("Missing sign-in form");
	const form = preparedForm;

	let pending = true;
	let finished = false;
	let continuation: Page | undefined;
	const deadline = performance.now() + timeoutMs;
	const result = Promise.withResolvers<Outcome>();

	async function submit() {
		const navigation = protectedPage.waitForURL(SESSION, {
			timeout: 5_000,
			waitUntil: "domcontentloaded",
		});
		await Promise.all([
			navigation,
			form.evaluate(
				(form, { origin, username, password }) => {
					if (!form.isConnected || form.ownerDocument !== document || location.origin !== origin) {
						throw new Error("Sign-in document changed");
					}
					const user = form.querySelector<HTMLInputElement>("input[name=username]");
					const pass = form.querySelector<HTMLInputElement>("input[type=password]");
					if (!user || !pass) throw new Error("Sign-in fields are missing");
					user.value = username;
					pass.value = password;
					form.requestSubmit();
				},
				{ origin: ORIGIN, username: ENTRY.username, password: ENTRY.password },
			),
		]);
	}

	async function settle(decision: Decision): Promise<Outcome> {
		try {
			if (decision === "approved") await submit();
		} finally {
			await protectedPage.close();
		}
		if (decision !== "approved") return decision;
		const page = await context.newPage();
		const response = await page.goto(ACCOUNT);
		if (response?.status() !== 200 || response.url() !== ACCOUNT) {
			await page.close();
			return "unconfirmed";
		}
		continuation = page;
		return "signed-in";
	}

	function decide(decision: Decision) {
		if (!pending) return false;
		pending = false;
		clearTimeout(timer);
		protectedPage.off("framenavigated", onNavigation);
		protectedPage.off("close", onClose);
		const answer = performance.now() >= deadline ? "expired" : decision;
		void settle(answer)
			.catch(() => "failed" as const)
			.then((outcome) => {
				finished = true;
				result.resolve(outcome);
			});
		return answer === decision;
	}

	function onNavigation(frame: Frame) {
		if (frame === protectedPage.mainFrame()) decide("document-changed");
	}

	function onClose() {
		decide("tab-closed");
	}

	const timer = setTimeout(() => decide("expired"), timeoutMs);
	protectedPage.on("framenavigated", onNavigation);
	protectedPage.on("close", onClose);

	return {
		// The requester can see the proposal and a narrow result. The test owns the browser handles.
		requester: {
			proposal: { origin: ORIGIN, loginId: ENTRY.id },
			result: result.promise,
			async readAccount() {
				if (!finished) return "blocked";
				if (!continuation) return "unavailable";
				if ((await continuation.goto(ACCOUNT))?.status() !== 200) return "unavailable";
				return "signed-in";
			},
		},
		owner: { approve: () => decide("approved"), deny: () => decide("denied") },
		protectedPage,
		submissionCount,
	};
}
