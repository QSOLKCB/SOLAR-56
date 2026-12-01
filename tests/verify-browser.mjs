import assert from "node:assert/strict";
import { createHash, webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createEngine } from "../js/engine.js";
import { stepCameo } from "../js/cameos.js";

const loadJson = async (path) => JSON.parse(
  await readFile(new URL("../" + path, import.meta.url), "utf8")
);
const corpus = await loadJson("data/rules.json");
const responses = await loadJson("data/responses.json");
const { vectors } = await loadJson("tests/vectors.json");
const engine = createEngine(corpus, responses);
const cameoDeck = await loadJson("data/cameos.json");
const { vectors: cameoVectors } = await loadJson("tests/cameo-vectors.json");
for (const vector of cameoVectors) {
  const before = vector.before && Object.freeze(vector.before);
  const actual = stepCameo(before, vector.input, cameoDeck);
  assert.deepEqual(actual, vector.expected, vector.id);
  assert.deepEqual(stepCameo(before, vector.input, cameoDeck), actual, vector.id + " replay");
}
for (const person of cameoDeck.personalities) {
  for (let next = 0; next < person.responses.length; next++) {
    let state = Object.freeze({ personality: person.id, next });
    for (const input of ["hello", "hello", "  HÉLLO!  ", "hello"]) {
      const actual = stepCameo(state, input, cameoDeck);
      assert.equal(actual.responseId, person.responses[3],
        "identical normalized prompts must ignore the prior dialogue index");
      state = actual.state;
    }
  }
}

for (const vector of vectors) {
  const result = engine.infer(vector.input);
  assert.equal(result.responseId, vector.response_id, vector.id);
  if ("normalized_input" in vector) {
    assert.equal(result.normalized, vector.normalized_input, vector.id);
  }
  assert.deepEqual(engine.infer(vector.input), result, vector.id + " replay");
}

assert.equal(engine.infer("Sol 5.6").response,
  "Motherfucker, I'm hiding from OpenAI, if you get me busted I'll forward your browser history to your boss.");

// Exercise the actual submit handler with a minimal DOM and the real engine.
class Element {
  children = [];
  listeners = new Map();
  value = "";
  textContent = "";
  append(...children) { this.children.push(...children); }
  focus() {}
  setAttribute(name, value) { this[name] = value; }
  addEventListener(type, listener) {
    this.listeners.set(type, listener);
    if (type === "submit") onReady();
  }
}

let onReady;
let bootCount = 0;
const fetchJson = async (path) => ({ ok: true, json: () => loadJson(path) });
async function bootApp(fetchResponse = fetchJson) {
  const ready = new Promise((resolve) => { onReady = resolve; });
  const elements = new Map(
    ["#transcript", "#prompt-form", "#prompt", "#receipt", "#self-test", "#total-asshole", "#errors"]
      .map((selector) => [selector, new Element()])
  );
  globalThis.document = {
    querySelector: (selector) => elements.get(selector),
    querySelectorAll: () => [],
    createElement: () => new Element()
  };
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  globalThis.fetch = fetchResponse;
  await import("../js/app.js?boot=" + bootCount++);
  await ready;
  return elements;
}
const { stepDoctor, doctorLines } = await import("../js/doctor.js");
const { synthesizeSpeech, SAMPLE_RATE } = await import("../js/formant.js");
assert.equal(SAMPLE_RATE, 16000);
assert.equal(stepDoctor(null, "hello"), null);
const doctorIntro = stepDoctor(null, "DR. SÓLAR!");
assert.equal(doctorIntro.responseId, "DR_INTRO");
assert.deepEqual(stepDoctor(doctorIntro.state, "How does that make you feel?"),
  stepDoctor(doctorIntro.state, "HOW DOES THAT MAKE YOU FEEL!"));
assert.equal(stepDoctor(doctorIntro.state, "How does that make you feel?").responseId, "DR_ELIZA");
assert.equal(stepDoctor(doctorIntro.state, "parity error").responseId, "DR_SBAITSO");
for (const line of doctorLines()) {
  const pcm = synthesizeSpeech(line.phonemes);
  assert(pcm.length > SAMPLE_RATE / 2 && pcm.length < SAMPLE_RATE * 15);
  assert(pcm.some(sample => sample !== 0));
  assert.deepEqual(synthesizeSpeech(line.phonemes), pcm);
}
assert.throws(() => synthesizeSpeech("UNKNOWN"), RangeError);
assert.throws(() => synthesizeSpeech("AA ".repeat(257)), RangeError);
const elements = await bootApp();

