/* Original music and sound effects for the comic world, synthesised in the
   browser: no audio files, nothing licensed from anyone. */
(function () {
'use strict';
var AC = window.AudioContext || window.webkitAudioContext;
var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
var PREF = 'a5f.sound';
var muted = false;
try { muted = localStorage.getItem(PREF) === 'off'; } catch (e) {}

var ctx = null, sfxBus = null, musicBus = null, loop = null, rendering = null, noiseBuf = null;
var level = 0, listeners = [];

/* ---------- building blocks (work on a live or an offline context) ---------- */
function noise(c) {
  var b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0), s = 7;
  for (var i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
  return b;
}
function env(c, to, t, peak, attack, decay) {
  var g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(to);
  return g;
}
function tone(c, to, o) {
  var osc = c.createOscillator(), t = o.t, end = t + (o.a || .005) + o.d;
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.f, t);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sweep || o.d));
  if (o.detune) osc.detune.value = o.detune;
  var out = env(c, to, t, o.v, o.a || .005, o.d);
  if (o.lp) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || .7; osc.connect(f); f.connect(out); }
  else osc.connect(out);
  osc.start(t); osc.stop(end + .05);
}
function hiss(c, to, buf, o) {
  var src = c.createBufferSource(), f = c.createBiquadFilter(), t = o.t, a = o.a || .002;
  src.buffer = buf; src.loop = true;
  f.type = o.type || 'highpass'; f.Q.value = o.q || .8;
  f.frequency.setValueAtTime(o.f, t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + a + o.d);
  src.connect(f); f.connect(env(c, to, t, o.v, a, o.d));
  src.start(t, (t * 13.7) % 0.9); src.stop(t + a + o.d + .05);
}

/* ---------- sound effects ---------- */
var FX = {
  whoosh: function (c, o, n, t) { hiss(c, o, n, { t: t, type: 'bandpass', f: 320, f2: 3800, q: 1.4, v: .55, a: .14, d: .34 }); },
  fall: function (c, o, n, t) {
    tone(c, o, { t: t, f: 1500, f2: 180, d: .5, a: .03, v: .16, type: 'triangle' });
    hiss(c, o, n, { t: t, type: 'bandpass', f: 2600, f2: 300, q: 1.2, v: .28, a: .3, d: .2 });
  },
  boom: function (c, o, n, t) {
    tone(c, o, { t: t, f: 150, f2: 34, d: .85, v: .9 });
    tone(c, o, { t: t, f: 90, f2: 40, d: .45, v: .5, type: 'square', lp: 260 });
    hiss(c, o, n, { t: t, type: 'lowpass', f: 2600, f2: 180, v: .65, d: .55 });
  },
  charge: function (c, o, n, t) { tone(c, o, { t: t, f: 90, f2: 520, d: .28, a: .12, v: .22, type: 'sawtooth', lp: 1500 }); },
  hit: function (c, o, n, t, i) {
    tone(c, o, { t: t, f: 190, f2: 55, d: .2, v: .55 });
    hiss(c, o, n, { t: t, f: 1800, v: .2, d: .08 });
    tone(c, o, { t: t, f: [392, 494, 587][i % 3], d: .22, v: .16, type: 'square', lp: 2200 });
  },
  ding: function (c, o, n, t) { [880, 1318.5].forEach(function (f, i) { tone(c, o, { t: t + i * .09, f: f, d: .45, v: .2, type: 'triangle' }); }); },
  power: function (c, o, n, t, i) {
    var f = [220, 261.6, 329.6, 440][i % 4];
    tone(c, o, { t: t, f: f, f2: f * 2, sweep: .12, d: .45, v: .26, type: 'sawtooth', lp: 2400, q: 6 });
    tone(c, o, { t: t + .09, f: f * 4, d: .3, v: .09, type: 'triangle' });
    hiss(c, o, n, { t: t, f: 5200, v: .12, d: .16 });
  },
  click: function (c, o, n, t) { tone(c, o, { t: t, f: 620, f2: 940, d: .07, v: .2, type: 'square', lp: 3000 }); },
  pop: function (c, o, n, t) { tone(c, o, { t: t, f: 240, f2: 660, d: .12, v: .34, type: 'triangle' }); },
  pow: function (c, o, n, t) {
    tone(c, o, { t: t, f: 320, f2: 70, d: .17, v: .6, type: 'square', lp: 1300 });
    hiss(c, o, n, { t: t, type: 'bandpass', f: 1500, q: .6, v: .55, d: .11 });
    [988, 1319].forEach(function (f, i) { tone(c, o, { t: t + .11 + i * .07, f: f, d: .22, v: .13, type: 'triangle' }); });
  },
  undo: function (c, o, n, t) { tone(c, o, { t: t, f: 430, f2: 210, d: .18, v: .22, type: 'triangle' }); },
  win: function (c, o, n, t) {
    [[523.3, 0], [659.3, .12], [784, .24], [1046.5, .38]].forEach(function (p) {
      tone(c, o, { t: t + p[1], f: p[0], d: .34, v: .18, type: 'square', lp: 2600 });
      tone(c, o, { t: t + p[1], f: p[0] / 2, d: .34, v: .14, type: 'triangle' });
    });
    [523.3, 659.3, 784, 1046.5].forEach(function (f, i) { tone(c, o, { t: t + .6, f: f, d: 1.3, a: .03, v: .12, type: 'sawtooth', lp: 2100, detune: i * 3 - 5 }); });
    hiss(c, o, n, { t: t + .6, f: 6000, v: .22, d: 1.1 });
    FX.boom(c, o, n, t + .6);
  }
};

