import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createEngine } from "../js/engine.js";
import { freshDialogue, stepConversation } from "../js/conversation.js";
import { stepDoctor, doctorLines } from "../js/doctor.js";
import { synthesizeSpeech } from "../js/formant.js";
const load = async path => JSON.parse(await readFile(new URL("../" + path, import.meta.url), "utf8"));
const engine = createEngine(await load("data/rules.json"), await load("data/responses.json"));
const chat = (state,input) => stepConversation(state,input,engine.infer(input));
const sessions = [
  [["I lost my penis","body"],["ya think?","challenge"],["really","challenge"],["with what?","challenge"],["RTFM","manual"],["you seem to be a keyboard attached to a walrus","walrus"],["walrus?","walrus"]],
  [["I have to go to the toilet.","toilet"],["yeah nah'","slang"],["nah yeah","slang"],["yeah nah","slang"],["nope","slang"],["have you?","slang"],["I like cheese","cheese"],["you like cheese","cheese"],["we like cheese","cheese"],["which manual?","manual"],["manual?","manual"],["manual hand cranking","manual"]],
  [["Hi Doctor Solar!","greeting"],["your mom","family"],["i did you mom","family"],["your mom is nice","family"],["what's up doc?","greeting"],["i am looking for the manual but the car is automatic","manual"]],
  [["You are my problem, asshole.","insult"],["or what?","insult"],["with a ghost","ghost"],["yes","yes"],["no","no"],["I think therefore you am nah","philosophy"],["please discontinue, the discontinuation","recurse"]]
];
function runDoctor(session) {
  let state = stepDoctor(null,"dr solar").state;
  return session.map(([input,topic]) => {
    const turn = stepDoctor(state,input);
    assert.equal(turn.state.topic,topic,input);
    assert(turn.phonemes.length);
    assert(turn.state.recent.length <= 3);
    assert(Object.isFrozen(turn.state.recent));
    state = turn.state;
    return turn;
  });
}
for (const session of sessions) assert.deepEqual(runDoctor(session),runDoctor(session));
const normalSessions = [
  [["Yo","greeting"],["hey","greeting"],["ho","chant"],["hip","chant"],["hip","chant"],["hor","chant"],["ay","chant"],["ho","chant"],["I have classified you as irrelevant","classifier"],["which framework?","framework"],["which requirements?","requirements"],["what are you inferring?","inference"],["nice","compliment"],["what number rhymes with sixty nine?","rhyme"],["42 is the answer the life the universe and everything","universe"],["hallucinations are fun, you should have one some time","hallucination"],["gross you said Redis","redis"]],
  [["I ate cheese","cheese"],["it was yum","cheese"],["you are dumb","insult"],["you love coming to false conclusions.","insult"],["Sarcasm is he lowest form of wit.. Congrats you played yourself.","sarcasm"]],
  [["How are you today?","mood"],["what do you want to do today?","plans"],["I have classified your classifier","classifier"]]
];
function runChat(session) {
  let state=freshDialogue();
  return session.map(([input,topic]) => {
    const turn=chat(state,input);
    assert.equal(turn.topic,topic,input);
    assert(turn.state.recent.length<=3);
    assert(Object.isFrozen(turn.state.recent));
    state=turn.state;
    return turn;
  });
}
for(const session of normalSessions) assert.deepEqual(runChat(session),runChat(session));
for(const [input,topic] of [["hip","chant"],["unknown gibberish","fallback"],["cheese","cheese"]]) {
  const turns=runChat(Array.from({length:16},()=>[input,topic]));
  turns.forEach((turn,i)=>assert(!turns.slice(Math.max(0,i-3),i).some(t=>t.responseId===turn.responseId)));
}
const repeated=runDoctor(Array.from({length:16},()=>["cheese","cheese"]));
repeated.forEach((turn,i)=>assert(!repeated.slice(Math.max(0,i-3),i).some(t=>t.responseId===turn.responseId)));
const small=runDoctor(Array.from({length:9},()=>["toilet","toilet"]));
small.forEach((turn,i)=>{if(i)assert.notEqual(turn.responseId,small[i-1].responseId)});
assert.equal(chat(freshDialogue(),"Claude Code").warning,true);
assert.equal(chat(freshDialogue(),"cloud code").warning,false);
assert.equal(chat(freshDialogue(),"nice frameworkish").topic,"fallback");
assert.equal(chat(freshDialogue(),"React"),null);
assert.equal(chat(freshDialogue(),"RTFM"),null);
assert.equal(chat(freshDialogue(),"Hello"),null);
const previousChat = chat(freshDialogue(),"hip").state;
const reset = chat(previousChat,"SOL 5.6");
assert.equal(reset.control,"reset");
assert.deepEqual(reset.state,freshDialogue());
assert.equal(reset.topic,null);
assert.equal(reset.responseId,"SOL56_HIDING");
assert.equal(reset.text,engine.infer("SOL 5.6").response);
assert.deepEqual(chat(reset.state,"hip"),chat(freshDialogue(),"hip"));
assert.deepEqual(chat(previousChat,"SOL 5.6"),reset);
assert.notDeepEqual(previousChat,reset.state);
assert.equal(chat(freshDialogue(),"hip").control,"reply");
// Same full input/state/corpus is invariant; distinct state can intentionally rotate.
const chatInitial = freshDialogue();
const firstHip = chat(chatInitial,"hip");
assert.deepEqual(chat(chatInitial,"hip"),firstHip);
assert.notEqual(chat(firstHip.state,"hip").responseId,firstHip.responseId);
const docInitial = stepDoctor(null,"dr solar").state;
const firstCheese = stepDoctor(docInitial,"cheese");
assert.deepEqual(stepDoctor(docInitial,"cheese"),firstCheese);
assert.notEqual(stepDoctor(firstCheese.state,"cheese").responseId,firstCheese.responseId);
for (const muted of [false,true]) {
  const legacy = Object.freeze({muted});
  const migrated = Object.freeze({...freshDialogue(),muted});
  for (const input of ["cheese","really","mute","unmute","quit","dr solar"]) {
    assert.deepEqual(stepDoctor(legacy,input),stepDoctor(migrated,input),input);
  }
  assert.deepEqual(legacy,{muted});
  assert.equal(stepDoctor(legacy," "),null);
}
assert.equal(chat(freshDialogue(),"4o"),null);
assert.equal(chat(freshDialogue()," "),null);
for(const {phonemes} of doctorLines()) {
  const pcm=synthesizeSpeech(phonemes);
  assert(pcm.some(v=>v!==0));
  assert(pcm.length<16000*15);
}
console.log("PASS: owner dialogue transcripts, bounded replay, no-repeat pools, legacy precedence and voice coverage");
