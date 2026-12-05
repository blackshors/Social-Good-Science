/**
 * Focus Noise audio engine.
 * All sound is synthesized locally with the Web Audio API — no audio files, no network.
 * Each channel is rendered once in an OfflineAudioContext, crossfaded into a seamless
 * loop and then played through its own gain node.
 */

export type ChannelId =
  | "rain"
  | "roof"
  | "thunder"
  | "forest"
  | "stream"
  | "ocean"
  | "wind"
  | "night"
  | "cafe"
  | "office"
  | "fireplace"
  | "fan"
  | "white"
  | "pink"
  | "brown";

export type CategoryId = "rain" | "nature" | "places" | "noise";

export const CATEGORIES: Record<CategoryId, ChannelId[]> = {
  rain: ["rain", "roof", "thunder"],
  nature: ["forest", "stream", "ocean", "wind", "night"],
  places: ["cafe", "office", "fireplace", "fan"],
  noise: ["white", "pink", "brown"],
};

export const CHANNELS: ChannelId[] = Object.values(CATEGORIES).flat();

/** Loop length in seconds (long enough that repetition is not obvious). */
const LOOP_SEC: Record<ChannelId, number> = {
  rain: 18,
  roof: 20,
  thunder: 46,
  forest: 36,
  stream: 20,
  ocean: 44,
  wind: 30,
  night: 24,
  cafe: 28,
  office: 32,
  fireplace: 22,
  fan: 10,
  white: 9,
  pink: 11,
  brown: 13,
};
/** Per-channel output trim so 100% on every slider stays comfortable. */
const TRIM: Record<ChannelId, number> = {
  rain: 0.9,
  roof: 0.8,
  thunder: 1.0,
  forest: 0.8,
  stream: 0.75,
  ocean: 0.85,
  wind: 0.8,
  night: 0.4,
  cafe: 1.0,
  office: 0.9,
  fireplace: 0.85,
  fan: 0.55,
  white: 0.32,
  pink: 0.42,
  brown: 0.85,
};
const XFADE_SEC = 1.6;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const randInt = (a: number, b: number) => Math.floor(rand(a, b + 1));
const TAU = Math.PI * 2;

/* ---------- raw noise ---------- */

function white(n: number): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.random() * 2 - 1;
  return out;
}

function pink(n: number): Float32Array {
  const out = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return out;
}

function brown(n: number): Float32Array {
  const out = new Float32Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    out[i] = last * 3.5;
  }
  return out;
}

function stereoBuffer(
  ctx: BaseAudioContext,
  n: number,
  gen: (n: number) => Float32Array,
): AudioBuffer {
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  buf.copyToChannel(gen(n) as Float32Array<ArrayBuffer>, 0);
  buf.copyToChannel(gen(n) as Float32Array<ArrayBuffer>, 1);
  return buf;
}

function src(ctx: BaseAudioContext, buf: AudioBuffer): AudioBufferSourceNode {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  return s;
}

function filter(
  ctx: BaseAudioContext,
  type: BiquadFilterType,
  frequency: number,
  Q = 0.707,
): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = Q;
  return f;
}

function gain(ctx: BaseAudioContext, v: number): GainNode {
  const g = ctx.createGain();
  g.gain.value = v;
  return g;
}

function chain(...nodes: AudioNode[]): AudioNode {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i]!.connect(nodes[i + 1]!);
  return nodes[nodes.length - 1]!;
}

/** Small synthetic room impulse response (decaying stereo noise). */
function roomIR(ctx: BaseAudioContext, seconds: number, decay: number): AudioBuffer {
  const n = Math.floor(seconds * ctx.sampleRate);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
  }
  return buf;
}

function reverb(ctx: BaseAudioContext, seconds: number, decay: number, wet: number, out: AudioNode) {
  const verb = ctx.createConvolver();
  verb.buffer = roomIR(ctx, seconds, decay);
  chain(verb, gain(ctx, wet), out);
  return verb;
}

/** A looping noise bed: noise → filters → gain → out. */
function bed(
  ctx: OfflineAudioContext,
  n: number,
  gen: (n: number) => Float32Array,
  level: number,
  out: AudioNode,
  ...filters: BiquadFilterNode[]
): GainNode {
  const s = src(ctx, stereoBuffer(ctx, n, gen));
  const g = gain(ctx, level);
  chain(s, ...filters, g, out);
  s.start(0);
  return g;
}

