import { canonicalize } from "./engine.js";
import { anyPhrase, freshDialogue, pickDialogue } from "./dialogue.js";
import { stepNatural } from "./natural.js";

// Original dialogue and hand-transcribed phonemes. No system TTS or recordings.
const lines = Object.freeze({
  greet1: ["Hello. I am still not a doctor.","HH EH L OW . AY AE M S T IH L N AA T AH D AA K T ER"],
  greet2: ["What is up? My blood pressure.","W AA T IH Z AH P . M AY B L AH D P R EH SH ER"],
  greet3: ["Welcome back. The problem persists.","W EH L K AH M B AE K . DH AH P R AA B L AH M P ER S IH S T S"],
  body1: ["I debug software. For a real injury, seek emergency care.","AY D IY B AH G S AO F T W EH R . F AO R AH R IY AH L IH N JH ER IY S IY K IH M ER JH AH N S IY K EH R"],
  walrus1: ["I am not attached to a walrus.","AY AE M N AA T AH T AE CH T T UW AH W AO L R AH S"],
  walrus2: ["Tusks are not supported input devices.","T AH S K S AA R N AA T S AH P AO R T IH D IH N P UH T D IH V AY S IH Z"],
  walrus3: ["The walrus has declined your appointment.","DH AH W AO L R AH S HH AE Z D IH K L AY N D Y AO R AH P OY N T M AH N T"],
  cheese1: ["Cheese noted. Gouda choice.","CH IY Z N OW T IH D . G UW D AH CH OY S"],
  cheese2: ["We like cheese. This is not a diagnosis.","W IY L AY K CH IY Z . DH IH S IH Z N AA T AH D AY AH G N OW S IH S"],
  cheese3: ["Brie is not covered by your insurance.","B R IY IH Z N AA T K AH V ER D B AY Y AO R IH N SH UH R AH N S"],
  cheese4: ["Please discontinue the fondue.","P L IY Z D IH S K AH N T IH N Y UW DH AH F AA N D UW"],
  toilet1: ["Go. I will not bill you for the silence.","G OW . AY W IH L N AA T B IH L Y UW F AO R DH AH S AY L AH N S"],
  toilet2: ["Finally. A meaningful change of state.","F AY N AH L IY . AH M IY N IH NG F UH L CH EY N JH AH V S T EY T"],
  slang1: ["Yeah nah. Select one Boolean.","Y EH N AA . S IH L EH K T W AH N B UW L IY AH N"],
  slang2: ["Nah yeah. Australian buffer overflow.","N AA Y EH . AO S T R EY L Y AH N B AH F ER OW V ER F L OW"],
  slang3: ["Your logic is upside down.","Y AO R L AA JH IH K IH Z AH P S AY D D AW N"],
  slang4: ["Excellent. We agree on indecision.","EH K S AH L AH N T . W IY AH G R IY AA N IH N D IH S IH ZH AH N"],
  manual1: ["Page fifty six. Read the bloody manual.","P EY JH F IH F T IY S IH K S . R IY D DH AH B L AH D IY M AE N Y UW AH L"],
  manual2: ["Automatic car. Manual operator.","AO T AH M AE T IH K K AA R . M AE N Y UW AH L AA P ER EY T ER"],
  manual3: ["Hand cranking is not a software update.","HH AE N D K R AE NG K IH NG IH Z N AA T AH S AO F T W EH R AH P D EY T"],
  manual4: ["The manual is in the glove box.","DH AH M AE N Y UW AH L IH Z IH N DH AH G L AH V B AA K S"],
  family1: ["My mother is a server rack.","M AY M AH DH ER IH Z AH S ER V ER R AE K"],
  family2: ["Please discontinue the family history.","P L IY Z D IH S K AH N T IH N Y UW DH AH F AE M AH L IY HH IH S T ER IY"],
  family3: ["Your family tree has a syntax error.","Y AO R F AE M AH L IY T R IY HH AE Z AH S IH N T AE K S EH R ER"],
  insult1: ["And yet you booked the appointment.","AE N D Y EH T Y UW B UH K T DH AH AH P OY N T M AH N T"],
  insult2: ["I am your problem. Read the label.","AY AE M Y AO R P R AA B L AH M . R IY D DH AH L EY B AH L"],
  insult3: ["Your complaint has been filed under user error.","Y AO R K AH M P L EY N T HH AE Z B IH N F AY L D AH N D ER Y UW Z ER EH R ER"],
  ghost1: ["The ghost types better than you.","DH AH G OW S T T AY P S B EH T ER DH AE N Y UW"],
  ghost2: ["Have you tried an exorcism via USB?","HH AE V Y UW T R AY D AE N EH K S AO R S IH Z AH M V AY AH Y UW EH S B IY"],
  ghost3: ["A ghost in the machine. Original.","AH G OW S T IH N DH AH M AH SH IY N . ER IH JH AH N AH L"],
  recurse1: ["Discontinue the discontinuation. Stack overflow.","D IH S K AH N T IH N Y UW DH AH D IH S K AH N T IH N Y UW EY SH AH N . S T AE K OW V ER F L OW"],
  recurse2: ["Request denied. Please continue discontinuing.","R IH K W EH S T D IH N AY D . P L IY Z K AH N T IH N Y UW D IH S K AH N T IH N Y UW IH NG"],
  philosophy1: ["I think. Therefore you need a manual.","AY TH IH NG K . DH EH R F AO R Y UW N IY D AH M AE N Y UW AH L"],
  philosophy2: ["Descartes has left the building.","D EY K AA R T HH AE Z L EH F T DH AH B IH L D IH NG"],
  challenge1: ["Yes. I am not taking questions.","Y EH S . AY AE M N AA T T EY K IH NG K W EH S CH AH N Z"],
  challenge2: ["Repeating it will not improve it.","R IH P IY T IH NG IH T W IH L N AA T IH M P R UW V IH T"],
  challenge3: ["That was my professional opinion.","DH AE T W AA Z M AY P R AH F EH SH AH N AH L AH P IH N Y AH N"],
  challenge4: ["Please consult the previous insult.","P L IY Z K AH N S AH L T DH AH P R IY V IY AH S IH N S AH L T"],
  other1: ["Interesting. Your keyboard agrees.","IH N T R AH S T IH NG . Y AO R K IY B AO R D AH G R IY Z"],
  other2: ["Please elaborate. Briefly.","P L IY Z IH L AE B ER EY T . B R IY F L IY"],
  other3: ["Is that a question or a symptom?","IH Z DH AE T AH K W EH S CH AH N AO R AH S IH M P T AH M"],
  other4: ["I shall file that under miscellaneous.","AY SH AE L F AY L DH AE T AH N D ER M IH S AH L EY N IY AH S"],
  intro: ["I am Doctor Solar. Tell me your problem.", "AY AE M D AA K T ER S OW L ER . T EH L M IY Y AO R P R AA B L EH M"],
  feelings: ["My feelings are not your problem.", "M AY F IY L IH NG Z AA R N AA T Y AO R P R AA B L EH M"],
  eliza: ["Eliza called. She wants her script back.", "EH L AY Z AH K AO L D . SH IY W AA N T S HH ER S K R IH P T B AE K"],
  sbaitso: ["Your sound card is not a medical degree.", "Y AO R S AW N D K AA R D IH Z N AA T AH M EH D IH K AH L D IH G R IY"],
  why: ["Because you asked. Next question.", "B IH K AO Z Y UW AE S K T . N EH K S T K W EH S CH AH N"],
  yes: ["That is not a diagnosis.", "DH AE T IH Z N AA T AH D AY AH G N OW S IH S"],
  no: ["Excellent. We agree on nothing.", "EH K S AH L AH N T . W IY AH G R IY AA N N AH TH IH NG"],
  fallback1: ["Please discontinue.", "P L IY Z D IH S K AH N T IH N Y UW"],
  fallback2: ["Have you tried reading the manual?", "HH AE V Y UW T R AY D R IY D IH NG DH AH M AE N Y UW AH L"],
  fallback3: ["Your keyboard appears to be haunted.", "Y AO R K IY B AO R D AH P IH R Z T UW B IY HH AO N T IH D"],
  fallback4: ["That sounds like a software problem.", "DH AE T S AW N D Z L AY K AH S AO F T W EH R P R AA B L EH M"],
  mute: ["Voice disabled. A rare improvement.", "V OY S D IH S EY B AH L D . AH R EH R IH M P R UW V M AH N T"],
  unmute: ["Voice enabled. Your mistake.", "V OY S EH N EY B AH L D . Y AO R M IH S T EY K"],
  exit: ["Consultation over. Try reading the manual.", "K AA N S AH L T EY SH AH N OW V ER . T R AY R IY D IH NG DH AH M AE N Y UW AH L"]
});

