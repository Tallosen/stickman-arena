"use strict";
// Draw on the same 900 × 620 paper stage as the main camp.
function drawHarbourScene(g,levels,sky=0,time=0,phase='idle',distance=.62){
 const {yard,beacon,market}=levels;
 const tools=campWorkshopTools(g),{ink,shape,box,poly,line,disc}=tools;
 const night=sky===2,dusk=sky===1,t=time;
 const gold='#e6ac52',cream='#ffe4a0',teal='#30636a';
 const [top,horizon,hills,shore,far,near,foam]=[
  ['#abd6d6','#fff0c8','#a7bcb1','#668e83','#5c9da0','#a2d9c8','#effde1'],
  ['#837fac','#ffd29b','#c18479','#865e62','#8b7182','#e1b395','#ffe2b7'],
  ['#202949','#716d91','#484e73','#2f3c58','#233e59','#497a86','#9ed6cd']
 ][sky];
 function oval(x,y,rx,ry,c){
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);shape(c);
 }
 function glow(x,y,r,light='#ffde75b0'){
  const gradient=g.createRadialGradient(x,y,0,x,y,r);gradient.addColorStop(0,light);gradient.addColorStop(1,'#ffb83500');
  g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function fade(top,bottom,y,end){
  const gradient=g.createLinearGradient(0,y,0,end);gradient.addColorStop(0,top);gradient.addColorStop(1,bottom);
  g.fillStyle=gradient;g.fillRect(0,y,900,end-y);
 }
 function wave(x,y,w,c){
  g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x,y+5,x+w,y);g.strokeStyle=c;g.lineWidth=2.5;g.stroke();
 }
 function lantern(x,y){
  box(x-8,y-11,16,24,night?'#ffd36b':'#e59637',ink,4,2.4);
  box(x-5,y-7,10,14,'#fff2b0',null,2);line(x-9,y-12,x+9,y-12,ink,4);
  if(sky)glow(x,y,42);
 }
 function pennant(x,y,color){
  const breeze=Math.sin(3*t+x)*3;
  line(x,y,x,y+34,ink,4);disc(x,y,4,gold);
  g.beginPath();g.moveTo(x,y+5);g.bezierCurveTo(x+13,y+1,x+26,y+12+breeze,x+43,y+5+breeze);
  g.lineTo(x+34,y+15+breeze);g.lineTo(x+42,y+24+breeze);
  g.bezierCurveTo(x+26,y+28+breeze,x+15,y+17,x,y+23);g.closePath();shape(color,ink,2.2);
  poly([x+11,y+9,x+16,y+14,x+11,y+19,x+6,y+14],cream,null);
 }
 g.save();g.lineCap='round';g.lineJoin='round';
 // Reuse the silhouette to stop the light from sweeping across the paper.
 function shoreClip(){
  g.beginPath();g.moveTo(31,332);g.bezierCurveTo(10,125,236,23,448,22);
  g.bezierCurveTo(716,20,871,150,870,321);g.bezierCurveTo(867,465,728,559,449,568);
  g.bezierCurveTo(202,574,46,489,31,332);g.clip();
 }
 g.save();shoreClip();
 fade(top,horizon,15,277);
 const sunX=night?584:dusk?263:306,sunY=night?83:dusk?180:111;
 if(night){
  for(let i=0;i<60;i++){
   const x=40+(i*137+i*i*9)%819,y=31+(i*81+i*i*3)%211;
   g.globalAlpha=.72+.25*Math.sin(t*1.6+i);
   disc(x,y,i%6?1.6:2.6,'#fff1c7',null);
  }
  g.globalAlpha=1;
 }
 glow(sunX,sunY,sky===1?138:98,night?'#e1ddff59':'#ffe66bbe');
 disc(sunX,sunY,dusk?43:32,night?'#fff5cd':dusk?'#ffeb9e':'#ffdd82',null);
 if(night)disc(sunX+12,sunY-8,30,'#373d60',null);
 for(let i=0;i<4;i++){
  const x=107+199*i+Math.sin(.36*t+i)*18,y=[172,144,122,166][i];
  const c=night?'#d8d1ff20':'#fffad074';
  oval(x,y,54,6,c);oval(x-12,y-6,29,9,c);
 }
 poly([0,151,117,185,158,231,236,204,290,243,373,174,494,252,569,173,653,211,708,169,868,226,900,302,0,304],hills,null);
 poly([313,224,373,174,403,193,375,185,368,201,363,192],night?'#666583':dusk?'#ffcd98':'#e2ebcc',null);
 poly([532,212,569,173,607,190,576,186,571,196,560,190],night?'#666583':dusk?'#ffcd98':'#e2ebcc',null);
 poly([0,185,91,212,159,260,256,269,342,274,490,267,612,244,680,246,797,204,900,195,900,285,0,285],shore,null);
 for(let i=0;i<2;i++){
  g.save();if(i){g.translate(860,0);g.scale(-1,1);}
  for(let j=0;j<7;j++){
   const x=53+j*15,h=25+(j*19)%28,y=209+j*9;
   poly([x-11,y+9,x,y-h,x+13,y+9],shore,null);
  }
  g.restore();
 }
 for(let i=0;i<3;i++){
  const x=536+i*49+Math.sin(t*.7+i)*16,y=145-(i%2)*33+Math.sin(t*1.35+i)*6,h=7+Math.sin(4*t+i)*3;
  g.beginPath();g.moveTo(x-13,y-h);g.quadraticCurveTo(x-3,y-h+1,x,y);g.quadraticCurveTo(x+3,y-h-1,x+12,y-h+2);
  g.lineWidth=3;g.strokeStyle=night?'#d6c6ab':'#556760';g.stroke();
 }
 fade(far,near,274,575);
 line(12,276,872,276,foam,2);
 for(let i=0;i<55;i++){
  const y=281+i*83%275,x=32+i*143%831+Math.sin(t*1.35+i)*7;
  wave(x,y,9+i*7%25,i%3?'#ffffff56':'#16434b30');
 }
 for(let i=0;i<14;i++){
  const x=sunX+Math.cos(i*3+t)*15,y=281+i*8,w=13+10*Math.sin(i+t);
  line(x-w,y,x+w,y,night?'#ffefb37a':'#ffe397ad',3);
 }
 g.restore();
 function pier(x,y,w,depth){
  oval(x+w/2,y+depth+20,w*.49,16,'#3b342942');
  for(const px of [x+14,x+w-26])box(px,y+3,14,depth+30,'#876347');
  poly([x+12,y,x+w-12,y,x+w,y+depth,x,y+depth],night?'#a48160':'#d9aa6d');
  for(let i=1;i<5;i++){
   const inset=12-2.4*i,yy=y+i*depth*.2;
   line(x+inset,yy,x+w-inset,yy,'#886345',2);
   line(x+inset+5,yy+3,x+w-inset-4,yy+3,night?'#c19c72':'#ebbf7a',2);
   for(const px of [x+inset+9,x+w-inset-9])disc(px,yy-3,1.35,'#684a30',null);
  }
  box(x-1,y+depth,w+2,13,'#9b7049');
  for(const px of [x+9,x+w-9]){
   box(px-7,y+depth-10,14,32,'#ae8050');
   line(px-7,y+depth-4,px+7,y+depth-4,cream,3);
  }
 }
 function crate(x,y,s){
  box(x,y,s,s,'#af7644');box(x+5,y+5,s-10,s-10,'#dca661');
  line(x+5,y+s-5,x+s-5,y+5,ink,7);line(x+5,y+s-5,x+s-5,y+5,'#e7bf80',3.5);
 }
 // Rocks hold the light above the working harbour.
 oval(451,333,118,16,'#2333424a');
 poly([341,324,374,284,390,263,438,257,534,272,557,318,536,328,415,337],'#918573');
 poly([343,324,376,284,389,267,423,283,409,313,383,325],'#ccb593',null);
 poly([383,274,398,257,466,250,522,258,536,279,492,289,414,287],night?'#789188':'#a3b87c');
 poly([465,288,492,290,536,282,553,315,543,310,534,295,493,297,472,316],'#6c6258',null);
 poly([385,318,419,288,434,288,408,316,407,326,389,328],'#b29b7a',null);
 for(let i=0;i<6;i++)line(439-i*4,291+i*6,467-i*4,291+i*6,i%2?'#e7cf9f':'#585044',4);
 for(const [x,y,r] of [[350,314,16],[327,321,11],[540,319,19],[562,321,10]]){
  poly([x-r,y+r*.5,x-r*.7,y-r*.56,x+r*.23,y-r,x+r,y,x+r*.78,y+r*.55],night?'#696775':'#afa58b',ink,2);
  line(x-r*.44,y-r*.5,x+r*.14,y-r*.8,'#efd59c',2);
 }
 wave(440,339,94,foam);wave(412,348,57,foam);
 wave(349+Math.sin(t)*3,328,28,foam);wave(553+Math.cos(t)*3,332,24,foam);
 function signalFire(x,y){
  const lean=Math.sin(3*t)*4;
  for(let i=0;i<3;i++){
   const h=[40,64,32][i]+Math.sin(3.2*t+i*2)*6,px=x-15+i*15;
   g.beginPath();g.moveTo(px-13,y);g.bezierCurveTo(px-14,y-h*.7,px+5,y-h*.4,px+lean,y-h);
   g.bezierCurveTo(px+9,y-h*.5,px+16+lean,y-h*.35,px+10,y);g.closePath();shape(i===1?'#ff9b37':'#dd672a');
  }
  poly([x-15,y,x-5,y-17,x+5+lean,y-36,x+15,y],'#fff4a8',null);
  glow(x,y-20,61+5*Math.sin(t*5));
  poly([x-30,y,x+30,y,x+20,y+19,x-20,y+19],'#805539');box(x-32,y-1,64,7,'#c59052');
 }
 if(beacon===0)signalFire(449,245);
 else if(beacon===1){
  for(const side of [-1,1]){
   for(const [x,y,xx,yy] of [[450+side*39,265,450-side*35,180],[450+side*45,268,450+side*34,171]]){
    line(x,y,xx,yy,ink,16);line(x,y,xx,yy,'#bc8850',10);
   }
  }
  box(390,168,120,16,'#a6733c');box(387,162,126,9,'#e5bf7d');
  signalFire(450,144);line(395,169,395,93,ink,5);pennant(395,80,teal);
  for(const side of [-1,1])lantern(450+side*53,191);
 }else{
  const royal=beacon===3;
  const trim=royal?gold:'#a95b43',roof=royal?teal:'#bd5740';
  const sill=royal?131:171,focus=sill-29;
  // The lens turns around a vertical axle. Its beam falls away beyond the water.
  const sweep=Math.sin(t*.92+.45);
  if(Math.abs(sweep)>.03){
   g.save();shoreClip();g.translate(450,focus);g.scale(sweep,1);
   const beam=g.createLinearGradient(0,0,350,0);
   beam.addColorStop(0,night?'#ffe6a5ca':'#fff3b880');beam.addColorStop(1,'#ffef9a00');
   poly([0,-11,335,-61,335,116,0,10],beam,null);g.restore();
  }
  const stone=night?'#beb7a1':'#fff0c8';
  poly([393,270,408,sill,492,sill,507,270],stone);
  g.save();g.clip();
  if(!royal){
   poly([384,169,517,189,515,216,382,196],roof,null);
   poly([384,223,517,243,515,270,382,250],roof,null);
  }else{
   for(let i=0;i<4;i++)line(392,sill+14+i*27,515,sill+14+i*27,'#b59262');
   poly([417,sill,483,sill,477,191,450,210,423,191],teal);
   poly([450,151,459,164,472,167,459,172,450,189,442,172,428,167,442,164],cream,null);
   disc(450,168,5,gold);
  }
  poly([470,sill,503,sill,515,269,478,269],'#5c412c49',null);
  g.restore();
  box(388,258,124,15,'#997653');line(390,259,510,259,cream,3);
  box(433,royal?215:220,34,48,'#654830',ink,15);
  box(438,royal?220:225,24,44,'#987450',ink,11);
  if(!royal)tools.windowLight(450,sill+13,t);
  for(const side of [-1,1]){
   if(royal){
    const x=450+side*55;
    tools.masonry(x-16,181,32,270,4);
    poly([x-22,184,x,137,x+22,184],teal);disc(x,142,5,gold);box(x-21,180,42,9,gold);
    tools.windowLight(x,203,t);
   }else lantern(450+side*35,241);
  }
  box(402,sill-57,96,60,'#4e4b46');
  box(409,sill-52,82,45,night?'#ffb747':'#e7a95c',null);
  for(const x of [424,476])line(x,sill-53,x,sill-4,ink,5);
  disc(450,focus,18,'#fff2ad',gold,3);
  disc(449+sweep*7,focus,10,'#fffce2',null);
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=450+side*(42+10*i);line(x,sill,x,sill-24,ink,3);
  }
  for(const side of [-1,1])line(450+side*39,sill-24,450+side*64,sill-24,ink,4);
  box(383,sill-4,134,13,trim);line(386,sill-1,514,sill-1,cream,2);
  poly([391,sill-56,450,sill-101,509,sill-56],roof);
  poly([450,sill-99,469,sill-58,501,sill-58],'#3326303d',null);
  for(const s of [-1,1])line(450,sill-98,450+24*s,sill-58,royal?gold:'#e99169',3);
  box(389,sill-61,122,10,trim);disc(450,sill-99,5,gold);
  if(royal){
   poly([440,39,433,16,445,23,450,9,457,23,468,16,460,39],gold);
   box(438,36,24,6,cream);
  }
  glow(450,focus,night?100:67,night?'#ffe492e0':'#ffe99b88');
  for(let i=0;i<5;i++)line(422-i+Math.sin(t*3+i)*8,342+i*7,461-4*i,342+i*7,'#ffdf84aa',4-i*.45);
 }
 function barrel(x,y){
  poly([x-17,y,x-21,y-20,x-17,y-47,x+17,y-47,x+21,y-20,x+17,y],'#b78147');
  for(const z of [-8,6])line(x+z,y-43,x+z,y-4,'#e1aa6a');
  for(const z of [-36,-11])box(x-20,y+z,40,6,'#88948a',ink,2,2);
  oval(x,y-47,17,5,'#e7bd77');g.strokeStyle=ink;g.lineWidth=2;g.stroke();
 }
 function canopy(x,y,width,c,height){
  const n=7,sw=width/n;
  for(let i=0;i<n;i++){
   const left=x+i*sw,inner=x+22+i*(width-44)/n,right=inner+(width-44)/n;
   poly([inner,y,right,y,left+sw,y+height,left,y+height],i%2?'#f8e2ad':c,ink,1.8);
   g.beginPath();g.moveTo(left,y+height);g.lineTo(left+sw,y+height);g.lineTo(left+sw,y+height+6);
   g.quadraticCurveTo(left+sw*.5,y+height+28,left,y+height+6);g.closePath();shape(i%2?'#dfb983':c,ink,2);
  }
  box(x+15,y-4,width-30,9,'#c38d4c');
 }
 pier(603,354,246,55);
 if(!market){
  barrel(779,387);barrel(638,393);
  crate(706,329,60);crate(661,348,49);crate(703,291,39);
  line(666,344,666,241,ink,6);pennant(666,233,'#b9603b');
 }else{
  const grand=market===3;
  const roof=market===1?231:market===2?217:205;
  if(market>=2){
   box(634,roof,182,163,'#cb9d68');
   for(let i=0;i<8;i++)line(640+i*23,roof,640+i*23,372,'#a27a53');
   box(653,roof+37,142,99,'#6b5545');
   if(grand){
    box(616,148,212,80,'#ebc98e');
    for(const x of [638,804]){
     box(x-12,166,24,44,'#704936',ink,10);
     tools.windowLight(x,174,t);box(x-16,203,32,8,gold);
    }
    poly([592,160,642,104,803,104,851,160],teal);
    for(let i=0;i<8;i++)line(650+i*21,108,611+i*31,155,'#79a69b',3);
    box(594,155,255,11,gold);
    poly([651,160,722,91,790,160],'#995935');
    line(649,156,721,87,gold,7);line(721,87,791,156,gold,7);
    pennant(721,62,'#be4d32');
    disc(721,153,37,'#eabc62',ink,3);disc(721,153,30,teal);
    // Merchant guild crest, an anchor with its stock and curved arms.
    disc(721,137,6,teal,cream,4);line(721,143,721,175,cream,4);
    line(708,148,734,148,cream,4);
    g.beginPath();g.moveTo(701,155);g.quadraticCurveTo(721,191,741,155);
    g.strokeStyle=cream;g.lineWidth=4;g.stroke();
    for(const s of [-1,1])poly([721+20*s,153,721+10*s,158,721+22*s,165],cream,null);
   }else{
    poly([617,233,680,169,770,169,835,233],'#b46c3b');
    box(666,163,116,12,'#dc9f4b');
    pennant(694,129,'#ca5230');
    for(const x of [681,721,761])tools.windowLight(x,183,t);
   }
  }
  for(const x of [627,803])tools.post(x,roof+5,388);
  if(market===1)pennant(646,197,'#43837c');
  if(grand)for(const x of [608,834]){
   tools.masonry(x-11,169,22,386,8);
   box(x-14,366,28,21,gold);box(x-14,168,28,12,gold);
  }
  const counter=grand?342:356;
  // The fishmonger looks up from sorting the crates.
  const nod=Math.sin(t*1.7);
  g.save();g.translate(722,grand?291:market===1?305:298);
  line(0,9,0,48,'#493827',6);
  poly([-12,24,0,16,12,24,16,51,-16,51],grand?'#40615d':'#8c6240');
  for(const s of [-1,1]){
   line(s*5,22,s*19,28,'#453a2e',4);
   line(s*19,28,s*27,18+s*nod*4,'#453a2e',4);
   disc(s*27,18+s*nod*4,4,'#ffd9a1',ink,2);
  }
  g.translate(0,nod*2);g.rotate(nod*.045);
  disc(0,0,16,'#f8deb4',ink,3);
  for(const x of [-7,3])disc(x,0,2.4,'#523722',null);
  poly([-14,-10,-11,-20,7,-24,16,-18,14,-10],teal);
  box(-19,-13,36,7,gold,ink,3,2);
  g.restore();
  box(645,counter,153,390-counter,market===1?'#c79351':grand?teal:'#97523a');
  for(let i=0;i<3;i++){
   const x=670+i*51,c=['#d7582d','#b7c45d','#f6bc4d'][i];
   for(let j=0;j<3;j++)disc(x+12*j-12,counter-7,9,c,ink,1.7);
   for(let j=0;j<2;j++)disc(x+11*j-5,counter-17,8,c,ink,1.6);
   poly([x-24,counter-7,x+24,counter-7,x+18,counter+7,x-18,counter+7],'#ae7a42');
   if(grand)poly([x,counter+17,x+10,counter+29,x,counter+41,x-10,counter+29],gold);
  }
  box(638,counter+4,166,10,grand?gold:'#ecc78b');
  for(const x of [644,799]){
   line(x,roof+35,x,roof+66,ink,2.4);lantern(x,roof+78);
  }
  if(market===1)canopy(608,roof,228,'#c76140',31);
  else canopy(593,roof,257,grand?'#c25132':'#42817a',43);
  if(market>=2){barrel(607,396);barrel(834,390);}
 }
 // Move the entire hull, rigging, reflection and bow spray away from the pier together.
 g.save();
 if(phase==='sailing'){
  const scale=1-distance*(yard?.43:.32);
  const cx=184+distance*(41+4*Math.sin(time*.7)),cy=389-83*distance;
  for(let i=0;i<15;i++){
   const u=(i/15+time*.37)%1;
   const x=cx-scale*(yard?62:37)-u*94*distance;
   const y=cy+u*distance*56+Math.sin(time*3+i*7)*4;
   g.globalAlpha=.72*(1-u)*distance;
   wave(x,y,4+u*12,foam);
  }
  g.globalAlpha=1;
  g.translate(cx,cy);g.scale(scale,scale);g.translate(-184,-389);
 }
 drawHarbourShip(g,yard,sky,time,phase);
 g.restore();
 // Join the landing to both sides. Show more equipment as the dry dock grows.
 poly([529,452,642,379,681,390,575,479],night?'#9c7951':'#ca9a5d');
 for(let i=1;i<7;i++){
  const u=i/7;
  line(529+113*u,452-73*u,575+106*u,479-89*u,'#886341');
 }
 box(250,451,113,36,'#cf9b66');line(254,470,350,470,'#8e603b');
 pier(88,441,215,41);
 if(!yard){
  crate(182,427,43);
  for(const x of [136,261]){
   box(x-6,423,12,42,'#90603b');box(x-10,427,20,7,'#e3bf89');
  }
 }else{
  barrel(127,472);crate(243,430,39);
  box(149,444,94,12,'#8c5634');
  for(const x of [156,220])box(x,454,11,21,'#b4844d');
  if(yard===1){
   box(171,422,51,21,'#edae5d');line(171,431,222,431,ink,3);box(182,411,26,10,'#b08557');
  }else{
   const crane=yard===3;
   box(168,426,75,20,crane?teal:'#aa663d');
   box(173,415,58,14,'#885739');
   box(186,389,34,40,'#9b7955');
   for(const x of [192,214])line(x,397,x,417,'#e6b66d',4);
   if(crane){
    line(199,415,269,406,ink,15);line(199,415,269,406,'#e5a84c',9);
    line(199,419,290,362,ink,18);line(199,419,290,362,'#b57240',11);
    line(290,362,269,406,ink,3);
    line(289,363,289,396,ink,3);
    disc(290,362,10,gold);disc(290,362,5,ink);
    const swing=Math.sin(t*2)*4;
    g.beginPath();g.moveTo(289,396);g.quadraticCurveTo(300+swing,418,282+swing,411);
    g.lineWidth=5;g.strokeStyle=ink;g.stroke();
   }
   disc(203,405,21,crane?teal:'#70482e',ink,3);
   for(let i=0;i<6;i++)line(203,405,203+26*Math.cos(i*Math.PI/3+t*.3),405+26*Math.sin(i*Math.PI/3+t*.3),gold,5);
   disc(203,405,7,gold);
  }
 }
 pier(305,430,292,93);
 for(const x of [322,571]){
  box(x-6,397,12,71,'#885a3b');
  box(x-10,411,20,12,'#ddb373');
  if(yard>1||market>1)lantern(x,395);
 }
 // A ring buoy stays strapped to the pier just above the waterline.
 g.save();g.translate(357,490);g.rotate(-.16);
 for(const [w,c] of [[15,ink],[10,'#f8eaca']]){
  g.beginPath();g.arc(0,0,20,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=w;g.stroke();
 }
 g.lineCap='butt';g.strokeStyle='#c95439';g.lineWidth=10;
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.arc(0,0,20,-.41,.41);g.stroke();}
 g.restore();
 if(typeof drawHero==='function'&&typeof menuLegRig==='function'){
  const breath=Math.sin(t*1.55),look=Math.sin(t*.68);
  const yaw=-.35+.24*look;
  const hero={yaw,headYaw:yaw+.31*look,headTilt:.046*breath,turn:1,hip:-36,neck:-60+.4*breath,
   head:[look,-75+.5*breath],lf:[6,0],lb:[-6,0],lean:0,activity:'stand',phase:t*.6};
  const legs=menuLegRig(hero,yaw);
  for(const [suffix,leg,sign] of [['f',legs[0],1],['b',legs[1],-1]]){
   hero['l'+suffix]=leg.end;hero['k'+suffix]=leg.joint;hero['h'+suffix]=leg.root;
   const shoulder=hero['s'+suffix]=[sign*8,hero.neck+4];
   const arm=menuLimb(shoulder,[sign*15,-33+.5*breath],12,13,sign);
   hero['a'+suffix]=arm.end;hero['e'+suffix]=arm.joint;
  }
  hero.legDepthF=legs[0].depth;hero.legDepthB=legs[1].depth;
  const gear={...MENU_HERO_GEAR,_campStyle:typeof campProfile==='undefined'?'classic':campProfile.style};
  oval(445,503,47,10,'#482d1d46');drawHero(g,445,499,1,t*.6,gear,1.5,0,0,hero,1);
 }
 if(typeof drawPet==='function'){
  oval(538,503,35,7,'#482d1d46');
  g.save();g.translate(539,501);g.scale(1.48,1.48);
  drawPet(g,0,0,'dog',1,-1,0,{state:'up',menuTime:t,menuScene:true,menuHappy:phase==='ready'?.8:0});g.restore();
 }
 if(typeof drawCatchFish==='function'){
  const spot=campProfile.harbour.claimed.at(-1)??0;
  const u=(t+.8)%6.4,x=671+23*Math.sin(t*.9);
  const arc=Math.min(1,u/1.6),height=Math.sin(arc*Math.PI);
  g.save();shoreClip();oval(x,487,47,7,'#102b4055');
  g.save();g.translate(x,493-height*36);g.rotate(-.43*Math.sin(arc*Math.PI*2));
  g.globalAlpha=.47+.53*height;
  drawCatchFish(g,spot*3,0,0,80,t,1);g.restore();
  for(let i=0;i<5;i++){
   const k=(i-2)*15;
   if(u<1.6)disc(x+k*1.35,486-height*(10+Math.abs(k)*.76),3,'#ecffffbf',null);
  }
  wave(x-18,489,24,'#c7f5ea');wave(x+21,494,19,'#c7f5ea');
  g.restore();
 }
 if(typeof drawHarbourCrew==='function')drawHarbourCrew(g,time,levels,phase);
 g.restore();
}
