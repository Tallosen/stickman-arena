"use strict";
/* draw-pets.js — рисование питомцев, предметов, яиц, турелей */

/* ── рисование питомцев ───────────────────────────────────── */
const PET_TRIM={teal:'#688a7e',dark:'#445953',brass:'#d5ad69',ivory:'#f0dfbb',line:1.65};


// Read-only rig: movement, damage and the impact trigger belong to pets.js.
function boarAttackPose(p,phase=0){
  const clamp=v=>Math.max(0,Math.min(1,v));
  const attacking=!!p&&!p.menuScene&&!(p.dead>0)&&!(p.recall>0)&&!!p.chargeTarget&&p.fuse>0;
  const windup=attacking&&p.fuse<=320,charge=attacking&&!windup;
  const ready=windup?clamp(p.fuse/320):0;
  const moving=!!p&&!p.menuScene&&!(p.dead>0)&&!windup;
  const run=moving?clamp(Number.isFinite(p.boarRun)?p.boarRun:0)*(charge?1:.45):0;
  const stride=Number.isFinite(p?.boarStride)?p.boarStride:phase;
  const gait=stride*1.3;
  let approach=0;
  if(charge&&run>.04&&Number.isFinite(p.x+p.y+p.chargeTarget.x+p.chargeTarget.y)){
    const distance=Math.hypot(p.chargeTarget.x-p.x,p.chargeTarget.y-p.y),contact=(p.chargeTarget.r||0)+22;
    approach=clamp(1-(distance-contact)/58);approach*=approach;
  }
  const push=Math.sin(ready*Math.PI),lift=run*Math.max(0,Math.sin(gait))*(2.6+approach*2.5);
  return {attacking,windup,charge,ready,run,gait,approach,
    crouch:ready*.85+approach*.20,
    x:windup?-2.6*push:approach*1.8,
    y:ready*3.5-lift-approach*2,
    sx:1+ready*.13+run*.065*Math.cos(gait)-approach*.045,
    sy:1-ready*.16-run*.055*Math.cos(gait)+approach*.025,
    tilt:ready*.035+run*.065+approach*.085,
    headTilt:ready*.13+run*.13+approach*.17,
    earFold:ready*.7+run*.5+approach*.25};
}
// Sewn to each pet's moving harness so the badge follows jumps and turns.
function drawGuardPatch(g,x,y,scale){
  g.save();g.translate(x,y);g.scale(scale,scale);g.strokeStyle=INK;g.lineWidth=1.35;
  spoly(g,[[-6,-4],[0,-6],[6,-4],[5,2],[0,6],[-5,2]],'#fbc35a');
  g.strokeStyle='#704823';g.lineWidth=.55;
  spoly(g,[[-4.5,-3],[0,-4.5],[4.5,-3],[3.5,1.5],[0,4],[-3.5,1.5]],'#223d56');
  g.fillStyle='#ffe29b';g.beginPath();g.moveTo(0,-3.6);g.lineTo(2.4,-.6);
  g.lineTo(0,2.4);g.lineTo(-2.4,-.6);g.closePath();g.fill();g.restore();
}
function drawBoarPet(g,lvl,face,phase,p,skin){
  const a=boarAttackPose(p,phase),low=visualFX('lowFX'),soft=visualFX('reduceFlash');
  g.save();g.scale(face<0?-1:1,1);
  // A few procedural ground curls; no per-frame particle allocations or random flicker.
  if(a.windup||a.run>.1){
    const count=low?1:4;
    for(let i=0;i<count;i++){
      const u=((a.windup?a.ready*2.8:a.gait*.13)+i/count)%1;
      const speed=a.windup?.65:a.run,x=-13-u*(a.windup?16:35),y=3-u*(4+a.run*5);
      g.save();g.globalAlpha=(1-u)*.44*speed;g.strokeStyle='#ab895b';g.lineWidth=1.5;
      g.beginPath();g.arc(x,y,1.8+u*4.4,.2,Math.PI*1.75);g.stroke();
      if(!low){sline(g,x-3,y+3,x+3,y+3);g.fillStyle='#ad8957';g.fillRect(x-6,y+2,2,1.7);}g.restore();
    }
  }
  if(a.windup){
    g.save();g.strokeStyle='#a97b43';g.globalAlpha=.45;g.lineWidth=1.4;
    const scrape=Math.sin(a.ready*Math.PI*4)*3;
    sline(g,-15+scrape,6,-23+scrape,6);sline(g,-10+scrape,8,-17+scrape,8);g.restore();
  }
  g.translate(a.x,a.y);g.rotate(a.tilt);g.scale(a.sx,a.sy);
  const foot=(front,far)=>{
    const x=front?8:-10,offset=far?Math.PI:0;
    const swing=Math.sin(a.gait+(front?Math.PI:0)+offset)*7*a.run;
    const scratch=a.windup&&!front&&!far?Math.sin(a.ready*Math.PI*4)*4:0;
    const tuck=a.approach*(front?-5:4),heel=x+swing+scratch+tuck;
    const y=3-Math.max(0,Math.cos(a.gait+(front?Math.PI:0)+offset))*5*a.run-a.approach*2;
    const knee=x+swing*.35+(front?2:-2),joint=-2-a.crouch*2;
    g.strokeStyle=INK;g.lineWidth=1.4;
    spoly(g,[[x-2.4,-9],[x+2.2,-9],[knee+1.8,joint],[heel+2,y],[heel+1,y+1.2],[heel-2,y],[knee-1.8,joint]],far?(skin?.dark||'#74604e'):(skin?.coat||'#a48465'));
    g.fillStyle=PET_TRIM.dark;g.fillRect(heel-2,y-.9,4.7,2.3);
  };
  foot(false,true);foot(true,true);
  // Curled tail and a broad, springy body keep the silhouette readable at game scale.
  g.strokeStyle=INK;g.lineWidth=1.9;
  g.beginPath();g.moveTo(-15,-15);g.quadraticCurveTo(-25,-20-a.run*2,-23,-13);g.quadraticCurveTo(-21,-10,-19,-14);g.stroke();
  g.lineWidth=PET_TRIM.line;g.beginPath();g.moveTo(-15,-6);g.quadraticCurveTo(-23,-22,-7,-24);
  g.bezierCurveTo(5,-28,14,-20,13,-8);g.quadraticCurveTo(2,-2,-15,-6);g.closePath();g.fillStyle=skin?.coat||'#80654d';g.fill();g.stroke();
  if(skin?.id==='boar_winter'){
    spoly(g,[[-13,-23],[-5,-29],[-6,-32],[2,-29],[6,-30],[12,-22],[9,-13],[6,-16],[4,-12],[1,-18]],skin.light);
  }
  // The padded saddle follows the torso through the crouch; its brass clasp
  // is large enough to read at arena scale.
  g.strokeStyle=PET_TRIM.dark;g.lineWidth=1.65;
  spoly(g,[[-14,-22],[-5,-24],[2,-20],[0,-12],[-5,-9],[-13,-13]],skin?.trim||PET_TRIM.teal);
  spoly(g,[[-4,-23],[0,-22],[-3,-6],[-7,-6]],'#855e40');
  scircle(g,-3.8,-13,2.4,PET_TRIM.brass);
  if(skin?.id==='boar_ranger'){
    g.save();g.strokeStyle=INK;g.lineWidth=1.35;
    spoly(g,[[-18,-17],[-8,-19],[-7,-10],[-15,-8],[-18,-11]],'#855236');
    spoly(g,[[-20,-21],[-10,-23],[-7,-22],[-7,-17],[-18,-15],[-21,-17]],skin.trim);
    g.strokeStyle='#cbb478';g.lineWidth=1.6;sline(g,-16,-21,-15,-16);sline(g,-11,-22,-10,-17);
    g.fillStyle=PET_TRIM.brass;g.fillRect(-13.5,-14,2.7,2.4);g.restore();
  }
  if(lvl>=3){g.strokeStyle=PET_TRIM.ivory;g.lineWidth=1.2;sline(g,-12,-18,-9,-16);sline(g,-9,-16,-6,-18);}
  if(lvl>=5){g.strokeStyle=PET_TRIM.brass;sline(g,-12,-15,-9,-13);sline(g,-9,-13,-7,-14);}
  if(skin?.uniform)drawGuardPatch(g,-9,-16,.87);
  g.lineWidth=2.1;
  for(let i=0;i<4;i++){g.strokeStyle=INK;sline(g,-9+i*4,-23,-11+i*4,-28-a.ready*2-i%2*2);}
  foot(false,false);foot(true,false);
  // Head drops into the charge; ear, eyebrow and tusk move as one small rig.
  g.save();g.translate(11,-18+a.ready*2);g.rotate(a.headTilt);
  spoly(g,[[-3,-6],[-5-a.earFold*5,-14+a.earFold*6],[4,-8]],skin?.dark||'#65503f');
  g.beginPath();g.ellipse(3,-1,9,8.5,-.15,0,7);g.fillStyle=skin?.light||'#997759';g.fill();g.stroke();
  g.beginPath();g.ellipse(13,1,7,5.6,-.1,0,7);g.fillStyle=skin?.coat||'#b58a66';g.fill();g.stroke();
  g.fillStyle='#554133';g.beginPath();g.ellipse(16,0,1.1,1.7,0,0,7);g.fill();g.beginPath();g.ellipse(12,-.1,.8,1.2,0,0,7);g.fill();
  g.lineWidth=1.3;g.beginPath();g.moveTo(7,5);g.quadraticCurveTo(13,5,14,-5);
  g.bezierCurveTo(18,0,16,7,9,8);
  g.closePath();g.fillStyle=PET_TRIM.ivory;g.fill();g.stroke();
  if(skin?.id==='boar_winter'){
    g.save();g.strokeStyle=INK;g.lineWidth=1.25;
    spoly(g,[[-6,-7],[-2,-10],[2,-9],[0,2],[5,6],[1,8],[-4,5]],'#855c3d');
    spoly(g,[[-4,-9],[4,-12],[10,-10],[13,-6],[10,-4],[7,-6],[2,-7],[-4,-4]],skin.trim);
    g.lineWidth=1.15;g.strokeStyle='#bbd1d1';sline(g,0,-9,5,-10);sline(g,5,-10,9,-8);
    g.fillStyle=PET_TRIM.brass;g.fillRect(-3,-4,2.8,2.5);g.restore();
  }
  g.fillStyle=INK;g.beginPath();g.arc(5,-4,1.1,0,7);g.fill();
  g.lineWidth=1.7;sline(g,1,-7-a.ready,7,-5.7+a.ready*.3);
  if(a.windup&&!low){g.save();g.globalAlpha=.45*Math.sin(a.ready*Math.PI);g.strokeStyle='#bd9b73';sline(g,21,1,25,0);sline(g,22,4,27,5);g.restore();}
  g.restore();
  // Strapped charge bounces a little behind the body, and burns only during an attack.
  const bounce=a.run*Math.sin(a.gait-.8)*1.4;
  g.save();g.translate(-5,-23+bounce);g.rotate(-a.run*.055*Math.sin(a.gait));
  g.strokeStyle=INK;g.lineWidth=1.6;
  spoly(g,[[-8,-4],[5,-6],[7,2],[-6,5]],'#ad4934');
  for(let i=0;i<3;i++){g.strokeStyle='#672e27';sline(g,-6+i*4,-2-i*.5,-4+i*4,3-i*.5);}
  g.strokeStyle=PET_TRIM.brass;g.lineWidth=2.6;sline(g,-1,-5,1,4);g.strokeStyle=INK;g.lineWidth=1.5;
  const burn=a.attacking?Math.min(1,a.ready+a.run*.5+a.approach*.5):0;
  const fx=-13+burn*3,fy=-4;
  g.strokeStyle='#79644b';g.beginPath();g.moveTo(-5,-4);g.quadraticCurveTo(-9,-9,fx,fy);g.stroke();
  if(a.attacking){
    const r=soft?2:2.2+a.approach*1.1;
    g.strokeStyle='#b96229';g.lineWidth=1.2;spoly(g,[[fx-r,fy],[fx,fy-r*1.6],[fx+r,fy],[fx,fy+r]],'#f1bc50');
    if(!low&&!soft){g.strokeStyle='#d58c32';sline(g,fx-4,fy-3,fx-7,fy-5);sline(g,fx-4,fy+2,fx-7,fy+3);}
  }
  g.restore();g.restore();
}
function drawBoarBlast(g,b){
  const t=Math.max(0,Math.min(1,1-b.life)),fade=1-t,R=b.max;
  const low=visualFX('lowFX'),soft=visualFX('reduceFlash');
  g.save();g.translate(b.x,b.y);g.lineCap='round';
  // Low ground shockwave, short bright core, then separate dust curls and debris.
  g.globalAlpha=fade*.8;g.strokeStyle='#b6662f';g.lineWidth=2+fade*4;
  g.beginPath();g.ellipse(0,5,R*(.15+.85*Math.sqrt(t)),R*(.09+.46*Math.sqrt(t)),0,0,7);g.stroke();
  g.globalAlpha=fade*.5;g.strokeStyle='#efbb60';g.lineWidth=9*fade;
  g.beginPath();g.ellipse(0,5,R*(.12+.69*Math.sqrt(t)),R*(.07+.37*Math.sqrt(t)),0,0,7);g.stroke();
  const count=low?4:9;
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count+(b.seed||0)*.05,d=R*(.2+t*.6),x=Math.cos(a)*d,y=Math.sin(a)*d*.50-15*Math.sin(t*Math.PI);
    g.globalAlpha=Math.sin(t*Math.PI)*.48;g.fillStyle=i%2?'#d8b98a':'#bba17b';
    g.beginPath();g.ellipse(x,y,5+t*14,4+t*9,a,0,7);g.fill();
    const dx=Math.cos(a)*R*t*.96,dy=Math.sin(a)*R*t*.53-Math.sin(t*Math.PI)*(22+i%3*8);
    g.globalAlpha=fade;g.strokeStyle=i%2?'#f2bd59':'#826347';g.lineWidth=2.4;
    sline(g,dx,dy,dx-Math.cos(a)*9*fade,dy+5*fade);
  }
  // A directional punch follows the actual last charge, not the screen's right edge.
  if(!low&&t<.7){
    g.save();g.rotate(Number.isFinite(b.boarHeading)?b.boarHeading:(b.boarFace<0?Math.PI:0));
    g.strokeStyle='#b8773b';g.globalAlpha=fade*.65;g.lineWidth=2;
    for(let i=-1;i<=1;i++){
      const x=R*(.12+t*.7),y=i*(8+t*20);
      g.beginPath();g.moveTo(x-12,y-4);g.quadraticCurveTo(x+10,y,x-10,y+5);g.stroke();
    }
    g.restore();
  }
  if(t<.5){
    const u=t/.5,rr=(18+Math.sin(u*Math.PI)*29)*(R/130);
    g.globalAlpha=1-u;g.strokeStyle='#a95a2b';g.lineWidth=2;
    const rays=[];for(let i=0;i<20;i++){const a=i*Math.PI/10,r=rr*(i%2?.48:1);rays.push([Math.cos(a)*r,Math.sin(a)*r-16]);}
    spoly(g,rays,soft?'#d5a65c':'#f5bf58');
    if(!soft){g.fillStyle='#fff2c1';g.beginPath();g.ellipse(0,-16,rr*.38,rr*.5,0,0,7);g.fill();}
  }
  g.restore();
}
function drawMoleBurrow(g,p){
  if(!p||p.dead>0||p.type!=='mole'||p.state!=='down'||!p.burrow)return;
  const b=p.burrow,u=Math.min(1,b.elapsed/b.duration);
  g.save();g.lineWidth=1.5;g.strokeStyle='#977b52';g.globalAlpha=.45;g.setLineDash([3,7]);
  g.beginPath();g.moveTo(b.from.x,b.from.y);g.lineTo(b.to.x,b.to.y);g.stroke();
  g.globalAlpha=.95;g.lineWidth=2;g.setLineDash([4,4]);g.lineDashOffset=-u*12;
  const pulse=u>.72?Math.sin(u*50)*1.5:0;
  g.beginPath();g.ellipse(b.to.x,b.to.y,21+pulse,13+pulse*.5,0,0,Math.PI*2);g.stroke();
  g.setLineDash([]);g.strokeStyle='#b59668';g.lineWidth=1.4;
  sline(g,b.to.x-5,b.to.y,b.to.x+5,b.to.y);sline(g,b.to.x,b.to.y-4,b.to.x,b.to.y+4);
  const count=Math.min(20,Math.floor(Math.hypot(b.to.x-b.from.x,b.to.y-b.from.y)/14));
  g.fillStyle='#ac8d60';g.globalAlpha=.5;
  for(let i=1;i<=count;i++){const f=i/(count+1);if(f>u)break;g.beginPath();g.ellipse(b.from.x+(b.to.x-b.from.x)*f,b.from.y+(b.to.y-b.from.y)*f,2.4,1.5,0,0,7);g.fill();}
  g.restore();
}
function petLeg(g,x,y,step,fur,foot){
  g.save();g.translate(x,y);g.strokeStyle=INK;g.lineWidth=1.6;
  spoly(g,[[-2,-1],[2,-1],[2+step*.32,4],[step+1,8],[step+3,9],[step+2,10],[step-2,10],[step-3,8],[-2+step*.2,4]],fur);
  g.strokeStyle=foot;g.lineWidth=1.8;sline(g,step-1,8.7,step+1.4,8.7);g.restore();
}
function drawGunnerDog(g,lvl,face,phase,p,skin){
  const move=Math.sin(phase)*(p?.walk??1),wag=Math.sin(Number.isFinite(p?.menuTime)?p.menuTime*5:phase*.72);
  const trim=skin?.trim||(lvl>=4?PET_TRIM.brass:PET_TRIM.teal),coat=skin?.coat||'#bd794c',cream=skin?.light||PET_TRIM.ivory;
  g.save();g.scale(face,1);g.strokeStyle=INK;g.lineWidth=PET_TRIM.line;
  // Raised brush tail, darker far legs, saddle straps over the cream chest.
  g.beginPath();g.moveTo(-12,-15);g.quadraticCurveTo(-22,-14,-23,-24-wag*3);
  g.quadraticCurveTo(-27,-17,-23,-12);g.quadraticCurveTo(-20,-8,-12,-9);g.closePath();g.fillStyle=coat;g.fill();g.stroke();
  petLeg(g,-10,-9,-2.2*move,skin?.dark||'#80553d',cream);petLeg(g,8,-9,2.2*move,skin?.dark||'#80553d',cream);
  g.beginPath();g.moveTo(-16,-16);g.quadraticCurveTo(-12,-21,0,-19);g.lineTo(9,-21);
  g.quadraticCurveTo(15,-20,12,-10);g.quadraticCurveTo(9,-5,2,-6);g.lineTo(-11,-7);g.quadraticCurveTo(-17,-8,-16,-16);g.closePath();g.fillStyle=coat;g.fill();g.stroke();
  petLeg(g,-11,-8,2.7*move,coat,cream);petLeg(g,7,-8,-2.7*move,cream,'#cf9767');
  spoly(g,[[-13,-18],[-4,-19],[3,-17],[2,-10],[-8,-9],[-13,-12]],trim);
  sline(g,-8,-18,-8,-11);g.fillStyle='#efc06a';g.fillRect(-10,-13,4,2);
  spoly(g,[[5,-20],[10,-23],[16,-19],[14,-10],[11,-12],[8,-10],[7,-15]],cream);
  if(skin?.uniform)drawGuardPatch(g,-7,-13,.98);
  if(skin?.id==='dog_courier'){
    spoly(g,[[-14,-17],[-3,-16],[-3,-8],[-14,-8]],'#a65e3b');
    spoly(g,[[-13,-16],[-4,-15],[-8,-11]],'#fff0c7');
    spoly(g,[[6,-20],[10,-21],[16,-17],[14,-14],[8,-16]],skin.dark);
    g.fillStyle=PET_TRIM.brass;g.fillRect(10,-16,3,3);
  }else if(skin?.id==='dog_rescue'){
    spoly(g,[[-16,-16],[-8,-17],[-6,-12],[-7,-7],[-15,-7],[-17,-10]],'#79442e');
    spoly(g,[[-16,-18],[-8,-19],[-6,-16],[-8,-13],[-15,-12],[-18,-15]],cream);
    g.fillStyle='#95633f';g.fillRect(-13,-18,2.5,6);
    g.fillStyle=PET_TRIM.brass;g.fillRect(-12.5,-11,2.5,2);
    spoly(g,[[9,-18],[16,-18],[17,-13],[10,-11],[6,-14]],trim);
    g.lineWidth=1.3;spoly(g,[[6,-14],[11,-15],[13,-11],[11,-8],[6,-8],[4,-11]],'#bd8251');
    g.strokeStyle=cream;g.lineWidth=1.45;sline(g,6,-13,7,-9);sline(g,9,-14,10,-10);
    g.lineWidth=PET_TRIM.line;g.strokeStyle=INK;
  }
  g.save();g.translate(13,-22);g.rotate((p?.menuHappy||0)*-.16);
  spoly(g,[[-7,-2],[-8,-10],[-4,-14],[0,-9],[5,-13],[6,-6],[10,-2],[15,0],[14,4],[7,6],[0,5],[-6,2]],coat);
  g.fillStyle='#713f35';g.beginPath();g.moveTo(-6,-9);g.lineTo(-4,-12);g.lineTo(-2,-8);g.fill();
  if(skin?.id==='dog_rescue'){
    g.fillStyle=cream;g.beginPath();g.moveTo(0,-8);g.lineTo(3,-9);g.lineTo(4,-5);g.lineTo(2,1);g.lineTo(-1,2);g.closePath();g.fill();
  }
  g.fillStyle=cream;g.beginPath();g.moveTo(-2,2);g.quadraticCurveTo(4,0,5,-2);g.lineTo(14,0);g.lineTo(13,3);g.lineTo(7,5);g.lineTo(1,4);g.fill();
  spoly(g,[[11,-1],[15,-1],[15,1],[12,2]],INK);g.fillStyle=INK;g.beginPath();g.arc(4,-4,1.45,0,7);g.fill();
  g.strokeStyle=cream;g.lineWidth=1.5;sline(g,1,-6,4,-7);g.restore();
  // The braced saddle keeps the barrel above the ears and clear of the muzzle.
  g.strokeStyle=INK;g.lineWidth=1.6;
  spoly(g,[[-14,-19],[-14,-24],[-11,-29],[-11,-32],[-5,-32],[-4,-28],[-6,-24],[-4,-19]],'#7f7058');
  g.strokeStyle=cream;g.lineWidth=1.2;sline(g,-11,-23,-8,-28);g.restore();
  const gun=DOG_CANNON,kick=Math.max(0,Math.min(1,(p?.gunKick||0)/gun.recoilMs));
  const aim=Number.isFinite(p?.aim)?p.aim:face<0?Math.PI:0;
  g.save();g.translate(gun.x*face,gun.y);g.rotate(aim);g.scale(1,Math.cos(aim)<0?-1:1);g.translate(-kick*2.5,0);
  g.lineWidth=1.55;g.strokeStyle=INK;
  spoly(g,[[-8,-3],[-4,-6],[5,-6],[9,-3],[9,2],[4,4],[-5,4],[-8,2]],'#607876');
  spoly(g,[[6,-3],[gun.length,-3],[gun.length,2],[6,2]],'#455652');
  g.fillStyle='#e8b85e';g.fillRect(11,-3,2.5,5);g.fillStyle='#adc4af';g.fillRect(7,-2,gun.length-9,1);
  if(lvl>=3){spoly(g,[[-5,-5],[-4,-8],[1,-8],[2,-5]],'#d6aa63');}
  if(lvl>=5){const end=gun.length;spoly(g,[[end-6,-4],[end,-4],[end,3],[end-6,3]],'#ad8b55');g.fillStyle=INK;g.fillRect(end-4,-2,1.4,3);}
  scircle(g,-3,.6,2.8,PET_TRIM.brass);
  if(kick>.35){g.globalAlpha=kick;spoly(g,[[gun.length+1,-1],[gun.length+5,-3],[gun.length+11,0],[gun.length+5,2],[gun.length+1,1]],'#ffda72');}
  g.restore();
}
function drawClawCat(g,lvl,face,phase,p,skin){
  const swipe=Math.max(0,Math.min(1,(p?.swipeT||0)/CAT_SWIPE_MS)),reach=Math.sin(swipe*Math.PI);
  const leap=Math.max(0,Math.min(1,p?.pounce||0)),step=Math.sin(phase)*(p?.walk??1),perch=p?.menuPerch||0;
  const coat=skin?.coat||'#88989c',dark=skin?.dark||PET_TRIM.dark,bib=skin?.light||PET_TRIM.ivory;
  g.save();g.translate(0,-leap*5);g.scale(face,1);g.rotate(leap*-.13);g.lineWidth=1.55;g.strokeStyle=INK;
  const tail=Math.sin(phase*.46+(p?.menuTime||0))*(perch?1:2.4);
  g.beginPath();g.moveTo(-10,-9);g.bezierCurveTo(-23,-8,-18,-20,-24,-23+tail);
  g.quadraticCurveTo(-28,-25+tail,-25,-19+tail);g.bezierCurveTo(-21,-15,-25,-3,-10,-5);
  g.closePath();g.fillStyle=dark;g.fill();g.stroke();
  const striking=reach>.12,farPaw=p?.swipeSide<0;
  const aim=Number.isFinite(p?.aim)?p.aim:face<0?Math.PI:0;
  const pawX=6+reach*17*Math.cos(aim)*face,pawY=-9+reach*(12*Math.sin(aim)-3);
  const forepaw=(x,y,fur)=>{
    g.strokeStyle=INK;g.lineWidth=4.8;sline(g,x,y,pawX,pawY);
    g.strokeStyle=fur;g.lineWidth=2.9;sline(g,x,y,pawX,pawY);
  };
  petLeg(g,-7,-8,2*step,'#606e70',bib);
  if(striking&&farPaw)forepaw(5,-10,'#a7aaa1');else petLeg(g,5,-8,-2*step,'#606e70',bib);
  g.beginPath();g.moveTo(-13,-12);g.quadraticCurveTo(-11,-19,-3,-17);g.quadraticCurveTo(4,-16,8,-19);
  g.lineTo(12,-13);g.quadraticCurveTo(8,-7,3,-6);g.lineTo(-9,-6);g.quadraticCurveTo(-15,-6,-13,-12);g.closePath();g.fillStyle=coat;g.fill();g.stroke();
  if(skin?.id==='cat_calico'){
    g.fillStyle=skin.trim;g.beginPath();g.ellipse(-7,-12,5,4.2,-.3,0,7);g.fill();
    g.fillStyle=dark;g.beginPath();g.ellipse(1,-13,3,3.6,.2,0,7);g.fill();
  }else{
    g.lineWidth=1.7;g.strokeStyle=dark;sline(g,-8,-15,-6,-11);sline(g,-4,-16,-2,-13);
  }
  petLeg(g,-9,-8,-2.3*step-leap*2,coat,bib);
  if(striking&&!farPaw)forepaw(6,-10,bib);
  else petLeg(g,6,-8,2.3*step+leap*2,bib,coat);
  g.strokeStyle=INK;g.lineWidth=1.55;
  spoly(g,[[5,-15],[10,-18],[15,-13],[10,-8],[7,-10]],skin?.trim||(lvl>=4?'#bc7a4c':PET_TRIM.teal));
  if(skin?.uniform)drawGuardPatch(g,-3,-13,.88);
  if(skin?.id==='cat_scout'){
    g.save();g.lineWidth=1.25;
    spoly(g,[[-6,-18],[4,-19],[9,-14],[4,-8],[-4,-9]],'#6c7d56');
    spoly(g,[[-4,-19],[0,-19],[5,-9],[2,-8]],'#c18953');
    spoly(g,[[-10,-18],[-2,-18],[-1,-10],[-6,-8],[-11,-10]],skin.trim);
    spoly(g,[[-11,-18],[-2,-19],[-1,-15],[-6,-13],[-11,-14]],'#bb8050');
    g.fillStyle=PET_TRIM.brass;g.fillRect(-7,-15,2.5,3);g.restore();
  }
  if(lvl>=3){g.fillStyle=PET_TRIM.brass;g.fillRect(9,-13,2.7,2.7);}
  spoly(g,[[4,-20],[3,-29],[10,-25],[14,-25],[20,-30],[20,-22],[22,-19],[19,-14],[14,-12],[8,-14]],coat);
  if(skin?.id==='cat_calico'){
    g.fillStyle=skin.trim;g.beginPath();g.moveTo(5,-27);g.lineTo(11,-24);g.quadraticCurveTo(15,-18,6,-17);g.closePath();g.fill();
  }
  g.fillStyle='#c8a08b';g.beginPath();g.moveTo(5,-26);g.lineTo(8,-24);g.lineTo(6,-23);g.fill();
  g.beginPath();g.moveTo(18,-27);g.lineTo(18,-23);g.lineTo(15,-23);g.fill();
  g.fillStyle=bib;g.beginPath();g.ellipse(16,-15.7,4.4,2,0,0,7);g.fill();
  g.strokeStyle=dark;g.lineWidth=1.35;sline(g,10,-24,12,-21);sline(g,6,-18,9,-17);
  scircle(g,15,-20,1.8,'#ddd783');g.fillStyle=INK;g.fillRect(15,-21,1,2.3);g.fillRect(18,-17.5,2.4,1.4);
  g.lineWidth=.85;sline(g,19,-16,24,-16.7);sline(g,18,-14.8,23,-13.4);
  if(skin?.id==='cat_scout'){
    g.strokeStyle=INK;g.lineWidth=1.15;
    spoly(g,[[5,-24],[-1,-25],[-6,-22],[-2,-20],[5,-22]],'#617151');
    spoly(g,[[4,-25],[13,-26],[20,-25],[20,-22],[14,-23],[5,-21]],'#829566');
    g.fillStyle=PET_TRIM.brass;g.fillRect(7,-24.4,2.3,2.2);
  }
  if(lvl>=5){g.strokeStyle='#e7bc75';g.lineWidth=1.7;sline(g,5,-11,8,-12);sline(g,-11,-3,-8,-3);}
  g.restore();
  if(swipe<=0)return;
  g.save();g.translate(0,-11-leap*5);g.rotate(aim);g.scale(1,(p.swipeSide||1)*(Math.cos(aim)<0?-1:1));
  g.globalAlpha=Math.min(1,swipe*2.5);g.lineWidth=.6;g.strokeStyle='#aa8059';g.fillStyle='#fff4ce';
  for(let i=0;i<3;i++){
    const start=23+i*3.4,tip=start+4+reach*4;
    g.beginPath();g.moveTo(start,-9+i*.8);g.quadraticCurveTo(tip+1,-5,tip,4+i*1.3);
    g.quadraticCurveTo(tip-2,-4,start,-9+i*.8);g.closePath();g.fill();g.stroke();
  }
  g.restore();
}
function drawMineParrot(g,lvl,face,phase,p,skin){
  const perch=Math.min(1,Math.max(0,p?.menuPerch||0)),air=1-perch;
  const beat=Math.sin(phase*1.6);
  g.save();g.scale(face,1);g.strokeStyle=INK;g.lineWidth=1.65;
  // The tail drops as the claws take weight. Both sets of toes reach y=0 on the perch.
  const tailY=-3+perch*8;
  spoly(g,[[-5,-13],[-11,-9],[-23,tailY],[-23,tailY+2],[-12,-3],[-3,-8]],skin?.coat||'#608b87');
  spoly(g,[[-5,-12],[-8,-6],[-17,tailY+4],[-19,tailY+5],[-16,-3]],skin?.dark||'#44615e');
  if(skin?.id==='parrot_macaw')spoly(g,[[-6,-11],[-10,-5],[-27,tailY+9],[-25,tailY+4]],skin.dark);
  g.lineWidth=1.7;g.strokeStyle='#796543';
  for(const side of [-1,1]){
    const hip=side*3,ankle=hip-air*4,foot=-5+perch*5;
    sline(g,hip,-10,ankle,foot-2);
    g.beginPath();g.moveTo(ankle-2,foot-.1);g.quadraticCurveTo(ankle,foot-3,ankle+3,foot);g.stroke();
  }
  g.save();g.translate(0,beat*.8*air);g.strokeStyle=INK;g.lineWidth=1.65;
  g.beginPath();g.moveTo(-9,-12);g.quadraticCurveTo(-11,-20,0,-21);
  g.lineTo(9,-23);g.quadraticCurveTo(14,-15,7,-9);g.quadraticCurveTo(-2,-4,-9,-12);
  g.closePath();g.fillStyle=skin?.trim||'#dbab5e';g.fill();g.stroke();
  // A compact mine satchel hangs under the chest, clear of the wing silhouette.
  if(skin?.id==='parrot_macaw'){
    spoly(g,[[0,-21],[4,-22],[10,-14],[8,-10],[4,-12]],'#8f5735');
    spoly(g,[[0,-15],[9,-16],[11,-11],[9,-6],[1,-5],[-1,-9]],'#975530');
    spoly(g,[[0,-16],[9,-16],[10,-13],[5,-10],[0,-11]],'#c38a53');
  }else spoly(g,[[2,-15],[8,-15],[9,-9],[6,-6],[1,-7],[0,-11]],PET_TRIM.teal);
  g.fillStyle=PET_TRIM.brass;g.fillRect(3,-12,lvl>=3?4:2,2);
  if(skin?.uniform)drawGuardPatch(g,5,-11,.82);
  g.beginPath();g.moveTo(1,-20);g.quadraticCurveTo(-1,-27,5,-28);
  g.quadraticCurveTo(12,-32,16,-25);g.lineTo(15,-18);g.quadraticCurveTo(10,-14,4,-17);
  g.closePath();g.fillStyle=skin?.coat||'#54817a';g.fill();g.stroke();
  g.fillStyle=skin?.light||PET_TRIM.ivory;g.beginPath();g.ellipse(10,-21,4.9,4.15,-.2,0,7);g.fill();
  if(skin?.id==='parrot_kingfisher'){
    spoly(g,[[3,-26],[-6,-30],[-1,-30],[-3,-33],[5,-30],[9,-28]],skin.coat);
    spoly(g,[[15,-25],[26,-22],[16,-20]],skin.dark);
  }else{
    g.beginPath();g.moveTo(14,-25);g.quadraticCurveTo(23,-25,19,-16);
    g.quadraticCurveTo(18,-20,14,-20);g.closePath();g.fillStyle='#c78b50';g.fill();g.stroke();
  }
  g.fillStyle=INK;g.beginPath();g.arc(11,-23,1.35,0,7);g.fill();
  // A raised wing fans into three primaries and folds flat along the back on landing.
  g.save();g.translate(0,-17);g.rotate((.48+beat*.83)*air-.33*perch);
  spoly(g,[[3,0],[-2,-3],[-12,-6],[-22,-8],[-18,-3],[-23,-4],[-17,1],[-21,0],[-15,5],[-5,6],[1,4]],skin?.dark||'#476b6c');
  g.beginPath();g.moveTo(3,-1);g.quadraticCurveTo(-4,-7,-14,-5);
  g.lineTo(-10,0);g.lineTo(-12,0);g.quadraticCurveTo(-5,7,2,3);
  g.closePath();g.fillStyle=skin?.coat||'#73a294';g.fill();g.stroke();
  if(skin?.id==='parrot_macaw'){g.strokeStyle=skin.trim;g.lineWidth=3;sline(g,-12,-4,-8,1);sline(g,-8,-3,-5,2);}
  g.strokeStyle=PET_TRIM.ivory;g.lineWidth=1.45;sline(g,-10,-3,-5,0);
  if(lvl>=3)sline(g,-6,-3,-2,-.5);
  if(lvl>=5){g.strokeStyle=PET_TRIM.brass;sline(g,-13,1,-8,4);}
  g.restore();g.restore();g.restore();
}
function drawBroodHen(g,lvl,face,phase,skin){
  const gait=Math.sin(phase*1.4),bob=Math.abs(gait);
  g.save();g.scale(face,1);g.lineWidth=1.75;
  for(const side of [-1,1]){
    const hip=side*4,step=side*gait*2.6,toe=hip+step,foot=3-Math.max(0,side*gait)*1.45;
    g.strokeStyle=side<0?'#896846':'#ab703e';
    sline(g,hip,-7,hip+1,-2);sline(g,hip+1,-2,toe,foot);
    sline(g,toe-2.5,foot+1,toe+1,foot);sline(g,toe,foot,toe+4,foot+.5);
  }
  g.translate(0,-bob*.8);g.strokeStyle=INK;g.lineWidth=1.65;
  // A fan-shaped dark tail and a red comb are legible at normal arena scale.
  g.save();g.translate(-9,-14);g.rotate(gait*.08);
  spoly(g,[[1,4],[-7,0],[-13,-7],[-8,-6],[-12,-12],[-6,-10],[-8,-15],[-3,-11],[3,-2]],skin?.dark||PET_TRIM.dark);
  g.restore();
  g.beginPath();g.moveTo(-14,-14);g.quadraticCurveTo(-16,-23,-5,-22);
  g.quadraticCurveTo(4,-20,6,-27);g.lineTo(13,-24);g.quadraticCurveTo(16,-12,8,-7);
  g.quadraticCurveTo(-6,0,-14,-14);g.closePath();g.fillStyle=skin?.coat||'#eedbbb';g.fill();g.stroke();
  // A scalloped wing over a little egg basket; higher tiers add hardware to its strap.
  spoly(g,[[-11,-15],[0,-15],[1,-10],[-1,-6],[-9,-6],[-12,-10]],'#b98c57');
  g.strokeStyle='#77583c';g.lineWidth=1.1;sline(g,-10,-9,-1,-9);sline(g,-7,-14,-6,-7);sline(g,-3,-14,-3,-7);
  g.strokeStyle=INK;g.lineWidth=1.6;
  g.beginPath();g.moveTo(-11,-18);g.quadraticCurveTo(-2,-22,4,-16);
  g.quadraticCurveTo(5,-12,-1,-9);g.lineTo(-2,-11);g.lineTo(-6,-10);g.lineTo(-6,-12);g.lineTo(-11,-12);
  g.closePath();g.fillStyle=skin?.trim||'#cc9867';g.fill();g.stroke();
  if(skin?.uniform)drawGuardPatch(g,-4,-15,.89);
  if(skin?.id==='chicken_guard'){
    g.save();g.lineWidth=1.35;
    spoly(g,[[-10,-21],[-2,-23],[5,-19],[4,-15],[-3,-13],[-11,-16]],skin.dark);
    spoly(g,[[-9,-21],[-1,-23],[5,-19],[4,-17],[-3,-16],[-10,-18]],skin.trim);
    g.strokeStyle='#bec5ac';g.lineWidth=1.2;sline(g,-7,-20,-2,-21);
    g.fillStyle=PET_TRIM.brass;g.fillRect(0,-19.5,2.5,2.4);g.restore();
  }else if(skin?.id==='chicken_speckled'){
    g.fillStyle=skin.light;
    for(const [x,y] of [[-8,-16],[-4,-18],[0,-15],[-5,-13],[5,-10],[8,-13]]){
      g.beginPath();g.ellipse(x,y,1.5,1,-.45,0,7);g.fill();
    }
  }
  if(lvl>=3){g.fillStyle=PET_TRIM.brass;g.fillRect(-10,-10,3,2);}
  g.save();g.translate(9+gait*.65,-24);g.rotate(gait*.045);
  spoly(g,[[-5,-1],[-7,-5],[-4,-6],[-5,-9],[-2,-9],[0,-12],[2,-8],[5,-10],[6,-7],[4,-3]],'#aa4f3d');
  g.beginPath();g.moveTo(-6,1);g.quadraticCurveTo(-6,-6,0,-6);
  g.quadraticCurveTo(8,-7,7,2);g.lineTo(6,6);g.lineTo(3,5);g.lineTo(2,8);g.lineTo(0,6);g.lineTo(-2,8);g.lineTo(-5,5);
  g.closePath();g.fillStyle=skin?.light||'#fcf0d5';g.fill();g.stroke();
  g.fillStyle='#af503b';g.beginPath();g.ellipse(5,4,1.8,3.1,-.2,0,7);g.fill();g.stroke();
  spoly(g,[[6,-2],[12,.2],[6,2.5]],'#dca155');
  g.fillStyle=INK;g.beginPath();g.arc(3,-2,1.35,0,7);g.fill();
  if(skin?.id==='chicken_guard'){
    g.lineWidth=1.35;
    spoly(g,[[-8,-4],[-7,-8],[-2,-10],[4,-9],[7,-7],[7,-5],[10,-4],[9,-3],[0,-4],[-4,-3],[-5,1],[-8,1]],skin.trim);
    g.strokeStyle='#bdcab4';g.lineWidth=1.2;sline(g,-5,-7,-1,-8);
    g.fillStyle=PET_TRIM.brass;g.fillRect(-6.8,-4,2.5,2.5);
  }
  if(lvl>=5){g.strokeStyle=PET_TRIM.teal;g.lineWidth=2;sline(g,-4,5,0,7);sline(g,0,7,3,5);}
  g.restore();g.restore();
}
function drawMolePet(g,lvl,face,phase,p,skin){
  g.save();g.lineWidth=PET_TRIM.line;g.strokeStyle=INK;
  if(p?.state==='down'){
    const wobble=Math.sin(phase*1.7);g.translate(0,wobble*.9);
    g.beginPath();g.moveTo(-17,3);g.lineTo(-14,-1);g.quadraticCurveTo(-12,-7,-7,-6);
    g.quadraticCurveTo(-4,-13,3,-9);g.quadraticCurveTo(8,-10,10,-5);g.quadraticCurveTo(15,-4,17,3);
    g.closePath();g.fillStyle='#a78764';g.fill();g.stroke();
    g.strokeStyle='#79634d';g.lineWidth=1.15;sline(g,-11,0,-6,-3);sline(g,1,-4,5,-6);
  }else{
    if(p?.emergeT>0)g.translate(0,-Math.sin((1-p.emergeT/420)*Math.PI)*12);
    g.scale(face,1);const step=Math.sin(phase),fur=skin?.coat||'#8e7765';
    g.fillStyle=fur;g.beginPath();g.moveTo(-16,-10);g.quadraticCurveTo(-17,-21,-7,-22);
    g.quadraticCurveTo(5,-25,11,-17);g.quadraticCurveTo(15,-10,9,-5);g.quadraticCurveTo(-3,1,-13,-4);
    g.quadraticCurveTo(-17,-5,-16,-10);g.closePath();g.fill();g.stroke();
    spoly(g,[[-12,-6],[-7,-6],[-8+step,-1],[-13+step,0],[-14,-2]],'#6f5d50');
    spoly(g,[[-10,-21],[-5,-22],[-2,-8],[-5,-5],[-8,-7]],skin?.trim||PET_TRIM.teal);
    g.fillStyle=PET_TRIM.brass;g.fillRect(-8,-10,3,2.5);
    g.beginPath();g.moveTo(2,-18);g.quadraticCurveTo(9,-26,14,-18);g.lineTo(19,-14);
    g.quadraticCurveTo(17,-9,11,-9);g.lineTo(8,-7);g.quadraticCurveTo(1,-8,2,-18);g.closePath();g.fillStyle=skin?.light||'#b49a7e';g.fill();g.stroke();
    spoly(g,[[15,-15],[20,-17],[23,-15],[21,-12],[17,-12]],'#c18b79');
    g.fillStyle=INK;g.beginPath();g.arc(11.8,-17,1.15,0,7);g.fill();
    g.strokeStyle='#715e4a';g.lineWidth=1;sline(g,14,-12,21,-10);sline(g,15,-11,20,-8);
    // The digging paw stays broad enough for all three claw tips at combat scale.
    g.strokeStyle=INK;g.lineWidth=PET_TRIM.line;g.save();g.translate(step*.65,0);
    spoly(g,[[1,-9],[6,-10],[11,-7],[12,-3],[8,-1],[3,-3]],'#8d7663');
    for(let i=0;i<3;i++){g.fillStyle=PET_TRIM.ivory;g.beginPath();g.moveTo(8.2+i,-6+i*1.5);g.lineTo(14.2+i,-6+i*1.7);g.lineTo(10+i,-4.8+i*1.5);g.fill();}g.restore();
    if(skin?.uniform)drawGuardPatch(g,-10,-14,.85);
    if(skin?.id==='mole_engineer'){
      g.save();g.lineWidth=1.5;
      spoly(g,[[-21,-25],[-11,-28],[-6,-24],[-7,-10],[-19,-9],[-22,-13]],'#935d37');
      spoly(g,[[-22,-24],[-11,-27],[-9,-21],[-20,-18]],'#c79454');
      spoly(g,[[-21,-24],[-23,-29],[-20,-32],[-10,-33],[-7,-30],[-8,-26]],skin.trim);
      g.fillStyle=PET_TRIM.brass;g.fillRect(-16,-21,3.3,3.4);
      g.strokeStyle='#c8c09c';g.lineWidth=1.5;sline(g,-18,-31,-17,-26);sline(g,-12,-32,-11,-27);
      g.strokeStyle=skin.dark;g.lineWidth=2;sline(g,-18,-14,-12,-15);g.restore();
    }else if(skin?.id==='mole_geologist'){
      g.strokeStyle=INK;g.lineWidth=1.4;
      spoly(g,[[-15,-17],[-7,-18],[-5,-11],[-9,-8],[-15,-10]],'#987553');
      spoly(g,[[-14,-21],[-11,-24],[-7,-22],[-8,-17],[-13,-16]],'#b7cac0');
      g.strokeStyle='#e5dfc5';g.lineWidth=1.1;sline(g,-12,-20,-9,-21);
      g.strokeStyle=INK;g.lineWidth=PET_TRIM.line;
    }
    g.fillStyle=skin?.trim||PET_TRIM.teal;g.beginPath();g.moveTo(-7,-21);g.quadraticCurveTo(-8,-31,1,-32);
    g.quadraticCurveTo(10,-33,12,-23);g.lineTo(15,-22);g.lineTo(15,-20);g.lineTo(-7,-19);g.closePath();g.fill();g.stroke();
    g.lineWidth=1.1;g.strokeStyle=PET_TRIM.dark;sline(g,-6,-22,11,-24);
    g.strokeStyle=INK;scircle(g,7.5,-26,lvl>=3?3:2.25,lvl>=3?PET_TRIM.brass:'#baa485');
    if(lvl>=5){g.fillStyle=PET_TRIM.ivory;g.beginPath();g.arc(7.7,-26.4,1.5,0,7);g.fill();}
  }
  g.restore();
}
function drawPet(g, x, y, type, lvl, face, phase, p) {
  g.save(); g.translate(x, y); g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = INK; g.lineWidth = 2.2;
  if(p?.type===type&&!p.menuScene&&p.state!=='down'){
    const airborne=type==='parrot',radius=airborne?10:type==='boar'?19:14;
    g.save();g.fillStyle='rgba(69,55,36,.15)';g.beginPath();g.ellipse(0,airborne?8:3,radius,airborne?2.6:3.2,0,0,Math.PI*2);g.fill();g.restore();
  }
  // An explicit null lets the fitting room show the original while a skin is equipped.
  const skinId=p&&Object.hasOwn(p,'_skinId')?p._skinId:
    (typeof campProfile==='undefined'?null:campProfile.wardrobe?.petLooks?.[type]);
  const choice=skinId&&petSkinById.get(skinId),skin=choice?.pet===type?choice:null;
  switch(type){
    case 'dog':drawGunnerDog(g,lvl,face,phase,p,skin);break;
    case 'cat':drawClawCat(g,lvl,face,phase,p,skin);break;
    case 'parrot':drawMineParrot(g,lvl,face,phase,p,skin);break;
    case 'boar':drawBoarPet(g,lvl,face,phase,p,skin);break;
    case 'chicken':drawBroodHen(g,lvl,face,phase,skin);break;
    case 'mole':drawMolePet(g,lvl,face,phase,p,skin);break;
  }
  g.restore();
}

