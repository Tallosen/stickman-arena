'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const h=require('./arena-harness.cjs')({width:390,height:844});
for(const module of ['economy','arena-events'])h.run(fs.readFileSync(path.join(__dirname,'..','src',module+'.js'),'utf8'));
h.box.assert=assert;
h.run(`
let checkpoints=0;
function requestRunCheckpoint(){checkpoints++;}
function begin(stage=2){
 reset();running=true;paused=false;P.stage=stage;P.stageMs=13000;P.runMs=73000;
 spawnT=eliteT=chestT=healT=shotT=1e8;
}
function advance(dt){if(!paused)P.stageMs+=dt;updateArenaEvents(dt);}
function snapshot(){
 validateRunEconomy(P.economy);
 const saved=JSON.parse(JSON.stringify(captureArenaEvents()));validateArenaEvents(saved,P,P.economy);return saved;
}
function resume(){
 const saved=snapshot();
 P.arenaEvent=null;P.arenaEventHistory=[];enemies=[];restoreArenaEvents(saved);
 assert.equal(JSON.stringify(snapshot()),JSON.stringify(saved));
}
function verifyWin(){
 assert.equal(P.arenaEvent.status,'won');assert.equal(P.arenaEvent.reward,4);
 assert.equal(economyWallet(),4);assert.equal(creditEventParts(P.stage),0);
 assert.equal(snapshot().active,null);
 advance(2400);assert.equal(P.arenaEvent,null);resume();advance(16);assert.equal(P.arenaEvent,null);
 assert(!startArenaEvent('outpost'));assert.equal(economyWallet(),4);
}
begin(1);updateArenaEvents(16);assert(!P.arenaEvent);
begin();P.stageMs=12980;update(10);assert(!P.arenaEvent);update(10);
assert(P.arenaEvent);assert.notEqual(P.arenaEvent.kind,'fog');
begin();paused=true;assert(!startArenaEvent('chest'));paused=false;
ult.on=true;updateArenaEvents(16);assert(!P.arenaEvent);ult.on=false;
assert(!startArenaEvent('invalid'));assert(!startArenaEvent('__proto__'));
assert(startArenaEvent('outpost'));const post=P.arenaEvent;
assert(dist(P,post)>post.radius);
advance(500);assert.equal(post.held,0);
P.x=post.x;P.y=post.y;advance(2000);assert.equal(post.held,2000);
paused=true;advance(9000);assert.equal(post.held,2000);paused=false;
P.x+=120;advance(300);assert.equal(post.held,2000);
resume();P.x=P.arenaEvent.x;advance(2499);assert.equal(P.arenaEvent.status,'active');
advance(1);verifyWin();

begin(7);P.x=P.r;P.y=P.r;props=[];assert(startArenaEvent('chest'));
const chest=P.arenaEvent;assert(dist(P,chest)>chest.radius);assert(petPathClear(P.x,P.y,chest.x,chest.y,P.r));
resume();P.x=chest.x;P.y=chest.y;advance(16);verifyWin();
begin(7);assert(startArenaEvent('fog'));assert.equal(arenaEventTarget(),null);
advance(9000);assert.equal(P.arenaEvent.held,9000);resume();
advance(2999);assert.equal(P.arenaEvent.status,'active');advance(1);verifyWin();

begin(12);assert(startArenaEvent('ambush'));
assert.equal(enemies.length,4);assert(enemies.every(e=>dist(P,e)>200&&e.huntStage===12));
const first=arenaEventTarget();hit(first,1e4,0,0);popEnemy(first);assert.equal(P.arenaEvent.held,1);
spawn('basic');hit(enemies.at(-1),1e4,0,0);assert.equal(P.arenaEvent.held,1);
const record=snapshot();assert.equal(record.active.guards.length,3);resume();
assert.equal(enemies.length,3);assert.equal(P.arenaEvent.held,1);
for(const e of enemies)hit(e,1e4,0,0);
assert.equal(P.redKills,5);verifyWin();

begin(17);assert(startArenaEvent('hunt'));const mark=arenaEventTarget();
hit(mark,1.5,0,0);advance(16);assert.equal(P.arenaEvent.hp,mark.maxhp-1.5);resume();
assert.equal(arenaEventTarget().hp,mark.hp);ult.on=true;hit(arenaEventTarget(),1e4,0,0);ult.on=false;verifyWin();

begin();assert(startArenaEvent('hunt'));const survivor=arenaEventTarget();
advance(40000);assert.equal(P.arenaEvent.status,'expired');assert.equal(economyWallet(),0);
hit(survivor,1e4,0,0);assert.equal(economyWallet(),0);resume();assert.equal(P.arenaEvent,null);
begin();assert(startArenaEvent('outpost'));P.stage=3;P.stageMs=0;updateArenaEvents(16);
assert.equal(P.arenaEvent,null);assert.equal(economyWallet(),0);
begin();P.stageMs=51000;updateArenaEvents(16);assert.equal(P.arenaEvent,null);

for(let round=0;round<12;round++){
 begin();
 for(const stage of [2,7,12,17]){
  P.stage=stage;P.stageMs=13000;updateArenaEvents(10);assert(P.arenaEvent);
  assert(P.arenaEventHistory.filter(h=>h.kind===P.arenaEvent.kind).length===1);
  if(stage===2)assert.notEqual(P.arenaEvent.kind,'fog');
  resume();advance(40000);advance(2400);snapshot();
 }
 assert.equal(P.arenaEventHistory.length,4);
}
assert(checkpoints>40);
begin();assert.equal(P.arenaEventHistory.length,0);
const legacy=freshRunEconomy();delete legacy.events;
validateRunEconomy(legacy);validateArenaEvents(undefined,P,legacy);restoreArenaEvents(undefined);
assert.equal(P.arenaEvent,null);assert.equal(P.arenaEventHistory.length,0);
assert.throws(()=>validateRunEconomy({...legacy,earned:8,events:[2,2]}));
assert.throws(()=>validateRunEconomy({...legacy,earned:4,events:[5]}));
assert.throws(()=>validateRunEconomy({...legacy,earned:0,events:[2]}));
assert.throws(()=>validateArenaEvents(undefined,P,{events:[2]}));
assert(startArenaEvent('ambush'));
for(const mutate of [
 s=>s.history.push({...s.history[0]}),s=>s.history[0].kind='__proto__',s=>s.active.held=1,
 s=>s.active.guards[0].hp=Infinity,s=>s.active.guards[0].x=-1,s=>s.active.guards[0].kind='elite',
 s=>s.active.started=1,s=>s.active.stage=7,s=>s.active.guards.length=0,s=>s.active.kind='hunt'
]){
 const invalid=snapshot();mutate(invalid);assert.throws(()=>validateArenaEvents(invalid,P,P.economy));
}
assert.throws(()=>validateArenaEvents(snapshot(),P,{events:[2]}));
`);
console.log('Arena events: five objectives, deadlines, pause, campaign rotation, checkpoints and parts verified.');
