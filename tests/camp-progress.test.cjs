const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync(path.join(__dirname,'../src/camp-progress.js'),'utf8');
function setup(saved,cloud=false,legacy={}){
 const db=new Map(saved===undefined?[]:[['vacky_arena_camp_v1',saved]]),writes=[];
 const box={assert,meta:legacy,WEAPONS:{basic:{},shotgun:{},sniper:{},minigun:{}},P:{runMs:0,stage:1,testRun:false},score:0,bossRunLog:[],fail:false};
 const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>{if(box.fail)throw Error('Denied');writes.push(k);db.set(k,v);}};
 box.localStorage=cloud?{getItem(){throw Error('Cloud read browser');},setItem(){throw Error('Cloud wrote browser');}}:storage;
 if(cloud)box.Playables={storage,blocked:false};vm.createContext(box);vm.runInContext(code,box);
 return {box,db,writes,run:s=>vm.runInContext(s,box)};
}
for(const cloud of [false,true]){
 const h=setup(undefined,cloud);h.run(`
 assert.equal(campReadOnly,false);assert(campWeaponOpen('basic'));assert(!campChoose('weapon','sniper'));assert(!campChoose('trial','rush'));assert(!campChoose('__proto__','x'));
 beginCampRun();assert.equal(P.wtype,'basic');assert.equal(checkpointCamp(),false);
 P.runMs=1000;P.stage=5;score=100;bossRunLog=[{stage:5,id:'hunter',clean:true}];assert(checkpointCamp());
 assert.equal(campProfile.kills,100);assert.equal(campProfile.bosses,1);assert(!campUnlocked('first'));assert(!campChoose('weapon','shotgun'));assert(campUnlocked('clean'));assert.deepEqual(P.campRun.unlocks,['clean']);
 checkpointCamp();checkpointCamp();assert.equal(campProfile.kills,100);assert.equal(campProfile.bosses,1);
 P.stage=10;checkpointCamp();assert(!campUnlocked('ten'));assert.equal(campProfile.midBossWins,0,'Arrival at stage 10 is not a boss defeat');
 bossRunLog.push({stage:10,id:'bruiser'});checkpointCamp();assert(!campWeaponOpen('shotgun'));assert.equal(campProfile.midBossWins,1);
 P.stage=15;bossRunLog.push({stage:15,id:'gunner'});checkpointCamp();assert(campUnlocked('first'));assert(!campUnlocked('ten'));
 checkpointCamp();assert.equal(campProfile.bosses,3);assert.equal(campProfile.midBossWins,1);assert.deepEqual(P.campRun.unlocks,['clean','first']);
 assert(campChoose('weapon','shotgun'));assert.equal(P.wtype,'basic','loadout must not alter active run');
 P.runMs=0;P.stage=1;score=0;bossRunLog=[];beginCampRun();assert.equal(P.wtype,'shotgun');
 P.runMs=2000;P.stage=10;score=400;bossRunLog=[{stage:10,id:'bruiser'}];checkpointCamp();assert.equal(campProfile.kills,500);assert.equal(campProfile.midBossWins,2);assert(!campUnlocked('ten'));assert(!campUnlocked('crowd'));assert(campStyleOpen('tide'));
 assert(campChoose('style','tide'));assert.equal(P.campStyle,'classic');
 const before=JSON.stringify(campProfile);P.testRun=true;score=10000;P.runWon=true;checkpointCamp();assert.equal(JSON.stringify(campProfile),before);
 P.testRun=false;P.runWon=false;score=450;fail=true;assert(!checkpointCamp());assert(campSaveError);assert.equal(campProfile.kills,500);
 assert(!campChoose('weapon','sniper'));assert.equal(campProfile.weapon,'shotgun');fail=false;checkpointCamp();assert.equal(campProfile.kills,550);assert(!campSaveError);checkpointCamp();assert.equal(campProfile.kills,550);
 P.stage=20;P.runWon=true;P.runMs=1200000;P.trial='normal';bossRunLog=[{stage:10,id:'bruiser'},{stage:15,id:'gunner'},{stage:20,id:'shaman'}];checkpointCamp();
 assert(campUnlocked('clear'));assert(campUnlocked('collection'));assert.equal(campProfile.wins,1);checkpointCamp();assert.equal(campProfile.wins,1);assert.equal(campProfile.best.normal,1200000);
 assert(campChoose('trial','rush'));P.runWon=false;P.runMs=0;score=0;bossRunLog=[];beginCampRun();assert.equal(P.trial,'rush');assert.equal(P.campStyle,'tide');assert.equal(campModifier('speed'),1.15);assert.equal(campModifier('bossHP'),1);
 P.runMs=1500000;P.stage=10;score=2949;bossRunLog=[{stage:10,id:'hunter'}];checkpointCamp();assert(campUnlocked('ten'));assert.equal(campProfile.midBossWins,3);
 assert.equal(campProfile.kills,3499);assert(!campWeaponOpen('minigun'));score++;checkpointCamp();assert(campUnlocked('crowd'));assert(campWeaponOpen('minigun'));assert(campWeaponOpen('laser'));
 P.runWon=true;checkpointCamp();assert(campUnlocked('trial'));assert.equal(campProfile.best.rush,1500000);assert.equal(campProfile.best.normal,1200000);assert(campStyleOpen('ember'));
 P.trial='bosses';assert.equal(campModifier('bossHP'),1.25);assert.equal(campModifier('speed'),1);P.trial='elites';assert.equal(campModifier('eliteInterval'),1/1.3);
 `);
 assert(h.writes.every(k=>k==='vacky_arena_camp_v1'),'Other save keys modified');
 const reload=setup(h.db.get('vacky_arena_camp_v1'),cloud);reload.run(`assert(campUnlocked('first'));assert(campUnlocked('ten'));assert(campUnlocked('crowd'));assert(campUnlocked('trial'));assert.equal(campProfile.kills,3500);assert.equal(campProfile.weapon,'shotgun');assert.equal(campProfile.style,'tide');`);
 if(cloud){h.run(`Playables.blocked=true;assert(!campChoose('weapon','sniper'));`);}
}
for(const raw of ['{','null','[]','{"version":99}','{"version":1}']){
 const h=setup(raw);h.run(`assert(campReadOnly);assert(!campChoose('weapon','basic'));beginCampRun();P.runMs=500;score=1000;assert(!checkpointCamp());`);assert.equal(h.db.get('vacky_arena_camp_v1'),raw);assert.equal(h.writes.length,0);
}
const veteran=setup(undefined,false,{bestClearMs:999000,hp:4});veteran.run(`assert(campUnlocked('clear'));assert(campWeaponOpen('sniper'));assert.equal(campProfile.best.normal,999000);assert.equal(meta.hp,4);`);assert.equal(veteran.writes.length,0);
// A late parse failure must not return the partially populated working profile.
const partial={version:1,kills:500,bosses:4,stage:20,wins:'broken',shotgunStage:10,clean:1,bossTypes:[],trialWins:{},best:{}};
const broken=setup(JSON.stringify(partial));broken.run(`assert(campReadOnly);assert.equal(campProfile.kills,0);assert(!campUnlocked('first'));assert(!campWeaponOpen('minigun'));assert(!retryCampSave());`);assert.equal(broken.writes.length,0);
for(const bad of [[],true,'broken']){
 const sample={...partial,wins:1,trialWins:bad};setup(JSON.stringify(sample)).run(`assert(campReadOnly);assert.equal(campProfile.wins,0);`);
}
const locked={version:1,kills:0,bosses:0,stage:0,wins:0,shotgunStage:0,clean:0,bossTypes:[],trialWins:{},best:{},weapon:'sniper',style:'ember',trial:'bosses'};
const normalized=setup(JSON.stringify(locked));normalized.run(`assert(!campReadOnly);assert.equal(campProfile.weapon,'basic');assert.equal(campProfile.style,'classic');assert.equal(campProfile.trial,'normal');`);assert.equal(normalized.writes.length,0);
// A v1 badge or chosen loadout alone never proves a purchase or a weapon unlock.
for(const [counts,earned] of [[{bosses:1},['first']],[{stage:10},['ten']],[{kills:500},['crowd']],[{bosses:1,stage:10,kills:500},['first','ten','crowd']]]){
 const old={...locked,...counts};const migrated=setup(JSON.stringify(old));
 assert.deepEqual([...migrated.run('campProfile.legacyWeaponGoals')],earned);assert.equal(migrated.writes.length,0);
 assert.equal(migrated.run('campProfile.kills'),old.kills);assert.equal(migrated.run('campProfile.midBossWins'),0);
 migrated.run('assert(retryCampSave())');const raw=migrated.db.get('vacky_arena_camp_v1');
 assert.equal(JSON.parse(raw).version,2);assert.deepEqual([...setup(raw).run('campProfile.legacyWeaponGoals')],earned);
}
const current=setup().run('JSON.stringify(blankCamp())');
for(const change of [{legacyWeaponGoals:['crowd']},{legacyWeaponGoals:['ten','ten'],stage:10},{legacyWeaponGoals:'first'},{midBossWins:null},{midBossWins:-1},{midBossWins:3.2}]){
 const raw=JSON.stringify({...JSON.parse(current),...change});const invalid=setup(raw);
 invalid.run('assert(campReadOnly);assert(!retryCampSave())');assert.equal(invalid.db.get('vacky_arena_camp_v1'),raw);
}
setup().run(`beginCampRun();P.runMs=100;score=3500;fail=true;checkpointCamp();assert(campSaveError);assert(!retryCampSave());assert.equal(campProfile.kills,0);fail=false;assert(retryCampSave());assert.equal(campProfile.kills,3500);assert.equal(P.campRun.unlocks.filter(id=>id==='crowd').length,1);retryCampSave();checkpointCamp();assert.equal(campProfile.kills,3500);assert.equal(P.campRun.unlocks.filter(id=>id==='crowd').length,1);`);
setup(undefined,false,{bestClearMs:999000}).run(`fail=true;assert(!campChoose('weapon','sniper'));fail=false;assert(retryCampSave());assert(!campSaveError);assert.equal(campProfile.weapon,'basic');`);
setup(undefined,false,{bestStage:20}).run(`assert(!campUnlocked('clear'));assert(!campWeaponOpen('sniper'));`);
const qa=setup(undefined,true);qa.run(`Playables.testStorage=true;Playables.cloud=false;beginCampRun();P.testRun=true;P.runMs=1000;score=3500;bossRunLog=[{stage:5,id:'hunter',clean:true},{stage:10,id:'bruiser'},{stage:15,id:'hunter'}];assert(checkpointCamp());assert(campUnlocked('first'));assert(campUnlocked('crowd'));assert(campUnlocked('clean'));checkpointCamp();assert.equal(campProfile.bosses,3);assert.equal(campProfile.midBossWins,1);Playables.cloud=true;score=3600;assert(!checkpointCamp());assert.equal(campProfile.kills,3500);`);
setup().run(`beginCampRun();P.runMs=100;score=40;fail=true;checkpointCamp();checkpointCamp();assert.equal(campProfile.kills,0);P.runMs=0;score=0;beginCampRun();P.runMs=100;score=30;checkpointCamp();fail=false;checkpointCamp();assert.equal(campProfile.kills,70);checkpointCamp();assert.equal(campProfile.kills,70);`);
// Simulate UTC boundaries inside each VM without touching the host clock.
const clock=`
 let today=21000,requests=0;
 Date.now=()=>today*86400000;
 function requestRunCheckpoint(){requests++;}
 function newRun(){
   Object.assign(P,{runMs:1,stage:1,testRun:false,runWon:false,pet:null,redKills:0,economy:{events:[]}});
   score=0;bossRunLog=[];beginCampRun();
 }
 function reds(n){for(let i=0;i<n;i++){noteContractKill();P.redKills++;score++;}}
 function boss(stage,clean=false){P.stage=stage;bossRunLog.push({stage,id:'hunter',clean});checkpointCamp();}
 function complete(stage){P.economy.events.push(stage);checkpointCamp();}
 function progress(){return contractBoard().map(o=>o.progress);}
`;
for(const cloud of [false,true]){
 const first=setup(undefined,cloud);
 first.run(clock+`
 campProfile=blankCamp();newRun();
 assert.deepEqual(contractBoard().map(o=>o.id),['reds100','partner','clean10']);
 assert.deepEqual(contractBoard().map(o=>o.reward),[10,15,25]);
 assert(contractBoard().every(o=>!o.done&&/[А-Яа-я]/.test(o.title)));
 globalThis.gameText=(ru,en)=>en;
 assert(contractBoard().every(o=>o.title&&!/[А-Яа-я]/.test(o.title)));
 score=900;reds(71);boss(5,true);boss(10,false);
 assert.deepEqual(progress(),[71,0,0]);assert.equal(campProfile.parts,0);
 newRun();reds(28);assert.equal(requests,0);reds(1);assert.equal(requests,1);
 fail=true;assert(!checkpointCamp());assert(!checkpointCamp());assert.equal(campProfile.parts,0);
 assert.equal(campDraft.parts,10);assert.equal(P.campRun.contractsPaid.length,1);
 fail=false;assert(retryCampSave());assert(checkpointCamp());assert.equal(campProfile.parts,10);
 P.pet={type:'dog'};boss(5);boss(10,true);reds(300);checkpointCamp();checkpointCamp();
 assert.deepEqual(progress(),[100,1,1]);assert.equal(campProfile.parts,50);
 assert.deepEqual(P.campRun.contractsPaid,[{id:'reds100',reward:10},{id:'partner',reward:15},{id:'clean10',reward:25}]);
 validateRunContracts(P.campRun,P,P.economy);
 `);
 const second=setup(first.db.get('vacky_arena_camp_v1'),cloud);
 second.run(clock+`
 assert(!campReadOnly);assert(contractBoard().every(o=>o.done));newRun();reds(100);boss(10,true);
 assert.equal(campProfile.parts,50);assert.equal(P.campRun.contractsPaid.length,0);
 // Uncheckpointed kills from yesterday do not count towards today's first order.
 reds(60);today++;assert.deepEqual(progress(),[0,0,0]);reds(1);checkpointCamp();assert.deepEqual(progress(),[1,0,0]);
 assert.deepEqual(contractBoard().map(o=>o.id),['reds150','event','boss15']);
 reds(149);complete(12);complete(17);boss(15);checkpointCamp();
 assert.deepEqual(progress(),[150,1,1]);assert.equal(campProfile.parts,100);
 today--;newRun();reds(200);P.pet={type:'boar'};boss(10,true);
 assert.equal(campProfile.parts,100,'Clock rollback must not pay yesterday a second time');
 today++;assert(contractBoard().every(o=>o.done));assert.equal(campProfile.parts,100);
 // The single-run event contract measures the best run on the current day.
 complete(2);today++;complete(7);checkpointCamp();
 assert.deepEqual(progress(),[0,0,1]);newRun();complete(2);assert.deepEqual(progress(),[0,0,1]);
 boss(5);reds(120);checkpointCamp();newRun();reds(80);boss(5);complete(2);checkpointCamp();
 assert.deepEqual(progress(),[200,2,1]);assert.equal(campProfile.parts,125);
 validateRunContracts(P.campRun,P,P.economy);complete(7);complete(12);
 assert.deepEqual(progress(),[200,2,2]);assert.equal(campProfile.parts,150);
 newRun();assert.equal(P.campRun.contractsPaid.length,0);assert.equal(P.campRun.contracts.events,0);
 today++;P.trial='rush';P.pet={type:'dog'};reds(500);boss(10,true);
 newRun();P.testRun=true;P.pet={type:'dog'};reds(500);boss(10,true);
 assert.deepEqual(progress(),[0,0,0]);assert.equal(campProfile.parts,150);
 `);
}
const oldCamp=JSON.parse(current);delete oldCamp.contracts;
const restored=setup(JSON.stringify(oldCamp));
restored.run(clock+`
 assert(!campReadOnly);campProfile.contracts.day=today;newRun();
 const legacy={};validateRunContracts(legacy,P);P.redKills=score=99;P.economy.events.push(2);
 beginRunContracts(legacy);P.campRun={...P.campRun,...legacy};checkpointCamp();assert.deepEqual(progress(),[0,0,0]);
 reds(1);checkpointCamp();assert.deepEqual(progress(),[1,0,0]);
 const mark=P.campRun.contracts,paid=P.campRun.contractsPaid;
 validateRunContracts(P.campRun,P,P.economy);
 for(const change of [{day:-1},{redKills:101},{events:2},{eventBase:2},{events:-1},{events:.5}]){
  assert.throws(()=>validateRunContracts({contracts:{...mark,...change},contractsPaid:paid},P,P.economy));
 }
 for(const receipts of [null,[null],[{id:'__proto__',reward:10}],[{id:'partner',reward:50}],Array(25).fill({id:'partner',reward:15})]){
  assert.throws(()=>validateRunContracts({contracts:mark,contractsPaid:receipts},P,P.economy));
 }
 assert.throws(()=>validateRunContracts({contractsPaid:[]},P,P.economy));
`);
for(const contracts of [null,{day:-1,progress:[0,0,0]},{day:21000,progress:[1,1]},{day:21000,progress:[101,0,0]},{day:21000,progress:[1,1,.5]}]){
 const raw=JSON.stringify({...oldCamp,contracts}),sample=setup(raw);
 sample.run('assert(campReadOnly);assert(!retryCampSave());');assert.equal(sample.db.get('vacky_arena_camp_v1'),raw);
}
qa.run(clock+`campProfile=blankCamp();newRun();Playables.cloud=false;P.testRun=true;P.pet={type:'dog'};reds(200);boss(10,true);
 assert.equal(campProfile.bosses,1);assert.deepEqual(progress(),[0,0,0]);assert.equal(campProfile.parts,0);`);