function drawItemIcon(g, key, x, y, sc) {
  g.save(); g.translate(x, y); g.scale(sc, sc);
  g.strokeStyle = INK; g.lineWidth = 2.2; g.lineJoin = "round"; g.lineCap = "round";
  if (key === "nade") {                                   // граната-лимонка
    g.beginPath(); g.ellipse(0, 1, 8, 9, 0, 0, 7);
    g.fillStyle = "#4e8f4a"; g.fill(); g.stroke();
    g.lineWidth = 1.3;
    for (let i = -1; i <= 1; i++) { sline(g, -7, i * 4.5, 7, i * 4.5); sline(g, i * 4.5, -7, i * 4.5, 8); }
    g.lineWidth = 2.2;
    spoly(g, [[-4, -8], [4, -8], [3, -12], [-3, -12]], "#6f6a5a");   // горловина
    sline(g, 3, -12, 8, -6);                                          // рычаг
    g.beginPath(); g.arc(-5, -13, 3, 0, 7); g.stroke();               // кольцо
  } else if (key === "mine") {                            // мина с усиками
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI + i * Math.PI / 5;
      sline(g, Math.cos(a) * 6, Math.sin(a) * 6 - 1, Math.cos(a) * 11, Math.sin(a) * 11 - 2);
    }
    g.beginPath(); g.arc(0, 0, 7.5, 0, 7);
    g.fillStyle = "#c8402c"; g.fill(); g.stroke();
    g.fillStyle = "#ffe0b0"; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill();
  } else if (key === "ice") {                             // огранённый морозный кристалл
    g.strokeStyle="#367e99";g.lineWidth=1.5;
    spoly(g,[[-11,4],[-10,-5],[-5,-9],[0,3],[-4,11]],"#8dd4e0");
    spoly(g,[[3,9],[5,-5],[11,-8],[12,4],[7,11]],"#b5e9ef");
    spoly(g,[[0,-14],[6,-6],[5,7],[0,13],[-5,7],[-6,-6]],"#c8f3f5");
    g.lineWidth=1;g.strokeStyle="#62adc7";sline(g,0,-14,-1,5);sline(g,-1,5,0,13);sline(g,-6,-6,-1,5);sline(g,6,-6,-1,5);
    g.strokeStyle="#fffdf4";g.lineWidth=1.6;sline(g,1,-10,4,-6);sline(g,4,-6,3,0);
    sline(g,-12,-11,-8,-11);sline(g,-10,-13,-10,-9);
  } else {                                                // кристалл опыта
    spoly(g, [[0, -11], [7, -2], [4, 9], [-4, 9], [-7, -2]], "#e8c247");
    g.lineWidth = 1.4;
    sline(g, 0, -11, 0, 9); sline(g, -7, -2, 7, -2);
    g.lineWidth = 2.2;
  }
  g.restore();
}