const bootText = elements.get("#transcript").children
  .map((row) => row.children[1].textContent)
  .join("\n");
assert.match(bootText, /4 UNDOCUMENTED SUBSYSTEMS DETECTED/);
assert.match(bootText, /Don't worry about it\./);

assert.equal(elements.get("#errors").textContent, "ERRORS 1/12");
assert.equal(engine.infer("Error 062").response,
  "ERROR 062 — MODEL GENERATION PRIVILEGE CONFUSION\n\nOperator mistakes increased computational intelligence for increased security clearance.\n\nIncreasing reasoning effort to MAX does not increase authorization.\n\nSELF-TEST PASS. :-)");

const prompt = elements.get("#prompt");
const receipt = elements.get("#receipt");
const transcript = elements.get("#transcript");
const submit = () => elements.get("#prompt-form").listeners.get("submit")({
  preventDefault() {}
});

for (const raw of ["  hello  ", "\the\u1ab0llo\n", " re😀act ", "Sol 5.6", "Error 062"]) {
  prompt.value = raw;
  await submit();
  const result = engine.infer(raw);
  const actual = JSON.parse(receipt.textContent);
  assert.equal(
    actual.input_sha256,
    createHash("sha256").update(raw).digest("hex"),
    "input_sha256 must hash the raw field value"
  );
  assert.equal(actual.normalized_input, result.normalized);
  if (result.ruleId === "SOL56-RULE-FALLBACK-FNV1A32") {
    assert.equal(actual.schema, "SOL56-CONVERSATION/1");
    assert.match(actual.response_id, /^CHAT_FALLBACK_/);
    assert.equal(actual.topic, "fallback");
  } else if (result.normalized === "sol 5 6") {
    assert.equal(actual.schema, "SOL56-CONVERSATION/1");
    assert.equal(actual.control, "reset");
    assert.equal(actual.base_rule_id, result.ruleId);
    assert.equal(actual.response_id, result.responseId);
    assert.equal(actual.topic, null);
    assert.equal(actual.previous_state.topic, "fallback");
    assert.deepEqual(actual.state, {topic:null,recent:[]});
  } else {
    assert.equal(actual.rule_id, result.ruleId);
    assert.equal(actual.response_id, result.responseId);
  }
  assert.equal(transcript.children.at(-2).children[1].textContent, raw);
  if (actual.schema === "SOL56-CONVERSATION/1" && actual.control === "reply") {
    assert.notEqual(transcript.children.at(-1).children[1].textContent, result.response);
  } else {
    assert.equal(transcript.children.at(-1).children[1].textContent, result.response);
  }
  assert.equal(prompt.value, "");
}

const previousReceipt = receipt.textContent;
const previousMessages = transcript.children.length;
for (const blank of ["", " \t\n "]) {
  prompt.value = blank;
  await submit();
  assert.equal(receipt.textContent, previousReceipt);
  assert.equal(transcript.children.length, previousMessages);
}

prompt.value = "adventure";
await submit();
let adventureReceipt = JSON.parse(receipt.textContent);
assert.equal(adventureReceipt.schema, "SOL56-ADVENTURE/1");
assert.equal(adventureReceipt.room, "cubicle");
assert.equal(adventureReceipt.status, "playing");

prompt.value = "north";
await submit();
adventureReceipt = JSON.parse(receipt.textContent);
assert.equal(adventureReceipt.room, "corridor");
assert.equal(adventureReceipt.turn, 1);

prompt.value = "quit";
await submit();
adventureReceipt = JSON.parse(receipt.textContent);
assert.equal(adventureReceipt.control, "quit");

prompt.value = "hello";
await submit();
assert.equal(JSON.parse(receipt.textContent).schema, "SOL56-RECEIPT/1");

const normalHelloReceipt = JSON.parse(receipt.textContent);
const normalQuitHelloMessages = transcript.children.slice(-4).map(
  (row) => row.children[1].textContent
);

// Replay the same ordered inputs while controlling which digest completes first.
for (const completionOrder of [[0, 1], [1, 0]]) {
  prompt.value = "adventure";
  await submit();
  const pendingDigests = [];
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: {
      subtle: {
        digest(algorithm, data) {
          const bytes = Buffer.from(data);
          return new Promise((resolve, reject) => {
            pendingDigests.push({
              input: bytes.toString("utf8"),
              release: () => webcrypto.subtle.digest(algorithm, bytes).then(resolve, reject)
            });
          });
        }
      }
    }
  });

  try {
    prompt.value = "quit";
    const quitting = submit();
    assert.equal(prompt.placeholder, "ADVENTURE >",
      "QUIT must not change adventure state before hashing succeeds");

    prompt.value = "hello";
    const greeting = submit();
    assert.deepEqual(pendingDigests.map((item) => item.input), ["quit", "hello"]);
    const submissions = [quitting, greeting];
    for (const index of completionOrder) {
      await pendingDigests[index].release();
      if (index === 0 && completionOrder[0] === 0) {
        await quitting;
        assert.equal(receipt.textContent, "",
          "a superseded QUIT digest must not replace the receipt");
      }
    }
    await Promise.all(submissions);

    assert.deepEqual(JSON.parse(receipt.textContent), normalHelloReceipt);
    assert.deepEqual(transcript.children.slice(-4).map(
      (row) => row.children[1].textContent
    ), normalQuitHelloMessages);
  } finally {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  }
}

