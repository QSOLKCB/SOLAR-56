# NATURAL-HOSTILITY-001 — Natural Language Abuse

A small deterministic symbolic grammar sits above the existing topic decks.
It is not a general-purpose parser, trained model, semantic embedding or factual
question-answering system. The stateless reference classifier and COBOL parity
vectors are unchanged.

## Pipeline

Canonical ASCII input -> bounded lexical contraction expansion -> ordered grammar
-> finite subject resolution -> semantic frame -> authored clause + personality
ending -> deterministic response ID and next state.

The grammar recognizes acknowledgements, gratitude, apologies, laughter,
dismissals, first/second-person preferences, opinion questions, help requests,
subject questions, condition statements/questions, simple mood statements and
referential follow-ups. It accepts selected contractions and common spellings,
including both negative question orders (is not it working / is it not working).
The lexical limits apply to canonical characters and tokens, not discarded raw
padding; the browser's input-field limit remains a separate UI constraint.
Unknown constructions fall through to the existing topic decks; unknown
referents in supported pronoun constructions request clarification.

The subject vocabulary is finite. Topic IDs share existing names where sensible;
new subjects use nl_ IDs. Acknowledgements preserve the previous topic, and
pronouns resolve against that topic only. No arbitrary user text is retained
or reflected in generated responses; all displayed fragments are authored.
No external factual claims are derived from the grammar. Explicit Doctor safety
and persona-specific routes, normal classifier precedence, hidden controls,
cameos, adventure and the Claude Code warning keep their ownership.

Both personalities compose text from a grammatical lead and one of four
deterministic endings. The Doctor uses authored phoneme fragments joined in the
same order as the text and the existing integer PCM engine. No external TTS.
This is approximate English speech, not arbitrary text pronunciation.

The state stays topic + last three response IDs (plus Doctor mute). The
existing picker avoids recently used eligible IDs. IDs include personality,
intent, subject, person, predicate, polarity and variant; they identify the
actual composed reply, not merely its broad category.

## Receipts

SOL56-CONVERSATION/1 and SOL56-DOCTOR/2 retain their existing fields and
state shape. Natural-language replies add an optional language object:
intent, subject, reference (none/explicit/context/unresolved), polarity,
person and predicate. Null means the slot was not used. For social
acknowledgements the frame has no subject but the state retains the prior
topic. Existing routes omit language. Replay uses canonical input, corpus
and prior state; no clock, RNG or retained input history.

## Verification

node tests/natural.test.mjs checks token boundaries, contraction expansion,
grammar, negation, unknown references, canonical-equivalent padded input,
deterministic replay, minimum speech coverage, distinct text/phoneme/PCM variants,
exact paired composition fixtures,
mode controls and legacy precedence. The browser-submit suite exercises the
actual receipt path. The independent stateless verifier remains unchanged.
Physical audio intelligibility and actual COBOL/Wasm execution are separate
acceptance gates.
