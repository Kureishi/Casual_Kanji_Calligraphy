// Sound Engine using Web Audio API and SpeechSynthesis API

let audioCtx = null;
let brushNoiseNode = null;
let brushGainNode = null;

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
  return audioCtx;
}

// Start continuous soft paper-brush friction sound during drawing
export function startBrushSound(speed = 1) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (brushNoiseNode) return; // already playing

    // Create 1-second white noise buffer
    const bufferSize = ctx.sampleRate * 1.0;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.15;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    // Filter for soft paper texture
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800 + Math.min(speed * 300, 1200);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.value = Math.min(0.12, 0.03 + speed * 0.02);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
    brushNoiseNode = noise;
    brushGainNode = gain;
  } catch (err) {
    console.warn('Audio sound playback failed:', err);
  }
}

export function updateBrushSound(speed) {
  if (brushGainNode && audioCtx) {
    const targetGain = Math.min(0.18, 0.03 + speed * 0.03);
    brushGainNode.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.05);
  }
}

export function stopBrushSound() {
  if (brushNoiseNode) {
    try {
      brushGainNode?.gain.setTargetAtTime(0.001, audioCtx?.currentTime || 0, 0.05);
      setTimeout(() => {
        brushNoiseNode?.stop();
        brushNoiseNode?.disconnect();
        brushNoiseNode = null;
        brushGainNode = null;
      }, 60);
    } catch (err) {
      brushNoiseNode = null;
      brushGainNode = null;
    }
  }
}

// Play Taiko / Japanese Gong pass sound effect on Kanji completion
export function playPassSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // Deep Taiko Drum Sub Boom
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.6);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.7);

    // High Bell / Singing Bowl Chime
    const bellOsc = ctx.createOscillator();
    const bellGain = ctx.createGain();

    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(880, now); // A5
    bellOsc.frequency.setValueAtTime(1320, now + 0.15); // E6

    bellGain.gain.setValueAtTime(0.15, now + 0.15);
    bellGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    bellOsc.connect(bellGain);
    bellGain.connect(ctx.destination);

    bellOsc.start(now + 0.15);
    bellOsc.stop(now + 1.2);
  } catch (e) {
    console.warn('Pass sound error:', e);
  }
}

// Play Japanese TTS Speech for Kanji reading, Onyomi, Kunyomi or vocabulary words
export function speakKanji(text) {
  if (!('speechSynthesis' in window)) return;
  if (!text || text === '—') return;

  try {
    window.speechSynthesis.cancel(); // stop existing speech
    // Clean string: strip hyphens from kunyomi (e.g. "ひと-つ" -> "ひとつ"), parentheticals, and punctuation
    const cleanedText = String(text)
      .replace(/[\(（].*?[\)）]/g, '')
      .replace(/[-–—]/g, '')
      .replace(/[、,.]/g, ' ')
      .trim();

    if (!cleanedText) return;

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.88; // Clear natural Japanese educational cadence
    utterance.pitch = 1.0;
    
    // Try to find a Japanese voice
    const voices = window.speechSynthesis.getVoices();
    const jaVoice = voices.find(v => v.lang.includes('ja') || v.lang.includes('JP'));
    if (jaVoice) {
      utterance.voice = jaVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('Speech synthesis error:', err);
  }
}

export const speakReading = speakKanji;

// ─── Resonant Buddhist Temple Bell / Singing Bowl (おりん Orin / 梵鐘 Bonshō) ───
export function playTempleBell(pitch = 440) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Fundamental + shimmering harmonics for authentic singing bowl
    const freqs = [pitch, pitch * 2.76, pitch * 5.4, pitch * 8.9];
    const gains = [0.35, 0.15, 0.08, 0.03];
    const decays = [2.8, 2.0, 1.4, 0.8];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      gain.gain.setValueAtTime(gains[idx], now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decays[idx]);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + decays[idx]);
    });
  } catch (e) {
    console.warn('Temple bell audio error:', e);
  }
}

// ─── Traditional Woodblock Clapper (拍子木 Hyōshigi) ───
export function playWoodblock() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.08);

    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    filter.Q.value = 3.0;

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  } catch (e) {
    console.warn('Woodblock error:', e);
  }
}

// ─── Stroke Rhythm (間 - Ma) Metronome Timer ───
let metronomeTimer = null;

export function startMaMetronome(bpm = 45, onBeat = null) {
  stopMaMetronome();
  const intervalMs = (60 / Math.max(20, Math.min(120, bpm))) * 1000;
  
  // First beat immediate
  playTempleBell(523.25); // C5
  if (onBeat) onBeat();

  metronomeTimer = setInterval(() => {
    playTempleBell(523.25);
    if (onBeat) onBeat();
  }, intervalMs);
}

export function stopMaMetronome() {
  if (metronomeTimer) {
    clearInterval(metronomeTimer);
    metronomeTimer = null;
  }
}
