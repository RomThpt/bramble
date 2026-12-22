import { expect, test } from "@playwright/test";
import { beginSignIn, OTHER_LOGIN } from "./fixture";

test("one approval opens a fresh tab with a confirmed session", async ({ context }) => {
	const { requester, owner, protectedPage, submissionCount } = await beginSignIn(context);
	expect(requester.proposal).toEqual({
		loginId: "fixture-login",
		origin: "https://sign-in.example.test",
	});
	expect(await requester.readAccount()).toBe("blocked");
	expect(submissionCount()).toBe(0);

	expect(owner.approve()).toBe(true);
	expect(owner.approve()).toBe(false);
	expect(await requester.readAccount()).toBe("blocked");
	expect(await requester.result).toBe("signed-in");
	expect(protectedPage.isClosed()).toBe(true);
	expect(context.pages()).toHaveLength(1);
	expect(await requester.readAccount()).toBe("signed-in");
	expect(submissionCount()).toBe(1);
});

test("a refusal prevents later approval and closes the tab", async ({ context }) => {
	const { requester, owner, protectedPage, submissionCount } = await beginSignIn(context);
	expect(owner.deny()).toBe(true);
	expect(owner.approve()).toBe(false);
	expect(await requester.result).toBe("denied");
	expect(protectedPage.isClosed()).toBe(true);
	expect(await requester.readAccount()).toBe("unavailable");
	expect(submissionCount()).toBe(0);
});

test("an unanswered request expires and closes the tab", async ({ context }) => {
	const { requester, owner, protectedPage, submissionCount } = await beginSignIn(context, {
		timeoutMs: 100,
	});
	expect(await requester.result).toBe("expired");
	expect(owner.approve()).toBe(false);
	expect(protectedPage.isClosed()).toBe(true);
	expect(await requester.readAccount()).toBe("unavailable");
	expect(submissionCount()).toBe(0);
});

for (const navigation of ["reload", "cross-origin"] as const) {
	test(`${navigation} cancels the request before approval`, async ({ context }) => {
		const { requester, owner, protectedPage, submissionCount } = await beginSignIn(context);
		const committed =
			navigation === "reload"
				? protectedPage.reload({ waitUntil: "commit" })
				: protectedPage.goto(OTHER_LOGIN, { waitUntil: "commit" });
		// The controller can close the page as soon as it sees the new document commit.
		await committed.catch(() => null);
		expect(await requester.result).toBe("document-changed");
		expect(owner.approve()).toBe(false);
		expect(protectedPage.isClosed()).toBe(true);
		expect(await requester.readAccount()).toBe("unavailable");
		expect(submissionCount()).toBe(0);
	});
}

test("closing the protected tab cancels the request", async ({ context }) => {
	const { requester, owner, protectedPage, submissionCount } = await beginSignIn(context);
	await protectedPage.close();
	expect(await requester.result).toBe("tab-closed");
	expect(owner.approve()).toBe(false);
	expect(await requester.readAccount()).toBe("unavailable");
	expect(submissionCount()).toBe(0);
});

test("a submitted form without an authenticated session grants no access", async ({ context }) => {
	const { requester, owner, protectedPage, submissionCount } = await beginSignIn(context, {
		acceptPassword: false,
	});
	expect(owner.approve()).toBe(true);
	expect(await requester.result).toBe("unconfirmed");
	expect(protectedPage.isClosed()).toBe(true);
	expect(context.pages()).toHaveLength(0);
	expect(await requester.readAccount()).toBe("unavailable");
	expect(submissionCount()).toBe(1);
});
