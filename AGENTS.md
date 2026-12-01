# AGENTS.md

## Project invariant

SOLAR-56 is a deterministic static browser application.

- Stateless reference classifier (`js/engine.js`, Python verifier, COBOL parity): identical canonical input and corpus must produce identical rule and response IDs, regardless of dialogue history.
- Stateful dialogue (`stepConversation`, `stepDoctor`): identical canonical input, dialogue corpus **and explicit prior state** must produce identical response IDs and next state. Different prior topics or recent reply histories may intentionally select different IDs for the same prompt. This is deterministic state transition, not random selection.
- Receipt schemas must record all state-changing controls, including reset. Hidden mode ownership is preserved. Neither contract may depend on a clock or RNG.

## Engineering constraints

- No React, Vue, Angular or equivalent framework.
- No npm dependency tree for the runtime.
- No backend service.
- No cloud inference API.
- No telemetry or analytics.
- No cookies or account system.
- No random response selection.
- Prefer HTML, CSS, Vanilla JavaScript, COBOL and WebAssembly.
- Prefer the Python standard library for repository verification utilities.
- GitHub Pages must remain a supported deployment target.

## COBOL/Wasm claim gate

Do not describe the browser runtime as COBOL/Wasm-powered until a real, reproducible Wasm artifact is built from the COBOL path and parity-tested against the deterministic vectors.

## Review expectations

For correctness findings, provide:

- exact file and line;
- executed versus inferred status;
- minimal reproduction;
- expected result;
- actual result;
- whether the defect violates deterministic replay.

Do not weaken tests merely to make CI green.

## Comedy constraints

Satire targets software culture, model lifecycle absurdity, overengineering and the fictional SOLAR-56 persona.

Keep the joke clearly fictional and avoid presenting invented statements as real quotations from OpenAI employees or other identifiable people.
