"use strict";
// The panorama is bounded by the same irregular clearing as the original camp.
const CAMP_HORIZONS=[
 ['#c5dcd5','#f8eaca','#cdc6a4','#98a784','#f7da8d'],
 ['#aa8492','#ffc473','#b67660','#865849','#fff3ae'],
 ['#242c51','#676b92','#4d5574','#333e59','#fff1c1']
];
function drawCampLandscape(g,r,time){
 const sky=r.sky||0,[top,bottom,ridge,pines,sun]=CAMP_HORIZONS[sky];
 g.save();g.beginPath();g.moveTo(32,316);
 g.bezierCurveTo(22,107,225,38,371,30);g.bezierCurveTo(569,3,871,75,868,316);
 g.quadraticCurveTo(835,394,718,431);g.lineTo(163,431);g.quadraticCurveTo(54,408,32,316);g.clip();
 const bg=g.createLinearGradient(0,20,0,320);bg.addColorStop(0,top);bg.addColorStop(.82,bottom);bg.addColorStop(1,ridge);
 g.fillStyle=bg;g.fillRect(22,10,856,430);
 const x=sky===1?138:sky===2?612:673,y=sky===1?124:sky===2?78:91;
 g.fillStyle=sun;g.beginPath();g.arc(x,y,sky===2?27:39,0,7);g.fill();
 if(sky===2){
  g.fillStyle='#41476a';g.beginPath();g.arc(x+12,y-7,23,0,7);g.fill();
  for(let i=0;i<54;i++){
   const sx=64+(i*137)%774,sy=28+(i*73)%220;
   g.fillStyle=i%3?'#fff5cd':'#afbfe2';g.globalAlpha=.72+.23*Math.sin(time*1.6+i);
   g.beginPath();g.arc(sx,sy,i%7?1.4:2.4,0,7);g.fill();
  }
 }else{
  g.globalAlpha=.51;g.fillStyle=sky?'#ffdab1':'#fff9e6';
  for(let i=0;i<4;i++){
   const cx=128+192*i+Math.sin(time*.14+i)*12,cy=[131,95,64,140][i];
   g.beginPath();g.ellipse(cx,cy,57,6,0,0,7);g.ellipse(cx+10,cy-5,25,11,0,0,7);g.fill();
  }
 }
 g.globalAlpha=.68;g.fillStyle=ridge;g.beginPath();g.moveTo(28,320);
 for(const [a,b] of [[22,216],[105,153],[171,195],[245,119],[315,207],[391,167],[489,213],[577,122],[697,217],[796,166],[880,236]])g.lineTo(a,b);
 g.lineTo(880,383);g.lineTo(22,383);g.fill();
 g.globalAlpha=.8;g.fillStyle=pines;
 for(let i=0;i<21;i++){
  const cx=33+i*42,h=44+(i*29)%58,cy=302+32*Math.sin(i*.65);
  g.beginPath();g.moveTo(cx-30,cy);g.lineTo(cx-9,cy-h*.44);g.lineTo(cx-19,cy-h*.39);g.lineTo(cx,cy-h);
  g.lineTo(cx+19,cy-h*.39);g.lineTo(cx+10,cy-h*.44);g.lineTo(cx+31,cy);g.fill();
 }
 g.globalAlpha=1;
 g.restore();
}
function drawCampTriumph(g,time,sky){
 g.save();
 for(const [x,y,delay] of [[88,106,.23],[756,41,.63],[541,170,.82],[355,166,.4]]){
  const t=(time*.42+delay)%1;
  if(t>.72)continue;
  const small=y>140,size=small?12:37;
  const f=t/.72;g.globalAlpha=Math.min(1,f*9,2-2*f);
  for(let i=0;i<9;i++){
   const a=6.283*i/9+delay,dx=Math.cos(a),dy=Math.sin(a);
   const d=(.3+f)*size,tail=d-size*(.38-f*.3),fall=f*f*size*.5;
   g.strokeStyle=sky===2||small?'#fff0a7':'#ce742a';g.lineWidth=small?1.8:3;
   sline(g,x+dx*tail,y+dy*tail+fall,x+dx*d,y+dy*d+fall);
   g.fillStyle=sky===2||small?'#fff9db':'#efa535';g.beginPath();g.arc(x+dx*d,y+dy*d+fall,small?1.4:2.6,0,7);g.fill();
  }
 }
 g.restore();
}
function drawCampSeat(g,r){
 const top=r.buildings.keep===3,tone=r.complete?'#795477':r.shotgun?'#4b8788':'#456e65';
 const ink='#604930',brass='#e6b95d';
 g.save();g.fillStyle='#77502136';g.beginPath();g.ellipse(450,432,75,13,0,0,7);g.fill();
 const box=(x,y,w,h,fill,k=3)=>{
  g.beginPath();g.roundRect(x,y,w,h,k);g.fillStyle=fill;g.fill();g.lineWidth=2.7;g.strokeStyle=ink;g.stroke();
 };
 if(top){
  spoly(g,[[391,363],[391,304],[450,281],[509,304],[509,363]],brass);
  spoly(g,[[399,359],[399,311],[450,291],[501,311],[501,359]],tone);
  for(const x of [393,507]){
   box(x-6,301,12,100,'#a67b45');box(x-9,300,18,8,brass);
   spoly(g,[[x,280],[x+8,291],[x,301],[x-8,291]],brass);
  }
 }
 box(392,413,116,18,'#ae8b62');box(383,426,134,9,'#d7bb8e');
 box(401,370,98,46,top?'#94633c':'#d6b485');box(410,379,80,30,top?tone:'#b99969');
 box(397,358,106,16,tone,6);
 for(const x of [389,495]){
  box(x,359,16,62,top?'#bc8c49':'#b89b76');box(x-4,350,24,14,top?brass:'#e1c49a');
  box(x-3,409,22,12,top?brass:'#dbc196');
 }
 if(top)spoly(g,[[450,378],[462,393],[450,408],[438,393]],brass);
 g.restore();
}
function drawCampCourtyard(g,r){
 const n=r.built,k=r.buildings.keep;
 g.save();g.lineWidth=1.6;
 // Stone approaches grow in from each occupied wing.
 for(const side of [-1,1]){
  const lv=side<0?r.buildings.armoury:r.buildings.forge;
  for(let i=0;i<lv*2;i++){
   const x=450+side*(223-i*17),y=420+i*14;
   g.fillStyle=(i+lv)%2?'#d9c59e':'#dfceab';g.strokeStyle='#c2ab7e';
   g.beginPath();g.ellipse(x,y,18,6,-side*.14,0,7);g.fill();g.stroke();
  }
 }
 if(k){
  // Flank the quest carpet instead of painting over it.
  for(const sign of [-1,1]){
   const x=450+sign*89;g.strokeStyle='#937650';g.lineWidth=2.3;
   spoly(g,[[x,354],[x+sign*37,354],[x+sign*66,397],[x+sign*23,397]],k>1?'#bc9e74':'#bb8952');
   g.strokeStyle='#ecd7a0';sline(g,x+sign*8,358,x+sign*26,392);
   if(k===3){
    g.strokeStyle='#835e36';g.lineWidth=2;
    spoly(g,[[x+sign*8,366],[x+sign*31,366],[x+sign*49,389],[x+sign*25,389]],r.complete?'#8a647c':'#467672');
    g.fillStyle='#efd384';g.beginPath();g.arc(x+sign*28,376,5,0,7);g.fill();
   }
  }
 }
 if(n>=6){
  g.strokeStyle='#b79860';g.lineWidth=3;g.beginPath();g.moveTo(218,522);g.quadraticCurveTo(449,601,680,524);g.stroke();
  for(let i=0;i<9;i++){
   const f=i/8,x=218+462*f,y=522+158*f*(1-f);
   g.lineWidth=1.8;g.strokeStyle='#795b3b';
   spoly(g,[[x,y-6],[x+6,y],[x,y+6],[x-6,y]],i<n?'#f0bc56':'#bfa37c');
  }
 }
 g.restore();
}
function drawCampVaultTrim(g,level,open){
 g.save();g.lineWidth=2;g.strokeStyle='#705237';g.fillStyle=level===1?'#b07644':'#78472e';
 for(const x of [671,749]){
  g.fillRect(x-1,368,9,38);g.strokeRect(x-1,368,9,38);
  for(const y of [373,400]){g.fillStyle='#f9d38c';g.beginPath();g.arc(x+3,y,2,0,7);g.fill();}
  g.fillStyle=level===1?'#b07644':'#78472e';
 }
 if(level>1){
  g.fillStyle=level===3?'#385761':'#95543c';g.beginPath();g.roundRect(687,366,52,40,4);g.fill();g.stroke();
  spoly(g,[[713,370],[727,384],[713,401],[699,384]],'#f6ca63');
  if(level===3)spoly(g,[[713,376],[720,384],[713,394],[706,384]],'#5bc1ba');
  if(!open){g.strokeStyle='#7d4d2d';g.lineWidth=3;sline(g,666,338,701,338);sline(g,730,338,757,338);}
 }
 g.restore();
}
function drawCampFestivalLights(g,time,r){
 // Lanterns earned in quests hang from the eaves as the skyline grows.
 for(const [x,y] of [[124,230],[276,226],[619,225],[821,222]]){
  g.strokeStyle='#98764b';g.lineWidth=2;sline(g,x,y-18,x,y-8);menuCampLantern(g,x,y,time,x);
 }
 if(!r.buildings.keep){
  g.strokeStyle='#a18a69';g.lineWidth=1.8;g.beginPath();g.moveTo(280,144);g.quadraticCurveTo(450,189,620,144);g.stroke();
  for(const x of [322,378,522,578])menuCampLantern(g,x,174-Math.abs(450-x)*.12,time,x);
 }
}
function drawCampEvening(g,r,time){
 const sky=r.sky;
 if(!sky)return;
 g.save();
 // Fade towards the paper edges. The hero and companions stay in the firelight.
 const haze=g.createRadialGradient(450,325,20,450,325,473);
 haze.addColorStop(0,sky===2?'#19295326':'#ffb04e1a');haze.addColorStop(.8,sky===2?'#24254932':'#e26f391a');haze.addColorStop(1,'#362c5b00');
 g.save();g.translate(0,100);g.scale(1,.70);g.fillStyle=haze;g.fillRect(0,-150,900,930);g.restore();
 for(const [x,y,radius] of [[570,464,121],[450,394,125],[716,221,r.buildings.forge>1?87:35],[210,257,66]]){
  const light=g.createRadialGradient(x,y,1,x,y,radius+4*Math.sin(time*3));
  light.addColorStop(0,'#ffb63552');light.addColorStop(1,'#ffbb4a00');g.fillStyle=light;g.fillRect(x-radius-5,y-radius-5,2*radius+10,2*radius+10);
 }
 if(sky===2){
  for(const [x,y] of [[122,232],[281,230],[617,230],[829,224],[653,190],[776,190]]){
   if(x>620&&r.buildings.forge<2&&!r.clean||x<290&&!r.buildings.armoury&&!r.clean)continue;
   const light=g.createRadialGradient(x,y,1,x,y,36);
   light.addColorStop(0,'#fff09d88');light.addColorStop(.48,'#ffd2674d');light.addColorStop(1,'#ffdf8200');
   g.fillStyle=light;g.fillRect(x-36,y-36,72,72);
  }
 }
 g.restore();
}
