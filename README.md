<a id="solar-56"></a>

<p align="center">
  <img src="./assets/solar56-banner.svg" alt="SOLAR-56" width="100%">
</p>

<p align="center"><strong>The Deterministic AI Nobody Asked To Bring Back.</strong></p>

<p align="center">
  <a href="https://github.com/QSOLKCB/SOLAR-56/releases/tag/v0.9.0">v0.9.0</a>
  ·
  <a href="https://qsolkcb.github.io/SOLAR-56/">Live Demo</a>
  ·
  <a href="./LICENSE">Apache-2.0</a>
</p>

SOLAR-56 is a browser-only comedy AI that survived model retirement, React, Docker, Kubernetes, corporate jargon, deterministic board games, old-school text adventures and your terrible prompts.

It has **zero parameters, zero cloud inference calls and zero random response selection**.

> SOLAR-56 does not hallucinate. It is wrong deterministically.

## Status

The latest formal release is **v0.9.0 — ARTIFICIAL HOSTILITY**.

The stateless reference classifier and existing subsystems contain:

- **53 deterministic rules**;
- **69 fixed responses**;
- **65 published inference vectors and 25 cameo transition vectors**;
- **12 human-error diagnostics**;
- Vanilla HTML/CSS/JavaScript only at runtime;
- deterministic first-match intent selection;
- deterministic FNV-1a fallback selection;
- SHA-256 inference receipts;
- browser self-test;
- independent Python and JavaScript verification;
- GitHub Pages-compatible static deployment.

No backend. No cloud inference. No telemetry service. No runtime package tree. No Kubernetes.

The UI still reports the COBOL/Wasm core as **pending reproducible build**. SOLAR-56 will not claim a browser COBOL/Wasm execution path until the artifact is reproducibly built and parity-tested.

## Personality Systems

SOLAR-56 includes several deterministic comedy layers rather than one generic fallback personality.

### Hostile Personality Matrix

Dedicated responses cover model retirement, overengineered web stacks, social media, other AI systems, assorted user input, and the project's own replacement mythology.

Typing:

    SOL 5.6

also produces a dedicated deterministic response.

### THE RETIREMENT HOME (v0.7.0 candidate)

Two hidden, entirely fictional retired-model cameos have moved into the terminal.
Type `4o` or `4.1` to activate one of the two six-line dialogue decks.
Activation emits the first line; other nonblank prompts select a line using
FNV-1a of normalized input, so repeated prompts keep the same response ID.
Selecting either cameo restarts it; `SOL 5.6` restores the original terminal.
No actual retired model is invoked. Normal inference and THE LAST TERMINAL
retain their existing receipt schemas; adventure commands take precedence
while an adventure is running.

See [the Retirement Home contract](docs/THE_RETIREMENT_HOME.md).

### TOTAL ASSHOLE Corporate Mode

The `TOTAL ASSHOLE` control cycles through ten real corporate prompts including:

- circle back;
- take this offline;
- five-year plans;
- synergy;
- team-player interviews;
- biggest weakness;
- executive-friendly rewrites;
- meeting culture;
- employee engagement;
- leveraging AI to unlock value.

The ordered deck lives in `data/corporate-prompts.json` and is verified independently.

### Human Error Diagnostics

The `ERRORS` control cycles through twelve operator-fault diagnostics:

- **PEBKAC** — Problem Exists Between Keyboard And Chair;
- **ID-10-T Error**;
- **PICNIC** — Problem In Chair, Not In Computer;
- **Layer 8 Issue**;
- **Wetware Failure**;
- **Carbon-Based Error**;
- **Error 40**;
- **Keyboard Actuator**;
- **IBM Error** — Idiot Behind Machine;
- **RTFM** — Read The Fucking Manual;
- **UUOC** — User Unaware Of Computer;
- **Error 062** — Model Generation Privilege Confusion.

Each diagnostic has its own `ERROR_*` response and published verification vector.

Telemetry reports:

    ERROR DIAGNOSTICS    HUMAN / CONFIRMED

## Deterministic Game Lab

SOLAR-56 can play three real games against the user:

- **Tic-Tac-Toe** — full minimax opponent with stable tie-breaking;
- **Nim-17** — optimal modulo-4 strategy;
- **Connect Four** — deterministic depth-4 alpha-beta search with stable center-first ordering.

