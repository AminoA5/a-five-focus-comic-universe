/* STREAK motion engine — A Five Focus
 * Pose-to-pose comic animation on illustrated keyframes (bible v1 art).
 * Layers: halftone bg · focus lines · speed lines · camera · figure (breath + ink boil)
 *         · impact frame · FX (burst, SFX lettering, rings, confetti, dust) · speech bubble
 * Pure DOM + Web Animations API. No dependencies.
 */
(function (root) {
  'use strict';

  var POSES = ['heroic', 'run', 'leap', 'dash', 'victory', 'study', 'thumbsup', 'encourage'];
  var FACES = ['happy', 'excited', 'confident', 'focused', 'curious', 'surprised',
               'encouraging', 'celebrating', 'disappointed', 'playful'];
  var C = { blue: '#1d4e9e', blueDk: '#143970', red: '#d81b15', white: '#ffffff', paper: '#faead0', navy: '#142541' };
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function sv(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function done(a) { return a && a.finished ? a.finished.catch(function () {}) : Promise.resolve(); }

  var boilId = 0;

  function create(host, opts) {
    opts = opts || {};
    var base = opts.assets || 'assets/';
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    var reduced = function () { return opts.reduced != null ? !!opts.reduced : mq.matches; };

    host.classList.add('sm-stage');
    var bg = el('div', 'sm-bg', host);
    var focusSvg = sv('svg', { 'class': 'sm-focus', viewBox: '-100 -100 200 200', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, host);
    var focusSets = [0, 1].map(function () {
      var g = sv('g', {}, focusSvg), n = 64, d = '';
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2 + rnd(-0.03, 0.03), w = rnd(0.006, 0.02), r0 = rnd(46, 70);
        var p = function (ang, r) { return (Math.cos(ang) * r).toFixed(1) + ',' + (Math.sin(ang) * r * 1.2).toFixed(1); };
        d += 'M' + p(a - w, 160) + 'L' + p(a, r0) + 'L' + p(a + w, 160) + 'Z';
      }
      sv('path', { d: d, fill: C.navy }, g);
      return g;
    });
    var speed = el('div', 'sm-speed', host);
    var cam = el('div', 'sm-cam', host);
    var aura = el('div', 'sm-aura', cam);
    var fig = el('div', 'sm-fig', cam);
    var breath = el('div', 'sm-breath', fig);
    var imgs = {};
    POSES.forEach(function (p) {
      var i = el('img', 'sm-pose', breath);
      i.alt = ''; i.decoding = 'async'; i.draggable = false;
      i.src = base + 'pose-' + p + '.webp';
      i.dataset.pose = p;
      imgs[p] = i;
    });
    var holo = el('div', 'sm-holo', cam);
    var impact = el('div', 'sm-impact', host);
    var impSil = el('img', 'sm-impact-sil', impact); impSil.alt = '';
    var fx = el('div', 'sm-fx', host);
    var bubble = el('div', 'sm-bubble', host);
    bubble.setAttribute('role', 'status');
    bubble.setAttribute('aria-live', 'polite');
    var bubbleText = el('span', '', bubble);
    var faceBox = null;

    // ink "line boil": turbulence displacement whose seed changes ~9 fps
    var fid = 'sm-boil-' + (++boilId);
    var defs = sv('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' }, host);
    var filt = sv('filter', { id: fid, x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
    var turb = sv('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035', numOctaves: '2', seed: '1' }, filt);
    sv('feDisplacementMap', { 'in': 'SourceGraphic', scale: '2.4', xChannelSelector: 'R', yChannelSelector: 'G' }, filt);

    var state = { pose: null, visible: true, boil: opts.boil !== false, busy: false, focus: false, stage: 1 };
    var sparkTimer = null;
    var timers = [];
    var boilTimer = null, flickerTimer = null, partTimer = null, bubbleTimer = null;

    function applyBoil() {
      var on = state.boil && state.visible && !reduced();
      fig.style.filter = on ? 'url(#' + fid + ')' : '';
      if (on && !boilTimer) {
        var s = 1;
        boilTimer = setInterval(function () { s = (s % 3) + 1; turb.setAttribute('seed', String(s)); }, 110);
      } else if (!on && boilTimer) { clearInterval(boilTimer); boilTimer = null; }
    }

    function pose(name) {
      if (!imgs[name]) return;
      if (state.pose) imgs[state.pose].classList.remove('on');
      imgs[name].classList.add('on');
      host.dataset.pose = name;
      state.pose = name;
    }

    function anim(node, frames, o) { return node.animate(frames, o); }

    // ---------- FX primitives ----------
    function speedLines(dir, ms) {
      if (reduced()) return;
      speed.innerHTML = '';
      speed.dataset.dir = dir;
      var n = 36;
      for (var i = 0; i < n; i++) {
        var l = el('i', '', speed);
        var horiz = dir === 'left' || dir === 'right';
        var len = rnd(22, 62), th = rnd(3, 10);
        if (horiz) { l.style.top = rnd(2, 98) + '%'; l.style.width = len + '%'; l.style.height = th + 'px'; }
        else { l.style.left = rnd(2, 98) + '%'; l.style.height = len + '%'; l.style.width = th + 'px'; }
        var col = Math.random() < 0.6 ? C.white : C.navy;
        var ang = { right: '90deg', left: '270deg', up: '0deg', down: '180deg' }[dir];
        l.style.background = 'linear-gradient(' + ang + ', transparent, ' + col + ' 70%)';
        var from, to;
        if (dir === 'right') { from = 'translateX(-120%)'; to = 'translateX(320%)'; l.style.left = '-60%'; }
        else if (dir === 'left') { from = 'translateX(320%)'; to = 'translateX(-120%)'; l.style.left = '-60%'; }
        else if (dir === 'up') { from = 'translateY(320%)'; to = 'translateY(-120%)'; l.style.top = '-60%'; }
        else { from = 'translateY(-120%)'; to = 'translateY(320%)'; l.style.top = '-60%'; }
        l.animate([{ transform: from }, { transform: to }],
          { duration: rnd(180, 320), delay: rnd(0, 160), iterations: Math.max(1, Math.round(ms / 240)), easing: 'linear' });
      }
      timers.push(setTimeout(function () { speed.innerHTML = ''; }, ms + 500));
    }

    function focusLines(ms) {
      if (reduced()) return;
      focusSvg.classList.add('on');
      var k = 0;
      clearInterval(flickerTimer);
      flickerTimer = setInterval(function () {
        k ^= 1;
        focusSets[0].style.display = k ? 'none' : '';
        focusSets[1].style.display = k ? '' : 'none';
      }, 80);
      timers.push(setTimeout(function () {
        focusSvg.classList.remove('on');
        clearInterval(flickerTimer); flickerTimer = null;
      }, ms));
    }

    function shake(power, ms) {
      if (reduced()) return Promise.resolve();
      var f = [], steps = 8;
      for (var i = 0; i <= steps; i++) {
        var p = power * (1 - i / steps);
        f.push({ transform: 'translate(' + rnd(-p, p).toFixed(1) + 'px,' + rnd(-p, p).toFixed(1) + 'px) rotate(' + rnd(-p / 8, p / 8).toFixed(2) + 'deg)' });
      }
      f[steps] = { transform: 'none' };
      return done(anim(host.querySelector('.sm-cam'), f, { duration: ms, easing: 'linear', composite: 'add' }));
    }

    function sfx(text, o) {
      o = o || {};
      var w = el('div', 'sm-sfx' + (o.big ? ' big' : ''), fx);
      w.style.left = (o.x != null ? o.x : 50) + '%';
      w.style.top = (o.y != null ? o.y : 22) + '%';
      if (o.burst !== false) {
        var b = sv('svg', { 'class': 'sm-burst', viewBox: '-50 -50 100 100', 'aria-hidden': 'true' }, w);
        var pts = [], n = 14;
        for (var i = 0; i < n * 2; i++) {
          var r = i % 2 ? rnd(20, 27) : rnd(40, 49), a = (i / (n * 2)) * Math.PI * 2;
          pts.push((Math.cos(a) * r * 1.25).toFixed(1) + ',' + (Math.sin(a) * r * 0.8).toFixed(1));
        }
        sv('polygon', { points: pts.join(' '), fill: o.burstFill || C.white, stroke: C.navy, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, b);
      }
      var t = el('span', 'sm-sfx-t', w);
      t.textContent = text;
      t.setAttribute('aria-hidden', 'true');
      var rot = o.rot != null ? o.rot : rnd(-10, -4);
      if (reduced()) {
        w.style.transform = 'translate(-50%,-50%) rotate(' + rot + 'deg)';
        timers.push(setTimeout(function () { w.remove(); }, o.hold || 1200));
        return;
      }
      anim(w, [
        { transform: 'translate(-50%,-50%) scale(0) rotate(' + (rot - 25) + 'deg)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.28) rotate(' + (rot + 3) + 'deg)', opacity: 1, offset: 0.55 },
        { transform: 'translate(-50%,-50%) scale(1) rotate(' + rot + 'deg)', opacity: 1 }
      ], { duration: 340, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' });
      timers.push(setTimeout(function () {
        done(anim(w, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(' + rot + 'deg)' },
          { opacity: 0, transform: 'translate(-50%,-62%) scale(1.08) rotate(' + rot + 'deg)' }], { duration: 260, fill: 'forwards' }))
          .then(function () { w.remove(); });
      }, o.hold || 1000));
    }

    function ring(x, y, color, ms) {
      if (reduced()) return;
      var r = el('i', 'sm-ring', fx);
      r.style.left = x + '%'; r.style.top = y + '%'; r.style.borderColor = color || C.white;
      done(anim(r, [{ transform: 'translate(-50%,-50%) scale(.1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(3.2)', opacity: 0 }],
        { duration: ms || 560, easing: 'cubic-bezier(.1,.7,.3,1)' })).then(function () { r.remove(); });
    }

    function confetti(n) {
      if (reduced()) return;
      var cols = [C.red, C.blue, C.white, C.navy, C.red];
      for (var i = 0; i < n; i++) {
        var p = el('i', 'sm-conf', fx);
        p.style.background = cols[i % cols.length];
        if (i % 4 === 0) p.style.borderRadius = '50%';
        var a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), v = rnd(140, 300);
        var dx = Math.cos(a) * v, dy = Math.sin(a) * v, g = rnd(260, 380), spin = rnd(-720, 720);
        (function (p) {
          done(anim(p, [
            { transform: 'translate(-50%,-50%) translate(0,0) rotate(0)', opacity: 1 },
            { transform: 'translate(-50%,-50%) translate(' + dx * 0.6 + 'px,' + dy * 0.6 + 'px) rotate(' + spin * 0.5 + 'deg)', opacity: 1, offset: 0.35 },
            { transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + (dy + g) + 'px) rotate(' + spin + 'deg)', opacity: 0 }
          ], { duration: rnd(1100, 1600), easing: 'cubic-bezier(.15,.6,.4,1)' })).then(function () { p.remove(); });
        })(p);
      }
    }

    function dust(x, y) {
      if (reduced()) return;
      for (var i = 0; i < 12; i++) {
        var d = el('i', 'sm-dust', fx), side = i % 2 ? 1 : -1;
        d.style.left = x + rnd(-8, 8) + '%'; d.style.top = y + '%';
        var s = rnd(1, 2.2);
        (function (d) {
          done(anim(d, [
            { transform: 'translate(-50%,-50%) scale(' + s * 0.4 + ')', opacity: 0.95 },
            { transform: 'translate(-50%,-50%) translate(' + side * rnd(50, 140) + 'px,' + rnd(-40, -5) + 'px) scale(' + s + ')', opacity: 0 }
          ], { duration: rnd(450, 700), easing: 'cubic-bezier(.1,.8,.3,1)' })).then(function () { d.remove(); });
        })(d);
      }
    }

    // two-beat impact frame: silhouette on red, then inverted
    function impactFrame(silPose) {
      if (reduced()) return Promise.resolve();
      impSil.src = imgs[silPose || state.pose].src;
      impact.className = 'sm-impact on a';
      return sleep(70).then(function () {
        impact.className = 'sm-impact on b';
        return sleep(60);
      }).then(function () { impact.className = 'sm-impact'; });
    }

    // ---------- speech bubble ----------
    var bubbleHide = null;
    function hush() { clearTimeout(bubbleTimer); clearTimeout(bubbleHide); bubble.classList.remove('on'); }
    function say(text, ms) {
      clearTimeout(bubbleTimer); clearTimeout(bubbleHide);
      bubbleText.textContent = '';
      bubble.classList.add('on');
      if (reduced()) bubbleText.textContent = text;
      else {
        anim(bubble, [{ transform: 'scale(.4) rotate(-6deg)', opacity: 0 }, { transform: 'scale(1.06) rotate(1deg)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }],
          { duration: 300, easing: 'cubic-bezier(.2,1.3,.4,1)' });
        var i = 0;
        (function type() {
          bubbleText.textContent = text.slice(0, ++i);
          if (i < text.length) bubbleTimer = setTimeout(type, 16);
        })();
      }
      if (ms !== 0) bubbleHide = setTimeout(function () { bubble.classList.remove('on'); }, (ms || 2800) + text.length * 30);
    }

    // ---------- face close-up panel ----------
    function face(name, line) {
      if (FACES.indexOf(name) < 0) return Promise.resolve();
      if (!faceBox) {
        faceBox = el('div', 'sm-face', host);
        host.classList.add('has-face');
        el('div', 'sm-face-speed', faceBox);
      }
      var old = faceBox.querySelector('img.on');
      var n = el('img', 'on', faceBox);
      n.alt = 'STREAK — ' + name;
      n.src = base + 'face-' + name + '.webp';
      var p;
      if (reduced()) {
        if (old) old.remove();
        p = Promise.resolve();
      } else {
        faceBox.classList.add('whip');
        if (old) {
          old.classList.remove('on');
          done(anim(old, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-130%) rotate(-8deg)', opacity: 0.6 }],
            { duration: 170, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' })).then(function () { old.remove(); });
        }
        p = done(anim(n, [{ transform: 'translateX(130%) rotate(8deg) scale(1.1)' }, { transform: 'translateX(-6%) rotate(-1deg) scale(1.02)', offset: 0.7 }, { transform: 'none' }],
          { duration: 330, delay: old ? 60 : 0, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'backwards' }));
        timers.push(setTimeout(function () { faceBox && faceBox.classList.remove('whip'); }, 420));
      }
      if (line) say(line);
      return p;
    }

    // ---------- figure moves ----------
    function move(frames, ms, easing) {
      if (reduced()) return Promise.resolve();
      return done(anim(fig, frames, { duration: ms, easing: easing || 'ease-out', fill: 'forwards' }));
    }
    function settle() { fig.getAnimations().forEach(function (a) { a.cancel(); }); }

    // ---------- sequences ----------
    var seq = {
      greet: function (line) {
        pose('heroic');
        say(line || 'Hey Amino! Ready for a mission?');
        return move([
          { transform: 'translateY(26%) scale(.9)', opacity: 0 },
          { transform: 'translateY(-3%) scale(1.03)', opacity: 1, offset: 0.65 },
          { transform: 'none', opacity: 1 }
        ], 560, 'cubic-bezier(.2,1.1,.4,1)').then(settle);
      },

      mission: function (line) {
        if (reduced()) {
          pose('victory');
          sfx('MISSION COMPLETE!', { big: true, y: 86, hold: 1400, rot: -5 });
          say(line || 'Mission complete! One lecture closer.');
          return sleep(300);
        }
        settle(); hush();
        // anticipation
        return move([{ transform: 'none' }, { transform: 'scale(1.05,.92)' }], 150, 'ease-in')
          .then(function () {
            pose('run');
            speedLines('right', 420);
            sfx('ZOOM!', { x: 22, y: 30, hold: 380, rot: -12 });
            return move([{ transform: 'translateX(-85%) skewX(14deg) scale(1.04)' }, { transform: 'translateX(6%) skewX(-6deg)', offset: 0.8 }, { transform: 'none' }],
              300, 'cubic-bezier(.15,.9,.3,1)');
          })
          .then(function () { return impactFrame('leap'); })
          .then(function () {
            pose('victory');
            focusLines(1500);
            move([{ transform: 'scale(1.32)' }, { transform: 'scale(.95)', offset: 0.45 }, { transform: 'scale(1.02)', offset: 0.75 }, { transform: 'none' }],
              480, 'cubic-bezier(.2,.9,.3,1)').then(settle);
            shake(12, 340);
            ring(50, 46, C.white, 600);
            setTimeout(function () { ring(50, 46, C.red, 700); }, 90);
            confetti(34);
            sfx('MISSION COMPLETE!', { big: true, y: 86, hold: 1500, burstFill: C.white, rot: -5 });
            return sleep(520);
          })
          .then(function () {
            say(line || 'Mission complete! One lecture closer.');
            return sleep(400);
          });
      },

      nextMission: function (line) {
        if (reduced()) {
          pose('heroic');
          say(line || 'Next mission locked in.');
          return sleep(200);
        }
        settle(); hush();
        if (state.pose !== 'heroic') pose('heroic');
        return move([{ transform: 'none' }, { transform: 'scale(1.07,.88)' }], 190, 'cubic-bezier(.5,0,.9,.5)')
          .then(function () {
            pose('leap');
            speedLines('down', 700);
            sfx('WHOOSH!', { x: 70, y: 30, hold: 420, rot: 8 });
            return move([{ transform: 'translateY(0) scale(1.02,1.06)' }, { transform: 'translateY(-140%) scale(.96,1.08)' }], 260, 'cubic-bezier(.4,0,.9,.6)');
          })
          .then(function () { return sleep(200); })
          .then(function () {
            return move([{ transform: 'translateY(-140%) scale(.96,1.1)' }, { transform: 'translateY(-6%) scale(.98,1.06)' }], 200, 'cubic-bezier(.5,0,1,.6)');
          })
          .then(function () {
            pose('dash');
            move([{ transform: 'scale(1.1,.86)' }, { transform: 'scale(.98,1.03)', offset: 0.5 }, { transform: 'none' }], 320, 'cubic-bezier(.2,1,.3,1)');
            shake(18, 420);
            dust(50, 92);
            ring(50, 90, C.white, 520);
            sfx('THOOM!', { x: 50, y: 24, big: true, hold: 900, rot: -6, burstFill: C.white });
            return sleep(900);
          })
          .then(function () {
            pose('heroic');
            say(line || 'Next mission locked in.');
            return move([{ transform: 'translateY(5%) scale(1.02,.96)' }, { transform: 'none' }], 320, 'cubic-bezier(.2,1.2,.4,1)');
          })
          .then(settle);
      },

      focusIn: function (line) {
        state.focus = true;
        pose('study');
        host.classList.add('focus');
        say(line || 'Focus mode. Phone down, brain on.');
        if (!reduced()) {
          cam.classList.add('zoom');
          speedLines('up', 300);
          particles(true);
        }
        return sleep(650);
      },

      focusOut: function (line) {
        state.focus = false;
        host.classList.remove('focus');
        cam.classList.remove('zoom');
        particles(false);
        pose('heroic');
        if (line) say(line);
        return move([{ transform: 'translateY(4%) scale(1.02,.96)' }, { transform: 'none' }], 320, 'cubic-bezier(.2,1.2,.4,1)').then(settle);
      },

      evolve: function (line) {
        settle(); hush();
        pose('victory');
        if (reduced()) {
          sfx('LEVEL UP!', { big: true, y: 86, hold: 1600, rot: -5 });
          say(line || 'I just evolved!');
          return sleep(300);
        }
        return impactFrame('victory').then(function () {
          focusLines(1800);
          move([{ transform: 'scale(1.4)' }, { transform: 'scale(.94)', offset: .4 }, { transform: 'scale(1.04)', offset: .7 }, { transform: 'none' }], 620, 'cubic-bezier(.2,.9,.3,1)').then(settle);
          shake(16, 420);
          ring(50, 46, C.white, 600);
          setTimeout(function () { ring(50, 46, C.blue, 760); }, 120);
          setTimeout(function () { ring(50, 46, C.red, 900); }, 260);
          confetti(48);
          sfx('LEVEL UP!', { big: true, y: 86, hold: 1800, rot: -5 });
          return sleep(700);
        }).then(function () { say(line || 'I just evolved!'); return sleep(500); });
      },

      cheer: function (line) {
        pose('thumbsup');
        say(line || 'You got this!');
        if (reduced()) return Promise.resolve();
        sfx('YEAH!', { x: 74, y: 24, hold: 700, rot: 8 });
        return move([{ transform: 'translateX(18%) rotate(4deg)' }, { transform: 'translateX(-3%) rotate(-1deg)', offset: 0.6 }, { transform: 'none' }],
          360, 'cubic-bezier(.2,1.2,.4,1)').then(settle);
      }
    };

    function sparks() {
      clearInterval(sparkTimer); sparkTimer = null;
      if (state.stage < 4 || reduced()) return;
      sparkTimer = setInterval(function () {
        if (!state.visible || state.focus) return;
        var b = el('i', 'sm-spark', fx);
        b.style.left = rnd(14, 86) + '%'; b.style.top = rnd(18, 80) + '%';
        if (state.stage >= 5) b.classList.add('gold');
        var rot = rnd(-40, 40), sc = rnd(.7, 1.5);
        done(anim(b, [{ opacity: 0, transform: 'translate(-50%,-50%) rotate(' + rot + 'deg) scale(' + sc * .4 + ')' },
          { opacity: 1, offset: .25, transform: 'translate(-50%,-50%) rotate(' + rot + 'deg) scale(' + sc + ')' },
          { opacity: 0, transform: 'translate(-50%,-50%) rotate(' + (rot + 12) + 'deg) scale(' + sc * .8 + ')' }], { duration: rnd(260, 420), easing: 'steps(3)' }))
          .then(function () { b.remove(); });
      }, state.stage >= 5 ? 260 : 420);
    }
    function setStage(n) {
      n = Math.max(1, Math.min(5, n | 0));
      state.stage = n;
      host.dataset.stage = String(n);
      sparks();
    }

    function particles(on) {
      clearInterval(partTimer); partTimer = null;
      if (!on || reduced()) return;
      partTimer = setInterval(function () {
        if (!state.visible) return;
        var p = el('i', 'sm-part', holo);
        p.style.left = rnd(30, 70) + '%';
        p.textContent = Math.random() < 0.25 ? '5' : '';
        done(anim(p, [{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { opacity: 1, offset: 0.2 },
          { transform: 'translate(' + rnd(-30, 30) + 'px,-' + rnd(90, 160) + 'px) scale(1)', opacity: 0 }],
          { duration: rnd(1300, 2100), easing: 'ease-out' })).then(function () { p.remove(); });
      }, 140);
    }

    function play(name, line) {
      if (state.busy || !seq[name]) return Promise.resolve(false);
      state.busy = true;
      host.classList.add('busy');
      return seq[name](line).then(function () {
        state.busy = false; host.classList.remove('busy');
        return true;
      }, function (e) { state.busy = false; host.classList.remove('busy'); throw e; });
    }

    // pause work offscreen / hidden tab
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      state.visible = es[0].isIntersecting && !document.hidden;
      host.classList.toggle('paused', !state.visible);
      applyBoil();
    }) : null;
    if (io) io.observe(host);
    function onVis() { state.visible = !document.hidden; host.classList.toggle('paused', document.hidden); applyBoil(); }
    document.addEventListener('visibilitychange', onVis);
    if (mq.addEventListener) mq.addEventListener('change', applyBoil);

    pose(opts.pose || 'heroic');
    setStage(opts.stage || 1);
    applyBoil();

    return {
      el: host,
      play: play,
      pose: pose,
      say: say,
      face: face,
      boil: function (on) { state.boil = !!on; applyBoil(); },
      setStage: setStage,
      get stage() { return state.stage; },
      reducedMotion: function (v) { opts.reduced = v; applyBoil(); if (reduced()) { particles(false); } },
      get busy() { return state.busy; },
      get current() { return state.pose; },
      destroy: function () {
        timers.forEach(clearTimeout); clearTimeout(bubbleHide); clearInterval(boilTimer); clearInterval(flickerTimer); clearInterval(partTimer); clearInterval(sparkTimer); clearTimeout(bubbleTimer);
        if (io) io.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        if (mq.removeEventListener) mq.removeEventListener('change', applyBoil);
        host.innerHTML = '';
      }
    };
  }

  root.StreakMotion = { create: create, POSES: POSES, FACES: FACES, COLORS: C };
})(typeof window !== 'undefined' ? window : this);
