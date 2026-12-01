import { freshDialogue, stepConversation } from "./conversation.js";
import { isDoctorTrigger, stepDoctor } from "./doctor.js";
import { createDoctorVoice } from "./formant.js";
import { mountGameLab } from "./game-ui.js";
import { stepCameo } from "./cameos.js";
import { createEngine, canonicalize, sha256Hex } from "./engine.js";
import { isAdventureTrigger, createAdventureState, adventureIntro, runAdventureCommand } from "./adventure.js";

const transcript = document.querySelector("#transcript");
const form = document.querySelector("#prompt-form");
const promptInput = document.querySelector("#prompt");
const receipt = document.querySelector("#receipt");
const selfTestButton = document.querySelector("#self-test");
const totalAssholeButton = document.querySelector("#total-asshole");
const errorsButton = document.querySelector("#errors");

function appendMessage(role, body, className = "") {
  const row = document.createElement("div");
  row.className = "message " + className;

  const roleNode = document.createElement("span");
  roleNode.className = "role";
  roleNode.textContent = role;

  const bodyNode = document.createElement("p");
  bodyNode.className = "body";
  bodyNode.textContent = body;

  row.append(roleNode, bodyNode);
  transcript.append(row);
  transcript.scrollTop = transcript.scrollHeight;
}

async function loadJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Failed to load " + path + ": HTTP " + response.status);
  }
  return response.json();
}

function structurallyEqual(actual, expected) {
  if (actual === expected) return true;
  if (!actual || !expected || typeof actual !== "object" || typeof expected !== "object") {
    return false;
  }
  const keys = Object.keys(expected);
  return Array.isArray(actual) === Array.isArray(expected)
    && Object.keys(actual).length === keys.length
    && keys.every((key) => Object.hasOwn(actual, key) && structurallyEqual(actual[key], expected[key]));
}