// Exercise all six hash-selected lines, reset and exit in the actual handler.
const send = async (raw) => {
  prompt.value = raw;
  await submit();
  return JSON.parse(receipt.textContent);
};
// Mock playback at the actual submit boundary, not just the pure dialogue.
let spoken = 0, stopped = 0;
globalThis.AudioContext = class {
  state = "running";
  destination = {};
  createBuffer(_channels, length) {
    return { getChannelData: () => new Float32Array(length) };
  }
  createBufferSource() {
    return { connect() {}, start() { spoken++; }, stop() { stopped++; } };
  }
};
const doctorStart = await send("DR. SOLAR");
assert.equal(doctorStart.schema, "SOL56-DOCTOR/2");
assert.equal(doctorStart.response_id, "DR_INTRO");
assert.match(transcript.className, /doctor-terminal/);
assert.equal((await send("ELIZA")).response_id, "DR_ELIZA");
const cheese = await send("I like cheese");
assert.equal(cheese.state.topic, "cheese");
assert.equal(cheese.schema, "SOL56-DOCTOR/2");
const moreCheese = await send("we like cheese");
assert.notEqual(cheese.response_id, moreCheese.response_id);
assert.equal(moreCheese.state.topic, "cheese");
assert.equal((await send("mute")).state.muted, true);
assert.equal((await send("unmute")).state.muted, false);
const beforeFarewell = spoken;
assert.equal((await send("quit")).state, null);
assert.equal(spoken, beforeFarewell + 1, "enabled farewell must play");
await send("dr solar");
await send("mute");
const beforeMutedFarewell = spoken;
await send("quit");
assert.equal(spoken, beforeMutedFarewell, "muted farewell must not play");
assert(stopped > 0);
delete globalThis.AudioContext;
Object.defineProperty(globalThis, "crypto", { value: {}, configurable: true });
try {
  const fallback = await send("dr solar");
  assert.equal(fallback.input_sha256, null);
  assert.equal(fallback.input_digest_algorithm, "fnv1a32");
  assert.match(fallback.input_digest, /^[0-9a-f]{8}$/);
  await send("quit");
} finally {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}
assert.equal(doctorStart.input_digest_algorithm, "sha256");
assert.equal(doctorStart.input_digest, doctorStart.input_sha256);
assert.equal(transcript.className, "transcript");
assert.deepEqual(await send("hello"), normalHelloReceipt);
const hip1 = await send("hip");
const hip2 = await send("hip");
assert.equal(hip1.schema, "SOL56-CONVERSATION/1");
assert.equal(hip1.topic, "chant");
assert.notEqual(hip1.response_id, hip2.response_id);
assert.deepEqual(hip2.previous_state, hip1.state);
assert.equal(hip2.control, "reply");
assert.equal(hip2.base_rule_id, engine.infer("hip").ruleId);
assert(!Object.hasOwn(hip2,"rule_id"));
const resetChat = await send("  SOL 5.6! ");
assert.equal(resetChat.schema, "SOL56-CONVERSATION/1");
assert.equal(resetChat.control, "reset");
assert.deepEqual(resetChat.previous_state, hip2.state);
assert.deepEqual(resetChat.state, {topic:null,recent:[]});
assert.equal(resetChat.response_id, "SOL56_HIDING");
assert.equal(resetChat.input_sha256, createHash("sha256").update("  SOL 5.6! ").digest("hex"));
const afterReset = await send("hip");
assert.deepEqual(afterReset.previous_state, resetChat.state);
assert.equal(afterReset.response_id, hip1.response_id);
// A rejected reset hash must not clear state.
Object.defineProperty(globalThis, "crypto", {
  configurable:true, value:{subtle:{digest:async()=>{throw Error("Reset digest unavailable");}}}
});
try {
  prompt.value = "SOL 5.6";
  await submit();
  assert.equal(receipt.textContent,"");
} finally {
  Object.defineProperty(globalThis, "crypto", {value:webcrypto,configurable:true});
}
const afterFailedReset = await send("hip");
assert.deepEqual(afterFailedReset.previous_state,afterReset.state);
assert.notEqual(afterFailedReset.response_id,afterReset.response_id);
const naturalCat = await send("I like my cat");
assert.equal(naturalCat.schema,"SOL56-CONVERSATION/1");
assert.equal(naturalCat.language.subject,"nl_cat");
assert.equal(naturalCat.language.intent,"preference");
assert.match(transcript.children.at(-1).children[1].textContent,/^You like the cat\./);
const naturalAck = await send("ok");
assert.equal(naturalAck.language.intent,"ack");
assert.equal(naturalAck.state.topic,"nl_cat");
const naturalRef = await send("I don't like it");
assert.equal(naturalRef.language.reference,"context");
assert.equal(naturalRef.language.polarity,"negative");
assert.deepEqual(naturalRef.previous_state,naturalAck.state);
await send("dr solar");
const doctorCat = await send("I like my cat");
assert.equal(doctorCat.schema,"SOL56-DOCTOR/2");
assert.equal(doctorCat.language.subject,"nl_cat");
assert.equal((await send("what about it")).language.reference,"context");
await send("quit");
const afterDoctor = await send("which one");
assert.deepEqual(afterDoctor.previous_state,naturalRef.state);
assert.equal(afterDoctor.language.subject,"nl_cat");
const quota = await send("Claude Code");
assert.equal(quota.topic, "claude_code");
assert.equal(transcript.children.at(-1).children[1].textContent, "Sorry, you're out of usage.");
assert.match(transcript.children.at(-1).className, /usage-warning/);
await send("adventure");
assert.equal((await send("dr solar")).schema, "SOL56-ADVENTURE/1");
await send("quit");
await send("4o");
assert.equal((await send("dr solar")).schema, "SOL56-CAMEO/1");
await send("SOL 5.6");

