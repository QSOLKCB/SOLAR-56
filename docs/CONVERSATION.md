# ARTIFICIAL HOSTILITY — dialogue contract

The original JSON rule engine and all published vectors remain unchanged. The
browser dispatch layer adds SOL56-CONVERSATION/1 for ordinary unmatched prompts,
plus precise overrides for hi/hey, "what are you inferring", and Claude Code.
Claude Code emits a fictional usage warning; no external account is queried.
Other matched legacy rules, game/adventure/cameo ownership and unavailable-cameo
fallbacks are unchanged. SOL 5.6 in the ordinary terminal resets chat state and
emits a `SOL56-CONVERSATION/1` receipt with `control: "reset"`, the previous state,
a fresh next state, null topic and the original SOL56_HIDING response. If a cameo
or Doctor owns that input, it is their exit control instead and ordinary chat
state is unchanged. Conversation state remains in memory across hidden mode
visits, never persisted.

Both personalities use topic and last three reply IDs, not unbounded counters or
input history. Selection begins at FNV-1a(canonical input) modulo pool size and
scans cyclically for the first ID outside recent history. If exhausted, the
least recently used ID wins. Four distinct eligible IDs guarantee no repeat
within three replies; smaller pools cannot promise that. Explicit fixed controls
and single-response topics may repeat. Receipts record prior and next state;
DR. SOLAR uses SOL56-DOCTOR/2 because its state changed. Speech is still local PCM.

The supplied Python experiments inspired topic classification and bounded
anti-repeat rotation, but were not vendored: they use different normalization,
turn-dependent selection and (in SOLAR-56) an unbounded seen dictionary.
The browser implementation preserves the existing normalizer and raw digest
contract. The existing COBOL parity gate remains scoped to the stateless
reference classifier, not the conversation overlay.

Tests replay representative owner inputs, verify topic routing and repeat
behavior, and exercise speech coverage and the actual submit handler.

## Receipt contract

`SOL56-CONVERSATION/1` fields:

- `schema`: schema identifier.
- `input_digest_algorithm`, `input_digest`, `input_sha256`: raw-input digest
  algorithm and hex value; the SHA-256 field is null for FNV-1a fallback.
- `normalized_input`: canonical input.
- `previous_state`, `state`: explicit prior and resulting topic/recent-ID snapshots.
- `control`: reply or reset.
- `topic`: selected dialogue topic, null on reset.
- `base_rule_id`: provenance of the stateless reference rule (not the selector of the conversational reply).
- `response_id`: actual displayed reply ID.
- `deterministic`: true; `timestamp`: null.

Unlike `SOL56-RECEIPT/1`, this schema has no `rule_id` field: the conversational
selector is a state transition, not a legacy rule. Replay uses canonical input,
corpus and prior state; varying prior state may intentionally vary the reply ID.

## NATURAL-HOSTILITY-001 extension

The optional `language` receipt field identifies a symbolic semantic frame on
natural-language replies only. Existing state and control fields are unchanged.
See [Natural Language Abuse](NATURAL_HOSTILITY.md) for grammar, precedence and
compositional text/phoneme contracts.
