"use strict";
// Both buildings frame the existing interactive props. Coordinates use the
// 900 × 620 camp plane so that a rack, a trophy or an opening lid stays put.
function campWorkshopTools(g){
 const ink='#604b34';
 function stroke(color,width){if(color){g.strokeStyle=color;g.lineWidth=width;g.stroke();}}
 function shape(color,edge,width){g.fillStyle=color;g.fill();stroke(edge,width);}
 function box(x,y,w,h,fill,edge=ink,r=2,width=2.6){
  g.beginPath();g.roundRect(x,y,w,h,r);shape(fill,edge,width);
 }
 function poly(coords,fill,edge=ink,width=2.6){
  g.beginPath();g.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
  g.closePath();shape(fill,edge,width);
 }
 function line(x,y,x2,y2,c=ink,w=2){
  g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);stroke(c,w);
 }
 function disc(x,y,r,fill,edge=ink,width=1.8){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);shape(fill,edge,width);
 }
 function post(x,top,bottom){
  box(x,top,13,bottom-top,'#b28253');
  line(x+4,top+7,x+4,bottom-5,'#deb67a',2);
  box(x-3,bottom-15,19,17,'#897a63');
  box(x-2,top+7,17,8,'#d7ad6d');
 }
 function masonry(x,top,w,bottom,count){
  const step=(bottom-top)/count;
  box(x,top,w,bottom-top,'#c7ae88');
  box(x+2,top+3,w*.22,bottom-top-4,'#e1cfa6',null);
  box(x+w*.71,top+2,w*.24,bottom-top-4,'#a18c71',null);
  for(let i=1;i<count;i++){
   const y=top+step*i;
   line(x+1,y,x+w-1,y,'#847057',1.8);
   if(i%2)line(x+w*.55,y,x+w*.55,y+step,'#847057',1.8);
  }
  box(x-3,bottom-11,w+6,13,'#988467');
 }
 // A dark wrought frame makes the warm light visible on the paper backdrop.
 function windowLight(x,y,t){
  box(x-8,y,16,24,'#51412e',ink,6,2);
  box(x-5,y+3,10,18,'#e7a644',null,4);
  g.save();g.globalAlpha*=.7+.23*Math.sin(3*t+x);
  box(x-4,y+6,8,14,'#fff6bf',null,3);g.restore();
  line(x-6,y+11,x+6,y+11,ink,2.4);
 }
 function shield(x,y,tier){
  g.save();g.translate(x,y);
  poly([-18,-15,0,-20,18,-15,16,6,10,16,0,22,-11,15,-17,5],tier===1?'#bd955a':'#e5af53');
  poly([-13,-11,0,-15,13,-11,12,4,8,12,0,16,-8,11,-12,4],'#356364','#724a26',1.5);
  poly([0,-11,6,0,0,11,-6,0],'#ffe098',null);
  poly([0,-11,6,0,0,11],'#dba148',null);g.restore();
 }
 return {ink,shape,box,poly,line,disc,post,masonry,windowLight,shield};
}

