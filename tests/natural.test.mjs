import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { canonicalize, createEngine } from "../js/engine.js";
import { createHash } from "node:crypto";
import { freshDialogue,stepConversation } from "../js/conversation.js";
import { stepDoctor } from "../js/doctor.js";
import { SAMPLE_RATE, synthesizeSpeech } from "../js/formant.js";
import { lexNatural,analyzeNatural,stepNatural } from "../js/natural.js";
const load=async path=>JSON.parse(await readFile(new URL("../"+path,import.meta.url),"utf8"));
const engine=createEngine(await load("data/rules.json"),await load("data/responses.json"));
const solar=(state,input)=>stepConversation(state,input,engine.infer(input));
assert.deepEqual(lexNatural("I’m fine"),["i","am","fine"]);
assert.deepEqual(lexNatural("I don't like my cat"),["i","do","not","like","my","cat"]);
assert.deepEqual(lexNatural("Youre fine"),["you","are","fine"]);
assert.equal(lexNatural("x".repeat(1025)),null);
assert.deepEqual(lexNatural(" ".repeat(4097)),[]);
assert.deepEqual(lexNatural("x".repeat(1024)),["x".repeat(1024)]);
assert.deepEqual(lexNatural("ok"+"!".repeat(4095)),["ok"]);
assert.equal(lexNatural("x ".repeat(65)),null);
assert.equal(analyzeNatural("okey dokey"),null);
assert.equal(analyzeNatural("I like catalogues"),null);
assert.equal(analyzeNatural("I like constructor"),null);
assert.equal(analyzeNatural("I like __proto__"),null);
assert.equal(analyzeNatural("I like my cat").subject,"nl_cat");
assert.equal(analyzeNatural("I don't like my cat").polarity,"negative");
assert.equal(analyzeNatural("what about it","nl_cat").subject,"nl_cat");
assert.equal(analyzeNatural("is it not working","nl_computer").polarity,"negative");
assert.equal(analyzeNatural("is it not working","nl_computer").subject,"nl_computer");
for (const raw of ["Isn't it working?", "Isn’t it working?", "isnt it working",
  "is not it working", "is it not working"]) {
  assert.deepEqual(analyzeNatural(raw,"nl_computer"),
    analyzeNatural("is it not working","nl_computer"),raw);
}
for (const raw of ["Aren't the requirements confusing?", "are not the requirements confusing",
  "are the requirements not confusing", "why aren't the requirements confusing?"]) {
  assert.deepEqual(analyzeNatural(raw),
    analyzeNatural("are the requirements not confusing"),raw);
}
assert.equal(analyzeNatural("isn't it working?").intent,"clarify");
assert.equal(analyzeNatural("is not it not working","nl_computer"),null);
assert.equal(analyzeNatural("is it working","nl_computer").polarity,"positive");

// Speech is a sequence of authored phonemes, not merely a nonzero tone.
// Bound the actual rendered duration relative to the words and reject
// empty/one-vowel/truncated output. Exact paired fixtures below additionally
// verify representative lead/suffix composition, independent of the picker.
function verifySpeech(turn) {
  const words=turn.text.match(/[A-Za-z0-9]+/g) ?? [];
  const phones=turn.phonemes.trim().split(/\s+/).filter(p=>p!==".");
  assert(words.length>=2,turn.text);
  assert(phones.length>=words.length,turn.text);
  const pcm=synthesizeSpeech(turn.phonemes);
  assert(pcm.length>=SAMPLE_RATE/2,turn.text);
  assert(pcm.length>=800*words.length,turn.text);
  assert(pcm.length<=SAMPLE_RATE*25,turn.text);
  assert(pcm.some(v=>v!==0),turn.text);
  return pcm;
}
assert.equal(analyzeNatural("what about it").intent,"clarify");
assert.equal(analyzeNatural("which one","__proto__").intent,"clarify");

