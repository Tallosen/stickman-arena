// Reload the actual deliverable in a fresh JavaScript realm. All storage here is
// synthetic; this test never reads the player's browser or platform account.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),RUN_KEY='vacky_arena_run_v1';
const noop=()=>{},paint=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),measureText:s=>({width:String(s).length*7})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
class Element{
 get firstChild(){return this.children[0];}
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this.value='all';this.isConnected=true;this.classes=new Set();this.width=720;this.height=480;this.scrollTop=0;this.classList={add:(...s)=>s.forEach(x=>this.classes.add(x)),remove:(...s)=>s.forEach(x=>this.classes.delete(x)),contains:s=>this.classes.has(s),toggle:(s,on)=>{on=on??!this.classes.has(s);on?this.classes.add(s):this.classes.delete(s);return on;}};}
 appendChild(e){this.children.push(e);return e;}replaceChildren(){this.children=[];}setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k];}contains(e){return this===e||this.children.some(c=>c.contains(e));}
 set innerHTML(v){this.children=[];for(const m of v.matchAll(/<(canvas|div|button|b|span)\b/g))this.children.push(new Element(m[1]));}get innerHTML(){return '';}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn);}querySelector(s){return this.children.find(e=>e.tag===s)||new Element(s);}
 querySelectorAll(selector){const all=this.children.flatMap(e=>[e,...e.querySelectorAll('*')]);return selector==='*'?all:all.filter(e=>e.tag==='button'&&(!selector?.includes(':disabled')||!e.disabled));}focus(){this.focused=true;}scrollIntoView(){}setPointerCapture(){}click(){this.onclick?.();}
 getBoundingClientRect(){return {left:0,top:0,width:600,height:410};}getClientRects(){return this.classes.has('hidden')?[]:[{}];}getContext(kind){return kind==='webgl'||kind==='webgl2'?null:paint;}
}
const tick=async()=>{for(let i=0;i<40;i++)await Promise.resolve();};
const copy=value=>JSON.parse(JSON.stringify(value));
const exposed=`window.resumeTest={
 P,inventory,meta,start,gameOver,pauseGame,returnToMainMenu,requestRunRestart,confirmRunRestart,claimBossReward,
 chooseRole:id=>campChoose('role',id),takeHit:()=>runSaveAction(()=>hurtHero(1)),
 upgrade:buyCampBuilding,sky:setCampSky,prices:id=>CAMP_BUILDINGS[id].costs,readOnly:()=>campReadOnly,
 sail:dispatchVoyage,chest:collectVoyage,phase:()=>voyagePhase(campProfile.harbour),
 sitePainted:()=>Number.isFinite(campBuilder?.last),
 land:awardCatch,upgradeLodge:upgradeFishingLodge,mount:setFishingTrophy,fishSpot:fishingSpotOpen,
 fishPanel:()=>openCampPanel('campBuildings','fishing'),reeling:()=>campBuilder.angling.held,
 kennelPanel:()=>openCampPanel('campBuildings','kennel'),lesson:()=>campBuilder.school.lesson,
 upgradeKennel:buyKennelLevel,rank:petTrainingRank,train:type=>{
  const lesson=kennelLesson(type,campProfile.kennel.ranks[type]);
  lesson.phase='input';
  for(const command of lesson.steps)matchKennelCommand(lesson,command);
  return awardKennelLesson(lesson);
 },
 receipt:()=>{const el=document.createElement('div');renderRunReceipt(el);return el.firstChild.children.map(c=>c.textContent).join(' ');},
 round:settleRangeRound,bounty:rangeBounty,orders:contractBoard,
 wear:saveWardrobeLook,bank:parts=>runSaveAction(()=>saveCamp({...campProfile,parts}),true),
 wallet:economyWallet,buy:buyCaravanItem,build:buyRangeTier,approach:()=>{const c=P.economy.caravan;P.x=c.x;P.y=c.y;bossLootNotices.length=0;P.stagePulse=0;syncHUD();},
 active:()=>({running,paused,userPaused,menuHasRun}),pending:()=>bossRewardPending,
 defeat:()=>{stageBoss.enemy.hp=0;stageBoss.enemy.rewarded=true;updateRunProgress(0);},
 bags:()=>allBossLoot().map(q=>({stage:q.stage,reward:q.reward})),camp:()=>campProfile,ranking:()=>rankingProfile,
 delivery:()=>weaponDelivery,ultimate:()=>ult.charge,blocked:()=>Playables.blocked,
 checkpoint:()=>validateRunCheckpoint(captureRunCheckpoint()),
 ready:()=>{finishTutorial(true);paused=false;userPaused=false;},
 crossStage:()=>{P.stageMs=STAGE_MS-1;updateRunProgress(2);},
 chooseLevel:()=>runSaveAction(()=>{P.lvl=4;applyGear();queuedLevels=1;offerCards();}),
 levelOffer:()=>activeLevelOffer,
 pendingDeadBoss:()=>runSaveAction(()=>{stageBoss.enemy.hp=0;stageBoss.enemy.rewarded=true;queuedLevels=1;offerCards();},true),
 record:()=>Playables.storage.getItem('vacky_arena_run_v1'),store:Playables.storage,
 event:kind=>runSaveAction(()=>{P.stage=2;P.stageMs=13000;P.runMs=73000;return startArenaEvent(kind);}),
 hold:ms=>runSaveAction(()=>{const q=P.arenaEvent;P.x=q.x;P.y=q.y;P.stageMs+=ms;P.runMs+=ms;updateArenaEvents(ms);},true),
 seed:()=>runSaveAction(()=>{
  P.runMs=301000;P.stageMs=12000;P.lvl=17;P.xp=127;P.redKills=122;score=123;
  Object.assign(P.gear,{gun:2,helm:2,jacket:1,gloves:2,boots:2,scope:1,clip:1,cape:1});
  P.wtype='minigun';P.dropWeapon='minigun';P.storedGunLevel=3;P.dropWeaponMs=153000;
  P.pet=makePet('boar');P.pet.lvl=3;P.pet.hpMax=petStats(P.pet).hp;P.pet.hp=P.pet.hpMax-2;P.pet.dead=1200;
  P.item='nade';P.damageHits=7;P.campStyle='tide';P.campRun.shotgunOnly=false;
  applyGear();P.hp=7;ult.charge=ULT_FULL*.37;
  weaponDelivery={rolled:true,eligible:true,stage:6,state:'collected',age:6500,weapon:'minigun',x:P.x+120,y:P.y};
  defeatedBossStages.add(5);bossRunLog=[{stage:5,id:'bruiser',ms:11000,clean:false}];P.stage=6;
  dropBossLoot(5,{x:P.x+60,y:P.y,bossSpec:{color:'#886699'}});
  bossLoot.reward={id:'supply:airstrike',kind:'supply',key:'airstrike',title:'AIRSTRIKE +1',desc:'Saved supply'};
  checkpointCamp();
 },true),
 collect:()=>runSaveAction(()=>{
  const q=bossLoot;if(!q)return false;paused=false;userPaused=false;P.x=q.x;P.y=q.y;q.age=1400;
  if(!pickupBossLoot(q))return false;return finishBossLootOpening();
 },true),
 die:()=>runSaveAction(()=>{P.hp=0;gameOver();},true),
 finale:()=>runSaveAction(()=>{
  P.stage=20;P.runMs=1201000;P.stageMs=0;P.redKills=396;score=400;P.hp=7;
  stageBoss=null;enemies=[];resetBossLoot();defeatedBossStages.clear();
  bossRunLog=[5,10,15,20].map((stage,i)=>({stage,id:CAMP_BOSSES[i],ms:14000+i*1000,clean:false}));
  for(const stage of [5,10,15,20])defeatedBossStages.add(stage);
  for(const stage of [5,10,15])bossLootCollected.add(stage);
  dropBossLoot(20,{x:P.x+70,y:P.y,bossSpec:{color:'#cfac50'}});checkpointCamp();
 },true),
 spend:kind=>runSaveAction(()=>useAbility(kind),true),
 rare:()=>runSaveAction(()=>{
  const c={x:P.x,y:P.y,a:0,rare:true,elite:true,rewardKind:'tank'};chests.push(c);
  if(!grantEliteChestReward(c))return false;chests.splice(chests.indexOf(c),1);return true;
 },true),
 markTest:()=>runSaveAction(()=>{P.testRun=true;},true),
 save:()=>runSaveAction(()=>{},true),
 withoutDrop:()=>runSaveAction(()=>{P.wtype='basic';P.dropWeapon=null;P.storedGunLevel=0;P.dropWeaponMs=0;weaponDelivery={rolled:true,eligible:false,stage:0,state:'waiting',age:0,weapon:null};applyGear();},true),
 updateDelivery:()=>updateWeaponDelivery(16),
 bossSnapshot:()=>stageBoss?{id:stageBoss.spec.id,hp:stageBoss.enemy.hp,maxhp:stageBoss.enemy.maxhp}:null,
 liveBoss:()=>runSaveAction(()=>{resetBossLoot();defeatedBossStages.clear();bossRunLog=[];P.stage=10;P.runMs=550000;stageBoss=null;enemies=[];startStageBoss();stageBoss.enemy.hp=Math.floor(stageBoss.enemy.maxhp*.41);},true)
};return platformGameHooks();`;

