(function(){
'use strict';
var I=window.Intro,cv=I.canvas,g=I.ctx,IMG=I.img,view=I.view;
var W=2000,H=1125,CX=1000,HZ=762,FPS=24,FLOOR={x:330,y:1030};
var DEPTH=[.04,.16,.34,1.25];
var two=document.getElementById('two'),signs=document.getElementById('signs'),cap=document.getElementById('cap'),
    chips=document.getElementById('chips'),panel=document.getElementById('panel'),wipe=document.getElementById('wipe'),one=[document.getElementById('copy'),document.getElementById('replay')];
// exam dates as in the planner (app.js); lecture counts come from mission.js
// dates come from the planner's CONFIG
var Core=window.StudyCore;
var TOWERS=[
 {id:'surg',name:'SURGERY',x:760,y:165,col:'#ff3a4a',top:[760,150]},
 {id:'child',name:'CHILD HEALTH',x:1080,y:300,col:'#17c9b4',top:[1080,395]},
 {id:'med',name:'MEDICINE',x:1400,y:215,col:'#3d7bff',top:[1400,335]},
 {id:'women',name:'WOMEN’S HEALTH',x:1720,y:310,col:'#ff4fc0',top:[1720,420]}];
TOWERS.forEach(function(t){
  var e=Core.MODULE_BY_ID[t.id].exams,o=e.osce.map(function(d){return +d.slice(8);});
  t.date=e.theory;t.osce=o.join(' – ')+' '+nice(e.osce[0]).split(' ')[1];
});
var T0=56,STEP=12,IMPACT=16,STAND=40,DONE=T0+STEP*3+16;
var S={active:false,start:0,panX:400,aim:null},prevF=0,CUES=[[4,'fall'],[IMPACT,'smash',.6]];
[0,1,2,3].forEach(function(j){CUES.push([T0+STEP*j,'power',j]);});
var q_=new URLSearchParams(location.search),freeze=q_.get('s')==='2'&&q_.has('f')?+q_.get('f'):null;

function clamp(t){return t<0?0:t>1?1:t;}
function smooth(t){t=clamp(t);return t*t*(3-2*t);}
function rng(s){return function(){s=(s*16807+11)%2147483647;return s/2147483647;};}
function days(iso){return Core.D.diff(window.StudyPlanner.today(),iso);}
function left(d){return d>1?d+' DAYS':d===1?'TOMORROW':d===0?'TODAY':'DONE';}
function nice(iso){return new Date(iso+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});}

TOWERS.forEach(function(t,i){
  var b=document.createElement('button');b.type='button';b.className='sign';b.style.setProperty('--c',t.col);
  var s=document.createElement('span'),n=document.createElement('b'),d=document.createElement('i');n.textContent=t.name;s.append(n,d);b.appendChild(s);signs.appendChild(b);t.el=b;t.num=d;
  var c=document.createElement('button');c.type='button';c.textContent=t.name.replace(' HEALTH','');c.style.setProperty('--c',t.col);chips.appendChild(c);
  b.addEventListener('click',function(){open(t);});c.addEventListener('click',function(){open(t);});
});
function open(t){
  window.Sound.play('pop');
  var d=days(t.date),info=window.Mission.info(t.id);S.aim=t.x;S.picked=t;panel.hidden=false;panel.style.setProperty('--c',t.col);
  panel.style.animation='none';void panel.offsetWidth;panel.style.animation='';
  document.getElementById('pn').textContent=t.name;
  document.getElementById('pd').textContent=left(d);
  document.getElementById('pw').textContent='Theory '+nice(t.date)+' · OSCE '+t.osce;
  var l=document.getElementById('pl');l.textContent='';info.first.forEach(function(x){var li=document.createElement('li');li.textContent=x;l.appendChild(li);});
  document.getElementById('pp').textContent=!info.left?'Every lecture here is ticked.':d>0?Math.ceil(info.left/d)+' a day covers the '+info.left+' lectures left before theory.':info.left+' lectures left.';
  document.getElementById('shut').focus();
}
function shut(){panel.hidden=true;}
function badges(){TOWERS.forEach(function(t){var e=t.el.querySelector('em');if(e)e.remove();if(window.Mission.info(t.id).cleared){var m=document.createElement('em');m.textContent='TODAY ✓';t.el.firstChild.appendChild(m);}});}
function resume(){S.active=true;S.dive=null;two.hidden=false;two.classList.remove('diving');again.hidden=false;I.resize();layout();refresh();badges();prevF=999;S.start=performance.now()-(DONE+20)/FPS*1000;requestAnimationFrame(frame);}
function refresh(){var n=0;TOWERS.forEach(function(t){t.num.textContent=left(days(t.date));t.el.classList.toggle('first',days(t.date)>=0&&!n++);});}
function launch(){
  var t=S.picked;shut();if(!t)return;
  window.Sound.play('whoosh');
  function go(){S.active=false;two.hidden=true;again.hidden=true;window.World.music(.2);window.Mission.open(t.id,function(){window.World.music(.6);S.aim=t.x;resume();});}
  if(I.still()){go();return;}
  S.dive={at:performance.now(),t:t};two.classList.add('diving');
  setTimeout(function(){wipe.classList.remove('go');void wipe.offsetWidth;wipe.classList.add('go');},260);setTimeout(go,680);
}
document.getElementById('start').addEventListener('click',launch);
document.getElementById('shut').addEventListener('click',shut);
addEventListener('keydown',function(e){if(e.key==='Escape'&&S.active&&window.World.on)shut();});
var again=document.getElementById('again');

function layout(){
  var a=innerWidth/innerHeight;view.pan=a<1.6;two.classList.toggle('pan',view.pan);
  if(!view.portrait){view.k=Math.max(cv.width/W,cv.height/H);view.oy=(cv.height-H*view.k)/2;view.ox=(cv.width-W*view.k)/2;}
}
function show(skip){
  S.active=true;S.dive=null;two.hidden=false;two.classList.remove('diving');again.hidden=false;one.forEach(function(e){e.style.display='none';});window.Sound.startTheme();
  I.resize();layout();var done=skip||I.still();S.start=performance.now()-(done?(DONE+30)/FPS*1000:0);prevF=done?999:0;S.panX=done?600:400;S.aim=null;panel.hidden=true;
  TOWERS.forEach(function(t){t.el.classList.remove('on');});refresh();badges();requestAnimationFrame(frame);
}
S.enter=function(now){
  if(S.active)return;
  if(now||I.still()){show(now);return;}
  window.Sound.play('whoosh');wipe.classList.remove('go');void wipe.offsetWidth;wipe.classList.add('go');setTimeout(function(){if(window.World.on)show();},420);
};
S.resume=resume;
S.stop=function(){S.active=false;two.hidden=true;again.hidden=true;shut();one.forEach(function(e){e.style.display='';});};
again.addEventListener('click',function(){S.stop();I.restart();});
addEventListener('resize',function(){if(S.active)layout();});
// drag sideways to look along the skyline on narrow screens
var drag=null;
cv.addEventListener('pointerdown',function(e){if(S.active&&view.pan)drag={x:e.clientX,from:S.panX};});
addEventListener('pointerup',function(){drag=null;});addEventListener('pointercancel',function(){drag=null;});
addEventListener('pointermove',function(e){if(drag){var d=Math.min(devicePixelRatio||1,2);S.aim=Math.max(300,Math.min(1760,drag.from-(e.clientX-drag.x)*d/view.k));S.panX=S.aim;}});
cv.addEventListener('click',function(){if(S.active){if((performance.now()-S.start)/1000*FPS<DONE)S.start=performance.now()-DONE/FPS*1000;else shut();}});

function cracks(x,y,t){
  var r=rng(9);g.save();g.lineCap='round';g.lineJoin='round';
  for(var i=0;i<11;i++){var a=i/11*6.283+r()*.4,len=(120+r()*170)*clamp(t/3),px=x,py=y;g.beginPath();g.moveTo(px,py);
    for(var k=1;k<=4;k++){var rr=len*k/4;px=x+Math.cos(a)*rr+(r()-.5)*26;py=y+Math.sin(a)*rr*.24+(r()-.5)*9;g.lineTo(px,py);}
    g.strokeStyle='rgba(47,224,255,.55)';g.lineWidth=9;g.stroke();g.strokeStyle='#12062f';g.lineWidth=4.5;g.stroke();}
  g.restore();
}
function boom(x,y,t){
  var p=clamp(t/7),s=1+.8*Math.pow(1-p,3)-.1*Math.sin(Math.PI*p);
  g.save();g.translate(x,y);g.rotate(-9*Math.PI/180);g.scale(s,s);g.globalAlpha=Math.min(1,(26-t)/6);
  g.font=(view.portrait?150:190)+'px Bangers';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=18;g.strokeStyle='#14062e';
  g.strokeText('BOOM!',11,11);g.fillStyle='#2fe0ff';g.fillText('BOOM!',11,11);g.strokeText('BOOM!',0,0);g.fillStyle='#ffde3c';g.fillText('BOOM!',0,0);g.restore();
}
function beam(x,y,col,a,w){
  var gr=g.createLinearGradient(0,y,0,y-520);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=gr;
  g.beginPath();g.moveTo(x-w*.25,y);g.lineTo(x+w*.25,y);g.lineTo(x+w,y-520);g.lineTo(x-w,y-520);g.closePath();g.fill();g.restore();
}

function frame(now){
  if(!S.active||!window.World.on)return;
  var F=freeze!==null?freeze:Math.max(0,(now-S.start)/1000*FPS),f=Math.floor(F),q=f-f%2,still=I.still();
  if(!still&&freeze===null)I.cues(CUES,prevF,F);prevF=F;
  var zoom=.035*smooth(F/120),boil=still?'a':(Math.floor(f/4)%2?'b':'a');
  var shake=!still&&F>=IMPACT&&F<IMPACT+20?18*Math.exp(-(F-IMPACT)/5):0,dx=shake*Math.sin(F*2.9),dy=shake*Math.cos(F*3.7);
  if(view.pan){
    var target=S.aim;
    if(target===null){target=400;TOWERS.forEach(function(t,i){if(F>=T0+STEP*i-4)target=t.x;});if(F>=DONE)target=600;}
    if(freeze!==null||still)S.panX=target;else S.panX+=(target-S.panX)*.11;
    view.ox=Math.min(0,Math.max(cv.width-W*view.k,cv.width/2-S.panX*view.k));
  }
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#0b0730';g.fillRect(0,0,cv.width,cv.height);
  var ox=view.ox+dx*view.k,oy=view.oy+dy*view.k;
  g.setTransform(view.k,0,0,view.k,ox,oy);
  var tw=null;
  if(S.dive){                                            // dive into the chosen tower
    var dv=clamp((now-S.dive.at)/680),mx=CX+(S.dive.t.x-CX),my=S.dive.t.top[1]+90,m=1+2.8*dv*dv;
    g.translate(mx,my);g.scale(m,m);g.translate(-mx,-my);
  }
  function place(d){var s=1+zoom*(d+.12);return {s:s,x:CX*(1-s),y:HZ*(1-s)+700*(s-1)*Math.min(1,d*1.6)};}
  DEPTH.forEach(function(d,i){
    var p=place(d);
    if(i===2){tw=p;                                           // beams rise behind the towers
      TOWERS.forEach(function(t,j){var e=F-(T0+STEP*j);if(e<0)return;
        var pulse=t.el.classList.contains('first')&&!still?.12*Math.sin(F/4):0;
        beam(p.x+t.top[0]*p.s,p.y+(t.top[1]+60)*p.s,t.col,clamp(.85-e/22)+.25+pulse,70+40*clamp(1-e/10));});}
    g.drawImage(IMG['t'+i+boil],p.x,p.y,W*p.s,H*p.s);
  });
  if(view.portrait){var top=g.createLinearGradient(0,0,0,240);top.addColorStop(0,'#0b0730');top.addColorStop(1,'rgba(11,7,48,0)');g.fillStyle='#0b0730';g.fillRect(-40,-600,W+80,602);g.fillStyle=top;g.fillRect(-40,0,W+80,240);}
  TOWERS.forEach(function(t,j){var e=F-(T0+STEP*j);if(e>=0&&e<6)I.star(tw.x+t.x*tw.s,tw.y+t.y*tw.s,90+e*14,190+e*34,13,1-e/6,j);});

  var p=place(1.25),s=p.s,fx=p.x+FLOOR.x*s,fy=p.y+FLOOR.y*s;
  if(F>=IMPACT)cracks(fx,fy-6,F-IMPACT+1);
  if(F>=IMPACT){g.save();g.globalAlpha=.6;g.fillStyle='#07031c';g.beginPath();g.ellipse(fx,fy,q<STAND?235:170,q<STAND?26:20,0,0,7);g.fill();g.restore();}
  if(F>=IMPACT&&F<IMPACT+10){var r=(F-IMPACT)*46;g.save();g.globalAlpha=1-(F-IMPACT)/10;g.lineWidth=14;g.strokeStyle='#fff0e0';g.beginPath();g.ellipse(fx,fy,60+r,(60+r)*.24,0,0,7);g.stroke();g.restore();}
  if(F>=4&&F<IMPACT){var u=(q-4)/(IMPACT-4),y=-420+(fy+420)*u*u;
    I.streaks(fx,y-560,.8,f%9,false,60);I.sprite(IMG.crouch,I.meta.crouch,'foot',fx,y,.88*s,1.18*s,-4,1);}
  else if(F>=IMPACT&&F<STAND){var e=q-IMPACT,sq=e<2?.82:e<4?1.06:1+(still?0:.006*Math.sin(q/4));
    if(e<22)I.puffs(fx,fy,.08+e/24);I.sprite(IMG.crouch,I.meta.crouch,'foot',fx,fy,(1+(1-sq)*.8)*s,sq*s,0,1);}
  else if(F>=STAND){var k=q-STAND,sy=k<2?.93:k<4?1.05:k<6?.985:1+(still?0:.007*Math.sin(q/5));
    I.sprite(IMG.hip,I.meta.hip,'foot',fx,fy,(1+(1-sy)*.6)*s,sy*s,0,1);}
  if(F>=IMPACT&&F<IMPACT+26)boom(view.portrait?420:900,view.portrait?450:560,f-IMPACT);
  if(F>=IMPACT&&F<IMPACT+2){g.setTransform(1,0,0,1,0,0);g.fillStyle='rgba(255,255,255,.65)';g.fillRect(0,0,cv.width,cv.height);}

  var dpr=Math.min(devicePixelRatio||1,2),kk=view.k/dpr;
  // the title and the top buttons stay readable: a sign that would slide under them hangs lower
  var taken=[].slice.call(document.querySelectorAll('#cap b,#cap span,#wbar button')).filter(function(e){return e.offsetWidth;}).map(function(e){return e.getBoundingClientRect();});
  TOWERS.forEach(function(t,j){
    var on=F>=T0+STEP*j;t.el.classList.toggle('on',on);
    var x=(ox+(tw.x+t.x*tw.s)*view.k)/dpr,y=(oy+(tw.y+t.y*tw.s)*view.k)/dpr,
        w=t.el.offsetWidth*kk/2+16,h=t.el.offsetHeight*kk/2+14;          // half size, with room for the tilt and shadow
    taken.forEach(function(r){if(x+w>r.left&&x-w<r.right)y=Math.max(y,r.bottom+h);});
    t.el.style.transform='translate('+x+'px,'+y+'px) scale('+kk+') translate(-50%,-50%)';
  });
  cap.classList.toggle('on',F>=T0-10);chips.classList.toggle('on',F>=DONE-6);
  if(freeze===null||f<freeze+2)requestAnimationFrame(frame);
}
window.Towers=S;
})();
