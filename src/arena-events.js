"use strict";
// Four optional objectives per campaign. Stage time, not wall time, owns the deadline.
const ARENA_EVENT_STAGES=[2,7,12,17],ARENA_EVENT_OPEN=13000,ARENA_EVENT_CLOSE=53000;
const ARENA_EVENT_RULES={
 outpost:{title:['Форпост','Outpost'],task:['Удерживай круг','Hold the zone'],radius:84,required:4500},
 chest:{title:['Золотой сундук','Golden chest'],task:['Забери сундук','Take the chest'],radius:40,required:1},
 ambush:{title:['Засада','Ambush'],task:['Победи отряд','Defeat the squad'],guards:['basic','runner','basic','runner'],required:4},
 hunt:{title:['Охота','Hunt'],task:['Победи цель','Defeat the target'],guards:['tank'],required:1},
 fog:{title:['Туман','Fog'],task:['Продержись','Survive'],required:12000}
};
function arenaEventTitle(kind){return gameText(...ARENA_EVENT_RULES[kind].title);}
function arenaEventTask(kind){return gameText(...ARENA_EVENT_RULES[kind].task);}
function arenaEventReady(){
 return running&&!paused&&!P.runWon&&P.hp>0&&!stageBoss&&!dragonFinale&&!bossLootLocked()&&
  (typeof Playables==='undefined'||!Playables.blocked);
}
function arenaEventTarget(){
 const q=P.arenaEvent;
 if(!q||q.status!=='active'||q.stage!==P.stage||q.kind==='fog')return null;
 if(!ARENA_EVENT_RULES[q.kind].guards)return q;
 let nearest=null,d=Infinity;
 for(const e of enemies)if(e.huntStage===q.stage&&e.hp>0&&!e.rewarded){
  const n=dist(P,e);if(n<d){nearest=e;d=n;}
 }
 return nearest;
}
// Prefer a clear path to the objective. Keep supplies and each wave of the
// ambush separated, including when a player waits in a corner of the map.
function arenaEventSpot(angle,radius,guards){
 const clearance=guards?22:radius;
 const delivery=weaponDelivery&&['flying','ground'].includes(weaponDelivery.state)?weaponDelivery:null;
 let fallback=null;
 for(const range of guards?[310,375,250]:[245,305,185]){
  for(let i=0;i<24;i++){
   const a=angle+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12;
   const point={x:P.x+Math.cos(a)*range,y:P.y+Math.sin(a)*range};
   if(!petPathClear(point.x,point.y,point.x,point.y,clearance))continue;
   if(guards&&enemies.some(e=>e.huntStage===P.stage&&dist(point,e)<95))continue;
   if(!guards&&((delivery&&dist(point,delivery)<radius+65)||
      (P.economy?.caravan&&dist(point,P.economy.caravan)<radius+60)||
      chests.some(c=>dist(point,c)<radius+35)||arenaSecrets.some(s=>dist(point,s)<radius+s.r)))continue;
   if(petPathClear(P.x,P.y,point.x,point.y,P.r))return point;
   if(!fallback)fallback=point;
  }
 }
 if(fallback)return fallback;
 const spot=enemyFreePoint(P.x+Math.cos(angle)*260,P.y+Math.sin(angle)*260,clearance);
 return {x:spot.x,y:spot.y};
}
function arenaEventGuard(kind,point){
 spawn(kind);
 const e=enemies[enemies.length-1];
 e.x=e.lx=point.x;e.y=e.ly=point.y;e.huntStage=P.stage;
 if(point.hp!==undefined)e.hp=Math.min(e.maxhp,point.hp);
 enemyResolveRocks(e);
}
function newArenaEvent(kind,started,x,y){
 const rule=ARENA_EVENT_RULES[kind];
 return {kind,stage:P.stage,status:'active',started,age:0,duration:kind==='fog'?rule.required:ARENA_EVENT_CLOSE-started,
  held:0,required:rule.required,radius:rule.radius||0,x,y,hp:0,maxhp:0,resultAge:0,reward:0};
}
function syncArenaHuntTarget(q){
 const e=arenaEventTarget();if(!e)return;
 q.x=e.x;q.y=e.y;q.hp=e.hp;q.maxhp=e.maxhp;
}
function startArenaEvent(kind){
 if(!arenaEventReady()||ult.on||!ARENA_EVENT_STAGES.includes(P.stage)||P.stageMs<ARENA_EVENT_OPEN||
    P.stageMs>=ARENA_EVENT_CLOSE||P.arenaEvent||P.arenaEventHistory.some(h=>h.stage===P.stage))return false;
 const options=Object.keys(ARENA_EVENT_RULES).filter(k=>!P.arenaEventHistory.some(h=>h.kind===k)&&
  (k!=='fog'||((P.stage!==2||kind==='fog')&&P.stageMs+12000<=ARENA_EVENT_CLOSE)));
 if(!options.length)return false;
 if(kind===undefined)kind=options[Math.floor(Math.random()*options.length)];
 if(!options.includes(kind))return false;
 const rule=ARENA_EVENT_RULES[kind],angle=rnd(0,Math.PI*2);
 const spot=rule.radius?arenaEventSpot(angle,rule.radius,false):P;
 const q=P.arenaEvent=newArenaEvent(kind,P.stageMs,spot.x,spot.y);
 P.arenaEventHistory.push({stage:P.stage,kind});
 if(rule.guards){
  rule.guards.forEach((type,i)=>arenaEventGuard(type,arenaEventSpot(angle+i*Math.PI/2,0,true)));
  syncArenaHuntTarget(q);
 }
 requestRunCheckpoint();
 return true;
}
function finishArenaEvent(q,success){
 if(q.status!=='active'||q.stage!==P.stage)return;
 q.status=success?'won':'expired';q.resultAge=0;
 for(const e of enemies)if(e.huntStage===q.stage)delete e.huntStage;
 if(success){
  q.held=q.required;q.reward=creditEventParts(q.stage);
  if(q.reward)SFX.pickup?.(P.x);
 }
 requestRunCheckpoint();
}
// Called by popEnemy only once, including kills by pets, an ultimate or the compass.
function arenaHuntDefeated(e){
 const q=P.arenaEvent;
 if(!q||q.status!=='active'||e.huntStage!==q.stage||P.stage!==q.stage||!ARENA_EVENT_RULES[q.kind].guards)return;
 delete e.huntStage;
 if(P.stageMs>=ARENA_EVENT_CLOSE){finishArenaEvent(q,false);return;}
 q.held++;q.hp=0;
 if(q.held===q.required)finishArenaEvent(q,true);
 else{syncArenaHuntTarget(q);requestRunCheckpoint();}
}
function updateArenaEvents(dt){
 if(P.arenaEvent&&P.arenaEvent.stage!==P.stage)P.arenaEvent=null;
 if(!arenaEventReady()||!ARENA_EVENT_STAGES.includes(P.stage))return;
 let q=P.arenaEvent;
 if(!q){
  // A legacy save loaded at the end of a wave must not get an impossible task.
  if(P.stageMs>=ARENA_EVENT_OPEN&&P.stageMs<=ARENA_EVENT_CLOSE-12000)startArenaEvent();
  return;
 }
 if(q.status!=='active'){
  if(!ult.on)q.resultAge+=dt;
  if(q.resultAge>=2300)P.arenaEvent=null;
  return;
 }
 q.age=Math.max(0,Math.min(q.duration,P.stageMs-q.started));
 if(q.kind==='fog'){
  q.held=q.age;
  if(q.age>=q.required)finishArenaEvent(q,true);
  return;
 }
 if(P.stageMs>=ARENA_EVENT_CLOSE){finishArenaEvent(q,false);return;}
 if(ult.on)return;
 if(ARENA_EVENT_RULES[q.kind].guards){syncArenaHuntTarget(q);return;}
 if(dist(P,q)>q.radius)return;
 if(q.kind==='chest'||(q.held+=dt)>=q.required)finishArenaEvent(q,true);
}

