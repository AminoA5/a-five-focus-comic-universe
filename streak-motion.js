/* STREAK on the Missions tab: the approved art, moved like a comic panel.
   StreakMotion.create(host, {assets, stage}) -> { play(name, line), setStage(n), busy } */
(function (root) {
  'use strict';
  var ART = { idle: 'hip.webp', win: 'victory.webp', land: 'crouch.webp' };
  var COLORS = ['#3d7bff', '#17c9b4', '#8b5cf6', '#ff4fc0', '#ffd23f'];   // one per stage
  var SCENES = {                       // pose, onomatopoeia, seconds on screen
    greet: ['idle', 'HEY!', 2600],
    cheer: ['idle', 'LET’S GO!', 2400],
    mission: ['win', 'POW!', 2800],
    evolve: ['win', 'LEVEL UP!', 3600]
  };

  function el(cls, parent, tag) { var e = document.createElement(tag || 'div'); e.className = cls; parent.appendChild(e); return e; }

  function create(host, opts) {
    var base = opts.assets || 'world/img/', timer = null, busy = false;
    host.classList.add('sm-stage');
    el('sm-rays', host); el('sm-dots', host); el('sm-floor', host);
    var figs = {};
    Object.keys(ART).forEach(function (k) {
      var img = el('sm-fig sm-' + k, host, 'img');
      img.src = base + ART[k]; img.alt = ''; img.draggable = false; img.decoding = 'async';
      figs[k] = img;
    });
    var word = el('sm-word', host, 'span'), bubble = el('sm-bubble', host, 'p');

    function pose(name) { host.setAttribute('data-pose', name); }
    function setStage(n) {
      n = Math.max(1, Math.min(5, n | 0));
      host.dataset.stage = String(n);
      host.style.setProperty('--stage', COLORS[n - 1]);
    }
    function play(name, line) {
      var s = SCENES[name];
      if (busy || !s) return Promise.resolve(false);
      busy = true;
      clearTimeout(timer);
      host.classList.remove('sm-go'); void host.offsetWidth; host.classList.add('sm-go');
      pose(s[0]); word.textContent = s[1]; bubble.textContent = line || ''; bubble.classList.toggle('on', !!line);
      return new Promise(function (done) {
        setTimeout(function () {                       // ready for the next one once the move has landed
          busy = false; done(true);
          timer = setTimeout(function () { pose('idle'); bubble.classList.remove('on'); host.classList.remove('sm-go'); }, s[2] - 700);
        }, 700);
      });
    }

    pose('idle');
    setStage(opts.stage || 1);
    return { el: host, play: play, setStage: setStage, get busy() { return busy; } };
  }

  root.StreakMotion = { create: create };
})(window);
