import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Fake the Emscripten print callback, not a Wasm build. Prove the harness rejects
// extra whitespace and extra lines even when the nominal response is correct.
const dir = await mkdtemp(join(tmpdir(), "solar56-parity-"));
try {
  const fixture = join(dir, "fixture.json");
  const modulePath = join(dir, "fake.mjs");
  await writeFile(fixture, JSON.stringify([{input: "hi", expected: "RULE|RESPONSE"}]));
  const script = fileURLToPath(new URL("../wasm/verify-classifier.mjs", import.meta.url));
  for (const [lines, good] of [
    [["RULE|RESPONSE"], true],
    [[" RULE|RESPONSE"], false],
    [["RULE|RESPONSE "], false],
    [["RULE|RESPONSE", ""], false],
    [[], false]
  ]) {
    await writeFile(modulePath, "export default async ({print}) => ({callMain() { for (const line of " + JSON.stringify(lines) + ") print(line); }});");
    const result = spawnSync(process.execPath, [script, modulePath, fixture], {encoding: "utf8", timeout: 10000});
    assert.ifError(result.error);
    assert.equal(result.status === 0, good, result.stderr);
  }
} finally {
  await rm(dir, {recursive: true, force: true});
}
console.log("PASS: strict Wasm stdout callback contract (mock module)");
