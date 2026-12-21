"use strict";
// Simulation uses seconds and the last on-screen cast position, never wall-clock rewards.
function newFishingGame(route=0){
 return {route,tab:'play',phase:'idle',age:0,cast:.12,fish:-1,pressure:.5,progress:0,strain:0,
  held:false,pointer:null,receipt:null,token:null,preview:false,selected:-1,lock:0};
}
function fishingSkill(level,forge,rarity){
 return {band:.39+.04*level-.045*rarity,grace:1.55+.15*forge,duration:3.3+rarity*.8};
}
function fishingLane(value){return value<.47?0:value<.8?1:2;}
function castFishingLine(q,level,forge,roll=Math.random()){
 if(q.phase!=='idle')return;
 q.fish=q.route*3+fishingLane(q.cast);
 const spec=FISH_TYPES[q.fish];
 q.skill=fishingSkill(level,forge,q.fish%3);
 q.token={id:q.fish,grams:spec.min+Math.round((spec.max-spec.min)*roll*roll)};
 q.phase='cast';q.age=0;
}
function fishingTarget(q){
 return .5+(.105+.035*(q.fish%3))*Math.sin(q.age*1.72)+.047*Math.sin(q.age*3.4);
}
function advanceFishing(q,dt){
 q.age+=dt;
 if(q.phase==='idle'){
  q.cast=.5-.48*Math.cos(q.age*1.62+.66);
  return;
 }
 if(q.phase==='cast'){
  if(q.age>=.72){q.phase='fight';q.age=0;}
  return;
 }
 if(q.phase!=='fight')return;
 const {band,grace,duration}=q.skill;
 const delta=(q.held?.48:-.37)+.07*Math.sin(q.age*5+q.fish);
 q.pressure=Math.max(0,Math.min(1,q.pressure+delta*dt));
 q.inside=Math.abs(q.pressure-fishingTarget(q))<=band/2;
 if(q.inside){
  q.progress=Math.min(1,q.progress+dt/duration);q.strain=Math.max(0,q.strain-dt/grace);
 }else{
  q.strain=Math.min(1,q.strain+dt/grace);
 }
 if(q.progress>=1||q.strain>=1){
  q.phase=q.progress>=1?'won':'lost';q.age=0;q.held=false;q.pointer=null;
 }
}
function fishingSfx(cue){
 if(typeof playSound!=='function')return;
 if(cue==='won'){soundCue('chest',null,.65);return;}
 const layers=cue==='splash'?[soundTone(230,540,.11,.14),soundTone(385,678,.09,.11,.082),soundNoise(1450,440,.17,.07)]:
  cue==='cast'?[soundNoise(820,1850,.19,.075),soundTone(420,211,.1,.036)]:
  cue==='lost'?[soundTone(360,192,.19,.1),soundTone(258,125,.21,.08,.08)]:
  [soundTone(438,328,.045,.065),soundTone(535,464,.036,.048,.045)];
 playSound('fish-'+cue,null,{gap:.12,layers},.5,false);
}
function fishingBusy(q){return q.phase==='cast'||q.phase==='fight';}
function finishCatch(state){
 const q=state.angling;
 q.receipt=awardCatch(q.token);
 if(q.receipt){
  q.selected=q.fish;menuScenePainted=false;fishingSfx('won');
 }
 q.lock=performance.now()+360;refreshCampMenu();
}
function tickFishing(state,now,force){
 const q=state.angling,still=builderReducedMotion();
 const active=q.tab==='play'&&fishingSpotOpen(q.route)&&(q.phase==='idle'||fishingBusy(q));
 if(!force&&Number.isFinite(state.last)&&((still&&!active)||now-state.last<(active?16:56)))return;
 const dt=Number.isFinite(state.last)?Math.min(.075,Math.max(0,now-state.last)/1000):0;
 state.last=now;state.time+=dt;
 if(active&&dt){
  const before=q.phase;
  advanceFishing(q,dt);
  if(before!==q.phase){
   if(q.phase==='won'){finishCatch(state);return;}
   if(q.phase==='lost'){fishingSfx('lost');q.lock=now+360;refreshCampMenu();return;}
   fishingSfx('splash');
  }
  syncFishingMeter(q);
 }
 // Keep the responsive meter separate from detailed scenery.
 if(!force&&q.painted===q.phase&&(still||now-q.lastScene<48))return;
 q.painted=q.phase;q.lastScene=now;
 const g=state.canvas.getContext('2d');
 g.save();g.setTransform(1,0,0,1,0,0);
 const sketch=g.vackyStableSketch;g.vackyStableSketch=true;
 const log=q.tab==='log'&&q.selected>=0&&campProfile.fishing.records[q.selected];
 drawFishingPier(g,{time:still?0:state.time,sky:campProfile.sky,route:q.route,
  level:campProfile.fishing.level+(q.preview?1:0),phase:log?'won':q.phase,cast:q.phase==='idle'?.52:q.cast,
  depth:1-q.progress,fish:log?q.selected:q.fish,still,launch:still?1:Math.min(1,q.age/.72)});
 g.restore();g.vackyStableSketch=sketch;
}
