(function(){
'use strict';
var W=2000,H=1125,SX=1300,HZ=762,FPS=24,END=168;
var DEPTH=[.04,.16,.34,.6,1.25];
var META={hip:{foot:[137,849],mid:[218,455]},crouch:{foot:[236,558],mid:[272,315]},victory:{foot:[294,1008],mid:[314,535]}};
var cv=document.getElementById('c'),g=cv.getContext('2d');
var lines=[].slice.call(document.querySelectorAll('h1 span'));
var go=document.getElementById('go'),replay=document.getElementById('replay'),issue=document.getElementById('issue'),load=document.getElementById('load');
var still=matchMedia('(prefers-reduced-motion: reduce)').matches;
var q_=new URLSearchParams(location.search),freeze=q_.has('f')?+q_.get('f'):null;
var IMG={},start=0,enterAt=0,view={k:1,ox:0,oy:0,portrait:false},tints={};

var names=['hip','crouch','victory'];
DEPTH.forEach(function(_,i){names.push('l'+i+'a','l'+i+'b');});
Promise.all(names.map(function(n){return new Promise(function(ok,no){var im=new Image();im.onload=function(){IMG[n]=im;ok();};im.onerror=function(){no(n);};im.src='img/'+n+'.webp';});})
 .concat([document.fonts?document.fonts.load('40px Bangers'):null]))
 .then(function(){load.remove();['#ff2e93','#2fe0ff','#ffd23f'].forEach(function(c){tints[c]=tint(IMG.victory,c);});resize();start=performance.now()-(still?END/FPS*1000:0);requestAnimationFrame(frame);})
 .catch(function(n){load.textContent='COULD NOT LOAD THE SCENE — RELOAD';});

function tint(im,c){var o=document.createElement('canvas');o.width=im.width;o.height=im.height;var x=o.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=c;x.fillRect(0,0,o.width,o.height);return o;}
function resize(){
  var d=Math.min(devicePixelRatio||1,2),w=innerWidth*d,h=innerHeight*d;cv.width=w;cv.height=h;
  var p=innerWidth/innerHeight<=1.1,k=p?h*.8/H:Math.max(w/W,h/H);
  var fx=p?1315:1050;
  view={k:k,portrait:p,ox:Math.min(0,Math.max(w-W*k,w/2-fx*k)),oy:p?h-H*k:(h-H*k)/2};
}
addEventListener('resize',resize);

function clamp(t){return t<0?0:t>1?1:t;}
function smooth(t){t=clamp(t);return t*t*(3-2*t);}
function ease(t){return 1-Math.pow(1-clamp(t),3);}
function rng(s){return function(){s=(s*16807+11)%2147483647;return s/2147483647;};}

function sprite(img,meta,anchor,x,y,sx,sy,rot,scale,alpha){
  g.save();g.globalAlpha=alpha===undefined?1:alpha;g.translate(x,y);g.rotate((rot||0)*Math.PI/180);g.scale(sx*scale,sy*scale);
  g.drawImage(img,-meta[anchor][0],-meta[anchor][1]);g.restore();
}
function hero(x,y,sx,sy,rot,anchor){sprite(IMG.hip,META.hip,anchor||'foot',x,y,sx,sy,rot,1);}
function leap(x,y,sx,sy,rot,scale,alpha,img){sprite(img||IMG.victory,META.victory,'mid',x,y,sx,sy,rot,scale,alpha);}

function star(cx,cy,r0,r1,n,alpha,seed){
  var r=rng(seed+3);g.save();g.globalAlpha=alpha;g.beginPath();
  for(var i=0;i<n*2;i++){var R=i%2?r0*(.85+r()*.25):r1*(.75+r()*.4),t=i*Math.PI/n;g[i?'lineTo':'moveTo'](cx+Math.cos(t)*R,cy+Math.sin(t)*R*.62);}
  g.closePath();g.fillStyle='#fff0b0';g.strokeStyle='#14062e';g.lineWidth=6;g.fill();g.stroke();g.restore();
}
function puffs(cx,cy,t){                                // one comic dust cloud: outline first, then fill
  var r=rng(5),c=[],i;
  for(i=0;i<22;i++){var side=i%2?-1:1,x=cx+side*(40+r()*230)*(.35+t),y=cy-r()*34*t+r()*10-2,R=(18+r()*34)*(.5+t*.7)*(1-t*.55);c.push([x,y,Math.max(2,R)]);}
  g.save();g.globalAlpha=clamp(1-t)*.9;g.translate(0,cy*.4);g.scale(1,.6);
  g.strokeStyle='#2a1150';g.lineWidth=9;g.fillStyle='#e9d2f7';
  [1,0].forEach(function(line){c.forEach(function(p){g.beginPath();g.arc(p[0],p[1],p[2],0,7);if(line)g.stroke();else g.fill();});});
  g.restore();
}
function streaks(cx,cy,alpha,seed,radial,n){
  if(alpha<=0)return;var r=rng(seed*7+1);g.save();g.fillStyle='#fff0e0';
  for(var i=0;i<n;i++){g.globalAlpha=alpha*(.4+r()*.6);g.beginPath();
    if(radial){var t=r()*6.283,a=520+r()*380,b=a+150+r()*550,dx=Math.cos(t),dy=Math.sin(t),wd=2+r()*6;
      g.moveTo(cx+dx*a,cy+dy*a);g.lineTo(cx+dx*b-dy*wd,cy+dy*b+dx*wd);g.lineTo(cx+dx*b+dy*wd,cy+dy*b-dx*wd);}
    else{var x=cx+(r()+r()+r()-1.5)*200,y=cy-60+r()*440,L=120+r()*300;g.moveTo(x,y);g.lineTo(x-3,y+L);g.lineTo(x+3,y+L);}
    g.fill();}
  g.restore();
}
function fwoosh(x,y,size,scale,alpha){
  g.save();g.globalAlpha=alpha;g.translate(x,y);g.rotate(-13*Math.PI/180);g.scale(scale,scale);
  g.font=size+'px Bangers';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=18;g.strokeStyle='#14062e';
  g.strokeText('FWOOSH!',10,10);g.fillStyle='#ff2e93';g.fillText('FWOOSH!',10,10);g.strokeText('FWOOSH!',0,0);g.fillStyle='#ffde3c';g.fillText('FWOOSH!',0,0);g.restore();
}

function frame(now){
  var F=freeze!==null?freeze:(now-start)/1000*FPS;
  var f=Math.floor(F),q=f-f%2;                      // character on twos, camera on ones
  var zoom=.022*smooth(F/44)+.19*smooth((F-48)/44)+.012*smooth((F-100)/68);
  var boil=still?'a':(Math.floor(f/4)%2?'b':'a'),sway=still?0:6*Math.sin(F/34);
  var leaving=enterAt?clamp((now-enterAt)/900):0,push=leaving*leaving;zoom+=push*.9;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#0e0a3a';g.fillRect(0,0,cv.width,cv.height);
  g.setTransform(view.k,0,0,view.k,view.ox,view.oy);
  DEPTH.forEach(function(d,i){
    var s=1+zoom*(d+.12);
    g.drawImage(IMG['l'+i+boil],SX*(1-s)+sway*d,HZ*(1-s)+700*(s-1)*Math.min(1,d*1.6),W*s,H*s);
  });
  if(view.portrait){var top=g.createLinearGradient(0,0,0,260);top.addColorStop(0,'#0e0a3a');top.addColorStop(1,'rgba(14,10,58,0)');g.fillStyle='#0e0a3a';g.fillRect(0,-600,W,601);g.fillStyle=top;g.fillRect(0,0,W,260);}
  var s=1+zoom*1.37,fx=SX*(1-s)+s*1290,fy=HZ*(1-s)+700*(s-1)+s*1030;
  if(q>=92)streaks(1290,500,.55*Math.max(0,1-(q-92)/34)+(still?0:.11),40+Math.floor(q/3)%8,true,110);
  if(q<50){g.save();g.globalAlpha=q<46?.6:.3;g.fillStyle='#0b0524';g.filter='blur('+(8*view.k)+'px)';g.beginPath();g.ellipse(fx,fy,q<30?170:235,q<30?20:26,0,0,7);g.fill();g.restore();}
  if(q<30){hero(fx,fy,s,(1+.007*Math.sin(q/5))*s,0);}
  else if(q<46){                                    // drop into the crouch, then coil
    var u=q<32?.9:q<34?1.04:1-.07*smooth((q-36)/8),shake=q>=40&&!still?(q%4?3:-3):0;
    puffs(fx,fy,.06+(q-30)/55);
    sprite(IMG.crouch,META.crouch,'foot',fx+shake,fy,(1+(1-u)*.7)*s,u*s,0,1);}
  else if(q<52){var i=(q-46)/2,py=[760,610,520][i],sy=[1.42,1.3,1.16][i],sx=[.74,.82,.9][i];
    star(1290,fy,130+i*40,330+i*130,13,[.95,.7,.4][i],i);puffs(fx,fy,.25+i*.16);streaks(1290,py,.8,q,false,70);
    [[300,'#ff2e93',.3],[180,'#2fe0ff',.42],[80,'#ffd23f',.5]].forEach(function(e){leap(1290,py+e[0]*(1-i*.25),sx*.9,sy,0,.82,e[2],tints[e[1]]);});
    leap(1290,py,sx,sy,-7,.86);}
  else{var t=(q-52)/36,e=ease(t),st=Math.max(0,1-(q-52)/10);
    var px=1290+18*Math.sin(Math.PI*Math.min(t,1)),y=580-40*e+40*smooth(t-.6)+(still?0:8*Math.sin((q-52)/11)*Math.min(1,t));
    if(q<76){streaks(px,y+160,.6*(1-(q-52)/24),q,false,60);if(fy<H+40)puffs(fx,fy,.55+(q-52)/55);}
    y-=push*1100;
    leap(px,y,1-.08*st,1+.12*st,-7+10*e+(still?0:1.2*Math.sin(q/13)),.86+.26*e);}
  if(q>=46&&q<72){var p=clamp((q-46)/8);fwoosh(view.portrait?1310:790,view.portrait?880:800,view.portrait?135:200,1+(view.portrait?.3:.75)*Math.pow(1-p,3)-.09*Math.sin(Math.PI*p),Math.min(1,(72-q)/6));}
  if(f>=46&&f<48){g.setTransform(1,0,0,1,0,0);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(0,0,cv.width,cv.height);}
  lines.forEach(function(el,i){el.classList.toggle('on',f>=92+i*14&&!enterAt);});
  go.classList.toggle('on',f>=138&&!enterAt);
  replay.style.visibility=(f>=END&&!enterAt)?'visible':'hidden';
  if(leaving>=1&&!issue.classList.contains('on')){showIssue();}
  requestAnimationFrame(frame);
}

// exam dates as in the planner (app.js)
var EXAMS=[['SURGERY','2026-12-26','OSCE 27 – 28 Dec'],['CHILD HEALTH','2027-01-02','OSCE 3 – 4 Jan'],['MEDICINE','2027-01-09','OSCE 10 – 11 Jan'],['WOMEN’S HEALTH','2027-01-16','OSCE 17 – 18 Jan']];
function showIssue(){
  var now=new Date(),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()),n=0;
  var cards=document.getElementById('cards');cards.textContent='';
  EXAMS.forEach(function(x){
    var p=x[1].split('-').map(Number),days=Math.round((Date.UTC(p[0],p[1]-1,p[2])-today)/864e5);
    var el=document.createElement('article');el.className='card';el.style.animationDelay=(n++*.09)+'s';
    var b=document.createElement('b');b.textContent=x[0];var i=document.createElement('i');i.textContent=days>1?days+' DAYS':days===1?'TOMORROW':days===0?'TODAY':'THEORY DONE';
    var sm=document.createElement('small');sm.textContent='Theory '+new Date(Date.UTC(p[0],p[1]-1,p[2])).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})+' · '+x[2];
    el.append(b,i,sm);cards.appendChild(el);
  });
  issue.classList.add('on');document.getElementById('back').focus();
}
go.addEventListener('click',function(e){e.stopPropagation();if(still){showIssue();enterAt=1;}else enterAt=performance.now();});
function restart(){enterAt=0;issue.classList.remove('on');start=performance.now();}
replay.addEventListener('click',function(e){e.stopPropagation();still=false;restart();});
document.getElementById('back').addEventListener('click',function(e){e.stopPropagation();enterAt=0;issue.classList.remove('on');start=performance.now()-END/FPS*1000;});
cv.addEventListener('click',function(){if((performance.now()-start)/1000*FPS<138)start=performance.now()-138/FPS*1000;});  // tap to skip
})();
