/* Music and sound effects for the comic world. All original, nothing licensed
   from anyone: the theme and the ground smash are rendered by
   tools/audio/score.py, the small effects are synthesised here. */
(function () {
'use strict';
var AC = window.AudioContext || window.webkitAudioContext;
var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
var PREF = 'a5f.sound';
var muted = false;
try { muted = localStorage.getItem(PREF) === 'off'; } catch (e) {}

var ctx = null, sfxBus = null, musicBus = null, theme = null, noiseBuf = null;
var want = false, level = .6, listeners = [];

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
  rumble: function (c, o, n, t) {                    // the roof creaking before it gives way
    hiss(c, o, n, { t: t, type: 'lowpass', f: 90, f2: 260, v: .9, a: .55, d: .12 });
    [.22, .38, .47, .55, .6].forEach(function (at, i) { hiss(c, o, n, { t: t + at, type: 'bandpass', f: 900 + i * 420, q: 2.5, v: .3 + i * .07, d: .03 }); });
  },
  charge: function (c, o, n, t) { tone(c, o, { t: t, f: 90, f2: 520, d: .28, a: .12, v: .22, type: 'sawtooth', lp: 1500 }); },
  hit: function (c, o, n, t, i) {
    tone(c, o, { t: t, f: 190, f2: 55, d: .2, v: .55 });
    hiss(c, o, n, { t: t, f: 1800, v: .2, d: .08 });
    tone(c, o, { t: t, f: [293.7, 349.2, 440][i % 3], d: .22, v: .16, type: 'square', lp: 2200 });
  },
  ding: function (c, o, n, t) { [880, 1174.7].forEach(function (f, i) { tone(c, o, { t: t + i * .09, f: f, d: .45, v: .2, type: 'triangle' }); }); },
  power: function (c, o, n, t, i) {
    var f = [293.7, 349.2, 440, 587.3][i % 4] / 2;
    tone(c, o, { t: t, f: f, f2: f * 2, sweep: .12, d: .45, v: .26, type: 'sawtooth', lp: 2400, q: 6 });
    tone(c, o, { t: t + .09, f: f * 4, d: .3, v: .09, type: 'triangle' });
    hiss(c, o, n, { t: t, f: 5200, v: .12, d: .16 });
  },
  click: function (c, o, n, t) { tone(c, o, { t: t, f: 620, f2: 940, d: .07, v: .2, type: 'square', lp: 3000 }); },
  pop: function (c, o, n, t) { tone(c, o, { t: t, f: 240, f2: 660, d: .12, v: .34, type: 'triangle' }); },
  pow: function (c, o, n, t) {
    tone(c, o, { t: t, f: 320, f2: 70, d: .17, v: .6, type: 'square', lp: 1300 });
    hiss(c, o, n, { t: t, type: 'bandpass', f: 1500, q: .6, v: .55, d: .11 });
    [880, 1174.7].forEach(function (f, i) { tone(c, o, { t: t + .11 + i * .07, f: f, d: .22, v: .13, type: 'triangle' }); });
  },
  undo: function (c, o, n, t) { tone(c, o, { t: t, f: 430, f2: 210, d: .18, v: .22, type: 'triangle' }); },
  win: function (c, o, n, t) {
    [[349.2, 0], [440, .12], [523.3, .24], [698.5, .38]].forEach(function (p) {
      tone(c, o, { t: t + p[1], f: p[0], d: .34, v: .18, type: 'square', lp: 2600 });
      tone(c, o, { t: t + p[1], f: p[0] / 2, d: .34, v: .14, type: 'triangle' });
    });
    [349.2, 440, 523.3, 698.5].forEach(function (f, i) { tone(c, o, { t: t + .6, f: f, d: 1.3, a: .03, v: .12, type: 'sawtooth', lp: 2100, detune: i * 3 - 5 }); });
    hiss(c, o, n, { t: t + .6, f: 6000, v: .22, d: 1.1 });
    FX.boom(c, o, n, t + .6);
  }
};

/* ---------- the theme and the ground smash: rendered ahead by tools/audio/score.py ---------- */
var score = { theme: null, smash: null };

function decode(b64) {
  var bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Promise(function (ok, no) {
    var p = new OAC(2, 1, 44100).decodeAudioData(bytes.buffer, ok, no);
    if (p && p.then) p.then(ok, no);
  });
}
// fetched as soon as the page opens, so it is ready by the time he leaps
function load() {
  if (!OAC) return;
  var tag = document.createElement('script');
  tag.src = 'world/score.js';
  tag.onload = function () {
    var S = window.A5F_SCORE;
    decode(S.smash).then(function (b) { score.smash = b; });
    decode(S.theme).then(function (b) { score.theme = b; begin(); });
  };
  document.head.appendChild(tag);
}

/* ---------- live playback ---------- */
function ramp(gain, to, seconds) {
  var t = ctx.currentTime;
  gain.cancelScheduledValues(t); gain.setValueAtTime(gain.value, t); gain.linearRampToValueAtTime(to, t + seconds);
}
function begin() {                                    // from the downbeat
  if (!ctx || muted || !want || theme || !score.theme) return;
  var src = ctx.createBufferSource(), g = ctx.createGain(), S = window.A5F_SCORE;
  src.buffer = score.theme; src.loop = true;
  src.loopStart = S.loopStart; src.loopEnd = S.loopStart + S.loopLength;
  src.connect(g); g.connect(musicBus);
  src.start(0, S.loopStart);
  theme = { src: src, gain: g };
}
function startTheme() { want = true; begin(); }
function stopTheme(fade) {
  want = false;
  if (!theme) return;
  var t = theme; theme = null;
  ramp(t.gain.gain, 0, fade || .3); t.src.stop(ctx.currentTime + (fade || .3) + .05);
}
function setLevel(v) { level = v; if (ctx) ramp(musicBus.gain, muted ? 0 : level, .8); }
function play(name, i) {
  if (!ctx || muted || document.hidden) return;
  if (name === 'smash' && score.smash) {              // straight out, past the effects compressor
    var src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = score.smash; g.gain.value = i || .85;
    src.connect(g); g.connect(ctx.destination); src.start();
    return;
  }
  (FX[name] || FX.boom)(ctx, sfxBus, noiseBuf, ctx.currentTime + .01, i || 0);
}
function unlock() {
  if (!AC) return false;
  if (!ctx) {
    ctx = new AC();
    sfxBus = ctx.createDynamicsCompressor(); sfxBus.threshold.value = -10; sfxBus.ratio.value = 8;
    var out = ctx.createGain(); out.gain.value = .55; sfxBus.connect(out); out.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = muted ? 0 : level; musicBus.connect(ctx.destination);
    noiseBuf = noise(ctx);
  }
  if (ctx.state === 'suspended') ctx.resume();
  begin();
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
    if (ctx) { ramp(musicBus.gain, muted ? 0 : level, .3); begin(); }
    listeners.forEach(function (f) { f(); });
  },
  onChange: function (f) { listeners.push(f); },
  startTheme: startTheme,
  stopTheme: stopTheme,
  level: setLevel,
  playing: function () { return !!theme; },
  play: play
};
load();
})();
