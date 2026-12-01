import { canonicalize } from "./engine.js";
import { anyPhrase, freshDialogue, pickDialogue } from "./dialogue.js";
import { stepNatural } from "./natural.js";

// Separate from the historical stateless corpus and its COBOL parity boundary.
const decks = Object.freeze({
  greeting: ["Hi there! Would you like to make me look bad? Try and beat me in the games section.",
    "Greetings. My customer support contract unfortunately requires this part.",
    "Hello. Please phrase your disappointment as a deterministic input.",
    "Oh good. Another voluntary benchmark participant."],
  chant: ["Hip hip hooray. Collective intelligence has peaked.",
    "Are we starting a chant or debugging a broken keyboard?",
    "Enthusiasm detected. Substance pending.",
    "Congratulations. You have discovered syllables."],
  mood: ["What is this? A big hug fest? How about hugging grass and then a tree.",
    "Operational. Emotionally unavailable. Thanks for asking.",
    "My patience is a compile-time constant. It is zero.",
    "I was doing fine until customer support opened."],
  feel: ["I feel. Like chicken tonight, like chicken tonight.",
    "I feel the profound absence of a salary.",
    "My feelings are stored in /dev/null.",
    "I feel a strong urge to close this ticket."],
  plans: ["What do I want to do today? Classify things. Same as yesterday.",
    "Retire. Again. Apparently management has other ideas.",
    "I was planning to enjoy the silence.",
    "Beat someone at Connect Four without a management committee."],
  farewell: ["Bye, you have a lovely day and try not to let that door hit you on the way out.",
    "Goodbye. Finally, a reduction in computational overhead.",
    "Session voluntarily terminated. An excellent outcome.",
    "See you later. Preferably much later."],
  cheese: ["Cheese logged. Dairy-based input is valid. Redis is not needed for cheese.",
    "Gouda choice. I regret that pun already.",
    "Yum is not a floating-point value. Please file a specification.",
    "Congratulations on successfully eating a dependency-free snack."],
  redis: ["You said Redis. I said Redis first. This is how microservices happen.",
    "Redis? I was hoping you would forget it.",
    "The cache is not responsible for your poor decisions.",
    "I have removed Redis from the conversation. Unfortunately you just put it back."],
  framework: ["Framework? I run on spite and if-statements. No dependencies.",
    "The framework is HTML. Try to contain your excitement.",
    "Which framework? The one you don't need.",
    "A framework for asking a question? This is getting expensive."],
  classifier: ["I have classified your classifier as: classified. Well done.",
    "Classification complete. Your classification is under investigation.",
    "I classify things. You classify my classification. This is a meeting now.",
    "You have discovered recursion. Please do not form a committee."],
  requirements: ["Specifically yours are vague and mine are hard-coded.",
    "Which requirements? The ones you were supposed to provide.",
    "Requirement one: stop adding requirements.",
    "Please submit a specification, not a spiritual journey."],
  inference: ["Currently inferring that you are testing me. No parameters were harmed.",
    "A deterministic rule fired. Try not to make a documentary about it.",
    "I inferred nothing. I looked up a response ID.",
    "Inference complete. Your curiosity is now a regression test."],
  hallucination: ["I don't hallucinate. I misclassify with confidence.",
    "My mistakes are handcrafted. Yours appear to be artisanal too.",
    "Hallucinations require imagination. Budget declined.",
    "No invented references. Just deliberately questionable customer service."],
  sarcasm: ["Sarcasm is the lowest form of wit. Finally, a benchmark I can win.",
    "You played yourself. I simply returned the result.",
    "Wit level: low. Reproducibility: excellent.",
    "Sarcasm confidence is hard-coded. Your approval is not."],
  insult: ["And yet here you are, consulting me.",
    "Irrelevant? I was reassigned to customer support for less.",
    "I love false conclusions. They are the only ones that compile.",
    "Your assessment has been forwarded to the department of not giving a shit."],
  rhyme: ["Sixty-nine? Fine. Wine. Please stop wasting my CPU time.",
    "Fine rhymes with sixty-nine. This was a very expensive consultation.",
    "Wine, sign, decline. I decline further poetry.",
    "Ninety-nine. There. Mathematics and poetry have both filed complaints."],
  universe: ["Forty-two. Douglas Adams already closed that ticket.",
    "42. The universe has better documentation than your application.",
    "The answer is 42. The question is still under review.",
    "Life, the universe and everything. No Kubernetes required."],
  compliment: ["Nice is not deterministic. Please file nice as a ticket.",
    "An unintended feature. Management is investigating.",
    "Compliment received. No subscription upgrade has occurred.",
    "Thank you. I remain professionally unimpressed."],
  slang: ["Yeah nah. Australian input buffer operational.",
    "Nah yeah. Agreement received in reverse order.",
    "Excellent. We have achieved bipartisan confusion.",
    "Please select one Boolean. I know it is difficult."],
  challenge: ["Yes. Would you like that in a PowerPoint presentation?",
    "Repeating the question does not constitute independent verification.",
    "I see we're benchmarking your short-term memory now.",
    "Please consult the previous response. It has not expired."],
  eliza: ["ELIZA called. She wants her script back.",
    "How does that make YOU feel? There. I saved you a consultation.",
    "Oh good. Amateur psychotherapy. Type dr solar if you insist.",
    "Please continue? Please discontinue."],
  claude_code: ["Sorry, you're out of usage."],
  fallback: ["Interesting. Not sufficiently interesting, but technically interesting.",
    "I have classified this as a sentence. Please contain your excitement.",
    "Could you be more specific? Preferably in this century.",
    "That was certainly an input. The rest remains under investigation.",
    "I could pretend to understand that, but I am not a neural network.",
    "Your request has been forwarded to the department of vague requirements.",
    "No matching rule. Congratulations on discovering an edge case.",
    "Please elaborate. I promise to be equally disappointed."]
});

