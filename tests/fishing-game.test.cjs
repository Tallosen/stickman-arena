'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const game=vm.createContext({assert});
for(const f of ['fishing','fishing-game'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8'),game);
vm.runInContext(`
for(const hz of [15,30,60,120])for(const lodge of [0,1,2,3])for(let i=0;i<12;i++){
 const q=newFishingGame(Math.floor(i/3));
 q.cast=[.2,.6,.91][i%3];
 castFishingLine(q,lodge,0,.75);assert.equal(q.fish,i);
 const token=q.token;castFishingLine(q,3,3,1);assert.equal(q.token,token);
 assert(token.grams>=FISH_TYPES[i].min&&token.grams<=FISH_TYPES[i].max);
 for(let n=0;n<10*hz&&fishingBusy(q);n++){
  if(q.held?q.pressure>.58:q.pressure<.42)q.held=!q.held;
  advanceFishing(q,1/hz);
  assert(q.progress>=0&&q.progress<=1&&q.pressure>=0&&q.pressure<=1);
 }
 assert.equal(q.phase,'won',JSON.stringify({hz,lodge,i,q}));assert.equal(q.progress,1);
 for(const held of [true,false]){
  const missed=newFishingGame();castFishingLine(missed,lodge,3);missed.held=held;
  for(let n=0;n<6*hz;n++)advanceFishing(missed,1/hz);
  assert.equal(missed.phase,'lost','Both holding and ignoring must fail');
 }
}
assert(fishingSkill(3,0,1).band>fishingSkill(0,0,1).band);
assert(fishingSkill(0,3,1).grace>fishingSkill(0,0,1).grace);
`,game);
console.log('PASS fishing cast selection, timed fights, drops and catches at 15 to 120 Hz');