async function boot(db=new Map(),mode='local',day=20799){
 const qa=mode==='qa',cloud=mode==='playgama',version=fs.readFileSync(path.join(root,'src/config.js'),'utf8').match(/VERSION = "([^"]+)"/)[1];
 const file=qa?'dist/StickmanArena_v'+version+'_QA.html':cloud?'dist/playgama/index.html':'dist/index.html';
 const html=fs.readFileSync(path.join(root,file),'utf8'),elements=new Map(),events={},raf=new Map(),timers=new Map();let id=0,time=1000,fail=false,writeCount=0;
 const prefix=qa?'vacky_qa_v1:':'';
 if(!db.has(prefix+'vacky_tutorial_v1'))db.set(prefix+'vacky_tutorial_v1',JSON.stringify({version:1,disabled:true,seen:{}}));
 for(const m of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const e=new Element(m[1]);if(/class="[^"]*\bhidden\b/.test(m[0]))e.classList.add('hidden');elements.set(m[2],e);}
 const ability=['airstrike','gas','tank'].map(kind=>{const e=new Element('button');e.dataset.ability=kind;e.appendChild(new Element('canvas'));e.appendChild(new Element('b'));return e;});
 elements.get('abilityDock').appendChild(elements.get('abilityToggle'));elements.get('abilityDock').appendChild(elements.get('abilityPanel'));ability.forEach(e=>elements.get('abilityPanel').appendChild(e));
 elements.get('campDialog').appendChild(elements.get('campTitle'));elements.get('campDialog').appendChild(elements.get('btnCloseCamp'));elements.get('campDialog').appendChild(elements.get('campContent'));
 const languages=[elements.get('menuLanguagestart'),elements.get('menuLanguagepause')],sounds=[elements.get('menuSoundstart'),elements.get('menuSoundpause')];
 const choices=[elements.get('chooseLanguageEn'),elements.get('chooseLanguageRu')];choices[0].dataset.chooseLanguage='en';choices[1].dataset.chooseLanguage='ru';
 const el=id=>elements.get(id)||elements.get('campContent')?.querySelectorAll('*').find(e=>e.id===id)||document.body.querySelectorAll('*').find(e=>e.id===id);
 const document={body:new Element(),activeElement:new Element(),hidden:false,getElementById:el,createElement:t=>new Element(t),addEventListener:(k,f)=>{(events[k]??=[]).push(f);},querySelectorAll:s=>s==='[data-language]'?languages:s==='[data-sound]'?sounds:s==='[data-choose-language]'?choices:s==='.ability-slot'?ability:[]};
 const box={console,document,innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>time},matchMedia:()=>({matches:true}),ResizeObserver:class{observe(){}disconnect(){}},IntersectionObserver:class{observe(){}disconnect(){}},
  addEventListener:(k,f)=>{(events[k]??=[]).push(f);},requestAnimationFrame:f=>{raf.set(++id,f);return id;},cancelAnimationFrame:id=>raf.delete(id),setTimeout:f=>{timers.set(++id,f);return id;},clearTimeout:id=>timers.delete(id),
  localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>{if(fail&&k.endsWith('vacky_atomic_v1'))throw Error('Test disk full');writeCount++;db.set(k,v);}},location:{reload:noop}};
 if(cloud)box.bridge={initialize:async()=>{},EVENT_NAME:{PAUSE_STATE_CHANGED:'pause',AUDIO_STATE_CHANGED:'audio'},platform:{id:'playgama',language:'ru',isAudioEnabled:false,isPaused:false,sendMessage:async()=>{},on:noop},
  storage:{get:async keys=>{assert.deepEqual([...keys],['vacky_profile_v1']);return [JSON.stringify({format:'vacky-playables',version:1,records:Object.fromEntries(db)})];},set:async(keys,values)=>{assert.deepEqual([...keys],['vacky_profile_v1']);if(fail)throw Error('Test cloud unavailable');const records=JSON.parse(values[0]).records;db.clear();for(const pair of Object.entries(records))db.set(...pair);writeCount++;}}};
 // Freeze the UTC date across reloads. 20799 has the pet and clean-boss contracts.
 box.Date=class extends Date{static now(){return day*86400000+time;}};
 box.window=box;vm.createContext(box);
 for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(s[1].replace('return platformGameHooks();',exposed),box);
 const frame=async(ms=16)=>{time+=ms;const jobs=[...raf.values()];raf.clear();jobs.forEach(f=>f(time));await tick();};
 await tick();await frame();await tick();
 box.resumeTest.pressReel=key=>{
  const target=el('fishCast');
  let stopped=false;
  const event={target,key,code:key===' '?'Space':'Enter',preventDefault:noop,stopPropagation(){stopped=true;},stopImmediatePropagation(){stopped=true;}};
  for(const handler of events.keydown)handler(event);
  if(!stopped)target.onkeydown(event);
 };
 assert(box.resumeTest,'Bundle failed to start: '+el('platformMessage').textContent);assert(el('platformGate').hidden,'Startup gate: '+el('platformMessage').textContent);
 return {api:box.resumeTest,db,mode,el,frame,fail:value=>{fail=value;},writes:()=>writeCount,continue:async()=>{el('btnStart').onclick();await tick();},retry:async()=>{el('platformRetry').onclick();await tick();}};
}

