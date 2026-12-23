"use strict";
const KENNEL_COSTS=[20,60,115];
const KENNEL_PETS=['dog','cat','parrot','mole','boar','chicken'];
const KENNEL_UNIFORMS=KENNEL_PETS.map((pet,i)=>({
 pet,id:pet+'_honour',name:['Гвардия лагеря','Camp guard'],uniform:true,
 coat:['#344e68','#465478','#147987','#42576c','#49576c','#f9e3b2'][i],
 dark:'#192e43',light:['#f2d89e','#e7c98b','#ebe5c7','#dbac7a','#dfb379','#f3be5b'][i],trim:'#f1b94c'
}));
for(const uniform of KENNEL_UNIFORMS)petSkinById.set(uniform.id,uniform);
function newKennel(){
 return {level:0,ranks:Object.fromEntries(KENNEL_PETS.map(key=>[key,0]))};
}
function kennelCap(level){return Math.min(3,level+1);}
function readKennel(raw){
 if(raw===undefined)return newKennel();
 const {level,ranks}=raw||{};
 if(!Number.isInteger(level)||level<0||level>3||!ranks||Array.isArray(ranks)||Object.keys(ranks).length!==KENNEL_PETS.length||
  !KENNEL_PETS.every(key=>Number.isInteger(ranks[key])&&ranks[key]>=0&&ranks[key]<=kennelCap(level)))throw Error('Invalid kennel');
 return {level,ranks:{...ranks}};
}
function kennelUniformOpen(profile,type){
 return profile.kennel?.level===3&&profile.kennel.ranks[type]===3;
}
function kennelTrainingValid(run,player){
 // Runs saved before the kennel was built keep their original skills.
 if(run.training===undefined&&run.kennelLevel===undefined)return true;
 if(player.trial!=='normal'||run.training===undefined||run.kennelLevel===undefined)return false;
 try{readKennel({level:run.kennelLevel,ranks:run.training});return true;}catch(_){return false;}
}
function buyKennelLevel(level){
 if(!canChangeCampSite())return false;
 const profile=campDraft||campProfile,k=profile.kennel;
 const cost=KENNEL_COSTS[level];
 if(!Number.isSafeInteger(cost)||level!==k.level||profile.parts<cost)return false;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>buyKennelLevel(level));
 return saveCamp({...profile,parts:profile.parts-cost,kennel:{...k,level:level+1}});
}
function kennelLesson(type,rank,random=Math.random){
 if(!KENNEL_PETS.includes(type)||!Number.isInteger(rank)||rank<0||rank>3)return null;
 const steps=[];
 for(let i=0;i<3+rank;i++){
  const last=steps[i-1],choice=Math.floor(random()*(i?2:3));
  steps.push(i&&choice>=last?choice+1:choice);
 }
 return {type,rank,steps,phase:'show',age:0,hits:0,flash:-1,cue:-1};
}
function matchKennelCommand(lesson,command){
 if(lesson.phase!=='input'||!Number.isInteger(command)||command<0||command>2)return false;
 lesson.flash=command;lesson.age=0;
 if(command!==lesson.steps[lesson.hits]){lesson.phase='miss';return false;}
 lesson.hits++;
 if(lesson.hits===lesson.steps.length)lesson.phase='complete';
 return true;
}
function awardKennelLesson(lesson){
 if(!canChangeCampSite()||lesson?.phase!=='complete'||!Array.isArray(lesson.steps)||lesson.hits!==lesson.steps.length)return false;
 for(let i=0;i<lesson.steps.length;i++){
  const c=lesson.steps[i];
  if(!Number.isInteger(c)||c<0||c>2||c===lesson.steps[i-1])return false;
 }
 const {type,rank}=lesson,profile=campDraft||campProfile,k=profile.kennel;
 if(!KENNEL_PETS.includes(type)||k.ranks[type]!==rank||rank>=kennelCap(k.level)||lesson.steps.length!==3+rank)return false;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>awardKennelLesson(lesson));
 return saveCamp({...profile,kennel:{...k,ranks:{...k.ranks,[type]:rank+1}}});
}
function kennelSkill(type,rank){
 const describe={
  dog:['Третий выстрел','Third round','Урон дополнительной пули','Extra round damage',rank*15+'%'],
  cat:['Взмах когтей','Claw sweep','Урон по второй цели','Second target damage',(45+15*rank)+'%'],
  boar:['Ударная волна','Shockwave','Радиус взрыва','Blast radius','+'+rank*6],
  parrot:['Широкое поле','Minefield','Радиус взрыва мин','Mine blast radius','+'+rank*5],
  mole:['Усиленная турель','Reinforced turret','Урон турели','Turret damage','+'+5*rank+'%'],
  chicken:['Быстрый выводок','Early hatch','До появления цыплёнка','Hatch time',(1500-150*rank)+gameText(' мс',' ms')]
 }[type];
 return {name:gameText(describe[0],describe[1]),stat:gameText(describe[2],describe[3]),value:describe[4]};
}