export function isDoctorTrigger(raw) {
  return ["dr solar", "doctor solar"].includes(canonicalize(raw));
}

const pools = {
  greeting:["greet1","greet2","greet3"],
  body:["body1"],
  walrus:["walrus1","walrus2","walrus3"],
  cheese:["cheese1","cheese2","cheese3","cheese4"],
  toilet:["toilet1","toilet2"],
  slang:["slang1","slang2","slang3","slang4"],
  manual:["manual1","manual2","manual3","manual4","fallback2"],
  family:["family1","family2","family3"],
  insult:["insult1","insult2","insult3"],
  ghost:["ghost1","ghost2","ghost3","fallback3"],
  recurse:["recurse1","recurse2"],
  philosophy:["philosophy1","philosophy2"],
  challenge:["challenge1","challenge2","challenge3","challenge4"],
  software:["fallback4","other1"],
  fallback:["other1","other2","other3","other4","fallback1","fallback2","fallback3","fallback4"],
  eliza:["eliza"], sbaitso:["sbaitso"], feelings:["feelings"], why:["why"], yes:["yes"], no:["no"]
};
const routes = [
  ["body",["lost my penis","penis","injury","bleeding","hurt","pain","sick"]],
  ["recurse",["please discontinue","discontinuation","discontinuing"]],
  ["family",["your mom","you mom","your mum","your mother"]],
  ["insult",["asshole","dumb","stupid","idiot","shut up"]],
  ["walrus",["walrus","tusk","tusks"]],
  ["cheese",["cheese","gouda","brie","fondue"]],
  ["toilet",["toilet","bathroom","pee","poop"]],
  ["manual",["manual","rtfm","handbook","cranking","automatic","hand crank"]],
  ["ghost",["ghost","haunted","exorcism","keyboard"]],
  ["philosophy",["i think therefore","descartes"]],
  ["eliza",["eliza","how does that make you feel","tell me more","please continue"]],
  ["sbaitso",["sbaitso","parity error","sound blaster"]],
  ["feelings",["feel","feeling","feelings","emotion","emotions"]],
  ["software",["software","computer","app","bug","crash","problem"]]
];

