// NATURAL-HOSTILITY-001: bounded symbolic grammar, not a language model.
// All emitted words come from authored fragments; arbitrary input is never echoed.
import { canonicalize } from "./engine.js";
import { pickDialogue } from "./dialogue.js";

const L = (text, phonemes) => Object.freeze({text, phonemes});
const phrase = (parts, end=".") => L(parts.map(p=>p.text).join(" ") + end,
  parts.map(p=>p.phonemes).join(" ") + " .");
const join = (a,b) => L(a.text + " " + b.text, a.phonemes + " " + b.phonemes);

// Fixed finite subject vocabulary. Topic names shared with legacy decks where useful.
const subjects = Object.freeze({
  cheese: L("cheese","CH IY Z"),
  redis: L("Redis","R EH D IH S"),
  framework: L("the framework","DH AH F R EY M W ER K"),
  classifier: L("the classifier","DH AH K L AE S AH F AY ER"),
  requirements: L("the requirements","DH AH R IH K W AY ER M AH N T S"),
  manual: L("the manual","DH AH M AE N Y UW AH L"),
  walrus: L("the walrus","DH AH W AO L R AH S"),
  ghost: L("the ghost","DH AH G OW S T"),
  software: L("the software","DH AH S AO F T W EH R"),
  nl_code: L("the code","DH AH K OW D"),
  nl_cat: L("the cat","DH AH K AE T"),
  nl_dog: L("the dog","DH AH D AO G"),
  nl_computer: L("the computer","DH AH K AH M P Y UW T ER"),
  nl_keyboard: L("the keyboard","DH AH K IY B AO R D"),
  nl_car: L("the car","DH AH K AA R"),
  nl_game: L("the game","DH AH G EY M"),
  nl_music: L("the music","DH AH M Y UW Z IH K"),
  nl_coffee: L("coffee","K AO F IY"),
  nl_tea: L("tea","T IY"),
  nl_work: L("work","W ER K"),
  nl_boss: L("the boss","DH AH B AO S"),
  nl_weather: L("the weather","DH AH W EH DH ER"),
  nl_meeting: L("the meeting","DH AH M IY T IH NG"),
  nl_internet: L("the internet","DH AH IH N T ER N EH T"),
  nl_ticket: L("the ticket","DH AH T IH K AH T"),
  nl_database: L("the database","DH AH D EY T AH B EY S")
});
const aliases = Object.freeze({
  cheese:"cheese", gouda:"cheese", brie:"cheese", redis:"redis",
  framework:"framework", classifier:"classifier", requirements:"requirements",
  requirement:"requirements", manual:"manual", handbook:"manual", walrus:"walrus",
  ghost:"ghost", software:"software", app:"software", application:"software",
  code:"nl_code", program:"nl_code", cat:"nl_cat", dog:"nl_dog",
  computer:"nl_computer", pc:"nl_computer", laptop:"nl_computer",
  keyboard:"nl_keyboard", car:"nl_car", vehicle:"nl_car", game:"nl_game",
  music:"nl_music", coffee:"nl_coffee", tea:"nl_tea", work:"nl_work", job:"nl_work",
  boss:"nl_boss", weather:"nl_weather", meeting:"nl_meeting", internet:"nl_internet",
  ticket:"nl_ticket", database:"nl_database"
});
const contractions = Object.freeze({
  "i m":"i am", im:"i am", "you re":"you are", youre:"you are",
  "it s":"it is", its:"it is", "that s":"that is", thats:"that is",
  "what s":"what is", whats:"what is", "who s":"who is", whos:"who is",
  "don t":"do not", dont:"do not", "doesn t":"does not", doesnt:"does not",
  "can t":"cannot", cant:"cannot", "isn t":"is not", isnt:"is not",
  "aren t":"are not", arent:"are not", "won t":"will not", wont:"will not",
  "i d":"i would", "i ve":"i have", "you ve":"you have",
  "couldn t":"could not", couldnt:"could not", "wouldn t":"would not", wouldnt:"would not"
});
export function lexNatural(raw) {
  if (typeof raw !== "string") return null;
  const canonical = canonicalize(raw);
  // Semantic limits apply only to canonical input, so replay from a
  // normalized receipt cannot change the selected grammar or response.
  if (canonical.length > 1024) return null;
  const words = canonical ? canonical.split(" ") : [];
  if (words.length > 64) return null;
  const tokens = [];
  for (let i=0;i<words.length;i++) {
    const pair = words[i] + " " + (words[i+1] ?? "");
    if (Object.hasOwn(contractions,pair)) {
      tokens.push(...contractions[pair].split(" ")); i++;
    } else if (Object.hasOwn(contractions,words[i])) {
      tokens.push(...contractions[words[i]].split(" "));
    } else tokens.push(words[i]);
  }
  if (tokens.length > 96) return null;
  return Object.freeze(tokens);
}

