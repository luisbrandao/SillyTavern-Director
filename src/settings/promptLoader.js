import { extensionFolderPath } from "../../index.js";
import { debug, warn } from "../../lib/utils.js";

// Built-in director prompts shipped as prompts/<style>-<mode>.txt — the filename (minus .txt)
// is the profile title. A browser can't list a directory over HTTP, so every shipped file must
// be registered here.
// <style>: legacy (free-form) | prose (labeled prose fields) | itemize (labeled list fields).
// <mode>: default (one beat, no skip) | skipSmall (short time skip, then one beat) | skipLarge
// (skip to the next moment worth playing, then one beat).
const PROMPT_FILES = [
	"legacy-default.txt",
	"legacy-longDetailed.txt",
	"prose-default.txt",
	"prose-skipSmall.txt",
	"prose-skipLarge.txt",
	"itemize-default.txt",
	"itemize-skipSmall.txt",
	"itemize-skipLarge.txt",
];

// The file whose content is also the default `directorPrompt` (the prompt used with no profile).
export const DEFAULT_PROFILE_NAME = "itemize-default";

/**
 * Fetches the built-in director prompts from prompts/*.txt.
 * @returns {Promise<{name: string, prompt: string}[]>} One entry per readable, non-empty file;
 * unreadable files are skipped with a warning so one bad file doesn't lose the rest.
 */
export async function loadBuiltinPromptProfiles() {
	const results = await Promise.all(PROMPT_FILES.map(async (file) => {
		const name = file.replace(/\.txt$/i, "");
		try {
			const text = String(await $.get(`${extensionFolderPath}/prompts/${encodeURIComponent(file)}`)).trim();
			return text ? { name, prompt: text } : null;
		} catch (e) {
			warn(`Failed to load built-in director prompt "${file}":`, e?.statusText || e?.message || e);
			return null;
		}
	}));
	const profiles = results.filter(Boolean);
	debug("Built-in director prompts loaded", profiles.map((p) => p.name));
	return profiles;
}
