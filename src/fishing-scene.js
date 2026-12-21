"use strict";
function drawFishingTrophy(g,f,t){
 const {box,disc,line,poly}=campWorkshopTools(g);
 const gold=f.level>=2?'#f8cb67':'#dac796',border=f.level>=2?'#81592a':'#6d4c2b';
 g.save();g.translate(587,391);g.lineJoin=g.lineCap='round';
 g.beginPath();g.ellipse(0,42,45,7,0,0,7);g.fillStyle='#77552e38';g.fill();
 for(const x of [-35,35])box(x-4,10,9,33,'#b17f4b');
 box(-54,-30,108,61,gold,border,10,3);
 box(-49,-25,98,51,['#d5bb87','#92b69e','#387078','#263d58'][f.level],border,7,2);
 for(const x of [-44,44])for(const y of [-20,20])disc(x,y,2,gold,border,1);
 if(f.level===3||f.records.every(Boolean)){
  poly([-18,-29,-22,-48,-8,-39,0,-53,8,-39,22,-48,18,-29],'#edb746');
  disc(0,-39,4,'#fff5b0',border);
 }
 drawCatchFish(g,f.trophy,0,0,87);
 if(f.records.every(Boolean)){
  const s=6+Math.sin(t*3)*3;
  line(50-s,-23,50+s,-23,'#fff9c6',3);line(50,-23-s,50,-23+s,'#fff9c6',3);
 }
 g.restore();
}
function drawFishingPier(g,{time:t,sky,route,level,phase,cast,depth,fish,still,launch=1}){
 const {box,disc,line,shape,poly,ink}=campWorkshopTools(g);
 const dusk=sky===1,night=sky===2,brass='#edb85b',cream='#fff0cb',wood='#ae7040';
 const water=['#66bdb5','#2eb9b8','#689cb6','#508dc2'][route];
 const roof=['#835636','#b85738','#276670','#253f57'][level];
 const lit=night?'#ffe386':'#fff2bb';
 function gradient(y,end,startColor,endColor){
  const c=g.createLinearGradient(0,y,0,end);c.addColorStop(0,startColor);c.addColorStop(1,endColor);return c;
 }
 function oval(x,y,w,h,c,edge,width=2){
  g.beginPath();g.ellipse(x,y,w,h,0,0,7);shape(c,edge,width);
 }
 function glow(x,y,r){
  const c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,'#ffec9daf');c.addColorStop(1,'#ffb44d00');
  g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function light(x,y){
  box(x-11,y-16,22,32,'#d59d51',ink,4,3);
  box(x-7,y-12,14,24,lit,null,2);line(x-13,y-17,x+13,y-17,ink,5);
  if(sky)glow(x,y,55);
 }
 function flag(x,y){
  line(x,y,x,y+76,ink,5);disc(x,y,5,brass);
  const a=6*Math.sin(3*t+x);
  poly([x,y+4,x+32,y+9,x+68,y+3+a,x+50,y+22,x+67,y+37+a,x+31,y+40,x,y+34],'#b64f34');
  poly([x+8,y+18,x+20,y+10,x+31,y+21,x+20,y+28],cream,null);
 }
 g.save();g.lineCap='round';g.lineJoin='round';
 g.beginPath();g.rect(0,0,900,620);g.clip();
 g.fillStyle=gradient(0,280,night?'#212747':dusk?'#805978':route===2?'#91b9cc':'#86cce0',night?'#747ba6':dusk?'#ffc784':'#fff4d8');g.fillRect(0,0,900,290);
 const sun=night?674:582,sy=night?81:dusk?180:111;
 if(night)for(let i=0;i<55;i++)disc((i*1297)%900,(i*i*13+11)%230,i%4?1.6:2.7,'#fff8dd',null);
 glow(sun,sy,140);disc(sun,sy,44,night?'#fff5da':'#ffdf89',null);
 if(night)disc(sun+16,sy-12,40,'#313958',null);
 for(let i=0;i<5;i++){
  const x=50+187*i+Math.sin(t*.23+i)*27,y=[117,63,153,95,52][i];
  oval(x,y,63,6,'#fff9e943');oval(x-5,y-7,35,10,'#fff9e943');
 }
 const hill=night?'#444e74':dusk?'#bb7470':route===2?'#7295ae':'#93b7a2';
 const shore=night?'#283954':dusk?'#865463':route===2?'#496d82':'#4a827b';
 poly([0,154,90,116,170,182,244,99,405,232,500,165,621,234,766,118,900,208,900,281,0,281],hill,null);
 if(route===2){
  poly([221,70,369,208,477,79,634,238,758,57,970,223,966,271,20,270],hill,null);
  for(const [x,y] of [[221,70],[477,79],[758,57]])poly([x-51,y+52,x,y,x+68,y+70,x+25,y+42,x+8,y+61,x-23,y+37],night?'#aab5cd':'#fffaf0',null);
 }
 poly([0,193,118,147,262,243,346,218,468,257,617,265,730,229,821,213,908,162,936,298,0,290],shore,null);
 if(route===3){
  for(const [x,y] of [[733,148],[789,111],[846,150]]){
   box(x-22,y,44,91,'#b69579',ink,1,3);
   poly([x-31,y,x,y-46,x+31,y],night?'#253448':'#386172');box(x-6,y+12,12,24,lit);
  }
  box(708,200,163,43,'#cea87d');box(772,197,35,50,ink,ink,15);
 }else if(route===1){
  for(const [x,side] of [[785,-1],[808,1]]){
   const a=x+side*35;
   line(x,252,a,143,'#6f5030',10);
   for(const dx of [-69,-35,12,60])poly([a,145,a+dx*.6,110+dx*.2,a+dx,140+dx*.25,a+dx*.61,135+dx*.2],shore,null);
   disc(a,147,8,wood);
  }
  oval(820,258,128,24,night?'#a5947a':'#eec78d');
 }else{
  for(let i=0;i<9;i++){
   const x=720+i*26,y=244-i*4,h=42+(i*29)%50;
   poly([x-23,y,x,y-h,x+23,y],shore,null);
  }
 }
 for(let i=0;i<3;i++){
  const x=360+64*i+Math.sin(t*.5+i)*19,y=68+Math.sin(t*1.6+i)*7+i%2*34,h=9+Math.sin(4*t+i)*5;
  g.beginPath();g.moveTo(x-17,y-h);g.quadraticCurveTo(x-5,y-h+1,x,y);g.quadraticCurveTo(x+6,y-h,x+16,y-h+1);
  g.lineWidth=3.6;g.strokeStyle=night?cream:'#4a5a58';g.stroke();
 }
 g.fillStyle=gradient(269,620,night?'#405576':dusk?'#edac81':water,night?'#122c45':dusk?'#4b546b':'#1a586b');g.fillRect(0,269,900,354);
 line(0,270,900,270,'#fffbdd99',4);
 for(let i=0;i<21;i++){
  const x=sun+Math.cos(i*13+t)*21,y=277+i*10,w=8+Math.sin(t*1.6+i)*7+i*.84;
  line(x-w,y,x+w,y,night?'#ffe4b058':'#ffdf8690',4);
 }
 for(let i=0;i<69;i++){
  const x=i*571%900+Math.sin(i+t*1.2)*9,y=280+i*137%340;
  line(x-8-i%15,y,x+14+i%19,y,i%3?'#fbffe83f':'#193d5633',2+i%3);
 }
 for(let i=0;i<4;i++){
  const x=80+((t*(16+i*4)+263*i)%1020)-105,y=477+i*37+7*Math.sin(t+i);
  g.save();g.globalAlpha=.22;g.translate(x,y);
  oval(0,0,36,10,'#102e41');poly([-25,0,-51,-13,-48,12],'#102e41',null);g.restore();
 }
 // Moorings and reflections sit under the jetty.
 oval(150,451,316,52,'#172a3963');
 for(const x of [37,201,383]){
  box(x-13,385,26,93,'#75472f');line(x-2,393,x-2,471,'#b78d61',6);
  oval(x,483,37,5,'#c4f6e768');line(x-12,493,x+23,493,'#fdfde366',3);
 }
 for(let i=0;i<9;i++)box(i*49-36,349,49,47,i%2?'#dfb378':'#efc485');
 box(-18,390,436,35,'#b27b46');line(2,397,407,397,'#f3c885',4);
 for(let i=0;i<8;i++)disc(29+i*53,411,4,ink);
 // Evolving fishing lodge and trophy bracket.
 if(level){
  const y=202-35*level;
  box(0,y,218,205+35*level,'#ce9157');
  for(let i=y+12;i<355;i+=22)line(0,i,213,i,'#9b663e',3);
  if(level>1){
   line(35,104,35,140,ink,21);flag(149,Math.max(9,y-109));
   box(21,46,32,93,'#ab6851');box(13,40,47,19,'#794d39');
   for(let i=0;i<3;i++)oval(37+Math.sin(t+i)*10,32-i*22,12+i*4,11,'#ffffff70');
  }
  box(118,y+48,73,345-y-38,roof,ink,8,5);disc(172,307,5,brass);
  box(18,y+47,78,76,'#804732',ink,6,4);box(25,y+53,64,62,lit);
  line(57,y+52,57,y+116,ink,5);line(23,y+84,91,y+84,ink,5);
  poly([-33,y+18,100,y-81,245,y+18],roof,ink,5);
  for(let i=0;i<3;i++)line(40-i*24,y-31+i*19,164+i*24,y-31+i*19,level===3?'#527984':'#f0c98368',4);
  line(-20,y+14,97,y-77,brass,7);line(97,y-77,245,y+14,brass,7);
  box(-10,y+16,253,17,level===3?brass:'#986035');
  if(level===3){
   disc(100,y-19,32,brass,ink,4);disc(100,y-19,26,roof);
   drawCatchFish(g,2,100,y-19,48);
   for(const x of [8,217])light(x,y+48);
  }
  if(level>1){
   box(31,294,103,54,roof);disc(80,316,36,wood,ink,6);
   for(let i=0;i<6;i++)line(80,316,80+40*Math.cos(i*Math.PI/3),316+40*Math.sin(i*Math.PI/3),brass,6);
   disc(80,316,12,roof);
  }
 }else{
  line(35,361,35,205,ink,12);flag(35,155);
  line(35,228,166,224,wood,9);line(142,224,142,250,ink,3);light(142,260);
 }
 for(const x of [46,187]){
  box(x-8,342,17,65,wood);box(x-12,331,25,18,brass);
 }
 if(level<2){
  box(52,296,95,74,'#c99458',ink,6,4);box(59,303,81,60,'#dfa865');line(62,360,138,307,'#704226',9);
  line(62,360,138,307,'#fcd496',5);
 }
 const fighting=phase==='fight',won=phase==='won',casting=phase==='cast';
 const lift=won?.95:fighting?.29+.12*Math.sin(5*t):casting?Math.sin(launch*Math.PI):0;
 const grip=[354,284-lift*19],tip=[530-51*lift,169-47*lift+(fighting?Math.sin(t*8)*7:0)];
 const bend=fighting?46:10;
 const toX=558+cast*238,fx=won?566:fighting?516+(toX-516)*depth+Math.sin(5*t)*17:toX;
 const fy=won?255:420+Math.sin(t*4)*6;
 const throwT=casting?launch:1;
 const bx=tip[0]+(fx-tip[0])*throwT,by=tip[1]+(fy-tip[1])*throwT-109*Math.sin(Math.PI*throwT);
 g.beginPath();g.moveTo(...tip);g.quadraticCurveTo((bx+tip[0])/2+7,by-65*throwT,bx+(won?79:0),by-(won?11:0));g.strokeStyle='#483625';g.lineWidth=2.6;g.stroke();
 if(!won&&throwT>.88){
  for(let i=0;i<3;i++){
   const u=(t*1.3+i/3)%1;
   g.beginPath();g.ellipse(fx,fy+8,19+u*44,6+u*9,0,0,7);
   g.strokeStyle='rgba(236,255,235,'+(1-u)*.74+')';g.lineWidth=3;g.stroke();
  }
 }
 if(fighting||won){
  const size=won?230:150;
  if(fighting){
   line(fx,fy,fx,fy+60,'#d6f7ed8a',2);
   for(let i=0;i<7;i++)disc(fx+Math.sin(t+i)*41,fy+70-(i*11+t*45)%62,2+i%3,'#dafff4a8',null);
  }
  g.save();g.translate(fx,won?fy+20:fy+70);g.rotate(won?-.34+Math.sin(t*2)*.04:Math.sin(t*7)*.09);
  if(fighting){g.globalAlpha=.76;g.scale(-1,1);}
  if(won)glow(0,0,145);
  drawCatchFish(g,fish,0,0,size,t,still?0:1);g.restore();
 }else if(phase!=='lost'){
  line(bx,by-25,bx,by,ink,4);oval(bx,by,10,16,'#fff3d4',ink,3);oval(bx,by-7,9,9,'#e8623e',ink,2);
 }
 // The rod and both wrists share the same grip coordinates.
 const cx=318,cy=374,k=2.19;
 const q={yaw:.92,headYaw:.9,turn:1,hip:-35,neck:-57,head:[2,-72],lf:[16,0],lb:[-14,0],sf:[-5,-54],sb:[6,-54],phase:t};
 const legs=menuLegRig(q,q.yaw);
 for(const [s,i] of [['f',0],['b',1]]){
  const leg=legs[i],off=i?8:-2;
  q['l'+s]=leg.end;q['h'+s]=leg.root;q['k'+s]=leg.joint;
  const arm=menuLimb(q['s'+s],[(grip[0]-cx)/k+off,(grip[1]-cy)/k-off*.88],14,15,-1);
  q['e'+s]=arm.joint;q['a'+s]=arm.end;
 }
 oval(cx,376,65,10,'#311f164d');
 for(const [w,c] of [[10,ink],[5,level>=2?brass:'#c68b51']]){
  g.beginPath();g.moveTo(grip[0]-29,grip[1]+25);g.lineTo(...grip);g.quadraticCurveTo(450,147-bend, ...tip);
  g.lineWidth=w;g.strokeStyle=c;g.stroke();
 }
 disc(grip[0]+14,grip[1]+11,13,brass,ink,4);disc(grip[0]+14,grip[1]+11,6,roof);
 drawHero(g,cx,cy,1,t,{...MENU_HERO_GEAR,_campStyle:campProfile.style},k,0,0,q,1);
 for(let i=0;i<14;i++){
  const x=19+i*12,h=42+36*Math.sin(73*i);
  line(x,635,x-8+Math.sin(t+i)*5,596-h,'#204b4c',8);
  line(x,635,x+22,611-h*.5,'#3b7564',7);
 }
 g.restore();
}
