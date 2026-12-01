# ARTIFICIAL HOSTILITY — dialogue contract

The original JSON rule engine and all published vectors remain unchanged. The
browser dispatch layer adds SOL56-CONVERSATION/1 for ordinary unmatched prompts,
plus precise overrides for hi/hey, "what are you inferring", and Claude Code.
Claude Code emits a fictional usage warning; no external account is queried.
Other matched legacy rules, game/adventure/cameo ownership and unavailable-cameo
fallbacks are unchanged. SOL 5.6 in the ordinary terminal resets chat state.
Conversation state remains in memory across hidden mode visits, never persisted.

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
