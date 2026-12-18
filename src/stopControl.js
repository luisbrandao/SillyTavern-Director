import { debug } from "../lib/utils.js";

// Stop-button support for the director's own request.
//
// Core's stop button (stopGeneration() in script.js) only knows about core's abort controller and
// the streaming processor. While the director runs inside GENERATION_AFTER_COMMANDS neither covers
// what is in flight: the director request has its own connection, and the main request does not
// exist yet (with streaming it later gets a brand-new controller, so it went out anyway). Core does
// emit GENERATION_STOPPED on every stop click, so this module turns that into:
//   1. aborting every director request in flight and refusing new ones for the rest of the phase;
//   2. a pending stop that the generate interceptor (index.js) consumes to cancel the main generation.

/** Controllers of the director requests in flight. */
const activeControllers = new Set();
/** Nesting depth of "the director is working ahead of the reply". */
let phaseDepth = 0;
/** The user pressed stop during a director phase. */
let stopRequested = false;

/** Forgets a stop left over from an earlier generation. Call at the start of every real generation. */
export function resetStopRequest() {
	stopRequested = false;
}

/** Marks the start of director work that the stop button should be able to cancel. */
export function beginDirectorPhase() {
	phaseDepth++;
}

/** Marks the end of director work started with beginDirectorPhase(). */
export function endDirectorPhase() {
	phaseDepth = Math.max(0, phaseDepth - 1);
}

/**
 * Returns true once if stop was pressed during the director phase, so the caller cancels the main
 * generation as well. Returns false when the stop click had nothing to do with the director (e.g.
 * pressed between generations), so an unrelated abort never kills a later reply.
 * @returns {boolean}
 */
export function consumeStopRequest() {
	const requested = stopRequested;
	stopRequested = false;
	return requested;
}

/**
 * Creates the abort controller for one director request. It is born aborted when stop was already
 * pressed in this phase, so a request queued behind a stop click never starts.
 * @returns {AbortController}
 */
export function createDirectorAbortController() {
	const controller = new AbortController();
	if (stopRequested && phaseDepth > 0) controller.abort();
	else activeControllers.add(controller);
	return controller;
}

/**
 * Unregisters a controller created with createDirectorAbortController().
 * @param {AbortController} controller
 */
export function releaseDirectorAbortController(controller) {
	activeControllers.delete(controller);
}

/** GENERATION_STOPPED handler: the user pressed the stop button (or ran /stop). */
export function onGenerationStopped() {
	const inFlight = activeControllers.size;
	for (const controller of activeControllers) controller.abort();
	activeControllers.clear();
	if (phaseDepth > 0) stopRequested = true;
	debug("Stop pressed", { directorRequestsAborted: inFlight, mainGenerationWillBeCancelled: phaseDepth > 0 });
}