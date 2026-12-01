#!/usr/bin/env python3
"""Generate the real classifier in COBOL; optionally cross-link its C output.

This is a candidate build path, not proof of browser parity or reproducibility.
Only normalized ASCII input is part of the COBOL ABI.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))
from verify import canonicalize, select  # independent reference

LIMIT = 16384


def literal(value: str) -> str:
    if not re.fullmatch(r"[A-Za-z0-9 _-]+", value) or len(value) > 128:
        raise ValueError(f"Unsupported COBOL literal: {value!r}")
    return '"' + value + '"'


def generate(corpus: dict) -> str:
    if corpus["schema"] != 1 or not corpus["fallbacks"]:
        raise ValueError("Unsupported corpus")
    rules = corpus["rules"]
    phrases = sorted({p for r in rules for key in ("all", "any", "none")
                      for p in r.get(key, [])})
    indexes = {p: f"hit-{i + 1}" for i, p in enumerate(phrases)}
    out = [
        "identification division.", "program-id. solar56-classifier.",
        "data division.", "working-storage section.",
        f"01 input-text pic x({LIMIT}).",
        "01 input-length binary-long unsigned.",
        "01 posn binary-long unsigned.",
        "01 digest pic 9(18) comp-3.",
        "01 left-byte binary-long unsigned.",
        "01 right-byte binary-long unsigned.",
        "01 xor-byte binary-long unsigned.",
        "01 bit-weight binary-long unsigned.",
    ]
    out += [f"01 {name} binary-long unsigned." for name in indexes.values()]
    out += ["procedure division.", "    accept input-text",
            "    move 0 to input-length",
            "    if input-text not = spaces",
            "        compute input-length = function length(function trim(input-text trailing))"]
    for p, name in indexes.items():
        out += [f"        move 0 to {name}",
                "        inspect input-text(1:input-length)",
                f"            tallying {name} for all {literal(p)}"]
    out += ["    end-if"]
    for rule in rules:
        groups = []
        exact = rule.get("exact", [])
        if exact:
            groups.append(["input-text = " + literal(p) for p in exact])
        groups += [[f"{indexes[p]} > 0"] for p in rule.get("all", [])]
        if rule.get("any"):
            groups.append([f"{indexes[p]} > 0" for p in rule["any"]])
        groups += [[f"{indexes[p]} = 0"] for p in rule.get("none", [])]
        if not groups:
            raise ValueError("Unconditional rule would shadow subsequent rules")
        # Only wrap at logical operators, never inside a quoted phrase.
        out.append("    if")
        for index, group in enumerate(groups):
            prefix = "        " if index == 0 else "        and "
            if len(group) == 1:
                out.append(prefix + group[0])
            else:
                out.append(prefix + "(" + group[0])
                out.extend("            or " + term for term in group[1:-1])
                out.append("            or " + group[-1] + ")")
        out += [f"        display {literal(rule['id'])} \"|\"",
                f"            {literal(rule['response'])}",
                "        stop run", "    end-if"]
    # FNV-1a over normalized ASCII: explicitly XOR the low byte using integer
    # arithmetic, then multiply modulo 2^32. No C helper implements selection.
    out += [
        "    move 2166136261 to digest",
        "    perform varying posn from 1 by 1 until posn > input-length",
        "        compute left-byte = function mod(digest, 256)",
        "        compute right-byte = function ord(input-text(posn:1)) - 1",
        "        move 0 to xor-byte",
        "        move 1 to bit-weight",
        "        perform 8 times",
        "            if function mod(left-byte, 2) not = function mod(right-byte, 2)",
        "                add bit-weight to xor-byte",
        "            end-if",
        "            compute left-byte = function integer(left-byte / 2)",
        "            compute right-byte = function integer(right-byte / 2)",
        "            multiply 2 by bit-weight",
        "        end-perform",
        "        compute digest = digest - function mod(digest, 256) + xor-byte",
        "        compute digest = function mod(digest * 16777619, 4294967296)",
        "    end-perform",
        f"    evaluate function mod(digest, {len(corpus['fallbacks'])})",
    ]
    for i, response in enumerate(corpus["fallbacks"]):
        out += [f"        when {i}", '            display "SOL56-RULE-FALLBACK-FNV1A32|"',
                f"                {literal(response)}"]
    out += ["    end-evaluate", "    stop run."]
    return "\n".join(out) + "\n"


def run(args, cwd):
    return subprocess.run(args, cwd=cwd, check=True, text=True,
                          capture_output=True, timeout=120).stdout


def cases(corpus):
    vectors = json.loads((ROOT / "tests/vectors.json").read_text())["vectors"]
    result = []
    for vector in vectors:
        expected = select(vector["input"], corpus)
        if expected[1] != vector["response_id"]:
            raise AssertionError(vector["id"])
        result.append({"input": canonicalize(vector["input"]), "expected": "|".join(expected)})
    for raw in ["", "r", "strawberry r", "strawberry r x", "x" * LIMIT,
                "x" * (LIMIT - 5) + "react"] + [f"unmatched {i}" for i in range(64)]:
        result.append({"input": canonicalize(raw), "expected": "|".join(select(raw, corpus))})
    return result


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--native", action="store_true", help="Compile and run native parity")
    parser.add_argument("--wasm", action="store_true", help="Cross-link and run Node Wasm parity")
    parser.add_argument("--cobc", default="cobc")
    parser.add_argument("--cobc-version", default="3.2")
    parser.add_argument("--emcc", default="emcc")
    parser.add_argument("--emcc-version", help="Exact expected Emscripten version")
    parser.add_argument("--include", action="append", default=[], type=Path)
    parser.add_argument("--archive", action="append", default=[], type=Path,
                        help="Target-built static archive, in link order; libcob and dependencies")
    args = parser.parse_args()
    if args.wasm and not (args.emcc_version and args.include and args.archive):
        parser.error("--wasm requires --emcc-version, --include and --archive")
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    corpus = json.loads((ROOT / "data/rules.json").read_text())
    source = out / "classifier.cob"
    source.write_text(generate(corpus), encoding="ascii")
    fixture = out / "parity.json"
    fixture.write_text(json.dumps(cases(corpus), indent=2) + "\n")
    if not (args.native or args.wasm):
        print("Generated COBOL and parity fixture; no compilation claimed.")
        return
    cob_version = run([args.cobc, "-V"], out)
    if not re.search(r"\b" + re.escape(args.cobc_version) + r"(?![.\d])", cob_version.splitlines()[0]):
        raise RuntimeError("Unexpected cobc version: " + cob_version)
    run([args.cobc, "-x", "-free", "-o", "classifier-native", "classifier.cob"], out)
    for case in json.loads(fixture.read_text()):
        actual = subprocess.run([str(out / "classifier-native")], input=case["input"] + "\n",
                                cwd=out, text=True, capture_output=True, check=True,
                                timeout=10).stdout.strip()
        if actual != case["expected"]:
            raise AssertionError(f"Native parity mismatch: {case['expected']} != {actual}")
    print("Native classifier parity passed.")
    if not args.wasm:
        return
    em_version = run([args.emcc, "--version"], out)
    if not re.search(r"\b" + re.escape(args.emcc_version) + r"(?![.\d])", em_version.splitlines()[0]):
        raise RuntimeError("Unexpected emcc version: " + em_version)
    archives = [p.resolve(strict=True) for p in args.archive]
    includes = [p.resolve(strict=True) for p in args.include]
    run([args.cobc, "-C", "-x", "-free", "-o", "classifier.c", "classifier.cob"], out)
    run([args.emcc, "classifier.c", *["-I" + str(p) for p in includes],
         *[str(p) for p in archives], "-O2", "-sMODULARIZE=1", "-sEXPORT_ES6=1",
         "-sENVIRONMENT=web,node", "-sINVOKE_RUN=0", "-sFORCE_FILESYSTEM=1",
         "-sEXIT_RUNTIME=0", "-sEXPORTED_RUNTIME_METHODS=callMain",
         "-o", "classifier.mjs"], out)
    print(run(["node", str(ROOT / "wasm/verify-classifier.mjs"),
               str(out / "classifier.mjs"), str(fixture)], out), end="")
    evidence = {"cobc": cob_version, "emcc": em_version,
                "archives": [{"name": p.name, "sha256": sha(p)} for p in archives],
                "artifacts": {p: sha(out / p) for p in
                              ["classifier.cob", "classifier.c", "classifier.mjs", "classifier.wasm", "parity.json"]},
                "node_parity": True, "browser_parity": False, "reproducible_build": False}
    (out / "candidate-evidence.json").write_text(json.dumps(evidence, indent=2) + "\n")
    print("Candidate only. Browser parity and independently repeated build still required.")


if __name__ == "__main__":
    main()
