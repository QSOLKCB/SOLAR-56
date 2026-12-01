# DR. SOLAR — Unlicensed psychiatry

Type `dr solar` or `doctor solar` in the normal terminal. The console becomes DOS-blue.
This is a fictional comedy persona, not medical advice. Type `mute`, `unmute`, or `quit`
(`exit` and `SOL 5.6` also exit). The active adventure or cameo keeps ownership until
its normal exit command. DR. SOLAR keeps ownership until its own exit.

Every dialogue line has an original hand-transcribed phoneme sequence. The 16 kHz mono
integer PCM synthesizer uses fixed formant oscillators, glottal pulses, fixed envelopes,
and deterministic LFSR excitation for consonants. It uses no recordings, speech API,
network request, or random source. Voice intelligibility is intentionally retro and
approximate. PCM is deterministic; device resampling/playback is not part of the receipt.
Audio is best effort and only unlocked on a user submission. Text remains authoritative.

`SOL56-DOCTOR/2` receipts record raw input digest, normalized input, prior and next topic, recent reply IDs and mute
state, control and response ID. Existing inference, cameo and adventure schemas remain
unchanged. Repeated inputs with identical state give identical output. No clocks.

The farewell is voiced when the preceding state had voice enabled; a muted exit remains
silent. Receipts explicitly identify the digest algorithm: `input_digest_algorithm`
is `sha256` or `fnv1a32`, `input_digest` is the corresponding hexadecimal value,
and `input_sha256` is null when Web Crypto is unavailable. Other receipt schemas
are unchanged.

Version 2 adds bounded topic memory and the last three reply IDs. Activation resets
both; mute/unmute preserve them. Control replies retain their fixed IDs. Reply
selection hashes canonical input, skips recent IDs when possible, and otherwise
chooses the least recently used candidate in the topic pool. Single-line fixed
topics may repeat. All new dialogue is voiced with authored phonemes; JH and ZH
extend the original synthesizer inventory. No raw user text is retained in state.

Callers of the exported `stepDoctor` may supply a legacy v0.8 active state
`{muted: boolean}`. It is migrated to a fresh topic/recent history preserving
mute, without mutating the supplied snapshot. This applies to replies and
controls; an explicit activation still starts a new unmuted session.

Natural-language replies also carry an optional `language` semantic frame and
compose authored phoneme fragments in the same order as the displayed text.
See [NATURAL-HOSTILITY-001](NATURAL_HOSTILITY.md). The fixed-line deck remains
available; mute and mode controls are unchanged.
