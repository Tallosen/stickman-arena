"use strict";
// Separate, versioned profile: no dragon data, inventory or legacy perks are rewritten.
const CAMP_KEY='vacky_arena_camp_v1';
const CAMP_BOSSES=['bruiser','gunner','shaman','hunter'];
const CAMP_TRIALS=['normal','rush','elites','bosses'];
const CAMP_STYLES=['classic','tide','ember','ranger','royal','astral'];
const CAMP_STYLE_GOALS={tide:'shotgun',ember:'trial',ranger:'first',royal:'clear',astral:'collection'};
function weaponGoal(id,stat,target,reward){
 return {id,stat,target,reward,value:p=>p.legacyWeaponGoals.includes(id)?target:p[stat]};
}
const CAMP_GOALS=[
 weaponGoal('first','bosses',3,'shotgun'),
 weaponGoal('ten','midBossWins',3,'sniper'),
 weaponGoal('crowd','kills',3500,'laser'),
 {id:'clear',target:1,value:p=>p.wins,reward:'banner'},
 {id:'collection',target:4,value:p=>p.bossTypes.length,reward:'trophies'},
 {id:'shotgun',target:10,value:p=>p.shotgunStage,reward:'tide'},
 {id:'clean',target:1,value:p=>p.clean,reward:'lantern'},
 {id:'trial',target:1,value:p=>Object.keys(p.trialWins).length,reward:'ember'}
];
// Everyone sees the same three contracts for a UTC date. Reaching the target
// is also the payment flag, persisted together with the camp balance.
const DAILY_CONTRACTS={
 reds100:{title:['Победи 100 красных','Defeat 100 reds'],target:100,reward:10},
 reds150:{title:['Победи 150 красных','Defeat 150 reds'],target:150,reward:10},
 reds200:{title:['Победи 200 красных','Defeat 200 reds'],target:200,reward:10},
 partner:{title:['Победи босса с питомцем','Beat a boss with a pet'],target:1,reward:15},
 event:{title:['Заверши событие арены','Complete an arena event'],target:1,reward:15},
 bosses:{title:['Победи двух боссов','Beat two bosses'],target:2,reward:15},
 clean10:{title:['Победи босса 10-й стадии без урона','Beat the stage 10 boss without taking damage'],target:1,reward:25},
 boss15:{title:['Победи босса 15-й стадии','Beat the stage 15 boss'],target:1,reward:25},
 events:{title:['Заверши два события за забег','Complete two events in one run'],target:2,reward:25}
};
const CONTRACT_ROTATION=[['reds100','partner','clean10'],['reds150','event','boss15'],['reds200','bosses','events']];
function contractDay(){return Math.floor(Date.now()/86400000);}
function contractIds(day){return CONTRACT_ROTATION[day%CONTRACT_ROTATION.length];}
function contractTitle(id){const title=DAILY_CONTRACTS[id].title;return typeof gameText==='function'?gameText(...title):title[0];}
function emptyContracts(day=contractDay()){return {day,progress:[0,0,0],paid:[null,null,null]};}
function contractBonus(level){
 return typeof campBuildingBenefit==='function'?campBuildingBenefit('keep',level):0;
}
// Both the board and the receipt remember what was actually paid. A later
// upgrade to HQ must only increase offers that are still open.
function contractPayment(id,profile){
 return {id,reward:DAILY_CONTRACTS[id].reward+contractBonus(profile.buildings?.keep||0)};
}
function contractCredited(payment){return payment.credited??payment.reward;}
function contractHQShare(payment){return Math.max(0,contractCredited(payment)-DAILY_CONTRACTS[payment.id].reward);}
function contractBoard(profile=campProfile){
 const day=contractDay(),board=profile.contracts;
 return contractIds(day).map((id,i)=>{
  const {target}=DAILY_CONTRACTS[id],progress=board?.day===day?board.progress[i]:0,done=progress===target;
  const payment=done?board.paid[i]:contractPayment(id,profile);
  return {id,title:contractTitle(id),progress,target,done,reward:contractCredited(payment),hq:contractHQShare(payment),limited:payment.credited!==undefined};
 });
}
function contractCount(n,max){return Number.isSafeInteger(n)&&n>=0&&n<=max;}
function readContractPayment(item,keep){
 const id=item?.id,reward=item?.reward;
 if(typeof id!=='string'||!Object.hasOwn(DAILY_CONTRACTS,id)||
   ![0,1,2,3].some(level=>level<=keep&&reward===DAILY_CONTRACTS[id].reward+contractBonus(level)))throw Error('Invalid contract payment');
 if(!Object.hasOwn(item,'credited'))return {id,reward};
 if(!contractCount(item.credited,reward-1))throw Error('Invalid capped payment');
 return {id,reward,credited:item.credited};
}
function readContracts(board,keep){
 if(!contractCount(board?.day,1e8)||!Array.isArray(board.progress)||board.progress.length!==3||
   !contractIds(board.day).every((id,i)=>contractCount(board.progress[i],DAILY_CONTRACTS[id].target)))throw Error('Invalid contract board');
 const legacy=!Object.hasOwn(board,'paid');
 if(!legacy&&(!Array.isArray(board.paid)||board.paid.length!==3))throw Error('Invalid contract payments');
 const paid=contractIds(board.day).map((id,i)=>{
  const {target,reward}=DAILY_CONTRACTS[id],done=board.progress[i]===target;
  if(legacy)return done?{id,reward}:null;
  const item=board.paid[i];
  if(done?item?.id!==id:item!==null)throw Error('Payment does not match progress');
  return done?readContractPayment(item,keep):null;
 });
 return {day:board.day,progress:[...board.progress],paid};
}
function validateRunContracts(run,player,economy){
 if(!Object.hasOwn(run,'contracts')&&!Object.hasOwn(run,'contractsPaid'))return; // pre-contract save
 const mark=run.contracts,paid=run.contractsPaid;
 if(!contractCount(mark?.day,1e8)||!contractCount(mark.redKills,player.redKills)||
   !contractCount(mark.events,economy?.events?.length||0)||!contractCount(mark.eventBase,mark.events)||
   !Array.isArray(paid)||paid.length>24)throw Error('Invalid run contracts');
 for(const payment of paid)readContractPayment(payment,campProfile.buildings.keep);
}
function beginRunContracts(run){
 const events=P.economy?.events?.length||0;
 run.contracts={day:contractDay(),redKills:P.redKills||0,events,eventBase:events};
 run.contractsPaid=[];
}
function rollRunContracts(mark,day){
 if(mark.day===day)return;
 // A paused run can cross midnight. Today's first kill or event counts, but
 // yesterday's totals must not carry over to the new board.
 mark.day=day;mark.redKills=P.redKills||0;mark.eventBase=mark.events;
}
// Called before the counter increments. Only the finishing kill forces a save.
function noteContractKill(){
 const run=P.campRun;
 if(!run||P.testRun||P.trial!=='normal'||campReadOnly)return;
 if(!run.contracts)beginRunContracts(run);
 const mark=run.contracts,day=contractDay(),board=(campDraft||campProfile).contracts;
 rollRunContracts(mark,day);
 const progress=board?.day===day?board.progress[0]:0;
 if(progress+(P.redKills||0)-mark.redKills+1===DAILY_CONTRACTS[contractIds(day)[0]].target&&typeof requestRunCheckpoint==='function')requestRunCheckpoint();
}
function checkpointContracts(next,run,fresh){
 if(P.testRun||P.trial!=='normal')return;
 if(!run.contracts)beginRunContracts(run);
 const day=contractDay(),mark=run.contracts,kills=P.redKills||0,events=P.economy?.events?.length||0;
 rollRunContracts(mark,day);
 const reds=Math.max(0,kills-mark.redKills),completed=Math.max(0,events-mark.events);
 mark.redKills=kills;mark.events=events;
 if(next.contracts?.day>day)return; // A clock rollback cannot pay yesterday's contracts again.
 if(next.contracts?.day!==day)next.contracts=emptyContracts(day);
 if(!reds&&!fresh.length&&!completed)return;
 const gains={partner:P.pet?fresh.length:0,event:completed,bosses:fresh.length,
  clean10:fresh.some(b=>b.stage===10&&b.clean)?1:0,boss15:fresh.some(b=>b.stage===15)?1:0};
 const progress=next.contracts.progress;
 contractIds(day).forEach((id,i)=>{
  const {target}=DAILY_CONTRACTS[id];
  if(progress[i]===target)return;
  const value=id==='events'?Math.max(progress[i],events-mark.eventBase):progress[i]+(i===0?reds:gains[id]);
  progress[i]=Math.min(target,value);
  if(progress[i]===target){
   const payment=contractPayment(id,next);
   if(next.parts+payment.reward>1e9)payment.credited=1e9-next.parts;
   next.parts+=contractCredited(payment);
   next.contracts.paid[i]=payment;
   run.contractsPaid.push(payment);
   if(run.contractsPaid.length>24)run.contractsPaid.shift();
  }
 });
}
function blankCamp(){
 return {version:2,kills:0,bosses:0,midBossWins:0,stage:0,wins:0,shotgunStage:0,clean:0,
  legacyWeaponGoals:[],bossTypes:[],trialWins:{},best:{},weapon:'basic',style:'classic',trial:'normal',
  contracts:emptyContracts(),role:'standard',
  buildings:{keep:0,armoury:0,forge:0},sky:0,rangeClaim:null,
  harbour:typeof newHarbour==='function'?newHarbour():undefined,
  fishing:typeof newFishing==='function'?newFishing():undefined,
  kennel:typeof newKennel==='function'?newKennel():undefined,
  parts:0,rangeTier:0,rangeBest:0,rangeScoreBest:0,wardrobe:typeof emptyWardrobe==='function'?emptyWardrobe():undefined};
}
// Import only milestones earned under the old rules, never a preferred weapon alone.
function oldWeaponGoals(p){
 const earned=[];
 if(p.bosses>=1)earned.push('first');
 if(p.stage>=10)earned.push('ten');
 if(p.kills>=500)earned.push('crowd');
 return earned;
}
let campReadOnly=false,campSaveError=false;
const campStore=()=>typeof Playables==='undefined'?localStorage:Playables.storage;
function loadCamp(){
 const p=blankCamp();
 try{
  const raw=campStore().getItem(CAMP_KEY);
  if(!raw){
   // Only a validated old clear-time record proves a real completed campaign.
   // bestStage alone may come from an old debug shortcut; never migrate it.
   if(typeof meta!=='undefined'&&Number.isSafeInteger(meta.bestClearMs)&&meta.bestClearMs>0&&meta.bestClearMs<86400000){
    p.wins=1;p.bosses=4;p.stage=20;p.best.normal=meta.bestClearMs;p.legacyWeaponGoals=oldWeaponGoals(p);
   }
   return p;
  }
  const s=JSON.parse(raw);if(!s||![1,2].includes(s.version)||Array.isArray(s))throw Error('Unknown camp profile');
  for(const k of ['kills','bosses','stage','wins','shotgunStage','clean']){
   if(!Number.isSafeInteger(s[k])||s[k]<0)throw Error('Invalid camp count');p[k]=Math.min(1e9,s[k]);
  }
  for(const [key,max] of [['parts',1e9],['rangeTier',2],['rangeBest',1000],['rangeScoreBest',1e6]]){
   if(!Object.hasOwn(s,key))continue;
   if(!Number.isSafeInteger(s[key])||s[key]<0||s[key]>max)throw Error('Invalid workshop');p[key]=s[key];
  }
  if(Object.hasOwn(s,'buildings')&&typeof readCampBuildings==='function')p.buildings=readCampBuildings(s.buildings);
  if(typeof readHarbour==='function')p.harbour=readHarbour(s.harbour);
  if(typeof readFishing==='function')p.fishing=readFishing(s.fishing,p);
  if(typeof readKennel==='function')p.kennel=readKennel(s.kennel);
  if(Object.hasOwn(s,'contracts'))p.contracts=readContracts(s.contracts,p.buildings.keep);
  if(s.rangeClaim!=null){
   const {day,paid}=s.rangeClaim;
   if(!contractCount(day,1e8)||!p.buildings.armoury||
      !contractCount(paid,campBuildingBenefit('armoury',p.buildings.armoury))||!paid)throw Error('Invalid range claim');
   p.rangeClaim={day,paid};
  }
  if(Number.isInteger(s.sky)&&s.sky>=0&&s.sky<3&&(!s.sky||typeof campDevelopment==='function'&&s.sky*3<=campDevelopment(p)))p.sky=s.sky;
  if(typeof validHeroRole==='function'&&validHeroRole(s.role))p.role=s.role;
  p.stage=Math.min(20,p.stage);p.shotgunStage=Math.min(20,p.shotgunStage);
  const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
  if(!Array.isArray(s.bossTypes)||!record(s.trialWins)||!record(s.best))throw Error('Invalid camp records');
  p.bossTypes=CAMP_BOSSES.filter(id=>s.bossTypes.includes(id));
  for(const k of CAMP_TRIALS){
   if(k!=='normal'&&s.trialWins[k]===true)p.trialWins[k]=true;
   if(Number.isSafeInteger(s.best[k])&&s.best[k]>0&&s.best[k]<86400000)p.best[k]=s.best[k];
  }
  const earnedBeforeUpdate=oldWeaponGoals(p);
  if(s.version===1){
   p.legacyWeaponGoals=earnedBeforeUpdate;
  }else{
   if(!Number.isSafeInteger(s.midBossWins)||s.midBossWins<0||s.midBossWins>1e9)throw Error('Invalid stage-10 boss record');
   const carried=s.legacyWeaponGoals;
   if(!Array.isArray(carried)||carried.length>3||new Set(carried).size!==carried.length||!carried.every(id=>earnedBeforeUpdate.includes(id)))throw Error('Invalid legacy weapon grants');
   p.legacyWeaponGoals=[...carried];p.midBossWins=s.midBossWins;
  }
  if(Object.hasOwn(WEAPONS,s.weapon))p.weapon=s.weapon;
  if(p.weapon==='minigun'&&Object.hasOwn(WEAPONS,'laser'))p.weapon='laser';
  if(CAMP_STYLES.includes(s.style))p.style=s.style;
  if(CAMP_TRIALS.includes(s.trial))p.trial=s.trial;
  // Preferences are not proof of an unlock. Normalize before the menu can show them.
  if(!campWeaponOpen(p.weapon,p))p.weapon='basic';
  if(!campStyleOpen(p.style,p))p.style='classic';
  if(!campUnlocked('clear',p))p.trial='normal';
  if(typeof readCampWardrobe==='function')p.wardrobe=readCampWardrobe(s.wardrobe,p);
  return p;
 }catch(_){campReadOnly=true;return blankCamp();}
}
let campProfile=loadCamp();
// Pending progress is kept in memory across new runs if local storage rejects a write.
// Preferences are not committed optimistically; a failed selection stays unselected.
let campDraft=null;
function retryCampSave(){
 if(campReadOnly||(typeof Playables!=='undefined'&&Playables.blocked))return false;
 // No run reset is necessary, and acknowledged deltas must not be counted again.
 const draft=campDraft||campProfile,unlocked=CAMP_GOALS.filter(g=>!campUnlocked(g.id)&&campUnlocked(g.id,draft)).map(g=>g.id);
 if(!saveCamp(draft))return false;
 if(typeof P!=='undefined'&&P.campRun&&(!P.testRun||campTestProgressAllowed()))for(const id of unlocked)if(!P.campRun.unlocks.includes(id))P.campRun.unlocks.push(id);
 return true;
}
function campUnlocked(id,p=campProfile){const goal=CAMP_GOALS.find(g=>g.id===id);return !!goal&&goal.value(p)>=goal.target;}
function campWeaponOpen(w,p=campProfile){const goal={shotgun:'first',sniper:'ten',minigun:'crowd',laser:'crowd'}[w];return w==='basic'||!!goal&&campUnlocked(goal,p);}
function campStyleOpen(s,p=campProfile){const goal=CAMP_STYLE_GOALS[s];return s==='classic'||!!goal&&campUnlocked(goal,p);}
function campNextGoal(){return CAMP_GOALS.find(g=>!campUnlocked(g.id))||null;}
function saveCamp(next){
 if(campReadOnly)return false;
 try{campStore().setItem(CAMP_KEY,JSON.stringify(next));campProfile=next;campDraft=null;campSaveError=false;return true;}
 catch(_){campSaveError=true;return false;}
}
function campChoose(key,value){
 if(campReadOnly||(typeof Playables!=='undefined'&&Playables.blocked))return false;
 if(key==='weapon'&&!campWeaponOpen(value)||key==='style'&&!campStyleOpen(value)||key==='trial'&&(!CAMP_TRIALS.includes(value)||value!=='normal'&&!campUnlocked('clear')))return false;
 if(key==='role'&&(typeof validHeroRole!=='function'||!validHeroRole(value)))return false;
 if(!['weapon','style','trial','role'].includes(key))return false;
 if(campProfile[key]===value)return true;
 return saveCamp({... (campDraft||campProfile),[key]:value});
}
function beginCampRun(){
 if(typeof setRunRole==='function')setRunRole(campProfile.role);
 P.wtype=campWeaponOpen(campProfile.weapon)?campProfile.weapon:'basic';
 P.campStyle=campStyleOpen(campProfile.style)?campProfile.style:'classic';
 P.trial=campUnlocked('clear')&&CAMP_TRIALS.includes(campProfile.trial)?campProfile.trial:'normal';
 P.campRun={kills:0,bosses:[],won:false,unlocks:[],weapon:P.wtype,shotgunOnly:P.wtype==='shotgun'};
 if(P.trial==='normal'&&campProfile.kennel){
  P.campRun.kennelLevel=campProfile.kennel.level;
  P.campRun.training={...campProfile.kennel.ranks};
 }
 beginRunContracts(P.campRun);
 P.damageHits=0;
}
// Idempotent checkpoints. A failed write keeps its delta available for the next attempt.
// Cheats never unlock live progress. Only the isolated, local QA profile may earn it.
function campTestProgressAllowed(){return typeof Playables!=='undefined'&&Playables.testStorage===true&&!Playables.cloud;}
function checkpointCamp(waveCleared=false){
 const run=P.campRun;if(!run||(P.testRun&&!campTestProgressAllowed())||!(P.runMs>0)||campReadOnly)return false;
 const next=JSON.parse(JSON.stringify(campDraft||campProfile));
 const kills=Math.max(0,Math.floor(Number(score)||0));next.kills=Math.min(1e9,next.kills+Math.max(0,kills-run.kills));
 next.stage=Math.max(next.stage,Math.min(20,P.stage));
 if(run.shotgunOnly&&P.wtype==='shotgun')next.shotgunStage=Math.max(next.shotgunStage,Math.min(20,P.stage));
 const logs=typeof bossRunLog==='undefined'?[]:bossRunLog;
 const fresh=logs.filter(log=>!run.bosses.includes(log.stage));
 // A paid wave and a newly logged boss are each one stage. Re-saving,
 // collecting the boss bag, or resuming an old run must never add another.
 if(!P.testRun&&next.harbour?.voyage)progressVoyage(next.harbour,fresh.length+(waveCleared===true?1:0));
 checkpointContracts(next,run,fresh);
 for(const log of fresh){
  next.bosses=Math.min(1e9,next.bosses+1);
  if(log.stage===10)next.midBossWins=Math.min(1e9,next.midBossWins+1);
  if(CAMP_BOSSES.includes(log.id)&&!next.bossTypes.includes(log.id))next.bossTypes.push(log.id);
  if(log.clean)next.clean++;
 }
 if(P.runWon&&!run.won){
  next.wins++;if(P.trial!=='normal'&&CAMP_TRIALS.includes(P.trial))next.trialWins[P.trial]=true;
  const ms=Math.max(1,Math.round(P.runMs)),mode=P.trial||'normal';
  if(!next.best[mode]||ms<next.best[mode])next.best[mode]=ms;
 }
 const unlocked=CAMP_GOALS.filter(g=>!campUnlocked(g.id)&&campUnlocked(g.id,next)).map(g=>g.id);
 run.kills=kills;run.bosses=logs.map(log=>log.stage);run.won=!!P.runWon;
 if(JSON.stringify(next)!==JSON.stringify(campProfile)&&!saveCamp(next)){campDraft=next;return false;}
 run.unlocks.push(...unlocked);
 if(typeof refreshCampMenu==='function')refreshCampMenu();return true;
}
function campModifier(kind){
 const mode=typeof P==='undefined'?'normal':P.trial;
 return kind==='speed'&&mode==='rush'?1.15:kind==='eliteInterval'&&mode==='elites'?1/1.3:kind==='bossHP'&&mode==='bosses'?1.25:1;
}
function campCapeColor(style){return ({tide:'#3d9fa6',ember:'#c56b43',ranger:'#687a49',royal:'#7d3f66',astral:'#3d537e'})[style]||null;}
function drawCampMilestones(g,time){
 g.save();g.strokeStyle='#6a5338';g.lineWidth=3;g.lineCap='round';
 // The first-boss cup is drawn on the shared record pedestal in menu-scene.
 if(campUnlocked('clear')){
  sline(g,843,187,843,361);g.fillStyle='#9463ab';
  g.beginPath();g.moveTo(843,193);g.quadraticCurveTo(866,197+Math.sin(time)*2,887,192);g.lineTo(887,255);g.lineTo(866,246);g.lineTo(843,252);g.closePath();g.fill();g.stroke();
  g.fillStyle='#f7d582';g.font='bold 20px system-ui';g.textAlign='center';g.fillText('20',864,227);
 }
 if(campUnlocked('collection'))for(let i=0;i<4;i++){
  const x=670+i*27;sline(g,x-3,284,x,293);sline(g,x+3,284,x,293);g.fillStyle=['#b7764d','#507f91','#9963b5','#7b8957'][i];g.beginPath();g.arc(x,301,8,0,7);g.fill();g.stroke();
  g.strokeStyle='#ffe2a1';sline(g,x-3,301,x+3,301);g.strokeStyle='#6a5338';
 }
 if(campUnlocked('clean')){
  sline(g,305,280,305,364);g.beginPath();g.arc(315,282,10,Math.PI,Math.PI*2);g.stroke();
  const glow=g.createRadialGradient(322,304,2,322,304,30);glow.addColorStop(0,'#f5c46f66');glow.addColorStop(1,'#f5c46f00');g.fillStyle=glow;g.beginPath();g.arc(322,304,30,0,7);g.fill();
  g.fillStyle='#ffe0a0';g.beginPath();g.roundRect(313,293,18,22,3);g.fill();g.stroke();
  g.fillStyle='#856140';g.beginPath();g.moveTo(311,293);g.lineTo(317,287);g.lineTo(328,287);g.lineTo(334,293);g.closePath();g.fill();g.stroke();
  g.fillStyle='#ee9c43';g.beginPath();g.moveTo(318,311);g.quadraticCurveTo(315,306,323,299);g.quadraticCurveTo(330,311,318,311);g.fill();
 }
 if(campUnlocked('trial'))for(let i=0;i<3;i++){
  const x=843+i*15;g.fillStyle='#e4b855';g.beginPath();g.moveTo(x,269);g.lineTo(x+4,277);g.lineTo(x,285);g.lineTo(x-4,277);g.closePath();g.fill();g.stroke();
 }
 g.restore();
}
