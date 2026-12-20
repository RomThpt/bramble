// Lingui's own message compiler, the one `lingui compile` runs on every translation. A message it
// can't compile is left out of that locale's compiled catalog, and since release builds keep only
// each message's id, the user then sees the bare id ("UuuMCm") instead of the sentence.
// `lingui compile` only prints a warning and still exits 0, so the checks call the compiler
// themselves: i18n-check.mjs on every catalog, ollama.mjs on each translation as it arrives.

import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

// Resolved from @lingui/cli's own folder, where pnpm puts the version it compiles with: the
// package isn't a dependency of the scripts themselves, and @lingui/cli exports no package.json.
const cli = realpathSync(fileURLToPath(new URL("../../node_modules/@lingui/cli", import.meta.url)));
const fromLingui = createRequire(`${cli}/`);
const { compileMessageOrThrow } = await import(
	pathToFileURL(fromLingui.resolve("@lingui/message-utils/compileMessage")).href
);

/** Why Lingui can't compile `message`, or null when it can. */
export function messageError(message) {
	try {
		compileMessageOrThrow(message);
		return null;
	} catch (e) {
		return e instanceof Error ? e.message : String(e);
	}
}
