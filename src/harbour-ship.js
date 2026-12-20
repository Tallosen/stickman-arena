"use strict";
// Side view of the harbour fleet. The keel pivots at the waterline, while
// ripples, reflections and spray remain in the world plane.
function drawHarbourShip(g,level,sky,time,phase){
 const {shape,box,poly,line,disc}=campWorkshopTools(g);
 const sail=phase==='sailing',ready=phase==='ready',flagship=level===3;
 const ink='#57402d',rope='#7d6040',gold='#efbc59',gleam='#ffecac';
 const cloth=['#ffefcc','#ffdea6','#ece1c4'][sky],shade=['#dfbe89','#dc9a68','#afa89d'][sky];
 const enamel=['#497573','#2c746d','#a74930','#226068'][level];
 const trim=flagship?gold:'#d69a58',deep=flagship?'#283f54':'#88502e';
 const t=time,roll=Math.sin(t*1.72),wind=Math.sin(t*3.1+.2),swell=Math.sin(t*2.35);
 const center=184+(sail?3:1.5)*roll,radius=[72,95,115,128][level];
 const deck=[353,345,334,324][level],water=389+(sail?3.5:2.4)*swell;
 const foam=['#f5fff6','#fff0ca','#bcdadd'][sky];
 g.save();g.lineJoin=g.lineCap='round';
 function oval(x,y,rx,ry,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
 }
 function glow(x,y,r,a){
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'rgba(255,221,104,'+a+')');light.addColorStop(1,'#ffb62e00');
  g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function spar(x,y,x2,y2,w){
  line(x,y,x2,y2,ink,w+3);line(x,y,x2,y2,'#ac733b',w);
 }
 function mast(x,y){
  spar(x,y,x,deck,5);
  disc(x,y-2,4,trim,ink);
  const a=Math.sin(t*3.5+x)*3,b=Math.sin(t*3.5+x-1)*4;
  g.beginPath();g.moveTo(x,y+3);
  g.bezierCurveTo(x+14,y+1+a,x+24,y+10+b,x+41,y+3+b);
  g.lineTo(x+31,y+12+b);g.lineTo(x+37,y+18+b);
  g.quadraticCurveTo(x+22,y+21+a,x,y+14);
  g.closePath();shape(flagship?'#c95432':enamel,ink,2);
  poly([x+5,y+5,x+15,y+9+a*.6,x+5,y+13],gleam,null);
 }
 // The luff and the foot flex separately as wind fills the sail.
 function canvas(x,y,w,h,crest){
  const bow=(sail?18:6)+Math.sin(t*2.8+x)*2.5;
  const dx=bow*.55,dy=(sail?7:-1)+Math.cos(t*2.35+x)*1.7;
  const half=w*.5,foot=h+dy;
  g.save();g.translate(x,y);
  g.beginPath();g.moveTo(-half+5,0);
  g.quadraticCurveTo(-half+bow*1.65,h*.5,-half+dx-3,foot);
  g.quadraticCurveTo(dx,h-11,half+dx+2,foot+3);
  g.quadraticCurveTo(half+bow*1.6,h*.5,half-4,0);g.closePath();
  const flag=crest&&flagship;
  shape(flag?enamel:cloth,ink,2.7);
  g.save();g.clip();
  g.beginPath();g.moveTo(-half+11,0);g.quadraticCurveTo(-half+11+bow*2,h*.45,-half+dx+11,foot-10);
  g.lineTo(half+6,foot-8);g.lineTo(half+6,h+12);g.lineTo(-half-6,h+12);g.lineTo(-half-6,0);g.closePath();
  shape(flag?'#174555':shade);
  g.fillStyle=flag?'#589097':'#fff9e058';g.fillRect(-half,0,w,8);
  g.beginPath();g.moveTo(-half+dx-3,foot-8);g.quadraticCurveTo(dx,h-21,half+dx+4,foot-6);
  g.strokeStyle=flag?gold:enamel;g.lineWidth=4;g.stroke();
  g.restore();
  if(crest){
   g.save();g.translate(dx*1.4,h*.44);
   const r=Math.min(w,h)*.3;
   if(flagship){
    disc(0,0,r*.76,'#29415b',gold,2.4);
    for(let i=0;i<4;i++){
     g.rotate(Math.PI/2);
     poly([0,-r*1.23,r*.25,-r*.23,r*.58,-r*.58,r*.22,0,-r*.22,0],gleam,null);
     poly([0,-r*1.23,r*.25,-r*.23,0,0],gold,null);
    }
    disc(0,0,r*.26,'#da7840',ink,2);
   }else{
    poly([0,-r,r*.75,0,0,r,-r*.75,0],enamel,ink,1.8);
    poly([0,-r*.6,r*.35,0,0,r*.6,-r*.35,0],gold,null);
   }
   g.restore();
  }
  spar(-half-2,0,half+2,0,3);
  g.restore();
 }
 function jib(x,y,right,bottom,mastX,stayY){
  const bend=(sail?15:8)+wind*2;
  line(mastX,stayY,right+3,bottom+2,rope,2);
  g.beginPath();g.moveTo(x+3,y+1);g.lineTo(right,bottom-1);
  g.quadraticCurveTo((x+right)/2,bottom-13,x-3,bottom+5);
  g.quadraticCurveTo(x+bend,(y+bottom)/2,x+3,y+1);g.closePath();shape(cloth,ink,2.5);
  g.save();g.clip();
  poly([x+3,y+1,x+13,bottom-7,right,bottom-1,x-10,bottom+10],shade,null);
  line(x+13,y+11,right,bottom+10,enamel,6);
  g.restore();
 }
 function lantern(x,y){
  if(sky)glow(x,y,Math.min(x-45,sky===2?37:23),.7);
  box(x-6,y-9,12,17,sky?'#ffcd58':'#ca7f37',ink,3,2);
  box(x-3,y-6,6,9,sky?'#fffad0':'#ffe6a3',null);
  line(x-7,y-10,x+7,y-10,ink,3);
 }
 // Broken reflection and wake on the water.
 for(let i=0;i<5;i++){
  const u=i*.2,f=Math.sin(t*2+i);
  oval(center+2+f*10,392+6*i,radius*(.91-u*.75),4-u*2,i%2?'#36242b3b':'#352a3740');
  if(sky)line(center-radius*.64+i*3+f*4,393+i*6,center-radius*.64+13+f*6,393+i*6,'#ffe284b0',3-u);
 }
 if(sail)for(let i=0;i<10;i++){
  const u=(t*.8+i/10)%1,x=center-radius*.55-u*(radius*.1+44),y=388+u*19+Math.sin(i*9)*6;
  g.save();g.globalAlpha*=1-u;
  oval(x,y,9+4*u,3.8,foam);g.restore();
 }
 g.save();g.translate(center,water);g.rotate(sail?-.015+roll*.021:roll*.012);g.translate(-184,-389);
 if(!level){
  if(!sail){
   // Flexible fishing pole and line over the stern.
   g.beginPath();g.moveTo(145,359);g.quadraticCurveTo(117,280,74,306+wind*2);
   g.lineWidth=3.2;g.strokeStyle=ink;g.stroke();
   line(74,306+wind*2,72,386,rope,1.4);disc(72,386,5,'#df623a',ink);
  }
  box(192,328,30,30,'#ae8050',ink,7);
  for(const y of [334,348])line(193,y,221,y,'#675445',4);
  spar(218,350,240,313,3);
  lantern(238,326);
 }else if(level===1){
  line(98,344,161,235,rope,2);
  mast(161,211);jib(170,243,288,312,161,237);
  const curve=wind*3+(sail?14:4);
  g.beginPath();g.moveTo(156,235);g.lineTo(91,267);
  g.quadraticCurveTo(82+curve,297,91,325);
  g.quadraticCurveTo(123,316,156,334);
  g.quadraticCurveTo(152+curve,282,156,235);g.closePath();shape(cloth,ink,2.8);
  g.save();g.clip();poly([86,267,106,261,116,321,86,328],enamel,null);g.restore();
  poly([129,261,145,288,131,307,115,286],enamel,ink,2);
  poly([129,269,138,287,131,298,123,286],gold,null);
  spar(88,267,159,232,3);spar(86,325,162,336,3);
  lantern(173,329);
 }else{
  const rear=flagship?146:139,front=236,top=flagship?89:151;
  line(67,307,rear,top+14,rope,2);
  line(rear,top+14,front,top+37,rope,2);
  line(front,top+37,288,337,rope,2);
  line(rear,top+20,217,deck+12,rope,2);
  if(flagship){
   mast(84,186);
   poly([79,219,55,247,83,275],shade,ink,2.5);
   spar(55,247,84,216,3);
  }
  mast(rear,top);mast(front,top+40);
  jib(front+28,flagship?195:245,flagship?321:308,flagship?291:301,front,flagship?145:210);
  if(flagship){
   canvas(145,119,72,59,false);
   canvas(143,189,111,100,true);
   canvas(232,161,44,44,false);
   canvas(232,214,56,70,false);
   box(129,175,33,10,'#b67c40',ink,2.5,2);
   line(129,175,162,175,gold,2.5);
  }else{
   canvas(139,181,70,44,false);
   canvas(138,235,95,69,true);
   canvas(229,212,59,86,false);
  }
 }
 // The sheer of the gunwale and the decorative bands share a hull curve.
 const left=184-radius,right=184+radius;
 const mid=deck+6,stern=deck-(level?12:5),bow=deck-(level?17:9);
 if(level)spar(right-31,deck+8,right+12,bow-14,4);
 if(level>=2){
  const roof=stern-(flagship?29:19);
  box(left+8,roof,flagship?55:48,35,deep,ink,2);
  for(let i=0;i<3;i++){
   const x=left+14+i*(flagship?15:13);
   box(x,roof+6,flagship?11:9,flagship?17:11,sky?'#ffde7a':'#a7cdd2',ink,2,1.8);
   line(x+2,roof+10,x+6,roof+10,'#fff0bb',1.8);
  }
  box(left+3,roof-4,flagship?64:57,8,trim,ink,2,2);
  if(flagship){
   poly([left+9,roof-4,left+19,roof-15,left+50,roof-15,left+60,roof-4],enamel,ink,2.3);
   line(left+19,roof-14,left+50,roof-14,gold,2);
  }
  line(left+7,roof-14,left+7,roof,ink,3);
  lantern(left+7,roof-14);
 }
 function sheer(){
  g.moveTo(left,stern);
  g.bezierCurveTo(left+49,mid+4,right-47,mid+4,right,bow);
 }
 g.beginPath();sheer();
 g.quadraticCurveTo(right-13,371,right-46,389);
 g.lineTo(left+35,389);g.quadraticCurveTo(left+8,381,left,stern);
 g.closePath();shape(flagship?'#295568':'#bc7943',ink,3.8);
 g.save();g.clip();
 for(let i=0;i<3;i++){
  g.save();g.translate(0,[10,20,36][i]);
  g.beginPath();sheer();g.lineWidth=[4,12,3][i];
  g.strokeStyle=i===1?deep:i===0?trim:'#864829';g.stroke();g.restore();
 }
 g.fillStyle=flagship?'#783c32':'#864730';
 g.fillRect(40,level===3?369:380,285,18);
 if(level===3)line(57,369,306,369,trim,3);
 g.restore();
 g.beginPath();sheer();g.strokeStyle=ink;g.lineWidth=8;g.stroke();
 g.strokeStyle=trim;g.lineWidth=4;g.stroke();
 if(level){
  const n=level*2+1;
  for(let i=0;i<n;i++){
   const dx=(i-(n-1)/2)*(flagship?25:26);
   const y=mid+19-Math.pow(dx/radius,2)*19;
   if(flagship){
    box(179+dx,y-6,12,13,'#232a33','#e4a948',2,2);
    line(177+dx,y-7,193+dx,y-7,'#ffdd8a',3);
   }else disc(184+dx,y,6,'#354949',trim,2.6);
  }
  if(flagship){
   // Golden wing at the prow.
   poly([262,327,281,313,269,296,287,302,300,317,286,328],gold,ink,2.6);
   poly([281,313,264,309,247,293,276,300,289,315],gold,ink,2.3);
   line(261,300,280,308,gleam,2);
   disc(293,317,9,gold,ink,2.3);disc(293,317,4,'#478280',ink,1.5);
   line(77,321,94,363,gold,4);line(89,324,103,360,trim,2.6);
  }
 }else{
  const swing=sail?Math.sin(t*5):.1;
  g.save();g.translate(151,357);g.rotate(.75+swing*.55);
  spar(0,-29,0,49,4);box(-7,33,14,30,'#dda55a',ink,5);
  g.restore();
 }
 if(ready){
  g.save();g.translate(185,deck+6);
  glow(0,-27,64,.85);
  box(-34,-37,68,37,'#a56530',ink,5,3.5);
  box(-36,-55,72,24,'#e8a73c',ink,7,3.5);
  for(const side of [-1,1])box(side*24-4,-52,8,50,gold,ink,2,2);
  line(-16,-49,16,-49,gleam,3);
  box(-12,-37,24,20,'#ffe18b',ink,4,3);
  poly([0,-34,6,-27,0,-20,-6,-27],'#267871',ink,2);
  for(let i=0;i<4;i++){
   const a=t*3+i*1.7,x=(i%2?-1:1)*(41+4*Math.sin(a)),y=-30-i*12,r=6+3*Math.sin(a);
   poly([x-r,y,x-2,y-2,x,y-r*1.6,x+2,y-2,x+r,y,x+2,y+2,x,y+r*1.6,x-2,y+2],'#fffab7',null);
  }
  g.restore();
 }
 g.restore();
 const bowX=center+radius-40;
 if(sail){
  g.save();g.translate(bowX,water-1);
  g.beginPath();g.moveTo(-67,6);
  g.quadraticCurveTo(-31,-3,-9,-5);g.quadraticCurveTo(8,-5,19+wind*3,-21);
  g.quadraticCurveTo(17,-4,30,1);g.quadraticCurveTo(-21,2,-67,6);
  g.fillStyle=foam;g.fill();g.restore();
 }
 for(let i=0;i<4;i++){
  const u=(i*.25+t*(sail?.78:.21))%1;
  oval(bowX-3-u*radius*.59,390+u*7,6+u*6,1.7,foam);
  if(sail)oval(bowX+30-31*u,379-Math.sin(u*Math.PI)*18,4-u*2.8,4-u*2.8,foam);
 }
 g.restore();
}
