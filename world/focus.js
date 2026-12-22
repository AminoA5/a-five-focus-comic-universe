(function(){
'use strict';
/* Chapter 3, the night watch: the moon is the clock, STREAK keeps watch while
   you study, and the subject's tower charges up. It drives the planner's own
   timer, so a session here is the same session as on the Timer tab. */
var $=function(id){return document.getElementById(id);};
var root=$('world'),page=$('focus'),cv=$('fc'),g=cv.getContext('2d'),card=$('fcard'),clock=$('clock'),arc=$('farc'),say=$('fsay');
var Core=window.StudyCore,I=window.Intro,IMG=I.img,META=I.meta;
var still=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TOWER={surg:{x:760,top:150,col:'#ff3a4a'},child:{x:1080,top:395,col:'#17c9b4'},med:{x:1400,top:335,col:'#3d7bff'},women:{x:1720,top:420,col:'#ff4fc0'}};
var W=2000,H=1125,MOON={x:400,y:328,r:150},ROOF=984,ARC=2*Math.PI*47;
var lecture=null,onLeave=null,open=false,raf=0,last=0,tick=0,prev=null,cheer=0,note='',noteUntil=0,L=null;

function planner(){return window.StudyPlanner;}
function timer(){return planner().timer.get();}
function ticked(){return !!(lecture&&planner().state.lectureDone[lecture.id]);}
function fmt(ms){return Core.Timer.format(ms);}
function flash(text,ms){note=text;noteUntil=performance.now()+(ms||3500);}
function line(t,p){
  if(performance.now()<noteUntil)return note;
  if(t.status==='paused')return 'Paused. Come back soon.';
  if(t.phase==='break')return t.status==='running'?'Stretch. Drink some water.':'Break is ready.';
  if(t.status==='running')return t.remaining<=60000?'Last minute. Finish strong.':p>=.5?'Past halfway. Stay with it.':'I’ve got watch. You study.';
  return t.stats.sessions?'Ready for another round?':'Pick a length. I’ll keep watch.';
}

/* ---------- the card ---------- */
function takeaway(p,s){
  s.split(/(\[\[.+?\]\]|!!.+?!!)/).forEach(function(bit){
    var k=/^\[\[(.+)\]\]$/.exec(bit),w=/^!!(.+)!!$/.exec(bit);
    if(k||w){var m=document.createElement('mark');if(w)m.className='imp';m.textContent=(k||w)[1];p.appendChild(m);}else if(bit)p.appendChild(document.createTextNode(bit));
  });
}
function fill(){
  var t=timer(),p=$('ftake').querySelector('p');p.textContent='';
  if(lecture){var sj=Core.SUBJECT_BY_KEY[lecture.subject];$('fcode').textContent=sj.name+' · L'+lecture.n;$('ftitle').textContent=lecture.title;if(lecture.takeaway)takeaway(p,lecture.takeaway);}
  else{$('fcode').textContent='FOCUS SESSION';$('ftitle').textContent=t.label||'Your study time';}
  $('ftake').hidden=!(lecture&&lecture.takeaway);$('ftake').open=false;
  $('fdone').hidden=!lecture;
}
function lengths(){
  var box=$('flen'),list=(window.A5F_PREVIEW?[1]:[]).concat([15,25,40,50]);
  box.textContent='';list.forEach(function(n){var b=document.createElement('button');b.type='button';b.textContent=n+' MIN';b.setAttribute('data-min',n);
    b.addEventListener('click',function(){planner().timer.setMinutes(n);window.Sound.play('click');paint();});box.appendChild(b);});
}
function paint(){
  if(!open)return;
  var t=timer(),p=t.duration?1-t.remaining/t.duration:0,idle=t.status==='idle',rest=t.phase==='break';
  if(prev){
    if(prev.phase==='focus'&&t.phase==='break'&&prev.status==='running'&&prev.remaining<1500){cheer=performance.now();window.Sound.play('win');flash('Session done! Take your break.',6000);}
    if(prev.phase==='break'&&t.phase==='focus'&&prev.status==='running'&&prev.remaining<1500){window.Sound.play('ding');flash('Break over. Ready?',5000);}
  }
  prev=t;
  $('ftime').textContent=fmt(t.remaining);
  $('fphase').textContent=t.status==='paused'?'PAUSED':rest?'BREAK':'FOCUS';
  page.classList.toggle('rest',rest);
  arc.style.strokeDashoffset=(ARC*p).toFixed(2);
  $('fgo').textContent=t.status==='running'?'PAUSE':t.status==='paused'?'RESUME':rest?'START BREAK':'START';
  $('fskip').textContent=rest?'SKIP BREAK':'BREAK NOW';
  $('fskip').hidden=idle&&!rest;$('freset').hidden=idle&&!rest;
  $('flen').hidden=!(idle&&!rest);
  [].forEach.call($('flen').children,function(b){b.setAttribute('aria-pressed',String(+b.getAttribute('data-min')===t.focusMin));});
  var done=ticked();$('fdone').textContent=done?'DONE ✓  (UNDO)':'MARK LECTURE DONE ✓';$('fdone').classList.toggle('on',done);
  $('fstats').textContent='Today: '+t.stats.sessions+' session'+(t.stats.sessions===1?'':'s')+' · '+t.stats.minutes+' min';
  var text=line(t,p);if(say.textContent!==text)say.textContent=text;
}

/* ---------- the picture ---------- */
function layout(){
  var d=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight,tall=w/h<=1.1;
  cv.width=w*d;cv.height=h*d;page.classList.toggle('tall',tall);
  var c=card.getBoundingClientRect(),head=$('fback').getBoundingClientRect().bottom+8,D,cx,cy,roof,hx,hh,kc;
  if(tall){
    var bottom=c.top-6,band=Math.max(110,bottom-head);
    D=Math.max(92,Math.min(w*.47,band*.72,240));cx=Math.max(D/2+14,w*.29);cy=head+D/2+(band-D)*.2+6;
    roof=bottom;hx=w*.73;hh=Math.min(band*.84,w*.6);kc=Math.max(w/W*2.1,(band+120)/H);
  }else{
    D=Math.max(128,Math.min(h*.37,w*.2,300));cx=Math.max(D/2+20,w*.19);cy=Math.max(head+D/2,h*.45);
    roof=h*.92;hh=Math.min(h*.68,(c.left-cx-D/2)*1.5);hx=Math.min(cx+D/2+hh*.3,(cx+D/2+c.left)/2);kc=Math.max(w/W,h/H);
  }
  var ks=Math.max(w/W,tall?0:h/H,D/(MOON.r*2));
  D=MOON.r*2*ks;                                            // the clock is exactly the moon
  var sx=Math.min(0,Math.max(w-W*ks,cx-MOON.x*ks)),sy=tall?cy-MOON.y*ks:Math.min(0,cy-MOON.y*ks);
  cx=sx+MOON.x*ks;cy=sy+MOON.y*ks;
  var tw=TOWER[lecture?lecture.module:'surg'];
  var target=tall?w*.66:(hx+hh*.27+c.left)/2;               // the tower stands clear of him and of the card
  L={d:d,w:w,h:h,tall:tall,ks:ks,sx:sx,sy:sy,kc:kc,ox:target-tw.x*kc,oy:roof-ROOF*kc,cx:cx,cy:cy,D:D,roof:roof,hx:hx,hh:hh,tw:tw};
  clock.style.width=clock.style.height=D+'px';clock.style.left=(cx-D/2)+'px';clock.style.top=(cy-D/2)+'px';
  clock.style.fontSize=(D*.25)+'px';
  say.style.left=(tall?w*.745:hx)+'px';
  say.style.maxWidth=tall?'':Math.max(110,Math.min(230,2*(hx-cx-D/2)-12))+'px';say.style.top=Math.max(head+66,roof-hh-8)+'px';
}
function layer(n){                                          // city layers, mirrored past their edges
  var im=IMG[n],w=W*L.kc,h=H*L.kc;
  for(var i=-1;i<=1;i++){var x=L.ox+i*w;if(x>L.w||x+w<0)continue;
    if(i){g.save();g.translate(x+w,L.oy);g.scale(-1,1);g.drawImage(im,0,0,w,h);g.restore();}else g.drawImage(im,x,L.oy,w,h);}
}
function hero(img,meta,anchor,x,y,height,sy){
  var s=height/img.height;g.save();g.translate(x,y);g.scale(s,s*(sy||1));
  g.drawImage(img,-meta[anchor][0],-meta[anchor][1]);g.restore();
}
function charging(x,top,base,p,now){                     // light filling the tower from the street up
  if(p<.02)return;
  var level=base-(base-top)*p,half=62*L.kc;
  g.save();g.globalCompositeOperation='lighter';g.fillStyle=L.tw.col;
  g.globalAlpha=.3;g.fillRect(x-half,level,half*2,base-level);
  g.globalAlpha=.14;g.fillRect(x-half*1.6,level,half*3.2,base-level);
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  var pulse=still?1:1+.12*Math.sin(now/300);
  g.fillStyle='#ffe9a8';g.strokeStyle='#14062e';g.lineWidth=2;
  g.beginPath();g.rect(x-half*1.15*pulse,level-2.5,half*2.3*pulse,5);g.fill();g.stroke();
  g.restore();
}
function draw(now){
  var t=timer(),p=t.duration?1-t.remaining/t.duration:0,boil=still?'a':(Math.floor(now/900)%2?'b':'a');
  var burst=cheer?(now-cheer)/1000:9;if(burst>3.2){cheer=0;burst=9;}
  g.setTransform(L.d,0,0,L.d,0,0);g.fillStyle='#0b0730';g.fillRect(0,0,L.w,L.h);
  g.drawImage(IMG['t0'+boil],L.sx,L.sy,W*L.ks,H*L.ks);
  if(L.sy>0){var seam=g.createLinearGradient(0,L.sy,0,L.sy+90);seam.addColorStop(0,'#0b0730');seam.addColorStop(1,'rgba(11,7,48,0)');g.fillStyle=seam;g.fillRect(0,L.sy-1,L.w,91);}
  layer('t1'+boil);
  // the tower's beam climbs with the session
  var charge=burst<9?1:t.phase==='focus'?p:0,tx=L.ox+L.tw.x*L.kc,ty=L.oy+(L.tw.top+60)*L.kc,len=(90+560*charge)*L.kc,wide=(34+50*charge)*L.kc;
  var gr=g.createLinearGradient(0,ty,0,ty-len);gr.addColorStop(0,L.tw.col);gr.addColorStop(1,'rgba(0,0,0,0)');
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=t.status==='running'?.75+(still?0:.12*Math.sin(now/500)):.45;g.fillStyle=gr;
  g.beginPath();g.moveTo(tx-wide*.3,ty);g.lineTo(tx+wide*.3,ty);g.lineTo(tx+wide,ty-len);g.lineTo(tx-wide,ty-len);g.closePath();g.fill();g.restore();
  layer('t2'+boil);
  charging(tx,L.oy+L.tw.top*L.kc,L.roof,charge,now);
  // the rooftop stays put, with its mast just out of frame
  var rw=Math.max(W*L.kc,L.w+180*L.kc);g.drawImage(IMG['t3'+boil],-90*L.kc,L.oy,rw,H*L.kc);
  var below=L.oy+H*L.kc;if(below<L.h){g.fillStyle='#14062e';g.fillRect(0,below-2,L.w,L.h-below+2);}
  var breathe=still?1:1+.012*Math.sin(now/620),y=L.roof+2;
  g.fillStyle='rgba(7,3,28,.55)';g.beginPath();g.ellipse(L.hx,y,L.hh*.33,L.hh*.035,0,0,7);g.fill();
  if(burst<9){
    var up=still?0:Math.sin(Math.min(1,burst/1.1)*Math.PI)*L.hh*.22;
    I.star(L.hx,y-L.hh*.6,L.hh*.45,L.hh*.85,15,Math.max(0,1-burst/1.2),4);
    hero(IMG.victory,META.victory,'foot',L.hx,y-up,L.hh*1.08,1);
  }else if(t.status==='running'&&t.phase==='focus')hero(IMG.crouch,META.crouch,'foot',L.hx,y,L.hh*.74,breathe);
  else hero(IMG.hip,META.hip,'foot',L.hx,y,L.hh,breathe);
}
function loop(now){
  if(!open||!window.World.on)return;
  raf=requestAnimationFrame(loop);
  if(now-tick>250){tick=now;paint();}
  if(now-last<(cheer?40:120))return;                        // calm and easy on the battery
  last=now;draw(now);
}
function refresh(){if(!open)return;paint();layout();draw(performance.now());}

/* ---------- in and out ---------- */
function show(id,back){
  lecture=id?Core.LECTURE_BY_ID[id]:null;onLeave=back;open=true;prev=null;cheer=0;noteUntil=0;
  if(lecture&&timer().status==='idle')planner().timer.setLabel('L'+lecture.n+' '+lecture.title);
  page.hidden=false;root.classList.add('studying');window.World.music(.1);
  lengths();fill();refresh();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);$('fgo').focus({preventScroll:true});
}
function close(){open=false;cancelAnimationFrame(raf);page.hidden=true;root.classList.remove('studying');}
function leave(){window.Sound.play('click');close();if(onLeave)onLeave();}

$('fback').addEventListener('click',leave);
$('fgo').addEventListener('click',function(){noteUntil=0;planner().timer.toggle();window.Sound.play('pop');paint();draw(performance.now());});
$('fskip').addEventListener('click',function(){prev=null;noteUntil=0;planner().timer.skip();window.Sound.play('click');paint();draw(performance.now());});
$('freset').addEventListener('click',function(){prev=null;noteUntil=0;planner().timer.reset();window.Sound.play('undo');paint();draw(performance.now());});
$('fdone').addEventListener('click',function(){
  var on=!ticked();planner().setLecture(lecture.id,on);window.Sound.play(on?'pow':'undo');if(on)flash('Lecture down. Nice.');paint();
});
$('ftake').addEventListener('toggle',function(){if(open){layout();draw(performance.now());}});
addEventListener('resize',refresh);
addEventListener('keydown',function(e){if(e.key==='Escape'&&open&&window.World.on)leave();});

window.Focus={open:show,close:close,isOpen:function(){return open;},back:function(){return onLeave;}};
})();
