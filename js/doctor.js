import { canonicalize, fnv1a32 } from "./engine.js";

// Original dialogue and hand-transcribed phonemes. No system TTS or recordings.
const lines = Object.freeze({
  intro: ["I am Doctor Solar. Tell me your problem.", "AY AE M D AA K T ER S OW L ER . T EH L M IY Y AO R P R AA B L EH M"],
  feelings: ["My feelings are not your problem.", "M AY F IY L IH NG Z AA R N AA T Y AO R P R AA B L EH M"],
  eliza: ["Eliza called. She wants her script back.", "EH L AY Z AH K AO L D . SH IY W AA N T S HH ER S K R IH P T B AE K"],
  sbaitso: ["Your sound card is not a medical degree.", "Y AO R S AW N D K AA R D IH Z N AA T AH M EH D IH K AH L D IH G R IY"],
  why: ["Because you asked. Next question.", "B IH K AO Z Y UW AE S K T . N EH K S T K W EH S CH AH N"],
  yes: ["That is not a diagnosis.", "DH AE T IH Z N AA T AH D AY AH G N OW S IH S"],
  no: ["Excellent. We agree on nothing.", "EH K S AH L AH N T . W IY AH G R IY AA N N AH TH IH NG"],
  fallback1: ["Please discontinue.", "P L IY Z D IH S K AH N T IH N Y UW"],
  fallback2: ["Have you tried reading the manual?", "HH AE V Y UW T R AY D R IY D IH NG DH AH M AE N Y UW AH L"],
  fallback3: ["Your keyboard appears to be haunted.", "Y AO R K IY B AO R D AH P IH R Z T UW B IY HH AO N T IH D"],
  fallback4: ["That sounds like a software problem.", "DH AE T S AW N D Z L AY K AH S AO F T W EH R P R AA B L EH M"],
  mute: ["Voice disabled. A rare improvement.", "V OY S D IH S EY B AH L D . AH R EH R IH M P R UW V M AH N T"],
  unmute: ["Voice enabled. Your mistake.", "V OY S EH N EY B AH L D . Y AO R M IH S T EY K"],
  exit: ["Consultation over. Try reading the manual.", "K AA N S AH L T EY SH AH N OW V ER . T R AY R IY D IH NG DH AH M AE N Y UW AH L"]
});

export function isDoctorTrigger(raw) {
  return ["dr solar", "doctor solar"].includes(canonicalize(raw));
}

export function stepDoctor(state, raw) {
  if (!raw.trim()) return null;
  const input = canonicalize(raw);
  let id, control = "reply", next = state;
  if (isDoctorTrigger(raw)) {
    id = "intro"; control = "activate"; next = { muted: false };
  } else if (!state) return null;
  else if (["quit", "exit", "sol 5 6"].includes(input)) {
    id = "exit"; control = "exit"; next = null;
  } else if (input === "mute" || input === "unmute") {
    id = control = input; next = { muted: input === "mute" };
  } else if (/\b(eliza|how does that make you feel|tell me more|please continue)\b/.test(input)) id = "eliza";
  else if (/\b(sbaitso|parity error|sound blaster)\b/.test(input)) id = "sbaitso";
  else if (/\b(feel|feeling|feelings|emotion|emotions)\b/.test(input)) id = "feelings";
  else if (/^why\b/.test(input)) id = "why";
  else if (input === "yes") id = "yes";
  else if (input === "no") id = "no";
  else id = "fallback" + (fnv1a32(input) % 4 + 1);
  const [text, phonemes] = lines[id];
  return Object.freeze({ state: next && Object.freeze({...next}), control, responseId: "DR_" + id.toUpperCase(), text, phonemes });
}

export const doctorLines = () => Object.values(lines).map(([text, phonemes]) => ({text, phonemes}));
