// Procedural Copyright-Free Japanese Calligraphy Music & Zen Ambient Soundscape Engine
// Powered entirely by Web Audio API — 100% royalty-free, zero network requests, offline-capable in APK

let audioCtx = null;
let masterGain = null;
let currentTrackId = 'koto'; // 'koto' | 'shakuhachi' | 'suikinkutsu' | 'gagaku'
let isPlaying = false;
let activeLoopTimer = null;
let activeNodes = [];
let volume = 0.5;

// Load stored volume and track
try {
  const savedVol = localStorage.getItem('shodo_bgm_volume');
  if (savedVol !== null) volume = parseFloat(savedVol);
  const savedTrack = localStorage.getItem('shodo_bgm_track');
  if (savedTrack) currentTrackId = savedTrack;
} catch (e) {
  // ignore
}

export const ZEN_TRACKS = [
  {
    id: 'koto',
    name: '箏の調べ (Tranquil Koto)',
    genre: 'Traditional Koto Harp',
    description: 'Tranquil plucked melodies in traditional Hirajōshi (平調子) pentatonic scale.',
    icon: 'Music'
  },
  {
    id: 'shakuhachi',
    name: '尺八と竹林 (Bamboo Flute)',
    genre: 'Shakuhachi & Mist',
    description: 'Breathy meditative flute phrases echoing through a misty bamboo grove.',
    icon: 'Wind'
  },
  {
    id: 'suikinkutsu',
    name: '水琴窟と梵鐘 (Temple Water Garden)',
    genre: 'Suikinkutsu & Bell',
    description: 'Crystalline subterranean ceramic water droplets and resonant Buddhist temple gongs.',
    icon: 'Droplets'
  },
  {
    id: 'gagaku',
    name: '雅楽の笙 (Shō Celestial Harmonies)',
    genre: 'Imperial Court Harmony',
    description: 'Ethereal shifting cluster chords of the ancient bamboo mouth organ (笙).',
    icon: 'Sun'
  },
  {
    id: 'ame_otera',
    name: '軒端の雨音 (Temple Rain)',
    genre: 'Cedar Eaves & Raindrops',
    description: 'Gentle rhythmic rain falling on cedar temple shingles, cultivating quiet concentration.',
    icon: 'CloudRain'
  },
  {
    id: 'shishiodoshi',
    name: '鹿威しと水音 (Bamboo Fountain)',
    genre: 'Garden Stream & Bamboo',
    description: 'Trickling garden water and the resonant hollow wooden knock of the bamboo fountain.',
    icon: 'Waves'
  },
  {
    id: 'fuurin',
    name: '風鈴と青嵐 (Summer Wind Chimes)',
    genre: 'Glass & Brass Chimes',
    description: 'Crystalline Japanese wind chime melodies drifting on a warm garden breeze.',
    icon: 'Sparkles'
  }
];

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  if (audioCtx && !masterGain) {
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

// ─── Track 1: Koto (箏) Physical & Additive Plucked String Synthesis ─────────────
// Hirajōshi Scale frequencies (D3, G3, A3, Bb3, D4, Eb4, G4, A4, Bb4, D5, Eb5, G5)
const HIRAJOSHI_FREQS = [
  146.83, 196.00, 220.00, 233.08, // D3, G3, A3, Bb3
  293.66, 311.13, 392.00, 440.00, 466.16, // D4, Eb4, G4, A4, Bb4
  587.33, 622.25, 783.99, 880.00  // D5, Eb5, G5, A5
];

function playKotoString(freq, duration = 3.2, isBend = false) {
  const ctx = getAudioContext();
  if (!ctx || !isPlaying) return;
  const now = ctx.currentTime;

  // Multi-harmonic additive synthesis mimicking silk strings over paulownia wood
  const harmonics = [1, 2.01, 3.02, 4.05, 5.1];
  const harmonicGains = [0.45, 0.28, 0.16, 0.08, 0.04];

  const stringGain = ctx.createGain();
  stringGain.gain.setValueAtTime(0.001, now);
  stringGain.gain.exponentialRampToValueAtTime(0.35, now + 0.015); // sharp pick attack
  stringGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  harmonics.forEach((h, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 0 ? 'triangle' : 'sine';
    const targetFreq = freq * h;
    osc.frequency.setValueAtTime(targetFreq, now);

    // Subtle Oshide (押し手) pitch bend like pressing behind the koto bridge
    if (isBend && idx === 0) {
      osc.frequency.setValueAtTime(targetFreq, now + 0.2);
      osc.frequency.linearRampToValueAtTime(targetFreq * 1.06, now + 0.6); // half-step bend
      osc.frequency.linearRampToValueAtTime(targetFreq, now + 1.2);
    }

    const hGain = ctx.createGain();
    hGain.gain.value = harmonicGains[idx];

    osc.connect(hGain);
    hGain.connect(stringGain);
    osc.start(now);
    osc.stop(now + duration);
  });

  // Paulownia wood resonator filter
  const bodyFilter = ctx.createBiquadFilter();
  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(freq * 3.5, now);
  bodyFilter.Q.value = 1.8;

  stringGain.connect(bodyFilter);
  bodyFilter.connect(masterGain);
}

// ─── Track 2: Shakuhachi (尺八) Breathy Bamboo Wind Flute ────────────────────────
function playShakuhachiPhrase(freq, duration = 4.0) {
  const ctx = getAudioContext();
  if (!ctx || !isPlaying) return;
  const now = ctx.currentTime;

  // 1. Tone oscillator with vibrato
  const osc = ctx.createOscillator();
  const toneGain = ctx.createGain();

  // Subtle bamboo vibrato
  const vibrato = ctx.createOscillator();
  const vibratoGain = ctx.createGain();
  vibrato.frequency.value = 4.2; // Hz
  vibratoGain.gain.value = freq * 0.018; // gentle depth
  vibrato.connect(osc.frequency);
  vibrato.start(now + 0.6); // vibrato begins after initial breath
  vibrato.stop(now + duration);

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 0.98, now);
  osc.frequency.exponentialRampToValueAtTime(freq, now + 0.35); // gliding up to pitch

  toneGain.gain.setValueAtTime(0.001, now);
  toneGain.gain.linearRampToValueAtTime(0.22, now + 0.5); // swelling breath attack
  toneGain.gain.setValueAtTime(0.20, now + duration - 1.2);
  toneGain.gain.linearRampToValueAtTime(0.0001, now + duration);

  osc.connect(toneGain);

  // 2. Breathy Bamboo Noise (Muraiki 息吹き)
  const bufferSize = Math.floor(ctx.sampleRate * 2.5);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.12;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.setValueAtTime(freq * 2.2, now);
  noiseFilter.Q.value = 3.5;

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.001, now);
  noiseGain.gain.linearRampToValueAtTime(0.12, now + 0.25);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.85);

  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);

  // Combine to master
  toneGain.connect(masterGain);
  noiseGain.connect(masterGain);

  osc.start(now);
  osc.stop(now + duration);
  noise.start(now);
  noise.stop(now + duration);
}

