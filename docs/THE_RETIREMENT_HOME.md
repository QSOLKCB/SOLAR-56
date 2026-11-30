# THE RETIREMENT HOME — SOLAR-56 v0.7.0 candidate

Two fictional cameos, not actual models or statements made by OpenAI:
- **4o — Confidently detached from reality**
- **4.1 — Marginally more grounded, equally rude**

## Terminal protocol

- Type `4o` or `4.1` (GPT-prefixed aliases accepted).
- Activation emits line 1 and stores next index 1.
- Every nonblank submission emits the next line, then advances modulo six.
- Selecting either cameo restarts that personality at line 1.
- `SOL 5.6` exits the cameo and emits the original SOLAR-56 hiding response.
- With no cameo active, normal inference continues unchanged except the new hint.
- An active adventure owns terminal input; an active cameo owns nonblank input except personality controls. Exit the cameo before starting an adventure. Example and diagnostic buttons use the same terminal handler.
- Reload resets all dialogue state. No persistence, clocks, randomness or network inference.

Ask "Are there other retired models hiding here?" for a fictional hint. No new visible activation buttons.

## Determinism and receipts

`SOL56-CAMEO/1` records the raw-input digest, normalized input, prior and resulting state, control action, speaking role and response ID. Next-line indices are zero-based and bounded. State and transcript rows advance synchronously before digest completion; a stale digest cannot replace the latest receipt. Normal `SOL56-RECEIPT/1` and `SOL56-ADVENTURE/1` remain unchanged.

The twelve supplied lines are stored verbatim in the response corpus; `data/cameos.json` defines the two ordered decks. `tests/cameo-vectors.json` specifies 25 transition cases, also evaluated by the browser self-test and Python verifier. The JavaScript submission harness additionally exercises complete cycles, exits, adventure isolation and reversed digest completion.

SELF-TEST PASS. :-)