type Fill = (L: Float32Array, R: Float32Array, sr: number, n: number) => void;

/** Render discrete events sample-by-sample into a stereo buffer source. */
function events(ctx: OfflineAudioContext, n: number, fill: Fill): AudioBufferSourceNode {
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  fill(buf.getChannelData(0), buf.getChannelData(1), ctx.sampleRate, n);
  const s = src(ctx, buf);
  s.start(0);
  return s;
}

/** Random slow movement of an AudioParam between lo and hi. */
function wander(p: AudioParam, dur: number, lo: number, hi: number, step: [number, number], tc: [number, number]) {
  p.setValueAtTime(rand(lo, hi), 0);
  let t = 0;
  while (t < dur) {
    p.setTargetAtTime(rand(lo, hi), t, rand(tc[0], tc[1]));
    t += rand(step[0], step[1]);
  }
}

/* ---------- channel graphs (offline) ---------- */

function buildWhite(ctx: OfflineAudioContext, n: number) {
  bed(ctx, n, white, 0.9, ctx.destination, filter(ctx, "lowpass", 13000));
}

function buildPink(ctx: OfflineAudioContext, n: number) {
  bed(ctx, n, pink, 0.9, ctx.destination, filter(ctx, "highpass", 20), filter(ctx, "lowpass", 15000));
}

function buildBrown(ctx: OfflineAudioContext, n: number) {
  bed(ctx, n, brown, 0.9, ctx.destination, filter(ctx, "highpass", 25));
}

function buildRain(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  // Steady sheet of rain + low rumble of water on surfaces
  bed(ctx, n, pink, 0.55, out, filter(ctx, "highpass", 450), filter(ctx, "lowpass", 7500));
  bed(ctx, n, brown, 0.35, out, filter(ctx, "lowpass", 380));

  // Individual droplets
  const d = events(ctx, n, (L, R, sr) => {
    const count = Math.floor((n / sr) * 85);
    for (let k = 0; k < count; k++) {
      const start = Math.floor(Math.random() * n);
      const amp = Math.pow(Math.random(), 3) * 0.6 + 0.02;
      const w = (TAU * rand(1400, 5200)) / sr;
      const tau = rand(0.002, 0.012) * sr;
      const len = Math.min(Math.floor(tau * 6), n - start);
      const pan = Math.random();
      for (let i = 0; i < len; i++) {
        const v = amp * Math.exp(-i / tau) * (0.7 * Math.sin(w * i) + 0.3 * (Math.random() * 2 - 1));
        L[start + i]! += v * (1 - pan);
        R[start + i]! += v * pan;
      }
    }
  });
  chain(d, filter(ctx, "highpass", 900), gain(ctx, 0.5), out);
}

function buildRoof(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  bed(ctx, n, pink, 0.3, out, filter(ctx, "highpass", 200), filter(ctx, "lowpass", 2600));
  bed(ctx, n, brown, 0.3, out, filter(ctx, "lowpass", 300));
  const verb = reverb(ctx, 0.5, 4, 0.35, out);
  // Heavier drops tapping a metal roof: a noisy tick followed by a short ringing tone
  const d = events(ctx, n, (L, R, sr) => {
    const count = Math.floor((n / sr) * 55);
    for (let k = 0; k < count; k++) {
      const start = Math.floor(Math.random() * n);
      const amp = Math.pow(Math.random(), 2.5) * 0.7 + 0.03;
      const w = (TAU * rand(500, 2200)) / sr;
      const tau = rand(0.008, 0.04) * sr;
      const tick = tau * 0.12;
      const len = Math.min(Math.floor(tau * 6), n - start);
      const pan = Math.random();
      for (let i = 0; i < len; i++) {
        const v = amp * Math.exp(-i / tau) * (0.8 * Math.sin(w * i) + 0.6 * (Math.random() * 2 - 1) * Math.exp(-i / tick));
        L[start + i]! += v * (1 - pan);
        R[start + i]! += v * pan;
      }
    }
  });
  const g = gain(ctx, 0.5);
  chain(d, filter(ctx, "highpass", 300), g, out);
  g.connect(verb);
}