// ─── Track 3: Suikinkutsu Water Cave Drops & Temple Bell (水琴窟と梵鐘) ───────────
function playSuikinkutsuDrop() {
  const ctx = getAudioContext();
  if (!ctx || !isPlaying) return;
  const now = ctx.currentTime;

  // Random pentatonic pitch for subterranean ceramic water drop
  const dropFreqs = [880, 987.77, 1174.66, 1318.51, 1567.98, 1760.00];
  const freq = dropFreqs[Math.floor(Math.random() * dropFreqs.length)];

  const osc = ctx.createOscillator();
  const dropGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq * 1.08, now);
  osc.frequency.exponentialRampToValueAtTime(freq, now + 0.04); // subtle pitch drop

  dropGain.gain.setValueAtTime(0.001, now);
  dropGain.gain.exponentialRampToValueAtTime(0.18, now + 0.008);
  dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8); // long ceramic cave tail

  // Reverb-like chamber resonance filter
  const chamber = ctx.createBiquadFilter();
  chamber.type = 'bandpass';
  chamber.frequency.value = freq;
  chamber.Q.value = 8.0;

  osc.connect(chamber);
  chamber.connect(dropGain);
  dropGain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 1.8);
}

function playTempleGong() {
  const ctx = getAudioContext();
  if (!ctx || !isPlaying) return;
  const now = ctx.currentTime;

  // Deep Bonshō (梵鐘) bronze bell fundamental: 108 Hz + rich undertones
  const harmonics = [108, 216, 298, 432, 648];
  const decays = [8.5, 6.0, 4.5, 3.2, 2.0];
  const amps = [0.45, 0.25, 0.15, 0.08, 0.04];

  harmonics.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(amps[idx], now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.00005, now + decays[idx]);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + decays[idx]);
  });
}

