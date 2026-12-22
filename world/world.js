/* Opens and closes the comic world over the planner. */
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var root = $('world'), snd = $('snd'), wbar = $('wbar'), gate = $('gate'), SEEN = 'a5f.world.seen';
var outside = function () { return [].slice.call(document.body.children).filter(function (e) { return e !== root && e !== snd && e.tagName !== 'SCRIPT'; }); };

// one sound button: in the top bar inside the world, a small icon at the end of the tab bar outside it
function place(inside) { (inside ? wbar : document.querySelector('.tabs')).appendChild(snd); snd.classList.toggle('snd-tab', !inside); }
function towers() { window.Towers.enter(true); }

var W = window.World = {
  on: false,
  music: function (v) { window.Sound.level(v); },
  open: function () {
    if (W.on) return;
    W.on = true; root.hidden = false; place(true);
    document.documentElement.classList.add('world-open');
    outside().forEach(function (e) { e.inert = true; });
    W.music(.6);
    var today = window.StudyPlanner.today(), seen = false;
    try { seen = localStorage.getItem(SEEN) === today; localStorage.setItem(SEEN, today); } catch (e) {}
    var q = new URLSearchParams(location.search);
    window.Intro.preload().then(function () {
      if (!W.on) return;
      if (q.get('s') === '2') return towers();
      // browsers stay silent until a tap, so he waits on the roof for one
      if (!window.Sound.unlocked() && !window.Sound.muted() && !q.has('f')) {
        window.Towers.stop(); window.Intro.hold(); gate.hidden = false;
      } else if (seen && !q.has('f')) towers();
      else { window.Towers.stop(); window.Intro.restart(); }
    });
  },
  study: function () {                                // straight to the study scene, from the Timer tab
    if (W.on) return;
    W.on = true; root.hidden = false; gate.hidden = true; place(true);
    document.documentElement.classList.add('world-open');
    outside().forEach(function (e) { e.inert = true; });
    window.Intro.preload().then(function () {
      if (!W.on) return;
      window.Towers.stop(); window.Sound.startTheme();
      window.Focus.open(null, function () { W.close(); });
    });
  },
  close: function () {
    if (!W.on) return;
    W.on = false; root.hidden = true; gate.hidden = true;
    window.Focus.close(); window.Mission.close(); window.Towers.stop();
    document.documentElement.classList.remove('world-open');
    outside().forEach(function (e) { e.inert = false; });
    place(false);
    window.Sound.startTheme(); W.music(.22);          // the theme stays with you, softer
    var b = $('btnWorld'); if (b) b.focus({ preventScroll: true });
  }
};

function paint() {
  var m = window.Sound.muted(), waiting = !m && !window.Sound.unlocked();
  snd.textContent = m ? 'SOUND OFF' : waiting ? 'TAP FOR SOUND' : 'SOUND ON';
  snd.classList.toggle('ask', waiting);
  snd.setAttribute('aria-pressed', String(!m));
}
window.Sound.onChange(paint);

function begin() { gate.hidden = true; window.Sound.unlock(); window.Intro.restart(); }
$('begin').addEventListener('click', begin);
$('skip').addEventListener('click', function () { gate.hidden = true; window.Sound.unlock(); towers(); });

snd.addEventListener('click', function () {
  if (!window.Sound.unlocked()) {
    window.Sound.setMuted(false);
    if (W.on && !window.Towers.active && !window.Mission.current() && !window.Focus.isOpen()) return begin();
    window.Sound.unlock(); window.Sound.startTheme();
  } else {
    window.Sound.setMuted(!window.Sound.muted());
    if (!window.Sound.muted() && !(W.on && window.Intro.waiting())) window.Sound.startTheme();
  }
});
// with sound switched off there is no gate; any tap still readies the audio for later
function first(e) {
  if (!W.on || !gate.hidden || window.Sound.unlocked() || e.target === snd) return;
  window.Sound.unlock();
}
root.addEventListener('pointerup', first, true);
root.addEventListener('keydown', first, true);
$('toapp').addEventListener('click', function () { window.Sound.play('click'); W.close(); window.scrollTo(0, 0); });
document.addEventListener('click', function (e) {
  if (e.target.closest('#btnWorld')) { window.Sound.unlock(); W.open(); }
  else if (e.target.closest('#btnStudy')) { window.Sound.unlock(); W.study(); }
});
paint();
place(false);

// a link to a tab (#lectures, #timer …) goes straight to the planner
var TAB = /^#(missions|lectures|exams|timer|settings)$/;
window.addEventListener('hashchange', function () { if (TAB.test(location.hash)) W.close(); });
if (!TAB.test(location.hash)) W.open();
})();
