// Arus Rempah — procedural audio. Every sound is synthesized with WebAudio:
// card whooshes, kris hits, block clinks, coins, and a slow gamelan-flavoured
// pentatonic loop (metallophone plucks over a low gong) that runs under play.

let ctx = null, master = null, musicGain = null, muted = false, musicTimer = null, step = 0;

export function audioReady() { return !!ctx; }
export function isMuted() { return muted; }

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = 0.34;
  musicGain.connect(master);
  startMusic();
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.linearRampToValueAtTime(m ? 0 : 0.9, ctx.currentTime + 0.12);
  return muted;
}

function tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, delay = 0, dest = null } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(dest || master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { vol = 0.18, freq = 1200, q = 0.8, delay = 0, slideTo = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

// Metallophone pluck: bright fundamental + inharmonic partials, long ring.
function pluck(freq, vol = 0.16, delay = 0, dest = musicGain) {
  tone(freq, 1.6, { type: 'sine', vol, delay, dest });
  tone(freq * 2.76, 0.7, { type: 'sine', vol: vol * 0.32, delay, dest });
  tone(freq * 5.4, 0.28, { type: 'sine', vol: vol * 0.12, delay, dest });
}
function gong(freq = 98, vol = 0.22, delay = 0) {
  tone(freq, 3.4, { type: 'sine', vol, delay, dest: musicGain });
  tone(freq * 1.5, 2.4, { type: 'sine', vol: vol * 0.5, delay, dest: musicGain });
  tone(freq * 2.02, 1.6, { type: 'sine', vol: vol * 0.3, delay, dest: musicGain });
}

// Pelog-ish scale on D; a slow 16-step cycle, sparse by design.
const SCALE = [293.66, 311.13, 349.23, 440.0, 466.16, 587.33, 622.25, 698.46];
const MELODY = [4, -1, 5, 4, 2, -1, 3, 2, 1, -1, 2, 3, 4, -1, -1, -1,
                5, -1, 6, 5, 4, -1, 3, 2, 3, -1, 2, 1, 0, -1, -1, -1];
function startMusic() {
  if (musicTimer) return;
  const tick = () => {
    if (!ctx) return;
    const note = MELODY[step % MELODY.length];
    if (note >= 0) pluck(SCALE[note], 0.13 + (step % 4 === 0 ? 0.05 : 0));
    if (step % 16 === 0) gong(98, 0.2);
    if (step % 16 === 8) gong(146.83, 0.1);
    if (step % 4 === 2) pluck(SCALE[0] / 2, 0.07);
    step++;
    musicTimer = setTimeout(tick, 460);
  };
  tick();
}

export const sfx = {
  click() { tone(660, 0.07, { type: 'triangle', vol: 0.14 }); },
  hover() { tone(880, 0.05, { type: 'sine', vol: 0.045 }); },
  card() { noise(0.16, { vol: 0.13, freq: 900, slideTo: 2600, q: 1.4 }); },
  draw() { noise(0.1, { vol: 0.07, freq: 1400, slideTo: 2200, q: 1.2 }); },
  shuffle() { for (let i = 0; i < 5; i++) noise(0.07, { vol: 0.06, freq: 1100 + i * 260, q: 1.6, delay: i * 0.055 }); },
  hit(big = false) {
    noise(0.14, { vol: big ? 0.3 : 0.2, freq: 700, slideTo: 180, q: 0.7 });
    tone(big ? 90 : 120, 0.22, { type: 'sine', vol: big ? 0.34 : 0.22, slide: -50 });
  },
  slash() { noise(0.18, { vol: 0.16, freq: 3200, slideTo: 700, q: 2.2 }); },
  block() { tone(1180, 0.16, { type: 'triangle', vol: 0.14 }); tone(1760, 0.22, { type: 'sine', vol: 0.1, delay: 0.03 }); },
  poison() { tone(420, 0.3, { type: 'sawtooth', vol: 0.05, slide: -220 }); },
  burn() { noise(0.4, { vol: 0.14, freq: 500, slideTo: 1400, q: 0.6 }); },
  coin() { tone(1320, 0.09, { type: 'square', vol: 0.06 }); tone(1760, 0.16, { type: 'square', vol: 0.06, delay: 0.07 }); },
  heal() { [523.25, 659.25, 783.99].forEach((f, i) => pluck(f, 0.12, i * 0.09, master)); },
  power() { [392, 523.25, 659.25, 1046.5].forEach((f, i) => pluck(f, 0.11, i * 0.07, master)); },
  hurt() { tone(160, 0.28, { type: 'sawtooth', vol: 0.16, slide: -70 }); noise(0.2, { vol: 0.14, freq: 500, slideTo: 160 }); },
  death() { tone(300, 0.7, { type: 'triangle', vol: 0.18, slide: -230 }); noise(0.5, { vol: 0.1, freq: 600, slideTo: 120 }); },
  victory() { [587.33, 698.46, 880, 1174.66, 880, 1174.66].forEach((f, i) => pluck(f, 0.16, i * 0.16, master)); gong(98, 0.26, 0.1); },
  defeat() { [440, 349.23, 293.66, 220].forEach((f, i) => tone(f, 0.9, { type: 'triangle', vol: 0.16, delay: i * 0.34 })); },
  sail() { noise(0.8, { vol: 0.08, freq: 400, slideTo: 900, q: 0.5 }); gong(130.81, 0.18, 0.15); },
};