// Regular enemies are transient in run saves. Persist just the marked squad
// so continuing a hunt never silently drops a target or respawns a defeated one.
function captureArenaEvents(){
 const record={history:P.arenaEventHistory.map(h=>({...h})),active:null};
 const q=P.arenaEvent;
 if(q?.status!=='active'||q.stage!==P.stage||P.stageMs<q.started||P.stageMs>=ARENA_EVENT_CLOSE)return record;
 const guards=[];
 if(ARENA_EVENT_RULES[q.kind].guards){
  for(const e of enemies)if(e.huntStage===q.stage&&e.hp>0&&!e.rewarded){
   guards.push({kind:e.kind,hp:e.hp,x:Math.max(0,Math.min(WORLD,e.x)),y:Math.max(0,Math.min(WORLD,e.y))});
  }
  if(guards.length!==q.required-q.held)return record;
 }
 record.active={kind:q.kind,stage:q.stage,started:q.started,held:q.held,
  x:Math.max(0,Math.min(WORLD,q.x)),y:Math.max(0,Math.min(WORLD,q.y)),guards};
 return record;
}
function validateArenaEvents(record,player,economy){
 const credits=economy?.events||[];
 const bad=()=>{throw Error('Invalid arena event');};
 if(record===undefined){if(credits.length)bad();return;}
 if(!record||!Array.isArray(record.history)||record.history.length>ARENA_EVENT_STAGES.length)bad();
 const stages=new Set(),kinds=new Set();
 for(const h of record.history){
  if(!h||!ARENA_EVENT_STAGES.includes(h.stage)||!Object.hasOwn(ARENA_EVENT_RULES,h.kind)||typeof h.kind!=='string'||
     stages.has(h.stage)||kinds.has(h.kind)||(!player.testRun&&h.stage>player.stage))bad();
  stages.add(h.stage);kinds.add(h.kind);
 }
 if(credits.some(stage=>!stages.has(stage)))bad();
 const a=record.active;
 if(a===null)return;
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=WORLD&&p.y>=0&&p.y<=WORLD;
 if(!point(a)||a.stage!==player.stage||!record.history.some(h=>h.kind===a.kind&&h.stage===a.stage)||
    credits.includes(a.stage)||!Number.isFinite(a.started)||a.started<ARENA_EVENT_OPEN||a.started>player.stageMs||
    player.stageMs>=ARENA_EVENT_CLOSE||!Array.isArray(a.guards))bad();
 const rule=ARENA_EVENT_RULES[a.kind];
 if(!Number.isFinite(a.held)||a.held<0||a.held>=rule.required||
   (a.kind==='fog'&&a.started+rule.required>ARENA_EVENT_CLOSE)||
   (a.kind==='chest'&&a.held!==0)||a.guards.length!==(rule.guards?rule.required-a.held:0))bad();
 const types=rule.guards?.slice()||[];
 for(const e of a.guards){
  if(!point(e)||!Number.isFinite(e.hp)||e.hp<=0||e.hp>150||!types.includes(e.kind))bad();
  types.splice(types.indexOf(e.kind),1);
 }
}
function restoreArenaEvents(record){
 P.arenaEventHistory=(record?.history||[]).map(h=>({stage:h.stage,kind:h.kind}));
 P.arenaEvent=null;
 const a=record?.active;
 if(!a)return;
 const q=P.arenaEvent=newArenaEvent(a.kind,a.started,a.x,a.y);
 q.held=a.held;q.age=Math.min(P.stageMs-q.started,q.duration);
 for(const e of a.guards)arenaEventGuard(e.kind,e);
 if(a.guards.length)syncArenaHuntTarget(q);
}
