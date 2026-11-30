#!/usr/bin/env python3
"""Independent SOLAR-56 corpus and deterministic-selection verifier."""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_json(relative: str) -> dict:
    with (ROOT / relative).open("r", encoding="utf-8") as handle:
        return json.load(handle)


def canonicalize(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", str(value)).lower()
    without_marks = "".join(
        char for char in decomposed if not unicodedata.category(char).startswith("M")
    )
    cleaned = re.sub(r"[^a-z0-9]+", " ", without_marks)
    return re.sub(r"\s+", " ", cleaned).strip()


def fnv1a32(value: str) -> int:
    digest = 0x811C9DC5
    for byte in value.encode("ascii"):
        digest ^= byte
        digest = (digest * 0x01000193) & 0xFFFFFFFF
    return digest


def matches(text: str, rule: dict) -> bool:
    exact = rule.get("exact", [])
    if exact and text not in exact:
        return False

    if not all(phrase in text for phrase in rule.get("all", [])):
        return False

    any_terms = rule.get("any", [])
    if any_terms and not any(phrase in text for phrase in any_terms):
        return False

    if any(phrase in text for phrase in rule.get("none", [])):
        return False

    return True


def select(text: str, corpus: dict) -> tuple[str, str]:
    normalized = canonicalize(text)

    for rule in corpus["rules"]:
        if matches(normalized, rule):
            return rule["id"], rule["response"]

    fallbacks = corpus["fallbacks"]
    index = fnv1a32(normalized) % len(fallbacks)
    return "SOL56-RULE-FALLBACK-FNV1A32", fallbacks[index]


def fail(message: str) -> None:
    print("FAIL:", message, file=sys.stderr)
    raise SystemExit(1)


def verify_cameos(responses: dict) -> int:
    deck = load_json("data/cameos.json")
    fixture = load_json("tests/cameo-vectors.json")
    if deck["schema"] != 1 or fixture["schema"] != 1:
        fail("unexpected cameo schema")
    people = deck["personalities"]
    if [p["id"] for p in people] != ["4o", "4.1"]:
        fail("unexpected cameo personalities")
    ids = [rid for p in people for rid in p["responses"]]
    triggers = [t for p in people for t in p["triggers"]]
    if (any(len(p["responses"]) != 6 for p in people)
            or len(set(ids)) != 12
            or any(rid not in responses or not rid.startswith("CAMEO_") for rid in ids)
            or len(triggers) != len(set(triggers))
            or any(canonicalize(t) != t for t in triggers)
            or "sol 5 6" in triggers):
        fail("invalid cameo deck")

    def transition(before: dict | None, raw: str) -> dict | None:
        if not raw.strip():
            return None
        command = canonicalize(raw)
        if before is not None and command == "sol 5 6":
            return dict(state=None, control="exit", responseId="SOL56_HIDING",
                        role="SOLAR-56")
        for person in people:
            if command in person["triggers"]:
                index, control = 0, "activate"
                break
        else:
            if before is None:
                return None
            person = next(p for p in people if p["id"] == before["personality"])
            index = fnv1a32(command) % len(person["responses"])
            control = "advance"
        return dict(state=dict(personality=person["id"],
                               next=(index + 1) % len(person["responses"])),
                    control=control, responseId=person["responses"][index],
                    role=person["role"])

    seen = set()
    covered = set()
    for vector in fixture["vectors"]:
        if vector["id"] in seen:
            fail("duplicate cameo vector")
        seen.add(vector["id"])
        actual = transition(vector["before"], vector["input"])
        if actual != vector["expected"] or actual != transition(vector["before"], vector["input"]):
            fail(f"{vector['id']}: cameo transition mismatch")
        if actual is not None:
            covered.add(actual["responseId"])
    if not set(ids).issubset(covered):
        fail("missing cameo response coverage")
    for person in people:
        for index in range(len(person["responses"])):
            before = dict(personality=person["id"], next=index)
            for raw in ["hello", "  HÉLLO!  "]:
                actual = transition(before, raw)
                if actual["responseId"] != person["responses"][3]:
                    fail("cameo selection depends on dialogue index")
    return len(seen)


def main() -> None:
    corpus = load_json("data/rules.json")
    responses = load_json("data/responses.json")["responses"]
    vectors = load_json("tests/vectors.json")["vectors"]
    corporate_prompts = load_json("data/corporate-prompts.json")["prompts"]
    error_codes = load_json("data/error-codes.json")["errors"]

    if corpus.get("schema") != 1:
        fail("rules schema must be 1")

    if not corpus.get("rules"):
        fail("rule corpus is empty")

    if not corpus.get("fallbacks"):
        fail("fallback corpus is empty")

    rule_ids = [rule["id"] for rule in corpus["rules"]]
    if len(rule_ids) != len(set(rule_ids)):
        fail("duplicate rule id")

    for rule in corpus["rules"]:
        if rule["response"] not in responses:
            fail(f"{rule['id']} references missing response {rule['response']}")

    for response_id in corpus["fallbacks"]:
        if response_id not in responses:
            fail(f"fallback references missing response {response_id}")

    seen_vector_ids: set[str] = set()
    for vector in vectors:
        if vector["id"] in seen_vector_ids:
            fail(f"duplicate vector id {vector['id']}")
        seen_vector_ids.add(vector["id"])

        if "normalized_input" in vector:
            normalized = canonicalize(vector["input"])
            if normalized != vector["normalized_input"]:
                fail(f"{vector['id']}: unexpected normalized input {normalized!r}")

        rule_id, response_id = select(vector["input"], corpus)
        if response_id != vector["response_id"]:
            fail(
                f"{vector['id']}: expected {vector['response_id']}, "
                f"got {response_id} via {rule_id}"
            )

        second = select(vector["input"], corpus)
        if second != (rule_id, response_id):
            fail(f"{vector['id']}: repeated inference changed result")

    if len(corporate_prompts) != 10:
        fail(f"corporate prompt deck must contain 10 prompts, got {len(corporate_prompts)}")

    corporate_response_ids: set[str] = set()
    for item in corporate_prompts:
        if item["response_id"] in corporate_response_ids:
            fail(f"corporate prompt deck reuses response {item['response_id']}")
        corporate_response_ids.add(item["response_id"])

        rule_id, response_id = select(item["prompt"], corpus)
        if response_id != item["response_id"]:
            fail(
                f"{item['id']}: expected {item['response_id']}, "
                f"got {response_id} via {rule_id}"
            )
        if not response_id.startswith("CORP_"):
            fail(f"{item['id']}: non-corporate response {response_id}")

    if len(error_codes) != 12:
        fail(f"error diagnostic deck must contain 12 codes, got {len(error_codes)}")

    error_response_ids: set[str] = set()
    for item in error_codes:
        if item["response_id"] in error_response_ids:
            fail(f"error diagnostic deck reuses response {item['response_id']}")
        error_response_ids.add(item["response_id"])

        rule_id, response_id = select(item["prompt"], corpus)
        if response_id != item["response_id"]:
            fail(
                f"{item['id']}: expected {item['response_id']}, "
                f"got {response_id} via {rule_id}"
            )
        if not response_id.startswith("ERROR_"):
            fail(f"{item['id']}: non-error response {response_id}")

    cameo_count = verify_cameos(responses)
    print(
        "PASS:",
        f"{len(corpus['rules'])} rules,",
        f"{len(responses)} responses,",
        f"{len(vectors)} vectors,",
        f"{cameo_count} cameo transition vectors,",
        f"{len(corporate_prompts)} corporate prompts,",
        f"{len(error_codes)} error codes,",
        "deterministic replay confirmed",
    )


if __name__ == "__main__":
    main()
