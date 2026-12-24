/* Tactical Bio-Rhythm: DTx prototype. React 18 (UMD global) + Tailwind (CDN). No external assets. */

/* ===================== TUNING =====================
   The tap chimes are a pentatonic scale built on this note (Hz). Change it to match the key of the MP3.
   220 = A3, 246.94 = B3, 261.63 = C4, 293.66 = D4, 329.63 = E4, 349.23 = F4, 392 = G4. Halve or double it to move an octave. */
const BASE_FREQ = 220; // Change this number to tune the taps to the MP3
/* Root, major 2nd, major 3rd, perfect 5th, major 6th (just intonation), over two octaves */
const PENT_RATIOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
/* optional quick test without editing: add #freq=261.63 to the page address */
const PITCH = (() => { try { const m = /freq=([0-9.]+)/.exec(location.hash + location.search); return m && +m[1] > 20 ? +m[1] : BASE_FREQ; } catch (e) { return BASE_FREQ; } })();
/* ================================================== */
const { useState, useEffect, useRef, useContext } = React;

/* ---------- helpers ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * t));
};
const lerp = (c, h2, t) => { const B = hex(h2); return c.map((v, i) => Math.round(v + (B[i] - v) * t)); };
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const store = {
  get(k, d) { try { const v = localStorage.getItem('dtx_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('dtx_' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
};
/* ---------- language: English / Hebrew (layout stays left-to-right, text direction is detected per paragraph) ---------- */
let LANG = store.get('lang', 'en') === 'he' ? 'he' : 'en';
const PRIVACY_URL = 'https://fuzzle-studio.github.io/GetTheBalanceWave/privacy-balance-wave.html';
const HE = {
  'Zen garden': 'גן זן', 'Dark pool': 'בריכה כהה', 'River stones': 'אבני נחל', 'Lotus': 'לוטוס', 'Bonsai': 'בונסאי', 'Fireflies': 'גחליליות', 'Koi': 'קוי', 'Moon': 'ירח',
  'Your garden begins after your first game.': 'הגן שלך מתחיל לצמוח אחרי המשחק הראשון.',
  'Start game': 'התחלת משחק', 'About the game': 'אודות המשחק', 'Privacy policy': 'מדיניות פרטיות',
  'How are you feeling right now?': 'איך הרגשתך כרגע?', 'Calm': 'רגוע', 'Stressed': 'לחוץ', 'Start': 'התחלה',
  'Move the slider to continue': 'הזיזו את המחוון כדי להמשיך',
  'Breathe with the circle': 'נשמו עם המעגל', 'Baseline captured:': 'קו הבסיס נקלט:', 'Rate captured:': 'הקצב נקלט:', 'One more slow breath': 'עוד נשימה איטית אחת',
  'Breathe in': 'שאפו', 'Breathe out': 'נשפו', 'Breathe in...': 'שאפו...',
  'Please hold the device steady to measure your breathing rate using the gyroscope.': 'אנא החזיקו את המכשיר יציב כדי למדוד את קצב הנשימה באמצעות הג׳ירוסקופ.',
  'Hold steady': 'שמרו על יציבות', "Let's find your rhythm. Hold steady": 'בואו נמצא את הקצב שלכם. שמרו על יציבות',
  "A little too much movement. Let's try again.": 'קצת יותר מדי תנועה. ננסה שוב.',
  'Tap with your left thumb': 'הקישו עם האגודל השמאלי', 'Tap with your right thumb': 'הקישו עם האגודל הימני', 'Balance': 'איזון',
  'Continue': 'המשך', 'Pre-Game:': 'לפני המשחק:', 'Post-Game:': 'אחרי המשחק:',
  'Clinical report': 'דוח קליני', 'Avg reaction time': 'זמן תגובה ממוצע', 'Tremors': 'רעידות', 'Stress phenotype': 'פנוטיפ לחץ',
  'Stabilized': 'התייצבו', 'Variable': 'משתנות', 'No sensor data': 'אין נתוני חיישן', 'Down-regulated': 'ירידה בלחץ', 'Elevated': 'מוגבר', 'Steady': 'יציב',
  'When your heart and mind are completely peaceful like water, no movement of the enemy can remain hidden.': 'כאשר לבך ונפשך שלווים לגמרי כמו מים, שום תנועה של האויב לא תוכל להישאר נסתרת.',
  'Yagyu Munenori': 'יאגיו מוננורי',
  'Grounding Exercise': 'תרגיל הארקה', 'In for 4, out for 6. Let your shoulders drop.': 'שאיפה למשך 4, נשיפה למשך 6. תנו לכתפיים לרדת.',
  'Call Therapist': 'התקשרות למטפל/ת', 'Emergency Hotline': 'קו חירום',
  'Your therapist’s number appears here once your clinic links your account.': 'מספר הטלפון של המטפל/ת יופיע כאן לאחר שהמרפאה תקשר את החשבון שלכם.',
  'Israel: Eran 1201 (24/7 emotional first aid). Emergency: 101 (Magen David Adom) or 100 (police). Replace with your local line in a real build.': 'ישראל: ער״ן 1201 (עזרה ראשונה נפשית, 24/7). חירום: 101 (מגן דוד אדום) או 100 (משטרה).',
  'combo': 'קומבו', 'left': 'שמאל', 'right': 'ימין', 'Music Tempo': 'קצב המוזיקה', 'Sweep': 'מעבר',
  'Finding your rhythm': 'מוצאים את הקצב', 'In sync with the light': 'בסנכרון עם האור', 'Settling back in': 'חוזרים לשקט',
  'Zen mode': 'מצב זן', 'Tap again to end': 'הקישו שוב כדי לסיים',
  'Follow the rhythm of the light.': 'עקבו אחר קצב האור.', 'Tap left or right as it reaches the edge.': 'הקישו שמאלה או ימינה כשהוא מגיע לקצה.',
  'Clinical telemetry · live': 'טלמטריה קלינית · בזמן אמת',
  'Reaction Time (Touch Screen)': 'זמן תגובה (מסך מגע)', 'Dwell Time (Touch Screen)': 'זמן לחיצה (מסך מגע)', 'Tremors (Device Gyroscope)': 'רעידות (ג׳ירוסקופ)',
  'Reaction Time Measured': 'זמן תגובה נמדד', 'Micro-tremors Logged': 'מיקרו-רעידות נרשמו', 'Touch Dwell Time': 'זמן לחיצה',
  'Deeper': 'עמוק יותר', 'Perfect!': 'מושלם!', 'Flow': 'זרימה',
  'Heavy Touch ➔ Sensory Flattened': 'מגע כבד ➔ הגירוי החושי הוקל',
  'Relaxed Touch ➔ Sensory Enriched': 'מגע רגוע ➔ העושר החושי גדל',
  'Stress Detected ➔ Pattern Simplified': 'זוהה לחץ ➔ התבנית הופשטה',
  'Stress Detected ➔ Pendulum Speed Decreased': 'זוהה לחץ ➔ מהירות המטוטלת פחתה',
  'Stable Reaction Time ➔ Pendulum Speed Decreased': 'זמן תגובה יציב ➔ מהירות המטוטלת פחתה',
  'Close': 'סגירה', 'Previous': 'הקודם', 'Next': 'הבא', 'Back to dashboard': 'חזרה למסך הבית',
  'Demo controls · in the game, tap the left or right half, or use the ← → keys · drag the faint slider on the right edge (or ↑ ↓) to fake stress': 'בקרות הדגמה · במשחק הקישו על החצי השמאלי או הימני, או השתמשו במקשים ← → · גררו את המחוון הדהוי בקצה הימני (או ↑ ↓) כדי לדמות לחץ',
};
const tr = (x) => (LANG === 'he' && HE[x]) || x;
const unitBpm = () => (LANG === 'he' ? 'נשימות/דק׳' : 'BPM');
/* clinical speed rule: one sweep edge to edge never takes less than this, so the pendulum can only ever get slower than the baseline */
const MIN_DURATION_MS = 2000;
const SESSION_SECONDS = typeof location !== 'undefined' && location.hash === '#demo' ? 30 : 180;
const SLOT_U = [0.04, 0.17, 0.3, 0.41, 0.59, 0.7, 0.83, 0.96];
const C = { ice: '#8fc8ff', orange: '#f2a65a', mint: '#8ff0c8', mintWhite: '#dcfff0', trackA: '#4a78c8', trackB: '#a08ae0', gray: '#8b93a8' };

/* ---------- Gyroscope (digital phenotyping) ---------- */
const Gyro = {
  supported: false, last: 0, listening: false, collecting: false, samples: [],
  baseline: 0.9, simulated: true, touchBase: { radius: 0, dwell: 0 }, perm: null, pending: null, lastAcc: null,
  onMotion(e) {
    let m = null;
    const r = e.rotationRate;
    if (r && r.alpha != null) m = Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0);
    else {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (a && a.x != null) {
        const v = [a.x || 0, a.y || 0, a.z || 0];
        if (Gyro.lastAcc) m = Math.hypot(v[0] - Gyro.lastAcc[0], v[1] - Gyro.lastAcc[1], v[2] - Gyro.lastAcc[2]) * 8;
        Gyro.lastAcc = v;
      }
    }
    if (m == null) return;
    Gyro.supported = true;
    Gyro.last = m;
    if (Gyro.collecting) Gyro.samples.push(m);
  },
  /* live reading; on a desktop without a motion sensor a small simulated value (scaled by stress) keeps the demo alive */
  read(stress = 25) {
    if (Gyro.supported) return Gyro.last;
    return Math.max(0.05, (0.5 + 0.9 * clamp(stress / 100, 0, 1)) * (0.7 + 0.6 * Math.random()));
  },
  attach() {
    if (!Gyro.listening) { window.addEventListener('devicemotion', Gyro.onMotion); Gyro.listening = true; }
  },
  /* iOS 13+ needs the permission prompt inside a direct tap, so this is called from the very first button the user presses */
  enable() {
    if (Gyro.pending) return Gyro.pending;
    Gyro.pending = (async () => {
      try {
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function' && Gyro.perm !== 'granted') {
          Gyro.perm = await DeviceMotionEvent.requestPermission();
          if (Gyro.perm !== 'granted') return;
        }
        if (!Gyro.listening) {
          window.addEventListener('devicemotion', Gyro.onMotion);
          Gyro.listening = true;
        }
      } catch (err) {
        console.warn('[Digital Phenotyping] gyroscope unavailable', err);
      } finally {
        Gyro.pending = null;
      }
    })();
    return Gyro.pending;
  },
};

/* ---------- Web Audio engine: ambient bed, bass pulse on the beat, click, soft miss ---------- */
const Sound = (() => {
  let ctx = null, master = null, muteNode = null, bus = null, noise = null, muted = false, fbN = null, wetN = null, rvN = null, hv = 0;
  const SCALE = [220, 261.63, 293.66, 329.63, 392, 440];
  let PENT = [0, 1].flatMap((o) => PENT_RATIOS.map((r) => PITCH * r * Math.pow(2, o)));
  let ZEN = [523.25, 659.25, 880, 1318.5];
  let step = 3;
  let ROOT = 440, FIFTH = 659.25;
  const SEQ = [0, 2, 4, 3, 1, 2, 5, 3];

  const ensure = () => {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      muteNode = ctx.createGain();
      muteNode.gain.value = muted ? 0 : 1;
      master.connect(muteNode);
      muteNode.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 1.5);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      bus = ctx.createGain();
      const dly = ctx.createDelay(1.5);
      dly.delayTime.value = 0.46;
      const fb = ctx.createGain();
      fb.gain.value = 0.42;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      const wet = ctx.createGain();
      wet.gain.value = 0.45;
      bus.connect(master);
      const conv = ctx.createConvolver();
      const irLen = Math.floor(ctx.sampleRate * 2.8);
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const dd = ir.getChannelData(ch);
        for (let i = 0; i < irLen; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6);
      }
      conv.buffer = ir;
      const rv = ctx.createGain();
      rv.gain.value = 0.55;
      bus.connect(conv);
      conv.connect(rv);
      rv.connect(master);
      fbN = fb; wetN = wet; rvN = rv;
      bus.connect(dly);
      dly.connect(lp);
      lp.connect(fb);
      fb.connect(dly);
      lp.connect(wet);
      wet.connect(master);
    } catch (e) {
      ctx = null;
      return false;
    }
    return true;
  };

  /* No synthetic bed: the only sound Web Audio makes is the tap chime (and tiny UI effects). */
  const startMusic = () => {
    if (!ensure()) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(0.9, t);
    setHeavy(0);
  };
  const stopMusic = () => {};
  const setHeavy = (a) => {
    if (!ctx || !fbN) return;
    const t = ctx.currentTime;
    hv = a;
    fbN.gain.setTargetAtTime(0.42 + 0.3 * a, t, 0.8);
    wetN.gain.setTargetAtTime(0.45 + 0.7 * a, t, 0.8);
    rvN.gain.setTargetAtTime(0.55 + 1.1 * a, t, 0.8);
  };

  const note = (freq, t, type, gain, dur) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  };

  const beat = () => {};
  const setZen = () => {};

  const click = () => {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    n.connect(bp);
    bp.connect(g);
    g.connect(master);
    n.start(t, Math.random() * 0.5);
    n.stop(t + 0.04);
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(1500, t);
    o.frequency.exponentialRampToValueAtTime(900, t + 0.025);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.08, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    o.connect(g2);
    g2.connect(master);
    o.start(t);
    o.stop(t + 0.04);
  };

  /* Tap sound: the rich, echoing chime, restricted to the key's root, perfect fifth and octave (C and G across octaves) so it can never clash with the track's chords. */
  const chime = (rich) => {
    if (!ensure()) return;
    const t = ctx.currentTime;
    step = clamp(step + Math.floor(Math.random() * 5) - 2, 0, PENT.length - 1);
    const f = PENT[step];
    const rel = 2.6 + 0.8 * hv;
    const partials = [[1, 0.2, 'sine'], [2, 0.07, 'triangle'], [3, 0.03 + 0.05 * rich, 'sine'], [0.5, 0.05, 'sine']];
    partials.forEach(([m, gn, ty]) => {
      const o = ctx.createOscillator();
      o.type = ty;
      o.frequency.value = f * m;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gn, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + rel);
      o.connect(g);
      g.connect(bus);
      o.start(t);
      o.stop(t + rel + 0.1);
    });
  };

  /* Zen resolution: root + perfect fifth + octave struck together, with a long reverb tail */
  const resolve = () => {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const rel = 5.5;
    [ROOT, ROOT * 1.5, ROOT * 2, ROOT * 3].forEach((f, i) => {
      [[1, 0.14, 'sine'], [2, 0.05, 'triangle'], [0.5, 0.04, 'sine']].forEach(([m, gn, ty]) => {
        const o = ctx.createOscillator();
        o.type = ty;
        o.frequency.value = f * m;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gn * (i === 3 ? 0.6 : 1), t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + rel);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + rel + 0.1);
      });
    });
  };

  const miss = () => {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = noise;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(1400, t);
    lp.frequency.exponentialRampToValueAtTime(250, t + 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.1, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    n.connect(lp);
    lp.connect(g);
    g.connect(master);
    n.start(t, Math.random() * 0.5);
    n.stop(t + 0.6);
  };

  const fadeOut = (sec) => {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(0, t, sec / 3);
  };

  const setMuted = (m) => {
    muted = m;
    if (muteNode && ctx) muteNode.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
  };

  const configure = () => {
    /* the scale comes from BASE_FREQ at the top of the file, not from the track analysis */
    PENT = [0, 1].flatMap((o) => PENT_RATIOS.map((r) => PITCH * r * Math.pow(2, o)));
    ROOT = PENT[0];
    FIFTH = PENT[3];
    step = 3;
  };
  const getCtx = () => ctx;

  return { configure, ctx: getCtx, ensure, startMusic, stopMusic, beat, setZen, setHeavy, click, chime, resolve, miss, fadeOut, setMuted };
})();

