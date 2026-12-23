'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const storage={
 raw:null,fail:false,writes:0,batches:0,transaction:true,
 getItem(key){return key==='vacky_arena_camp_v1'?this.raw:null;},
 setItem(key,value){
  assert.equal(key,'vacky_arena_camp_v1');
  if(this.fail)throw Error('Storage unavailable');
  this.raw=value;this.writes++;
 }
};
const box=vm.createContext({
 assert,Playables:{storage,blocked:false},running:false,menuHasRun:false,runSaveDepth:0,
 P:{x:1,y:1,lvl:1},uiLanguage:'en'
});
const run=code=>vm.runInContext(code,box);
run(`
 const db=Playables.storage;
 function runSaveAction(action){
  assert.equal(runSaveDepth,0);runSaveDepth++;db.batches++;
  try{return action();}finally{runSaveDepth--;}
 }
`);
for(const name of ['config','pets','camp-wardrobe','camp-buildings','harbour','fishing','kennel','camp-progress']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),box,{filename:name+'.js'});
}
run(`
 const kennel=()=>campProfile.kennel;
 function reload(){campProfile=loadCamp();assert(!campReadOnly);}
 function complete(type,rank){
  const lesson=kennelLesson(type,rank,()=>.9999);
  lesson.phase='input';
  for(const command of lesson.steps)assert(matchKennelCommand(lesson,command));
  assert.equal(lesson.phase,'complete');
  assert(!matchKennelCommand(lesson,0));
  return lesson;
 }
 const species=['dog','cat','parrot','mole','boar','chicken'];
 assert.deepEqual(KENNEL_PETS,species);
 assert.deepEqual(kennel(),{level:0,ranks:{dog:0,cat:0,parrot:0,mole:0,boar:0,chicken:0}});
 const legacy=blankCamp();delete legacy.kennel;
 legacy.parts=195;legacy.buildings.keep=1;legacy.harbour.levels.beacon=2;legacy.kills=250;
 const paid=PET_SKINS.find(s=>s.pet==='dog').id;
 legacy.wardrobe.ownedPetSkins=[paid];legacy.wardrobe.petLooks.dog=paid;
 db.raw=JSON.stringify(legacy);reload();assert.deepEqual(kennel(),newKennel());
 assert.equal(campProfile.parts,195);assert.equal(campProfile.wardrobe.petLooks.dog,paid);
 const base=campDevelopment(campProfile);
 assert.deepEqual([0,1,2,3].map(kennelCap),[1,2,3,3]);
 for(const type of species){
  assert(!kennelUniformOpen(campProfile,type));
  assert.equal(petSkinQuote(type,type+'_honour',campProfile),null);
  for(const rank of [0,1,2,3])for(const value of [0,.5,.9999]){
   const q=kennelLesson(type,rank,()=>value);
   assert.equal(q.phase,'show');assert.equal(q.hits,0);assert.equal(q.steps.length,3+rank);
   q.steps.forEach((v,i)=>{assert([0,1,2].includes(v));assert.notEqual(v,q.steps[i-1]);});
   assert(!matchKennelCommand(q,q.steps[0]));assert.equal(q.hits,0);
   q.phase='input';
   for(const cmd of [null,NaN,'0',-1,3,1.5])assert(!matchKennelCommand(q,cmd));
   assert.equal(q.hits,0);assert.equal(q.phase,'input');
   assert(matchKennelCommand(q,q.steps[0]));assert(!awardKennelLesson(q));
   assert(!matchKennelCommand(q,(q.steps[1]+1)%3));assert.equal(q.phase,'miss');
   assert(!matchKennelCommand(q,q.steps[1]));assert(!awardKennelLesson(q));
  }
 }
 for(const rank of [-1,4,0.5,'1',NaN,null])assert.equal(kennelLesson('dog',rank),null);
 for(const type of ['horse','constructor','__proto__',null])assert.equal(kennelLesson(type,0),null);
 for(const level of [-1,1,'0',.5,NaN,null])assert(!buyKennelLevel(level));
 const first=complete('dog',0);
 assert(!awardKennelLesson(null));assert(!awardKennelLesson({...first,hits:2}));
 assert(!awardKennelLesson({...first,type:'horse'}));assert(!awardKennelLesson(complete('dog',1)));
 assert(!awardKennelLesson({...first,steps:[0,1],hits:2}));
 assert(!savePetSkin('dog','dog_honour',0));
 assert.equal(db.writes,0,'A preview, missed lesson or locked item never changes the profile');
 running=true;
 assert(!awardKennelLesson(first));assert(!buyKennelLevel(0));
 menuHasRun=true;Playables.blocked=true;
 assert(!awardKennelLesson(first));assert(!buyKennelLevel(0));
 Playables.blocked=false;running=menuHasRun=false;
 const oldData=db.raw;
 db.fail=true;assert(!awardKennelLesson(first));assert(campSaveError);
 assert.equal(db.raw,oldData);assert.equal(kennel().ranks.dog,0);
 db.fail=false;assert(!awardKennelLesson(first));assert(retryCampSave());
 const batches=db.batches;assert(awardKennelLesson(first));assert(!awardKennelLesson(first));
 assert.equal(db.batches,batches+1);reload();
 assert.equal(kennel().ranks.dog,1);assert.equal(campProfile.parts,195);
 assert(!awardKennelLesson(complete('dog',1)));
 db.fail=true;assert(!buyKennelLevel(0));assert.equal(campProfile.parts,195);assert.equal(kennel().level,0);
 db.fail=false;assert(retryCampSave());
 for(const [level,cost] of [20,60,115].entries()){
  const parts=campProfile.parts,batches=db.batches;
  assert(buyKennelLevel(level));assert(!buyKennelLevel(level));
  assert.equal(db.batches,batches+1);reload();
  assert.equal(campProfile.parts,parts-cost);assert.equal(kennel().level,level+1);
  assert.equal(campDevelopment(campProfile),base+level+1);
  if(level<2){
   const lesson=complete('dog',level+1);
   assert(awardKennelLesson(lesson));assert(!awardKennelLesson(lesson));reload();
   assert.equal(kennel().ranks.dog,level+2);
   assert(!kennelUniformOpen(campProfile,'dog'),'The third rank alone does not award a uniform');
  }
 }
 assert(!buyKennelLevel(3));assert.equal(campProfile.parts,0);
 assert.equal(campProfile.kills,legacy.kills);assert.deepEqual(campProfile.harbour,legacy.harbour);
 assert.deepEqual(campProfile.wardrobe,legacy.wardrobe,'Unlocking a uniform respects the current outfit');
 assert(!kennelUniformOpen(campProfile,'cat'));assert(!savePetSkin('cat','dog_honour',0));
 beginCampRun();assert.equal(makePet('dog').reviveMs,PETS.dog.revive-1000);
 assert.equal(makePet('cat').reviveMs,PETS.cat.revive);
 for(const type of species){
  for(let i=kennel().ranks[type];i<3;i++){
   const lesson=complete(type,i);
   assert(awardKennelLesson(lesson));assert(!awardKennelLesson(lesson));reload();
  }
  assert(!awardKennelLesson(complete(type,3)));
  const id=type+'_honour';assert(kennelUniformOpen(campProfile,type));
  assert.equal(petSkinQuote(type,id,campProfile).cost,0);
  assert(!savePetSkin(type,id,1));assert(savePetSkin(type,id,0));reload();
  assert.equal(campProfile.wardrobe.petLooks[type],id);assert.equal(campProfile.parts,0);
  assert.deepEqual(campProfile.wardrobe.ownedPetSkins,[paid]);
 }
 assert.equal(petTrainingRank('cat'),0,'Training cannot rewrite a suspended run');
 beginCampRun();
 for(const type of species){assert.equal(petTrainingRank(type),3);assert.equal(makePet(type).reviveMs,PETS[type].revive-1000);}
 assert(kennelTrainingValid(P.campRun,P));assert(kennelTrainingValid({},P));
 assert(!kennelTrainingValid({kennelLevel:3},P));assert(!kennelTrainingValid({training:kennel().ranks},P));
 assert(!kennelTrainingValid({kennelLevel:1,training:kennel().ranks},P));
 const normal=P.campRun;
 for(const trial of ['rush','elites','bosses']){
  assert(saveCamp({...campProfile,trial,wins:1}));beginCampRun();
  assert.equal(P.trial,trial);assert.equal(P.campRun.training,undefined);assert.equal(P.campRun.kennelLevel,undefined);
  assert(!kennelTrainingValid(normal,P));assert(kennelTrainingValid(P.campRun,P));
  assert.equal(petTrainingRank('dog'),0);assert.equal(makePet('dog').reviveMs,PETS.dog.revive);
 }
 const one=blankCamp();
 assert(saveCamp({...one,parts:19}));assert(!buyKennelLevel(0));assert.equal(campProfile.parts,19);
 const locked={...emptyWardrobe(),petLooks:{cat:'cat_honour'}};
 assert.deepEqual(readCampWardrobe(locked,one).petLooks,{});
 assert.throws(()=>readCampWardrobe({...locked,ownedPetSkins:['cat_honour']},one));
 const ranks=one.kennel.ranks;
 for(const bad of [
  null,[],{},{level:0,ranks:[]},{level:0,ranks:{...ranks,horse:1}},{level:1,ranks:{dog:1}},
  ...[-1,4,1.5,'1',null].map(level=>({level,ranks})),
  ...[-1,2,1.5,'1',null].map(dog=>({level:0,ranks:{...ranks,dog}})),
  {level:1,ranks:{...ranks,dog:3}},{level:3,ranks:{...ranks,cat:4}}
 ]){
  assert.throws(()=>readKennel(bad));
  const raw=JSON.stringify({...one,parts:250,kennel:bad});db.raw=raw;campReadOnly=false;
  campProfile=loadCamp();assert(campReadOnly);assert(!awardKennelLesson(first));assert(!buyKennelLevel(0));
  assert.equal(db.raw,raw,'Malformed saves must remain recoverable');
 }
`);
console.log('PASS kennel migration, memory tasks, pricing, skill caps, save retries, trials and six guard uniforms');