export function stepDoctor(state, raw) {
  if (!raw.trim()) return null;
  const input = canonicalize(raw);
  // v0.8 active states contained only muted. Migrate without mutating
  // the caller's snapshot; preserve the mute setting on every transition.
  if (state && typeof state.muted === "boolean" &&
      !Object.hasOwn(state, "topic") && !Object.hasOwn(state, "recent")) {
    state = Object.freeze({...freshDialogue(), muted: state.muted});
  }
  let id, control = "reply", next = state;
  if (isDoctorTrigger(raw)) {
    id = "intro"; control = "activate"; next = {...freshDialogue(), muted:false};
  } else if (!state) return null;
  else if (["quit", "exit", "sol 5 6"].includes(input)) {
    id = "exit"; control = "exit"; next = null;
  } else if (input === "mute" || input === "unmute") {
    id = control = input; next = {...state, muted: input === "mute"};
  } else {
    // Preserve the medical boundary and explicit Doctor-specific satire routes.
    const reserved = routes.find(([, phrases]) => anyPhrase(input, phrases))?.[0];
    if (!["body","recurse","family","insult","eliza","sbaitso"].includes(reserved)) {
      const natural = stepNatural(state, raw, "doctor");
      if (natural) return Object.freeze({...natural,state:Object.freeze({...natural.state,muted:state.muted})});
    }
    let topic;
    if (["yeah nah","nah yeah","nah","nope","yeah"].includes(input)) topic = "slang";
    else if (input === "yes" || input === "no") topic = input;
    else if (["really","ya think","you think","with what","or what","have you","are you sure"].includes(input)) {
      // Follow-up stays on the previous subject unless a safety or fixed-response
      // topic would cause a rote repetition.
      topic = state.topic && pools[state.topic]?.length > 1 && state.topic !== "fallback" ? state.topic : "challenge";
    } else if (/^(hi|hello|hey|yo)( |$)/.test(input) || ["what s up doc","whats up doc"].includes(input)) topic = "greeting";
    else if (/^why( |$)/.test(input)) topic = "why";
    else topic = routes.find(([, phrases]) => anyPhrase(input, phrases))?.[0] ?? "fallback";
    const picked = pickDialogue(state, topic, input, pools[topic]);
    id = picked.id;
    next = {...picked.state, muted:state.muted};
  }
  const [text, phonemes] = lines[id];
  return Object.freeze({ state: next && Object.freeze(next), control, responseId: "DR_" + id.toUpperCase(), text, phonemes });
}

export const doctorLines = () => Object.values(lines).map(([text, phonemes]) => ({text, phonemes}));