function drawCampArmoury(g,level,time=0,rewards={}){
 if(!level)return;
 const {ink,shape,box,poly,line,disc,post,masonry,windowLight,shield}=campWorkshopTools(g);
 g.save();g.lineCap='round';g.lineJoin='round';
 if(level===1){
  // Open timber gallery with a taut striped sail and timber knee braces.
  post(117,202,391);post(258,201,383);
  poly([122,258,122,238,156,202,177,202],'#b88d59');
  poly([265,251,265,231,236,202,216,202],'#b88d59');
  box(112,197,167,13,'#865c3d');
  poly([105,200,133,164,258,164,282,200],'#65938d');
  poly([114,198,138,166,154,166,137,198],'#e9d8a2',null);
  poly([242,166,254,166,276,198,258,198],'#e9d8a2',null);
  line(159,166,147,198,'#396c6a');line(235,166,247,198,'#396c6a');
  box(129,158,132,9,'#bc905a');
  line(109,196,278,196,'#f8d684',3);
  box(104,199,179,8,'#b38450');
  shield(197,184,1);
  // Tied canvas panel hanging down the outside of the rack.
  poly([111,253,135,253,134,323,123,338,111,322],'#6f9387');
  line(115,262,115,319,'#ecd793',2);line(130,262,130,319,'#ecd793',2);
  box(107,246,31,9,'#c69052');
 }else{
  // Layered cut-stone base and a pair of solid side merlons.
  masonry(109,181,31,389,9);
  box(106,202,37,11,'#e0c599');
  box(117,151,154,79,'#85765c');
  if(level===2){
   box(114,143,156,29,'#c4b391');
   for(let i=0;i<5;i++){
    const x=111+34*i;
    box(x,129,24,21,'#cdbb94');
    box(x-2,126,28,8,'#e6d3ac');
   }
   for(const x of [126,257])windowLight(x,145,time);
   line(142,156,240,156,'#897457');
  }else{
   // Open watch gallery, copper-capped roof and a rippling unit standard.
   line(187,121,187,78,'#694829',4);
   const shift=3*Math.sin(time*2.7),lift=2*Math.sin(time*2.7+.85);
   g.beginPath();g.moveTo(187,80);g.bezierCurveTo(202,74+lift,217,88,243,79+shift);
   g.lineTo(234,91+lift);g.lineTo(245,99+shift);g.bezierCurveTo(222,108,205,93+lift,187,100);g.closePath();
   shape(rewards.complete?'#855f8f':'#327570',ink,2.5);
   poly([204,83+lift,210,90+lift,204,97+lift,198,90+lift],'#ffe09a',null);
   disc(187,78,4,'#eec573');
   box(127,135,135,47,'#473f32');
   for(const x of [130,164,213,247])post(x,133,180);
   for(const x of [154,194,237])windowLight(x,139,time);
   poly([105,134,140,118,188,102,245,115,282,135,266,141,121,140],'#3d7375');
   poly([188,102,151,134,108,134,143,117],'#649b93',null);
   poly([188,102,237,134,278,134,246,117],'#315660',null);
   line(188,104,151,135,'#f2cd72',3);line(188,104,237,135,'#f2cd72',3);
   box(105,132,177,8,'#dfad52');
   for(const x of [110,277])disc(x,131,5,'#efca72');
   box(113,161,160,11,'#b4884c');
   line(116,164,270,164,'#f7d185');
   for(const x of [117,260])box(x,158,11,16,'#e7b958');
  }
  // Armoured eaves and lower hanging pennant leave the previous quest trim exposed.
  poly([103,199,129,170,257,170,283,199,278,204,108,204],level===2?'#537c7a':'#326567');
  for(const x of [145,168,216,239]){
   const end=x<190?x-15:x+15;
   line(x,171,end,198,'#2d5655',3);
   line(x+3,172,end+3,198,'#80a997',1.7);
  }
  box(102,196,181,10,level===3?'#dca548':'#99794d');
  line(105,199,281,199,'#f5d894');
  shield(193,181,level);
  poly([110,223,137,223,136,302,123,319,111,303],level===3?'#2a6065':'#3e7973');
  line(115,232,115,300,'#e8c378');line(132,232,132,300,'#e8c378');
  poly([123,243,130,257,123,270,116,257],'#f4d57d',null);
  box(105,217,35,10,'#d9b469');
  if(level===3){
   line(115,282,123,291,'#e8c378',3);line(123,291,132,282,'#e8c378',3);
   line(116,294,123,302,'#e8c378',3);line(123,302,131,294,'#e8c378',3);
  }
 }
 g.restore();
}

