import { canonicalize } from "./engine.js";

// Null delegates to the original terminal; next is a bounded deck index.
export function stepCameo(state, rawInput, deck) {
  if (!rawInput.trim()) return null;
  const input = canonicalize(rawInput);
  if (state && input === "sol 5 6") {
    return { state: null, control: "exit", responseId: "SOL56_HIDING", role: "SOLAR-56" };
  }
  const selected = deck.personalities.find((item) => item.triggers.includes(input));
  if (!selected && !state) return null;
  const personality = selected ?? deck.personalities.find((item) => item.id === state.personality);
  const index = selected ? 0 : state.next;
  return {
    state: Object.freeze({ personality: personality.id, next: (index + 1) % personality.responses.length }),
    control: selected ? "activate" : "advance",
    responseId: personality.responses[index],
    role: personality.role
  };
}
