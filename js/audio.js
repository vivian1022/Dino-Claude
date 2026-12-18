/* Dino Land — all sounds are synthesized with the Web Audio API (no files needed) */
const Sound = (() => {
  let ctx = null, master, sfx, music, noiseBuf;
  let musicOn = true, voiceOn = true, musicTimer = null, step = 0, nextTime = 0;
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
    music = ctx.createGain(); music.gain.value = 0.16; music.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // envelope helper
  function env(g, t, vol, a, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  function tone({ type = 'sine', f0 = 440, f1 = null, dur = 0.3, vol = 0.3, a = 0.01, delay = 0, out = sfx, filter = null, vib = 0, vibRate = 6 }) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = vibRate; lg.gain.value = vib;
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    let node = o;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || 'lowpass'; f.Q.value = filter.q || 1;
      f.frequency.setValueAtTime(filter.f0, t);
      if (filter.f1) f.frequency.exponentialRampToValueAtTime(filter.f1, t + dur);
      o.connect(f); node = f;
    }
    node.connect(g); g.connect(out);
    env(g, t, vol, a, dur);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise({ dur = 0.3, vol = 0.3, f0 = 1000, f1 = null, type = 'bandpass', q = 1, delay = 0, a = 0.01, out = sfx }) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    env(g, t, vol, a, dur);
    s.start(t); s.stop(t + dur + 0.05);
  }

  /* ---------- dinosaur voices ---------- */
  const voices = {
    roar(p, baby) {
      const d = baby ? 0.45 : 1.0, f = baby ? 2.2 : 1;
      tone({ type: 'sawtooth', f0: 150 * p * f, f1: 70 * p * f, dur: d, vol: 0.35, a: 0.08, filter: { f0: 1200, f1: 300 }, vib: 18, vibRate: 28 });
      tone({ type: 'square', f0: 110 * p * f, f1: 55 * p * f, dur: d, vol: 0.12, a: 0.08, filter: { f0: 700, f1: 200 }, vib: 10, vibRate: 31 });
      noise({ dur: d * 0.9, vol: 0.25, f0: 500, f1: 200, q: 0.8, a: 0.06 });
    },
    honk(p, baby) {
      const f = baby ? 2 : 1, d = baby ? 0.3 : 0.55;
      [0, 0.35].forEach((dl) => {
        tone({ type: 'sawtooth', f0: 200 * p * f, f1: 240 * p * f, dur: d, vol: 0.22, a: 0.04, delay: dl, filter: { type: 'bandpass', f0: 900, q: 2 } });
        tone({ type: 'sawtooth', f0: 203 * p * f, f1: 236 * p * f, dur: d, vol: 0.15, a: 0.04, delay: dl, filter: { type: 'bandpass', f0: 600, q: 2 } });
      });
    },
    trumpet(p, baby) {
      const f = baby ? 1.8 : 1;
      [0, 0.5].forEach((dl, i) => {
        tone({ type: 'sawtooth', f0: (i ? 260 : 196) * p * f, f1: (i ? 300 : 220) * p * f, dur: 0.45, vol: 0.25, a: 0.06, delay: dl, filter: { f0: 1800, f1: 1200 }, vib: 6, vibRate: 7 });
        tone({ type: 'square', f0: (i ? 130 : 98) * p * f, dur: 0.45, vol: 0.06, a: 0.06, delay: dl, filter: { f0: 800 } });
      });
    },
    screech(p, baby) {
      const f = baby ? 1.5 : 1;
      [0, 0.22].forEach((dl) => tone({ type: 'square', f0: 1400 * p * f, f1: 700 * p * f, dur: 0.2, vol: 0.12, delay: dl, filter: { f0: 3000 } }));
      tone({ type: 'sine', f0: 1800 * p * f, f1: 900 * p * f, dur: 0.4, vol: 0.15, delay: 0.45, vib: 40, vibRate: 20 });
    },
    chirp(p, baby) {
      const f = baby ? 1.4 : 1;
      [0, 0.12, 0.24].forEach((dl) => tone({ type: 'sine', f0: 900 * p * f, f1: 1700 * p * f, dur: 0.1, vol: 0.25, delay: dl }));
      tone({ type: 'triangle', f0: 1300 * p * f, f1: 600 * p * f, dur: 0.25, vol: 0.2, delay: 0.38 });
    },
    grunt(p, baby) {
      const f = baby ? 2.2 : 1;
      [0, 0.28].forEach((dl) => {
        tone({ type: 'square', f0: 100 * p * f, f1: 70 * p * f, dur: 0.22, vol: 0.2, delay: dl, filter: { f0: 600 } });
        noise({ dur: 0.18, vol: 0.12, f0: 300, delay: dl });
      });
    },
  };

  function dinoVoice(sp, baby) { init(); (voices[sp.sound] || voices.roar)(sp.pitch, baby); }

  /* ---------- effects ---------- */
  const fx = {
    tap() { tone({ type: 'sine', f0: 660, f1: 990, dur: 0.12, vol: 0.2 }); },
    pop() { tone({ type: 'sine', f0: 300, f1: 900, dur: 0.12, vol: 0.3 }); noise({ dur: 0.06, vol: 0.2, f0: 3000 }); },
    munch() { [0, 0.16, 0.32].forEach((dl) => noise({ dur: 0.08, vol: 0.4, f0: 1400, type: 'lowpass', delay: dl })); tone({ type: 'sine', f0: 523, f1: 784, dur: 0.15, vol: 0.15, delay: 0.5 }); },
    yuck() { tone({ type: 'sawtooth', f0: 320, f1: 180, dur: 0.5, vol: 0.18, filter: { f0: 900 }, vib: 25, vibRate: 12 }); },
    splash() { noise({ dur: 0.7, vol: 0.45, f0: 4000, f1: 300, type: 'lowpass' }); tone({ type: 'sine', f0: 900, f1: 300, dur: 0.2, vol: 0.1 }); },
    boing() { tone({ type: 'sine', f0: 180, f1: 620, dur: 0.28, vol: 0.3, vib: 30, vibRate: 18 }); },
    whee() { tone({ type: 'sine', f0: 1100, f1: 420, dur: 0.8, vol: 0.18, vib: 20, vibRate: 9 }); },
    swing() { tone({ type: 'triangle', f0: 523, f1: 659, dur: 0.25, vol: 0.08 }); },
    hatch() {
      noise({ dur: 0.08, vol: 0.4, f0: 2500 }); noise({ dur: 0.08, vol: 0.4, f0: 2000, delay: 0.12 });
      [72, 76, 79, 84].forEach((n, i) => tone({ type: 'triangle', f0: midi(n), dur: 0.25, vol: 0.2, delay: 0.25 + i * 0.09 }));
    },
    grow() { [67, 72, 76, 79, 84, 88].forEach((n, i) => tone({ type: 'triangle', f0: midi(n), dur: 0.2, vol: 0.18, delay: i * 0.07 })); },
    happy() { [76, 79, 84].forEach((n, i) => tone({ type: 'sine', f0: midi(n), dur: 0.18, vol: 0.15, delay: i * 0.08 })); },
    sad() { [72, 67, 64, 60].forEach((n, i) => tone({ type: 'triangle', f0: midi(n), dur: 0.4, vol: 0.18, delay: i * 0.3 })); },
    rumble() { tone({ type: 'sine', f0: 70, f1: 50, dur: 0.6, vol: 0.2 }); tone({ type: 'sine', f0: 80, f1: 55, dur: 0.5, vol: 0.15, delay: 0.5 }); },
    magic() { [84, 88, 91, 96, 91, 96].forEach((n, i) => tone({ type: 'sine', f0: midi(n), dur: 0.15, vol: 0.12, delay: i * 0.06 })); },
    volcano() { noise({ dur: 1.8, vol: 0.5, f0: 200, f1: 60, type: 'lowpass', a: 0.2 }); tone({ type: 'sine', f0: 60, f1: 35, dur: 1.6, vol: 0.4 }); },
    fish() { tone({ type: 'sine', f0: 400, f1: 1200, dur: 0.2, vol: 0.2 }); fx.splash(); },
    leaves() { [0, 0.1, 0.2].forEach((dl) => noise({ dur: 0.15, vol: 0.15, f0: 5000, type: 'highpass', delay: dl })); },
    giggle() { [0, 0.1, 0.2, 0.3].forEach((dl, i) => tone({ type: 'sine', f0: 700 + i * 80, f1: 500 + i * 80, dur: 0.08, vol: 0.15, delay: dl })); },
    rain() { noise({ dur: 2.5, vol: 0.15, f0: 6000, type: 'highpass', a: 0.4 }); },
  };
  function play(name) { init(); if (fx[name]) fx[name](); }

  /* ---------- background music: a happy little loop ---------- */
  const BPM = 104, EIGHTH = 60 / BPM / 2;
  const _ = null;
  const MEL = [
    72, _, 76, _, 79, 76, 79, _,   81, _, 79, 76, 72, _, 76, _,
    77, _, 81, _, 84, 81, 77, _,   79, _, 74, 76, 79, _, _, _,
    72, 76, 79, 84, 79, 76, 72, _, 69, 72, 76, 81, 76, 72, 69, _,
    77, 76, 74, 72, 74, _, 79, _,  72, _, 76, _, 72, _, _, _,
  ];
  const CHORDS = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [48, 60, 64, 67]];

  function scheduleStep(i, t) {
    const bar = Math.floor(i / 8) % 8, s = i % 8;
    let ch = CHORDS[bar];
    if (bar === 6 && s >= 4) ch = [43, 55, 59, 62];
    const m = MEL[i % 64];
    const at = t - ctx.currentTime;
    if (m) tone({ type: 'triangle', f0: midi(m), dur: EIGHTH * 1.6, vol: 0.35, a: 0.005, delay: at, out: music });
    if (m && s % 2 === 0) tone({ type: 'sine', f0: midi(m + 12), dur: EIGHTH * 0.8, vol: 0.06, a: 0.005, delay: at, out: music });
    if (s === 0 || s === 4) {
      tone({ type: 'sine', f0: midi(ch[0]), dur: EIGHTH * 3, vol: 0.45, a: 0.01, delay: at, out: music });
      tone({ type: 'sine', f0: 120, f1: 50, dur: 0.12, vol: 0.35, delay: at, out: music });
    }
    if (s === 2 || s === 6) ch.slice(1).forEach((n, k) => tone({ type: 'triangle', f0: midi(n), dur: EIGHTH * 1.2, vol: 0.09, a: 0.005, delay: at + k * 0.012, out: music }));
    if (s % 2 === 1) noise({ dur: 0.05, vol: 0.06, f0: 8000, type: 'highpass', delay: at, out: music });
  }

  function startMusic() {
    init(); if (!ctx || musicTimer) return;
    nextTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(() => {
      while (nextTime < ctx.currentTime + 0.25) { scheduleStep(step, nextTime); step++; nextTime += EIGHTH; }
    }, 50);
  }
  function stopMusic() { clearInterval(musicTimer); musicTimer = null; }
  function setMusic(on) { musicOn = on; on ? startMusic() : stopMusic(); }

  /* ---------- talking (browser text-to-speech) ---------- */
  let voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
    voice = vs.find((v) => /samantha|female|zira|karen|moira|tessa|google us english/i.test(v.name)) || vs[0] || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text, delay = 0) {
    if (!voiceOn || !('speechSynthesis' in window)) return;
    setTimeout(() => {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.rate = 0.92; u.pitch = 1.25; u.volume = 1;
      speechSynthesis.speak(u);
    }, delay);
  }
  function setVoice(on) { voiceOn = on; if (!on && 'speechSynthesis' in window) speechSynthesis.cancel(); }

  return { init, play, dinoVoice, startMusic, setMusic, speak, setVoice, get musicOn() { return musicOn; }, get voiceOn() { return voiceOn; } };
})();