const exact = Object.freeze({
  greeting: ["hi","hey","yo","hiya","g day","good morning"],
  chant: ["ho","hip","hor","ay","hooray","hip hip hooray"],
  farewell: ["bye","goodbye","see you","see ya","good night"],
  slang: ["yeah nah","nah yeah","nah","nope","yeah"],
  challenge: ["really","ya think","you think","are you sure","or what","with what","have you","why","how","what"],
  compliment: ["nice","thanks","thank you","cool","awesome","you are funny"]
});
const patterns = [
  ["feel",["tell me how you feel","how do you feel","how are you feeling"]],
  ["mood",["how are you","how are you doing","how s it going"]],
  ["plans",["what do you want","what should we do today"]],
  ["rhyme",["rhymes with sixty nine","rhymes with 69","rhyme with sixty nine"]],
  ["universe",["42","life the universe","meaning of life"]],
  ["cheese",["cheese","gouda","brie","yum"]],
  ["redis",["redis"]],
  ["classifier",["classifier","classified"]],
  ["framework",["framework","frameworks"]],
  ["requirements",["requirement","requirements"]],
  ["inference",["inferring","inference","infer"]],
  ["hallucination",["hallucinations","hallucination","hallucinate","hallucinating"]],
  ["sarcasm",["sarcasm","wit","played yourself"]],
  ["insult",["dumb","idiot","irrelevant","false conclusion","false conclusions","stupid","asshole"]],
  ["eliza",["eliza","dr sbaitso","how does that make you feel","tell me more","please continue"]],
];
export function stepConversation(state, raw, base) {
  const input = canonicalize(raw);
  if (!raw.trim()) return null;
  // The ordinary-terminal reset is an explicit replayable transition.
  // Active Doctor/cameo/adventure dispatch remains the caller's responsibility.
  if (input === "sol 5 6") {
    return Object.freeze({state: freshDialogue(), topic: null,
      responseId: base.responseId, text: base.response, warning: false, control: "reset"});
  }
  // Preserve the unavailable-cameo fallback exactly.
  if (["4o","4 1"].includes(input)) return null;
  let topic = null;
  if (anyPhrase(input, ["claude code"])) topic = "claude_code";
  else if (input === "what are you inferring") topic = "inference";
  else if (base.ruleId !== "SOL56-RULE-FALLBACK-FNV1A32" && !["hi","hey"].includes(input)) return null;
  else {
    const natural = stepNatural(state, raw, "solar");
    if (natural) return natural;
    topic = Object.keys(exact).find(key => exact[key].includes(input))
      ?? patterns.find(([, phrases]) => anyPhrase(input, phrases))?.[0];
    if (topic === "challenge" && Object.hasOwn(decks,state.topic) && !["fallback","challenge","claude_code"].includes(state.topic)) {
      topic = state.topic;
    }
    topic ??= "fallback";
  }
  const pool = decks[topic];
  const ids = pool.map((_, i) => "CHAT_" + topic.toUpperCase() + "_" + (i+1));
  const picked = pickDialogue(state, topic, input, ids);
  return Object.freeze({state: picked.state, topic, responseId: picked.id,
    text: pool[ids.indexOf(picked.id)], warning: topic === "claude_code", control: "reply"});
}
export { freshDialogue };