function buildThunder(ctx: OfflineAudioContext, n: number) {
  const sr = ctx.sampleRate;
  const dur = n / sr;
  const d = events(ctx, n, (L, R) => {
    const bL = brown(n);
    const bR = brown(n);
    const env = new Float32Array(n).fill(0.05); // distant constant rumble
    const crack = new Float32Array(n);
    let t = rand(1, 5);
    while (t < dur - 4) {
      const near = Math.random() < 0.35;
      let at = t;
      let a = near ? rand(0.9, 1.2) : rand(0.35, 0.75);
      const rolls = randInt(3, 7);
      for (let j = 0; j < rolls; j++) {
        const att = rand(0.05, 0.3) * sr;
        const dec = rand(0.6, 2) * sr;
        const s0 = Math.floor(at * sr);
        const len = Math.min(Math.floor(att + dec * 5), n - s0);
        for (let i = 0; i < len; i++) env[s0 + i]! += a * (1 - Math.exp(-i / att)) * Math.exp(-i / dec);
        at += rand(0.2, 1.2);
        a *= rand(0.6, 0.85);
      }
      if (near) {
        const s0 = Math.floor(t * sr);
        const dec = 0.12 * sr;
        const len = Math.min(Math.floor(dec * 6), n - s0);
        for (let i = 0; i < len; i++) crack[s0 + i]! += (Math.random() * 2 - 1) * 0.5 * Math.exp(-i / dec);
      }
      t += rand(9, 18);
    }
    for (let i = 0; i < n; i++) {
      L[i] = bL[i]! * env[i]! + crack[i]!;
      R[i] = bR[i]! * env[i]! + crack[i]! * 0.8;
    }
  });
  chain(d, filter(ctx, "lowpass", 600), gain(ctx, 1), ctx.destination);
}

function buildForest(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  const dur = n / ctx.sampleRate;
  // Leaves rustling in gusts + a low wind floor
  const leaves = bed(ctx, n, pink, 0.3, out, filter(ctx, "bandpass", 1800, 0.5));
  wander(leaves.gain, dur, 0.12, 0.55, [1.5, 4], [0.8, 2]);
  bed(ctx, n, brown, 0.22, out, filter(ctx, "lowpass", 400));

  // Birdsong: a few "species", each repeating short chirp phrases
  const verb = reverb(ctx, 1.8, 4, 0.3, out);
  const birds = events(ctx, n, (L, R, sr) => {
    const species = 4;
    for (let s = 0; s < species; s++) {
      const base = rand(2200, 4200);
      const span = rand(-0.4, 0.6);
      const noteDur = rand(0.05, 0.16);
      const gap = rand(0.04, 0.12);
      const amp = rand(0.15, 0.4);
      const pan = rand(0.1, 0.9);
      let t = rand(0, 4);
      while (t < dur - 2) {
        const notes = randInt(2, 7);
        for (let j = 0; j < notes; j++) {
          const f0 = base * rand(0.92, 1.08) * (j % 2 ? 1.08 : 1);
          const f1 = f0 * (1 + span * rand(0.6, 1.2));
          const len = Math.floor(noteDur * rand(0.8, 1.2) * sr);
          const s0 = Math.floor(t * sr);
          let ph = 0;
          for (let i = 0; i < len && s0 + i < n; i++) {
            const x = i / len;
            ph += (TAU * (f0 + (f1 - f0) * x)) / sr;
            const e = Math.sin(Math.PI * x);
            const v = amp * e * e * (Math.sin(ph) + 0.15 * Math.sin(2 * ph));
            L[s0 + i]! += v * (1 - pan);
            R[s0 + i]! += v * pan;
          }
          t += len / sr + gap;
        }
        t += rand(2, 7);
      }
    }
  });
  const g = gain(ctx, 0.6);
  chain(birds, filter(ctx, "highpass", 1500), g, out);
  g.connect(verb);
}

function buildStream(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  bed(ctx, n, pink, 0.4, out, filter(ctx, "highpass", 250), filter(ctx, "lowpass", 3500));
  bed(ctx, n, brown, 0.3, out, filter(ctx, "lowpass", 500));
  // Bubbles: decaying sine whose pitch rises as it resonates
  const b = events(ctx, n, (L, R, sr) => {
    const count = Math.floor((n / sr) * 120);
    for (let k = 0; k < count; k++) {
      const start = Math.floor(Math.random() * n);
      const f0 = 300 * Math.pow(2, rand(0, 2.6));
      const rise = rand(0.5, 3);
      const tau = rand(0.004, 0.02) * sr;
      const len = Math.min(Math.floor(tau * 5), n - start);
      const amp = Math.pow(Math.random(), 2) * 0.25;
      const pan = Math.random();
      let ph = 0;
      for (let i = 0; i < len; i++) {
        ph += (TAU * f0 * (1 + (rise * i) / len)) / sr;
        const v = amp * Math.exp(-i / tau) * Math.sin(ph);
        L[start + i]! += v * (1 - pan);
        R[start + i]! += v * pan;
      }
    }
  });
  chain(b, filter(ctx, "highpass", 250), gain(ctx, 0.6), out);
}

