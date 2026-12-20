'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const storage={
 raw:null,writes:0,fail:false,
 getItem(){return this.raw;},
 setItem(key,value){
  assert.equal(key,'vacky_arena_camp_v1');
  if(this.fail)throw Error('Storage unavailable');
  this.raw=value;this.writes++;
 }
};
const box=vm.createContext({
 assert,Playables:{storage,blocked:false},running:false,menuHasRun:false,runSaveDepth:0,
 WEAPONS:{basic:{}},P:{stage:1,runMs:1,redKills:0,economy:{events:[]}},score:0,bossRunLog:[],
 gameText:(ru,en)=>en
});
for(const name of ['camp-buildings','harbour','camp-progress']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),box,{filename:name+'.js'});
}
vm.runInContext(`
const storage=Playables.storage;
const reload=()=>{campProfile=loadCamp();assert(!campReadOnly);};
const phase=()=>voyagePhase(campProfile.harbour);
const trip=()=>campProfile.harbour.voyage;
const claim=()=>collectVoyage(trip());
assert.equal(phase(),'idle');assert.equal(harbourBuilt(campProfile.harbour),0);
assert.deepEqual(campProfile.harbour,newHarbour());
assert.equal(voyageName(3),'Crown Isle');
for(const id of ['yard','market','beacon'])assert(!buyCampBuilding(id,0));
for(const id of ['0',null,undefined,-1,0.5,NaN,1,2,3,4,{},'constructor'])assert(!dispatchVoyage(id));
assert.equal(storage.writes,0,'Invalid requests cannot spend or write anything');
assert(dispatchVoyage(0));assert.equal(campProfile.parts,0,'The first ship is free');
assert.equal(phase(),'sailing');assert(!dispatchVoyage(0));assert(!claim());
beginCampRun();
for(let i=0;i<5;i++){checkpointCamp(true);checkpointCamp();}
assert.equal(trip().progress,5);assert(!claim());
storage.fail=true;assert(!checkpointCamp(true));
assert(campSaveError);assert.equal(trip().progress,5);assert.equal(campDraft.harbour.voyage.progress,6);
assert(!claim());storage.fail=false;assert(retryCampSave());reload();
assert.equal(phase(),'ready');assert(!dispatchVoyage(0));
const delivered=trip();
assert(!collectVoyage({...delivered}),'A stale chest cannot collect another voyage');
storage.fail=true;assert(!claim());assert(campSaveError);assert.equal(campProfile.parts,0);
storage.fail=false;assert(retryCampSave());reload();
assert.deepEqual(claim(),{route:0,first:true,amount:5});
assert.equal(phase(),'idle');assert.equal(campProfile.parts,5);
const after=storage.writes;
assert(!collectVoyage(delivered));assert(!claim());assert.equal(storage.writes,after);

assert(saveCamp({...blankCamp(),parts:600}));
assert(!setCampSky(1));
const originalCamp={...campProfile.buildings};
const payoutByTier=[[5,10,18,28],[6,12,21,33],[7,14,25,39],[8,16,28,44]];
for(let level=0;level<=3;level++){
 if(level){
  for(const id of ['beacon','yard','market']){
   assert(buyCampBuilding(id,level-1));assert(!buyCampBuilding(id,level-1),'Stale purchase');
  }
  assert(setCampSky(Math.min(level,2)));
 }
 reload();
 assert.equal(harbourBuilt(campProfile.harbour),level*3);
 assert.equal(campDevelopment(campProfile),level*3);
 assert.equal(campProfile.sky,Math.min(level,2),'Port sites unlock dusk and night without central camp upgrades');
 assert.deepEqual(campProfile.buildings,originalCamp);
 for(let route=0;route<4;route++){
  const offer=voyageOffer(campProfile.harbour,route);
  assert.equal(offer.open,route<=level);
  assert.equal(offer.parts,payoutByTier[level][route]);
  assert.equal(offer.goal,[6,10,15,20][route]-level);
 }
}
assert.equal(campProfile.parts,0);
assert(saveCamp({...campProfile,parts:500}));
for(const id of ['beacon','yard','market'])assert(!buyCampBuilding(id,3));
assert.equal(campProfile.parts,500);
for(const route of [3,0,1,2,3]){
 const before=campProfile.parts,first=!campProfile.harbour.claimed.includes(route);
 assert(dispatchVoyage(route));assert.equal(trip().progress,0);
 running=true;assert(!dispatchVoyage(0));
 progressVoyage(campProfile.harbour,999);
 assert.equal(trip().progress,[3,7,12,17][route]);assert.equal(phase(),'ready');
 assert(!claim(),'No reward while fighting');
 menuHasRun=true;Playables.blocked=true;assert(!claim());
 Playables.blocked=false;assert.deepEqual(claim(),{route,first,amount:payoutByTier[3][route]});
 assert.equal(campProfile.parts,before+payoutByTier[3][route]);reload();
 menuHasRun=false;running=false;
}
assert.deepEqual(campProfile.harbour.claimed,[3,0,1,2],'Repeat routes never duplicate cosmetic unlocks');
assert(saveCamp({...campProfile,parts:1e9-2}));assert(dispatchVoyage(0));
progressVoyage(campProfile.harbour,3);
assert.deepEqual(claim(),{route:0,first:false,amount:2});assert.equal(campProfile.parts,1e9);

assert(saveCamp({...blankCamp(),parts:100}));assert(dispatchVoyage(0));
P.testRun=true;Playables.testStorage=true;
beginCampRun();checkpointCamp(true);assert.equal(trip().progress,0,'QA battle skips cannot complete voyages');
P.testRun=false;checkpointCamp(true);assert.equal(trip().progress,1);
bossRunLog.push({id:'hunter',stage:5});checkpointCamp();checkpointCamp();
assert.equal(trip().progress,2);assert.equal(campProfile.parts,100);
for(let n=0;n<4;n++)checkpointCamp(true);
assert.equal(phase(),'ready');
assert(buyCampBuilding('yard',0));reload();assert.equal(trip().progress,5);
assert(buyCampBuilding('market',0));assert.equal(claim().amount,6);
const base=newHarbour();
for(const invalid of [
 null,[],{}, {...base,levels:{yard:0,market:0}},
 ...[-1,4,0.5,'1',null].map(beacon=>({...base,levels:{...base.levels,beacon}})),
 ...[[0,0],[1],['0'],[-1],{}].map(claimed=>({...base,claimed})),
 ...[{route:1,progress:0},{route:0,progress:-1},{route:0,progress:7},{route:'0',progress:1},{route:0,progress:1.5}].map(voyage=>({...base,voyage}))
]){
 assert.throws(()=>readHarbour(invalid));
 const raw=JSON.stringify({...blankCamp(),harbour:invalid});storage.raw=raw;campReadOnly=false;
 campProfile=loadCamp();assert(campReadOnly);assert(!dispatchVoyage(0));assert(!buyCampBuilding('yard',0));
 assert.equal(storage.raw,raw,'Preserve malformed harbour data for recovery');
}
`,box);
console.log('PASS harbour routes, prices, shared sky, payouts, retry, stale chests, progress and validation');
