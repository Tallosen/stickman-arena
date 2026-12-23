"use strict";
// The paddock is a presentation-only scene. All choreography is keyed to the
// caller's clock, so replaying a frame never consumes game time or random rolls.
function drawKennelScene(g,{level=0,sky=0,time=0,type='dog',rank=0,action=0,still=false}={}){
 const {ink,box,poly,disc,line,shape}=campWorkshopTools(g);
 const t=still?0:time,a=still?0:action,night=sky===2;
 const gold='#efbb55',cream='#fff0c1',wood='#b67b47',pine='#3c6463';
 const roof=['#ab7648','#b35639','#336965','#2d4359'][level];
 const trim=level===3?gold:'#f3d09a',tau=Math.PI*2;
 function oval(x,y,w,h,fill,edge,width=3){
  g.beginPath();g.ellipse(x,y,w,h,0,0,tau);shape(fill,edge,width);
 }
 function gradient(y,h,c,d){
  const grad=g.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,c);grad.addColorStop(1,d);return grad;
 }
 function paw(x,y,s,color){
  oval(x,y+5*s,11*s,8*s,color);
  for(const k of [-1,1]){oval(x+5*k*s,y-9*s,4*s,5*s,color);oval(x+13*k*s,y-2*s,3.4*s,4.4*s,color);}
 }
 function pineTree(x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  box(-10,-77,20,78,wood);
  for(let i=0;i<3;i++){
   const h=-29-i*47,w=78-i*15;
   poly([-w,h,0,h-106,w,h,26,h-3,0,h+8,-21,h],['#577967','#779564','#99af69'][i],'#465e49',3);
   poly([-w+7,h-5,0,h-102,-11,h-33,-25,h-37],i===2?'#bcc97d':'#94ad70',null);
  }
  g.restore();
 }
 function lantern(x,y){
  line(x,y,x,y+22,ink,4);box(x-12,y+22,24,30,'#ffde84',ink,5);
  box(x-15,y+17,30,8,pine);line(x-9,y+52,x+9,y+52,ink,5);
  disc(x,y+37,8,'#fff6b8',null);disc(x,y+37,34,'#ffd0552b',null);
 }
 function flag(x,y,side){
  line(x,y,x,y+142,ink,6);disc(x,y,6,gold);
  g.save();g.translate(x,y+8);g.scale(side,1);
  const bob=5*Math.sin(t*2.7+side);
  poly([0,0,79,6+bob,60,24+bob,74,45+bob,0,41],'#ab4533',ink,3);
  line(5,35,60,38+bob,gold,4);paw(28,18+bob*.3,.86,cream);g.restore();
 }
 function lodge(){
  // Twin outbuildings and a central timber-framed gable.
  g.save();g.translate(450,269);
  const w=[0,139,220,263][level];
  oval(0,0,w+34,16,'#71452030');
  if(level>1)for(const side of [-1,1]){
   const x=(w-53)*side;
   box(x-58,-131,116,132,'#deb67a',ink,2,4);
   box(x-61,-22,122,22,'#ac9776',ink,3,3);
   box(x-28,-100,56,60,night?'#ffd66c':'#4f6056',ink,6,5);
   line(x,-98,x,-41,wood,5);line(x-28,-72,x+28,-72,wood,5);
   box(x-34,-40,68,9,trim);
   if(level===3){
    flag(x,-245,side);box(x-46,-176,92,55,'#c59b72',ink,2,4);
    for(const dx of [-28,0,28])box(x+dx-6,-163,12,29,'#5b5146',ink,6);
    poly([x-59,-173,x,-219,x+59,-173],roof,ink,4);
    box(x-63,-180,126,11,gold);
   }
   poly([x-80,-104,x-48,-138,x+46,-138,x+79,-104],roof,ink,4);
   box(x-80,-107,160,9,trim);
  }
  const peak=level===3?-244:-219;
  box(-136,-119,272,118,'#e1b572',ink,3,4);
  for(let j=1;j<5;j++)line(-136,-120+22*j,136,-120+22*j,'#b98553',3);
  poly([-134,-113,0,peak+14,134,-113],'#e1b572',null);
  for(const k of [-1,1]){
   const x=k*118;
   box(x-11,-129,22,129,wood,ink,2,4);
   box(x-17,-27,34,27,level>1?'#aca287':'#8c5a35');
   if(level===2)lantern(k*87,-118);
   if(level===3)lantern(k*164,-110);
   if(level===3){
    poly([x-22,-109,x+22,-109,x+22,-50,x,-33,x-22,-50],'#a94937',gold,4);
    paw(x,-78,.95,cream);
   }
  }
  box(-64,-94,128,100,wood,ink,33,4);
  box(-52,-82,104,89,'#534638',ink,25,4);
  box(-65,-14,130,16,'#cf9d5a',ink,2,4);
  poly([-172,-107,0,peak,172,-107,137,-99,0,peak+42,-137,-99],roof,ink,5);
  for(const k of [-1,1]){
   line(0,peak+6,k*158,-108,trim,6);line(0,peak+39,k*129,-106,'#714831',5);
  }
  const py=peak+79;
  disc(0,py,36,trim,ink,4);disc(0,py,28,roof,ink,3);paw(0,py,1.35,cream);
  g.restore();
 }
 g.save();
 g.lineCap=g.lineJoin='round';
 g.beginPath();g.rect(0,0,900,620);g.clip();
 box(0,0,900,620,gradient(0,285,['#8dcfd7','#e8a277','#273953'][sky],['#fbefc2','#ffeab4','#a3909a'][sky]),null,0);
 const sun=night?788:129;
 disc(sun,81,66,'#ffecac33',null);disc(sun,81,46,night?'#fff5ce':'#ffdf89',null);
 for(let i=0;i<12;i++){
  const x=(i*371+8*t)%1100-100,y=29+(i*59)%108;
  if(night)disc(x,y,2+Math.sin(i+t*2),'#fff3cc',null);
  else {
   g.save();g.globalAlpha*=.48;
   const cloud='#fff6df';
   g.beginPath();g.moveTo(x-54,y+9);g.quadraticCurveTo(x-59,y-10,x-28,y-7);
   g.bezierCurveTo(x-15,y-38,x+15,y-25,x+20,y-12);
   g.quadraticCurveTo(x+52,y-16,x+62,y+8);g.closePath();shape(cloud);
   g.restore();
  }
 }
 for(let i=0;i<8;i++){
  const x=145*i-33,y=76+(53*i)%106;
  poly([x-177,274,x,y,x+170,274],i%2?'#93aba0':'#b9bf98',null);
  poly([x-39,y+(274-y)*.22,x,y,x+39,y+(274-y)*.23,x+8,y+24,x-10,y+35],'#fff4d8b0',null);
 }
 box(0,236,900,400,gradient(236,380,'#adc275','#dcd38b'),null,0);
 for(const [x,s] of [[34,1.13],[149,.67],[775,.62],[866,1.04],[919,1.19]])pineTree(x,268,s);
 if(level===0){pineTree(292,245,.75);pineTree(360,248,.58);pineTree(633,250,.83);}
 for(const y of [228,262])box(-4,y,910,17,'#c7985f',ink,2,3);
 for(let x=14;x<900;x+=109){
  box(x,207,18,90,wood,ink,3,3);line(x+5,213,x+5,280,'#e3ac6f',3);disc(x+9,236,3,ink,null);
 }
 if(level)lodge();
 else {
  box(386,155,128,101,'#bc8954',ink,9,4);
  box(396,164,108,81,'#e0b777');paw(450,206,2.1,ink);
  for(const x of [405,495])for(const y of [174,236])disc(x,y,3,ink,null);
 }
 oval(450,451,486,169,'#a9965a');
 oval(450,444,486,169,gradient(275,320,'#e2bf7e','#f7dda5'));
 oval(450,449,405,132,'#fff0c322','#fff0c399',6);
 oval(450,449,383,120,'#fff3ca22','#cda06188',3);
 for(let i=0;i<48;i++){
  const x=(i*137)%900,y=304+(i*i*31)%294;
  oval(x,y,2+i%4,2,'#94653740');
  if(Math.abs(x-450)>345&&(y>540||y<360)){
   for(const k of [-1,0,1])line(x,y,x+7*k,y-16+6*Math.abs(k),'#798846',3);
  }
 }
 // Starting post with brass rank studs.
 oval(109,481,70,12,'#68432135');
 box(93,331,31,151,wood,ink,3,5);box(82,464,53,22,'#92846a',ink,4,4);
 box(63,330,92,79,level?roof:wood,ink,9,5);paw(109,368,1.82,cream);
 box(61,407,96,35,'#825934',ink,8,4);
 for(let j=0;j<3;j++){
  const sx=79+j*30;
  disc(sx,425,11,j<rank?gold:'#675642',ink,3);
  if(j<rank)line(sx-4,422,sx+2,419,cream,3);
 }
 if(sky){
  g.fillStyle=night?'#19234672':'#ed764218';g.fillRect(0,0,900,620);
  if(night)for(const k of [-1,1]){
   const x=450+k*(level===3?164:87);
   if(level>=2){
    const glow=g.createRadialGradient(x,190,2,x,190,85);
    glow.addColorStop(0,'#ffda82b0');glow.addColorStop(1,'#ffda8200');
    disc(x,190,85,glow,null);
   }
   for(let j=0;j<5;j++){
    const fx=450+k*(190+52*j)+12*Math.cos(t*1.1+j),fy=298+44*Math.sin(j*4+k+t*.81);
    disc(fx,fy,9,'#ffdf7940',null);disc(fx,fy,3,'#ffef9f',null);
   }
  }
 }
 // The same instant drives both contact and the spring under the target.
 const dog=type==='dog',cat=type==='cat',bird=type==='parrot',hen=type==='chicken',mole=type==='mole';
 const clamp=n=>Math.max(0,Math.min(1,n));
 const ease=n=>{const f=clamp(n);return f*f*(3-2*f);};
 const pulse=(from,until)=>Math.sin(Math.PI*clamp((a-from)/(until-from)));
 const dash=ease((a-.19)/.29)-ease((a-.53)/.41),impact=.48;
 const shots=dog?(rank?[.28,impact,.68]:[.28,impact]):[impact],ty=dog?324:380;
 let bend=0,kick=0;
 for(const shot of shots){
  const u=(a-shot)*4;
  if(u>0&&u<1)bend+=Math.sin(u*9)*(1-u)**2*.36;
  if(dog)kick=Math.max(kick,clamp(1-(a-shot+.105)*16)*(a>=shot-.105?1:0));
 }
 oval(742,494,99,16,'#80542d45');
 box(684,466,116,29,'#937050',ink,6,5);
 g.save();g.translate(742,478);g.rotate(bend);
 box(-13,ty-488,26,487-ty,wood,ink,4,4);
 for(let j=0;j<3;j++)line(-18,-29+10*j,18,-34+10*j,'#e1ba7a',6);
 g.translate(0,ty-380);
 disc(6,-95,79,'#a07041',ink,5);
 disc(-4,-98,78,'#e7b45d',ink,5);
 for(let j=0;j<16;j++){
  const u=j*tau/16;
  line(-4+63*Math.cos(u),-98+63*Math.sin(u),-4+74*Math.cos(u+.022),-98+74*Math.sin(u+.022),'#a7783f',3);
 }
 for(let j=0;j<4;j++)disc(-4,-98,59-j*15,j%2?'#bc5038':cream,ink,2.4);
 g.restore();
 const scale=bird?6:hen?5.4:dog?4.95:5.8;
 const jump=cat?63*pulse(.2,.6):bird?92*pulse(.12,.79):hen?35*pulse(.1,.36):0;
 const dive=mole?ease((a-.09)/.16)-ease((a-.35)/.13)+ease((a-.61)/.12)-ease((a-.84)/.14):0;
 const x=390+(dog?-kick*11:hen?0:bird?259*dash:cat?182*dash:205*dash)-pulse(0,.22)*26;
 const y=(bird?438+Math.sin(t*3)*12:hen?468:491)-jump+260*dive;
 const aim=Math.atan2(ty-(y+DOG_CANNON.y*scale),738-(x+DOG_CANNON.x*scale))
  -.26*(1-ease(a/.14)+ease((a-.74)/.26));
 const phase=t*4+(a>0?Math.sin(a*Math.PI)*9:0);
 const p={menuScene:true,menuTime:t,walk:dash,aim:dog?aim:0,gunKick:kick*DOG_CANNON.recoilMs,
  pounce:jump/63,swipeT:a>.39?CAT_SWIPE_MS*clamp((.57-a)/.18):0,swipeSide:1,emergeT:420*clamp((.55-a)/.16)};
 if(type==='boar'&&a>0){
  p.menuScene=false;p.boarRun=pulse(.15,.83);p.boarStride=t*17;
  if(a<.52){p.chargeTarget={x:742,y:480};p.fuse=1500*a;p.x=x;p.y=y;}
 }
 oval(x,493,137-jump*.47,23-jump*.08,'#65401b38');
 if(mole&&dive>0)oval(x,488,130*dive,19,'#785332');
 const hasSketch=Object.hasOwn(g,'vackyStableSketch'),sketch=g.vackyStableSketch;
 g.vackyStableSketch=true;
 g.save();
 if(mole){g.beginPath();g.rect(0,0,900,500);g.clip();}
 g.translate(x,y);
 g.scale(scale,scale*(1+.012*Math.sin(3*t)-pulse(0,.21)*.1));
 drawPet(g,0,0,type,1+rank,1,phase,p);
 g.restore();
 if(mole&&dive>0)for(let j=0;j<8;j++){
  oval(x+32*j-112,496-Math.sin(j*8+a*30)*13*dive,20*dive,14*dive,'#ac7946',ink,2);
 }
 if(hen){
  const f=pulse(.12,.82),cx=495+172*f,cy=503-98*pulse(.32,.68);
  oval(cx,516,46,9,'#69411b33');g.save();g.translate(cx,cy);g.scale(4,4);
  drawChick(g,{x:0,y:0,kind:'yellow',phase:t*(a?12:2),face:a>.55&&a<.84?-1:1});g.restore();
 }
 if(hasSketch)g.vackyStableSketch=sketch;else delete g.vackyStableSketch;
 if(bird&&a>.31&&a<impact){
  const f=(a-.31)/(impact-.31);
  disc(534+204*f,335+45*f*f,14,pine,ink,4);
  disc(530+204*f,331+45*f*f,4,cream,null);
 }
 for(const shot of shots){
  if(dog&&a>shot-.105&&a<shot){
   const f=(a-shot+.105)/.105;
   const mx=x+scale*(DOG_CANNON.x+DOG_CANNON.length*Math.cos(aim));
   const my=y+scale*(DOG_CANNON.y+DOG_CANNON.length*Math.sin(aim));
   const bx=mx+(738-mx)*f,by=my+(ty-my)*f;
   line(bx-46,by-46*Math.tan(aim),bx,by,'#fff6b8',8);disc(bx,by,7,gold,ink,3);
  }
  const u=(a-shot)/.19;
  if(u>0&&u<1){
   g.save();g.translate(722,ty-3);
   for(let j=0;j<10;j++){
    g.rotate(tau/10);
    const r=24+u*(j%2?124:89);
    line(r,0,r+38*(1-u),0,ink,11*(1-u));
    line(r,0,r+38*(1-u),0,j%2?gold:cream,7*(1-u));
   }
   g.restore();
  }
 }
 g.restore();
}