function heroReceipt(a){return copy({stage:a.P.stage,stageMs:a.P.stageMs,runMs:a.P.runMs,lvl:a.P.lvl,xp:a.P.xp,hp:a.P.hp,gear:a.P.gear,wtype:a.P.wtype,dropWeapon:a.P.dropWeapon,storedGunLevel:a.P.storedGunLevel,dropWeaponMs:a.P.dropWeaponMs,item:a.P.item,redKills:a.P.redKills,damageHits:a.P.damageHits,campStyle:a.P.campStyle,campRun:a.P.campRun,pet:a.P.pet&&{type:a.P.pet.type,lvl:a.P.pet.lvl,hp:a.P.pet.hp,dead:a.P.pet.dead},ult:a.ultimate()});}

async function exercise(mode){
 let h=await boot(new Map(),mode),a=h.api;
 assert.equal(a.active().menuHasRun,false);a.start();await tick();a.seed();await tick();
 const expected=heroReceipt(a),beforeInventory=copy(a.inventory),beforeCamp=copy(a.camp()),beforeDelivery=copy(a.delivery()),beforeDb=new Map(h.db);
 assert(a.record(),'A stage checkpoint should exist');assert(a.record().length<18000,'Checkpoint must fit the platform payload with profiles');
 h=await boot(h.db,mode);a=h.api;
 assert.deepEqual(copy(a.active()),{running:true,paused:true,userPaused:true,menuHasRun:true},'Reload must land in paused Continue menu');
 assert.deepEqual(heroReceipt(a),expected,'Progress must survive a fresh realm');assert.deepEqual(copy(a.delivery()),beforeDelivery,'Airdrop roll, weapon and timer must not change');
 assert.equal(a.bags().length,1);assert.equal(a.bags()[0].stage,5);assert.equal(a.bags()[0].reward.id,'supply:airstrike');
 assert.equal(a.camp().kills,beforeCamp.kills);assert.equal(a.camp().bosses,beforeCamp.bosses);
 await h.continue();assert.equal(a.active().menuHasRun,false);assert.equal(a.active().paused,false);assert(a.collect());await tick();
 assert.equal(a.inventory.airstrike,beforeInventory.airstrike+1);assert.equal(a.bags().length,0);
 h=await boot(h.db,mode);a=h.api;assert.equal(a.inventory.airstrike,beforeInventory.airstrike+1);assert.equal(a.bags().length,0,'Collected boss bag must not return');
 assert.equal(a.camp().kills,beforeCamp.kills);assert.equal(a.camp().bosses,beforeCamp.bosses,'Reload cannot credit the same boss again');await h.continue();assert.equal(a.collect(),false);
 assert(a.spend('airstrike'));await tick();h=await boot(h.db,mode);a=h.api;assert.equal(a.inventory.airstrike,beforeInventory.airstrike,'Reload must not refund a spent charge');
 await h.continue();assert(a.rare());await tick();const tanks=a.inventory.tank;h=await boot(h.db,mode);a=h.api;assert.equal(a.inventory.tank,tanks,'Rare chest grant must persist with its removal');
 await h.continue();a.die();await tick();assert.equal(a.ranking().runs.length,1);const ranked=copy(a.ranking());
 h=await boot(h.db,mode);a=h.api;assert.equal(a.active().menuHasRun,false,'Death closes the run');assert.equal(a.active().running,false);assert.deepEqual(copy(a.ranking()),ranked,'Death score is retained exactly once');
 // Final bag and final selection are different resumable boundaries.
 a.start();await tick();a.finale();await tick();h=await boot(h.db,mode);a=h.api;assert.equal(a.bags()[0].stage,20);await h.continue();assert(a.collect());await tick();assert.equal(a.pending().stage,20);
 h=await boot(h.db,mode);a=h.api;await h.continue();assert.equal(a.pending().stage,20,'Reload must reopen the unclaimed final choice');
 const reward=a.pending().options.find(o=>o.kind==='supply'),total=a.inventory[reward.key];assert(a.claimBossReward(reward.id));assert.equal(a.claimBossReward(reward.id),false);await tick();assert.equal(a.inventory[reward.key],total+1);
 assert.equal(beforeCamp.parts,25,'100 reds and a boss with a pet are paid directly to camp');
 assert.equal(a.camp().parts,41,'Two collected bags on top of two paid contracts reach camp');
 const wins=a.camp().wins;h=await boot(h.db,mode);a=h.api;assert.equal(a.active().menuHasRun,false,'Victory closes the run');assert.equal(a.inventory[reward.key],total+1);assert.equal(a.camp().wins,wins);assert.equal(a.pending(),null);assert.equal(a.camp().parts,41);
 // Confirmed restart replaces the previous checkpoint, without resetting stock.
 a.start();await tick();a.seed();await tick();a.returnToMainMenu();await tick();assert(a.requestRunRestart('menu'));assert(a.confirmRunRestart());await tick();const supply=copy(a.inventory);
 h=await boot(h.db,mode);a=h.api;assert(a.active().menuHasRun);assert.equal(a.P.stage,1);assert.equal(a.P.redKills,0);assert.equal(a.bags().length,0);assert.deepEqual(copy(a.inventory),supply);
 await h.continue();a.withoutDrop();await tick();h=await boot(h.db,mode);a=h.api;await h.continue();a.updateDelivery();assert.equal(a.delivery().eligible,false,'A failed 33% roll cannot be retried on reload');
 // A partial live boss keeps its identity and remaining HP.
 a.liveBoss();await tick();const boss=copy(a.bossSnapshot());h=await boot(h.db,mode);a=h.api;assert.deepEqual(copy(a.bossSnapshot()),boss,'A live boss must not heal or change archetype');
 // Quota/cloud failure blocks the mutated in-memory world; durable storage is
 // still the complete previous transaction until the explicit retry succeeds.
 h=await boot(new Map(beforeDb),mode);a=h.api;await h.continue();h.fail(true);assert(a.collect());await tick();assert(a.blocked(),'Uncommitted reward must gate further gameplay');
 const failedDb=new Map(h.db),old=await boot(failedDb,mode);assert.equal(old.api.inventory.airstrike,beforeInventory.airstrike);assert.equal(old.api.bags()[0].stage,5,'Failed transaction cannot leave a granted reward with an old checkpoint');
 h.fail(false);await h.retry();assert(!a.blocked());const recovered=await boot(h.db,mode);assert.equal(recovered.api.inventory.airstrike,beforeInventory.airstrike+1);assert.equal(recovered.api.bags().length,0);
 assert.equal(old.api.wallet(),0);assert.equal(recovered.api.wallet(),8,'Bag and eight parts commit together');
 if(mode==='qa'){
  h=await boot(new Map(beforeDb),mode);a=h.api;await h.continue();a.markTest();await tick();h=await boot(h.db,mode);a=h.api;assert.equal(a.P.testRun,true);await h.continue();a.die();await tick();assert.equal(a.ranking().runs.length,0,'Admin-modified resumed runs remain unranked');
  assert([...h.db.keys()].every(k=>k.startsWith('vacky_qa_v1:')),'QA checkpoints must stay in the QA namespace');
 }
 console.log('PASS checkpoint bundle '+mode+': fresh-realm resume, boss/rare rewards, spending, finale, death, restart, airdrop, live boss and save failure');
}