const vectors=[
  ["ok","ack",null],["right","ack",null],["thanks","thanks",null],
  ["I’m sorry","apology",null],["lol","laugh",null],["whatever","dismiss",null],
  ["I like my cat","preference","nl_cat"],["I don't like it","preference","nl_cat"],
  ["do you like it","opinion","nl_cat"],["what about that","question","nl_cat"],
  ["right","ack",null],["which one","callback","nl_cat"],
  ["my computer is slow","condition","nl_computer"],["is it not working","condition_question","nl_computer"],
  ["can you help me with it","request","nl_computer"],["really","callback","nl_computer"],
  ["I feel bored","mood",null],["tell me about the walrus","request","walrus"],
  ["I prefer coffee","preference","nl_coffee"],["what about tea","question","nl_tea"]
];
function replay(personality) {
  let state=personality==="solar"?freshDialogue():stepDoctor(null,"dr solar").state;
  return vectors.map(([input,intent,subject])=>{
    const before=state;
    const run=personality==="solar"?solar:stepDoctor;
    const actual=run(state,input);
    assert(actual?.language,input);
    assert.equal(actual.language.intent,intent,input);
    assert.equal(actual.language.subject,subject,input);
    assert.deepEqual(run(before,input),actual,input);
    assert(Object.isFrozen(actual.state.recent));
    assert(actual.state.recent.length<=3);
    if (subject) assert.equal(actual.state.topic,subject);
    else assert.equal(actual.state.topic,before.topic);
    if (personality==="doctor") {
      const pcm=verifySpeech(actual);
      assert.deepEqual(synthesizeSpeech(actual.phonemes),pcm);
    }
    state=actual.state;
    return actual;
  });
}
for(const personality of ["solar","doctor"]) assert.deepEqual(replay(personality),replay(personality));
const start=freshDialogue();
// Raw padding is intentionally outside the semantic input contract.
for(const [run,initial] of [[solar,start],[stepDoctor,stepDoctor(null,"dr solar").state]]) {
  for(const state of [initial,run(initial,"I like my cat").state]) {
    for(const raw of ["ok"+"!".repeat(4095), " ".repeat(5000)+"ok",
      "O\u0301K"+"😀".repeat(3000), "I don't like my cat"+"!".repeat(5000)]) {
      const normalized=canonicalize(raw);
      assert.deepEqual(run(state,raw),run(state,normalized),raw.slice(0,30));
    }
  }
  const state=run(initial,"my computer is slow").state;
  const negative=run(state,"Isn't it working?");
  assert.equal(negative.language.intent,"condition_question");
  assert.equal(negative.language.subject,"nl_computer");
  assert.equal(negative.language.polarity,"negative");
  assert.match(negative.text,/^Is the computer not working\?/);
  if (run===stepDoctor) verifySpeech(negative);
}
const cat=solar(start,"I like my cat");
assert.match(cat.text,/^You like the cat\./);
const neg=solar(cat.state,"I don't like it");
assert.match(neg.text,/^You do not like the cat\./);
assert.equal(neg.language.reference,"context");
assert.match(solar(cat.state,"do you like it").text,/^Do I like the cat\?/);
const plural=solar(start,"the requirements are confusing");
assert.match(plural.text,/^You say the requirements are confusing\./);
const d=stepDoctor(stepDoctor(null,"dr solar").state,"I like my cat");
assert.equal(d.state.topic,"nl_cat");
assert.equal(stepDoctor(d.state,"mute").state.topic,"nl_cat");
assert.equal(stepDoctor(stepDoctor(d.state,"mute").state,"what about it").state.muted,true);
assert.equal(stepDoctor(d.state,"quit").state,null);
assert.equal(solar(cat.state,"SOL 5.6").state.topic,null);
assert.equal(solar(start,"what about it").language.intent,"clarify");
assert.equal(solar(start,"Claude Code").warning,true);
assert.equal(solar(start,"React"),null);
assert.equal(solar(start,"RTFM"),null);
assert.equal(solar(start,"Hello"),null);
assert.equal(stepDoctor(d.state,"my computer is hurt").state.topic,"body");
assert.equal(stepDoctor(d.state,"ELIZA").responseId,"DR_ELIZA");

// All social pools and all compositional variants exercise the actual PCM path.
const probes=["ok","thanks","sorry","lol","whatever","what about it",
 "I like cheese","I do not like cheese","you like cheese","do you like cheese",
 "what about cheese","help with cheese","cheese is slow","is cheese not working",
 "I am not bored"];
for(const input of probes) {
  let state=freshDialogue();
  const ids=new Set(), texts=new Set(), phonemes=new Set(), waveforms=new Set();
  for(let i=0;i<4;i++) {
    const turn=stepNatural(state,input,"doctor");
    assert(turn);
    ids.add(turn.responseId);
    texts.add(turn.text);
    phonemes.add(turn.phonemes);
    const pcm=verifySpeech(turn);
    // Compare deterministic PCM on the same host; no platform-specific
    // playback or linguistic intelligibility claim is implied.
    waveforms.add(createHash("sha256").update(new Uint8Array(pcm.buffer,pcm.byteOffset,pcm.byteLength)).digest("hex"));
    state=turn.state;
  }
  assert.equal(ids.size,4,input);
  assert.equal(texts.size,4,input);
  assert.equal(phonemes.size,4,input);
  assert.equal(waveforms.size,4,input);
}
// Independent golden text/phoneme pairs: exact lead + suffix correspondence
// for every preference variant, not just four different labels or tones.
const cheesePairs=[
  ["Your preference has been noted. No vote was required.","Y AO R P R EH F ER AH N S HH AE Z B IH N N OW T IH D . N OW V OW T W AA Z R IH K W AY ER D"],
  ["At least that is an actual opinion.","AE T L IY S T DH AE T IH Z AE N AE K CH UW AH L AH P IH N Y AH N"],
  ["We can disagree without installing anything.","W IY K AE N D IH S AH G R IY W IH DH AW T IH N S T AO L IH NG EH N IY TH IH NG"],
  ["I will file that under personal taste.","AY W IH L F AY L DH AE T AH N D ER P ER S AH N AH L T EY S T"]
];
for(const negative of [false,true]) {
  let state=freshDialogue();
  for(let i=0;i<4;i++) {
    const turn=stepNatural(state,negative?"I don't like cheese":"I like cheese","doctor");
    const variant=Number(turn.responseId.split("_").at(-1));
    const expected=cheesePairs[variant-1];
    assert(expected,turn.responseId);
    assert.equal(turn.text,(negative?"You do not like cheese. ":"You like cheese. ")+expected[0]);
    assert.equal(turn.phonemes,(negative?"Y UW D UW N AA T L AY K CH IY Z . ":"Y UW L AY K CH IY Z . ")+expected[1]);
    state=turn.state;
  }
}
console.log("PASS: canonical replay, inverted negation, paired text/phonemes and distinct PCM variants");
