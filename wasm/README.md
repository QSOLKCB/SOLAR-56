# COBOL/Wasm candidate

No verified WebAssembly artifact is shipped. The browser still executes the JavaScript
reference runtime. The original `cobol/solar56.cob` remains the historical bootstrap.

`build_classifier.py` generates a complete standalone COBOL classifier from the ordered
JSON corpus: exact/all/any/none, first-match selection, and integer FNV-1a fallback.
The boundary is **already canonicalized ASCII**, at most 16,384 characters, passed on
one line of standard input; stdout is exactly `rule-id|response-id`. Raw Unicode
normalization stays with the reference host. No generated C is handwritten.

Generate source and an independent fixture:

    uv run python wasm/build_classifier.py --out /tmp/solar56-build

Run native parity with an installed GnuCOBOL 3.2 (specify the exact version reported by
your installation if different):

    uv run python wasm/build_classifier.py --out /tmp/solar56-native --native

Candidate cross-link (requires a locally provisioned Emscripten toolchain and
**target-built** static GnuCOBOL runtime and dependency archives, not host libraries):

    uv run python wasm/build_classifier.py --out /tmp/solar56-wasm --wasm \
      --cobc-version 3.2 --emcc-version 3.1.64 \
      --include /path/to/target/include \
      --archive /path/to/target/lib/libcob.a \
      --archive /path/to/target/lib/libgmp.a

Additional runtime dependencies may be required; pass their target archives in link
order and include directories explicitly. The example is a toolchain candidate, not
a tested lockfile. No automatic package downloads, containers or external execution.
GnuCOBOL translates the classifier into C, Emscripten links it against the target
runtime, and a Node harness exercises the actual Wasm executable against independently
derived expectations, including boundary and fallback cases. Candidate evidence records
versions and archive/artifact hashes only after the tests pass.

Remaining claim gates: provision and pin the complete target toolchain with source and
licence receipts; run native and Wasm parity; repeat clean builds and compare hashes;
test browser execution and local-only loading; independently review the artifact and
runtime redistribution obligations. No browser integration or Wasm-powered claim
until those gates pass. Do not commit generated binaries prematurely.

Each invocation requires a **nonexistent output directory**. Atomic directory creation
rejects reused or concurrent output paths (including unsuccessful previous builds);
use a fresh path for each run. Existing evidence is never overwritten, and new
evidence is published by rename only after successful parity. Use trusted local
compiler binaries/scripts, PATH and target libraries; these are explicit operator
inputs, not sandboxed untrusted programs. Subprocesses use argument vectors and
`shell=False`; do not shell-quote these arguments. GnuCOBOL's default 3.2 version
selector accepts dotted patch suffixes; Emscripten's requested version is exact.
Full version banners are recorded, not a claim of a locked toolchain.