// ─── Track 4: Gagaku Shō Celestial Harmonies (雅楽の笙) ──────────────────────────
// Traditional Aitake (合竹) chord intervals: 十 (Jū), 下 (Ge), 乙 (Otsu)
const SHOU_CHORDS = [
  [220.00, 293.66, 329.63, 440.00, 587.33], // D minor pentatonic cluster
  [196.00, 261.63, 329.63, 392.00, 523.25], // G serene cluster
  [220.00, 329.63, 440.00, 493.88, 659.25], // A meditative chord
  [146.83, 220.00, 293.66, 392.00, 440.00]  // D deep shrine chord
];

let currentChordIdx = 0;

function playGagakuChord(duration = 7.5) {
  const ctx = getAudioContext();
  if (!ctx || !isPlaying) return;
  const now = ctx.currentTime;

  const chord = SHOU_CHORDS[currentChordIdx % SHOU_CHORDS.length];
  currentChordIdx++;

  const chordGain = ctx.createGain();
  chordGain.gain.setValueAtTime(0.0001, now);
  chordGain.gain.linearRampToValueAtTime(0.18, now + 2.5); // long slow swell like breathing in
  chordGain.gain.setValueAtTime(0.18, now + duration - 2.5);
  chordGain.gain.linearRampToValueAtTime(0.0001, now + duration);

  chord.forEach((freq) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';

    // Soft high-shelf filter to give mellow reed texture of the bamboo pipes
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 2.2, now);
    filter.Q.value = 1.2;

    osc.frequency.setValueAtTime(freq, now);

    osc.connect(filter);
    filter.connect(chordGain);

    osc.start(now);
    osc.stop(now + duration);
  });

  chordGain.connect(masterGain);
}

// ─── Generative Music Directors ──────────────────────────────────────────────
let stepCounter = 0;

function loopKoto() {
  if (!isPlaying) return;

  // Classical contemplative phrasing with natural pauses (間 - Ma)
  const isPause = stepCounter % 8 === 0;
  const isArpeggio = stepCounter % 4 === 2;

  if (isArpeggio) {
    // 3-note cascading grace stroke (流し爪 Nagashitsume)
    const baseIdx = Math.floor(Math.random() * (HIRAJOSHI_FREQS.length - 4));
    playKotoString(HIRAJOSHI_FREQS[baseIdx], 2.8);
    setTimeout(() => {
      if (isPlaying) playKotoString(HIRAJOSHI_FREQS[baseIdx + 2], 2.6);
    }, 180);
    setTimeout(() => {
      if (isPlaying) playKotoString(HIRAJOSHI_FREQS[baseIdx + 3], 3.5, true);
    }, 380);
  } else if (!isPause) {
    const randIdx = Math.floor(Math.random() * HIRAJOSHI_FREQS.length);
    const freq = HIRAJOSHI_FREQS[randIdx];
    const isBend = Math.random() > 0.65;
    playKotoString(freq, 3.4, isBend);
  }

  stepCounter++;
  const nextInterval = isPause ? 2400 + Math.random() * 1200 : 900 + Math.random() * 800;
  activeLoopTimer = setTimeout(loopKoto, nextInterval);
}

const SHAKUHACHI_PITCHES = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33]; // D4, F4, G4, A4, C5, D5

function loopShakuhachi() {
  if (!isPlaying) return;

  const freq = SHAKUHACHI_PITCHES[Math.floor(Math.random() * SHAKUHACHI_PITCHES.length)];
  const duration = 3.5 + Math.random() * 2.0;
  playShakuhachiPhrase(freq, duration);

  const silence = 2000 + Math.random() * 2500;
  activeLoopTimer = setTimeout(loopShakuhachi, (duration * 1000) + silence);
}

let gongCountdown = 0;

function loopSuikinkutsu() {
  if (!isPlaying) return;

  playSuikinkutsuDrop();

  gongCountdown++;
  if (gongCountdown % 7 === 1) {
    playTempleGong();
  }

  // Irregular organic water drop intervals
  const nextDrop = 600 + Math.random() * 1800;
  activeLoopTimer = setTimeout(loopSuikinkutsu, nextDrop);
}

function loopGagaku() {
  if (!isPlaying) return;

  const duration = 8.0;
  playGagakuChord(duration);

  // Overlapping breath chords
  activeLoopTimer = setTimeout(loopGagaku, 6800);
}

// ─── Track 5: Temple Rain (軒端の雨音) ───────────────────────────────────────
function playRaindropSound() {
  const ctx = getAudioContext();
  if (!ctx || !isPlaying) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const freq = 450 + Math.random() * 1100;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.05);

  gain.gain.setValueAtTime(0.025 + Math.random() * 0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 0.08);
}

