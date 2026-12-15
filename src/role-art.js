"use strict";
// Unit patches share a stitched border. The silhouette and device identify each
// role even when the patch is displayed at icon size or without colour.
const ROLE_ART={
 standard:{cloth:'#526846',shade:'#3c5036',shape:[50,4,78,13,94,35,94,64,78,86,50,95,22,86,6,64,6,35,22,13]},
 assault:{cloth:'#af552d',shade:'#853d25',shape:[50,4,93,26,93,68,50,95,7,68,7,26]},
 guard:{cloth:'#396983',shade:'#284c68',shape:[50,4,72,12,91,14,89,51,82,69,68,84,50,95,32,84,18,69,11,51,9,14,28,12]},
 scout:{cloth:'#28786b',shade:'#20574f',shape:[50,4,71,22,96,23,87,52,75,67,50,94,25,67,13,52,4,23,29,22]}
};
function drawRoleInsignia(g,id,x,y,size){
 const art=ROLE_ART[id]||ROLE_ART.standard;
 const ink='#47362b',brass='#e6ac50',gold='#ffd577',ivory='#fff1c8';
 g.save();g.translate(x-size/2,y-size/2);g.scale(size/100,size/100);
 g.lineCap='round';g.lineJoin='round';
 const poly=(points,fill,outline,width=2.4)=>{
  g.beginPath();g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();
  if(fill){g.fillStyle=fill;g.fill();}
  if(outline){g.strokeStyle=outline;g.lineWidth=width;g.stroke();}
 };
 const edge=(factor,fill,color,width)=>{
  g.save();g.translate(50,50);g.scale(factor,factor);g.translate(-50,-50);
  poly(art.shape,fill,color,width);g.restore();
 };
 g.save();g.translate(0,2);edge(1,'#965f32',ink,3.8);g.restore();
 edge(1,brass,ink,3.3);
 edge(.94,null,'#ffe79d',1.8);
 edge(.865,art.cloth,ink,2.1);
 g.save();g.clip();poly([0,72,100,30,100,100,0,100],art.shade);g.restore();
 g.setLineDash([3.2,5.6]);edge(.76,null,'#eed89b',1.95);g.setLineDash([]);
 if(id==='assault'){
  for(const y0 of [23,45]){
   const y=y0+14;
   poly([25,y,50,y0,75,y,75,y+13,50,y0+13,25,y+13],y0===23?ivory:gold,ink,3.2);
   poly([50,y0+2,73,y+1,73,y+10,50,y0+11],y0===23?gold:brass);
  }
  poly([45,73,50,69,55,73,50,77],gold);
 }else if(id==='guard'){
  poly([50,22,63,27,73,28,71,50,64,64,50,76,36,64,29,50,27,28,37,27],ivory,ink,3);
  poly([50,24,63,29,71,30,69,49,62,63,50,73],gold);
  poly([50,29,66,34,64,48,59,59,50,67,41,59,36,48,34,34],art.shade,ink,1.9);
  poly([50,30,50,65,58,58,63,47,65,35],art.cloth);
  poly([50,34,54,43,61,46,54,49,50,59,46,49,39,46,46,43],ivory);
 }else if(id==='scout'){
  for(const side of [-1,1]){
   g.save();g.translate(50,0);g.scale(side,1);
   poly([6,40,29,34,25,44,17,46,23,46,18,54,12,54,16,56,10,62,5,60],ivory,ink,2.6);
   g.restore();
  }
  poly([53,22,42,45,38,53,48,52,43,74,63,43,53,44,62,24],gold,ink,3.2);
  poly([53,25,46,40,41,51,49,50,58,26],ivory);
 }else{
  g.beginPath();g.arc(50,49,21,0,Math.PI*2);g.fillStyle=art.shade;g.fill();g.strokeStyle=brass;g.lineWidth=3;g.stroke();
  poly([50,17,57,41,80,49,57,56,50,81,43,56,20,49,43,41],ivory,ink,3.2);
  poly([50,23,50,49,56,42],brass);poly([50,49,74,49,56,55],brass);
  poly([50,49,50,75,44,55],brass);poly([50,49,26,49,44,42],brass);
  poly([50,44,55,49,50,54,45,49],ink);
 }
 g.restore();
}

