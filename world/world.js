/* Opens and closes the comic world over the planner. */
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var root = $('world'), snd = $('snd'), SEEN = 'a5f.world.seen';
var outside = function () { return [].slice.call(document.body.children).filter(function (e) { return e !== root && e.tagName !== 'SCRIPT'; }); };
var level = .6;

var W = window.World = {
  on: false,
  music: function (v) { level = v; window.Sound.music(W.on ? v : 0); },
  open: function () {
    if (W.on) return;
    W.on = true; root.hidden = false;
    document.documentElement.classList.add('world-open');
    outside().forEach(function (e) { e.inert = true; });
    if (window.Sound.unlocked()) window.Sound.unlock();
    W.music(.6);
    var today = window.StudyPlanner.today(), seen = false;
    try { seen = localStorage.getItem(SEEN) === today; localStorage.setItem(SEEN, today); } catch (e) {}
    var q = new URLSearchParams(location.search);
    window.Intro.preload().then(function () {
      if (!W.on) return;
      // the leap plays once a day; after that the world opens straight on the towers
      if (q.get('s') === '2') window.Towers.enter(true);
      else if (seen && !q.has('f')) window.Towers.enter(true);
      else { window.Towers.stop(); window.Intro.restart(); }
    });
  },
  close: function () {
    if (!W.on) return;
    W.on = false; root.hidden = true;
    window.Mission.close(); window.Towers.stop(); window.Sound.music(0);
    document.documentElement.classList.remove('world-open');
    outside().forEach(function (e) { e.inert = false; });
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
snd.addEventListener('click', function () {
  if (!window.Sound.unlocked()) {            // first press: switch sound on and replay the opening with it
    window.Sound.setMuted(false); window.Sound.unlock(); window.Sound.music(level);
    if (!window.Towers.active && !window.Mission.current()) window.Intro.restart();
  } else window.Sound.setMuted(!window.Sound.muted());
});
// any other first tap or key also unlocks audio (browsers require a gesture)
function first(e) {
  if (!W.on || window.Sound.unlocked() || e.target === snd) return;
  window.Sound.unlock(); window.Sound.music(level);
}
root.addEventListener('pointerup', first, true);
root.addEventListener('keydown', first, true);
$('toapp').addEventListener('click', function () { window.Sound.play('click'); W.close(); window.scrollTo(0, 0); });
document.addEventListener('click', function (e) { if (e.target.closest('#btnWorld')) { window.Sound.unlock(); W.open(); } });
paint();

// a link to a tab (#lectures, #timer …) goes straight to the planner
var TAB = /^#(missions|lectures|exams|timer|settings)$/;
window.addEventListener('hashchange', function () { if (TAB.test(location.hash)) W.close(); });
if (!TAB.test(location.hash)) W.open();
})();
