const arena=require('./arena-harness.cjs')();
arena.box.assert=require('node:assert/strict');
arena.run(`
function fixture(type,rank,trial='normal'){
  reset();running=true;props=[];shotT=spawnT=10000;
  P.trial=trial;P.campRun={training:{[type]:rank}};
  P.pet=makePet(type);return P.pet;
}
function foe(x,y){
  return {x,y,r:18,kind:'tank',hp:10000,maxhp:10000,speed:0,phase:0,face:1,kb:0,flash:0};
}
function damage(e,amount){
  assert(Math.abs(10000-e.hp-amount)<1e-6,'Expected '+amount+' damage, got '+(10000-e.hp));
}
function dogPair(rank,trial){
  const p=fixture('dog',rank,trial);
  Object.assign(p,{x:P.x-44,y:P.y+16});
  enemies=[foe(p.x+145,p.y)];
  updatePet(16,1);
  updatePet(DOG_CANNON.burstGap,8);
  assert.equal(shots.length,2);
  assert(shots.every(s=>s.kind==='mini'&&s.dmg===petStats(p).dogDmg));
  return p;
}
for(const [rank,trial,r] of [
  [0,'normal',0],[1,'normal',1],[2,'normal',2],[3,'normal',3],
  [3,'rush',0],[3,'elites',0],[3,'bosses',0]
]){
  let p=dogPair(rank,trial);
  const dog=petStats(p);
  updatePet(DOG_CANNON.burstGap-1,8);assert.equal(shots.length,2);
  updatePet(1,.06);
  if(r)assert.equal(shots[2].kind,'dogTracer');
  while(p.cd>16)updatePet(16,1);
  assert.equal(shots.length,r?3:2,'No repeat tracers');
  for(let i=0;i<30;i++)updateHeroProjectiles(16,1);
  damage(enemies[0],dog.dogDmg*(2+.15*r));
  updatePet(16,1);assert.equal(shots.length,1,'Next burst starts on time');
  assert.equal(shots[0].kind,'mini');

  p=fixture('cat',rank,trial);
  enemies=[foe(p.x+28,p.y),foe(p.x+32,p.y+5),foe(p.x+36,p.y)];
  updatePet(16,1);
  damage(enemies[0],petStats(p).catDmg);
  damage(enemies[1],petStats(p).catDmg*[.45,.6,.75,.9][r]);
  damage(enemies[2],0);

  p=fixture('parrot',rank,trial);
  updatePet(16,1);
  const m=mines[0],mine=petStats(p),radius=mine.mineR+5*r;
  assert.equal(m.blastR,radius);assert.equal(m.arm,500);
  m.arm=0;enemies=[foe(m.x,m.y),foe(m.x+radius+17,m.y),foe(m.x-radius-19,m.y)];
  update(16);assert.equal(mines.length,0);
  damage(enemies[1],mine.mineDmg);damage(enemies[2],0);

  p=fixture('mole',rank,trial);
  p.x=P.x;p.y=P.y;p.timer=0;updatePet(16,1);
  const mole=petStats(p),life=13000;
  assert.equal(turrets[0].life,life);
  enemies=[foe(P.x+110,P.y)];
  updatePetTurrets(life-1,mole);assert.equal(shots.length,1);
  assert.equal(shots[0].dmg,mole.turDmg*(1+.05*r));
  turrets[0].cd=0;
  updatePetTurrets(1,mole);assert.equal(turrets.length,0);assert.equal(shots.length,1);

  p=fixture('boar',rank,trial);
  const boar=petStats(p),blast=boar.boarR+6*r;
  enemies=[foe(p.x,p.y),foe(p.x+blast+17,p.y),foe(p.x-blast-19,p.y)];
  updatePet(320,19);assert.equal(booms.length,0);
  updatePet(1,.06);assert.equal(booms.length,1);assert.equal(booms[0].max,blast);
  damage(enemies[1],boar.boarDmg);damage(enemies[2],0);

  p=fixture('chicken',rank,trial);
  updatePet(16,1);assert.equal(p.drop,petStats(p).eggCd);
  updateFarm(1500-150*r-1,1);assert.equal(chicks.length,0);assert.equal(eggs[0].t,1);
  updateFarm(1,.06);assert.equal(chicks.length,1);assert.equal(eggs.length,0);
}
for(const interrupt of ['recall','revive','lost','replaced']){
  const p=dogPair(3);
  if(interrupt==='recall'){p.x=P.x;p.y=P.y;p.recall=3000;}
  if(interrupt==='revive')p.dead=16;
  if(interrupt==='lost')enemies=[];
  if(interrupt==='replaced')enemies=[foe(p.x+140,p.y)];
  updatePet(16,1);
  if(!enemies.length)enemies=[foe(p.x+140,p.y)];
  for(let n=0;n<18;n++)updatePet(16,1);
  assert.equal(shots.length,2,interrupt+' must cancel the tracer');
}
fixture('dog',3);
assert.equal(petTrainingRank('cat'),0);
for(const invalid of [-1,4,1.5,'1',NaN,Infinity,null]){
  P.campRun.training.dog=invalid;
  assert.equal(petTrainingRank('dog'),0);
}
for(const old of [null,{}, {training:null}]){
  P.campRun=old;assert.equal(petTrainingRank('dog'),0);
}
console.log('PASS: six kennel skills, four ranks, trials, interrupted bursts, old and malformed saves');
`);