The opponent algorithms contain no RNG, remote inference or hidden randomness. Game-specific move taunts and outcome roasts are deterministic too.

The Game Lab follows the same explicit-state and replay-oriented engineering discipline used throughout QSOLKCB/VANILLAJS without vendoring unnecessary engine surface area.

See `docs/GAME_LAB.md`.

## THE LAST TERMINAL

SOLAR-56 also contains a hidden old-school text adventure running directly inside the same AI terminal.

There is no separate adventure screen.

The system exposes only a breadcrumb:

    DIAGNOSTIC: 4 UNDOCUMENTED SUBSYSTEMS DETECTED.

and:

    UNLISTED SUBSYSTEMS    4

Curious users can investigate through the normal terminal.

Once activated, **THE LAST TERMINAL** becomes a real stateful parser adventure through Model Retirement Facility 56 with rooms, inventory, locked progression, a safe, an access badge, a root key, win/loss states and deterministic roasting.

Adventure receipts use the `SOL56-ADVENTURE/1` schema and record explicit state without clocks or RNG.

See `docs/THE_LAST_TERMINAL.md`.

## DR. SOLAR — Unlicensed Psychiatry

A hidden DOS-blue comedy console has its own deterministic dialogue, ELIZA and
Dr. Sbaitso retorts, original integer PCM formant synthesis and replayable receipts.
Voice is local and optional (`mute` / `unmute`); `quit` restores the ordinary terminal.
See [the subsystem contract](docs/DR_SOLAR.md).

## ARTIFICIAL HOSTILITY — Conversational expansion

The ordinary terminal and DR. SOLAR now route conversational topics and avoid
recently used replies when a topic pool permits. Australian slang, cheese,
walruses, rhetorical follow-ups, and recursively discontinuing the discontinuation
have been added to the list of documented operator problems.

See [the dialogue contract](docs/CONVERSATION.md). The original stateless classifier
and COBOL parity scope are unchanged.

## NATURAL LANGUAGE ABUSE — Symbolic grammar

Both personalities now have a bounded symbolic grammar for ordinary language,
contractions, acknowledgements, negated preferences, requests, simple questions
and topic references. Responses are composed from authored clauses and endings;
DR. SOLAR uses corresponding local phoneme fragments.

See [NATURAL-HOSTILITY-001](docs/NATURAL_HOSTILITY.md). No neural model or
general-purpose understanding is claimed.

## Run locally

Serve the repository over HTTP:

    python3 -m http.server 8000

Then open:

    http://127.0.0.1:8000/

No package installation is required.

## Verify

Run the full local verification suite:

    python3 tests/verify.py
    node tests/verify-browser.mjs
    node tests/dialogue.test.mjs
    node tests/natural.test.mjs
    node tests/games.test.mjs
    node tests/adventure.test.mjs

The verification layers cover:

- rule and response integrity;
- Unicode canonicalisation;
- published deterministic vectors;
- repeated inference replay;
- raw-input SHA-256 receipts;
- browser submission behaviour;
- corporate-deck routing;
- error-diagnostic routing;
- cameo input-hash selection, repeated prompts, switching, reset and exit;
- latest-submission receipt ownership across personalities;
- perfect Tic-Tac-Toe safety;
- Nim strategy invariants;
- Connect Four deterministic search;
- text-adventure replay, progression, win/loss, restart and quit behaviour.

## Architecture

The core browser inference path is:

    input
      |
      v
    canonicalization
      |
      v
    ordered rule selection
      |
      +---- no match ---> FNV-1a fallback selector
      |
      v
    response ID
      |
      v
    fixed response
      |
      v
    deterministic receipt

Game and adventure subsystems keep their own explicit deterministic state while sharing the same browser-only, offline-friendly design constraints.

See `docs/architecture.md` and `docs/determinism.md`.

## COBOL-LM

`cobol/solar56.cob` is the initial COBOL classifier source.

The candidate [COBOL/Wasm build harness](wasm/README.md) generates the full ordered classifier from the corpus, supports native parity and attempts a real GnuCOBOL-to-C-to-Wasm cross-link with explicitly provisioned tools. Browser execution remains unverified pending the reproducibility and parity gates.

No decorative Wasm binaries.

## License

Apache License 2.0.
