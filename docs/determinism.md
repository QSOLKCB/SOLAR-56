# Determinism contract

SOLAR-56 treats determinism as a public interface, not a marketing adjective.

## Canonicalization

Input is transformed by the following ordered operations:

1. Unicode NFKD decomposition.
2. Lowercase conversion.
3. Removal of combining marks.
4. Replacement of non-ASCII alphanumeric runs with one space.
5. Trimming.
6. Collapse of repeated whitespace.

The resulting string is the normalized input.

## Selection

Rules are ordered. Each rule can define:

- `exact`: normalized strings that must match exactly;
- `all`: every listed phrase must occur;
- `any`: at least one listed phrase must occur;
- `none`: no listed phrase may occur.

The first matching rule wins.

If no rule matches, FNV-1a 32-bit is computed over the normalized ASCII input and reduced modulo the number of fallback response IDs.

There is no random number generator.

## Receipts

The browser displays:

- receipt schema;
- SHA-256 of the raw input;
- normalized input;
- selected rule ID;
- selected response ID;
- deterministic flag.

The receipt intentionally contains no wall-clock time.

Cameos use a separate `SOL56-CAMEO/1` receipt. Activation selects the first line; other prompts use FNV-1a of normalized input modulo the active personality's response count. Selection never depends on the dialogue index. The receipt records the prior and resulting state, response ID, role and control action.

Submissions hash concurrently, then commit state and transcript rows in submission order after successful hashing. A new nonblank submission clears the old receipt, and only the newest submission may publish a digest-backed receipt. Failed hashing leaves dialogue state unchanged; superseded failures are silent. Normal inference and adventure schemas remain unchanged.

## Independent verification

`tests/verify.py` independently implements canonicalization, ordered rule matching and fallback selection using only the Python standard library.

It validates:

- schema presence;
- unique rule IDs;
- referential integrity between rules and responses;
- fallback integrity;
- published input/response vectors;
- repeated-inference stability.

The browser SELF-TEST executes the published inference and cameo transition vectors against the JavaScript runtime without changing live dialogue state. The Python verifier independently evaluates the cameo vectors.