async function roleJourney(mode){
 const reload=db=>boot(db,mode),prefix=mode==='qa'?'vacky_qa_v1:':'';
 let h=await reload(new Map()),a=h.api;
 assert.equal(a.camp().role,'standard');assert(!a.chooseRole('unknown'));
 assert(a.chooseRole('guard'));await tick();a.start();await tick();
 assert.equal(a.P.role,'guard');
 const guardSpeed=a.P.speed,fullHealth=a.P.hpMax;
 a.P.runMs=9000;a.takeHit();await tick();
 assert.equal(a.P.hp,fullHealth);
 assert.deepEqual(JSON.parse(a.record()).player.roleState,{kills:0,burst:0,shield:25000},'A blocked hit immediately saves the spent shield, without the flash');
 a.P.roleState.shield=18425;
 assert(a.returnToMainMenu());await tick();
 const snapshot=JSON.parse(a.record()),depleted={kills:0,burst:0,shield:18425};
 assert.equal(snapshot.player.role,'guard');
 assert.deepEqual(snapshot.player.roleState,depleted,'A partial shield cooldown must survive a camp visit');
 assert(a.chooseRole('scout'));await tick();
 assert.equal(a.P.role,'guard','The next loadout must not change an ongoing run');
 assert.equal(a.P.speed,guardSpeed);assert.equal(a.P.hp,fullHealth);
 const camp=copy(a.camp());
 h=await reload(h.db);a=h.api;
 assert(a.active().menuHasRun);assert.equal(a.camp().role,'scout');
 await h.continue();assert.equal(a.P.role,'guard');assert.equal(a.P.speed,guardSpeed);
 assert.equal(a.P.hp,fullHealth);assert.equal(a.P.roleState.shield,depleted.shield);
 assert.equal(a.P.roleState.flash,0);assert.equal(a.P.roleState.moving,false);
 assert(a.returnToMainMenu());await tick();assert(a.requestRunRestart('menu'));assert(a.confirmRunRestart());await tick();
 assert.equal(a.P.role,'scout');assert.equal(a.P.hpMax,fullHealth-1);assert.equal(a.P.hp,a.P.hpMax);
 assert.equal(a.P.roleState.shield,0,'A new role cannot inherit the last run’s cooldown');
 h=await reload(h.db);a=h.api;assert.equal(a.P.role,'scout');assert.equal(a.P.hpMax,fullHealth-1);
 assert(a.chooseRole('assault'));await tick();assert(a.requestRunRestart('menu'));assert(a.confirmRunRestart());await tick();
 for(const state of [{kills:3,burst:0,shield:0},{kills:0,burst:2375,shield:0}]){
  Object.assign(a.P.roleState,state);a.save();await tick();
  h=await reload(h.db);a=h.api;assert(a.active().menuHasRun);await h.continue();
  assert.equal(a.P.role,'assault');assert.equal(a.P.roleState.kills,state.kills);assert.equal(a.P.roleState.burst,state.burst);
 }
 // Start from independent, pre-envelope records so no newer atomic copy masks the fixture.
 const imported=(record,profile=camp)=>reload(new Map([[prefix+RUN_KEY,JSON.stringify(record)],[prefix+'vacky_arena_camp_v1',JSON.stringify(profile)]]));
 const legacy=copy(snapshot);delete legacy.player.role;delete legacy.player.roleState;
 const migrated=await imported(legacy);
 assert(migrated.api.active().menuHasRun);assert.equal(migrated.api.camp().role,'scout');
 assert.equal(migrated.api.P.role,'standard','An old run cannot inherit the camp’s newly selected role');
 assert.equal(migrated.api.P.hp,fullHealth);assert.equal(migrated.api.P.hpMax,fullHealth);
 await migrated.continue();migrated.api.save();await tick();assert.equal(JSON.parse(migrated.api.record()).player.role,'standard');
 const oldCamp=copy(camp);delete oldCamp.role;
 const old=await imported(legacy,oldCamp);assert.equal(old.api.camp().role,'standard');assert(old.api.chooseRole('guard'));
 for(const mutate of [p=>p.role='unknown',p=>delete p.role,p=>delete p.roleState,p=>p.roleState.shield=-1,p=>p.roleState.shield=25001,p=>p.role='scout']){
  const invalid=copy(snapshot);mutate(invalid.player);
  const broken=await imported(invalid);assert(!broken.api.active().menuHasRun);
  broken.api.start();await tick();assert.equal(broken.api.record(),JSON.stringify(invalid),'Preserve malformed role checkpoints on disk');
 }
 console.log('PASS role checkpoints '+mode+': current and next loadouts, cooldowns, legacy saves and invalid records');
}
async function buildingJourney(mode){
 const reload=db=>boot(db,mode),key=(mode==='qa'?'vacky_qa_v1:':'')+'vacky_arena_camp_v1';
 const empty={keep:0,armoury:0,forge:0},ids=Object.keys(empty);
 let h=await reload(new Map()),a=h.api;
 assert.deepEqual(copy(a.camp().buildings),empty);
 const prices=Object.fromEntries(ids.map(id=>[id,copy(a.prices(id))]));
 for(const costs of Object.values(prices)){
  assert.equal(costs.length,3);assert(costs.every(n=>Number.isSafeInteger(n)&&n>0));
 }
 assert(!a.upgrade('keep',0));assert.equal(a.camp().parts,0);
 assert(!a.sky(1));assert(!a.sky(2));assert(!a.sky(-1));assert(!a.sky(3));assert(!a.sky('0'));
 const legacy=copy(a.camp());delete legacy.buildings;
 legacy.parts=prices.keep[0]-1;legacy.rangeTier=2;legacy.rangeBest=8;
 h=await reload(new Map([[key,JSON.stringify(legacy)]]));a=h.api;
 assert(!a.readOnly());assert.deepEqual(copy(a.camp().buildings),empty);
 assert(!a.upgrade('keep',0));assert.equal(a.camp().parts,legacy.parts);
 assert.equal(a.camp().rangeTier,2);assert.equal(a.camp().rangeBest,8);
 const total=Object.values(prices).flat().reduce((sum,n)=>sum+n,0);
 a.bank(total*2);await tick();
 for(const [id,level] of [['keep',1],['keep',-1],['keep','0'],['unknown',0],['__proto__',0],['constructor',0]]){
  assert(!a.upgrade(id,level),'Invalid or stale purchase must be rejected');
 }
 assert.deepEqual(copy(a.camp().buildings),empty);assert.equal(a.camp().parts,total*2);
 assert(a.upgrade('keep',0));await tick();
 assert(!a.upgrade('keep',0));assert.equal(a.camp().parts,total*2-prices.keep[0]);
 h=await reload(h.db);a=h.api;assert.equal(a.camp().buildings.keep,1);
 assert(a.chooseRole('guard'));await tick();a.start();await tick();a.seed();await tick();
 assert(!a.upgrade('armoury',0),'Combat cannot spend camp parts');
 assert(a.collect());await tick();assert(a.wallet()>0);
 assert(a.returnToMainMenu());await tick();
 const before=copy(a.camp()),run=copy(a.checkpoint()),gear=heroReceipt(a),inventory=copy(a.inventory);
 h.fail(true);a.upgrade('armoury',0);await tick();assert(a.blocked());
 assert(!a.upgrade('forge',0),'A pending transaction blocks another purchase');
 const old=await reload(new Map(h.db));
 assert.deepEqual(copy(old.api.camp()),before,'Neither the upgrade nor its debit may persist alone');
 assert.deepEqual(heroReceipt(old.api),gear);
 h.fail(false);await h.retry();assert(!a.blocked());
 h=await reload(h.db);a=h.api;
 let balance=before.parts-prices.armoury[0];
 const expected={keep:1,armoury:1,forge:0};
 assert.deepEqual(copy(a.camp().buildings),expected);assert.equal(a.camp().parts,balance);
 const writes=h.writes();
 assert(!a.upgrade('armoury',0),'Retry must not recharge a stale purchase');
 assert(!a.sky(2));await tick();assert.equal(h.writes(),writes,'Rejected purchases and locked skies must not write or block a valid purchase');
 for(const id of ids){
  while(expected[id]<3){
   const level=expected[id]++;
   assert(a.upgrade(id,level));await tick();balance-=prices[id][level];
   assert(!a.upgrade(id,level));assert.deepEqual(copy(a.camp().buildings),expected);
   assert.equal(a.camp().parts,balance);
  }
  assert(!a.upgrade(id,3),'A maxed building must not consume parts');
 }
 h=await reload(h.db);a=h.api;
 assert.deepEqual(copy(a.camp()),{...before,parts:balance,buildings:expected});
 assert(a.sky(2));await tick();h=await reload(h.db);a=h.api;
 assert.equal(a.camp().sky,2);assert.equal(a.camp().parts,balance,'Lighting must be free');
 assert(a.active().menuHasRun);assert.deepEqual(heroReceipt(a),gear);
 assert.deepEqual(copy(a.inventory),inventory);assert.deepEqual(copy(a.checkpoint().player),run.player);
 assert.deepEqual(copy(a.checkpoint().economy),run.economy,'Carried parts must stay untouched');
 await h.continue();assert.deepEqual(heroReceipt(a),gear);
 for(const level of [-1,1.5,4,'1']){
  const raw=JSON.stringify({...legacy,parts:total,buildings:{...empty,forge:level}});
  const bad=await reload(new Map([[key,raw]]));
  assert(bad.api.readOnly());assert(!bad.api.upgrade('keep',0));await tick();
  assert.equal(bad.db.get(key),raw,'A damaged building record must be preserved');
 }
 console.log('PASS camp buildings '+mode+': migration, all tiers, no duplicate charges, resume, retry and invalid saves');
}
async function campBenefitJourney(mode){
 const reload=(db,day=20799)=>boot(db,mode,day);
 let h=await reload(new Map()),a=h.api;
 a.bank(200);await tick();
 for(const id of ['keep','armoury','forge']){assert(a.upgrade(id,0));await tick();}
 assert.equal(a.camp().parts,128);
 assert(!a.round(7,14,true));assert(!a.round(8,8,false),'Untimed drills cannot pay');
 h.fail(true);a.round(8,18,true);await tick();assert(a.blocked());
 const old=await reload(new Map(h.db));
 assert.equal(old.api.camp().parts,128);assert(!old.api.bounty().claimed);
 h.fail(false);await h.retry();h=await reload(h.db);a=h.api;
 assert.equal(a.camp().parts,132);assert.equal(a.bounty().paid,4);
 assert(a.upgrade('armoury',1));await tick();
 assert.equal(a.bounty().amount,8);assert.equal(a.bounty().paid,4);
 const writes=h.writes(),look={head:'plume',scarf:'ribbon',emblem:'bolt'};
 assert(!a.round(12,30,true));assert(!a.wear(look,44));await tick();
 assert.equal(h.writes(),writes,'A repeated reward or stale full price should not lock the next action');
 assert(a.wear(look,41));await tick();assert.equal(a.camp().parts,37);
 a.start();await tick();a.seed();await tick();
 assert.equal(a.camp().parts,66);assert.equal(a.wallet(),0);
 assert(!a.round(8,18,true),'Battles cannot issue range rewards');
 const checkpoint=copy(a.checkpoint());
 h=await reload(h.db);a=h.api;assert(a.active().menuHasRun);
 assert.deepEqual(copy(a.P.campRun.contractsPaid),[{id:'reds100',reward:12},{id:'partner',reward:17}]);
 assert(a.upgrade('keep',1));await tick();
 assert.deepEqual(copy(a.orders().map(x=>x.reward)),[12,17,29]);
 h=await reload(h.db,20800);a=h.api;assert(a.active().menuHasRun);
 assert.equal(a.round(8,18,true),8);await tick();
 h=await reload(h.db,20800);a=h.api;assert.equal(a.camp().parts,8);
 assert.deepEqual(copy(a.checkpoint().player),checkpoint.player);
 assert.deepEqual(copy(a.checkpoint().economy),checkpoint.economy);
 await h.continue();a.die();await tick();
 h=await reload(h.db,20800);assert.equal(h.api.camp().parts,8);
 console.log('PASS camp benefits '+mode+': atomic payout, upgrade, discount, UTC reset and saved battle');
}
async function fishingJourney(mode){
 const reload=db=>boot(db,mode),key=(mode==='qa'?'vacky_qa_v1:':'')+'vacky_arena_camp_v1';
 const demo=await reload(new Map());assert(demo.api.fishPanel());
 demo.el('fishCast').style.setProperty=noop;
 demo.el('campContent').querySelectorAll('*').forEach(el=>{el.style.setProperty=noop;});
 demo.el('fishCast').click();
 for(const key of [' ','Enter']){
  demo.api.pressReel(key);assert(demo.api.reeling(),'Modal must pass reel presses through to the focused button');
  demo.el('fishCast').onkeyup({key});assert(!demo.api.reeling());
 }
 const legacy=copy((await reload(new Map())).api.camp());delete legacy.fishing;
 legacy.parts=300;legacy.harbour={levels:{yard:1,beacon:2,market:1},claimed:[2],voyage:{route:0,progress:3}};
 let h=await reload(new Map([[key,JSON.stringify(legacy)]])),a=h.api;
 assert(!a.readOnly());assert(a.fishSpot(2));assert(!a.fishSpot(1));
 assert(!a.land({id:3,grams:400}));
 a.start();a.ready();await tick();assert(!a.upgradeLodge(0));
 a.crossStage();await tick();assert(!a.land({id:6,grams:400}));
 h=await reload(h.db);a=h.api;
 assert(a.active().menuHasRun);
 const wallet=a.wallet(),before=copy(a.camp().harbour);
 for(let lv=0;lv<3;lv++){assert(a.upgradeLodge(lv));await tick();}
 assert(a.sky(2));await tick();
 const token={id:6,grams:400},balance=a.camp().parts;
 h.fail(true);a.land(token);await tick();assert(a.blocked());assert(!a.land(token));
 const previous=(await reload(new Map(h.db))).api.camp();
 assert.equal(previous.parts,balance);assert.equal(previous.fishing.records[6],0);
 h.fail(false);await h.retry();h=await reload(h.db);a=h.api;
 assert.equal(a.camp().parts,balance+8);assert.equal(a.camp().fishing.trophy,6);
 assert.deepEqual(copy(a.camp().harbour),before);assert.equal(a.camp().sky,2);
 assert.equal(a.camp().fishing.paid,1);assert.equal(a.camp().fishing.records[6],400);
 assert(a.mount(-1));await tick();assert.equal(a.wallet(),wallet);
 await h.continue();assert.equal(a.P.stage,2);assert.equal(a.wallet(),wallet);
 console.log('PASS fishing save and retry, voyage intact, suspended run preserved',mode);
}
async function kennelJourney(mode){
 const reload=db=>boot(db,mode),prefix=mode==='qa'?'vacky_qa_v1:':'';
 const demo=await reload(new Map());
 demo.api.bank(195);await tick();assert(demo.api.kennelPanel());
 demo.el('kennelTrain').click();
 const commands=demo.api.lesson().steps;
 for(let i=0;i<38;i++)await demo.frame(90);
 assert.equal(demo.api.lesson().phase,'input');
 for(const i of commands)demo.el('kennelCmd-'+i).click();
 await tick();assert.equal(demo.api.camp().kennel.ranks.dog,1);
 await demo.frame(600);demo.el('kennelTrain').click();
 for(const level of [1,2,3]){
  assert(!demo.el('kennelBuy').disabled);demo.el('kennelBuy').click();
  await tick();await demo.frame(650);assert.equal(demo.api.camp().kennel.level,level);
 }
 demo.el('kennelBuy').click();assert(!demo.el('kennelTrain').disabled);
 demo.el('kennelPet-cat').click();demo.el('kennelTrain').click();
 assert.equal(demo.api.lesson().type,'cat');demo.el('kennelCancel').click();
 let h=await reload(new Map()),a=h.api;
 a.bank(195);await tick();assert(a.train('boar'));await tick();
 a.start();await tick();a.ready();a.seed();await tick();
 assert(a.returnToMainMenu());await tick();
 const snapshot=JSON.parse(a.record());
 for(let lv=0;lv<3;lv++){assert(a.upgradeKennel(lv));await tick();}
 assert(a.train('boar'));await tick();
 assert.equal(a.rank('boar'),1);assert.equal(a.P.pet.reviveMs,8500);
 h=await reload(h.db);a=h.api;
 assert(a.active().menuHasRun);assert.equal(a.camp().kennel.level,3);assert.equal(a.camp().kennel.ranks.boar,2);
 await h.continue();
 assert.equal(a.P.campRun.kennelLevel,0);assert.equal(a.rank('boar'),1);assert.equal(a.P.pet.reviveMs,8500);
 assert(a.returnToMainMenu());await tick();assert(a.requestRunRestart('menu'));assert(a.confirmRunRestart());await tick();
 a.seed();await tick();h=await reload(h.db);a=h.api;
 assert.equal(a.P.campRun.kennelLevel,3);assert.equal(a.rank('boar'),2);assert.equal(a.P.pet.reviveMs,7500);
 // Checkpoints from before the kennel must stay untrained even if the camp has advanced.
 delete snapshot.camp.kennelLevel;delete snapshot.camp.training;
 const imported=await reload(new Map([[prefix+RUN_KEY,JSON.stringify(snapshot)],[prefix+'vacky_arena_camp_v1',JSON.stringify(a.camp())]]));
 assert(imported.api.active().menuHasRun);await imported.continue();
 assert.equal(imported.api.rank('boar'),0);assert.equal(imported.api.P.pet.reviveMs,8500);
 console.log('PASS kennel checkpoints '+mode+': retained skills, next-run revival bonus and legacy saves');
}
async function harbourJourney(mode){
 const reload=db=>boot(db,mode),key=(mode==='qa'?'vacky_qa_v1:':'')+'vacky_arena_camp_v1';
 const fresh=await reload(new Map()),legacy=copy(fresh.api.camp());delete legacy.harbour;
 for(const button of ['btnHarbour','siteVoyages','voyageAction'])fresh.el(button).click();
 await tick();await fresh.frame(100);
 assert.equal(fresh.api.phase(),'sailing');
 assert(fresh.api.sitePainted(),'A pending save must not leave the reduced motion scene blank');
 legacy.parts=600;legacy.buildings={keep:2,armoury:1,forge:0};legacy.sky=1;
 let h=await reload(new Map([[key,JSON.stringify(legacy)]])),a=h.api;
 assert(!a.readOnly());assert.equal(a.phase(),'idle');assert(!a.sail(1));
 assert(a.upgrade('beacon',0));await tick();assert(a.sail(1));await tick();
 assert(!a.sail(0));assert.equal(a.camp().parts,572);assert.equal(a.camp().sky,1);
 const outfit={head:null,scarf:null,emblem:'wheel'};
 assert(!a.wear(outfit,0));assert(!a.chest(a.camp().harbour.voyage));
 a.start();a.ready();await tick();
 for(let stage=1;stage<=4;stage++){a.crossStage();await tick();}
 assert.equal(a.camp().harbour.voyage.progress,4);assert(!a.upgrade('market',0));
 assert.match(a.receipt(),/4\/10/);
 h.fail(true);a.defeat();await tick();assert(a.blocked());
 const prior=await reload(new Map(h.db));
 assert.equal(prior.api.P.stage,5);assert.equal(prior.api.camp().harbour.voyage.progress,4);
 h.fail(false);await h.retry();h=await reload(h.db);a=h.api;
 assert.equal(a.P.stage,6);assert.equal(a.camp().harbour.voyage.progress,5);
 await h.continue();assert(a.collect());await tick();a.save();await tick();
 assert.equal(a.camp().harbour.voyage.progress,5,'No second stage for a boss bag or save');
 a.die();await tick();
 h=await reload(h.db);a=h.api;
 assert.equal(a.phase(),'sailing');assert.equal(a.camp().harbour.voyage.progress,5);
 a.start();a.ready();await tick();
 for(let stage=1;stage<=4;stage++){a.crossStage();await tick();}
 assert.equal(a.camp().harbour.voyage.progress,9);assert.equal(a.phase(),'sailing');
 assert(a.returnToMainMenu());await tick();
 const checkpoint=copy(a.checkpoint());
 assert(a.upgrade('market',0));await tick();assert(a.upgrade('yard',0));await tick();
 assert.equal(a.phase(),'ready');assert(!a.wear(outfit,0),'An unclaimed chest must not unlock an outfit');
 const before=copy(a.camp()),trip=a.camp().harbour.voyage;
 h.fail(true);a.chest(trip);await tick();assert(a.blocked());assert(!a.chest(trip));
 const saved=await reload(new Map(h.db));
 assert.deepEqual(copy(saved.api.camp()),before,'The chest, payout and outfit must commit together');
 h.fail(false);await h.retry();h=await reload(h.db);a=h.api;
 assert(a.active().menuHasRun);assert.equal(a.phase(),'idle');assert(!a.chest(trip));
 assert.deepEqual(copy(a.camp().harbour.claimed),[1]);
 assert.equal(a.camp().parts,before.parts+12);assert.deepEqual(copy(a.camp().buildings),legacy.buildings);
 assert.deepEqual(copy(a.camp().wardrobe.look),legacy.wardrobe.look);
 assert(a.wear(outfit,0));await tick();assert(a.sail(0));await tick();
 h=await reload(h.db);a=h.api;
 assert.equal(a.camp().parts,before.parts+12);assert.equal(a.camp().wardrobe.look.emblem,'wheel');
 assert.deepEqual(copy(a.checkpoint().player),checkpoint.player);
 assert.deepEqual(copy(a.checkpoint().economy),checkpoint.economy);
 assert.equal(a.camp().harbour.voyage.progress,0,'A new voyage starts at the current stage');
 await h.continue();a.defeat();await tick();assert.equal(a.camp().harbour.voyage.progress,1);
 console.log('PASS harbour journey '+mode+': legacy saves, voyages across runs, upgrades, retries and outfit');
}
async function eventJourney(mode){
 const reload=db=>boot(db,mode,20800);
 let h=await reload(new Map()),a=h.api;a.start();a.ready();await tick();
 assert(a.event('outpost'));await tick();a.hold(2100);await tick();
 const unfinished=new Map(h.db);
 h=await reload(h.db);a=h.api;assert.equal(a.P.arenaEvent.held,2100);assert.equal(a.wallet(),0);
 await h.continue();h.fail(true);a.hold(2400);await tick();assert(a.blocked());
 const prior=await reload(new Map(h.db));assert.equal(prior.api.camp().parts,0);assert.equal(prior.api.wallet(),0);
 assert.equal(prior.api.record(),(await reload(unfinished)).api.record());
 h.fail(false);await h.retry();h=await reload(h.db);a=h.api;assert.equal(a.wallet(),4);assert.equal(a.camp().parts,15);
 assert.equal(a.P.arenaEvent,null);assert.deepEqual(copy(a.P.campRun.contractsPaid),[{id:'event',reward:15}]);
 await h.continue();assert(!a.event('chest'),'Reload must not roll another event for this stage');a.die();await tick();
 h=await reload(h.db);assert.equal(h.api.camp().parts,19,'Event and contract must each pay once after death');
 console.log('PASS event and contract checkpoint '+mode);
}
async function economyJourney(mode){
 let h=await boot(new Map(),mode),a=h.api;
 a.start();a.ready();await tick();
 for(let n=1;n<=4;n++){a.crossStage();await tick();}
 assert.equal(a.wallet(),8,'Four completed waves fund half the range');
 a.defeat();await tick();a.ready();assert(a.collect());await tick();assert.equal(a.wallet(),16);
 h=await boot(h.db,mode);a=h.api;await h.continue();a.approach();assert(!a.buy('invalid'));
 a.P.hp=a.P.hpMax;assert(!a.buy('heal'),'Full health costs nothing');assert.equal(a.wallet(),16);
 h.el('cart-reroll').onclick();assert.equal(a.wallet(),16,'A hidden shop button cannot charge');
 h.el('caravanOpen').onclick();await tick();assert(a.active().userPaused);assert(!h.el('caravanShop').classList.contains('hidden'));
 const shoppingTime=a.P.runMs;await h.frame(500);assert.equal(a.P.runMs,shoppingTime,'Reading a shop suspends combat');
 h.el('cart-reroll').onclick();await tick();h.el('cart-reroll').onclick();assert.equal(a.wallet(),11);
 h.el('caravanClose').onclick();await tick();assert(!a.active().paused);assert(h.el('caravanShop').classList.contains('hidden'));
 h=await boot(h.db,mode);a=h.api;await h.continue();assert.equal(a.wallet(),11);assert.equal(a.P.economy.rerolls,1);
 a.chooseLevel();await tick();const original=copy(a.levelOffer());const reroll=h.el('levelReroll');
 assert(!reroll.hidden);reroll.onclick();await tick();assert.equal(a.P.economy.rerolls,0);
 const offer=copy(a.levelOffer());assert(offer.pick.some(k=>!original.pick.includes(k))||offer.pet!==original.pet);
 h=await boot(h.db,mode);a=h.api;await h.continue();assert.deepEqual(copy(a.levelOffer()),offer);
 h.el('cards').children[0].onclick({detail:0});await tick();
 a.approach();a.P.hp=a.P.hpMax-1;assert(a.buy('heal'));assert.equal(a.P.hp,a.P.hpMax);assert(!a.buy('heal'));assert.equal(a.wallet(),5);
 await tick();const beforeDeath=new Map(h.db);h.fail(true);a.die();await tick();assert(a.blocked());
 const old=await boot(new Map(beforeDeath),mode);assert.equal(old.api.camp().parts,0);assert.equal(old.api.wallet(),5);
 h.fail(false);await h.retry();h=await boot(h.db,mode);a=h.api;assert.equal(a.camp().parts,5);assert(!a.active().running);
 a.start();a.ready();for(let stage=1;stage<=4;stage++){a.crossStage();await tick();}a.defeat();await tick();assert(a.collect());await tick();
 a.die();await tick();assert.equal(a.camp().parts,21);assert(a.build(0));assert(!a.build(0),'Stale button cannot buy twice');assert(!a.build(1));await tick();
 h=await boot(h.db,mode);assert.equal(h.api.camp().parts,5);assert.equal(h.api.camp().rangeTier,1);
 console.log('PASS economy journey '+mode+': earn, restore stall, buy exactly once, reroll, save failure, settlement and permanent construction');
}
(async()=>{
 for(const mode of ['local','qa','playgama']){
  await exercise(mode);await economyJourney(mode);await eventJourney(mode);await roleJourney(mode);
  await buildingJourney(mode);await campBenefitJourney(mode);await harbourJourney(mode);await fishingJourney(mode);await kennelJourney(mode);
  let h=await boot(new Map(),mode);h.api.bank(100);await tick();const before=new Map(h.db);
  const look={head:'plume',scarf:'ribbon',emblem:'bolt'};
  h.fail(true);h.api.wear(look,44);await tick();assert(h.api.blocked());
  let control=await boot(before,mode);assert.equal(control.api.camp().parts,100);assert.equal(control.api.camp().wardrobe.owned.length,0);
  h.fail(false);await h.retry();h=await boot(h.db,mode);assert.equal(h.api.camp().parts,56);
  assert.deepEqual(copy(h.api.camp().wardrobe.look),look);assert.deepEqual(copy(h.api.camp().wardrobe.owned),['plume','ribbon']);
  assert(!h.api.wear(look,44));assert.equal(h.api.camp().parts,56);
 }
 // Real transition hooks, not just test-forced checkpoints. Saving must be
 // event-driven: walking for many frames must not rewrite the cloud record.
 for(const mode of ['local','qa','playgama']){
  let h=await boot(new Map(),mode),a=h.api;a.start();await tick();a.ready();await tick();await h.frame();await tick();
  const rolled=copy(a.delivery());assert(rolled.rolled);a.checkpoint();
  const writes=h.writes();for(let i=0;i<35;i++)await h.frame();assert.equal(h.writes(),writes,'Ordinary frames must not save repeatedly');
  h=await boot(h.db,mode);a=h.api;assert.deepEqual(copy(a.delivery()),rolled,'The first airdrop roll is durable before stage 2');
  await h.continue();a.crossStage();await tick();h=await boot(h.db,mode);a=h.api;assert.equal(a.P.stage,2,'Stage boundary automatically checkpoints');
  await h.continue();a.chooseLevel();await tick();const offer=copy(a.levelOffer());a.checkpoint();
  h=await boot(h.db,mode);a=h.api;await h.continue();assert.deepEqual(copy(a.levelOffer()),offer,'Pending upgrade choices must not reroll');
  assert(!h.el('levelup').classList.contains('hidden'));h.el('cards').children[0].onclick({detail:0});await tick();
  const gear=copy(a.P.gear);h=await boot(h.db,mode);a=h.api;await h.continue();assert.deepEqual(copy(a.P.gear),gear);assert.equal(a.levelOffer(),null,'Chosen card cannot be spent again');
  a.liveBoss();await tick();a.pendingDeadBoss();await tick();h=await boot(h.db,mode);a=h.api;assert.equal(a.bossSnapshot().hp,0,'A defeated boss waiting for an upgrade must not respawn alive');
  console.log('PASS checkpoint automatic '+mode+': first roll, stage transition, no frame writes, upgrade latch and defeated boss');
 }
 const valid=await boot();valid.api.start();await tick();valid.api.seed();await tick();
 const baseline=JSON.parse(valid.api.record());
 for(const type of ['dog','cat']){
  const old=copy(baseline);Object.assign(old.pet,{type,lvl:3,hp:1,dead:0,cd:240});
  const saved=await boot(new Map([[RUN_KEY,JSON.stringify(old)]]));const p=saved.api.P.pet;
  assert.equal(p.type,type);assert.equal(p.hp,1);assert.equal(p.lvl,3);assert.equal(p.hpMax,type==='dog'?7:9);
  assert.equal(p.reviveMs,type==='dog'?10000:8500);assert(!p.burstPending&&!p.swipeT);
 }
 const legacy=copy(baseline),camp=copy(valid.api.camp());delete legacy.economy;delete camp.parts;delete camp.rangeTier;delete camp.rangeBest;
 delete legacy.arenaEvents;delete legacy.camp.contracts;delete legacy.camp.contractsPaid;delete camp.contracts;
 const migrated=await boot(new Map([[RUN_KEY,JSON.stringify(legacy)],['vacky_arena_camp_v1',JSON.stringify(camp)]]));
 assert(migrated.api.active().menuHasRun);assert.equal(migrated.api.wallet(),0);assert.equal(migrated.api.camp().parts,0);assert.equal(migrated.api.camp().kills,camp.kills);
 await migrated.continue();migrated.api.crossStage();await tick();assert.equal(migrated.api.wallet(),2);
 assert.equal(migrated.api.camp().parts,0,'Legacy kills must not complete new contracts retroactively');
 for(const mutate of [q=>q.player.gear.gun=99,q=>q.player.hp=null,q=>q.pet.type='unknown',q=>q.delivery.weapon='invalid',q=>q.collected=[5],q=>q.clocks.queuedLevels=-1,q=>q.economy.earned=500,q=>q.economy.stages=[1,1]]){
  const q=copy(baseline);mutate(q);const raw=JSON.stringify(q),h=await boot(new Map([[RUN_KEY,raw]]));assert.equal(h.api.active().menuHasRun,false);assert.equal(h.api.record(),raw);
 }
 for(const raw of ['{invalid',JSON.stringify({version:999,active:true})]){
  const db=new Map([[RUN_KEY,raw]]),h=await boot(db);assert.equal(h.api.active().menuHasRun,false);assert.equal(h.api.record(),raw,'Unreadable checkpoint must be preserved');h.api.start();await tick();assert.equal(h.api.record(),raw,'New play must not overwrite unknown checkpoint data');
 }
 console.log('PASS checkpoint bundle: corrupt and future run records preserved');
})().catch(error=>{console.error(error);process.exitCode=1;});