function buildOcean(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  const dur = n / ctx.sampleRate;
  bed(ctx, n, brown, 0.25, out, filter(ctx, "lowpass", 300));

  const body = filter(ctx, "lowpass", 400);
  const bodyG = bed(ctx, n, pink, 0.08, out, body);
  const foam = filter(ctx, "highpass", 1500);
  const foamG = bed(ctx, n, pink, 0, out, foam);

  for (const p of [bodyG.gain, body.frequency, foamG.gain]) p.setValueAtTime(p.value, 0);
  let t = rand(0, 2);
  while (t < dur) {
    const period = rand(6, 11);
    const rise = period * rand(0.35, 0.5);
    const peak = rand(0.6, 1);
    bodyG.gain.setTargetAtTime(peak, t, rise / 3);
    body.frequency.setTargetAtTime(rand(1800, 3200), t, rise / 3);
    bodyG.gain.setTargetAtTime(0.08, t + rise, (period - rise) / 3);
    body.frequency.setTargetAtTime(400, t + rise, (period - rise) / 3);
    // Foam hiss as the wave breaks and washes back
    foamG.gain.setTargetAtTime(peak * 0.35, t + rise * 0.9, 0.3);
    foamG.gain.setTargetAtTime(0, t + rise + 0.6, (period - rise) / 4);
    t += period;
  }
}

function buildWind(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  const dur = n / ctx.sampleRate;
  bed(ctx, n, brown, 0.4, out, filter(ctx, "lowpass", 250));
  const band = filter(ctx, "bandpass", 500, 1.2);
  const g = bed(ctx, n, pink, 0.6, out, band);
  wander(band.frequency, dur, 250, 900, [1.5, 4], [0.6, 1.4]);
  wander(g.gain, dur, 0.2, 1, [1.5, 5], [0.8, 2]);
  const whistle = filter(ctx, "bandpass", 1200, 6);
  const wg = bed(ctx, n, pink, 0.15, out, whistle);
  wander(whistle.frequency, dur, 900, 1600, [2, 5], [0.8, 2]);
  wander(wg.gain, dur, 0, 0.3, [2, 6], [1, 2.5]);
}

function buildNight(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  bed(ctx, n, brown, 0.2, out, filter(ctx, "lowpass", 300));
  bed(ctx, n, pink, 0.05, out, filter(ctx, "bandpass", 1500, 0.7));
  const verb = reverb(ctx, 1.2, 4, 0.25, out);
  // Crickets: short sine syllables grouped into chirps, each insect at its own pitch and pace
  const c = events(ctx, n, (L, R, sr) => {
    const dur = n / sr;
    const crickets = 5;
    for (let k = 0; k < crickets; k++) {
      const w = (TAU * rand(3800, 5200)) / sr;
      const syllables = randInt(2, 4);
      const sylLen = Math.floor(rand(0.012, 0.02) * sr);
      const sylGap = Math.floor(rand(0.01, 0.018) * sr);
      const period = rand(0.45, 1.1);
      const amp = rand(0.08, 0.3);
      const pan = rand(0.05, 0.95);
      let t = rand(0, period);
      while (t < dur) {
        if (Math.random() > 0.15) {
          let s0 = Math.floor(t * sr);
          for (let s = 0; s < syllables; s++) {
            for (let i = 0; i < sylLen && s0 + i < n; i++) {
              const v = amp * Math.sin((Math.PI * i) / sylLen) * Math.sin(w * (s0 + i));
              L[s0 + i]! += v * (1 - pan);
              R[s0 + i]! += v * pan;
            }
            s0 += sylLen + sylGap;
          }
        }
        t += period * rand(0.9, 1.1);
      }
    }
  });
  const g = gain(ctx, 0.5);
  chain(c, g, out);
  g.connect(verb);
}

