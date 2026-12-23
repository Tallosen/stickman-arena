"use strict";
// The residents share the camp's 900 × 620 drawing plane. Poses are evaluated
// from scene time so a paused menu or building preview never advances a task.
function campResidentRig(g){
 const {line,disc,box,poly,shape}=campWorkshopTools(g);
 const ink='#362c24',skin='#ffe0b0',gold='#efb854';
 function shadow(x,y,w){
  g.beginPath();g.ellipse(x,y,w,5,0,0,Math.PI*2);shape('#442b1d3d');
 }
 function arm(x,y,ex,ey,hx,hy,glove){
  line(x,y,ex,ey,ink,5);line(ex,ey,hx,hy,ink,5);
  disc(hx,hy,4.6,glove,ink,2.4);
 }
 function body(role,level,lean,dip,step=0,lift=0){
  const sailor=role==='sailor',smith=role==='smith';
  const trim=sailor?'#3f6980':smith?'#b54429':'#2a716c';
  const cloth=sailor?'#fff3d4':smith?'#905434':'#487d71';
  const x=-lean,y=-46+dip,hip=-21+dip*.6;
  shadow(0,2,22);
  for(const s of [-1,1]){
   const foot=s*(8+step),knee=foot*.48-3-dip*.4,h=Math.max(0,s*lift);
   line(0,hip,knee,-11-h,ink,5);line(knee,-11-h,foot,-h,ink,5);
   line(foot,-h,foot-5,-h,'#543825',6);
  }
  line(x,y-7,x,y+5,ink,5);
  poly([x-9,y+3,x,y-2,x+10,y+3,12,hip+3,-12,hip+3],cloth,ink,3);
  if(sailor){
   for(const v of [10,17])line(x-8,y+v,x+9,y+v,trim,3.8);
  }else{
   line(x+6,y+4,-7,hip-7,'#ebc07b',3);
   line(-9,hip-4,9,hip-4,ink,4);box(-5,hip-7,7,6,gold,ink,1,1.5);
  }
  g.save();g.translate(x-1,y-17);g.rotate(-.08-.025*dip);
  disc(0,0,14,skin,ink,3);
  for(const u of [-9,0])disc(u,1,2.1,ink,null);
  if(smith){
   poly([10,-9,24,-14,19,-6,25,-1,12,-2],trim,ink,2);
   poly([-13,-6,-10,-15,2,-18,11,-14,14,-6],trim,ink,2.6);
   box(-16,-11,31,6,level===3?gold:'#f48140',ink,2,2);
   poly([-12,7,-4,10,7,7,13,0,12,10,2,18,-9,15],'#714127',ink,2);
  }else{
   poly([-14,-8,-10,-18,6,-21,14,-16,15,-8],sailor?'#fff4d8':trim,ink,2.7);
   box(-19,-11,34,7,sailor?trim:level===3?gold:'#ca904b',ink,2,2);
   if(level>1)disc(-3,-12,3.6,gold,ink,1.6);
   line(-6,8,-2,7,'#76442e',1.8);
  }
  g.restore();
 }
 return {ink,skin,gold,line,disc,box,poly,body,shadow,arm};
}
function drawCampResidents(g,time,rewards){
 const {armoury,forge}=rewards.buildings||{};
 if(!armoury&&!forge)return;
 const {ink,gold,line,disc,box,poly,body,shadow,arm}=campResidentRig(g);
 g.save();g.lineJoin=g.lineCap='round';
 if(armoury){
  // Buff the muzzle, pause to inspect it, then repeat.
  g.save();g.translate(306,413);
  const t=(time+.16)%3.8,work=Math.min(1,t*4,Math.max(0,(2.5-t)*4));
  const sweep=Math.sin(t*Math.PI*3.2)*work,lean=1+work*4-sweep*2;
  const x=-26-14*work+5*sweep,y=-39-17*work+2*sweep;
  body('armourer',armoury,lean,2+1.5*sweep);
  poly([x-1,y-9,x+5,y+5,x-3,y+10,x-14,y+3,x-11,y-7],'#ffe19b',ink,2.2);
  arm(-lean-6,-39,-16-10*work+sweep,-28-11*work,x,y,'#b67339');
  // A small tin of gun oil stays in the free hand.
  box(-19,-34,13,16,'#80512f',ink,2,2);
  box(-20,-37,15,5,gold,ink,1,1.8);
  arm(8-lean,-40,13,-27,-6,-26,'#bb7946');
  const shine=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-2.53)/.65)));
  if(shine>0){
   const r=shine*11;
   poly([-53,-59-r,-51,-61,-53+r,-59,-51,-57,-53,-59+r,-55,-57,-53-r,-59,-55,-61],'#fff9c8',null);
  }
  g.restore();
 }
 if(forge){
  g.save();g.translate(841,404);
  // Two quick strikes, then a short rest with the hammer on the billet.
  const t=(time+.6)%3.45,p=t<1.24?t:t-1.24;
  const rise=Math.min(1,p/.68),fall=Math.max(0,(p-.73)/.17);
  const up=Math.sin(rise*Math.PI*.5)*Math.max(0,1-fall*fall);
  const hit=p-.9,lean=6-5*up,dip=4-4*up;
  shadow(-45,2,23);
  box(-58,-23,25,24,'#ad7142',ink,3,2.8);
  line(-55,-12,-36,-12,'#694829',4);
  poly([-67,-35,-26,-35,-26,-27,-37,-26,-36,-21,-57,-21,-53,-26,-62,-28],'#56636b',ink,2.8);
  line(-66,-32,-29,-32,'#a8c0bb',2.8);
  body('smith',forge,lean,dip);
  line(-45,-38,-19,-31,ink,4);
  arm(-lean-6,-42+dip,-11,-27,-23,-32,'#ae6530');
  box(-60,-40,29,5,'#ffb22e','#a2461c',2,2);
  line(-55,-38,-39,-38,'#fff6a1',2.5);
  const hx=-24+6*up,hy=-47-25*up;
  g.save();g.translate(hx,hy);g.rotate(up*1.14);
  line(7,0,-23,0,ink,7);line(7,0,-23,0,'#b7793e',3);
  box(-29,-9,14,18,'#58636b',ink,2,3);
  line(-26,-6,-18,-6,'#cfddd7',2);
  if(forge===3)line(-27,4,-17,4,gold,3);
  g.restore();
  arm(8-lean,-42+dip,2-12*up,-29-27*up,hx,hy,'#b06736');
  if(hit>=0&&hit<.36){
   const u=hit/.36;
   g.save();g.globalAlpha*=1-u;
   disc(-47,-40,10*(1-u),'#fff4a8',null);
   for(let i=0;i<4+forge;i++){
    const dx=Math.cos(i*2.35)*20,dy=21+(i*11)%25;
    const x=-47+dx*u,y=-40-dy*u+16*u*u;
    line(x,y,x+dx*.16,y-dy*.16,i%2?'#ff8b23':'#fff496',3.3);
   }
   g.restore();
  }
  g.restore();
 }
 g.restore();
}
function drawHarbourCrew(g,time,levels,phase){
 if(!levels.yard)return;
 const {ink,skin,gold,line,box,body,arm}=campResidentRig(g);
 g.save();g.lineJoin=g.lineCap='round';
 if(phase==='ready'){
  const cycle=time*1.32%5.2,walk=1-Math.cos(cycle*Math.PI/2.6);
  const stride=Math.sin(cycle*Math.PI/2.6),step=cycle*Math.PI*2/.65;
  const bend=Math.max(0,1-2*Math.abs(stride)),bob=Math.abs(Math.sin(step)*stride);
  g.translate(354+14*walk,455);
  const dip=6*bend-2*bob;
  body('sailor',levels.yard,1+2*bend,dip,Math.sin(step)*stride*5,Math.cos(step)*stride*4);
  const y=-35+dip+7*bend;
  box(-14,y-11,34,26,'#d58833',ink,2,2.7);
  line(-13,y-2,18,y-2,ink,2.3);
  for(const x of [-10,16])line(x,y-10,x,y+13,gold,3);
  box(-1,y-5,8,9,gold,ink,1,1.8);
  for(const s of [-1,1])arm(s*8-1,-42+dip,s*20,-28+dip,s*15+2,y+7,skin);
 }else if(phase==='sailing'){
  // Keep the eye on the narrow end as the glass sweeps the horizon.
  const dip=1+Math.sin(time*1.6),angle=.59+.18*Math.sin(time*.95);
  g.translate(378,455);
  body('sailor',levels.yard,3,dip);
  arm(6,-42+dip,15,-31,10,-23,skin);
  g.save();g.translate(-12,-63+dip);g.rotate(angle);
  box(-30,-4,30,8,'#945637',ink,1,2.5);
  box(-39,-6,20,12,gold,ink,2,2.6);
  box(-42,-8,6,16,'#95dbdb',ink,1,2.4);
  g.restore();
  arm(-9,-42+dip,-25,-47+dip,-12-15*Math.cos(angle),-60+dip-15*Math.sin(angle),skin);
 }else{
  const dip=1+Math.sin(time*1.9),wave=(time+.9)%4.8;
  const greet=Math.min(1,wave*3,Math.max(0,(2.3-wave)*3));
  const tilt=.54*Math.sin(wave*8);
  g.translate(364,455);g.scale(-1,1);
  body('sailor',levels.yard,1,dip);
  arm(7,-42+dip,17,-32,11,-22,skin);
  arm(-7,-42+dip,-14-9*greet,-30-14*greet,-11-(14+16*tilt)*greet,-22-(21+17*Math.cos(tilt))*greet,skin);
 }
 g.restore();
}
