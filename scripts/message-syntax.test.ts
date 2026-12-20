// node --test scripts/message-syntax.test.ts

import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { messageError } from "./i18n/message-syntax.mjs";

describe("messageError", () => {
	it("passes a message Lingui compiles and names what's wrong with one it can't", () => {
		assert.equal(messageError("{n, plural, one {# entry} other {# entries}}"), null);
		assert.ok(messageError("{n, plural, one {{#} entry} other {# entries}}"));
	});

	// release.ts loads it through the translation code, in release jobs that install nothing: on
	// 2026-12-20 a load that needed node_modules stopped the first CLI release in its bump job.
	it("loads where no packages are installed, and says so only when a message is checked", async () => {
		const dir = mkdtempSync(join(tmpdir(), "message-syntax-test-"));
		try {
			const copy = join(dir, "scripts/i18n/message-syntax.mjs");
			mkdirSync(join(dir, "scripts/i18n"), { recursive: true });
			copyFileSync(new URL("./i18n/message-syntax.mjs", import.meta.url), copy);
			const loaded = await import(pathToFileURL(copy).href);
			assert.throws(() => loaded.messageError("x"), /node_modules/);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
});