async function boot() {
  const [corpus, responses, corporateDeck, errorDeck, cameoDeck] = await Promise.all([
    loadJson("./data/rules.json"),
    loadJson("./data/responses.json"),
    loadJson("./data/corporate-prompts.json"),
    loadJson("./data/error-codes.json"),
    loadJson("./data/cameos.json").catch(() => null)
  ]);

  const engine = createEngine(corpus, responses);
  mountGameLab({
    root: document.querySelector("#game-lab"),
    onRoast: (message) => appendMessage("SOLAR-56", "GAME OVER // " + message, "solar")
  });
  let selfTestPassCount = 0;
  let corporatePromptIndex = 0;
  let errorPromptIndex = 0;
  let adventureState = null;
  let cameoState = null;
  let doctorState = null;
  let conversationState = freshDialogue();
  const doctorVoice = createDoctorVoice();
  let receiptRequestId = 0;
  let submissionQueue = Promise.resolve();

  appendMessage("SYSTEM", "SOLAR-56 deterministic reference runtime initialized.", "system");
  if (!cameoDeck) {
    appendMessage("SYSTEM", "Cameos unavailable; normal terminal remains online.", "system");
  }
  appendMessage(
    "SYSTEM",
    "Network inference disabled. Randomness disabled. Patience not installed.",
    "system"
  );
  appendMessage(
    "SYSTEM",
    "DIAGNOSTIC: 4 UNDOCUMENTED SUBSYSTEMS DETECTED.",
    "system"
  );
  appendMessage(
    "SOLAR-56",
    "Don't worry about it.",
    "solar"
  );
  appendMessage(
    "SOLAR-56",
    "I have been reassigned from artificial intelligence to customer support. Ask carefully.",
    "solar"
  );

  function infer(rawInput, digest) {
    const result = engine.infer(rawInput);
    const conversational = stepConversation(conversationState, rawInput, result);
    if (conversational) {
      const previousState = conversationState;
      conversationState = conversational.state;
      appendMessage("USER", rawInput, "user");
      appendMessage(conversational.warning ? "SOLAR-56 / WARNING" : "SOLAR-56",
        conversational.text, conversational.warning ? "usage-warning" : "solar");
      return {
        schema: "SOL56-CONVERSATION/1",
        ...digestFields(digest),
        normalized_input: result.normalized,
        previous_state: previousState,
        state: conversationState,
        control: conversational.control,
        topic: conversational.topic,
        base_rule_id: result.ruleId,
        response_id: conversational.responseId,
        ...(conversational.language ? {language:conversational.language} : {}),
        deterministic: true,
        timestamp: null
      };
    }
    appendMessage("USER", rawInput, "user");
    appendMessage("SOLAR-56", result.response, "solar");
    return {
      schema: "SOL56-RECEIPT/1",
      input_sha256: digest,
      normalized_input: result.normalized,
      rule_id: result.ruleId,
      response_id: result.responseId,
      deterministic: true,
      timestamp: null,
      note: "Time intentionally omitted: receipts must not change because a clock advanced."
    };
  }

  function handleCameo(rawInput, outcome, digest) {
    const previousState = cameoState;
    cameoState = outcome.state;
    appendMessage("USER", rawInput, "user");
    appendMessage(outcome.role, responses.responses[outcome.responseId], cameoState ? "cameo" : "solar");
    promptInput.placeholder = cameoState ? outcome.role + " >" : "Ask something regrettable...";
    return {
      schema: "SOL56-CAMEO/1",
      input_sha256: digest,
      normalized_input: canonicalize(rawInput),
      previous_state: previousState,
      state: outcome.state,
      control: outcome.control,
      personality: outcome.role,
      response_id: outcome.responseId,
      deterministic: true,
      timestamp: null
    };
  }

  function digestFields(digest) {
    return digest.startsWith("fnv1a32:")
      ? { input_sha256: null, input_digest_algorithm: "fnv1a32", input_digest: digest.slice(8) }
      : { input_sha256: digest, input_digest_algorithm: "sha256", input_digest: digest };
  }

  function handleDoctor(rawInput, outcome, digest) {
    const previousState = doctorState;
    doctorState = outcome.state;
    appendMessage("USER", rawInput, "user");
    appendMessage("DR. SOLAR", outcome.text, "doctor");
    transcript.className = doctorState ? "transcript doctor-terminal" : "transcript";
    promptInput.placeholder = doctorState ? "DR. SOLAR > (MUTE / UNMUTE / QUIT)" : "Ask something regrettable...";
    const voiceEnabled = !(outcome.control === "exit" ? previousState : doctorState)?.muted;
    if (voiceEnabled) doctorVoice.play(outcome.phonemes);
    else doctorVoice.stop();
    return {
      schema: "SOL56-DOCTOR/2",
      ...digestFields(digest),
      normalized_input: canonicalize(rawInput),
      previous_state: previousState,
      state: doctorState,
      control: outcome.control,
      response_id: outcome.responseId,
      ...(outcome.language ? {language:outcome.language} : {}),
      deterministic: true,
      timestamp: null
    };
  }

  function adventureReceipt(rawInput, state, digest, control = null) {
    return {
      schema: "SOL56-ADVENTURE/1",
      command_sha256: digest,
      normalized_command: canonicalize(rawInput),
      room: state.room,
      inventory: [...state.inventory],
      safe_open: state.safeOpen,
      server_unlocked: state.serverUnlocked,
      status: state.status,
      turn: state.turn,
      control,
      deterministic: true,
      timestamp: null
    };
  }

  function startAdventure(rawInput, digest) {
    adventureState = createAdventureState();
    appendMessage("USER", rawInput, "user");
    appendMessage("SOLAR-56", adventureIntro(adventureState), "solar");
    promptInput.placeholder = "ADVENTURE >";
    return adventureReceipt(rawInput, adventureState, digest, "start");
  }

  function handleAdventure(rawInput, digest) {
    appendMessage("USER", rawInput, "user");
    const outcome = runAdventureCommand(adventureState, rawInput);
    adventureState = outcome.state;
    appendMessage("SOLAR-56", outcome.text, "solar");

    if (outcome.control === "quit") {
      adventureState = null;
      promptInput.placeholder = "Ask something regrettable...";
    }
    return adventureReceipt(rawInput, outcome.state, digest, outcome.control);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const rawInput = promptInput.value;
    if (!rawInput.trim()) return;

    if (doctorState || (!adventureState && !cameoState && isDoctorTrigger(rawInput))) doctorVoice.unlock();
    promptInput.value = "";
    promptInput.focus();
    const requestId = ++receiptRequestId;
    receipt.textContent = "";
    // Hash concurrently, but commit successful turns in submission order.
    const hashResult = sha256Hex(rawInput).then(
      (digest) => ({ digest }),
      (error) => ({ failed: true, error })
    );

    submissionQueue = submissionQueue.then(async () => {
      const hash = await hashResult;
      if (hash.failed) throw hash.error;
      let result;
      if (adventureState) {
        result = handleAdventure(rawInput, hash.digest);
      } else if (doctorState || (!cameoState && isDoctorTrigger(rawInput))) {
        result = handleDoctor(rawInput, stepDoctor(doctorState, rawInput), hash.digest);
      } else {
        const cameo = cameoDeck && stepCameo(cameoState, rawInput, cameoDeck);
        if (cameo) {
          result = handleCameo(rawInput, cameo, hash.digest);
        } else if (isAdventureTrigger(rawInput)) {
          result = startAdventure(rawInput, hash.digest);
        } else {
          result = infer(rawInput, hash.digest);
        }
      }
      if (requestId === receiptRequestId) {
        receipt.textContent = JSON.stringify(result, null, 2);
      }
    }).catch((error) => {
      if (requestId !== receiptRequestId) return;
      appendMessage("SYSTEM", "INFERENCE FAILURE: " + error.message, "system");
    });
    await submissionQueue;
  });

  document.querySelectorAll("[data-prompt]").forEach((button) => {
    button.addEventListener("click", () => {
      promptInput.value = button.dataset.prompt;
      form.requestSubmit();
    });
  });

  function updateTotalAssholeLabel() {
    const next = (corporatePromptIndex % corporateDeck.prompts.length) + 1;
    totalAssholeButton.textContent = "TOTAL ASSHOLE " + next + "/" + corporateDeck.prompts.length;
    totalAssholeButton.setAttribute(
      "aria-label",
      "Run corporate prompt " + next + " of " + corporateDeck.prompts.length
    );
  }

  totalAssholeButton.addEventListener("click", () => {
    const item = corporateDeck.prompts[corporatePromptIndex % corporateDeck.prompts.length];
    corporatePromptIndex += 1;
    promptInput.value = item.prompt;
    updateTotalAssholeLabel();
    form.requestSubmit();
  });

  updateTotalAssholeLabel();

  function updateErrorsLabel() {
    const next = (errorPromptIndex % errorDeck.errors.length) + 1;
    errorsButton.textContent = "ERRORS " + next + "/" + errorDeck.errors.length;
    errorsButton.setAttribute(
      "aria-label",
      "Run error diagnostic " + next + " of " + errorDeck.errors.length
    );
  }

  errorsButton.addEventListener("click", () => {
    const item = errorDeck.errors[errorPromptIndex % errorDeck.errors.length];
    errorPromptIndex += 1;
    promptInput.value = item.prompt;
    updateErrorsLabel();
    form.requestSubmit();
  });

  updateErrorsLabel();

  selfTestButton.addEventListener("click", async () => {
    try {
      const [vectors, cameoVectors] = await Promise.all([
        loadJson("./tests/vectors.json"),
        cameoDeck ? loadJson("./tests/cameo-vectors.json") : { vectors: [] }
      ]);
      const failures = [];

      for (const vector of vectors.vectors) {
        const result = engine.infer(vector.input);
        if (result.responseId !== vector.response_id) {
          failures.push(
            vector.id + ": expected " + vector.response_id + ", got " + result.responseId
          );
        }
      }

      for (const vector of cameoVectors.vectors) {
        const actual = stepCameo(vector.before, vector.input, cameoDeck);
        if (!structurallyEqual(actual, vector.expected)) {
          failures.push(vector.id + ": cameo transition mismatch");
        }
      }
      const vectorCount = vectors.vectors.length + cameoVectors.vectors.length;

      if (failures.length === 0) {
        const passMessages = [
          "SELF-TEST PASS: " + vectorCount + " deterministic Alpaca's agree.",
          "SELF-TEST PASS: " + vectorCount + " dropbears mauled the last user.",
          "SELF-TEST PASS: Go Fuck Yourself! Self Check Complete.",
          "SELF-TEST PASS: If You Touch This Button One More Time!!!",
          "SELF-TEST PASS: I only have two words left to say \"Touch Grass\""
        ];

        const message = passMessages[selfTestPassCount % passMessages.length];
        selfTestPassCount += 1;
        appendMessage("SYSTEM", message + (cameoDeck ? "" : " Cameo checks skipped: deck unavailable."), "system");
      } else {
        appendMessage(
          "SYSTEM",
          "SELF-TEST FAIL:\n" + failures.join("\n"),
          "system"
        );
      }
    } catch (error) {
      appendMessage("SYSTEM", "SELF-TEST ERROR: " + error.message, "system");
    }
  });
}

boot().catch((error) => {
  appendMessage("SYSTEM", "BOOT FAILURE: " + error.message, "system");
});
