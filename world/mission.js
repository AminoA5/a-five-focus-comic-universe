(function(){
'use strict';
var KEY='a5f.world.v1';                       // only today's picks; ticks live in the planner itself
var $=function(id){return document.getElementById(id);};
var page=$('mission'),grid=$('grid'),face=$('face'),win=$('win');
var Core=window.StudyCore;
var SUBJECT={surg:{name:'SURGERY',col:'#ff3a4a'},child:{name:'CHILD HEALTH',col:'#17c9b4'},
  med:{name:'MEDICINE',col:'#3d7bff'},women:{name:'WOMEN’S HEALTH',col:'#ff4fc0'}};
var current=null,onLeave=null;
var store={day:'',sets:{}};
try{var saved=JSON.parse(localStorage.getItem(KEY));if(saved&&saved.sets)store=saved;}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store));}catch(e){}}
function planner(){return window.StudyPlanner;}
function ticked(id){return !!planner().state.lectureDone[id];}
function today(){return planner().today();}
function days(m){return Core.D.diff(today(),Core.MODULE_BY_ID[m].exams.theory);}
// unfinished lectures of one subject, in the planner's Smart Suggestions order (its weights and priorities)
function remaining(m){return Core.suggest(planner().state,today(),{limit:Core.LECTURES.length}).filter(function(x){return x.lecture.module===m;}).map(function(x){return x.lecture;});}
// how many today: what is left, spread over the days up to the theory exam
function quota(m,left){return Math.min(left,8,Math.max(1,Math.ceil(left/Math.max(1,days(m)))));}
function todaysSet(m){
  if(store.day!==today()){store.day=today();store.sets={};}
  if(!store.sets[m]){var r=remaining(m);store.sets[m]=r.slice(0,quota(m,r.length)).map(function(l){return l.id;});save();}
  return store.sets[m].map(function(id){return Core.LECTURE_BY_ID[id];}).filter(Boolean);
}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function takeaway(p,s){                       // [[key]] and !!warning!! marks, built without innerHTML
  s.split(/(\[\[.+?\]\]|!!.+?!!)/).forEach(function(bit){
    var k=/^\[\[(.+)\]\]$/.exec(bit),w=/^!!(.+)!!$/.exec(bit);
    if(k)p.appendChild(el('mark','',k[1]));else if(w)p.appendChild(el('mark','imp',w[1]));else if(bit)p.appendChild(document.createTextNode(bit));
  });
}
function mood(name){var src='world/img/face-'+name+'.webp';if(face.getAttribute('src')===src)return;face.src=src;face.classList.remove('bump');void face.offsetWidth;face.classList.add('bump');}
function progress(list,change){
  var done=list.filter(function(l){return ticked(l.id);}).length,n=list.length,say;
  var bar=$('power');if(bar.children.length!==n){bar.textContent='';for(var i=0;i<n;i++)bar.appendChild(el('i'));}
  [].forEach.call(bar.children,function(c,i){c.classList.toggle('on',i<done);});
  $('count').textContent=done+' / '+n+' TODAY';
  if(!n){mood('calm');say='Nothing left here. Revise or rest.';}
  else if(done===n){mood('laugh');say='Tower cleared for today!';}
  else if(change<0){mood('calm');say='No rush. Tick it when it sticks.';}
  else if(!done){mood('focused');say='Biggest target first. Let’s move.';}
  else if(n-done===1){mood('thumbs-up');say='One left. Finish it.';}
  else if(done*2>=n){mood('grin');say='Past halfway. Keep the pressure.';}
  else{mood('smirk');say=done===1?'One down.':done+' down.';}
  $('say').textContent=say;
}
var WORDS=['POW!','ZAP!','BAM!','WHAM!'],hits=0;
function pow(x,y){var p=el('span','wpow',WORDS[hits++%WORDS.length]);p.style.left=Math.max(90,Math.min(innerWidth-90,x))+'px';p.style.top=Math.max(40,y)+'px';document.body.appendChild(p);setTimeout(function(){p.remove();},800);}
function card(l,i,list,fresh){
  var c=el('article','wtask'+(i===0?' big':''));c.style.animationDelay=(i*.08)+'s';
  var sj=Core.SUBJECT_BY_KEY[l.subject];
  c.appendChild(el('p','no',(i===0?'MAIN TARGET':'TARGET '+(i+1))+' · '+sj.code+' L'+l.n));
  c.appendChild(el('h3','',l.title));
  var tags=el('div','wtags');if(l.mcq)tags.appendChild(el('span','x','MCQ-CRITICAL'));if(l.osce)tags.appendChild(el('span','','OSCE'));if(l.review)tags.appendChild(el('span','','REVIEW'));if(tags.children.length)c.appendChild(tags);
  if(l.takeaway){var d=el('details','wtake'),p=el('p');d.appendChild(el('summary','','KEY TAKEAWAY'));takeaway(p,l.takeaway);d.appendChild(p);c.appendChild(d);}
  var acts=el('div','wacts'),b=el('button','','');b.type='button';acts.appendChild(b);c.appendChild(acts);
  function paint(isNew){
    var on=!!ticked(l.id);c.classList.toggle('done',on);b.textContent=on?'UNDO':'DONE ✓';b.setAttribute('aria-label',(on?'Undo ':'Mark as done: ')+l.title);
    var s=c.querySelector('.wstamp');if(on&&!s)c.appendChild(el('span','wstamp'+(isNew?' new':''),'DONE!'));else if(!on&&s)s.remove();
  }
  b.addEventListener('click',function(){
    var on=!ticked(l.id);planner().setLecture(l.id,on);window.Sound.play(on?'pow':'undo');
    paint(true);if(on){var r=c.getBoundingClientRect();pow(r.left+r.width/2,r.top+r.height/2);}
    progress(list,on?1:-1);
    if(on&&list.every(function(x){return ticked(x.id);}))setTimeout(function(){celebrate(current,list.length);},750);
  });
  var f=el('button','wfocus','FOCUS ▶');f.type='button';f.setAttribute('aria-label','Study with STREAK: '+l.title);acts.appendChild(f);
  f.addEventListener('click',function(){
    window.Sound.play('pop');page.hidden=true;
    window.Focus.open(l.id,function(){if(!current)return;window.World.music(.2);page.hidden=false;render();});
  });
  paint(false);if(fresh===false)c.style.animation='none';
  return c;
}
function render(){
  var m=current,S=SUBJECT[m],list=todaysSet(m),d=days(m),left=remaining(m).length;
  page.style.setProperty('--c',S.col);
  $('mhead').textContent='MISSION: '+S.name;
  $('msub').textContent=d>1?'THEORY IN '+d+' DAYS':d===1?'THEORY IS TOMORROW':d===0?'THEORY IS TODAY':'THEORY IS DONE';
  grid.textContent='';list.forEach(function(l,i){grid.appendChild(card(l,i,list));});
  var all=list.every(function(l){return ticked(l.id);});
  $('more').hidden=!(all&&left>0);
  $('mnote').textContent=left+' lectures left in this subject.';
  progress(list,0);
}
function celebrate(m,n){
  if(m!==current||page.hidden)return;
  window.Sound.play('win');
  win.style.setProperty('--c',SUBJECT[m].col);win.hidden=false;
  $('wsub').textContent=SUBJECT[m].name+' · '+n+(n===1?' target':' targets')+' cleared today';
  [].forEach.call(win.querySelectorAll('.wbit'),function(b){b.remove();});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(var i=0;i<46;i++){var b=el('i','wbit');b.style.left=(Math.random()*100)+'%';b.style.background=['#ffd63e','#ff2e93','#2fe0ff','#fff7eb','#2fe07a'][i%5];b.style.animationDuration=(1.8+Math.random()*2)+'s';b.style.animationDelay=(Math.random()*1.2)+'s';win.appendChild(b);}
  $('wtowers').focus();
  $('more').hidden=!remaining(m).length;$('wmore').hidden=$('more').hidden;
  $('mnote').textContent=remaining(m).length+' lectures left in this subject.';
}
function more(){
  var r=remaining(current);if(!r.length)return;
  window.Sound.play('pop');
  store.sets[current]=(store.sets[current]||[]).concat(r.slice(0,quota(current,r.length)).map(function(l){return l.id;}));save();
  win.hidden=true;render();
  var next=grid.querySelector('.wtask:not(.done)');if(next)next.scrollIntoView({block:'center',behavior:'smooth'});
}
function leave(){window.Sound.play('click');page.hidden=true;win.hidden=true;current=null;if(onLeave)onLeave();}
$('mleave').addEventListener('click',leave);$('wtowers').addEventListener('click',leave);
$('more').addEventListener('click',more);$('wmore').addEventListener('click',more);
addEventListener('keydown',function(e){if(e.key!=='Escape'||page.hidden||!window.World.on)return;if(!win.hidden)win.hidden=true;else leave();});

window.Mission={
  close:function(){page.hidden=true;win.hidden=true;current=null;},
  current:function(){return current;},
  open:function(m,back){current=m;onLeave=back;page.hidden=false;win.hidden=true;page.scrollTop=0;render();$('mleave').focus();},
  info:function(m){                                    // what the tower cards show
    var r=remaining(m),set=store.day===today()&&store.sets[m]||[];
    return {left:r.length,first:r.slice(0,3).map(function(l){return l.title;}),
      cleared:set.length>0&&set.every(ticked)};
  }
};
})();