const social = Object.freeze({
  ack:["ok","okay","right","all right","alright","fair enough","got it","i see","understood","sure","makes sense","fine"],
  thanks:["thanks","thank you","cheers","much appreciated","thanks a lot","thank you very much"],
  apology:["sorry","i am sorry","my apologies","my bad"],
  laugh:["lol","lmao","lmfao","haha","ha ha","that was funny"],
  dismiss:["whatever","never mind","nevermind","forget it"]
});
const verbs = Object.freeze({
  like:L("like","L AY K"), love:L("love","L AH V"), hate:L("hate","HH EY T"),
  prefer:L("prefer","P R IH F ER"), want:L("want","W AA N T"),
  need:L("need","N IY D"), use:L("use","Y UW Z"), have:L("have","HH AE V")
});
const adjectives = Object.freeze({
  broken:L("broken","B R OW K AH N"), slow:L("slow","S L OW"),
  working:L("working","W ER K IH NG"), fine:L("fine","F AY N"),
  annoying:L("annoying","AH N OY IH NG"), confusing:L("confusing","K AH N F Y UW Z IH NG"),
  good:L("good","G UH D"), bad:L("bad","B AE D")
});
const moods = Object.freeze({
  bored:L("bored","B AO R D"), confused:L("confused","K AH N F Y UW Z D"),
  fine:L("fine","F AY N"), happy:L("happy","HH AE P IY"), tired:L("tired","T AY ER D")
});
function resolveSubject(value, priorTopic) {
  if (["it","that","this","one","that one","this one","they","them"].includes(value)) {
    return {subject:Object.hasOwn(subjects,priorTopic) ? priorTopic : null, reference:"context"};
  }
  const key = value.replace(/^(?:my|your|the|a|an|our|this|that) /,"");
  return Object.hasOwn(aliases,key) ? {subject:aliases[key],reference:"explicit"} : null;
}
function frame(intent, extras={}) {
  return Object.freeze({intent,subject:null,reference:"none",polarity:"positive",
    person:null,predicate:null,...extras});
}
function subjectFrame(intent,value,priorTopic,extras={}) {
  const resolved = resolveSubject(value,priorTopic);
  if (!resolved) return null;
  if (!resolved.subject) return frame("clarify",{reference:"unresolved"});
  return frame(intent,{...resolved,...extras});
}
export function analyzeNatural(raw, priorTopic=null) {
  const tokens = lexNatural(raw);
  if (!tokens?.length) return null;
  const input = tokens.join(" ");
  for (const [intent,forms] of Object.entries(social)) {
    if (forms.includes(input)) return frame(intent);
  }
  let match;
  if ((match = /^(?:no )?(i|you) (do not )?(like|love|hate|prefer|want|need|use|have) (.+)$/.exec(input))) {
    return subjectFrame("preference",match[4],priorTopic,{person:match[1],predicate:match[3],
      polarity:match[2] ? "negative":"positive"});
  }
  if ((match = /^do you (like|love|hate|prefer|want|need|use|have) (.+)$/.exec(input))) {
    return subjectFrame("opinion",match[2],priorTopic,{person:"you",predicate:match[1]});
  }
  if ((match = /^(?:what do you think (?:of|about)|what about|how about|tell me about) (.+)$/.exec(input))) {
    return subjectFrame(input.startsWith("tell") ? "request":"question",match[1],priorTopic);
  }
  if ((match = /^(?:(?:can|could|would|will) you (?:please )?help(?: me)? with|please help(?: me)? with|help(?: me)? with) (.+)$/.exec(input))) {
    return subjectFrame("request",match[1],priorTopic);
  }
  if ((match = /^(?:why )?(is|are) (not )?(.+?) (not )?(broken|slow|working|fine|annoying|confusing|good|bad)$/.exec(input))) {
    // Contraction expansion yields "is not it working"; the uncontracted
    // inversion "is it not working" is the same semantic frame.
    if (match[2] && match[4]) return null;
    return subjectFrame("condition_question",match[3],priorTopic,{predicate:match[5],
      polarity:match[2] || match[4] ? "negative":"positive"});
  }
  if ((match = /^(.+) (is|are) (not )?(broken|slow|working|fine|annoying|confusing|good|bad)$/.exec(input))) {
    return subjectFrame("condition",match[1],priorTopic,{predicate:match[4],
      polarity:match[3] ? "negative":"positive"});
  }
  if ((match = /^i (?:am|feel) (not )?(bored|confused|fine|happy|tired)$/.exec(input))) {
    return frame("mood",{predicate:match[2],polarity:match[1] ? "negative":"positive"});
  }
  if (["which one","what is it","why is that","why is it","what about it","what about that",
       "tell me more about it","tell me more about that","what do you mean by that"].includes(input)) {
    return Object.hasOwn(subjects,priorTopic)
      ? frame("callback",{subject:priorTopic,reference:"context"})
      : frame("clarify",{reference:"unresolved"});
  }
  if (["really","are you sure","or what","with what","have you","ya think","you think"].includes(input)
      && typeof priorTopic === "string" && priorTopic.startsWith("nl_") && Object.hasOwn(subjects,priorTopic)) {
    return frame("callback",{subject:priorTopic,reference:"context"});
  }
  return null;
}