function drawCampForge(g,level,time=0,rewards={}){
 if(!level)return;
 const {ink,shape,box,poly,line,disc,post,masonry,windowLight}=campWorkshopTools(g);
 const grand=level===3;
 const ember=grand?'#faca56':'#edb265',bronze=grand?'#cf8744':'#ac754e';
 g.save();g.lineCap='round';g.lineJoin='round';
 function anvil(x,y,scale){
  g.save();g.translate(x,y);g.scale(scale,scale);
  poly([-22,-10,15,-10,15,-7,26,-7,19,-1,8,2,7,5,16,10,16,13,-17,13,-17,9,-9,4,-9,1,-22,-3],'#4b4744','#473b2e',2);
  line(-20,-8,13,-8,'#a8b7ae',2.8);line(-13,10,12,10,'#837b68');
  g.restore();
 }
 function chimney(x,y){
  for(let i=0;i<4;i++){
   const u=(i*.25+time*.34)%1;
   g.save();g.globalAlpha*=.43*(1-u);
   disc(x+u*12+Math.sin(time*1.6+i*2+x)*6,y-u*32,5+u*6,'#a09683',null);g.restore();
  }
  box(x-13,y,26,166-y,'#b67a5e');
  for(let n=0;n<4&&y+19+n*14<165;n++){
   const b=y+16+n*14;
   line(x-12,b,x+12,b,'#82513b',1.8);
   line(x+(n%2?5:-5),b,x+(n%2?5:-5),b+13,'#82513b',1.8);
  }
  box(x-17,y,34,11,grand?'#694a39':'#856043');
  box(x-16,y+11,32,6,grand?'#e4b263':'#c99862',ink,2,2);
  line(x-12,y+4,x+12,y+4,'#cda068',2);
 }
 function roof(x,y,w,h,top,face){
  const hip=(w-top)/2;
  poly([x,y+h,x+hip,y,x+w-hip,y,x+w,y+h],face);
  for(let i=1;i<8;i++){
   const a=x+hip+top*i/8,b=x+w*i/8;
   line(a,y+2,b,y+h-2,'#763f30',2.4);
   line(a+3,y+3,b+3,y+h-4,'#e79559',2);
  }
  box(x+hip-5,y-3,top+10,7,bronze);
  box(x,y+h-3,w,10,grand?'#985331':'#865236');
  line(x+3,y+h,x+w-3,y+h,ember,2);
 }
 function furnace(cx,top,r){
  const cy=top+r;
  function arch(size,fill){
   g.beginPath();g.moveTo(cx-size,234);g.lineTo(cx-size,cy);g.arc(cx,cy,size,Math.PI,Math.PI*2);g.lineTo(cx+size,234);g.closePath();shape(fill,ink,2.7);
  }
  arch(r+10,grand?'#e2af62':'#debb90');
  for(let i=1;i<8;i++){
   const a=i*Math.PI/8,dx=Math.cos(a),dy=Math.sin(a);
   line(cx+r*dx,cy-r*dy,cx+(r+10)*dx,cy-(r+10)*dy,'#835139',2);
  }
  arch(r,'#553025');
  g.save();g.clip();
  const glow=g.createRadialGradient(cx,227,0,cx,227,r*1.34);
  glow.addColorStop(0,'#ffb840');glow.addColorStop(.63,'#d25f28');glow.addColorStop(1,'#603123');
  g.fillStyle=glow;g.fillRect(cx-r,top,2*r,234-top);
  for(let i=0;i<6;i++){
   const u=(i*.23+time*(.45+i*.036))%1;
   const x=cx+Math.sin(i*42+u*2)*r*.77,y=230-u*r*1.35;
   line(x,y,x+1,y-2.5,'#ffcd61',2);
  }
  function flame(x,w,h,phase,fill){
   const lean=Math.sin(time*6+phase)*4,y=231-h-Math.sin(time*7+phase)*3;
   g.beginPath();g.moveTo(x-w,234);
   g.bezierCurveTo(x-w-3,218,x+lean+4,y+9,x+lean-2,y);
   g.bezierCurveTo(x+lean+12,y+8,x+w+3,216,x+w,234);
   g.closePath();g.fillStyle=fill;g.fill();
  }
  flame(cx-r*.5,11,r*.79,1,'#ff962c');flame(cx+r*.45,12,r*.68,2,'#ffb533');
  flame(cx,16,r*1.21,0,'#ffd34d');flame(cx-2,10,r*.73,2,'#fff0a5');
  g.restore();
  box(cx-r-13,226,2*r+26,10,grand?'#705042':'#876045');
  line(cx-r-6,229,cx+r+6,229,ember,2);
 }
 if(level===1){
  // Open work shelter; the anvil sign hangs from the outer crossbeam.
  post(628,191,382);post(803,191,385);
  poly([634,243,634,225,658,199,678,199],'#ad8054');
  poly([810,243,810,225,785,199,765,199],'#ad8054');
  box(622,190,200,12,'#80543a');
  poly([618,192,644,154,799,154,827,192],'#bf6c4a');
  for(let i=0;i<7;i++){
   const a=618+i*30,b=644+i*22;
   if(i%2===1)poly([a,192,b,155,b+22,155,a+29,192],'#e1a56d',null);
   g.beginPath();g.moveTo(a,192);g.lineTo(a+29,192);g.lineTo(a+29,201);
   g.quadraticCurveTo(a+15,216,a,201);g.closePath();
   shape(i%2?'#e5af78':'#af543c',ink,2.2);
  }
  box(639,149,164,9,'#b78659');
  line(620,191,826,191,'#f8cb7d',3);
  g.save();g.translate(722,194);g.rotate(Math.sin(time*1.7)*.055);
  line(-18,1,-18,10,ink,3);line(18,1,18,10,ink,3);
  box(-28,8,56,28,'#ddb170');anvil(0,21,.78);g.restore();
 }else{
  // High open hearth over the original supply counter. The chimney silhouette
  // stays asymmetric until a second stack and the bellows loft are built.
  const top=grand?132:149;
  box(634,top,179,232-top,'#8e5e48');
  box(640,231,174,140,'#d8b889');
  for(const x of [638,791])masonry(x,168,26,219,3);
  if(grand){
   masonry(625,148,19,388,10);masonry(808,148,19,388,10);
   for(const x of [636,817]){
    box(x-12,166,23,11,bronze);box(x-12,211,23,9,'#daa156');
    windowLight(x,182,time);
   }
  }else{
   post(623,152,385);post(808,152,385);
   box(656,174,110,56,'#986d54');
  }
  chimney(795,grand?88:100);
  if(grand){
   chimney(656,97);
   box(678,117,95,31,'#643c2c');
   for(const x of [687,712,738,763])windowLight(x,116,time);
   roof(665,93,119,24,55,'#ac5636');
   poly([713,98,725,83,737,98,725,110],'#eab152');
   poly([720,97,725,90,730,97,725,103],'#fff0a9',null);
   roof(619,134,215,22,157,'#b25736');
   for(const x of [624,829])disc(x,151,6,'#f0c16d');
  }else{
   roof(617,127,211,36,137,'#bd6145');
  }
  furnace(708,grand?168:180,grand?49:38);
  if(grand){
   g.save();g.translate(708,149);
   poly([-33,0,-23,-10,23,-10,33,0,23,10,-23,10],'#da9546');
   disc(0,0,21,'#e7aa4e');disc(0,0,17,'#f8d57e');anvil(0,-1,.61);
   g.restore();
   for(const x of [663,766]){
    box(x-5,169,10,19,bronze);
    poly([x-9,183,x,178,x+9,183,x+7,200,x,206,x-7,200],'#fab349');
    line(x-1,185,x-1,198,'#ffef9e',4);
   }
  }else{
   box(746,133,44,28,'#edc486');anvil(769,147,.7);
  }
 }
 g.restore();
}