console.log('PASS: daily UTC contracts, single-run events, exact payouts, rollback, persistence, legacy saves and QA isolation.');
// Real gameplay hooks, including no-hit boss detection and trial enemy HP/speed.
const h=require('./arena-harness.cjs')();h.box.assert=assert;h.run(code);
h.run(`
 Date.now=()=>21000*86400000;campProfile=blankCamp();let forced=0;
 function requestRunCheckpoint(){forced++;}
 reset();running=true;P.runMs=1000;P.redKills=score=99;spawn('basic');
 const target=enemies[0];hit(target,9999);popEnemy(target);
 assert.equal(P.redKills,100);assert.equal(forced,1);checkpointCamp();
 assert.equal(campProfile.parts,10);assert(contractBoard()[0].done);checkpointCamp();
 assert.equal(campProfile.parts,10);campProfile=blankCamp();
`);
h.run(`
reset();running=true;P.runMs=1000;enterRunStage(5);assert.equal(stageBoss.enemy.campEntryHits,0);hurtHero(.5,{x:P.x+10,y:P.y});assert.equal(P.damageHits,1);
stageBoss.enemy.hp=0;stageBoss.enemy.rewarded=true;updateRunProgress(0);assert.equal(bossRunLog[0].clean,false);assert(!campUnlocked('clean'));assert.equal(campProfile.bosses,1);
P.x=bossLoot.x;P.y=bossLoot.y;updateBossLoot(34,1000);updateBossLoot(34,300);for(let i=0;i<7;i++)updateBossLoot(100,100);assert(!bossRewardPending);P.hurt=0;enterRunStage(10);stageBoss.enemy.hp=0;stageBoss.enemy.rewarded=true;updateRunProgress(0);assert(campUnlocked('clean'));
reset();P.trial='normal';props=[];spawn('basic');const baseSpeed=enemies[0].speed;P.trial='rush';spawn('basic');assert.equal(enemies[1].speed,baseSpeed*1.15);
P.trial='bosses';assert.equal(chooseBossSpec(20).hp,22500);P.trial='normal';assert.equal(chooseBossSpec(20).hp,18000);
`);
console.log('PASS: all 8 unlocks, no duplicate grants, loadout isolation, no-hit hook, test exclusion, local/cloud reload, retry/rollback, corrupt/future save preservation, separate trial records and live modifiers.');
h.run(fs.readFileSync(path.join(__dirname,'../src/camp-ui.js'),'utf8'));
h.run(`
reset();running=true;P.stage=20;P.runMs=1000;P.trial='bosses';P.testRun=true;for(const s of [5,10,15,20])defeatedBossStages.add(s);
assert(finishArenaVictory());assert(document.getElementById('victoryRecord').textContent.includes('Тестовый'));
reset();campProfile=blankCamp();campReadOnly=true;running=true;P.stage=20;P.runMs=1500;P.trial='bosses';for(const s of [5,10,15,20])defeatedBossStages.add(s);
assert(finishArenaVictory());assert.equal(document.getElementById('victoryRecord').textContent,campText('noRecord'));
`);
console.log('PASS: test-trial result stays marked as test; an unsaved trial time is not presented as a saved record.');