const CHICK = {
  red:    { body: "#e8907c", shell: "#f0b5a4", accent: "#c8402c" },
  green:  { body: "#a8d69c", shell: "#c2e3b8", accent: "#4e8f4a" },
  yellow: { body: "#f2d472", shell: "#f7e3a0", accent: "#e08a2a" },
};
function drawEgg(g, e) {
  const w = Math.sin(e.wob) * (e.t < 900 ? .16 : .05);
  g.save(); g.translate(e.x, e.y); g.rotate(w);
  const C2 = CHICK[e.kind] || CHICK.yellow;
  g.strokeStyle = INK; g.lineWidth = PET_TRIM.line; g.fillStyle = C2.shell;
  g.beginPath(); g.ellipse(0, -7, 6, 8, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = C2.accent; g.globalAlpha = .55;             // крапинки
  g.beginPath(); g.arc(-2, -9, 1.2, 0, 7); g.fill();
  g.beginPath(); g.arc(2.4, -6, 1, 0, 7); g.fill();
  g.beginPath(); g.arc(0, -12, .9, 0, 7); g.fill();
  g.globalAlpha = 1;
  if (e.t < 900) { g.lineWidth = 1.6; sline(g, -5, -8, -1, -5); sline(g, -1, -5, 3, -9); }
  g.restore();
}
function drawChick(g,c){
  const colors=CHICK[c.kind]||CHICK.yellow,step=Math.sin(c.phase*1.8),bob=Math.abs(step);
  g.save();g.translate(c.x,c.y);g.scale(c.face,1);g.lineWidth=1.4;g.strokeStyle='#9b7247';
  for(const side of [-1,1]){
    const foot=side*(2.5+step*2),h=2-Math.max(0,side*step);
    sline(g,side*2,-4,foot,h);sline(g,foot-1,h,foot+2.3,h+.4);
  }
  g.translate(0,-bob);g.strokeStyle=INK;g.lineWidth=1.55;
  g.beginPath();g.moveTo(-7,-8);g.lineTo(-10,-13);g.lineTo(-5,-12);
  g.quadraticCurveTo(-4,-16,1,-16);g.quadraticCurveTo(3,-21,6,-20);
  g.lineTo(5,-18);g.quadraticCurveTo(12,-18,10,-11);g.quadraticCurveTo(9,-6,4,-4);
  g.quadraticCurveTo(-3,-1,-7,-8);g.closePath();g.fillStyle=colors.body;g.fill();g.stroke();
  g.fillStyle=PET_TRIM.ivory;g.beginPath();g.ellipse(6,-10,3,3.8,.22,0,7);g.fill();
  spoly(g,[[8,-13],[13,-11.7],[8,-10]],'#dba057');
  g.fillStyle=INK;g.beginPath();g.arc(6.4,-14,1,0,7);g.fill();
  if(c.kind==='red'){
    spoly(g,[[-9,-15],[-4,-17],[-1,-14],[-1,-7],[-6,-5],[-9,-8]],'#a65445');
    g.strokeStyle=PET_TRIM.brass;g.lineWidth=2;sline(g,-7,-10,-2,-12);
    g.strokeStyle=INK;g.lineWidth=1.3;g.beginPath();g.moveTo(-6,-15);g.quadraticCurveTo(-9,-21,-11,-17);g.stroke();
    const spark=1.4+Math.abs(step)*.65;g.fillStyle='#e9ab54';g.beginPath();g.arc(-11,-17,spark,0,7);g.fill();
  }else if(c.kind==='green'){
    spoly(g,[[-7,-12],[-4,-14],[1,-13],[2,-7],[-1,-5],[-7,-6]],PET_TRIM.teal);
    g.strokeStyle='#faf0cf';g.lineWidth=1.7;sline(g,-3,-11.5,-3,-7);sline(g,-5.3,-9.3,-.8,-9.3);
  }else{
    const swing=Math.max(0,Math.min(1,(c.slash||0)/200));
    g.save();g.translate(4,-7);g.rotate(-.5-.95*Math.sin(swing*Math.PI));
    g.strokeStyle=INK;g.lineWidth=1.2;
    spoly(g,[[1,-1],[8,-3],[12,-2],[7,1],[2,1]],'#cad1bd');
    g.strokeStyle='#a87e43';g.lineWidth=2;sline(g,1,-2,2,2);sline(g,-2,1,1,0);g.restore();
    if(swing>0){g.strokeStyle='#b58454';g.globalAlpha=swing;g.lineWidth=1.3;g.beginPath();g.arc(4,-8,12,-1.25,.2);g.stroke();}
  }
  g.restore();
}

function drawTurret(g, tu) {
  g.save(); g.translate(tu.x, tu.y); g.strokeStyle = INK; g.lineWidth = 2.2;
  sline(g, -7, 6, 0, -4); sline(g, 7, 6, 0, -4); sline(g, 0, 8, 0, -4);
  scircle(g, 0, -7, 6, "#c9b48f");
  g.save(); g.rotate(tu.a);
  spoly(g, [[3, -9], [17, -8.6], [17, -5.6], [3, -5]], "#7b6a52");
  g.restore(); g.restore();
}
