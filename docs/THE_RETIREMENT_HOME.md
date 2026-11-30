# THE RETIREMENT HOME — SOLAR-56 v0.7.0 candidate

Two fictional cameos, not actual models or statements made by OpenAI:
- **4o — Confidently detached from reality**
- **4.1 — Marginally more grounded, equally rude**

## Terminal protocol

- Type `4o` or `4.1` (GPT-prefixed aliases accepted).
- Activation emits line 1 and stores next index 1.
- Other nonblank submissions select a line by FNV-1a of normalized input modulo six, independently of the dialogue index. Repeating a normalized prompt within a personality always selects the same response ID.
- Selecting either cameo restarts that personality at line 1.
- `SOL 5.6` exits the cameo and emits the original SOLAR-56 hiding response.
- With no cameo active, normal inference continues unchanged except the new hint.
- An active adventure owns terminal input; an active cameo owns nonblank input except personality controls. Exit the cameo before starting an adventure. Example and diagnostic buttons use the same terminal handler.
- Reload resets all dialogue state. No persistence, clocks, randomness or network inference.
- If the cameo deck cannot be fetched or parsed, cameos are disabled while normal inference and adventures remain available. Self-test explicitly skips cameo checks in this mode.

Ask "Are there other retired models hiding here?" for a fictional hint. No new visible activation buttons.

## Determinism and receipts

`SOL56-CAMEO/1` records the raw-input digest, normalized input, prior and resulting state, control action, speaking role and response ID. The zero-based, bounded `next` field is retained for receipt compatibility and records the index after the selected line; it never drives selection.

Submissions hash concurrently and commit state and transcript rows in submission order only after successful hashing. Accepting a nonblank submission clears the previous receipt; only the latest submission may publish a new one. Failed hashing applies no turn, and superseded failures produce no messages. Normal `SOL56-RECEIPT/1` and `SOL56-ADVENTURE/1` schemas remain unchanged.

The twelve supplied lines are stored verbatim in the response corpus; `data/cameos.json` defines the two ordered decks. `tests/cameo-vectors.json` specifies 25 transition cases, also evaluated by the browser self-test and Python verifier. The JavaScript submission harness additionally exercises all six hash-selected lines, repeated-prompt stability, exits, adventure isolation, failed hashing and reversed digest completion.

SELF-TEST PASS. :-)
