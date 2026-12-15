'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const h=require('./arena-harness.cjs')();
h.box.assert=assert;
for(const name of ['hero-roles','camp-progress']){
 h.run(fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8'));
}
h.run(`
{
 // Keep the arena empty except for the opponents under test. Exercise the
 // regular update, collision, gear, XP, firing and boss progression paths.
 let seed=217;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function close(actual,expected){assert(Math.abs(actual-expected)<1e-6,actual+' != '+expected);}
 function begin(role){
  const funds=campProfile.parts;
  assert(campChoose('role',role));reset();running=true;paused=false;
  props=[];spawnT=eliteT=chestT=healT=1e8;
  assert.equal(P.role,role);assert.equal(campProfile.parts,funds,'Role selection must be free');
 }
 function advance(ms){while(ms>0){const step=Math.min(ms,16);update(step);ms-=step;}}
 function foe(d=125){
  spawn('basic');const e=enemies.at(-1);e.x=P.x+d;e.y=P.y;e.xp=1;return e;
 }
 function frag(){
  const e=foe();hit(e,e.hp,P.x,P.y);assert(e.rewarded);return e;
 }

 assert.equal(campProfile.role,'standard');
 begin('standard');
 assert.equal(P.hpMax,5);assert.equal(P.hp,5);
 assert.equal(P.speed,2.15);assert.equal(P.range,215);assert.equal(P.fireRate,620);
 assert(!campChoose('role','unknown'));assert(!campChoose('role','__proto__'));
 assert.equal(campProfile.role,'standard');
 hurtHero(1);assert.equal(P.hp,4);assert.equal(P.damageHits,1);
 for(let i=0;i<4;i++)frag();
 assert.equal(P.roleState.burst,0);
 const original=JSON.stringify(P);
 assert(campChoose('role','assault'));
 assert.equal(JSON.stringify(P),original,'Preferences cannot change the ongoing battle');
 const save=localStorage.setItem;localStorage.setItem=()=>{throw Error('Storage unavailable');};
 assert(!campChoose('role','guard'));assert.equal(campProfile.role,'assault');
 localStorage.setItem=save;assert(retryCampSave());

 begin('assault');
 close(P.range,215*.9);
 const one=frag();popEnemy(one);assert.equal(P.roleState.kills,1);
 ult.on=true;frag();ult.on=false;assert.equal(P.roleState.kills,1);
 frag();frag();hurtHero(.5);assert.equal(P.roleState.kills,3);
 assert.equal(P.roleState.burst,0);frag();assert.equal(P.roleState.kills,0);
 assert.equal(P.roleState.burst,4000);
 advance(120);const remaining=P.roleState.burst;close(remaining,3880);
 for(let i=0;i<5;i++)frag();
 assert.equal(P.roleState.kills,0);assert.equal(P.roleState.burst,remaining);
 paused=true;advance(1000);paused=false;assert.equal(P.roleState.burst,remaining);

 // Compare loaded and idle cadence using the emitted shots and beam damage,
 // including auxiliary cooldowns, at the same level with the same gear.
 P.gear.clip=1;applyGear();const target=foe();target.hp=1000;
 function volley(weapon,level){
  P.wtype=weapon;P.gear.gun=level;applyGear();
  P.backpackQueue=[];P.backpackCooldown=0;shots=[];shotT=0;
  const hp=target.hp;
  updateHeroFire(100);
  if(weapon==='laser'&&level===4){
   assert(P.laserBeam);assert(target.hp<hp);return target.hp-hp;
  }
  assert(shots.some(s=>s.source==='hand'));
  assert.equal(P.backpackCooldown,backpackSalvoCooldown(P.fireRate));
  return shotT+100;
 }
 const rifle=volley('basic',0),beam=volley('laser',4);
 assert.equal(P.roleState.burst,remaining);
 enemies=[];advance(remaining-1);close(P.roleState.burst,1);
 advance(1);assert.equal(P.roleState.burst,0);
 enemies=[target];close(rifle,volley('basic',0)/1.25);
 close(beam,volley('laser',4)*1.25);
 for(const w of [...ARSENAL_BRANCHES,...DROP_WEAPONS]){
  P.wtype=w;P.gear.gun=4;P.gear.scope=3;applyGear();applyGear();
  close(P.range,weaponStats(w).range*.9);
 }
 frag();assert.equal(P.roleState.kills,1);
 begin('assault');assert.equal(P.roleState.kills,0);assert.equal(P.roleState.burst,0);
 enterRunStage(5);const boss=stageBoss.enemy;boss.hp=0;popEnemy(boss);
 assert.equal(P.roleState.kills,0,'Boss kills cannot charge the burst');

 begin('guard');close(P.speed,2.15*.92);
 P.invT=100;hurtHero(1);assert.equal(P.roleState.shield,0);advance(100);
 hurtHero(0);hurtHero(NaN);hurtHero(.1,{},true);assert.equal(P.roleState.shield,0);
 hurtHero(999);assert(running);assert.equal(P.hp,5);assert.equal(P.damageHits,0);
 assert.equal(P.roleState.shield,25000);assert(P.roleState.flash>0);
 hurtHero(1);assert.equal(P.hp,5,'An overlapping hit must respect the post-block grace period');
 advance(2500);close(P.roleState.shield,22500);assert.equal(P.roleState.flash,0);
 hurtHero(.5,{},true);assert.equal(P.hp,4.5);assert.equal(P.damageHits,1);
 assert.equal(P.roleState.shield,25000,'The recharge restarts on real damage');
 advance(100);hurtHero(1);assert.equal(P.hp,4.5);close(P.roleState.shield,24900);
 paused=true;advance(3000);paused=false;close(P.roleState.shield,24900);
 advance(24899);close(P.roleState.shield,1);advance(1);assert.equal(P.roleState.shield,0);
 enterRunStage(10);bossHurtPlayer(2,{area:true});assert.equal(P.hp,4.5);
 assert.equal(P.roleState.shield,25000);
 stageBoss.enemy.hp=0;popEnemy(stageBoss.enemy);updateRunProgress(0);
 assert.equal(bossRunLog.at(-1).clean,true,'A shield block must preserve a clean encounter');
 begin('guard');assert.equal(P.roleState.shield,0);
 begin('scout');
 assert.equal(P.hp,4);assert.equal(P.hpMax,4);close(P.speed,2.15*1.1);
 advance(1000);close(ult.charge,1000);
 pointer.active=true;pointer.x=P.x+500;pointer.y=P.y;
 advance(1000);close(ult.charge,2350);assert(P.roleState.moving);
 pointer.x=P.x;pointer.y=P.y;advance(500);close(ult.charge,2850);assert(!P.roleState.moving);
 // Holding an unreachable destination at a map edge is not movement.
 P.x=P.r;pointer.x=-500;advance(500);close(ult.charge,3350);
 assert(!P.roleState.moving);pointer.x=1000;
 advance(16);assert(P.roleState.moving);
 const charge=ult.charge;frag();close(ult.charge-charge,ULT_PER_KILL);
 paused=true;advance(1000);paused=false;close(ult.charge,charge+ULT_PER_KILL);
 ult.charge=ULT_FULL-5;advance(16);assert.equal(ult.charge,ULT_FULL);
 startUlt();assert(ult.on);advance(100);assert.equal(ult.charge,0);
 for(const fps of [30,60,120]){
  begin('scout');
  pointer.active=true;pointer.x=P.x+500;pointer.y=P.y;
  const startX=P.x;
  // A held pointer does not earn the bonus while a prop blocks all movement.
  props=[{x:startX+P.r+50*.78,y:P.y,r:50,kind:'rock'}];
  for(let i=0;i<fps;i++)update(1000/fps);
  close(P.x,startX);close(ult.charge,1000);assert(!P.roleState.moving);
  props=[];
  for(let i=0;i<fps;i++)update(1000/fps);
  close(ult.charge,2350);assert(P.x>startX);assert(P.roleState.moving);
 }
 begin('scout');P.gear.helm=2;P.gear.boots=2;P.lvl=5;applyGear();applyGear();
 assert.equal(P.hpMax,7);assert.equal(P.hp,4);close(P.speed,(2.15+.42*2)*1.1*1.1);
 begin('standard');assert.equal(P.hpMax,5);assert.equal(P.speed,2.15);
 pointer.active=true;pointer.x=P.x+500;pointer.y=P.y;advance(1000);close(ult.charge,1000);
}
`);
console.log('PASS hero roles: selection, fresh starts, assault timing and cadence, shield recovery, clean bosses, movement and ultimate charge');