/* ---------- the theme: 8 bars, 92 BPM, A minor ---------- */
var BPM = 92, BEAT = 60 / BPM, BAR = BEAT * 4, BARS = 8, LOOP = BAR * BARS, TAIL = 2.4;
function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
var CHORDS = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62], [57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]];
var ROOTS = [33, 29, 36, 31, 33, 29, 38, 28];
// lead: [bar, beat, midi note, length in beats]
var LEAD = [
  [4, 0, 76, .75], [4, .75, 81, .75], [4, 1.5, 79, .5], [4, 2, 76, 1.6],
  [5, 0, 77, .75], [5, .75, 81, .75], [5, 1.5, 84, .5], [5, 2, 81, 1.6],
  [6, 0, 81, .5], [6, .5, 79, .5], [6, 1, 77, .75], [6, 2, 74, .75], [6, 3, 77, .9],
  [7, 0, 76, 1.5], [7, 1.5, 80, .5], [7, 2, 83, 1.8]
];

function compose(c) {
  var n = noise(c);
  var master = c.createDynamicsCompressor();
  master.threshold.value = -16; master.ratio.value = 3.5; master.attack.value = .006; master.release.value = .2;
  var trim = c.createGain(); trim.gain.value = .8; master.connect(trim); trim.connect(c.destination);
  // a short synthetic room
  var verb = c.createConvolver(), len = Math.floor(c.sampleRate * 1.7), ir = c.createBuffer(2, len, c.sampleRate);
  for (var ch = 0; ch < 2; ch++) {
    var d = ir.getChannelData(ch), s = 11 + ch * 97;
    for (var i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5 - 1) * Math.pow(1 - i / len, 3); }
  }
  verb.buffer = ir;
  var wet = c.createGain(); wet.gain.value = .2; verb.connect(wet); wet.connect(master);
  // pads and pluck duck under the kick
  var duck = c.createGain(); duck.connect(master); duck.connect(verb);
  var drums = c.createGain(); drums.gain.value = .85; drums.connect(master);
  var keys = c.createGain(); keys.connect(master); keys.connect(verb);
  var echo = c.createDelay(1), fb = c.createGain(); echo.delayTime.value = BEAT * .75; fb.gain.value = .3;
  echo.connect(fb); fb.connect(echo); echo.connect(duck);

  for (var bar = 0; bar < BARS; bar++) {
    var t = bar * BAR, chord = CHORDS[bar], root = ROOTS[bar];
    chord.forEach(function (m) {
      [-9, 8].forEach(function (cents) { tone(c, duck, { t: t, f: hz(m), detune: cents, type: 'sawtooth', lp: 950, a: .35, d: BAR * 1.05, v: .05 }); });
    });
    [[0, .9, 0], [1.5, .45, 0], [2, .7, 12], [3, .5, 0], [3.5, .4, 7]].forEach(function (p) {
      tone(c, master, { t: t + p[0] * BEAT, f: hz(root + p[2]), d: p[1] * BEAT, a: .012, v: .3 });
      tone(c, master, { t: t + p[0] * BEAT, f: hz(root + 12 + p[2]), d: p[1] * BEAT * .7, a: .012, v: .09, type: 'triangle' });
    });
    [0, 1.75, 2.5].forEach(function (b) {
      var k = t + b * BEAT;
      tone(c, drums, { t: k, f: 130, f2: 44, sweep: .12, d: .32, v: .7 });
      duck.gain.setValueAtTime(1, k); duck.gain.linearRampToValueAtTime(.45, k + .02); duck.gain.linearRampToValueAtTime(1, k + .26);
    });
    [1, 3].forEach(function (b) {
      hiss(c, drums, n, { t: t + b * BEAT, type: 'bandpass', f: 1900, q: .7, v: .42, d: .17 });
      hiss(c, verb, n, { t: t + b * BEAT, type: 'bandpass', f: 1900, q: .7, v: .18, d: .12 });
      tone(c, drums, { t: t + b * BEAT, f: 195, f2: 150, d: .1, v: .22 });
    });
    for (var h = 0; h < 8; h++) {
      var swing = h % 2 ? BEAT * .09 : 0;
      hiss(c, drums, n, { t: t + h * BEAT / 2 + swing, f: 7600, v: h % 2 ? .075 : .13, d: h === 7 && bar % 4 === 3 ? .22 : .035 });
    }
    var order = [0, 1, 2, 1, 2, 0, 1, 2];
    for (var a = 0; a < 8; a++) {
      var when = t + a * BEAT / 2 + (a % 2 ? BEAT * .09 : 0), note = chord[order[a]] + 12;
      tone(c, keys, { t: when, f: hz(note), type: 'triangle', d: .22, v: bar < 4 ? .085 : .045 });
      if (bar < 4 && a % 4 === 2) tone(c, echo, { t: when, f: hz(note + 12), type: 'sine', d: .2, v: .06 });
    }
  }
  LEAD.forEach(function (l) {
    var at = l[0] * BAR + l[1] * BEAT;
    tone(c, keys, { t: at, f: hz(l[2]), type: 'square', lp: 2300, a: .02, d: l[3] * BEAT, v: .07 });
    tone(c, echo, { t: at, f: hz(l[2]), type: 'triangle', a: .02, d: l[3] * BEAT * .6, v: .06 });
  });
}

