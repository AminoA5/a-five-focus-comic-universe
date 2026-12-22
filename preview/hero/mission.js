(function(){
'use strict';
var KEY='a5f.preview.v1';
var $=function(id){return document.getElementById(id);};
var page=$('mission'),grid=$('grid'),face=$('face'),win=$('win');
var SUBJECT={surg:{name:'SURGERY',col:'#ff3a4a',date:'2026-12-26'},child:{name:'CHILD HEALTH',col:'#17c9b4',date:'2027-01-02'},
  med:{name:'MEDICINE',col:'#3d7bff',date:'2027-01-09'},women:{name:'WOMEN’S HEALTH',col:'#ff4fc0',date:'2027-01-16'}};
var state={done:{},day:'',sets:{}},current=null,onLeave=null;
try{var saved=JSON.parse(localStorage.getItem(KEY));if(saved&&saved.done)state=saved;}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function today(){var n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');}
function days(iso){return Math.round((Date.parse(iso)-Date.parse(today()))/864e5);}
function weight(l){return l.x*4+l.o*2+l.r;}
function remaining(m){return window.LECTURES.filter(function(l){return l.m===m&&!state.done[l.id];}).sort(function(a,b){return weight(b)-weight(a)||a.n-b.n;});}
// how many today: what is left, spread over the days up to the theory exam
function quota(m,left){var d=days(SUBJECT[m].date);return Math.min(left,8,Math.max(1,Math.ceil(left/Math.max(1,d))));}
function todaysSet(m){
  if(state.day!==today()){state.day=today();state.sets={};}
  if(!state.sets[m]){var r=remaining(m);state.sets[m]=r.slice(0,quota(m,r.length)).map(function(l){return l.id;});save();}
  var by={};window.LECTURES.forEach(function(l){by[l.id]=l;});
  return state.sets[m].map(function(id){return by[id];}).filter(Boolean);
}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function takeaway(p,s){                       // [[key]] and !!warning!! marks, built without innerHTML
  s.split(/(\[\[.+?\]\]|!!.+?!!)/).forEach(function(bit){
    var k=/^\[\[(.+)\]\]$/.exec(bit),w=/^!!(.+)!!$/.exec(bit);
    if(k)p.appendChild(el('mark','',k[1]));else if(w)p.appendChild(el('mark','imp',w[1]));else if(bit)p.appendChild(document.createTextNode(bit));
  });
}
function mood(name){var src='img/face-'+name+'.webp';if(face.getAttribute('src')===src)return;face.src=src;face.classList.remove('bump');void face.offsetWidth;face.classList.add('bump');}
function progress(list,change){
  var done=list.filter(function(l){return state.done[l.id];}).length,n=list.length,say;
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
function pow(x,y){var p=el('span','pow',WORDS[hits++%WORDS.length]);p.style.left=Math.max(90,Math.min(innerWidth-90,x))+'px';p.style.top=Math.max(40,y)+'px';document.body.appendChild(p);setTimeout(function(){p.remove();},800);}
function card(l,i,list,fresh){
  var c=el('article','task'+(i===0?' big':''));c.style.animationDelay=(i*.08)+'s';
  c.appendChild(el('p','no',(i===0?'MAIN TARGET':'TARGET '+(i+1))+' · L'+l.n+(l.s?' · '+l.s.toUpperCase():'')));
  c.appendChild(el('h3','',l.t));
  var tags=el('div','tags');if(l.x)tags.appendChild(el('span','x','EXAM-CRITICAL'));if(l.o)tags.appendChild(el('span','','OSCE'));if(l.r)tags.appendChild(el('span','','REVIEW'));if(tags.children.length)c.appendChild(tags);
  if(l.k){var d=el('details','take'),p=el('p');d.appendChild(el('summary','','KEY TAKEAWAY'));takeaway(p,l.k);d.appendChild(p);c.appendChild(d);}
  var b=el('button','','');b.type='button';c.appendChild(b);
  function paint(isNew){
    var on=!!state.done[l.id];c.classList.toggle('done',on);b.textContent=on?'UNDO':'DONE ✓';b.setAttribute('aria-label',(on?'Undo ':'Mark as done: ')+l.t);
    var s=c.querySelector('.stamp');if(on&&!s)c.appendChild(el('span','stamp'+(isNew?' new':''),'DONE!'));else if(!on&&s)s.remove();
  }
  b.addEventListener('click',function(){
    var on=!state.done[l.id];if(on)state.done[l.id]=today();else delete state.done[l.id];save();
    paint(true);if(on){var r=c.getBoundingClientRect();pow(r.left+r.width/2,r.top+r.height/2);}
    progress(list,on?1:-1);
    if(on&&list.every(function(x){return state.done[x.id];}))setTimeout(function(){celebrate(current,list.length);},750);
  });
  paint(false);if(fresh===false)c.style.animation='none';
  return c;
}
function render(){
  var m=current,S=SUBJECT[m],list=todaysSet(m),d=days(S.date),left=remaining(m).length;
  page.style.setProperty('--c',S.col);
  $('mhead').textContent='MISSION: '+S.name;
  $('msub').textContent=d>1?'THEORY IN '+d+' DAYS':d===1?'THEORY IS TOMORROW':d===0?'THEORY IS TODAY':'THEORY IS DONE';
  grid.textContent='';list.forEach(function(l,i){grid.appendChild(card(l,i,list));});
  var all=list.every(function(l){return state.done[l.id];});
  $('more').hidden=!(all&&left>0);
  $('mnote').textContent=left+' lectures left in this subject. Ticks are saved on this preview only.';
  progress(list,0);
}
function celebrate(m,n){
  if(m!==current||page.hidden)return;
  win.style.setProperty('--c',SUBJECT[m].col);win.hidden=false;
  $('wsub').textContent=SUBJECT[m].name+' · '+n+(n===1?' target':' targets')+' cleared today';
  [].forEach.call(win.querySelectorAll('.bit'),function(b){b.remove();});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(var i=0;i<46;i++){var b=el('i','bit');b.style.left=(Math.random()*100)+'%';b.style.background=['#ffd63e','#ff2e93','#2fe0ff','#fff7eb','#2fe07a'][i%5];b.style.animationDuration=(1.8+Math.random()*2)+'s';b.style.animationDelay=(Math.random()*1.2)+'s';win.appendChild(b);}
  $('wtowers').focus();
  $('more').hidden=!remaining(m).length;$('wmore').hidden=$('more').hidden;
  $('mnote').textContent=remaining(m).length+' lectures left in this subject. Ticks are saved on this preview only.';
}
function more(){
  var r=remaining(current);if(!r.length)return;
  state.sets[current]=(state.sets[current]||[]).concat(r.slice(0,quota(current,r.length)).map(function(l){return l.id;}));save();
  win.hidden=true;render();
  var next=grid.querySelector('.task:not(.done)');if(next)next.scrollIntoView({block:'center',behavior:'smooth'});
}
function leave(){page.hidden=true;win.hidden=true;current=null;if(onLeave)onLeave();}
$('mleave').addEventListener('click',leave);$('wtowers').addEventListener('click',leave);
$('more').addEventListener('click',more);$('wmore').addEventListener('click',more);
addEventListener('keydown',function(e){if(e.key!=='Escape'||page.hidden)return;if(!win.hidden)win.hidden=true;else leave();});

window.Mission={
  open:function(m,back){current=m;onLeave=back;page.hidden=false;win.hidden=true;page.scrollTop=0;render();$('mleave').focus();},
  info:function(m){                                    // what the tower cards show
    var r=remaining(m),set=state.day===today()&&state.sets[m]||[];
    return {left:r.length,first:r.slice(0,3).map(function(l){return l.t;}),quota:r.length?quota(m,r.length):0,
      cleared:set.length>0&&set.every(function(id){return state.done[id];})};
  }
};
})();
