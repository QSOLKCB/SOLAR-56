import { fnv1a32 } from "./engine.js";

// A small, inspectable conversation state. No retained user text, clocks or RNG.
export function freshDialogue() {
  return Object.freeze({ topic: null, recent: Object.freeze([]) });
}
export function hasPhrase(input, phrase) {
  return (" " + input + " ").includes(" " + phrase + " ");
}
export function anyPhrase(input, phrases) {
  return phrases.some(phrase => hasPhrase(input, phrase));
}
export function pickDialogue(state, topic, input, ids) {
  if (!ids.length) throw new Error("Empty dialogue pool");
  const start = fnv1a32(input) % ids.length;
  const ordered = ids.slice(start).concat(ids.slice(0, start));
  // Oldest last use wins when every candidate is present in the recent window.
  const id = ordered.find(candidate => !state.recent.includes(candidate))
    ?? ordered.reduce((a,b) => state.recent.lastIndexOf(a) <= state.recent.lastIndexOf(b) ? a : b);
  return Object.freeze({
    id,
    state: Object.freeze({ topic, recent: Object.freeze([...state.recent, id].slice(-3)) })
  });
}