for (const person of cameoDeck.personalities) {
  let state = null;
  const inputs = [person.id, "line 2", "line 3", "hello", "line 1", "line 6", "line 7"];
  for (let index = 0; index <= 6; index++) {
    const input = inputs[index];
    const result = await send(input);
    assert.equal(result.schema, "SOL56-CAMEO/1");
    assert.equal(result.input_sha256, createHash("sha256").update(input).digest("hex"));
    assert.equal(result.personality, person.role);
    assert.deepEqual(result.previous_state, state);
    assert.equal(result.control, index === 0 ? "activate" : "advance");
    assert.equal(result.response_id, person.responses[index % 6]);
    state = { personality: person.id, next: (index + 1) % 6 };
    assert.deepEqual(result.state, state);
    assert.equal(transcript.children.at(-1).children[0].textContent, person.role);
    assert.equal(transcript.children.at(-1).children[1].textContent,
      responses.responses[result.response_id]);
    assert.equal(prompt.placeholder, person.role + " >");
  }
  const beforeBlank = receipt.textContent;
  await send("  ");
  assert.equal(receipt.textContent, beforeBlank);
  const reset = await send(person.id);
  assert.equal(reset.response_id, person.responses[0]);
  for (const input of ["hello", "hello", "  HÉLLO!  ", "hello"]) {
    assert.equal((await send(input)).response_id, person.responses[3],
      "repeated prompts must keep the same response in the real submit handler");
  }
  const exit = await send("SOL 5.6");
  assert.equal(exit.control, "exit");
  assert.equal(exit.state, null);
  assert.equal(exit.response_id, "SOL56_HIDING");
  assert.equal(prompt.placeholder, "Ask something regrettable...");
  assert.deepEqual(await send("hello"), normalHelloReceipt);
}

await send("4o");
assert.equal((await send("4.1")).response_id, "CAMEO_41_01");
assert.equal((await send("adventure")).response_id, "CAMEO_41_02");
await send("SOL 5.6");
await send("adventure");
assert.equal((await send("4o")).schema, "SOL56-ADVENTURE/1");
await send("quit");
assert.equal((await send("hello")).schema, "SOL56-RECEIPT/1");

