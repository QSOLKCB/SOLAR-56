// Integer PCM synthesis: fixed-rate glottal excitation, three formant oscillators,
// deterministic frication and attack/release. Original approximate English voice.
export const SAMPLE_RATE = 16000;
const vowels = {
  AA:[730,1090,2440], AE:[660,1720,2410], AH:[520,1190,2390],
  AO:[570,840,2410], EH:[530,1840,2480], ER:[490,1350,1690],
  IH:[390,1990,2550], IY:[270,2290,3010], UH:[440,1020,2240],
  UW:[300,870,2240]
};
const diphthongs = { AY:["AA","IY"], AW:["AA","UW"], EY:["EH","IY"], OW:["AO","UW"], OY:["AO","IY"] };
const voiced = { M:[250,1100,2100], N:[280,1700,2500], NG:[300,2000,2600],
  L:[400,1400,2600], R:[350,1300,1700], W:[300,800,2200], Y:[300,2200,2900],
  B:[330,1000,2100], D:[350,1750,2600], G:[350,1400,2200],
  V:[300,1100,2200], Z:[300,2000,3200], DH:[350,1500,2500], JH:[350,1800,2700], ZH:[330,1700,2500] };
const noise = { F:3300, S:4200, SH:2500, TH:3000, HH:1400, P:3200, T:4100, K:2100, CH:2800 };
const stops = new Set(["B","D","G","P","T","K","CH","JH"]);
const fricatives = new Set(["V","Z","DH","JH","ZH"]);
function triangle(phase) {
  return phase < 16384 ? phase : phase < 49152 ? 32768 - phase : phase - 65536;
}
export function synthesizeSpeech(phonemes) {
  if (typeof phonemes !== "string" || phonemes.length > 2048) throw new RangeError("Bounded phoneme string required");
  const tokens = phonemes.trim().split(/\s+/).filter(Boolean);
  if (tokens.length > 256) throw new RangeError("Too many phonemes");
  const samples = [];
  let seed = 0x5a31, previousNoise = 0;
  for (const phone of tokens) {
    const pair = Object.hasOwn(diphthongs, phone) ? diphthongs[phone] : undefined;
    const vowel = Object.hasOwn(vowels, phone) ? vowels[phone] : undefined;
    const consonant = Object.hasOwn(voiced, phone) ? voiced[phone] : undefined;
    const a = vowel || (pair && vowels[pair[0]]) || consonant;
    const b = pair ? vowels[pair[1]] : a;
    const hz = Object.hasOwn(noise, phone) ? noise[phone] : undefined;
    const silence = phone === ".";
    if (!a && !hz && !silence) throw new RangeError("Unknown phoneme: " + phone);
    const length = silence ? 1600 : vowel || pair ? 1760 : stops.has(phone) ? 800 : 1120;
    let phases = [0,0,0], glottal = 0, age = 0, noisePhase = 0;
    for (let i = 0; i < length; i++) {
      let value = 0;
      if (!silence) {
        const envelope = Math.min(256, i * 8, (length - 1 - i) * 8);
        if (a) {
          glottal += 112;
          if (glottal >= SAMPLE_RATE) { glottal -= SAMPLE_RATE; phases = [0,0,0]; age = 0; }
          const decay = Math.max(0, 256 - age * 2);
          age++;
          const weights = [5,3,1];
          let sum = 0;
          for (let j = 0; j < 3; j++) {
            const frequency = a[j] + Math.trunc((b[j] - a[j]) * i / length);
            phases[j] = (phases[j] + Math.trunc(frequency * 65536 / SAMPLE_RATE)) & 65535;
            sum += triangle(phases[j]) * weights[j];
          }
          value += Math.trunc(sum * decay / 4096);
        }
        if (hz || fricatives.has(phone)) {
          // Fixed LFSR, not a random-number source.
          seed = (seed >>> 1) ^ (-(seed & 1) & 0xb400);
          const excitation = (seed & 8191) - 4096;
          noisePhase = (noisePhase + Math.trunc((hz || 3000) * 65536 / SAMPLE_RATE)) & 65535;
          const high = excitation - previousNoise;
          previousNoise = excitation;
          value += Math.trunc(high * triangle(noisePhase) / 32768);
        }
        if (stops.has(phone) && i < length / 3) value = 0;
        value = Math.trunc(value * envelope / 256);
      }
      samples.push(Math.max(-32768, Math.min(32767, value)));
    }
  }
  return Int16Array.from(samples);
}

// Only playback is platform-dependent. Failure must not change dialogue or receipts.
export function createDoctorVoice() {
  let context, source, generation = 0;
  return {
    unlock() {
      try {
        if (!globalThis.AudioContext) return;
        context ??= new globalThis.AudioContext();
        if (context.state !== "running") context.resume().catch(() => {});
      } catch { /* text-only fallback */ }
    },
    stop() {
      generation++;
      if (source) { try { source.stop(); } catch {} source = null; }
    },
    play(phonemes) {
      this.stop();
      const ticket = generation;
      if (!context) return;
      const start = () => {
        if (ticket !== generation || context.state !== "running") return;
        try {
          const pcm = synthesizeSpeech(phonemes);
          const buffer = context.createBuffer(1, pcm.length, SAMPLE_RATE);
          const channel = buffer.getChannelData(0);
          for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 32768;
          source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(context.destination);
          source.start();
        } catch { /* text-only fallback */ }
      };
      try {
        if (context.state === "running") start();
        else context.resume().then(start, () => {});
      } catch { /* text-only fallback */ }
    }
  };
}
