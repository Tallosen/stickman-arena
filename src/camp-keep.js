"use strict";
// Geometry is local to the camp's centre line. The open gate leaves the hero,
// resting companions and their walking plane clear at every construction tier.
const drawCampKeep=(()=>{
 const ink='#71543a',bronze='#976536',gold='#e5ae55',sun='#ffdf86',sand='#e0c393';
 const field={cloth:'#758458',light:'#a1ac78',fold:'#566543',roof:'#4b706d',tile:'#71918a',eave:'#37544f',flag:'#b95539'};
 const tide={cloth:'#508886',light:'#86b4a9',fold:'#3b6865',roof:'#317770',tile:'#64a397',eave:'#285755',flag:'#397d79'};
 const royal={cloth:'#855d8e',light:'#af83b0',fold:'#634770',roof:'#755183',tile:'#9b74a3',eave:'#563d66',flag:'#8e5596'};

 function fill(g,color,edge=ink,width=2.6){
  g.closePath();g.fillStyle=color;g.fill();
  if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
 }
 function beam(g,x,y,w,h,color,edge=ink,width=2.5){
  g.beginPath();g.roundRect(x,y,w,h,Math.min(3,h*.3));fill(g,color,edge,width);
 }
 function seam(g,x,y,u,v,color,width=2){
  g.strokeStyle=color;g.lineWidth=width;sline(g,x,y,u,v);
 }
 function diamond(g,x,y,w,h,c,edge=ink){
  g.beginPath();g.moveTo(x,y-h);g.lineTo(x+w,y);g.lineTo(x,y+h);g.lineTo(x-w,y);fill(g,c,edge,2);
 }
 function glint(g,x,y,time,offset){
  const k=.5+.5*Math.sin(2.7*time+offset),r=2+k*k*7;
  g.beginPath();g.moveTo(x-r,y);g.lineTo(x-r*.19,y-r*.2);g.lineTo(x,y-r*1.4);g.lineTo(x+r*.19,y-r*.2);
  g.lineTo(x+r,y);g.lineTo(x+r*.19,y+r*.2);g.lineTo(x,y+r*1.4);g.lineTo(x-r*.19,y+r*.2);
  fill(g,'#fff5b9','#d2983e',1);
 }
 function crown(g,y,time){
  g.save();g.translate(0,y);
  g.beginPath();g.moveTo(-29,-6);g.lineTo(-38,-40);g.lineTo(-16,-28);g.lineTo(0,-53);
  g.lineTo(16,-28);g.lineTo(38,-40);g.lineTo(29,-6);fill(g,gold,ink,3.2);
  g.beginPath();g.moveTo(-28,-11);g.lineTo(-34,-35);g.lineTo(-15,-23);g.lineTo(0,-48);
  g.lineTo(15,-23);g.lineTo(33,-35);g.lineTo(11,-12);fill(g,sun,null);
  beam(g,-31,-11,62,12,'#ffdc7f',ink,3);
  seam(g,-26,-7,26,-7,'#fff6bb',2.4);
  diamond(g,0,-23,7,10,'#92509a');
  glint(g,30,-32,time,1);
  g.restore();
 }
 function pennant(g,x,y,size,c,time){
  g.save();g.translate(x,y);g.scale(size,size);
  const a=Math.sin(time*2.6+x*.4)*4,b=Math.sin(time*2.6+x*.4-1.6)*6;
  seam(g,0,2,0,64,ink,4.5);
  g.beginPath();g.moveTo(1,8);g.bezierCurveTo(22,-1+a,42,18+b,73,9+b);
  g.lineTo(59,25+b);g.lineTo(72,40+b);g.bezierCurveTo(40,47+b,28,30+a,1,39);
  fill(g,c,ink,2.7);
  g.lineWidth=2.5;g.strokeStyle=sun;g.beginPath();g.moveTo(3,34);g.bezierCurveTo(27,25+a,45,43+b,64,36+b);g.stroke();
  diamond(g,22,21+a*.3,6,9,sun,null);
  g.strokeStyle=ink;g.lineWidth=2;scircle(g,0,2,4.4,sun);
  g.restore();
 }
 // A bright shield-shaped fastener on the tent becomes the gate's keystone.
 function crest(g,y,p){
  g.beginPath();g.moveTo(-22,y-15);g.lineTo(0,y-18);g.lineTo(22,y-15);g.lineTo(19,y+6);
  g.quadraticCurveTo(17,y+14,0,y+23);g.quadraticCurveTo(-17,y+14,-19,y+6);fill(g,sun);
  g.beginPath();g.moveTo(-15,y-10);g.lineTo(15,y-10);g.lineTo(13,y+4);g.lineTo(0,y+15);g.lineTo(-13,y+4);
  fill(g,p.fold,bronze,1.8);diamond(g,0,y,6,9,sun,null);
 }

 function pavilion(g,p,time,champion){
  const slope=Math.sin(time*1.1)*2.5;
  for(let side=-1;side<=1;side+=2){
   g.save();g.scale(side,1);
   // Splayed wooden trusses and drawn-back, bound canvas door flaps.
   seam(g,145,116,145,168,ink,6);
   diamond(g,145,109,6,12,sun);
   g.beginPath();g.moveTo(143,118);g.quadraticCurveTo(121,113+slope,98,124+slope);
   g.lineTo(112,127+slope);g.lineTo(104,138+slope);g.quadraticCurveTo(124,130+slope,143,135);
   fill(g,p.flag,ink,2.1);
   seam(g,122,125+slope,138,125,sun);
   g.beginPath();g.moveTo(80,164);g.lineTo(146,169);g.lineTo(158,329);g.lineTo(85,335);
   g.quadraticCurveTo(124+slope,273,80,164);fill(g,p.fold);
   beam(g,137,159,15,179,'#bb8952');seam(g,142,171,142,320,'#e6bb7c');
   beam(g,130,320,29,20,'#cf9e60');beam(g,133,310,24,11,gold);
   g.beginPath();g.moveTo(88,174);g.lineTo(100,174);g.lineTo(137,214);g.lineTo(137,230);fill(g,'#bd8e56');
   g.beginPath();g.moveTo(55,164);g.lineTo(129,166);g.quadraticCurveTo(124,204,120+slope,252);
   g.lineTo(137,310);g.lineTo(108+slope,325);g.lineTo(84+slope,314);g.quadraticCurveTo(109,275,104+slope,251);
   g.quadraticCurveTo(65,218,55,164);fill(g,side===1?p.cloth:p.light);
   g.beginPath();g.moveTo(94,176);g.lineTo(116+slope,251);g.lineTo(108+slope,313);g.lineTo(128,310);
   g.lineTo(119+slope,251);g.lineTo(121,179);fill(g,p.fold,null);
   g.strokeStyle=sun;g.lineWidth=3;g.beginPath();g.moveTo(68,177);g.quadraticCurveTo(76,214,109+slope,251);
   g.quadraticCurveTo(106,282,95+slope,310);g.stroke();
   beam(g,100+slope,247,26,12,gold,ink,2);diamond(g,112+slope,253,5,7,sun,bronze);
   seam(g,77,174,77,207,ink,2);menuCampLantern(g,77,217,time,side);
   g.restore();
  }
  g.beginPath();g.moveTo(-163,166);g.quadraticCurveTo(-52,140,0,101);g.quadraticCurveTo(53,140,163,166);
  g.lineTo(153,177);g.lineTo(-153,177);fill(g,p.cloth);
  for(let side=-1;side<=1;side+=2){
   g.save();g.scale(side,1);
   g.beginPath();g.moveTo(0,104);g.quadraticCurveTo(52,142,160,167);g.lineTo(99,171);g.quadraticCurveTo(54,151,0,104);
   fill(g,side<0?p.light:p.fold,null);
   g.beginPath();g.moveTo(0,104);g.quadraticCurveTo(49,146,101,171);g.lineTo(47,171);g.lineTo(0,104);
   fill(g,side<0?p.cloth:p.light,ink,1.9);
   g.beginPath();g.moveTo(0,103);g.lineTo(49,170);g.lineTo(0,172);fill(g,side<0?'#ead598':'#d7b87b',null);
   g.strokeStyle=sun;g.lineWidth=3;g.beginPath();g.moveTo(1,107);g.quadraticCurveTo(52,145,153,167);g.stroke();
   g.restore();
  }
  beam(g,-163,164,326,10,'#d9ab66');
  for(let i=0;i<8;i++){
   const x=-156+i*39;
   g.beginPath();g.moveTo(x,174);g.lineTo(x+39,174);g.lineTo(x+36,187);
   g.quadraticCurveTo(x+19,200,x+3,187);fill(g,i%2?p.cloth:p.fold,ink,2.2);
   seam(g,x+8,186,x+30,186,sun,2.4);
  }
  crest(g,155,p);
  if(champion)crown(g,103,time);else pennant(g,0,58,.84,p.flag,time);
 }
 // Buttressed sandstone tower, slit windows and the garrison colours.
 function tower(g,p,side,time,royal){
  const top=royal?146:161;
  g.save();g.translate(side*123,0);
  beam(g,-34,top,68,335-top,side<0?'#ead0a2':'#dab887');
  g.fillStyle='#be996a';g.fillRect(19,top+2,13,327-top);
  g.fillStyle='#fff0c1';g.fillRect(-32,top+4,5,314-top);
  for(let j=0;j<5;j++){
   const y=top+22+31*j;seam(g,-32,y,32,y,'#b3936a',1.8);
   seam(g,j%2?-19:17,y-18,j%2?-19:17,y,'#b3936a',1.8);
  }
  beam(g,-40,330,80,17,'#b89365');
  beam(g,-37,318,74,14,sand);
  seam(g,-32,322,32,322,'#fff1c8');
  g.fillStyle='#a98858';g.fillRect(-31,top+1,62,10);
  // A pair of slit lights with distinct illuminated stone sills.
  for(let j=-1;j<2;j+=2){
   const x=j*13;
   g.beginPath();g.moveTo(x-6,top+47);g.lineTo(x-6,top+25);g.quadraticCurveTo(x-4,top+17,x,top+16);
   g.quadraticCurveTo(x+4,top+17,x+6,top+25);g.lineTo(x+6,top+47);fill(g,'#69513f',ink,2);
   g.fillStyle='#ffda78';g.fillRect(x-3,top+26,6,19);
   g.fillStyle='#fff8c2';g.fillRect(x-2,top+32+Math.sin(time*2+j)*2,4,11);
   seam(g,x-8,top+48,x+8,top+48,bronze,3.5);
  }
  const y=top+64;
  beam(g,-26,y-6,52,8,'#a27a48',ink,2);
  g.beginPath();g.moveTo(-19,y);g.lineTo(19,y);g.lineTo(19,281);g.lineTo(0,300);g.lineTo(-19,281);
  fill(g,royal?p.roof:p.flag);
  g.beginPath();g.moveTo(-13,y+4);g.lineTo(-13,279);g.lineTo(0,292);g.lineTo(13,279);g.lineTo(13,y+4);
  g.strokeStyle=sun;g.lineWidth=2.5;g.stroke();
  diamond(g,0,253,9,16,sun,null);diamond(g,0,253,3.5,7,p.fold,null);
  if(royal){
   seam(g,-15,244,0,231,sun);seam(g,0,231,15,244,sun);
   seam(g,-11,269,0,279,gold);seam(g,0,279,11,269,gold);
  }
  beam(g,-39,top-5,78,11,royal?gold:sand);
  if(!royal){
   beam(g,-40,top-30,80,25,'#ddc092');
   for(let j=-1;j<=1;j++){
    const x=j*30;
    beam(g,x-10,top-47,20,23,'#edd3a6');seam(g,x-6,top-42,x+6,top-42,'#fff0c4');
   }
   for(let j=-1;j<=1;j++)beam(g,j*24-5,top-21,10,9,'#836045',ink,2);
  }else{
   // Ridged tile spires. A bright seam connects the finial and eaves.
   g.beginPath();g.moveTo(-40,top-7);g.quadraticCurveTo(-12,103,0,64);g.quadraticCurveTo(12,103,40,top-7);fill(g,p.roof);
   g.beginPath();g.moveTo(-37,top-8);g.quadraticCurveTo(-11,101,0,68);g.lineTo(-9,top-8);fill(g,p.tile,null);
   g.beginPath();g.moveTo(1,70);g.lineTo(14,top-8);g.lineTo(37,top-8);fill(g,p.eave,null);
   seam(g,0,72,-9,top-8,sun,2.2);seam(g,0,72,14,top-8,gold,2.2);
   beam(g,-39,top-12,78,9,p.eave,ink,2);
   g.scale(-side,1);
   pennant(g,0,23,.84,p.flag,time+side);
   diamond(g,0,70,7,12,sun);
   glint(g,0,63,time,side*3);
  }
  g.restore();
 }
 function gatehouse(g,p,time,champion,royal){
  // The cut-out follows a true arch so the busy masonry never meets the hero.
  g.beginPath();g.moveTo(-112,royal?142:132);g.lineTo(112,royal?142:132);g.lineTo(112,344);
  g.lineTo(82,344);g.lineTo(82,247);g.bezierCurveTo(82,169,-82,169,-82,247);
  g.lineTo(-82,344);g.lineTo(-112,344);fill(g,sand);
  g.beginPath();g.moveTo(-88,333);g.lineTo(-88,247);g.bezierCurveTo(-88,160,88,160,88,247);g.lineTo(88,333);
  g.strokeStyle=ink;g.lineWidth=13;g.stroke();g.strokeStyle='#f3dfb2';g.lineWidth=7;g.stroke();
  for(let i=-1;i<=1;i+=2){
   seam(g,i*49,180,i*44,195,bronze,2.6);seam(g,i*73,202,i*65,209,bronze,2.6);
  }
  if(!royal){
   beam(g,-110,146,220,15,'#c89e69');
   for(let i=-2;i<=2;i++)beam(g,i*38-13,109,26,32,'#e8c99a');
   beam(g,-104,131,208,15,'#eddbad');
   seam(g,-99,135,99,135,'#fff2c3');
   if(champion){
    beam(g,-28,97,56,11,gold);crown(g,97,time);
   }else pennant(g,0,44,1.04,p.flag,time);
   crest(g,157,p);
  }else{
   g.beginPath();g.moveTo(-108,143);g.quadraticCurveTo(-68,122,0,71);g.quadraticCurveTo(68,122,108,143);fill(g,p.roof);
   g.beginPath();g.moveTo(-104,141);g.quadraticCurveTo(-43,103,-2,75);g.lineTo(-49,141);fill(g,p.tile,null);
   g.beginPath();g.moveTo(104,141);g.quadraticCurveTo(43,103,2,75);g.lineTo(49,141);fill(g,p.eave,null);
   for(let side=-1;side<=1;side+=2){
    seam(g,0,75,side*91,136,sun,3);seam(g,0,75,side*48,141,gold,2);
   }
   beam(g,-102,137,204,15,p.eave);beam(g,-101,151,202,9,gold);
   seam(g,-83,142,83,142,sun);
   if(champion)crown(g,75,time);else diamond(g,0,73,10,19,sun);
   // Eight-pointed sun seal suspended above the arch.
   g.save();g.translate(0,141);
   g.strokeStyle=ink;g.lineWidth=3;scircle(g,0,0,38,p.eave);
   g.lineWidth=2;g.strokeStyle=gold;scircle(g,0,0,32,p.roof);
   for(let i=0;i<8;i++){
    const r=i%2?23:30;
    g.beginPath();g.moveTo(-7,-10);g.lineTo(0,-r);g.lineTo(7,-10);fill(g,i%2?gold:sun,null);
    g.rotate(Math.PI/4);
   }
   g.lineWidth=2;g.strokeStyle=bronze;scircle(g,0,0,13,gold);diamond(g,0,0,7,10,'#fff5b8',bronze);
   glint(g,24,-24,time,4);g.restore();
  }
  tower(g,p,-1,time,royal);tower(g,p,1,time,royal);
 }
 return function drawCampKeep(g,level,time=0,rewards={}){
  if(!level)return;
  const p=rewards.complete?royal:rewards.shotgun?tide:field;
  g.save();g.translate(450,0);g.lineCap='round';g.lineJoin='round';
  for(let side=-1;side<=1;side+=2){
   g.fillStyle='#75532c2b';g.beginPath();g.ellipse(122*side,level===1?339:346,42,6,0,0,7);g.fill();
  }
  if(level===1)pavilion(g,p,time,rewards.complete);
  else gatehouse(g,p,time,rewards.complete,level===3);
  g.restore();
 };
})();