// The level medallion always stays legible. Fill the narrow rim around it.
function drawRoleDial(g,p,x,y){
 const id=p.role,s=p.roleState;
 if(!s||id==='standard'||!ROLE_ART[id])return;
 const tau=2*Math.PI,start=-Math.PI/2,color=ROLE_ART[id].cloth;
 g.save();g.lineWidth=3;g.lineCap='round';
 const arc=(a,b,c)=>{
  if(b<=a)return;
  g.beginPath();g.arc(x,y,20.5,start+tau*a,start+tau*b);
  g.strokeStyle=c;g.stroke();
 };
 if(id==='assault'){
  for(let i=0;i<4;i++){
   const a=i/4+.019,b=(i+1)/4-.019;
   arc(a,b,'#dec7ae');
   if(s.burst>0)arc(a,Math.min(b,s.burst/4000),'#e47221');
   else if(i<s.kills)arc(a,b,color);
  }
 }else if(id==='guard'){
  arc(0,1,'#c8d1d1');arc(0,Math.min(1,1-s.shield/25000),color);
  if(s.shield<=0){
   g.beginPath();g.moveTo(x-3.5,y+18);g.lineTo(x+3.5,y+18);g.lineTo(x,y+23);g.closePath();
   g.fillStyle='#ffda7c';g.fill();g.lineWidth=1.5;g.strokeStyle=color;g.stroke();
  }
 }else if(id==='scout'){
  for(let i=0;i<2;i++){
   const a=i*.5+.025;
   arc(a,a+.45,s.moving?color:'#abc2b3');
   arc(a,a+.055,s.moving?'#e1a739':color);
  }
 }
 g.restore();
}

function drawRoleWorld(g,p){
 const id=p.role,s=p.roleState;
 if(!s||id==='standard'||p.invT>0||p.hp<=0||p.runWon||
    (typeof ult!=='undefined'&&ult.on)||(typeof dragonFinale!=='undefined'&&dragonFinale))return;
 if(id==='guard'&&s.shield>0&&!s.flash||id==='assault'&&!(s.burst>0)||id==='scout'&&!s.moving)return;
 const low=typeof visualFX==='function'&&visualFX('lowFX');
 const reduced=low||(typeof menuMotionQuery!=='undefined'&&menuMotionQuery?.matches);
 const phase=reduced?0:(p.runMs||0)/1000;
 g.save();g.lineJoin='round';g.lineCap='round';g.translate(p.x,p.y-7);
 if(id==='guard'){
  g.translate(0,-4);
  if(s.flash>0){
   // Pieces follow the shield's outline outwards. No full-screen flash.
   const left=Math.min(1,s.flash/400),r=reduced?34:32+17*(1-left);
   g.globalAlpha*=left;
   for(let i=0;i<6;i++){
    g.rotate(Math.PI/3);g.beginPath();g.moveTo(r-3,-4);g.lineTo(r+1,-8);
    g.lineTo(r+3,4);g.lineTo(r-1,8);g.closePath();
    g.fillStyle='#b8e4ed';g.fill();g.lineWidth=1.7;g.strokeStyle='#356986';g.stroke();
   }
  }else{
   const r=33+Math.sin(phase*3)*.65;
   g.beginPath();
   for(let i=0;i<2;i++){
    const a=i*Math.PI;
    g.moveTo(Math.cos(a-.65)*r,Math.sin(a-.65)*r);g.arc(0,0,r,a-.65,a+.65);
   }
   g.lineWidth=3.6;g.strokeStyle='#335e72b8';g.stroke();
   g.lineWidth=1.65;g.strokeStyle='#ace3f2';g.stroke();
  }
 }else if(id==='assault'){
  g.globalAlpha*=Math.min(1,s.burst/260);
  for(let i=0;i<2;i++){
   g.save();g.scale(i?1:-1,1);g.translate(5,0);
   const rise=2*Math.sin(phase*8+i*2);
   g.beginPath();g.moveTo(16,18);g.lineTo(22,4-rise);
   g.lineTo(23,11);g.lineTo(28,6-rise);g.lineTo(22,20);g.closePath();
   g.fillStyle='#ffcc62';g.fill();g.strokeStyle='#af552d';g.lineWidth=1.6;g.stroke();
   if(!reduced){
    const v=(phase*1.7+i*.5)%1;
    g.globalAlpha*=1-v;g.beginPath();g.moveTo(25,2-15*v);g.lineTo(27,-1-15*v);
    g.lineWidth=2;g.strokeStyle='#db7329';g.stroke();
   }
   g.restore();
  }
 }else if(id==='scout'){
  const target=typeof pointer!=='undefined'&&pointer?.active?pointer:null;
  const dx=s.dx??(target?target.x-p.x:p.face),dy=s.dy??(target?target.y-p.y:0);
  g.translate(0,13);g.rotate(Math.atan2(dy,dx));
  g.beginPath();
  for(let i=-1;i<=1;i++){
   const offset=3*Math.sin(phase*11+i*2);
   g.moveTo(-13+offset,i*5);g.lineTo(-33+Math.abs(i)*7+offset,i*5);
  }
  g.strokeStyle='#267968b0';g.lineWidth=2.8;g.stroke();
  if(!low){g.strokeStyle='#c2ecd8';g.lineWidth=1;g.stroke();}
 }
 g.restore();
}