// render once; the tail that rings past bar 8 is folded back onto bar 1 so the loop is seamless
function render() {
  var rate = 32000, off = new OAC(2, Math.ceil((LOOP + TAIL) * rate), rate);
  compose(off);
  return new Promise(function (ok) {
    off.oncomplete = function (e) { ok(e.renderedBuffer); };
    var p = off.startRendering(); if (p && p.then) p.then(ok);
  }).then(function (full) {
    var n = Math.round(LOOP * rate), out = off.createBuffer(2, n, rate);
    for (var ch = 0; ch < 2; ch++) {
      var src = full.getChannelData(ch), dst = out.getChannelData(ch);
      dst.set(src.subarray(0, n));
      for (var i = n; i < src.length; i++) dst[i - n] += src[i];
    }
    return out;
  });
}

/* ---------- live playback ---------- */
function applyMusic(fade) {
  if (!ctx || !musicBus) return;
  var target = muted ? 0 : level, g = musicBus.gain, t = ctx.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(target, t + (fade || .8));
  if (target && !loop && !rendering) {
    rendering = render().then(function (buf) {
      rendering = null;
      if (muted || !level) return;
      loop = ctx.createBufferSource(); loop.buffer = buf; loop.loop = true; loop.connect(musicBus); loop.start();
      applyMusic(1.2);
    });
  }
}
function unlock() {
  if (!AC) return false;
  if (!ctx) {
    ctx = new AC();
    sfxBus = ctx.createDynamicsCompressor(); sfxBus.threshold.value = -10; sfxBus.ratio.value = 8;
    var out = ctx.createGain(); out.gain.value = .62; sfxBus.connect(out); out.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(ctx.destination);
    noiseBuf = noise(ctx);
  }
  if (ctx.state === 'suspended') ctx.resume();
  applyMusic();
  listeners.forEach(function (f) { f(); });
  return true;
}

document.addEventListener('visibilitychange', function () {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
});

window.Sound = {
  unlock: unlock,
  unlocked: function () { return !!ctx; },
  muted: function () { return muted; },
  setMuted: function (m) {
    muted = !!m;
    try { localStorage.setItem(PREF, muted ? 'off' : 'on'); } catch (e) {}
    applyMusic(.3);
    listeners.forEach(function (f) { f(); });
  },
  onChange: function (f) { listeners.push(f); },
  music: function (v) { level = v; applyMusic(); },
  play: function (name, i) {
    if (!ctx || muted || document.hidden) return;
    FX[name](ctx, sfxBus, noiseBuf, ctx.currentTime + .01, i || 0);
  },
  // for checking levels: renders the theme without playing it
  renderTheme: render,
  effects: FX,
  noise: noise
};
})();
