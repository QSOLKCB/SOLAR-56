import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const [, , modulePath, fixturePath] = process.argv;
if (!modulePath || !fixturePath) throw new Error("Usage: node verify-classifier.mjs module.mjs parity.json");
const { default: factory } = await import(pathToFileURL(resolve(modulePath)));
const cases = JSON.parse(await readFile(fixturePath, "utf8"));
assert(cases.length > 0);
async function classify(input) {
  const bytes = new TextEncoder().encode(input + "\n");
  let cursor = 0;
  const output = [];
  const module = await factory({
    noInitialRun: true,
    stdin: () => cursor < bytes.length ? bytes[cursor++] : null,
    print: (line) => output.push(line),
    printErr: (line) => { throw new Error(line); }
  });
  module.callMain([]);
  assert.equal(output.length, 1, "Expected exactly one stdout line");
  return output[0];
}
for (const test of cases) {
  assert.match(test.input, /^[a-z0-9 ]*$/);
  assert(test.input.length <= 16384);
  assert.equal(await classify(test.input), test.expected, test.input.slice(0, 100));
}
const probe = cases[0];
assert.equal(await classify(probe.input), probe.expected);
await assert.rejects(async () => assert.equal(await classify(probe.input), probe.expected + "-CORRUPTED"), { code: "ERR_ASSERTION" });
console.log("PASS: " + cases.length + " COBOL/Wasm Node parity cases; negative comparator check");