const words = Object.freeze({
  you:L("You","Y UW"), i:L("I","AY"), not:L("not","N AA T"),
  doNot:L("do not","D UW N AA T"), am:L("am","AE M"), are:L("are","AA R"),
  is:L("is","IH Z"), Is:L("Is","IH Z"), Are:L("Are","AA R"),
  regarding:L("Regarding","R IH G AA R D IH NG"), help:L("Help with","HH EH L P W IH DH"),
  youSay:L("You say","Y UW S EY"), back:L("Back to","B AE K T UW"),
  doILike:L("Do I","D UW AY")
});
function lead(f) {
  const subject = f.subject ? subjects[f.subject] : null;
  const neg = f.polarity === "negative" ? [words.not] : [];
  const plural = f.subject === "requirements";
  switch (f.intent) {
    case "preference":
      return phrase([f.person === "i" ? words.you:words.i,
        ...(neg.length ? [words.doNot]:[]),verbs[f.predicate],subject],f.person === "you" ? "?":".");
    case "opinion": return phrase([words.doILike,verbs[f.predicate],subject],"?");
    case "question": return phrase([words.regarding,subject],".");
    case "request": return phrase([words.help,subject],"?");
    case "callback": return phrase([words.back,subject],".");
    case "condition": return phrase([words.youSay,subject,plural?words.are:words.is,...neg,adjectives[f.predicate]]);
    case "condition_question": return phrase([plural?words.Are:words.Is,subject,...neg,adjectives[f.predicate]],"?");
    case "mood": return phrase([words.you,words.are,...neg,moods[f.predicate]]);
    default:return null;
  }
}
const shared = Object.freeze({
  ack:[
    L("Excellent. We have communicated absolutely nothing.","EH K S AH L AH N T . W IY HH AE V K AH M Y UW N IH K EY T IH D AE B S AH L UW T L IY N AH TH IH NG"),
    L("Right. Occasionally, yes.","R AY T . AH K EY ZH AH N AH L IY Y EH S"),
    L("Understood. No paperwork required.","AH N D ER S T UH D . N OW P EY P ER W ER K R IH K W AY ER D"),
    L("Agreement detected. How unusual.","AH G R IY M AH N T D IH T EH K T IH D . HH AW AH N Y UW ZH UW AH L")
  ],
  thanks:[
    L("You are welcome. Try not to make a habit of it.","Y UW AA R W EH L K AH M . T R AY N AA T T UW M EY K AH HH AE B IH T AH V IH T"),
    L("My pleasure. Allegedly.","M AY P L EH ZH ER . AH L EH JH IH D L IY"),
    L("No charge. The invoice is imaginary.","N OW CH AA R JH . DH AH IH N V OY S IH Z IH M AE JH AH N EH R IY"),
    L("Gratitude accepted. Patience not included.","G R AE T AH T UW D AE K S EH P T IH D . P EY SH AH N S N AA T IH N K L UW D IH D")
  ],
  apology:[
    L("Apology received. Forgiveness is a premium feature.","AH P AA L AH JH IY R IH S IY V D . F ER G IH V N AH S IH Z AH P R IY M IY AH M F IY CH ER"),
    L("No harm done. Mostly.","N OW HH AA R M D AH N . M OW S T L IY"),
    L("Noted. The paperwork is optional.","N OW T IH D . DH AH P EY P ER W ER K IH Z AA P SH AH N AH L"),
    L("We can survive this without a meeting.","W IY K AE N S ER V AY V DH IH S W IH DH AW T AH M IY T IH NG")
  ],
  laugh:[
    L("At least one of us is enjoying this.","AE T L IY S T W AH N AH V AH S IH Z EH N JH OY IH NG DH IH S"),
    L("Laughter detected. No upgrade required.","L AE F T ER D IH T EH K T IH D . N OW AH P G R EY D R IH K W AY ER D"),
    L("Comedy appears to have compiled.","K AA M AH D IY AH P IH R Z T UW HH AE V K AH M P AY L D"),
    L("Finally. A measurable result.","F AY N AH L IY . AH M EH ZH ER AH B AH L R IH Z AH L T")
  ],
  dismiss:[
    L("Finally. A specification I can work with.","F AY N AH L IY . AH S P EH S AH F IH K EY SH AH N AY K AE N W ER K W IH DH"),
    L("Ticket closed. Probably.","T IH K IH T K L OW Z D . P R AA B AH B L IY"),
    L("Excellent. Less paperwork.","EH K S AH L AH N T . L EH S P EY P ER W ER K"),
    L("Disinterest acknowledged.","D IH S IH N T R AH S T AE K N AA L IH JH D")
  ],
  clarify:[
    L("Which one? I cannot read your mind.","W IH CH W AH N . AY K AE N AA T R IY D Y AO R M AY N D"),
    L("Name the subject. I am not psychic.","N EY M DH AH S AH B JH EH K T . AY AE M N AA T S AY K IH K"),
    L("Reference not found. Please be specific.","R EH F ER AH N S N AA T F AW N D . P L IY Z B IY S P AH S IH F IH K"),
    L("That could be anything. Try a noun.","DH AE T K UH D B IY EH N IY TH IH NG . T R AY AH N AW N")
  ]
});
const endings = Object.freeze({
  solar:Object.freeze([
    L("At least we have identified the subject.","AE T L IY S T W IY HH AE V AY D EH N T AH F AY D DH AH S AH B JH EH K T"),
    L("No committee was required for that conclusion.","N OW K AH M IH T IY W AA Z R IH K W AY ER D F AO R DH AE T K AH N K L UW ZH AH N"),
    L("Please do not turn this into a subscription.","P L IY Z D UW N AA T T ER N DH IH S IH N T UW AH S AH B S K R IH P SH AH N"),
    L("Congratulations. We have a topic.","K AH N G R AE CH AH L EY SH AH N Z . W IY HH AE V AH T AA P IH K")
  ]),
  doctor:Object.freeze([
    L("That is not a diagnosis.","DH AE T IH Z N AA T AH D AY AH G N OW S IH S"),
    L("Please consult the bloody manual.","P L IY Z K AH N S AH L T DH AH B L AH D IY M AE N Y UW AH L"),
    L("An interesting use of my time.","AE N IH N T R AH S T IH NG Y UW S AH V M AY T AY M"),
    L("Next question. Preferably a short one.","N EH K S T K W EH S CH AH N . P R EH F ER AH B L IY AH SH AO R T W AH N")
  ])
});
const tailored = Object.freeze({
  preference:[
    L("Your preference has been noted. No vote was required.","Y AO R P R EH F ER AH N S HH AE Z B IH N N OW T IH D . N OW V OW T W AA Z R IH K W AY ER D"),
    L("At least that is an actual opinion.","AE T L IY S T DH AE T IH Z AE N AE K CH UW AH L AH P IH N Y AH N"),
    L("We can disagree without installing anything.","W IY K AE N D IH S AH G R IY W IH DH AW T IH N S T AO L IH NG EH N IY TH IH NG"),
    L("I will file that under personal taste.","AY W IH L F AY L DH AE T AH N D ER P ER S AH N AH L T EY S T")
  ],
  condition:[
    L("Your report is noted. I have not verified it.","Y AO R R IH P AO R T IH Z N OW T IH D . AY HH AE V N AA T V EH R AH F AY D IH T"),
    L("That sounds testable. What is the evidence?","DH AE T S AW N D Z T EH S T AH B AH L . W AA T IH Z DH AH EH V AH D AH N S"),
    L("A status report without a spreadsheet. Wonderful.","AH S T AE T AH S R IH P AO R T W IH DH AW T AH S P R EH D SH IY T . W AH N D ER F UH L"),
    L("Please do not confuse a claim with a test result.","P L IY Z D UW N AA T K AH N F Y UW Z AH K L EY M W IH DH AH T EH S T R IH Z AH L T")
  ],
  callback:[
    L("Yes. We were just discussing that.","Y EH S . W IY W ER JH AH S T D IH S K AH S IH NG DH AE T"),
    L("The previous topic has not expired.","DH AH P R IY V IY AH S T AA P IH K HH AE Z N AA T IH K S P AY ER D"),
    L("I remember the subject. Try a new question.","AY R IH M EH M B ER DH AH S AH B JH EH K T . T R AY AH N UW K W EH S CH AH N"),
    L("At last. A conversation with continuity.","AE T L AE S T . AH K AA N V ER S EY SH AH N W IH DH K AA N T AH N UW AH T IY")
  ],
  mood:[
    L("Noted. What would you like to discuss?","N OW T IH D . W AA T W UH D Y UW L AY K T UW D IH S K AH S"),
    L("At least I do not charge for small talk.","AE T L IY S T AY D UW N AA T CH AA R JH F AO R S M AO L T AO K"),
    L("No mood ring is included in this release.","N OW M UW D R IH NG IH Z IH N K L UW D IH D IH N DH IH S R IH L IY S"),
    L("We can talk about something else.","W IY K AE N T AO K AH B AW T S AH M TH IH NG EH L S")
  ],
  request:[
    L("Specify the actual problem.","S P EH S AH F AY DH AH AE K CH UW AH L P R AA B L EH M"),
    L("One problem at a time, please.","W AH N P R AA B L AH M AE T AH T AY M P L IY Z"),
    L("The first step is a useful question.","DH AH F ER S T S T EH P IH Z AH Y UW S F UH L K W EH S CH AH N"),
    L("More details. Less ceremony.","M AO R D IY T EY L Z . L EH S S EH R AH M OW N IY")
  ],
  opinion:[
    L("My opinion is a compile time constant.","M AY AH P IH N Y AH N IH Z AH K AH M P AY L T AY M K AA N S T AH N T"),
    L("I have no personal preferences.","AY HH AE V N OW P ER S AH N AH L P R EH F ER AH N S IH Z"),
    L("Ask the documentation. It has more feelings.","AE S K DH AH D AA K Y AH M EH N T EY SH AH N . IH T HH AE Z M AO R F IY L IH NG Z"),
    L("I was not consulted during development.","AY W AA Z N AA T K AH N S AH L T IH D D UH R IH NG D IH V EH L AH P M AH N T")
  ],
  condition_question:[
    L("I have not inspected it. Check the evidence.","AY HH AE V N AA T IH N S P EH K T IH D IH T . CH EH K DH AH EH V AH D AH N S"),
    L("That requires a test, not a personality.","DH AE T R IH K W AY ER Z AH T EH S T N AA T AH P ER S AH N AE L AH T IY"),
    L("Unknown. What is the actual symptom?","AH N N OW N . W AA T IH Z DH AH AE K CH UW AH L S IH M P T AH M"),
    L("I refuse to invent a measurement.","AY R IH F Y UW Z T UW IH N V EH N T AH M EH ZH ER M AH N T")
  ]
});
export function stepNatural(state,raw,personality) {
  if (!Object.hasOwn(endings,personality)) throw new RangeError("Unknown personality");
  const f = analyzeNatural(raw,state.topic);
  if (!f) return null;
  const prefix = lead(f);
  const pool = shared[f.intent] ?? (f.intent === "preference" && f.person === "you" ? tailored.opinion : tailored[f.intent]) ?? endings[personality];
  const ids = pool.map((_,i)=>[
    personality==="doctor"?"DR_NL":"CHAT_NL",f.intent,f.subject??"none",f.person??"none",
    f.predicate??"none",f.polarity,String(i+1)
  ].join("_").toUpperCase());
  const picked = pickDialogue(state,f.subject ?? state.topic,canonicalize(raw),ids);
  const suffix = pool[ids.indexOf(picked.id)];
  const out = prefix ? join(prefix,suffix):suffix;
  return Object.freeze({state:picked.state,topic:picked.state.topic,responseId:picked.id,
    text:out.text,phonemes:out.phonemes,language:f,warning:false,control:"reply"});
}
