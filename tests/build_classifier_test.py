#!/usr/bin/env python3
"""Regression checks for the candidate build harness, without compiler dependencies."""
import json
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "wasm"))
import build_classifier as b


class BuildContract(unittest.TestCase):
    def test_corpus_generation(self):
        corpus = json.loads((ROOT / "data/rules.json").read_text())
        source = b.generate(corpus)
        self.assertEqual(source, b.generate(corpus))
        for rule in corpus["rules"]:
            self.assertIn(b.literal(rule["response"]), source)
            for term in rule.get("exact", []):
                self.assertIn(b.literal(term), source)
        self.assertTrue(all(line.count('"') % 2 == 0 for line in source.splitlines()))
        self.assertEqual(b.literal("RESPONSE_ID"), '"RESPONSE_ID"')
        for invalid in ['bad"quote', "bad\nline", "bad;command"]:
            with self.assertRaises(ValueError):
                b.literal(invalid)
        self.assertGreater(len(b.cases(corpus)), 100)

    def test_versions(self):
        for version in ["3.2", "3.2.0", "3.2.0.0"]:
            self.assertTrue(b.version_matches("cobc (GnuCOBOL) " + version, "3.2", prefix=True))
        for version in ["3.20", "13.2", "3.1.2"]:
            self.assertFalse(b.version_matches("cobc " + version, "3.2", prefix=True))
        self.assertTrue(b.version_matches("emcc 3.1.64", "3.1.64"))
        self.assertFalse(b.version_matches("emcc 3.1.64.1", "3.1.64"))

    def test_single_use_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "candidate"
            def reserve(_):
                try:
                    b.reserve_output(out)
                    return True
                except FileExistsError:
                    return False
            with ThreadPoolExecutor(max_workers=8) as pool:
                self.assertEqual(sum(pool.map(reserve, range(8))), 1)
            evidence = out / "candidate-evidence.json"
            evidence.write_text("previous evidence")
            with self.assertRaises(FileExistsError):
                b.reserve_output(out)
            self.assertEqual(evidence.read_text(), "previous evidence")
            failed = Path(tmp) / "failed"
            with patch.object(sys, "argv", ["build_classifier.py", "--out", str(failed), "--native"]), patch.object(b, "trusted_executable", side_effect=FileNotFoundError("compiler absent")):
                with self.assertRaises(FileNotFoundError):
                    b.main()
            self.assertFalse((failed / "candidate-evidence.json").exists())
            with self.assertRaises(FileExistsError):
                b.reserve_output(failed)

    def test_exact_output(self):
        b.check_native_output("RULE|RESPONSE\n", "RULE|RESPONSE")
        for bad in [" RULE|RESPONSE\n", "RULE|RESPONSE \n", "RULE|RESPONSE\n\n", "RULE|RESPONSE"]:
            with self.assertRaises(AssertionError):
                b.check_native_output(bad, "RULE|RESPONSE")

    def test_argument_vector(self):
        with tempfile.TemporaryDirectory() as tmp:
            executable = b.trusted_executable(sys.executable)
            value = "literal ; $(echo NOT_EXECUTED) & spaces"
            self.assertEqual(b.run([executable, "-c", "import sys; print(sys.argv[1])", value], Path(tmp)), value + "\n")


if __name__ == "__main__":
    unittest.main()