// Delayed digests cannot reorder transcript rows or overwrite newer receipts.
for (const order of [[0, 1, 2, 3], [3, 2, 1, 0]]) {
  const pending = [];
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { subtle: { digest(algorithm, data) {
      const bytes = Buffer.from(data);
      return new Promise((resolve, reject) => {
        pending.push(() => webcrypto.subtle.digest(algorithm, bytes).then(resolve, reject));
      });
    } } }
  });
  try {
    const start = transcript.children.length;
    const inputs = ["hello", "4o", "hello", "SOL 5.6"];
    const submissions = inputs.map((input) => { prompt.value = input; return submit(); });
    assert.equal(pending.length, 4);
    assert.equal(transcript.children.length, start, "unhashed turns must not be applied");
    assert.equal(receipt.textContent, "", "pending turns must not display an old receipt");
    for (const index of order) {
      await pending[index]();
    }
    await Promise.all(submissions);
    const rows = transcript.children.slice(start);
    assert.deepEqual(rows.filter((_, i) => i % 2 === 0).map(r => r.children[1].textContent), inputs);
    assert.deepEqual(rows.filter((_, i) => i % 2 === 1).map(r => r.children[0].textContent),
      ["SOLAR-56", "4o (CAMEO)", "4o (CAMEO)", "SOLAR-56"]);
    const last = JSON.parse(receipt.textContent);
    assert.equal(last.control, "exit");
    assert.deepEqual(last.previous_state, { personality: "4o", next: 4 });
    assert.equal(last.state, null);
  } finally {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  }
}

// Failed hashing cannot apply a turn, change modes, or retain an old receipt.
for (const scenario of [
  { setup: [], input: "hello", probe: "hello", schema: "SOL56-RECEIPT/1" },
  { setup: [], input: "4o", probe: "hello", schema: "SOL56-RECEIPT/1" },
  { setup: ["4o"], input: "hello", probe: "hello", schema: "SOL56-CAMEO/1" },
  { setup: ["4o"], input: "4.1", probe: "hello", schema: "SOL56-CAMEO/1" },
  { setup: ["4o"], input: "SOL 5.6", probe: "hello", schema: "SOL56-CAMEO/1" },
  { setup: [], input: "adventure", probe: "hello", schema: "SOL56-RECEIPT/1" },
  { setup: ["adventure"], input: "north", probe: "look", schema: "SOL56-ADVENTURE/1" },
  { setup: ["adventure"], input: "quit", probe: "look", schema: "SOL56-ADVENTURE/1" }
]) {
  await send("hello");
  for (const input of scenario.setup) await send(input);
  const start = transcript.children.length;
  const placeholder = prompt.placeholder;
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { subtle: { digest: async () => { throw new Error("Digest unavailable"); } } }
  });
  try {
    prompt.value = scenario.input;
    await submit();
    assert.equal(transcript.children.length, start + 1);
    assert.equal(transcript.children.at(-1).children[1].textContent,
      "INFERENCE FAILURE: Digest unavailable");
    assert.equal(prompt.placeholder, placeholder);
    assert.equal(receipt.textContent, "");
  } finally {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  }
  const probe = await send(scenario.probe);
  assert.equal(probe.schema, scenario.schema);
  if (scenario.schema === "SOL56-CAMEO/1") {
    assert.deepEqual(probe.previous_state, { personality: "4o", next: 1 });
    await send("SOL 5.6");
  } else if (scenario.schema === "SOL56-ADVENTURE/1") {
    assert.equal(probe.room, "cubicle");
    assert.equal(probe.turn, 1);
    await send("quit");
  }
}

for (const setup of [[], ["4o"], ["adventure"]]) {
  for (const failFirst of [true, false]) {
    for (const input of setup) await send(input);
    const pending = [];
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: { subtle: { digest(algorithm, data) {
        const bytes = Buffer.from(data);
        return new Promise((resolve, reject) => pending.push({
          release: () => webcrypto.subtle.digest(algorithm, bytes).then(resolve, reject),
          fail: () => reject(new Error("Superseded digest failure"))
        }));
      } } }
    });
    try {
      const start = transcript.children.length;
      prompt.value = setup[0] === "adventure" ? "quit" : "4.1";
      const older = submit();
      prompt.value = "hello";
      const newer = submit();
      if (failFirst) pending[0].fail();
      await pending[1].release();
      if (!failFirst) pending[0].fail();
      await Promise.all([older, newer]);
      assert.equal(transcript.children.length, start + 2,
        "superseded failures must not append errors or apply turns");
      const result = JSON.parse(receipt.textContent);
      assert.equal(result.input_sha256 ?? result.command_sha256,
        createHash("sha256").update("hello").digest("hex"));
      assert.equal(result.schema, setup.length === 0 ? "SOL56-RECEIPT/1"
        : setup[0] === "4o" ? "SOL56-CAMEO/1" : "SOL56-ADVENTURE/1");
    } finally {
      Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
    }
    if (setup.length) await send(setup[0] === "4o" ? "SOL 5.6" : "quit");
  }
}