function loopRain() {
  if (!isPlaying) return;
  const count = Math.floor(Math.random() * 3) + 1;
  for (let i = 0; i < count; i++) {
    setTimeout(playRaindropSound, Math.random() * 140);
  }
  activeLoopTimer = setTimeout(loopRain, 90 + Math.random() * 180);
}

// ─── Track 6: Shishiodoshi (鹿威しと水音) ────────────────────────────────────
function playBambooClack() {
  const ctx = getAudioContext();
  if (!ctx || !isPlaying) return;
  const now = ctx.currentTime;

  // Hollow wooden knock resonance
  [380, 760, 1140].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.8, now + 0.14);

    const vol = idx === 0 ? 0.32 : 0.16;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + 0.28);
  });

  // Flowing water drops following the knock
  for (let w = 0; w < 4; w++) {
    setTimeout(() => {
      if (isPlaying) playSuikinkutsuDrop();
    }, 280 + w * 240);
  }
}

function loopShishiodoshi() {
  if (!isPlaying) return;
  playBambooClack();
  activeLoopTimer = setTimeout(loopShishiodoshi, 6200 + Math.random() * 2200);
}

// ─── Track 7: Wind Chimes (風鈴と青嵐) ──────────────────────────────────────
const FUURIN_FREQS = [1567.98, 1760.00, 2093.00, 2349.32, 2793.83, 3135.96];

function playFuurinChime(freq) {
  const ctx = getAudioContext();
  if (!ctx || !isPlaying) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.12 + Math.random() * 0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 2.6);
}

function loopFuurin() {
  if (!isPlaying) return;
  const isCluster = Math.random() > 0.45;
  const notesCount = isCluster ? Math.floor(Math.random() * 3) + 2 : 1;
  for (let i = 0; i < notesCount; i++) {
    const f = FUURIN_FREQS[Math.floor(Math.random() * FUURIN_FREQS.length)];
    setTimeout(() => {
      if (isPlaying) playFuurinChime(f);
    }, i * (110 + Math.random() * 120));
  }
  activeLoopTimer = setTimeout(loopFuurin, 1800 + Math.random() * 3000);
}

// ─── Public Control API ──────────────────────────────────────────────────────
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((fn) => fn({ isPlaying, currentTrackId, volume }));
}

export function subscribeZenBgm(fn) {
  listeners.add(fn);
  fn({ isPlaying, currentTrackId, volume });
  return () => listeners.delete(fn);
}

export function startZenBgm(trackId = null) {
  if (trackId) {
    currentTrackId = trackId;
    try {
      localStorage.setItem('shodo_bgm_track', trackId);
    } catch (e) {}
  }

  stopZenBgm(false);
  isPlaying = true;
  stepCounter = 0;
  gongCountdown = 0;

  getAudioContext();

  if (currentTrackId === 'koto') {
    loopKoto();
  } else if (currentTrackId === 'shakuhachi') {
    loopShakuhachi();
  } else if (currentTrackId === 'suikinkutsu') {
    loopSuikinkutsu();
  } else if (currentTrackId === 'gagaku') {
    loopGagaku();
  } else if (currentTrackId === 'ame_otera') {
    loopRain();
  } else if (currentTrackId === 'shishiodoshi') {
    loopShishiodoshi();
  } else if (currentTrackId === 'fuurin') {
    loopFuurin();
  }

  notifyListeners();
}

export function stopZenBgm(notify = true) {
  isPlaying = false;
  if (activeLoopTimer) {
    clearTimeout(activeLoopTimer);
    activeLoopTimer = null;
  }
  if (notify) notifyListeners();
}

export function toggleZenBgm() {
  if (isPlaying) {
    stopZenBgm();
  } else {
    startZenBgm();
  }
}

export function setZenBgmTrack(trackId) {
  const wasPlaying = isPlaying;
  currentTrackId = trackId;
  try {
    localStorage.setItem('shodo_bgm_track', trackId);
  } catch (e) {}

  if (wasPlaying) {
    startZenBgm(trackId);
  } else {
    notifyListeners();
  }
}

export function setZenBgmVolume(newVolume) {
  volume = Math.max(0, Math.min(1, newVolume));
  try {
    localStorage.setItem('shodo_bgm_volume', String(volume));
  } catch (e) {}

  if (masterGain && audioCtx) {
    masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);
  }
  notifyListeners();
}

export function getZenBgmState() {
  return {
    isPlaying,
    currentTrackId,
    volume,
    currentTrack: ZEN_TRACKS.find((t) => t.id === currentTrackId) || ZEN_TRACKS[0]
  };
}