/* ---------- Background track: an HTML5 audio element that also drives the game clock ---------- */
const Track = (() => {
  const META = Object.assign({ bpm: 72, offset: 0.58, dur: 184.97, tonic: 9, mode: 'major' }, window.TRACK_META || {});
  const B64 = window.TRACK_B64 || '';
  let url = null, el = null, mode = 'none', pend = false, t0 = 0, loops = 0, lastCt = 0, lastWall = 0, prevT = 0;
  let muted = false, wa = null, fade = null, cache = null;
  const vol = 0.9;
  const bytes = () => {
    const bin = atob(B64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  };
  const prepare = () => {
    if (!B64 || el) return;
    try {
      cache = cache || bytes();
      url = URL.createObjectURL(new Blob([cache], { type: 'audio/mpeg' }));
      el = new Audio();
      el.preload = 'auto';
      el.loop = true;
      el.src = url;
    } catch (e) { el = null; }
  };
  const halt = () => {
    if (fade) { clearInterval(fade); fade = null; }
    if (el) { try { el.pause(); } catch (e) { /* ignore */ } }
    if (wa) { try { wa.src.stop(); } catch (e) { /* ignore */ } wa = null; }
  };
  const start = async () => {
    halt();
    pend = true; loops = 0; lastCt = 0; lastWall = 0; prevT = 0;
    t0 = performance.now() / 1000;
    mode = 'clock';
    if (!B64) { pend = false; return mode; }
    prepare();
    if (el) {
      try {
        el.currentTime = 0;
        el.volume = vol;
        el.muted = muted;
        await el.play();
        mode = 'audio';
        lastWall = performance.now() / 1000;
        pend = false;
        return mode;
      } catch (e) { console.warn('[Track] audio element could not play, trying Web Audio', e && e.name); }
    }
    try {
      if (Sound.ensure()) {
        const ctx = Sound.ctx();
        cache = cache || bytes();
        const buf = await ctx.decodeAudioData(cache.buffer.slice(0));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = muted ? 0 : vol;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        wa = { src, gain, start: ctx.currentTime };
        mode = 'webaudio';
      }
    } catch (e) { mode = 'clock'; }
    pend = false;
    return mode;
  };
  /* seconds of music played, continuous across loops; extrapolated between the element's coarse clock updates */
  const time = () => {
    const now = performance.now() / 1000;
    if (mode === 'audio' && el) {
      const ct = el.currentTime;
      const dur = isFinite(el.duration) && el.duration > 1 ? el.duration : META.dur;
      if (ct < lastCt - 5) loops += 1;
      if (ct !== lastCt) { lastCt = ct; lastWall = now; }
      prevT = Math.max(prevT, loops * dur + ct + Math.min(0.25, now - lastWall));
      return prevT;
    }
    if (mode === 'webaudio' && wa) return Sound.ctx().currentTime - wa.start;
    return now - t0;
  };
  const fadeOut = (sec) => {
    if (fade) clearInterval(fade);
    const t1 = performance.now();
    fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t1) / (sec * 1000));
      if (el) el.volume = Math.max(0, vol * (1 - k));
      if (wa) wa.gain.gain.value = Math.max(0, vol * (1 - k));
      if (k >= 1) halt();
    }, 50);
  };
  const setMuted = (m) => {
    muted = m;
    if (el) el.muted = m;
    if (wa) wa.gain.gain.value = m ? 0 : vol;
  };
  const duration = () => (el && isFinite(el.duration) && el.duration > 1 ? el.duration : META.dur);
  return { meta: META, available: !!B64, duration, prepare, start, stop: halt, time, pending: () => pend, fadeOut, setMuted };
})();
if (Track.available) Sound.configure(Track.meta.tonic, Track.meta.mode);

/* ---------- shared UI ---------- */
const RotCtx = React.createContext(false);

function Screen({ className = '', children }) {
  return <div className={`absolute inset-0 flex flex-col screen-grad screen-in ${className}`}>{children}</div>;
}

function VASSlider({ value, onChange, onTouched, label }) {
  const ref = useRef(null);
  const rot = useContext(RotCtx);
  const PAD = 18;
  const setFrom = (cx, cy) => {
    const el = ref.current;
    const r = el.getBoundingClientRect();
    const len = rot ? r.height : r.width;
    const scale = len / (el.offsetWidth || len);
    const pos = rot ? cy - r.top : cx - r.left;
    onChange(clamp((pos - PAD * scale) / (len - PAD * 2 * scale), 0, 1) * 100);
    if (onTouched) onTouched();
  };
  const p = clamp(value, 0, 100);
  const tc = mix('#8fe0c8', '#f08cc0', p / 100);
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(p)}
      className="vas relative h-14 touch-none select-none cursor-pointer"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setFrom(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) setFrom(e.clientX, e.clientY);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { onChange(clamp(p - 4, 0, 100)); onTouched && onTouched(); e.preventDefault(); }
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { onChange(clamp(p + 4, 0, 100)); onTouched && onTouched(); e.preventDefault(); }
      }}
    >
      <div className="absolute top-1/2 -translate-y-1/2 h-[7px] rounded-full vas-rail" style={{ left: PAD, right: PAD }}>
        <div className="absolute inset-0 rounded-full vas-fill" style={{ clipPath: `inset(0 ${100 - p}% 0 0 round 4px)` }} />
      </div>
      <div
        className="absolute top-1/2 vas-thumb"
        style={{ left: `calc((100% - ${PAD * 2}px) * ${p / 100})`, width: PAD * 2, height: PAD * 2, background: `radial-gradient(circle at 35% 30%, #ffffff, rgb(${tc[0]},${tc[1]},${tc[2]}) 72%)`, boxShadow: `0 0 0 6px rgba(${tc[0]},${tc[1]},${tc[2]},.18), 0 4px 14px rgba(0,0,0,.4)` }}
      />
    </div>
  );
}

const MenuIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
const BellIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16zM10 21h4" />
  </svg>
);
const SoundIcon = ({ off }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
    {off ? <path d="M16 9l5 6M21 9l-5 6" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}
  </svg>
);
const HandIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2" />
    <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2" />
    <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" />
    <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
  </svg>
);

function SOSButton({ onClick }) {
  return (
    <button className="sos-btn" onClick={onClick} aria-label="I need a moment" title="I need a moment">
      <HandIcon />
      <span>SOS</span>
    </button>
  );
}

function BackButton({ onClick }) {
  return (
    <button className="back-btn" onClick={onClick} aria-label="Back" title="Back">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
    </button>
  );
}

function VASLabels() {
  return (
    <div className="flex justify-between text-[14px] font-semibold px-1">
      <span className="text-calm">{tr('Calm')}</span>
      <span className="text-stress">{tr('Stressed')}</span>
    </div>
  );
}

/* ---------- Breathing checkpoints (before and after the session) ---------- */
const estimateRate = (vas, zen = 0) => Math.round(clamp(10 + 12 * (vas / 100) - 3 * (zen / 100), 7, 24));

function BreathExercise({ label, rate, tag, onDone }) {
  const [ph, setPh] = useState(0);
  const [captured, setCaptured] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const a = setTimeout(() => setPh(1), 5000);
    const b = setTimeout(() => setPh(2), 10000);
    const c = setTimeout(() => setCaptured(true), 15000);
    const d = setTimeout(() => done.current(), 17000);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); clearTimeout(d); };
  }, []);
  return (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4 px-10">
      <p className="text-[18px] font-semibold text-center" style={{ opacity: captured ? 0 : 1, transition: 'opacity .6s' }}>{tr(label)}</p>
      <div className="relative flex items-center justify-center" style={{ width: 200, height: 200 }}>
        <div className="aura-ring aura-r3" />
        <div className="aura-ring aura-r2" />
        <div className="aura-ring aura-r1" />
        <div className="aura-core" />
        <p className="relative text-[16px] font-semibold text-center" style={{ color: '#d9fff4', textShadow: '0 0 14px rgba(20,184,166,.7)' }}>
          {captured ? <span className="screen-in block leading-snug">{tr(tag)}<br /><span className="font-num text-[22px]">{rate} {unitBpm()}</span></span> : tr(ph === 1 ? 'Breathe out' : 'Breathe in')}
        </p>
      </div>
      <p className="text-center text-[13px] leading-snug text-gray-300 max-w-[420px]" style={{ opacity: captured ? 0 : 0.85, transition: 'opacity .6s' }}>{tr('Please hold the device steady to measure your breathing rate using the gyroscope.')}</p>
    </div>
  );
}

/* ---------- 1. PRE check-in (check-in slider, then a 5 s breathing exercise) ---------- */
function PreCheckin({ value, setValue, onNext }) {
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState('vas');
  const goNext = () => { Sound.ensure(); setPhase('breath'); };
  const onStart = () => {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission()
        .then((permissionState) => {
          if (permissionState === 'granted') { Gyro.perm = 'granted'; Gyro.attach(); }
          goNext(); /* a refusal must never block the flow: the simulated reading takes over */
        })
        .catch((err) => { console.error(err); goNext(); });
    } else {
      /* Non-iOS 13+ devices (Android, desktop) bypass the prompt automatically */
      Gyro.attach();
      goNext();
    }
  };
  if (phase === 'breath') {
    return <Screen><BreathExercise label="Breathe with the circle" tag="Baseline captured:" rate={estimateRate(value, 0)} onDone={() => onNext(estimateRate(value, 0))} /></Screen>;
  }
  return (
    <Screen className="wake">
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-10 gap-6">
        <h1 className="text-center text-[30px] leading-tight font-extrabold text-balance">{tr('How are you feeling right now?')}</h1>
        <div className="w-full max-w-[560px]">
          <VASSlider value={value} onChange={setValue} onTouched={() => setTouched(true)} label="How are you feeling right now, from calm to stressed" />
          <VASLabels />
        </div>
        <div className="w-full max-w-[280px]">
          <button className="btn btn-primary" disabled={!touched} onClick={onStart}>{tr('Start')}</button>
          <p className="mt-2 text-center text-[13px] text-dim h-4">{touched ? '' : tr('Move the slider to continue')}</p>
        </div>
      </div>
    </Screen>
  );
}

/* the post-session breathing rate: the pre-session estimate, lowered by how deep into Zen the player went */
const postRateFor = (preVas, maxZen) => estimateRate(preVas * (1 - 0.5 * (clamp(maxZen, 0, 100) / 100)), maxZen);

/* ---------- 5. Breathing results (kept to the bare minimum) ---------- */
function BreathingResults({ pre, post, onNext }) {
  const pct = pre ? Math.round(Math.abs(((pre - post) / pre) * 100)) : 0;
  const he = LANG === 'he';
  const verdict = post < pre
    ? (he ? `קצב הנשימה ירד ב-${pct}% (הושגה הרגעה פאראסימפתטית).` : `Respiratory rate decreased by ${pct}% (Parasympathetic Down-regulation achieved).`)
    : post > pre
      ? (he ? `קצב הנשימה עלה ב-${pct}% (טונוס סימפתטי מוגבר).` : `Respiratory rate increased by ${pct}% (Elevated Sympathetic Tone).`)
      : (he ? 'קצב הנשימה יציב (קו הבסיס נשמר).' : 'Respiratory rate stable (Baseline maintained).');
  const nx = useRef(onNext);
  nx.current = onNext;
  useEffect(() => { const id = setTimeout(() => nx.current(), 6000); return () => clearTimeout(id); }, []);
  return (
    <Screen>
      <div className="flex-1 min-h-0 flex items-center justify-center px-10">
        <div className="flex flex-col items-center gap-4 screen-in">
          <p className="font-num text-[24px] font-semibold text-center">{tr('Pre-Game:')} {pre} {unitBpm()} <span className="opacity-40 mx-2">|</span> <span className="text-mint">{tr('Post-Game:')} {post} {unitBpm()}</span></p>
          <p className="text-center text-[16px] leading-snug max-w-[560px] font-semibold" style={{ color: post < pre ? '#5ef2a0' : '#9aa3b8' }}>{verdict}</p>
        </div>
      </div>
      <button className="btn btn-primary absolute" style={{ right: 24, bottom: 16, width: 160 }} onClick={onNext}>{tr('Continue')}</button>
    </Screen>
  );
}