/** Murmuring voices: band-limited noise shaped by syllable envelopes. */
function addVoices(ctx: OfflineAudioContext, n: number, bus: AudioNode, voices: number, levelScale: number) {
  const dur = n / ctx.sampleRate;
  for (let v = 0; v < voices; v++) {
    const s = src(ctx, stereoBuffer(ctx, n, pink));
    const f1 = filter(ctx, "bandpass", rand(320, 820), 1.4);
    const f2 = filter(ctx, "bandpass", rand(1100, 2300), 2.2);
    const mix = gain(ctx, 0);
    s.connect(f1);
    s.connect(f2);
    f1.connect(mix);
    f2.connect(mix);
    const pan = ctx.createStereoPanner();
    pan.pan.value = rand(-0.8, 0.8);
    chain(mix, pan, bus);

    const level = rand(0.35, 1.0) * 1.6 * levelScale;
    const g = mix.gain;
    let t = rand(0, 2.5);
    g.setValueAtTime(0, 0);
    while (t < dur) {
      const end = Math.min(t + rand(1.8, 6), dur);
      while (t < end) {
        const syl = rand(0.11, 0.3);
        g.setTargetAtTime(level * rand(0.45, 1), t, 0.025);
        g.setTargetAtTime(level * 0.12, t + syl * 0.65, 0.04);
        t += syl;
      }
      g.setTargetAtTime(0, t, 0.08);
      t += rand(0.6, 3.2);
    }
    s.start(0);
  }
}

function buildCafe(ctx: OfflineAudioContext, n: number) {
  const dur = n / ctx.sampleRate;
  const out = gain(ctx, 1);
  out.connect(ctx.destination);

  // Shared room reverb so everything sounds distant
  const verb = reverb(ctx, 1.6, 3, 0.55, out);

  // Room tone / HVAC
  bed(ctx, n, brown, 0.45, out, filter(ctx, "lowpass", 320));

  const voiceBus = gain(ctx, 0.9);
  chain(voiceBus, filter(ctx, "lowpass", 2600), out);
  voiceBus.connect(verb);
  addVoices(ctx, n, voiceBus, 9, 1);

  // Cups, spoons and plates
  const clinkBus = gain(ctx, 0.35);
  clinkBus.connect(out);
  clinkBus.connect(verb);
  let t = rand(0.3, 1.5);
  while (t < dur - 0.6) {
    const base = rand(1900, 4600);
    const decay = rand(0.08, 0.35);
    const amp = rand(0.05, 0.22);
    const pan = ctx.createStereoPanner();
    pan.pan.value = rand(-0.9, 0.9);
    const env = gain(ctx, 0);
    chain(env, pan, clinkBus);
    for (const ratio of [1, 2.76, 5.4]) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = base * ratio * rand(0.995, 1.005);
      const pg = gain(ctx, 1 / (ratio * ratio));
      chain(o, pg, env);
      o.start(t);
      o.stop(t + decay * 6);
    }
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(amp, t + 0.002);
    env.gain.setTargetAtTime(0, t + 0.002, decay);
    // Often a second tap right after
    t += Math.random() < 0.35 ? rand(0.08, 0.25) : rand(1.2, 4.5);
  }
}

function buildOffice(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  bed(ctx, n, brown, 0.5, out, filter(ctx, "lowpass", 220));
  bed(ctx, n, pink, 0.12, out, filter(ctx, "lowpass", 900));
  const verb = reverb(ctx, 0.6, 3, 0.25, out);

  // Distant colleagues, heavily muffled
  const voiceBus = gain(ctx, 0.35);
  chain(voiceBus, filter(ctx, "lowpass", 1200), out);
  voiceBus.connect(verb);
  addVoices(ctx, n, voiceBus, 3, 0.8);

  // Keyboards and the odd mouse click
  const keys = events(ctx, n, (L, R, sr) => {
    const dur = n / sr;
    const key = (t: number, amp: number, pan: number, thumpF: number) => {
      const s0 = Math.floor(t * sr);
      const clickTau = 0.0012 * sr;
      const thumpTau = 0.006 * sr;
      const len = Math.min(Math.floor(0.04 * sr), n - s0);
      const w = (TAU * thumpF) / sr;
      for (let i = 0; i < len; i++) {
        const v = amp * ((Math.random() * 2 - 1) * Math.exp(-i / clickTau) + 0.3 * Math.sin(w * i) * Math.exp(-i / thumpTau));
        L[s0 + i]! += v * (1 - pan);
        R[s0 + i]! += v * pan;
      }
    };
    const typists = [
      { pan: 0.3, amp: 1 },
      { pan: 0.75, amp: 0.55 },
      { pan: 0.5, amp: 0.35 },
    ];
    for (const p of typists) {
      let t = rand(0, 3);
      while (t < dur - 1) {
        const burst = randInt(6, 40);
        for (let k = 0; k < burst && t < dur - 0.1; k++) {
          const space = Math.random() < 0.12;
          key(t, p.amp * rand(0.15, 0.35) * (space ? 1.3 : 1), p.pan, space ? rand(140, 180) : rand(180, 260));
          t += rand(0.08, 0.2);
        }
        if (Math.random() < 0.3) {
          t += rand(0.3, 1);
          key(t, p.amp * 0.2, p.pan, 900);
          if (Math.random() < 0.4) key(t + 0.1, p.amp * 0.18, p.pan, 900);
        }
        t += rand(1, 6);
      }
    }
  });
  const g = gain(ctx, 0.7);
  chain(keys, filter(ctx, "highpass", 120), filter(ctx, "lowpass", 6000), g, out);
  g.connect(verb);
}

