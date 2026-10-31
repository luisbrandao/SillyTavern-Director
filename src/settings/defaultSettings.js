//#region Defaults

/**
 * FALLBACK director instruction. The real default lives in prompts/itemize-default.txt —
 * initSettings() loads it (with the other built-in profiles) and patches it over
 * `defaultSettings.directorPrompt`
 * before the defaults are applied, so this short version is only ever used if that fetch fails.
 * {{user}} / {{char}} macros are resolved at request time.
 */
const directorPrompt = "You are a scene director. Consider the state of the world and respond with only an outline of the actions that should happen on the next turn.";

const injectionTemplate = `<director>
Direction for your next reply. It covers exactly one beat and should incorporate:

{{outline}}

This beat follows from {{user}}'s last message after whatever time the direction states; advance your opening timestamp by that much. If the direction has an Interval, convey it in passing — a sentence or two of what changed — never as scenes. If it lists Characters, those lines are how to play each one, not events to render: let what they want and feel show in what they do, let nothing a character doesn't know shape what they do or say, and don't narrate what they don't know. If {{user}} declared an attempt or an action in progress, resolve it — show how it plays out and what it meets, without adding choices, words, or feelings they didn't declare. If their action was already complete, don't restate it — the characters and the world respond to it. Render only the events the direction describes, then stop, even if the scene feels unfinished — unfinished is correct. Do not continue to later events, resolve open threads, or close the scene out. End on the beat's final event, with no trailing line of atmosphere or anticipation. A single beat is usually brief — a few paragraphs — longer only where the direction says to linger.
</director>`;

//#endregion

export const injectionRoles = {
	SYSTEM: "system",
	USER: "user",
	ASSISTANT: "assistant",
};

export const defaultSettings = {
	// Master toggle.
	enabled: true,

	// The director instruction. Always appended to the end of the RP prompt for the director pass.
	directorPrompt: directorPrompt,
	// Role of the director instruction message in the director's OWN request. Must be "user" so the
	// message array ends on a user turn: standard chat-completion backends (Ollama/vLLM/llama.cpp)
	// always add a generation prompt, so a trailing "assistant" message renders as a COMPLETED turn
	// followed by an empty one -> the model emits an end token immediately and dies after 1 token.
	// "user" makes the model answer a real prompt; works on local backends and remote APIs alike.
	// ("assistant" only ever worked on prefill-style endpoints that continue a trailing assistant msg.)
	directorRole: injectionRoles.USER,
	// Named director-prompt profiles: alternate instruction wordings to switch between. The effective
	// prompt is always `directorPrompt`; a profile is a named, persistent copy bound to the editor.
	// The built-in profiles from prompts/*.txt are seeded in here by initSettings().
	promptProfiles: [], // [{ name, prompt }]
	// Names of built-in prompts (prompts/*.txt) already seeded into promptProfiles. Each built-in is
	// seeded exactly once, so renaming or deleting it isn't undone by the next reload.
	seededPromptProfiles: [], // [name]
	// Name of the profile the prompt editor is bound to. "" = free-form (no profile selected):
	// edits change only directorPrompt. With a profile active, edits also save back into it.
	activePromptProfile: "",
	// Optional clean character context for the director. When non-empty it REPLACES the character
	// card in the director's "### Persona description" section (useful for messy/monolithic cards).
	// Leave empty to use the active character card.
	characterContextOverride: "",

	// Independent connection used for the DIRECTOR pass, so it can run on a different model than the
	// main reply. "current" means: use SillyTavern's active connection profile.
	selectedProfile: "current",
	// Completion preset for the director pass. "current" means: use the profile's own preset.
	selectedCompletionPreset: "current",

	// Max output tokens for the director outline. 0 = follow the completion preset's own value.
	responseLength: 0,

	// How the director outline is injected into the MAIN reply prompt.
	// depth 0 + role system = appended at the end of the chat (the "end of the RP text").
	injectionDepth: 0,
	injectionRole: injectionRoles.USER,
	// Template wrapping the outline when injected into the main reply. {{outline}} is replaced with
	// the generated outline. Edit this to change the tag/format or add guiding instructions.
	injectionTemplate: injectionTemplate,

	// Context budget (tokens) for composing the director prompt. The director fits as many recent
	// messages as possible within this budget (minus the reserved response), like a normal ST prompt.
	// 0 = auto: use the director profile/preset's own context size (falling back to the app's current
	// max context).
	contextSize: 0,

	// How many of the director's own PREVIOUS outlines to show it (interleaved into the history,
	// each right before the bot message it directed), so new directions stay coherent with past
	// decisions instead of re-deciding the scene from scratch every turn. 0 = none.
	previousOutlines: 0,

	debugMode: false,
};