/* ---------- 2. Biometric calibration ---------- */
function Calibration({ onDone }) {
  const [phase, setPhase] = useState('ready');
  const [pct, setPct] = useState(0);
  const shownAt = useRef(0);
  const cur = useRef(null);
  const rec = useRef([]);
  const expect = phase === 'left' ? 'L' : phase === 'right' ? 'R' : null;

  /* step 1: 3 s gyro sampling; too much movement restarts it automatically */
  useEffect(() => {
    if (phase !== 'gyro') return undefined;
    Gyro.samples = [];
    Gyro.collecting = true;
    setPct(0);
    const start = performance.now();
    const id = setInterval(() => {
      const p = clamp((performance.now() - start) / 3000, 0, 1);
      setPct(p);
      if (p >= 1) {
        clearInterval(id);
        Gyro.collecting = false;
        const rms = Gyro.samples.length > 5 ? Math.sqrt(avg(Gyro.samples.map((v) => v * v))) : null;
        if (rms !== null && rms > 40) { setPhase('retry'); return; }
        Gyro.baseline = rms !== null ? rms : 0.8 + Math.random() * 0.4;
        Gyro.simulated = rms === null;
        console.log('[Digital Phenotyping] tremor baseline', { rmsDegPerSec: +Gyro.baseline.toFixed(3), simulated: Gyro.simulated, samples: Gyro.samples.length });
        setPhase('left');
      }
    }, 50);
    return () => { clearInterval(id); Gyro.collecting = false; };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'retry') return undefined;
    const id = setTimeout(() => setPhase('gyro'), 1800);
    return () => clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'left' || phase === 'right') shownAt.current = performance.now();
    if (phase !== 'done') return undefined;
    Gyro.touchBase = { radius: avg(rec.current.map((x) => x.radius)), dwell: avg(rec.current.map((x) => x.dwellMs)), reaction: avg(rec.current.map((x) => x.reactionMs)) };
    const id = setTimeout(onDone, 1100);
    return () => clearTimeout(id);
  }, [phase]);

  const onDown = (e, side) => {
    if (side !== expect) return;
    const now = performance.now();
    cur.current = { side, t0: now, reactionMs: now - shownAt.current, radius: (e.width || 0) / 2 };
  };
  const onUp = (e, side) => {
    const c = cur.current;
    if (!c || c.side !== side || side !== expect) return;
    cur.current = null;
    const r = { ...c, dwellMs: performance.now() - c.t0 };
    rec.current.push(r);
    console.log('[Digital Phenotyping] baseline thumb tap', { thumb: side === 'L' ? 'left' : 'right', reactionTimeMs: Math.round(r.reactionMs), dwellTimeMs: Math.round(r.dwellMs), touchRadiusPx: +r.radius.toFixed(1) });
    setPhase(side === 'L' ? 'right' : 'done');
  };

  const label = { gyro: "Let's find your rhythm. Hold steady", retry: "A little too much movement. Let's try again.", left: 'Tap with your left thumb', right: 'Tap with your right thumb', done: '' }[phase] || '';
  const xPct = phase === 'left' ? 25 : phase === 'right' ? 75 : 50;
  const R = 78, CIRC = 2 * Math.PI * R;

  return (
    <Screen>
      {phase === 'retry' && <div className="absolute inset-0 pointer-events-none soft-pulse" style={{ background: 'rgba(240,140,192,.28)', zIndex: 1 }} />}
      {expect && (
        <>
          <div className="absolute left-0 top-0 bottom-0 touch-none" style={{ width: '50%', zIndex: 2 }} onPointerDown={(e) => onDown(e, 'L')} onPointerUp={(e) => onUp(e, 'L')} onPointerCancel={() => { cur.current = null; }} />
          <div className="absolute right-0 top-0 bottom-0 touch-none" style={{ width: '50%', zIndex: 2 }} onPointerDown={(e) => onDown(e, 'R')} onPointerUp={(e) => onUp(e, 'R')} onPointerCancel={() => { cur.current = null; }} />
        </>
      )}
      <div
        className="absolute top-1/2 flex flex-col items-center pointer-events-none"
        style={{ left: `${xPct}%`, transform: 'translate(-50%, -50%)', transition: 'left .7s cubic-bezier(.2,.7,.2,1)', zIndex: 3, gap: 14 }}
      >
        <p className="text-center text-[20px] leading-snug font-semibold flex items-end justify-center" style={{ height: 56, maxWidth: 280 }}>{tr(label)}</p>
        <div className={`relative calib-circle ${expect ? 'calib-target' : ''} ${phase === 'ready' || phase === 'gyro' ? 'calib-breathe' : ''}`} style={{ width: 150, height: 150 }}>
          {phase === 'gyro' && (
            <svg width="150" height="150" viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(143,224,200,.9)" strokeWidth="8" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - pct)} />
            </svg>
          )}
          <div className="absolute inset-0 flex items-center justify-center text-center">
            {phase === 'ready' && <span className="text-[20px] leading-snug font-bold">{tr('Hold steady')}</span>}
            {phase === 'gyro' && <span className="font-num text-[26px] font-bold text-mint">{Math.round(pct * 100)}%</span>}
            {expect && <span className="calib-dot" />}
            {phase === 'done' && (
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#8ff0c8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            )}
          </div>
        </div>
        <div className="flex items-start justify-center" style={{ height: 56 }}>
          {phase === 'ready' && (
            <button className="btn btn-primary pointer-events-auto" style={{ width: 180 }} onClick={() => { Sound.ensure(); Gyro.enable(); setPhase('gyro'); }}>{tr('Balance')}</button>
          )}
        </div>
      </div>
    </Screen>
  );
}

/* ---------- 3. Dashboard: Living Zen Ecosystem + stage selector ---------- */
const GARDEN_STEPS = ['Dark pool', 'River stones', 'Lotus', 'Bonsai', 'Fireflies', 'Koi', 'Moon'];

function EcoScene({ n }) {
  const stones = Array.from({ length: 13 }, (_, i) => {
    const a = ((i * 27.7 + 8) * Math.PI) / 180;
    return { x: 160 + 113 * Math.cos(a), y: 232 + 41 * Math.sin(a), rx: 6 + ((i * 7) % 5), ry: 3.6 + ((i * 3) % 3), f: ['#3b4a78', '#46567f', '#2f3d68'][i % 3] };
  });
  const flies = [[88, 150, 10, -14], [120, 118, -12, 10], [160, 165, 14, 8], [205, 135, -10, -12], [240, 172, 9, 12], [72, 190, 12, -9], [185, 98, -14, 9], [132, 192, -9, -10], [252, 122, 11, 10]];
  const stalks = [[52, 112], [67, 86], [82, 128]];
  const outer = [-62, -31, 0, 31, 62];
  const inner = [-34, 0, 34];
  return (
    <svg viewBox="0 0 320 300" className="w-full h-full" role="img" aria-label={`Zen garden, ${n} of 7 stages grown`}>
      <defs>
        <filter id="eg" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3.2" /></filter>
        <radialGradient id="pool" cx="50%" cy="40%" r="70%"><stop offset="0" stopColor="#1b3a6e" /><stop offset="1" stopColor="#08122c" /></radialGradient>
        <radialGradient id="petal" cx="50%" cy="85%" r="90%"><stop offset="0" stopColor="#e9fff5" /><stop offset="1" stopColor="#7ee8c0" /></radialGradient>
      </defs>
      {[[24, 24], [70, 52], [110, 18], [170, 36], [280, 28], [300, 84], [40, 100], [262, 14], [148, 70], [14, 62]].map((s, i) => (
        <circle key={i} cx={s[0]} cy={s[1]} r={i % 3 === 0 ? 1.5 : 1} fill="#9db8ee" opacity=".5" />
      ))}
      {n >= 7 && (
        <g className="eco-in">
          <circle cx="228" cy="62" r="32" fill="#bff7e0" opacity=".16" filter="url(#eg)" />
          <circle cx="228" cy="62" r="15" fill="#eafff6" />
          <circle cx="223" cy="58" r="3" fill="#cfeee0" /><circle cx="233" cy="67" r="2.2" fill="#cfeee0" />
        </g>
      )}
      <path d="M0 226 Q70 204 140 222 T320 216 V300 H0Z" fill="#0b1633" />
      {n >= 4 && (
        <g className="eco-in">
          <ellipse cx="62" cy="221" rx="21" ry="6" fill="#3b4a78" stroke="rgba(190,210,255,.22)" strokeWidth=".8" />
          <path d="M62 219 C58 205 71 197 64 185 C59 176 69 169 70 158" fill="none" stroke="#7a6a5c" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M66 190 C76 188 85 182 91 173" fill="none" stroke="#7a6a5c" strokeWidth="2.8" strokeLinecap="round" />
          <g className="sway">
            <ellipse cx="62" cy="150" rx="25" ry="10.5" fill="#2f8a74" />
            <ellipse cx="84" cy="142" rx="21" ry="9.5" fill="#3da187" />
            <ellipse cx="70" cy="132" rx="18" ry="8.5" fill="#4bb596" />
            <ellipse cx="93" cy="166" rx="14" ry="6.5" fill="#3da187" />
            <ellipse cx="70" cy="132" rx="18" ry="8.5" fill="#7ee8c0" opacity=".12" />
          </g>
        </g>
      )}
      {n >= 1 && (
        <g className="eco-in">
          <ellipse cx="160" cy="232" rx="108" ry="38" fill="url(#pool)" stroke="rgba(126,232,192,.28)" strokeWidth="1.5" />
          <ellipse cx="150" cy="222" rx="70" ry="10" fill="none" stroke="rgba(160,190,255,.12)" strokeWidth="1" />
          <ellipse className="ripple" cx="176" cy="240" rx="44" ry="12" fill="none" stroke="rgba(190,215,255,.5)" strokeWidth="1.2" />
          <ellipse className="ripple" style={{ animationDelay: '-3.5s' }} cx="176" cy="240" rx="44" ry="12" fill="none" stroke="rgba(190,215,255,.5)" strokeWidth="1.2" />
        </g>
      )}
      {n >= 7 && <ellipse className="shimmer" cx="228" cy="240" rx="13" ry="3.4" fill="#eafff6" />}
      {n >= 2 && (
        <g className="eco-in">
          {stones.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={s.f} stroke="rgba(190,210,255,.22)" strokeWidth=".8" />)}
        </g>
      )}
      {n >= 6 && (
        <g className="eco-in">
          <g>
            <animateMotion dur="26s" repeatCount="indefinite" rotate="auto" path="M 120 232 a 46 15 0 1 0 92 0 a 46 15 0 1 0 -92 0" />
            <path d="M12 0 C5 -6 -9 -6 -15 0 C-9 6 5 6 12 0Z" fill="#f2a65a" opacity=".78" />
            <path d="M-14 0 L-25 -6 L-22 0 L-25 6Z" fill="#f2a65a" opacity=".7" />
            <path d="M2 -4 L-3 -9 L-6 -4Z M2 4 L-3 9 L-6 4Z" fill="#f2a65a" opacity=".6" />
            <circle cx="-2" cy="0" r="2.6" fill="#fff3e0" opacity=".55" />
          </g>
        </g>
      )}
      {n >= 3 && (
        <g className="eco-in" transform="translate(128 236)">
          <ellipse rx="24" ry="7" fill="#1b4f55" opacity=".9" />
          <g filter="url(#eg)" opacity=".75" fill="#7ee8c0">{outer.map((a) => <ellipse key={a} cx="0" cy="-9" rx="5.5" ry="12" transform={`rotate(${a})`} />)}</g>
          <g fill="url(#petal)" stroke="rgba(20,70,60,.35)" strokeWidth=".6">
            {outer.map((a) => <ellipse key={a} cx="0" cy="-9" rx="5" ry="11" transform={`rotate(${a})`} />)}
            {inner.map((a) => <ellipse key={a} cx="0" cy="-7" rx="4.2" ry="8.5" transform={`rotate(${a})`} />)}
          </g>
          <circle cy="-5" r="2.4" fill="#fff3b0" />
        </g>
      )}
      {n >= 5 && (
        <g className="eco-in">
          {flies.map(([x, y, dx, dy], i) => (
            <g key={i}>
              <circle className="ff" cx={x} cy={y} r="4.5" fill="#d6ffb0" opacity=".35" filter="url(#eg)" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${-i * 1.1}s` }} />
              <circle className="ff" cx={x} cy={y} r="1.8" fill="#efffd0" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${-i * 1.1}s` }} />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function InfoScreen({ onClose }) {
  const [i, setI] = useState(0);
  const H = ({ children }) => <p className="text-[15px] font-bold text-mint">{children}</p>;
  const pagesEn = [
    {
      title: 'What is the game?',
      body: (
        <>
          <p>The product is a therapeutic rhythm game (DTx) for PTSD and anxiety regulation, utilizing horizontal pendulum tracking to deliver calming bilateral stimulation (EMDR).</p>
          <p>The core mechanic is 'Inverse Pacing': as player accuracy increases, the game slows down and visuals expand, subconsciously guiding the nervous system into a relaxed state.</p>
          <p>The algorithm monitors real-time stress via digital phenotyping (reaction time, touch area, and device tremors), dynamically adjusting tap complexity to prevent cognitive overload or boredom.</p>
          <p>Passive Pre/Post-game measurements of breathing rate and anxiety (VAS) provide objective, scientific proof of nervous system regulation.</p>
        </>
      ),
    },
    {
      title: 'How does it work? (Closed-Loop Biofeedback)',
      body: (
        <>
          <p>The system operates as a Closed-Loop Biofeedback. Any change or stabilization in kinematic metrics translates immediately into a change in the cognitive load and sensory stimulation generated by the game.</p>
          <H>Reaction Time (Focus & Sync):</H>
          <p>When reaction times are consistent and accurate, the system activates 'Inverse Pacing': the pendulum's speed gradually decreases, pulling the patient's nervous system to slow down with it (Entrainment). Simultaneously, the 'Pattern Density' algorithm increases the complexity of the taps. If reaction times become unstable, the game immediately simplifies the patterns back to a basic metronome to prevent frustration.</p>
        </>
      ),
    },
    {
      title: 'Physical Agitation & Tremors',
      body: (
        <>
          <H>Dwell Time & Touch Area (Agitation):</H>
          <p>An anxious person 'crushes' the screen. A short, light tap (indicating calmness) unlocks 'Sensory Richness': the ambient soundtrack deepens with reverb, and the light trail expands to a glowing mint. A heavy, long touch signals the patient is overwhelmed, and the game responds with sensory flattening in both music and visuals to reduce load.</p>
          <H>Gyroscope Tremors (Hyperarousal):</H>
          <p>Measures hyperarousal through hand tremors. As long as the hands are stable, the Zen Meter fills toward the therapeutic climax (the water horizon effect). If the gyroscope detects sudden movements or tremor spikes, 'De-escalation' is activated: the Zen Meter pauses, and the game immediately reduces all visual and motor load, allowing the patient to reground without failing or seeing Game Over screens.</p>
        </>
      ),
    },
    {
      title: 'Grounding and Down-Regulation',
      body: (
        <>
          <p>We do not replace psychological therapy or engage in trauma processing within the app. We provide a tactical tool for 'Grounding' during acute distress.</p>
          <p>We utilize bilateral stimulation not to trigger memories, but to down-regulate the amygdala through Dual-Task Interference.</p>
          <p>It is safe for independent use, similar to existing solutions like meditation, calming breathing exercises, or the 'Butterfly Hug'.</p>
        </>
      ),
    },
    {
      title: 'Clinical Supervision & B2B2C Model',
      body: (
        <>
          <p>Regarding psychiatric concerns about supervision during use: Our distribution model is through clinics and therapists.</p>
          <p>The therapist 'prescribes' the game to the patient as a lifeline between appointments. The patient plays safely at home, and the therapist receives the clinical data (Zen Meter and breathing rates) on their medical dashboard.</p>
          <p>We are not removing the doctor from the equation—we are giving them eyes outside the clinic.</p>
        </>
      ),
    },
  ];
  const pagesHe = [
    {
      title: 'מהו המשחק?',
      body: (
        <>
          <p>המוצר הוא משחק קצב טיפולי (DTx) לוויסות פוסט-טראומה (PTSD) וחרדה, המשתמש במעקב אחר מטוטלת אופקית כדי לספק גירוי דו-צדדי מרגיע (EMDR).</p>
          <p>מנגנון הליבה הוא 'קצב הפוך': ככל שדיוק השחקן עולה, המשחק מאט והחזותיות מתרחבת, ומובילה את מערכת העצבים בעדינות, מתחת לסף המודעות, אל מצב רגוע.</p>
          <p>האלגוריתם מנטר לחץ בזמן אמת באמצעות פנוטיפינג דיגיטלי (זמן תגובה, שטח מגע ורעידות המכשיר), ומתאים באופן דינמי את מורכבות ההקשות כדי למנוע עומס קוגניטיבי או שעמום.</p>
          <p>מדידות פסיביות של קצב הנשימה ושל רמת החרדה (VAS) לפני המשחק ואחריו מספקות הוכחה אובייקטיבית ומדעית לוויסות מערכת העצבים.</p>
        </>
      ),
    },
    {
      title: 'איך זה עובד? (ביופידבק במעגל סגור)',
      body: (
        <>
          <p>המערכת פועלת כביופידבק במעגל סגור. כל שינוי או התייצבות במדדים הקינמטיים מתורגמים מיד לשינוי בעומס הקוגניטיבי ובגירוי החושי שהמשחק מייצר.</p>
          <H>זמן תגובה (מיקוד וסנכרון):</H>
          <p>כאשר זמני התגובה עקביים ומדויקים, המערכת מפעילה 'קצב הפוך': מהירות המטוטלת פוחתת בהדרגה ומושכת איתה את מערכת העצבים של המטופל להאט (היסחפות, Entrainment). במקביל, אלגוריתם 'צפיפות התבניות' מעלה את מורכבות ההקשות. אם זמני התגובה הופכים לא יציבים, המשחק מפשט מיד את התבניות בחזרה למטרונום בסיסי כדי למנוע תסכול.</p>
        </>
      ),
    },
    {
      title: 'עוררות פיזית ורעידות',
      body: (
        <>
          <H>זמן לחיצה ושטח מגע (עוררות):</H>
          <p>אדם חרד 'מועך' את המסך. הקשה קצרה וקלה (המעידה על רוגע) פותחת את 'העושר החושי': פס הקול העדין מעמיק בהד, ושובל האור מתרחב לירוק-מנטה זוהר. מגע כבד וממושך מעיד שהמטופל מוצף, והמשחק מגיב בשיטוח חושי של המוזיקה והחזותיות כדי להפחית עומס.</p>
          <H>רעידות הג׳ירוסקופ (עוררות יתר):</H>
          <p>מודד עוררות יתר באמצעות רעידות ידיים. כל עוד הידיים יציבות, מד הזן מתמלא לעבר השיא הטיפולי (אפקט אופק המים). אם הג׳ירוסקופ מזהה תנועות פתאומיות או זינוקי רעד, מופעלת 'דה-אסקלציה': מד הזן נעצר, והמשחק מפחית מיד את כל העומס החזותי והמוטורי, ומאפשר למטופל להתארגן מחדש בלי כישלון ובלי מסכי Game Over.</p>
        </>
      ),
    },
    {
      title: 'הארקה והרגעה',
      body: (
        <>
          <p>איננו מחליפים טיפול פסיכולוגי ואיננו עוסקים בעיבוד טראומה באפליקציה. אנו מספקים כלי טקטי ל'הארקה' בזמן מצוקה חריפה.</p>
          <p>אנו משתמשים בגירוי דו-צדדי לא כדי לעורר זיכרונות, אלא כדי להרגיע את האמיגדלה באמצעות הפרעת משימה כפולה (Dual-Task Interference).</p>
          <p>השימוש בטוח באופן עצמאי, בדומה לפתרונות קיימים כמו מדיטציה, תרגילי נשימה מרגיעים או 'חיבוק הפרפר'.</p>
        </>
      ),
    },
    {
      title: 'פיקוח קליני ומודל B2B2C',
      body: (
        <>
          <p>בנוגע לחששות פסיכיאטריים לגבי פיקוח בזמן השימוש: מודל ההפצה שלנו הוא דרך מרפאות ומטפלים.</p>
          <p>המטפל 'רושם' את המשחק למטופל כעוגן בין הפגישות. המטופל משחק בבטחה בבית, והמטפל מקבל את הנתונים הקליניים (מד הזן וקצבי נשימה) בלוח הבקרה הרפואי שלו.</p>
          <p>איננו מוציאים את הרופא מהמשוואה — אנו נותנים לו עיניים מחוץ למרפאה.</p>
        </>
      ),
    },
  ];
  const pages = LANG === 'he' ? pagesHe : pagesEn;
  const p = pages[i];
  const last = i === pages.length - 1;
  return (
    <Screen>
      <div className="flex-1 min-h-0 flex flex-col px-9 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <p className="font-num text-[11px] text-dim">{tr('About the game')} · {i + 1}/{pages.length}</p>
          <button className="info-close" onClick={onClose}>{tr('Close')}</button>
        </div>
        <h1 className="text-[22px] leading-tight font-extrabold mt-1.5">{p.title}</h1>
        <div key={i} className="screen-in mt-2 flex-1 min-h-0 overflow-y-auto pr-2 text-[14px] leading-relaxed text-gray-200 space-y-2.5">{p.body}</div>
        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="privacy-link" style={{ alignSelf: 'flex-end', width: 130, textAlign: 'center', marginTop: 8, fontSize: 13, fontWeight: 600, color: C.mint, textDecoration: 'underline', textUnderlineOffset: 3 }}>{tr('Privacy policy')}</a>
        <div className="flex items-center justify-between mt-3">
          <button className="btn btn-soft" style={{ width: 130 }} disabled={i === 0} onClick={() => setI(i - 1)}>{tr('Previous')}</button>
          <div className="flex gap-2" aria-hidden="true">
            {pages.map((_, k) => <span key={k} style={{ width: 8, height: 8, borderRadius: '50%', background: k === i ? C.mint : 'rgba(150,180,240,.3)' }} />)}
          </div>
          <button className="btn btn-primary" style={{ width: last ? 190 : 130 }} onClick={() => (last ? onClose() : setI(i + 1))}>{tr(last ? 'Back to dashboard' : 'Next')}</button>
        </div>
      </div>
    </Screen>
  );
}

function LangToggle({ lang, onToggle }) {
  return (
    <button className="lang-btn" onClick={onToggle} aria-label={lang === 'he' ? 'Switch language to English' : 'החלפת שפה לעברית'} title="EN / HE">
      <span className={lang === 'en' ? 'on' : ''}>EN</span>
      <span className={lang === 'he' ? 'on' : ''}>HE</span>
    </button>
  );
}

function Dashboard({ sessions, lang, onLang, onStart, onSOS, onInfo, onDemoAdd, onReset }) {
  const n = Math.min(sessions, 7);
  return (
    <Screen>
      <div className="flex-1 min-h-0 flex">
        <div className="relative shrink-0" style={{ width: '46%' }}>
          <p className="absolute top-4 inset-x-0 text-center font-num text-[11px] tracking-[.06em] text-dim" style={{ zIndex: 2 }}>{tr('Zen garden')} {n}/7{n > 0 ? ` · ${tr(GARDEN_STEPS[n - 1])}` : ''}</p>
          <div className="absolute inset-0 pt-8 pb-1"><EcoScene n={n} /></div>
          {n === 0 && <p className="absolute inset-x-8 top-1/2 text-center text-[14px] leading-snug text-dim">{tr('Your garden begins after your first game.')}</p>}
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-center items-center pr-10 pl-2">
          <button className="btn btn-green" style={{ maxWidth: 260 }} onClick={onStart} aria-label="Start game">{tr('Start game')}</button>
        </div>
      </div>
      <SOSButton onClick={onSOS} />
      <LangToggle lang={lang} onToggle={onLang} />
      <button className="info-btn" onClick={onInfo} aria-label="About the game">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" /></svg>
        {tr('About the game')}
      </button>
      <div className="absolute right-4 bottom-2 flex gap-3 text-[11px] text-dim opacity-40" style={{ zIndex: 6 }}>
        <button className="underline underline-offset-2" onClick={onDemoAdd}>demo: +1 game</button>
        <button className="underline underline-offset-2" onClick={onReset}>reset</button>
      </div>
    </Screen>
  );
}

/* ---------- 4b. Reward reveal: The Warrior's Path ---------- */
const WARRIOR_IMG = window.WARRIOR_IMG || '';
const WARRIOR_AR = window.WARRIOR_AR || 1.27;
const QUOTES = [
  { text: 'When your heart and mind are completely peaceful like water, no movement of the enemy can remain hidden.', by: 'Yagyu Munenori' },
];

function Reward({ res, prevZen, onFinish }) {
  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  const [reveal, setReveal] = useState(false);
  const [showQ, setShowQ] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setReveal(true), 500);
    const b = setTimeout(() => setShowQ(true), 3200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const zen = clamp(res.maxZen || 0, 0, 100);
  const blur = (1 - zen / 100) * 20;
  const cur = res.timeToZen;
  const improved = cur != null && prevZen != null && cur < prevZen;
  return (
    <Screen>
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-8 py-4 gap-3">
        {improved && (
          <p className="text-center text-[15px] leading-snug font-semibold max-w-[640px] text-balance">
            {LANG === 'he' ? `ביום הקודם לקח לך ${prevZen} שניות להגיע לרוגע. היום זה לקח ${cur} שניות. מערכת העצבים שלך נעשית חזקה יותר.` : `The previous day, it took you ${prevZen} seconds to reach calm. Today, it took you ${cur} seconds. Your nervous system is getting stronger.`}
          </p>
        )}
        <div className="flex flex-row items-center justify-center gap-10 w-full">
          <div className="reward-frame relative inline-flex overflow-hidden shrink-0 max-h-64">
            {WARRIOR_IMG && (
              <img
                src={WARRIOR_IMG} alt="" className="max-h-64 max-w-xs object-contain block"
                style={{ filter: `blur(${reveal ? blur : 22}px)`, transform: 'scale(1.08)', transition: 'filter 3s ease-out' }}
              />
            )}
          </div>
          <div className="text-left leading-snug transition-opacity duration-1000" style={{ opacity: showQ ? 1 : 0, maxWidth: 330, fontFamily: 'var(--font-ui)' }}>
            <p className="text-[16px] font-semibold">{tr(quote.text)}</p>
            <p className="text-[13px] text-dim mt-1.5">- {tr(quote.by)}</p>
            <div className="mt-3 rounded-lg px-3 py-2 font-num text-[11px] leading-relaxed" style={{ background: 'rgba(6,14,26,.6)', border: '1px solid rgba(94,242,160,.28)', color: '#7ff0b4' }}>
              <p className="text-[10px] text-dim mb-0.5">{tr('Clinical report')}</p>
              <p className="flex flex-wrap gap-x-2">
                <span>{tr('Avg reaction time')}: {res.hits ? res.avgAbsRtMs : '-'} ms</span><span className="opacity-50">|</span>
                <span>{tr('Tremors')}: {tr(res.tremorTrend || 'No sensor data')}</span><span className="opacity-50">|</span>
                <span>{tr('Stress phenotype')}: {tr(res.stressTrend || 'Steady')}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
      <SOSButton onClick={() => onFinish(true)} />
      <a
        className="absolute top-4 right-4 text-gray-400 hover:text-green-500 cursor-pointer" style={{ zIndex: 6 }} target="_blank" rel="noopener noreferrer"
        href={LANG === 'he' ? 'https://api.whatsapp.com/send?text=' + encodeURIComponent('סיימתי עכשיו מפגש זן קליני. מערכת העצבים שלי מווסתת!') : 'https://api.whatsapp.com/send?text=I%20just%20completed%20a%20clinical%20Zen%20session.%20My%20nervous%20system%20is%20regulated!'}
        aria-label="Share on WhatsApp" title="Share"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4" /></svg>
      </a>
      <div className="absolute flex gap-3" style={{ right: 24, bottom: 16, zIndex: 6 }}>
        <BackButton onClick={() => onFinish(false)} />
      </div>
    </Screen>
  );
}

/* ---------- 6. SOS & grounding ---------- */
function SOS({ onBack }) {
  const [inhale, setInhale] = useState(true);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    const id = setTimeout(() => setInhale((v) => !v), inhale ? 4000 : 6000);
    return () => clearTimeout(id);
  }, [inhale]);
  return (
    <div className="absolute inset-0 flex sos-grad screen-in">
      <div className="flex-1 min-w-0 flex items-center justify-center pl-8">
        <div className="relative flex items-center justify-center" style={{ width: 210, height: 210 }}>
          <div className="absolute inset-0 rounded-full breath-ring" />
          <div
            className="rounded-full breath-core flex items-center justify-center text-center text-[18px] font-semibold leading-snug"
            style={{ width: 150, height: 150, transform: `scale(${inhale ? 1.1 : 0.74})`, transition: `transform ${inhale ? 4 : 6}s ease-in-out` }}
          >
            {tr(inhale ? 'Breathe in...' : 'Breathe out')}
          </div>
        </div>
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-3 pl-4 pr-10 overflow-y-auto py-6">
        <h1 className="text-[24px] font-extrabold">{tr('Grounding Exercise')}</h1>
        <p className="text-[15px] text-[#c9c4f0]">{tr('In for 4, out for 6. Let your shoulders drop.')}</p>
        {open && (
          <div className="card p-3 text-[14px] leading-snug text-left">
            {open === 'therapist'
              ? tr('Your therapist’s number appears here once your clinic links your account.')
              : tr('Israel: Eran 1201 (24/7 emotional first aid). Emergency: 101 (Magen David Adom) or 100 (police). Replace with your local line in a real build.')}
          </div>
        )}
        <button className="btn btn-ghost" onClick={() => setOpen(open === 'therapist' ? null : 'therapist')}>{tr('Call Therapist')}</button>
        <button className="btn btn-ghost" onClick={() => setOpen(open === 'hotline' ? null : 'hotline')}>{tr('Emergency Hotline')}</button>
        <div className="mt-1"><BackButton onClick={onBack} /></div>
      </div>
    </div>
  );
}

/* ---------- 4. Gameplay: Pendulum (landscape) ---------- */
function makeNotes() {
  return SLOT_U.map((u) => ({ u, side: u < 0.5 ? 'L' : 'R', x: 0, state: 'empty', alpha: 0, t: 0, entered: false }));
}

function buildResults(G) {
  const hr = G.hits + G.misses ? G.hits / (G.hits + G.misses) : 0;
  const rms = G.tremor.length ? Math.sqrt(avg(G.tremor.map((v) => v * v))) : null;
  const third = (a, first) => { const n = Math.max(1, Math.floor(a.length / 3)); return avg(first ? a.slice(0, n) : a.slice(-n)); };
  const tq = G.tremor.map((v) => v * v);
  const trendT = !tq.length ? null : third(tq, false) <= third(tq, true) * 1.05 + 1e-6 ? 'Stabilized' : 'Variable';
  const sh = G.stressHist;
  const trendS = sh.length < 3 ? 'Steady' : third(sh, false) <= third(sh, true) - 2 || third(sh, false) <= 25 ? 'Down-regulated' : third(sh, false) >= third(sh, true) + 5 ? 'Elevated' : 'Steady';
  return {
    seconds: Math.round(G.elapsed), hits: G.hits, misses: G.misses, hitRate: hr, maxCombo: G.maxCombo, score: Math.round(G.score),
    avgAbsRtMs: Math.round(avg(G.reactions.map(Math.abs))), avgDwellMs: Math.round(avg(G.dwells)),
    avgTouchRadius: +avg(G.radii).toFixed(1), tremorRms: rms, minBpm: Math.round(G.minBpm),
    maxTier: G.maxTier, tremorTrend: trendT, stressTrend: trendS,
    peakStress: Math.round(G.peakStress), avgStress: Math.round(avg(G.stressHist)), zenSeconds: Math.round(G.zenSeconds), maxZen: Math.round(G.maxZen), timeToZen: G.zenReachedAt == null ? null : Math.round(G.zenReachedAt),
  };
}

function Game({ stage, muted, onToggleMute, onFinish }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const g = useRef(null);
  const finished = useRef(false);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const fn = useRef({});
  const [ui, setUi] = useState({ phase: 'gate', combo: 0, score: 0, left: Math.round(Track.available && SESSION_SECONDS !== 30 ? Track.meta.dur : SESSION_SECONDS), stress: 25, bpm: Math.round(Track.meta.bpm), zen: 0, zm: 0, rich: 0, tier: 1, stab: false, hz: false, tele: { n: 0, rt: null, dwell: null }, tremor: null, reveal: { rt: false, dwell: false, tremor: false }, toast: null, flash: { rt: false, dwell: false, tremor: false } });
  const [pressed, setPressed] = useState({ L: 0, R: 0 });
  const [size, setSize] = useState({ w: 844, h: 390, m: 105 });
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [cheatLit, setCheatLit] = useState(false);

  /* hit / miss logic: edge arrivals are scheduled on the music's beat grid */
  const doHit = (G, e, dtMs) => {
    e.state = 'hit';
    G.combo += 1;
    G.maxCombo = Math.max(G.maxCombo, G.combo);
    G.hits += 1;
    const perfect = Math.abs(dtMs) <= 70;
    const mult = (1 + Math.floor(G.combo / 10) * 0.25) * (G.isZen ? 2 : 1);
    G.score += (100 + (perfect ? 50 : 0)) * mult;
    /* Zen growth pauses after three misses in a row, until three clean hits bring the player back */
    if (!G.stab) { G.zenMeter = Math.min(100, G.zenMeter + 10); setUi((u) => ({ ...u, zm: G.zenMeter })); } /* setZenMeter(prev => Math.min(prev + 10, 100)) on every hit, paused only while stabilising after a penalty */
    if (G.stab) { G.stabHits += 1; if (G.stabHits >= 2) { G.stab = false; G.stabHits = 0; } }
    G.missRun = 0;
    G.streak += 1;
    let up = false;
    if (G.streak >= 10 && G.tier < 3) { G.tier += 1; G.streak = 0; G.maxTier = Math.max(G.maxTier, G.tier); up = true; }
    G.reactions.push(dtMs);
    const ev = { t: G.t, type: 'hit', rt: dtMs, dwell: 0 };
    G.events.push(ev);
    if (!G.sliderHeld) G.stress = Math.max(0, G.stress - 2);
    const ex = G.ex0 + e.xu * G.trackW;
    const ey = G.ty(ex);
    if (!e.mid) G.fx[e.side] = { state: 'hit', t: 0 };
    const col = e.side === 'L' ? mix(C.ice, C.mint, clamp(0.4 + G.rich, 0, 1)) : mix(C.orange, C.mint, clamp(0.4 + G.rich, 0, 1));
    G.rings.push({ x: ex, y: ey, t: 0, col });
    if (G.hz > 0.3) G.ripples.push({ x: ex, t: 0, col: mix(C.ice, C.mintWhite, 0.5) });
    for (let i = 0; i < (e.mid ? 8 : 16); i++) {
      G.particles.push({ x: ex, y: ey, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 70, life: 0, max: 0.7 + Math.random() * 0.5, col });
    }
    if (up) G.floaters.push({ x: ex, y: ey - 58, t: 0, text: tr('Deeper') });
    if (perfect) G.floaters.push({ x: ex, y: ey - 34, t: 0, text: tr('Perfect!') });
    else if (G.combo >= 3 && G.combo % 3 === 0) G.floaters.push({ x: ex, y: ey - 34, t: 0, text: tr('Flow') });
    if (G.hits === 2) { G.callouts.push({ x: ex, y: ey - 64, t: 0, text: `${tr('Reaction Time Measured')}: ${Math.abs(Math.round(dtMs))}ms` }); G.revealQ.push({ k: 'rt', at: G.t + 1.4 }); }
    if (G.hits === 6) {
      const gm = avg(G.gbuf);
      const tv = G.tremorNow();
      G.callouts.push({ x: ex, y: ey - 64, t: 0, text: `${tr('Micro-tremors Logged')}: ${tv.toFixed(2)}` });
      G.revealQ.push({ k: 'tremor', at: G.t + 1.4 });
    }
    Sound.chime(G.rich, e.side);
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) { /* no haptics */ }
    return { rt: dtMs, ev, idx: G.hits, px: ex, py: ey };
  };
  const doMiss = (G, e) => {
    /* silent: the note fades to gray, nothing else changes; three in a row drop the pattern back to tier 1 (never a game over) */
    e.state = 'miss';
    G.combo = 0;
    G.streak = 0;
    if (!G.stab) G.zenMeter = Math.max(0, G.zenMeter - 5);
    G.misses += 1;
    G.events.push({ t: G.t, type: 'miss', rt: 0, dwell: 0 });
    if (e.mid) G.ghosts.push({ x: G.ex0 + e.xu * G.trackW, t: 0 });
    else G.fx[e.side] = { state: 'miss', t: 0 };
    if (!G.sliderHeld) G.stress = Math.min(100, G.stress + 5);
    G.missRun += 1;
    if (G.missRun >= 3) {
      G.missRun = 0;
      G.penalty();
    }
  };

  const onDown = (e, side) => {
    const G = g.current;
    if (!G) return;
    setPressed((p) => ({ ...p, [side]: p[side] + 1 }));
    let hit = null;
    let rtShow = null;
    if (G.mode === 'play') {
      const bn = (Track.time() - Track.meta.offset) / G.period;
      const same = G.edges.filter((ed) => ed.state === 'pending' && ed.side === side);
      same.sort((x, y) => Math.abs(bn - x.beat) - Math.abs(bn - y.beat));
      const cands = same.filter((ed) => G.hittable(ed));
      cands.sort((x, y) => Math.abs(G.xu - x.xu) - Math.abs(G.xu - y.xu));
      let near = cands[0];
      /* fallback: a tap on the side the core is currently in (outer 30%) always counts, even if no note is queued there */
      const inZone = side === 'L' ? G.xu <= 0.3 : G.xu >= 0.7;
      if (!near && inZone && G.t - G.lastZoneHit > 0.8 && !G.edges.some((ed) => ed.state === 'pending' && ed.side === side && Math.abs(bn - ed.beat) < 0.2)) {
        near = { side, beat: bn, xu: side === 'L' ? 0 : 1, mid: false, state: 'pending' };
        G.lastZoneHit = G.t;
      }
      if (near) {
        hit = doHit(G, near, (bn - near.beat) * G.period * 1000);
        rtShow = Math.abs((bn - near.beat) * G.period * 1000);
      }
    }
    if (!Gyro.supported) G.tremorShow = 0.01 + Math.random() * 0.07; /* desktop: simulated tremor, refreshed on every tap */
    G.tele = { n: G.tele.n + 1, rt: rtShow == null ? G.tele.rt : Math.round(rtShow), dwell: G.tele.dwell };
    G.down[e.pointerId] = { t0: performance.now(), side, hit: !!hit, idx: hit ? hit.idx : 0, px: hit ? hit.px : 0, py: hit ? hit.py : 0, rt: hit ? hit.rt : null, ev: hit ? hit.ev : null, radius: (e.width || 0) / 2, pressure: e.pressure || 0 };
    if (e.width) G.radii.push(e.width / 2);
  };
  const onUp = (e, side) => {
    const G = g.current;
    if (!G) return;
    setPressed((p) => ({ ...p, [side]: Math.max(0, p[side] - 1) }));
    const d = G.down[e.pointerId];
    if (!d) return;
    delete G.down[e.pointerId];
    const dwell = performance.now() - d.t0;
    G.dwells.push(dwell);
    G.tele = { n: G.tele.n + 1, rt: G.tele.rt, dwell: Math.round(dwell) };
    if (d.hit) {
      G.dwellEma = G.dwellEma * 0.6 + dwell * 0.4;
      const nowHeavy = G.dwellEma > 300;
      if (nowHeavy && !G.heavy && G.t > G.relaxAt) { G.relaxAt = G.t + 9; G.cause(['dwell'], tr('Heavy Touch ➔ Sensory Flattened')); }
      G.heavy = nowHeavy;
      G.relaxRun = dwell < 220 ? G.relaxRun + 1 : 0;
      if (G.relaxRun >= 3 && G.t > G.relaxAt) { G.relaxRun = 0; G.relaxAt = G.t + 9; G.cause(['dwell'], tr('Relaxed Touch ➔ Sensory Enriched')); }
    }
    if (d.idx === 4) { G.callouts.push({ x: d.px, y: d.py - 64, t: 0, text: `${tr('Touch Dwell Time')}: ${Math.round(dwell)}ms` }); G.revealQ.push({ k: 'dwell', at: G.t + 1.4 }); }
    if (d.ev) d.ev.dwell = dwell;
    console.log('[Digital Phenotyping]', {
      side: d.side, hit: d.hit, reactionTimeMs: d.rt == null ? null : Math.round(d.rt),
      touchRadiusPx: +d.radius.toFixed(1), pressure: +d.pressure.toFixed(2), dwellTimeMs: Math.round(dwell),
      gyroRotationRate: Gyro.supported ? +Gyro.last.toFixed(2) : 'n/a (simulated baseline)',
    });
  };
  fn.current = { onDown, onUp };

  const endNow = () => {
    const G = g.current;
    if (!G || finished.current) return;
    finished.current = true;
    Sound.fadeOut(0.8);
    Track.fadeOut(0.8);
    finishRef.current(buildResults(G));
  };
  const endRef = useRef(endNow);
  endRef.current = endNow;

  /* engine */
  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    const ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const META = Track.meta;
    const G = {
      t: 0, stress: 25, sliderHeld: false, combo: 0, maxCombo: 0, score: 0, hits: 0, misses: 0,
      zenMeter: 0, isZen: false, zenAmt: 0, zenSeconds: 0, elapsed: 0, mode: 'gate', modeT: 0, endAlpha: 1,
      xu: 0.5, x: 0, W: 844, H: 390, m: 105, ex0: 131, ex1: 713, trackW: 582, cy: 195, amp: 0, rN: 16, rB: 11,
      period: 60 / META.bpm, bn: 0, prevBn: 0, bEff: 0, seg: null, edges: [],
      fx: { L: { state: 'idle', t: 0 }, R: { state: 'idle', t: 0 } },
      rich: 0, stage, stars: [], bpmShow: META.bpm, minBpm: META.bpm, peakStress: 25, stressHist: [],
      particles: [], trail: [], floaters: [], rings: [], events: [], reactions: [], dwells: [], radii: [], tremor: [],
      maxZen: 0, zenReachedAt: null, zenSync: 0, algoT: 0, down: {}, histT: 0,
      tier: 1, maxTier: 1, streak: 0, missRun: 0, stab: false, stabHits: 0, swing: 0, hz: 0, hzOn: false, ripples: [], ghosts: [], sky: [], gbuf: [],
      tele: { n: 0, rt: null, dwell: null }, reveal: { rt: false, dwell: false, tremor: false }, callouts: [], revealQ: [],
      motes: [], moteAcc: 0, stressHi: false, lastZoneHit: -9, tremorShow: 0.04, mockN: 0, dwellEma: 120, heavy: false, flashUntil: { rt: 0, dwell: 0, tremor: 0 }, toast: null, toastN: 0, toastCool: 0, relaxRun: 0, relaxAt: 0, tvAvg: null, spikeCool: 0,
    };
    /* causal feedback: name the metric that caused a change, highlight it for 2 s, and explain it in a toast for 3 s */
    G.cause = (keys, text, force) => {
      const k = keys.find((x) => G.reveal[x]);
      if (!k || (!force && G.t < G.toastCool)) return;
      G.flashUntil[k] = G.t + 2;
      G.toast = { text, t0: G.t, n: ++G.toastN };
      G.toastCool = G.t + 3.2;
    };
    G.sMin = Math.ceil((MIN_DURATION_MS / 1000 / G.period) * 2) / 2; /* beats per sweep at baseline (2.5 beats = 2.08 s at 72 BPM) */
    G.sCur = G.sMin; /* the sweep only ever gets slower: this floor never goes back down */
    G.hittable = (ed) => Math.abs(G.xu - ed.xu) <= (ed.mid ? 0.18 : 0.3); /* spatial: the core is in the outer 30% of that side */
    G.winB = () => (0.3 + 0.1 * clamp(G.stress / 100, 0, 1)) / G.period;
    /* sensory penalty (never a speed-up): pattern back to tier 1, glow and trail shrink to dark blue, Zen growth pauses until two clean hits */
    G.penalty = () => {
      G.tier = 1; G.streak = 0; G.combo = 0; G.stab = true; G.stabHits = 0;
      G.edges.forEach((o) => { if (o.mid && o.state === 'pending') o.state = 'gone'; });
      G.cause(['rt', 'tremor'], tr('Stress Detected ➔ Pattern Simplified'), true);
    };
    G.tremorNow = () => {
      if (!Gyro.supported) return G.tremorShow;
      const m = avg(G.gbuf);
      return G.gbuf.length > 2 ? avg(G.gbuf.map((v) => (v - m) * (v - m))) : 0;
    };
    G.noteWin = (ed) => {
      let w = G.winB();
      G.edges.forEach((o) => { if (o !== ed && o.state === 'pending' && o.side === ed.side) w = Math.min(w, 0.45 * Math.abs(o.beat - ed.beat)); });
      return w;
    };
    G.ty = (xx) => (G.stage === 2 ? G.cy + G.amp * (1 - G.hz) * Math.sin(((xx - G.ex0) / G.trackW) * Math.PI * 3) : G.cy);
    G.sky = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random(), p: Math.random() * 6.28 }));
    G.stars = Array.from({ length: 70 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random() }));
    g.current = G;

    const layout = () => {
      const w = wrap.clientWidth || 844, h = wrap.clientHeight || 390;
      G.W = w; G.H = h;
      G.m = Math.max(64, w * 0.125);
      G.ex0 = G.m + 26;
      G.ex1 = w - G.m - 26;
      G.trackW = G.ex1 - G.ex0;
      G.cy = h * 0.5;
      G.amp = h * 0.1;
      G.rN = clamp(h * 0.045, 11, 19);
      G.rB = clamp(h * 0.03, 8, 13);
      G.x = G.ex0 + G.xu * G.trackW;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      setSize({ w, h, m: G.m });
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(wrap);

    /* nothing is drawn or played until the player taps the instructions (that tap also unlocks audio) */
    G.begin = () => {
      if (G.mode !== 'gate') return;
      G.mode = 'intro';
      G.modeT = 0;
      Sound.ensure();
      Track.start();
      Sound.startMusic();
    };

    /* the pendulum swings edge to edge; every edge arrival lands exactly on a beat of the track */
    const desiredS = () => {
      const stressLvl = Math.round(clamp((G.stress - 40) / 60, 0, 1) * 5);
      return G.sMin + 0.5 * Math.max(Math.min(G.combo, 5), stressLvl);
    };
    /* tier patterns: 1 = single notes (L---R---), 2 = double taps on every other swing, 3 = syncopated clusters of 3 / 1 / 2 / 1 */
    const spawnNotes = (seg) => {
      const S = seg.S;
      const k = 0.5 + 0.25 * (S - 1);
      G.swing += 1;
      let offs = [0];
      if (G.tier === 2 && G.swing % 2 === 1) offs = [-k, 0];
      else if (G.tier === 3) { const c = [3, 1, 2, 1][G.swing % 4]; offs = c === 3 ? [-1.5 * k, -0.5 * k, 0] : c === 2 ? [-k, 0] : [0]; }
      offs.forEach((o) => {
        const p = clamp(1 + o / S, 0, 1);
        const xu = o === 0 ? seg.xu1 : seg.xu0 + (seg.xu1 - seg.xu0) * (0.5 - 0.5 * Math.cos(Math.PI * p));
        G.edges.push({ side: seg.side, beat: seg.b0 + S + o, xu, mid: o !== 0, state: 'pending' });
      });
    };
    const onSlow = () => {
      if (G.mode !== 'play') return;
      const byStress = Math.round(clamp((G.stress - 40) / 60, 0, 1) * 5) > Math.min(G.combo, 5);
      if (byStress) G.cause(['tremor', 'rt'], tr('Stress Detected ➔ Pendulum Speed Decreased'));
      else G.cause(['rt'], tr('Stable Reaction Time ➔ Pendulum Speed Decreased'));
    };
    const startPlay = (bn) => {
      G.mode = 'play';
      G.modeT = 0;
      const b0 = Math.ceil(bn + 0.25);
      G.seg = { b0, S: G.sMin, tot: G.sMin, xu0: 0.5, xu1: 1, side: 'R' };
      G.edges = [{ side: 'R', beat: b0 + G.sMin, xu: 1, mid: false, state: 'pending' }];
    };

    G.endAt = () => (SESSION_SECONDS === 30 ? 33 : Track.available ? Track.duration() : 183);
    const update = (dt) => {
      G.t += dt;
      G.modeT += dt;
      const bn = (Track.time() - META.offset) / G.period;
      G.bn = bn;
      if (G.mode === 'intro' && G.modeT > 1.5 && !Track.pending()) startPlay(bn);

      /* accuracy = bullet time: richness follows the combo, the swing stretches across more beats */
      const richT = G.mode === 'play' ? clamp(G.combo / 9, 0, 1) * (G.heavy ? 0.35 : 1) : G.rich;
      G.rich += (richT - G.rich) * Math.min(1, dt * (richT > G.rich ? 1.2 : 2.2));
      G.peakStress = Math.max(G.peakStress, G.stress);

      if (G.mode === 'play') {
        G.elapsed += dt;
        let guard = 0;
        while (bn >= G.seg.b0 + G.seg.S && guard++ < 8) {
          const prev = G.seg;
          const side = prev.side === 'R' ? 'L' : 'R';
          const S = Math.max(G.sMin, G.sCur, desiredS());
          G.sCur = S;
          const b0 = prev.b0 + prev.S;
          G.seg = { b0, S, tot: S, xu0: prev.xu1, xu1: side === 'R' ? 1 : 0, side };
          if (S > prev.S) onSlow();
          spawnNotes(G.seg);
        }
        /* slow down mid-swing when richness or the stress score asks for it (arrival stays on a beat) */
        const seg = G.seg;
        const p = (bn - seg.b0) / seg.S;
        const dS = Math.max(G.sCur, desiredS());
        if (bn >= seg.b0 && p < 0.85 && dS > seg.tot + 0.01) {
          const startEdge = seg.xu1 === 1 ? 0 : 1;
          const uProg = clamp(Math.abs(G.xu - startEdge), 0, 1);
          const remEq = dS * (1 - Math.acos(1 - 2 * uProg) / Math.PI);
          const A = Math.ceil(2 * (bn + Math.max(remEq, G.sMin * Math.abs(seg.xu1 - G.xu)))) / 2;
          const hasPend = G.edges.some((ed) => ed.state === 'pending' && ed.side === seg.side && !ed.mid);
          if (hasPend) {
            const ns = { b0: bn, S: A - bn, tot: dS, xu0: G.xu, xu1: seg.xu1, side: seg.side };
            G.seg = ns;
            G.sCur = Math.max(G.sCur, dS);
            onSlow();
            G.edges.forEach((ed) => {
              if (ed.state !== 'pending' || ed.side !== ns.side) return;
              const u = (ed.xu - ns.xu0) / (ns.xu1 - ns.xu0);
              if (u < 0) return;
              ed.beat = ns.b0 + ns.S * (Math.acos(1 - 2 * Math.min(1, u)) / Math.PI);
            });
          }
        }
        /* an edge that passes without a tap fades silently */
        G.edges.slice().forEach((ed) => { if (ed.state === 'pending' && bn > ed.beat && !G.hittable(ed)) doMiss(G, ed); });
        G.edges = G.edges.filter((ed) => ed.state === 'pending');
      }

      if (G.mode === 'ending') G.bEff += (bn - G.prevBn) * Math.pow(Math.max(0, 1 - G.modeT / 3), 2);
      else G.bEff = bn;
      G.prevBn = bn;
      if (G.seg) {
        const pp = clamp((G.bEff - G.seg.b0) / G.seg.S, 0, 1);
        const tgt = G.seg.xu0 + (G.seg.xu1 - G.seg.xu0) * (0.5 - 0.5 * Math.cos(Math.PI * pp));
        /* clinical speed cap: the core can never travel faster than the baseline swing (one full swing per beat at 72 BPM, peak 1.57 track widths per beat), whatever the clock does */
        const maxStep = ((Math.PI / 2) / (G.sMin * G.period)) * 1.05 * dt;
        G.xu += clamp(tgt - G.xu, -maxStep, maxStep);
        const eff = META.bpm / G.seg.S;
        G.bpmShow += (eff - G.bpmShow) * Math.min(1, dt * 3);
        if (G.mode === 'play') G.minBpm = Math.min(G.minBpm, G.bpmShow);
      }
      G.x = G.ex0 + G.xu * G.trackW;
      G.trail.push(G.x);
      const maxTrail = 12 + Math.round(16 * G.rich);
      while (G.trail.length > maxTrail) G.trail.shift();

      /* 5 s moving-average stress model */
      G.algoT += dt;
      if (G.algoT > 0.25 && G.mode === 'play') {
        G.algoT = 0;
        G.events = G.events.filter((e) => G.t - e.t <= 5);
        const ev = G.events;
        let algo = 25;
        if (ev.length >= 2) {
          const missRate = ev.filter((e) => e.type === 'miss').length / ev.length;
          const hs = ev.filter((e) => e.type === 'hit');
          const absRT = avg(hs.map((e) => Math.abs(e.rt)));
          const dw = avg(hs.map((e) => e.dwell).filter(Boolean));
          algo = 100 * (0.6 * missRate + 0.25 * clamp(absRT / 450, 0, 1) + 0.15 * clamp((dw - 140) / 300, 0, 1));
        }
        if (Gyro.supported) algo += 10 * clamp((Gyro.last - Gyro.baseline) / 15, 0, 1);
        if (!G.sliderHeld) G.stress += (algo - G.stress) * (1 - Math.exp(-0.25 / 8));
        if (G.stress > 70 && !G.stressHi) { G.stressHi = true; G.penalty(); } else if (G.stress < 55) G.stressHi = false;
      }

      /* Zen meter: every accurate tap raises it (see doHit); a miss costs a little */
      if (G.mode === 'play') {
        if (G.zenMeter >= 100 && !G.isZen) { G.isZen = true; Sound.resolve(); if (G.zenReachedAt == null) G.zenReachedAt = G.elapsed; }
        if (G.isZen && G.zenMeter <= 40) G.isZen = false;
        if (G.isZen) G.zenSeconds += dt;
      }
      G.maxZen = Math.max(G.maxZen, G.zenMeter);
      /* Zen climax: a slow, calm stream of mint and gold motes drifts upward */
      if (G.isZen && G.mode === 'play') {
        G.moteAcc += dt * 9;
        while (G.moteAcc >= 1 && G.motes.length < 80) {
          G.moteAcc -= 1;
          G.motes.push({ x: Math.random() * G.W, y: G.H * (0.7 + Math.random() * 0.3), vy: 12 + Math.random() * 16, ph: Math.random() * 6.28, sw: 6 + Math.random() * 10, life: 0, max: 5 + Math.random() * 3, r: 1 + Math.random() * 1.6, gold: Math.random() < 0.35 });
        }
        G.moteAcc = Math.min(G.moteAcc, 2);
      }
      G.motes.forEach((m) => { m.life += dt; m.y -= m.vy * dt; m.x += Math.sin(G.t * 0.7 + m.ph) * m.sw * dt; });
      G.motes = G.motes.filter((m) => m.life < m.max && m.y > -10);
      /* the Water Horizon: if the player is in Zen when the last 15 seconds begin, the scene turns to night over the sea */
      if (G.mode === 'play' && !G.hzOn && Track.time() >= G.endAt() - 15 && G.isZen) { G.hzOn = true; Sound.setHeavy(1); }
      G.hz += ((G.hzOn ? 1 : 0) - G.hz) * Math.min(1, dt * 0.8);
      G.ripples.forEach((r) => { r.t += dt; });
      G.ripples = G.ripples.filter((r) => r.t < 2.4);
      G.callouts.forEach((c) => { c.t += dt; });
      G.callouts = G.callouts.filter((c) => c.t < 2.6);
      G.revealQ = G.revealQ.filter((q) => { if (G.t >= q.at) { G.reveal = { ...G.reveal, [q.k]: true }; return false; } return true; });
      G.ghosts.forEach((r) => { r.t += dt; });
      G.ghosts = G.ghosts.filter((r) => r.t < 0.9);
      G.zenAmt += ((G.isZen ? 1 : 0) - G.zenAmt) * Math.min(1, dt * 0.8);
      if (G.stage === 2) {
        const sp = 0.06 * (G.bpmShow / META.bpm);
        G.stars.forEach((st) => { st.r += dt * sp * (0.4 + st.r * 1.6); if (st.r > 1) { st.r = 0.02; st.a = Math.random() * Math.PI * 2; } });
      }

      ['L', 'R'].forEach((sd) => {
        const f = G.fx[sd];
        if (f.state !== 'idle') { f.t += dt; if (f.t > (f.state === 'hit' ? 0.6 : 0.9)) f.state = 'idle'; }
      });
      G.rings.forEach((r) => { r.t += dt; });
      G.rings = G.rings.filter((r) => r.t < 0.95);
      G.particles.forEach((p2) => { p2.life += dt; p2.x += p2.vx * dt; p2.y += p2.vy * dt; });
      G.particles = G.particles.filter((p2) => p2.life < p2.max);
      G.floaters.forEach((f) => { f.t += dt; });
      G.floaters = G.floaters.filter((f) => f.t < 0.9);

      /* session end: slow to a stop over 3 s, desaturate, fade, hand back */
      if (G.mode === 'play' && Track.time() >= G.endAt() - 3) { G.mode = 'ending'; G.modeT = 0; G.bEff = bn; G.edges = []; Sound.fadeOut(3); Track.fadeOut(3); }
      if (G.mode === 'ending') {
        G.endAlpha = Math.max(0, 1 - G.modeT / 3);
        if (G.modeT >= 3 && !finished.current) { finished.current = true; const res = buildResults(G); console.table(res); finishRef.current(res); }
      }
    };

    const draw = () => {
      const { W, H, cy, x, ex0, ex1 } = G;
      const z = Math.max(G.zenAmt, G.rich * 0.9);
      const ty = G.ty;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (G.mode === 'gate') return;
      const hz = G.hz;
      const A = lerp(mix(C.trackA, C.mint, z), '#d5e3ff', hz * 0.8), B = lerp(mix(C.trackB, C.mintWhite, z), '#ffffff', hz * 0.7);
      if (hz > 0.01) {
        ctx.save();
        ctx.globalAlpha = hz;
        const sk = ctx.createLinearGradient(0, 0, 0, cy);
        sk.addColorStop(0, '#030818'); sk.addColorStop(0.6, '#0b1f4a'); sk.addColorStop(1, '#2c5399');
        ctx.fillStyle = sk; ctx.fillRect(0, 0, W, cy);
        const oc = ctx.createLinearGradient(0, cy, 0, H);
        oc.addColorStop(0, '#0c2349'); oc.addColorStop(0.5, '#061329'); oc.addColorStop(1, '#020712');
        ctx.fillStyle = oc; ctx.fillRect(0, cy, W, H - cy);
        G.sky.forEach((st) => {
          ctx.fillStyle = `rgba(215,230,255,${(0.2 + 0.4 * st.r) * (0.85 + 0.15 * Math.sin(G.t * 0.7 + st.p))})`;
          ctx.beginPath(); ctx.arc(st.x * W, st.y * cy * 0.92, 0.5 + st.r * 1.1, 0, Math.PI * 2); ctx.fill();
        });
        const hg = ctx.createLinearGradient(0, cy - 70, 0, cy + 40);
        hg.addColorStop(0, 'rgba(150,190,255,0)'); hg.addColorStop(0.62, 'rgba(170,205,255,.30)'); hg.addColorStop(1, 'rgba(150,190,255,0)');
        ctx.fillStyle = hg; ctx.fillRect(0, cy - 70, W, 110);
        for (let k = 1; k <= 6; k++) {
          const yy2 = cy + (H - cy) * Math.pow(k / 6, 1.7);
          ctx.strokeStyle = `rgba(150,190,255,${0.05 * (1 - k / 8)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, yy2); ctx.lineTo(W, yy2); ctx.stroke();
        }
        ctx.restore();
      }

      /* optic flow (stage 2) */
      if (G.stage === 2) {
        const sc = mix('#bcd6ff', C.mint, z);
        G.stars.forEach((st) => {
          ctx.fillStyle = rgba(sc, (0.12 + 0.55 * st.r) * (0.6 + 0.4 * z));
          ctx.beginPath(); ctx.arc(W / 2 + Math.cos(st.a) * st.r * W * 0.62, H / 2 + Math.sin(st.a) * st.r * H * 0.7, 0.5 + 1.7 * st.r, 0, Math.PI * 2); ctx.fill();
        });
      }
      /* perspective grid: opens up as accuracy rises */
      ctx.lineWidth = 1;
      for (let i = -9; i <= 9; i++) {
        if (!i) continue;
        const spread = W * (0.1 + 0.17 * G.rich);
        ctx.strokeStyle = rgba(A, (0.03 + 0.1 * G.rich * (1 - Math.abs(i) / 11)) * (1 - hz));
        ctx.beginPath(); ctx.moveTo(W / 2, cy); ctx.lineTo(W / 2 + i * spread, H); ctx.moveTo(W / 2, cy); ctx.lineTo(W / 2 + i * spread, 0); ctx.stroke();
      }
      for (let k = 1; k <= 5; k++) {
        const off = (H / 2) * Math.pow(k / 5, 1.8);
        ctx.strokeStyle = rgba(A, (0.025 + 0.07 * G.rich) * (1 - hz));
        ctx.beginPath(); ctx.moveTo(0, cy - off); ctx.lineTo(W, cy - off); ctx.moveTo(0, cy + off); ctx.lineTo(W, cy + off); ctx.stroke();
      }

      /* Zen aura: a soft, slowly pulsing mint/cyan glow behind the track */
      if (G.zenAmt > 0.01) {
        const pu = 0.5 + 0.5 * Math.sin(G.t * 1.1);
        const ag = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, W * 0.62);
        ag.addColorStop(0, `rgba(45,212,191,${(0.10 + 0.08 * pu) * G.zenAmt})`);
        ag.addColorStop(0.5, `rgba(45,212,191,${0.04 * G.zenAmt})`);
        ag.addColorStop(1, 'rgba(45,212,191,0)');
        ctx.fillStyle = ag;
        ctx.fillRect(0, 0, W, H);
      }

      /* track */
      const trackPath = () => {
        ctx.beginPath();
        const x0 = ex0 - 16, x1 = ex1 + 16, nn = G.stage === 2 ? 80 : 1;
        for (let i = 0; i <= nn; i++) { const px = x0 + ((x1 - x0) * i) / nn; if (i) ctx.lineTo(px, ty(px)); else ctx.moveTo(px, ty(px)); }
      };
      const grad = ctx.createLinearGradient(ex0, 0, ex1, 0);
      grad.addColorStop(0, rgba(A, 1));
      grad.addColorStop(1, rgba(B, 1));
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(A, 0.12);
      ctx.lineWidth = 12;
      trackPath(); ctx.stroke();
      ctx.save();
      ctx.shadowColor = rgba(A, 0.9);
      ctx.shadowBlur = 10 + 14 * z;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3;
      trackPath(); ctx.stroke();
      ctx.restore();
      if (G.zenAmt > 0.01) {
        ctx.save();
        ctx.shadowColor = `rgba(45,212,191,${0.5 * G.zenAmt * (0.7 + 0.3 * Math.sin(G.t * 1.1))})`;
        ctx.shadowBlur = 30;
        ctx.strokeStyle = `rgba(153,246,228,${0.55 * G.zenAmt})`;
        ctx.lineWidth = 2;
        trackPath(); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(190,210,255,.28)';
      ctx.fillRect(W / 2 - 1, ty(W / 2) - 9, 2, 18);

      /* edge targets: a ring closes in on each one as the core approaches; the beat window is where it glows */
      const winB = G.winB();
      ['L', 'R'].forEach((side) => {
        const nx = side === 'L' ? ex0 : ex1, ny = ty(nx);
        const base = side === 'L' ? mix(C.ice, C.mint, z) : mix(C.orange, C.mintWhite, z);
        const r = G.rN * 1.15;
        const pend = G.edges.find((ed) => ed.side === side && !ed.mid);
        const f = G.fx[side];
        let near = 0, open = false;
        if (pend && G.mode === 'play') {
          const dsec = (pend.beat - G.bn) * G.period;
          near = clamp(1 - dsec / 1.3, 0, 1);
          open = G.hittable(pend);
        }
        const al = G.endAlpha;
        if (f.state === 'hit') {
          const k = f.t / 0.6;
          ctx.strokeStyle = rgba(base, 0.9 * (1 - k) * al);
          ctx.lineWidth = 2.5 * (1 - k) + 0.5;
          ctx.beginPath(); ctx.arc(nx, ny, r * (1 + k * 2.6), 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = rgba(base, 0.5 * (1 - k) * al);
          ctx.beginPath(); ctx.arc(nx, ny, r * 0.5, 0, Math.PI * 2); ctx.fill();
          return;
        }
        if (f.state === 'miss') {
          const k = f.t / 0.9, gr = hex(C.gray);
          ctx.strokeStyle = rgba(gr, 0.75 * (1 - k) * al);
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = rgba(gr, 0.6 * (1 - k) * al);
          ctx.beginPath(); ctx.arc(nx, ny, r * 0.36, 0, Math.PI * 2); ctx.fill();
          return;
        }
        const glowR = r * (2.4 + 3 * z);
        const gl = ctx.createRadialGradient(nx, ny, 0, nx, ny, glowR);
        gl.addColorStop(0, rgba(base, (0.1 + 0.3 * near + (open ? 0.25 : 0)) * al));
        gl.addColorStop(1, rgba(base, 0));
        ctx.fillStyle = gl;
        ctx.beginPath(); ctx.arc(nx, ny, glowR, 0, Math.PI * 2); ctx.fill();
        if (near > 0 && !open) {
          ctx.strokeStyle = rgba(base, 0.55 * near * al);
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(nx, ny, r * (1 + 2.4 * (1 - near)), 0, Math.PI * 2); ctx.stroke();
        }
        if (open) {
          ctx.strokeStyle = rgba(base, 0.5 * al);
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(nx, ny, r * 1.7, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = rgba(base, (0.1 + 0.1 * near) * al);
        ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba(base, (0.4 + 0.55 * near + (open ? 0.1 : 0)) * al);
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = rgba(base, (0.5 + 0.45 * near) * al);
        ctx.beginPath(); ctx.arc(nx, ny, r * 0.36, 0, Math.PI * 2); ctx.fill();
      });

      /* notes spread along the track: each closes in as the pendulum approaches, and glows while its window is open */
      G.edges.forEach((ed) => {
        if (!ed.mid || ed.state !== 'pending' || G.mode !== 'play') return;
        const nx = ex0 + ed.xu * G.trackW, ny = ty(nx);
        const base = ed.side === 'L' ? mix(C.ice, C.mint, z) : mix(C.orange, C.mintWhite, z);
        const r = G.rN * 0.72;
        const near = clamp(1 - ((ed.beat - G.bn) * G.period) / 1.3, 0, 1);
        const open = G.hittable(ed);
        const al = G.endAlpha * clamp((ed.beat - G.bn) * 2 + 0.6, 0, 1);
        const gl = ctx.createRadialGradient(nx, ny, 0, nx, ny, r * 3);
        gl.addColorStop(0, rgba(base, (0.12 + 0.3 * near + (open ? 0.25 : 0)) * al)); gl.addColorStop(1, rgba(base, 0));
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(nx, ny, r * 3, 0, Math.PI * 2); ctx.fill();
        if (near > 0 && !open) {
          ctx.strokeStyle = rgba(base, 0.5 * near * al); ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(nx, ny, r * (1 + 2 * (1 - near)), 0, Math.PI * 2); ctx.stroke();
        }
        ctx.strokeStyle = rgba(base, (0.45 + 0.5 * near) * al); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = rgba(base, (0.5 + 0.4 * near) * al);
        ctx.beginPath(); ctx.arc(nx, ny, r * 0.4, 0, Math.PI * 2); ctx.fill();
      });
      G.ghosts.forEach((gh) => {
        const k = gh.t / 0.9, gr = hex(C.gray);
        ctx.strokeStyle = rgba(gr, 0.7 * (1 - k)); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(gh.x, ty(gh.x), G.rN * 0.72, 0, Math.PI * 2); ctx.stroke();
      });

      /* water ripples: each accurate tap sends soft ellipses across the sea */
      const sy = cy + (H - cy) * 0.36;
      G.ripples.forEach((rp) => {
        const k = rp.t / 2.4;
        for (let j = 0; j < 3; j++) {
          const kk = k - j * 0.13;
          if (kk <= 0 || kk >= 1) continue;
          const e2 = 1 - Math.pow(1 - kk, 2), rx = 10 + 160 * e2;
          ctx.strokeStyle = rgba(rp.col, 0.5 * (1 - kk)); ctx.lineWidth = 1.8 * (1 - kk) + 0.4;
          ctx.beginPath(); ctx.ellipse(rp.x, sy, rx, rx * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
        }
        const rr = 10 + 160 * (1 - Math.pow(1 - k, 2));
        ctx.save(); ctx.translate(rp.x, sy); ctx.scale(1, 0.26);
        const rg2 = ctx.createRadialGradient(0, 0, 0, 0, 0, rr);
        rg2.addColorStop(0, rgba(rp.col, 0)); rg2.addColorStop(1, rgba(rp.col, 0.16 * (1 - k)));
        ctx.fillStyle = rg2; ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      /* soft rings of light from the edge: the tap anchors the pendulum */
      G.rings.forEach((r) => {
        const k = r.t / 0.95, e = 1 - Math.pow(1 - k, 2), rad = 12 + 100 * e;
        ctx.strokeStyle = rgba(r.col, 0.6 * (1 - k));
        ctx.lineWidth = 2.6 * (1 - k) + 0.6;
        ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke();
        const rg = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, rad);
        rg.addColorStop(0, rgba(r.col, 0));
        rg.addColorStop(1, rgba(r.col, 0.14 * (1 - k)));
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.fill();
      });

      /* sparks */
      G.particles.forEach((p) => {
        const k = 1 - p.life / p.max;
        ctx.fillStyle = rgba(p.col, 0.85 * k);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1 + 2 * k, 0, Math.PI * 2); ctx.fill();
      });

      G.motes.forEach((m) => {
        const k = m.life / m.max, al = Math.sin(Math.PI * k) * 0.6;
        ctx.fillStyle = m.gold ? `rgba(245,215,122,${al})` : `rgba(143,240,200,${al})`;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      });

      /* tracker + trail: wider and mint as accuracy rises */
      const zt = Math.min(1, Math.max(z, G.rich * 1.15));
      const bc = mix('#cfe3ff', '#e8fff6', zt), glow = mix('#5a8fe0', C.mint, zt);
      G.trail.forEach((tx, i) => {
        const k = i / G.trail.length;
        ctx.fillStyle = rgba(glow, 0.1 * k);
        ctx.beginPath(); ctx.arc(tx, ty(tx), G.rB * (0.5 + 0.5 * k) * (1 + 1.3 * zt), 0, Math.PI * 2); ctx.fill();
      });
      const pulse = G.mode === 'intro' ? 1 + 0.08 * Math.sin(G.t * 2.2) : 1;
      const yy = ty(x);
      ctx.save();
      ctx.shadowColor = rgba(glow, 0.95);
      ctx.shadowBlur = 24 + 14 * z;
      const bg = ctx.createRadialGradient(x, yy, 0, x, yy, G.rB * pulse);
      bg.addColorStop(0, 'rgba(255,255,255,1)');
      bg.addColorStop(0.6, rgba(bc, 1));
      bg.addColorStop(1, rgba(glow, 0.9));
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(x, yy, G.rB * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      /* the ball becomes a soft moon on the horizon, with its reflection in the water */
      if (hz > 0.01) {
        ctx.save();
        ctx.globalAlpha = hz;
        const mr = G.rB * 1.9;
        for (let i = 0; i < 10; i++) {
          const ry = cy + 8 + i * i * 1.5, wob = Math.sin(G.t * 1.3 + i) * 3;
          ctx.fillStyle = `rgba(200,220,255,${0.26 * (1 - i / 10)})`;
          ctx.beginPath(); ctx.ellipse(x + wob, ry, mr * (1.5 - i * 0.1), 1.8 + i * 0.25, 0, 0, Math.PI * 2); ctx.fill();
        }
        const halo = ctx.createRadialGradient(x, yy, 0, x, yy, mr * 6);
        halo.addColorStop(0, 'rgba(200,220,255,.42)'); halo.addColorStop(1, 'rgba(200,220,255,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, yy, mr * 6, 0, Math.PI * 2); ctx.fill();
        ctx.shadowColor = 'rgba(190,215,255,.9)'; ctx.shadowBlur = 36;
        const mg = ctx.createRadialGradient(x - mr * 0.25, yy - mr * 0.25, 0, x, yy, mr);
        mg.addColorStop(0, '#fffdf2'); mg.addColorStop(1, '#cfdcf5');
        ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(x, yy, mr, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(150,170,205,.28)';
        ctx.beginPath(); ctx.arc(x + mr * 0.3, yy + mr * 0.2, mr * 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x - mr * 0.35, yy + mr * 0.35, mr * 0.13, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      /* first-time telemetry call-outs near the tap */
      ctx.direction = LANG === 'he' ? 'rtl' : 'ltr';
      ctx.font = '600 12.5px "JetBrains Mono", "Assistant", ui-monospace, monospace';
      G.callouts.forEach((c) => {
        const k = c.t / 2.6, al = Math.min(1, c.t / 0.25) * (k > 0.75 ? (1 - k) / 0.25 : 1);
        const tw = (ctx.measureText(c.text) || {}).width || c.text.length * 7.6;
        const cx2 = clamp(c.x, tw / 2 + 12, W - tw / 2 - 12), cy2 = c.y - 8 * k;
        ctx.fillStyle = `rgba(4,12,22,${0.7 * al})`;
        ctx.fillRect(cx2 - tw / 2 - 8, cy2 - 15, tw + 16, 23);
        ctx.strokeStyle = `rgba(94,242,160,${0.35 * al})`; ctx.lineWidth = 1;
        ctx.strokeRect(cx2 - tw / 2 - 8, cy2 - 15, tw + 16, 23);
        ctx.fillStyle = `rgba(127,240,180,${al})`;
        ctx.fillText(c.text, cx2, cy2);
      });

      /* floating labels */
      ctx.textAlign = 'center';
      ctx.font = '700 15px Assistant, system-ui, sans-serif';
      G.floaters.forEach((f) => {
        const k = f.t / 0.9;
        ctx.fillStyle = rgba(hex(C.mint), 1 - k);
        ctx.fillText(f.text, f.x, f.y - 26 * k);
      });
    };

    let raf = 0;
    let last = performance.now();
    const loop = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
      last = ts;
      update(dt);
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const hud = setInterval(() => {
      if (G.mode === 'play') {
        G.tremor.push(Gyro.read(G.stress));
        G.histT += 0.1;
        if (G.histT >= 1) { G.histT = 0; G.stressHist.push(G.stress); }
      }
      G.gbuf.push(Gyro.read(G.stress)); if (G.gbuf.length > 30) G.gbuf.shift();
      const gm = avg(G.gbuf);
      const tremorVar = G.gbuf.length > 2 ? avg(G.gbuf.map((v) => (v - gm) * (v - gm))) : 0;
      if (!Gyro.supported && ++G.mockN % 2 === 0) G.tremorShow = 0.01 + Math.random() * 0.07;
      G.tvAvg = G.tvAvg == null ? tremorVar : G.tvAvg * 0.98 + tremorVar * 0.02;
      if (G.mode === 'play' && tremorVar > G.tvAvg * 6 + 1 && G.t > G.spikeCool) {
        G.spikeCool = G.t + 8;
        G.penalty();
      }
      setUi((u) => ({
        toast: G.toast && G.t - G.toast.t0 < 3 ? { text: G.toast.text, n: G.toast.n } : null,
        flash: { rt: G.flashUntil.rt > G.t, dwell: G.flashUntil.dwell > G.t, tremor: G.flashUntil.tremor > G.t },
        tier: G.tier, stab: G.stab, hz: G.hzOn, reveal: G.reveal, tele: G.tele, tremor: Gyro.supported ? tremorVar : G.tremorShow,
        phase: G.mode, combo: G.combo, left: Math.max(0, Math.ceil(G.endAt() - Track.time())),
        stress: G.sliderHeld ? u.stress : Math.round(G.stress), bpm: Math.round(META.bpm), sweep: G.seg ? G.seg.tot * G.period : G.sMin * G.period, zen: G.zenAmt, zm: G.zenMeter, rich: G.rich,
      }));
    }, 100);

    /* laptop controls: arrows / A, L tap; up / down fake stress */
    const keys = {};
    const kd = (e) => {
      if (e.repeat) return;
      const side = e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' ? 'L' : e.key === 'ArrowRight' || e.key === 'l' || e.key === 'L' ? 'R' : null;
      if (side) { keys[e.key] = side; fn.current.onDown({ pointerId: `key-${side}`, width: 0, pressure: 0 }, side); e.preventDefault(); }
      if (e.key === 'z' || e.key === 'Z') { G.zenMeter = 100; e.preventDefault(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        G.sliderHeld = false;
        G.stress = clamp(G.stress + (e.key === 'ArrowUp' ? 10 : -10), 0, 100);
        setUi((u) => ({ ...u, stress: Math.round(G.stress) }));
        setCheatLit(true);
        e.preventDefault();
      }
    };
    const ku = (e) => {
      const side = keys[e.key];
      if (side) { delete keys[e.key]; fn.current.onUp({ pointerId: `key-${side}` }, side); }
    };
    const pu = () => { G.sliderHeld = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('pointerup', pu);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(hud);
      ro.disconnect();
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('pointerup', pu);
      Track.stop();
      Sound.stopMusic(false);
      Sound.setHeavy(0);
    };
  }, []);

  useEffect(() => {
    if (!confirmEnd) return undefined;
    const id = setTimeout(() => setConfirmEnd(false), 3000);
    return () => clearTimeout(id);
  }, [confirmEnd]);

  const ending = ui.phase === 'ending' || ui.phase === 'sync';
  const mm = Math.floor(ui.left / 60), ss = String(ui.left % 60).padStart(2, '0');
  const sliderH = Math.round(size.h * 0.56);
  const setStressFromSlider = (v) => {
    const G = g.current;
    if (!G) return;
    G.sliderHeld = true;
    G.stress = v;
    setUi((u) => ({ ...u, stress: v }));
  };

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 overflow-hidden game-bg select-none"
      style={{ filter: ending && !ui.hz ? 'saturate(0) brightness(.88)' : 'none', transition: 'filter 3s ease-out', touchAction: 'none' }}
    >
      <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse ${40 + 48 * ui.rich}% ${48 + 40 * ui.rich}% at 50% 50%, rgba(126,232,192,${0.03 + 0.2 * ui.rich}) 0%, rgba(126,232,192,0) 100%)` }} />
      <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse at 50% 50%, rgba(2,4,12,0) 35%, rgba(2,4,12,${0.6 * (1 - ui.rich)}) 100%)`, zIndex: 1 }} />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }} />

      {/* side rails (visual only) */}
      <div className="absolute left-0 top-0 bottom-0 rail rail-l pointer-events-none" style={{ width: size.m, zIndex: 2 }}>
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
          <p className="font-num text-[11px] tracking-[.18em] text-dim">{tr('combo')}</p>
          <p className="font-num font-bold text-mint leading-none mt-1" style={{ fontSize: clamp(size.h * 0.09, 22, 36) }}>x{ui.combo}</p>
          <div className="flex justify-center gap-1.5 mt-3" aria-label={`Pattern level ${ui.tier}`}>
            {[1, 2, 3].map((i) => <span key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: i <= ui.tier ? C.mint : 'rgba(150,180,240,.25)', transition: 'background .6s' }} />)}
          </div>
        </div>
        <div className={`absolute left-1/2 -translate-x-1/2 bottom-4 pad-btn ${pressed.L ? 'pad-on-l' : ''}`}>{tr('left')}</div>
      </div>
      <div className="absolute right-0 top-0 bottom-0 rail rail-r pointer-events-none" style={{ width: size.m, zIndex: 2 }}>
        <div className={`absolute left-1/2 -translate-x-1/2 bottom-4 pad-btn ${pressed.R ? 'pad-on-r' : ''}`}>{tr('right')}</div>
      </div>

      {/* invisible hitboxes: left 50% / right 50% of the screen */}
      <div
        role="button" aria-label="Left tap area" className="absolute left-0 top-0 bottom-0 touch-none" style={{ width: '50%', zIndex: 10 }}
        onPointerDown={(e) => fn.current.onDown(e, 'L')} onPointerUp={(e) => fn.current.onUp(e, 'L')} onPointerCancel={(e) => fn.current.onUp(e, 'L')}
      />
      <div
        role="button" aria-label="Right tap area" className="absolute right-0 top-0 bottom-0 touch-none" style={{ width: '50%', zIndex: 10 }}
        onPointerDown={(e) => fn.current.onDown(e, 'R')} onPointerUp={(e) => fn.current.onUp(e, 'R')} onPointerCancel={(e) => fn.current.onUp(e, 'R')}
      />

      {/* Clinical telemetry HUD (for judges): revealed one line at a time; the metric that causes a change is highlighted for 2 s */}
      {(ui.reveal.rt || ui.reveal.dwell || ui.reveal.tremor) && (
        <div className="absolute pointer-events-none flex flex-col items-center" style={{ left: '50%', bottom: 10, transform: 'translateX(-50%)', zIndex: 20 }}>
          {ui.toast && <div key={ui.toast.n} className="causal-toast font-num mb-1.5" role="status">{ui.toast.text}</div>}
          <div className="font-num screen-in" style={{ padding: '6px 9px', borderRadius: 8, background: 'rgba(4,12,22,.55)', border: '1px solid rgba(94,242,160,.25)', color: '#5ef2a0', fontSize: 10.5, lineHeight: 1.55, minWidth: 230 }} aria-label="Clinical telemetry">
            <p style={{ opacity: 0.6, fontSize: 9.5 }}>{tr('Clinical telemetry · live')}</p>
            {ui.reveal.rt && <p className={`hud-line screen-in ${ui.flash.rt ? 'hud-flash' : ''}`}>{tr('Reaction Time (Touch Screen)')}: {ui.tele.rt == null ? '--' : ui.tele.rt} ms</p>}
            {ui.reveal.dwell && <p className={`hud-line screen-in ${ui.flash.dwell ? 'hud-flash' : ''}`}>{tr('Dwell Time (Touch Screen)')}: {ui.tele.dwell == null ? '--' : ui.tele.dwell} ms</p>}
            {ui.reveal.tremor && <p className={`hud-line screen-in ${ui.flash.tremor ? 'hud-flash' : ''}`}>{tr('Tremors (Device Gyroscope)')}: {(ui.tremor || 0).toFixed(2)}</p>}
          </div>
        </div>
      )}

      {/* HUD */}
      <div className="absolute inset-x-0 top-3 flex flex-col items-center pointer-events-none" style={{ zIndex: 20 }}>
        <p className="font-num text-[17px] font-semibold tabular-nums">{mm}:{ss}</p>
        <p className="font-num text-[11px] text-dim tabular-nums">{tr('Music Tempo')}: {ui.bpm} BPM<span className="opacity-60"> · {tr('Sweep')}: {(ui.sweep || 0).toFixed(1)} {LANG === 'he' ? 'שנ׳' : 's'}</span></p>
        <p className="text-[12px] text-dim mt-0.5" style={{ opacity: ui.phase === 'play' ? 1 : 0, transition: 'opacity .6s' }}>{tr(ui.stab ? 'Settling back in' : ui.rich > 0.2 ? 'In sync with the light' : 'Finding your rhythm')}</p>
        <div className="zen-bar" role="progressbar" aria-label="Zen meter" aria-valuenow={Math.round(ui.zm)}><div className="zen-fill" style={{ width: `${ui.zm}%` }} /></div>
        <p className="font-num text-[10px] tracking-[.2em] text-mint mt-1" style={{ opacity: clamp((ui.zen - 0.2) * 1.5, 0, 1) }}>{tr('Zen mode')}</p>
      </div>
      <button
        className="absolute rail-btn" style={{ left: size.m / 2 - 18, top: 12, zIndex: 20 }}
        aria-label={confirmEnd ? 'Tap again to end the game' : 'End game'}
        onClick={() => (confirmEnd ? endRef.current() : setConfirmEnd(true))}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {confirmEnd && <p className="absolute font-num text-[11px] text-dim" style={{ left: 10, top: 54, zIndex: 20, width: size.m - 12 }}>{tr('Tap again to end')}</p>}
      <button className="absolute rail-btn" style={{ right: size.m / 2 - 18, top: '50%', marginTop: -18, zIndex: 20 }} aria-label={muted ? 'Unmute sound' : 'Mute sound'} onClick={onToggleMute}>
        <SoundIcon off={muted} />
      </button>

      {/* tap-to-start gate: only the instructions, until the player taps */}
      {ui.phase === 'gate' && (
        <div
          className="absolute inset-0 flex items-center justify-center cursor-pointer game-bg" style={{ zIndex: 40 }}
          role="button" aria-label="Tap to start" onPointerDown={() => { if (g.current) g.current.begin(); }}
        >
          <p className="gate-text text-lg leading-relaxed text-gray-300 text-center px-8">{tr('Follow the rhythm of the light.')}<br />{tr('Tap left or right as it reaches the edge.')}</p>
        </div>
      )}

      {/* Cheat panel for judges: faint vertical stress slider, z-index 999 */}
      <div
        className="absolute cheat-wrap" style={{ right: 4, top: '50%', marginTop: -sliderH / 2 - 6, width: 30, height: sliderH, zIndex: 999, opacity: cheatLit ? 1 : undefined }}
        onPointerEnter={() => setCheatLit(true)} onPointerLeave={() => setCheatLit(false)}
      >
        <input
          type="range" min="0" max="100" step="1" value={ui.stress} aria-label="Demo stress score"
          className="cheat"
          style={{ width: sliderH, position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%) rotate(-90deg)' }}
          onPointerDown={() => { if (g.current) g.current.sliderHeld = true; }}
          onPointerUp={() => { if (g.current) g.current.sliderHeld = false; }}
          onInput={(e) => setStressFromSlider(Number(e.target.value))}
          onKeyUp={() => { if (g.current) g.current.sliderHeld = false; }}
        />
        <span className="absolute font-num text-[10px] text-dim cheat-label" style={{ right: 32, top: -4, whiteSpace: 'nowrap' }}>stress {ui.stress}</span>
      </div>

      {ui.phase === 'ending' && <div className="absolute inset-0 pointer-events-none end-fade" style={{ background: '#0a1128', zIndex: 30 }} />}
    </div>
  );
}

/* ---------- App shell ---------- */
function App() {
  const [screen, setScreen] = useState('DASHBOARD');
  const [pre, setPre] = useState(50);
  const [postRate, setPostRate] = useState(null);
  const [prevZen, setPrevZen] = useState(() => store.get('prevZen', null));
  const [rewardPrev, setRewardPrev] = useState(null);
  const [preRate, setPreRate] = useState(null);
  const [calibrated, setCalibrated] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lang, setLang] = useState(LANG);
  const [sessions, setSessions] = useState(() => store.get('sessions', 0));
  const [result, setResult] = useState(null);
  const [summary, setSummary] = useState(null);
  const stageRef = useRef(null);
  const [stage, setStage] = useState({ w: window.innerWidth, h: window.innerHeight });

  useEffect(() => {
    const el = stageRef.current;
    const measure = () => setStage({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => { store.set('sessions', sessions); }, [sessions]);
  useEffect(() => { store.set('prevZen', prevZen); }, [prevZen]);

  const toggleLang = () => { LANG = LANG === 'he' ? 'en' : 'he'; store.set('lang', LANG); document.documentElement.lang = LANG; setLang(LANG); };
  useEffect(() => { document.documentElement.lang = LANG; }, []);
  const toggleMute = () => { Sound.setMuted(!muted); Track.setMuted(!muted); setMuted(!muted); };
  const startGame = () => { Sound.ensure(); setScreen('GAMEPLAY'); };
  const finishSession = (goSOS) => {
    setSummary({ pre, post: postRate, res: result });
    setSessions((s) => s + 1);
    setScreen(goSOS ? 'SOS' : 'DASHBOARD');
  };

  let content = null;
  if (screen === 'DASHBOARD') {
    content = (
      <Dashboard
        sessions={sessions} lang={lang} onLang={toggleLang}
        onStart={() => { Gyro.enable(); Sound.ensure(); Track.prepare(); setScreen('PRE_CHECKIN'); }}
        onSOS={() => setScreen('SOS')}
        onInfo={() => setScreen('INFO')}
        onDemoAdd={() => setSessions((n) => Math.min(n + 1, 99))}
        onReset={() => { setSessions(0); setPrevZen(null); setSummary(null); }}
      />
    );
  } else if (screen === 'PRE_CHECKIN') {
    content = (
      <PreCheckin
        value={pre} setValue={setPre}
        onNext={(rate) => {
          setPreRate(rate);
          if (!calibrated) setScreen('CALIBRATION'); else startGame();
        }}
      />
    );
  } else if (screen === 'CALIBRATION') {
    content = <Calibration onDone={() => { setCalibrated(true); startGame(); }} />;
  } else if (screen === 'GAMEPLAY') {
    content = (
      <Game
        stage={sessions >= 2 ? 2 : 1} muted={muted} onToggleMute={toggleMute}
        onFinish={(res) => {
          setResult(res);
          setRewardPrev(prevZen);
          if (res.timeToZen != null) setPrevZen(res.timeToZen);
          setScreen('POST_BREATHING');
        }}
      />
    );
  } else if (screen === 'INFO') {
    content = <InfoScreen onClose={() => setScreen('DASHBOARD')} />;
  } else if (screen === 'POST_BREATHING') {
    const pr = postRateFor(pre, result ? result.maxZen : 0);
    content = (
      <Screen>
        <BreathExercise label="One more slow breath" tag="Rate captured:" rate={pr} onDone={() => { setPostRate(pr); setScreen('BREATHING_RESULTS'); }} />
      </Screen>
    );
  } else if (screen === 'BREATHING_RESULTS') {
    content = <BreathingResults pre={preRate || estimateRate(pre, 0)} post={postRate || postRateFor(pre, result ? result.maxZen : 0)} onNext={() => setScreen('POST_CHECKIN')} />;
  } else if (screen === 'POST_CHECKIN') {
    content = <Reward res={result} prevZen={rewardPrev} onFinish={(goSOS) => finishSession(goSOS)} />;
  } else {
    content = <SOS onBack={() => setScreen('DASHBOARD')} />;
  }

  /* Every screen is landscape. On a phone held upright the whole app is rotated 90 degrees. */
  const isPhone = Math.min(stage.w, stage.h) <= 520;
  const portrait = isPhone && stage.h > stage.w;
  let body;
  if (isPhone) {
    body = portrait ? (
      <div className="absolute overflow-hidden" style={{ left: 0, top: 0, width: stage.h, height: stage.w, transformOrigin: '0 0', transform: `translateX(${stage.w}px) rotate(90deg)` }}>{content}</div>
    ) : (
      <div className="absolute inset-0 overflow-hidden">{content}</div>
    );
    body = <div className="relative w-full h-full overflow-hidden">{body}</div>;
  } else {
    const fw = 844, fh = 390, bez = 10;
    const s = Math.min(1, (stage.w - 32) / (fw + bez * 2), (stage.h - 64) / (fh + bez * 2));
    body = (
      <div className="w-full h-full flex flex-col items-center justify-center gap-4">
        <div style={{ width: (fw + bez * 2) * s, height: (fh + bez * 2) * s }}>
          <div className="phone-frame" style={{ width: fw + bez * 2, height: fh + bez * 2, padding: bez, transform: `scale(${s})`, transformOrigin: '0 0' }}>
            <div className="phone-screen" style={{ width: fw, height: fh }}>
              {content}
            </div>
            <div className="notch notch-l" aria-hidden="true" />
          </div>
        </div>
        <p className="text-[13px] text-dim text-center px-4 leading-snug">
          {tr('Demo controls · in the game, tap the left or right half, or use the ← → keys · drag the faint slider on the right edge (or ↑ ↓) to fake stress')}
        </p>
      </div>
    );
  }

  return (
    <RotCtx.Provider value={portrait}>
      <div ref={stageRef} className="w-full h-full relative">{body}</div>
    </RotCtx.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