function buildFireplace(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  const dur = n / ctx.sampleRate;
  const roar = bed(ctx, n, brown, 0.6, out, filter(ctx, "lowpass", 400));
  wander(roar.gain, dur, 0.35, 0.8, [0.3, 1.2], [0.1, 0.4]);
  bed(ctx, n, pink, 0.08, out, filter(ctx, "bandpass", 600, 0.7));

  const crackles = events(ctx, n, (L, R, sr) => {
    let t = 0;
    while (t < dur) {
      t += -Math.log(1 - Math.random()) * 0.07;
      const s0 = Math.floor(t * sr);
      if (s0 >= n) break;
      const pan = Math.random();
      const pop = Math.random() < 0.03;
      const len = Math.min(Math.floor((pop ? 0.02 : rand(0.0004, 0.003)) * sr), n - s0);
      const amp = pop ? 0.9 : Math.pow(Math.random(), 3) * 0.9 + 0.03;
      const tau = len / 3;
      const w = (TAU * rand(800, 1500)) / sr;
      for (let i = 0; i < len; i++) {
        const tone = pop ? 0.6 * Math.sin(w * i) : 0;
        const v = amp * Math.exp(-i / tau) * ((Math.random() * 2 - 1) + tone);
        L[s0 + i]! += v * (1 - pan);
        R[s0 + i]! += v * pan;
      }
    }
  });
  chain(crackles, filter(ctx, "highpass", 900), gain(ctx, 0.6), out);
}

function buildFan(ctx: OfflineAudioContext, n: number) {
  const out = ctx.destination;
  bed(ctx, n, brown, 0.35, out, filter(ctx, "lowpass", 300));
  // Air with a gentle blade-rate flutter
  const air = bed(ctx, n, pink, 0.5, out, filter(ctx, "highpass", 60), filter(ctx, "lowpass", 1400));
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 14;
  chain(lfo, gain(ctx, 0.06)).connect(air.gain);
  lfo.start(0);
  // Motor hum
  for (const [f, v] of [[98, 0.04], [196, 0.015]] as const) {
    const o = ctx.createOscillator();
    o.frequency.value = f;
    chain(o, gain(ctx, v), out);
    o.start(0);
  }
}

const BUILDERS: Record<ChannelId, (ctx: OfflineAudioContext, n: number) => void> = {
  rain: buildRain,
  roof: buildRoof,
  thunder: buildThunder,
  forest: buildForest,
  stream: buildStream,
  ocean: buildOcean,
  wind: buildWind,
  night: buildNight,
  cafe: buildCafe,
  office: buildOffice,
  fireplace: buildFireplace,
  fan: buildFan,
  white: buildWhite,
  pink: buildPink,
  brown: buildBrown,
};

/** Equal-power crossfade of the rendered tail into the head → seamless loop. */
function makeSeamless(rendered: AudioBuffer, loopLen: number, fadeLen: number, ctx: BaseAudioContext) {
  const out = ctx.createBuffer(rendered.numberOfChannels, loopLen, rendered.sampleRate);
  for (let c = 0; c < rendered.numberOfChannels; c++) {
    const a = rendered.getChannelData(c);
    const o = out.getChannelData(c);
    // Normalize to a consistent peak so channel trims are predictable
    let peak = 0;
    for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]!));
    const norm = peak > 0 ? 0.8 / peak : 1;
    for (let i = 0; i < loopLen; i++) {
      if (i < fadeLen) {
        const x = i / fadeLen;
        o[i] = (a[i]! * Math.sin(x * Math.PI * 0.5) + a[loopLen + i]! * Math.cos(x * Math.PI * 0.5)) * norm;
      } else {
        o[i] = a[i]! * norm;
      }
    }
  }
  return out;
}

