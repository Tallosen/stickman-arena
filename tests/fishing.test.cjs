'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const storage={
 raw:null,fail:false,writes:0,batches:0,
 getItem(){return this.raw;},
 setItem(key,value){
  assert.equal(key,'vacky_arena_camp_v1');
  if(this.fail)throw Error('Storage unavailable');
  this.raw=value;this.writes++;
 }
};
const box=vm.createContext({
 assert,Playables:{storage,blocked:false},running:false,menuHasRun:false,runSaveDepth:0,
 WEAPONS:{basic:{}},day:21000,lang:'en'
});
const run=code=>vm.runInContext(code,box);
run(`
 Date.now=()=>day*86400000;
 const gameText=(ru,en)=>lang==='en'?en:ru;
 const db=Playables.storage;
 function runSaveAction(action){
  assert.equal(runSaveDepth,0);runSaveDepth++;db.batches++;
  try{return action();}finally{runSaveDepth--;}
 }
`);
for(const name of ['camp-buildings','harbour','fishing','camp-progress']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),box,{filename:name+'.js'});
}
run(`
 function reload(){campProfile=loadCamp();assert(!campReadOnly);}
 const caught=()=>campProfile.fishing;
 const token=id=>({id,grams:FISH_TYPES[id].min});
 assert.deepEqual(caught(),newFishing());
 const legacy=blankCamp();delete legacy.fishing;
 legacy.parts=170;legacy.harbour.levels.beacon=3;legacy.harbour.claimed=[2];
 db.raw=JSON.stringify(legacy);reload();
 assert.deepEqual(caught(),newFishing());assert.equal(campProfile.parts,170);
 assert.deepEqual([0,1,2,3].map(i=>fishingSpotOpen(i)),[true,false,true,false]);
 assert.equal(fishWeight(1250),'1.25 kg');assert.equal(fishName(11),'Blue marlin');
 lang='ru';assert.equal(fishWeight(255),'0,255 кг');assert.equal(fishName(1),'Щука');
 for(const id of ['0',-1,null,undefined,NaN,1.5,4,{},'constructor'])assert(!fishingSpotOpen(id));
 for(const id of [-2,'0',12,0,1,{},0.5])assert(!setFishingTrophy(id));
 for(const id of [-1,12,1.5,'0',null,{},'length'])assert.equal(awardCatch({id,grams:700}),null);
 for(const grams of [0,-5,250.2,'300',FISH_TYPES[0].min-1,FISH_TYPES[0].max+1,Infinity])assert(!awardCatch({id:0,grams}));
 for(const bad of [false,null,{},[],undefined,token(3),token(11)])assert(!awardCatch(bad));
 assert.equal(db.writes,0,'Locked and malformed requests cannot change progress');
 assert(saveCamp(blankCamp()));assert(!upgradeFishingLodge(0));
 const first=token(0);
 db.fail=true;assert(!awardCatch(first));assert(campSaveError);assert.deepEqual(caught(),newFishing());
 db.fail=false;assert(!awardCatch(first));assert(retryCampSave());
 assert.deepEqual(awardCatch(first),{...first,amount:5,daily:2,first:true,record:true});
 reload();assert.equal(caught().trophy,0);assert(!awardCatch(first));assert.equal(campProfile.parts,5);
 assert(setFishingTrophy(-1));assert.equal(awardCatch(token(1)).amount,7);
 assert.equal(caught().trophy,-1,'Respect an explicitly removed trophy');
 assert.deepEqual(awardCatch(token(0)),{...first,amount:2,daily:2,first:false,record:false});
 assert.deepEqual(fishingDaily(),{paid:3,bonus:2});
 assert.equal(awardCatch(token(2)).amount,8,'First catch pays after the daily limit');
 assert.equal(campProfile.parts,22);assert(setFishingTrophy(2));reload();assert.equal(caught().trophy,2);
 const big={id:0,grams:FISH_TYPES[0].max};
 assert.deepEqual(awardCatch(big),{...big,amount:0,daily:0,first:false,record:true});
 const writes=db.writes;
 assert.equal(awardCatch(token(0)).amount,0);assert.equal(caught().records[0],big.grams);
 assert.equal(db.writes,writes,'Smaller fish after the limit do not trigger a save');
 day++;assert.deepEqual(fishingDaily(),{paid:0,bonus:2});
 assert.equal(awardCatch(token(1)).daily,2);
 day--;assert.deepEqual(fishingDaily(),{paid:3,bonus:2});assert.equal(awardCatch(token(1)).daily,0);
 day++;reload();assert.equal(fishingDaily().paid,1);
 assert(!awardCatch(big),'A settled catch cannot spend a later daily slot');
 assert(saveCamp({...campProfile,parts:170}));
 db.transaction=true;
 running=true;
 assert(!awardCatch(token(0)));assert(!upgradeFishingLodge(0));assert(!setFishingTrophy(1));
 menuHasRun=true;Playables.blocked=true;
 assert(!awardCatch(token(0)));assert(!upgradeFishingLodge(0));assert(!setFishingTrophy(1));
 Playables.blocked=false;assert.equal(db.batches,0);
 let parts=170;
 for(const [level,cost] of [20,55,95].entries()){
  assert(!upgradeFishingLodge(String(level)));assert(upgradeFishingLodge(level));assert(!upgradeFishingLodge(level));
  parts-=cost;reload();
  assert.equal(campProfile.parts,parts);assert.equal(caught().level,level+1);
  assert.deepEqual(fishingDaily(),{paid:1,bonus:level+3});
 }
 assert(!upgradeFishingLodge(3));assert(setFishingTrophy(1));assert.equal(awardCatch(token(1)).amount,5);
 assert.equal(db.batches,5,'Each successful action enters one transaction');
 assert.deepEqual(fishingDaily(),{paid:2,bonus:5});
 running=false;menuHasRun=false;
 assert(saveCamp({...campProfile,harbour:legacy.harbour}));
 for(const route of [1,3]){
  assert(dispatchVoyage(route));progressVoyage(campProfile.harbour,20);
  assert(!fishingSpotOpen(route),'Returning is not collecting');
  assert(collectVoyage(campProfile.harbour.voyage));reload();assert(fishingSpotOpen(route));
 }
 for(let id=3;id<12;id++){
  const result=awardCatch(token(id));assert(result.first&&result.record);
  assert.equal(result.amount-result.daily,[3,5,8][id%3]);
  assert(setFishingTrophy(id));reload();assert.equal(caught().trophy,id);
 }
 assert(caught().records.every(Boolean));
 day++;assert(saveCamp({...campProfile,parts:1e9-2}));
 const clipped=awardCatch(token(10));
 assert.equal(clipped.amount,2);assert.equal(clipped.daily,2);assert.equal(campProfile.parts,1e9);
 assert.equal(awardCatch(token(11)).amount,0);assert.equal(fishingDaily().paid,2);
 const base=newFishing(),one=blankCamp();
 for(const bad of [
  null,{},[],{...base,level:4},{...base,level:'0'},{...base,records:[]},{...base,trophy:0},
  {...base,trophy:12},{...base,trophy:'-1'},{...base,day:-1},{...base,paid:4},{...base,paid:1},
  ...[NaN,'1000',-1,2,2101,522.1].map(n=>({...base,records:[n,...base.records.slice(1)]})),
  {...base,records:base.records.map((n,id)=>id===3?FISH_TYPES[3].min:n)}
 ]){
  assert.throws(()=>readFishing(bad,one));
  const raw=JSON.stringify({...one,fishing:bad});db.raw=raw;campReadOnly=false;campProfile=loadCamp();
  assert(campReadOnly);assert(!awardCatch(token(0)));assert(!upgradeFishingLodge(0));assert(!setFishingTrophy(0));
  assert.equal(db.raw,raw);
 }
`);
console.log('PASS fishing legacy profiles, voyage unlocks, bonuses, daily cap, rollback, record weights, trophies, transactions and rejected saves');