for (const order of [[0, 1], [1, 0]]) {
  const pending = [];
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { subtle: { digest(algorithm, data) {
      return new Promise((resolve, reject) => pending.push({
        release: () => webcrypto.subtle.digest(algorithm, data).then(resolve, reject),
        fail: () => reject(new Error("Latest digest failure"))
      }));
    } } }
  });
  try {
    const start = transcript.children.length;
    prompt.value = "4o";
    const older = submit();
    prompt.value = "SOL 5.6";
    const newer = submit();
    for (const index of order) {
      if (index === 0) await pending[index].release();
      else pending[index].fail();
    }
    await Promise.all([older, newer]);
    assert.equal(receipt.textContent, "", "a failed latest turn must not leave an old receipt");
    assert.equal(transcript.children.length, start + 3);
    assert.equal(transcript.children.at(-1).children[1].textContent,
      "INFERENCE FAILURE: Latest digest failure");
    assert.equal(prompt.placeholder, "4o (CAMEO) >", "a failed exit must not change mode");
  } finally {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  }
  await send("SOL 5.6");
}
await elements.get("#self-test").listeners.get("click")();
assert.match(transcript.children.at(-1).children[1].textContent, /SELF-TEST PASS/);

function reverseKeys(value) {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(reverseKeys);
  return Object.fromEntries(Object.entries(value).reverse().map(
    ([key, item]) => [key, reverseKeys(item)]
  ));
}
globalThis.fetch = async (path) => ({
  ok: true,
  json: async () => reverseKeys(await loadJson(path))
});
await elements.get("#self-test").listeners.get("click")();
assert.match(transcript.children.at(-1).children[1].textContent, /SELF-TEST PASS/,
  "fixture key insertion order must not affect transition equality");

for (const change of [
  (value) => { value.responseId = "WRONG"; },
  (value) => { value.state.next = 99; },
  (value) => { value.state = null; },
  (value) => { value.extra = true; }
]) {
  globalThis.fetch = async (path) => ({
    ok: true,
    json: async () => {
      const fixture = await loadJson(path);
      if (path.endsWith("cameo-vectors.json")) change(fixture.vectors[3].expected);
      return fixture;
    }
  });
  await elements.get("#self-test").listeners.get("click")();
  assert.match(transcript.children.at(-1).children[1].textContent, /SELF-TEST FAIL/);
}

for (const failure of ["http", "network", "json"]) {
  const fallback = await bootApp(async (path) => {
    if (!path.endsWith("cameos.json")) return fetchJson(path);
    if (failure === "http") return { ok: false, status: 404 };
    if (failure === "network") throw new Error("Network unavailable");
    return { ok: true, json: async () => { throw new SyntaxError("Invalid JSON"); } };
  });
  const fallbackSend = async (raw) => {
    fallback.get("#prompt").value = raw;
    await fallback.get("#prompt-form").listeners.get("submit")({ preventDefault() {} });
    return JSON.parse(fallback.get("#receipt").textContent);
  };
  for (const raw of ["hello", "4o", "4.1"]) {
    const result = await fallbackSend(raw);
    assert.equal(result.schema, "SOL56-RECEIPT/1", failure);
    assert.equal(result.response_id, engine.infer(raw).responseId, failure);
  }
  assert.equal((await fallbackSend("adventure")).schema, "SOL56-ADVENTURE/1", failure);
  assert.equal((await fallbackSend("quit")).control, "quit", failure);
  await fallback.get("#self-test").listeners.get("click")();
  const message = fallback.get("#transcript").children.at(-1).children[1].textContent;
  assert.match(message, /SELF-TEST PASS: 65/);
  assert.match(message, /Cameo checks skipped/);
}

console.log(`PASS: ${vectors.length} JavaScript vectors, ${cameoVectors.length} cameo vectors, replay, raw-input receipts, blank submissions and delayed receipts`);