async function renderChannel(id: ChannelId, sampleRate: number, live: BaseAudioContext) {
  const loopLen = Math.floor(LOOP_SEC[id] * sampleRate);
  const fadeLen = Math.floor(XFADE_SEC * sampleRate);
  const total = loopLen + fadeLen;
  const off = new OfflineAudioContext(2, total, sampleRate);
  BUILDERS[id](off, total);
  const rendered = await off.startRendering();
  return makeSeamless(rendered, loopLen, fadeLen, live);
}

/* ---------- live engine ---------- */

interface LiveChannel {
  gain: GainNode;
  analyser: AnalyserNode;
  source?: AudioBufferSourceNode;
  loading?: Promise<void>;
  level: number;
}

export function isSupported(): boolean {
  return typeof window !== "undefined" &&
    ("AudioContext" in window || "webkitAudioContext" in window) &&
    "OfflineAudioContext" in window;
}

export class NoiseEngine {
  ctx: AudioContext;
  master: GainNode;
  analyser: AnalyserNode;
  private channels = {} as Record<ChannelId, LiveChannel>;
  private masterLevel = 0.8;
  private meterBuf = new Float32Array(256);

  constructor() {
    const AC: typeof AudioContext =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: "playback" });
    this.master = gain(this.ctx, 0);
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    comp.attack.value = 0.02;
    comp.release.value = 0.3;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.82;
    this.analyser.minDecibels = -100;
    this.analyser.maxDecibels = -10;
    chain(this.master, comp, this.analyser, this.ctx.destination);
    for (const id of CHANNELS) {
      const g = gain(this.ctx, 0);
      const an = this.ctx.createAnalyser();
      an.fftSize = 256;
      g.connect(an);
      g.connect(this.master);
      this.channels[id] = { gain: g, analyser: an, level: 0 };
    }
  }

  get running() {
    return this.ctx.state === "running";
  }

  /** Render (once) and start the loop for a channel. Channels render on demand to save memory. */
  ensure(id: ChannelId): Promise<void> {
    const ch = this.channels[id];
    if (ch.source) return Promise.resolve();
    if (!ch.loading) {
      ch.loading = renderChannel(id, this.ctx.sampleRate, this.ctx).then((buf) => {
        const s = src(this.ctx, buf);
        s.loop = true;
        s.connect(ch.gain);
        // random start offset so loops never line up the same way twice
        s.start(0, Math.random() * buf.duration);
        ch.source = s;
      });
    }
    return ch.loading;
  }

  setVolume(id: ChannelId, value01: number) {
    const v = Math.max(0, Math.min(1, value01));
    const target = v * v * TRIM[id];
    this.channels[id].gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    if (v > 0) void this.ensure(id);
  }

  setMaster(value01: number, timeConstant = 0.08) {
    this.masterLevel = Math.max(0, Math.min(1, value01));
    if (this.running) {
      this.master.gain.setTargetAtTime(this.masterLevel * this.masterLevel, this.ctx.currentTime, timeConstant);
    }
  }

  async play() {
    await this.ctx.resume();
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.setTargetAtTime(this.masterLevel * this.masterLevel, now, 0.25);
  }

  async pause(fadeSec = 0.3) {
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + fadeSec);
    await new Promise((r) => setTimeout(r, fadeSec * 1000 + 40));
    await this.ctx.suspend();
  }

  /** RMS level 0..1 for a channel's meter. */
  level(id: ChannelId): number {
    const ch = this.channels[id];
    ch.analyser.getFloatTimeDomainData(this.meterBuf as Float32Array<ArrayBuffer>);
    let sum = 0;
    for (let i = 0; i < this.meterBuf.length; i++) sum += this.meterBuf[i]! * this.meterBuf[i]!;
    const rms = Math.sqrt(sum / this.meterBuf.length);
    ch.level = ch.level * 0.75 + Math.min(1, rms * 6) * 0.25;
    return ch.level;
  }
}

