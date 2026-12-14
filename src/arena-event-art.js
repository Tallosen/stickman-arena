"use strict";
// A field order stays clear of the HUD controls. Its compass points at the
// nearest live objective, including when that objective is outside the radar.
const EVENT_COLORS={outpost:'#3a7661',chest:'#aa6917',hunt:'#983c37',ambush:'#984729',fog:'#456784'};
const EVENT_SHORT_TASKS={outpost:['Держи круг','Hold zone'],chest:['К сундуку','Get chest'],
 ambush:['Отряд','Squad'],hunt:['Победи цель','Hunt target'],fog:['Выживи','Survive']};
function arenaEventNoticeActive(){
 const q=P.arenaEvent;
 return !!q&&q.stage===P.stage&&running&&!P.runWon&&!ult.on;
}
function arenaEventHUDRect(){
 const {left,right}=topHUDLayout(W),{radar,buffs,landscape}=arenaHUDLayout();
 const gap=right.x-left.x-left.w-16;
 if(gap>=200){
  const w=Math.min(264,gap),x=Math.max(left.x+left.w+8,Math.min(W/2-w/2,right.x-w-8));
  return {x,y:left.y,w,h:51};
 }
 // In short landscape windows the buffs sit next to pause, under the HP bar.
 const x=landscape?buffs.x+buffs.w+8:left.x+56,w=right.x-x-8;
 if(w>=168)return {x,y:left.y+left.h+7,w:Math.min(250,w),h:landscape?37:46};
 if(landscape){
  const start=Math.max(x,W/2+28);
  return {x:start,y:right.y+right.h+6,w:Math.max(1,radar.x-start-8),h:46};
 }
 if(H<465&&w>=74)return {x,y:left.y+left.h+7,w,h:46};
 return {x:left.x,y:left.y+116,w:Math.min(252,radar.x-left.x-9),h:46};
}
function arenaEventProgress(q){
 const n=q.kind==='hunt'&&q.maxhp?1-q.hp/q.maxhp:
  q.required?q.held/q.required:q.age/q.duration;
 return Math.min(1,Math.max(0,n));
}
function drawArenaEventRadar(g,dot){
 const q=P.arenaEvent;
 if(!q||q.stage!==P.stage||q.status!=='active'||q.kind==='fog')return;
 const mark=p=>{dot(p,'#fff7dd',4.4,true);dot(p,EVENT_COLORS[q.kind],3.4,true);dot(p,'#ffe095',1.45,true);};
 if(q.kind==='hunt'||q.kind==='ambush'){
  for(const e of enemies)if(e.huntStage===q.stage&&e.hp>0)mark(e);
 }else mark(q);
}
function drawArenaEventHUD(g){
 if(!arenaEventNoticeActive()||hudNoticePriority()!=='event')return;
 const q=P.arenaEvent,active=q.status==='active',won=q.status==='won';
 const {x,y,w,h}=arenaEventHUDRect(),narrow=w<168;
 const sec=Math.max(0,Math.ceil((q.duration-q.age)/1000));
 const color=active?EVENT_COLORS[q.kind]:won?'#396949':'#806343';
 const focus=active?arenaEventTarget():null,urgent=active&&sec<=5;
 const compact=w<182,medal=narrow?9:compact?13:14,centerX=medal+6,centerY=narrow?13:h/2;
 g.save();g.translate(x,y);g.lineCap='round';g.lineJoin='round';
 if(!active)g.globalAlpha=Math.max(0,Math.min(1,(2300-q.resultAge)/280));
 const panel=(a,b,c,d,r,fill,edge)=>{
  g.fillStyle=fill;g.beginPath();g.roundRect(a,b,c,d,r);g.fill();
  if(edge){g.lineWidth=1.5;g.strokeStyle=edge;g.stroke();}
 };
 panel(0,2,w,h,10,'#4e402727');
 panel(0,0,w,h,10,won?'#f2f7e5f7':'#fff7e7f7',color);
 g.save();g.translate(centerX,centerY);
 g.fillStyle=color;g.beginPath();g.arc(0,0,medal,0,7);g.fill();
 g.strokeStyle='#fff7de';g.fillStyle='#ffdf86';g.lineWidth=2;
 if(won){
  g.beginPath();g.moveTo(-6,0);g.lineTo(-2,4);g.lineTo(6,-5);g.stroke();
 }else if(!active){
  g.beginPath();g.moveTo(-4,-4);g.lineTo(4,4);g.moveTo(4,-4);g.lineTo(-4,4);g.stroke();
 }else if(focus){
  const dx=focus.x-P.x,dy=focus.y-P.y;
  if(dx*dx+dy*dy<q.radius*q.radius&&q.kind==='outpost'){
   g.beginPath();g.moveTo(-4,6);g.lineTo(-4,-6);g.lineTo(5,-4);g.lineTo(-4,0);g.fill();g.stroke();
  }else{
   g.rotate(Math.atan2(dy,dx));g.scale(medal/14,medal/14);
   g.beginPath();g.moveTo(9,0);g.lineTo(-6,-6);g.lineTo(-3,0);g.lineTo(-6,6);g.closePath();g.fill();
  }
 }else{
  for(const [a,b,c] of [[-5,-4,4],[-7,0,7],[-2,4,5]]){
   g.beginPath();g.moveTo(a,b);g.lineTo(c,b);g.stroke();
  }
 }
 g.restore();
 const left=narrow?6:2*medal+12,right=w-8,mid=h/2;
 const number=active?sec+gameText(' с','s'):won&&q.reward?'+'+q.reward:'';
 const edge=right-(narrow?0:active?34:number?39:0),space=Math.max(1,edge-left);
 const count=active&&q.kind==='ambush'?' '+q.held+'/'+q.required:'';
 const task=active?(w<120?gameText(...EVENT_SHORT_TASKS[q.kind]):arenaEventTask(q.kind))+count:
  won?gameText('Выполнено','Completed'):gameText('Время вышло','Time’s up');
 g.textAlign='left';g.textBaseline='middle';
 if(!narrow){
  g.fillStyle=color;g.font='800 '+(h<40?10:11)+'px system-ui';
  g.fillText(arenaEventTitle(q.kind),left,mid-(h<40?8:10),space);
 }
 g.fillStyle='#3f3225';g.font='700 '+(compact||h<40?11:12)+'px system-ui';
 g.fillText(task,left,mid+(narrow?8:h<40?5:6),space);
 g.fillStyle=urgent?'#ad3c2a':color;g.font='800 12px system-ui';g.textAlign='right';
 if(number){
  if(won&&w>=70)drawPartsToken(g,right-37,centerY-9,18);
  g.fillText(number,right,centerY,won?18:Math.max(1,Math.min(w-33,32)));
 }
 if(active){
  const ratio=q.kind==='chest'?Math.max(0,1-q.age/q.duration):arenaEventProgress(q);
  panel(left,h-5,w-left-11,2.5,1.25,'#ddd1b9');
  if(ratio>0)panel(left,h-5,(w-left-11)*ratio,2.5,1.25,urgent?'#c95439':color);
 }
 g.restore();
}
// Draw ground marks before the actors. Nothing obscures the player or an
// enemy's attack tell, even when they stand directly on the objective.
function drawArenaEventWorld(g){
 const q=P.arenaEvent;
 if(!q||q.stage!==P.stage||q.kind==='fog'||ult.on)return;
 const active=q.status==='active',won=q.status==='won';
 if(!active&&(!won||q.resultAge>650))return;
 const low=visualFX('lowFX'),time=low?0:q.age/1000;
 const onScreen=(o,r)=>o.x>cam.x-r&&o.x<cam.x+W+r&&o.y>cam.y-r&&o.y<cam.y+H+r;
 const color=EVENT_COLORS[q.kind],ink='#54412d',gold='#ecb34b';
 const line=(x,y,X,Y,c,n=2)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=n;g.stroke();};
 const poly=(points,c,stroke=ink,n=2)=>{
  g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
  g.closePath();g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=n;g.stroke();}
 };
 const oval=(x,y,w,h,c,stroke,n=2)=>{
  g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fillStyle=c;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=n;g.stroke();}
 };
 const star=(x,y,size)=>{
  g.save();g.translate(x,y);g.scale(size,size);
  poly([[0,-1.3],[.22,-.28],[1,0],[.22,.28],[0,1.3],[-.22,.28],[-1,0],[-.22,-.28]],'#fff9cd','#c7882b',.18);g.restore();
 };
 g.save();g.lineJoin='round';g.lineCap='round';
 if(!active){
  if(!low&&onScreen(q,100)){
   const k=q.resultAge/650,r=22+60*k;
   g.globalAlpha=1-k;oval(q.x,q.y,r,r*.75,'#eed65b19','#e0a039',3);
   for(let i=0;i<8;i++){
    const a=6.283*i/8;star(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r*.75-24*k,6-3*k);
   }
  }
 }else if(q.kind==='hunt'||q.kind==='ambush'){
  const hunt=q.kind==='hunt';
  for(const e of enemies){
   if(e.huntStage!==q.stage||e.hp<=0||!onScreen(e,90))continue;
   const x=e.x,y=e.y+e.r*1.35,r=e.r+5;
   oval(x,y,r,r*.39,'#b9632e28','#fff2c7',4);
   oval(x,y,r,r*.39,'transparent',color,2);
   g.save();g.translate(x,e.y-e.r*2.7-12+Math.sin(time*5)*1.6);
   if(hunt){
    poly([[-10,-10],[10,-10],[10,-2],[0,5],[-10,-2]],color,'#56352b');
    poly([[-7,-8],[-1,-5],[6,-8],[0,-1]],'#ffdb80',null);
   }else poly([[-7,-6],[0,-3],[7,-6],[7,-1],[0,4],[-7,-1]],'#fbc35a',color);
   g.restore();
  }
 }else if(onScreen(q,q.radius+25)){
  g.translate(q.x,q.y);
  if(q.kind==='outpost'){
   const r=q.radius,progress=arenaEventProgress(q),inside=Math.hypot(P.x-q.x,P.y-q.y)<=r;
   oval(0,0,r,r,inside?'#6da3793d':'#619f8525','#fdf4d7',4);
   g.setLineDash([9,6]);oval(0,0,r,r,'transparent',color,2.5);g.setLineDash([]);
   if(progress>0){
    g.beginPath();g.arc(0,0,r-4,-Math.PI/2,Math.PI*2*progress-Math.PI/2);
    g.lineWidth=5;g.strokeStyle=color;g.stroke();g.lineWidth=2;g.strokeStyle='#ffdc78';g.stroke();
   }
   for(let i=0;i<4;i++){
    g.save();g.rotate(i*Math.PI/2);
    poly([[-5,-r-6],[5,-r-6],[0,-r+2]],'#efbd59',ink,1.5);g.restore();
   }
   // The pennant rises as the player gains control of the post.
   oval(0,2,23,6,'#60452729');
   line(0,0,0,-66,ink,5);line(0,0,0,-66,'#c79d64',2);
   oval(0,-68,3.8,3.8,gold,ink,1.8);
   const y=-42-progress*21,sway=Math.sin(time*4)*2;
   poly([[1,y],[17,y-2],[40,y+sway],[33,y+10+sway],[39,y+21+sway],[20,y+19],[1,y+21]],color);
   poly([[16,y+2],[22,y+9],[16,y+15],[10,y+9]],'#ffdb7b',null);
   line(2,y+2,2,y+18,'#f3d37e',2);
   poly([[-15,1],[-10,-6],[4,-7],[10,3]],'#a49376');
   poly([[2,3],[8,-5],[14,-3],[17,3]],'#d6c597');
  }else if(q.kind==='chest'){
   const r=q.radius;
   oval(0,0,r,r,'#e6b4481f');
   g.setLineDash([5,6]);oval(0,0,r,r,'transparent','#b77f28',2);g.setLineDash([]);
   oval(0,4,30,8,'#734d282a');
   g.translate(0,-2+Math.sin(time*3)*2);
   poly([[-22,-21],[22,-21],[20,1],[-20,1]],'#ae662d');
   poly([[-24,-17],[-23,-28],[-17,-34],[15,-34],[23,-28],[24,-17]],gold);
   line(-18,-29,18,-29,'#ffe692',3);
   line(-18,-5,18,-5,'#df9740',3);
   for(const side of [-1,1]){
    const x=side*15;
    poly([[x-3,-33],[x+3,-33],[x+4,0],[x-3,0]],'#f2c965',ink,1.5);
    oval(x,-9,1.4,1.4,ink);
   }
   line(-23,-17,23,-17,ink,5);line(-23,-17,23,-17,'#ffd56d',2);
   poly([[0,-25],[8,-17],[0,-8],[-8,-17]],'#ffe695');
   poly([[0,-22],[4,-17],[0,-12],[-4,-17]],'#3c8174',null);
   if(!low){
    star(-23,-35,5+Math.sin(time*4)*1.5);star(28,-21,4+Math.cos(time*4)*1.5);
    star(8,-42,3+Math.sin(time*3)*1.3);
   }
  }
 }
 g.restore();
}
function drawArenaEventVeil(g){
 const q=P.arenaEvent;
 if(!q||q.kind!=='fog'||q.stage!==P.stage||ult.on)return;
 const fade=q.status==='active'?Math.min(1,q.age/900):Math.max(0,1-q.resultAge/700);
 if(fade<=0)return;
 // The centre always stays clear. A soft cover at the edge keeps distant
 // attackers visible enough to anticipate their movement.
 const cx=P.x-cam.x,cy=P.y-cam.y,reach=Math.max(150,Math.min(345,Math.min(W,H)*.54));
 const low=visualFX('lowFX'),opacity=low?.63:.8;
 g.save();g.globalAlpha=fade*opacity;
 const mist=g.createRadialGradient(cx,cy,reach*.49,cx,cy,reach*1.36);
 mist.addColorStop(0,'rgba(188,204,205,0)');mist.addColorStop(.54,'rgba(172,192,201,.59)');mist.addColorStop(1,'#93a9b5');
 g.fillStyle=mist;g.fillRect(0,0,W,H);
 if(!low){
  g.lineCap='round';g.strokeStyle='#ebf3ee';g.globalAlpha=fade*.22;
  for(let i=0;i<12;i++){
   const y=H*((i+.5)/12)+Math.sin(q.age/1000+i)*4;
   const x=(i*197+q.age*(.019+.004*(i%3)))%(W+200)-150;
   if(Math.hypot(x+55-cx,y-cy)<reach*.78)continue;
   g.lineWidth=2+i%4;g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(x+31,y-5,x+62,y-2);g.lineTo(x+95+i%4*11,y-1);g.stroke();
  }
 }
 g.restore();
}
