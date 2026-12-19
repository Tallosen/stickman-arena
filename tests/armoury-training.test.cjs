'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const noop=()=>{},paint=new Proxy({},{get:(t,k)=>t[k]??noop});
class Node {
 constructor(){this.children=[];this.style={};this.classes=new Set();this.classList={add:k=>this.classes.add(k),toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k)};}
 appendChild(el){el.parent=this;this.children.push(el);return el;}
 replaceChildren(){this.children=[];}
 remove(){this.parent.children=this.parent.children.filter(c=>c!==this);}
 setAttribute(){} focus(){} getContext(){return paint;}
 getBoundingClientRect(){return {width:520,height:210,left:0,top:0};}
}
const dock=new Node(),db=new Map();
const game={
 assert,console,dock,db,Node,
 document:{hidden:false,addEventListener:noop,getElementById:id=>id==='campDockBalance'?dock:null,createElement:()=>new Node()},
 performance:{now:()=>game.time},time:0,advance:ms=>game.time+=ms,
 Playables:{blocked:false,storage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}},
 running:false,runSaveDepth:0,WEAPONS:{basic:{}},ARSENAL_BRANCHES:['basic'],
 campNode:(tag,textContent,className)=>Object.assign(new Node(),{textContent,className}),campRangeOpen:()=>true,
 gameText:(ru,en)=>game.english?en:ru,english:false,
 rangeMusicBeat:noop,rangeMusicNote:noop,rangeMusicShot:noop,rangeMusicStop:noop,soundCue:noop,drawBuildingIcon:noop
};
vm.createContext(game);
for(const file of ['camp-buildings','camp-progress','economy','camp-range']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),game,{filename:file+'.js'});
}
vm.runInContext(`
let day=20841;
Date.now=()=>day*86400000+10;
makeRangeBackdrop=()=>({});
paintRangePractice=(g,s)=>{rangeBoard.frame={...rangeTargets(s),session:s,serial:s.hits};};
paintRangeRhythm=()=>{};
function open(mode){
 leaveCampRange();
 rangeSession=newRangeSession(mode);
 renderCampRange(new Node());
}
function step(ms){advance(ms);tickCampRange(performance.now());}
function hit(n){
 for(let i=0;i<n;i++){
  if(rangeSession.mode==='rhythm'){
   const beat=rangeSession.hits;
   step((beat+RANGE_COUNT_IN)*RANGE_BEAT_MS-rangeSession.elapsed);
   shootAtRange(...RANGE_RHYTHM_LANES[RANGE_RHYTHM_CHART[beat]]);
  }else{
   step(230);
   const p=rangeBoard.frame.live;
   shootAtRange(p.x,p.y,rangeBoard.frame);
  }
 }
}
function finish(){
 const duration=rangeSession.mode==='rhythm'?RANGE_RHYTHM_DURATION:RANGE_DURATION;
 step(duration-rangeSession.elapsed);
 assert(rangeSession.finished);
}
open('rhythm');assert(!rangeBoard.bounty);
rangeBoard.start.onclick();hit(8);finish();
assert.equal(campProfile.parts,0,'No payment before building the armoury');
campProfile.buildings.armoury=1;
open('rhythm');assert.equal(rangeBoard.bounty.count.textContent,'0/8');
rangeBoard.start.onclick();hit(8);
assert(rangeBoard.bounty.row.classes.has('is-ready'));
assert.equal(campProfile.parts,0,'Reaching 8 is not enough before the final clock tick');
open('rhythm');rangeBoard.start.onclick();hit(7);finish();
assert.equal(rangeBoard.bounty.count.textContent,'7/8');
assert.equal(campProfile.parts,0,'A cancelled round cannot carry hits into the next round');
rangeBoard.start.onclick();hit(8);
document.hidden=true;pauseCampRangeClock();step(30000);document.hidden=false;step(1);
assert.equal(campProfile.parts,0,'A hidden tab cannot complete the round');
finish();
assert(rangeBoard.bounty.row.classes.has('is-paid'));
assert.equal(rangeBoard.bounty.value,4);
assert.equal(dock.children[0].children[1].textContent,'4','The menu wallet refreshes immediately');
assert.equal(campProfile.rangeBest,0,'Rhythm cannot set drill records');
campProfile=loadCamp();assert(!campReadOnly);assert.equal(campProfile.parts,4);
campProfile.buildings.armoury=2;campProfile.rangeTier=2;
open('practice');assert.equal(rangeBoard.bounty.value,4,'The receipt retains the amount actually paid');
rangeBoard.start.onclick();hit(12);finish();
assert.equal(campProfile.parts,4,'Both modes use a single daily payment');
assert.equal(campProfile.rangeBest,12);assert(rangeSession.compassUnlocked);
day++;step(80);
assert.equal(rangeBoard.bounty.count.textContent,'0/8','An idle screen refreshes its target at midnight');
assert.equal(rangeBoard.bounty.value,8);
rangeBoard.start.onclick();hit(8);finish();
assert.equal(campProfile.parts,12,'Drills below the personal record still pay');
assert.equal(campProfile.rangeBest,12);
campProfile=loadCamp();assert.equal(campProfile.parts,12);assert(rangeBounty().claimed);
day++;campProfile.buildings.armoury=3;campProfile.rangeTier=1;
open('practice');assert(!rangeBoard.start);hit(10);step(30000);
assert.equal(rangeBoard.bounty.count.textContent,'0/8');assert.equal(campProfile.parts,12,'Untimed practice does not pay');
english=true;open('rhythm');rangeBoard.start.onclick();hit(9);finish();
assert.equal(campProfile.parts,24);assert.equal(rangeBoard.bounty.value,12);
assert(!/[а-яё]/i.test(rangeBoard.bounty.label.textContent));
day--;open('rhythm');rangeBoard.start.onclick();hit(8);finish();
assert.equal(campProfile.parts,24,'Clock rollback cannot pay twice');
assert.equal(rangeBoard.bounty.badge,null,'A future claim must not display a +0 receipt');
day+=2;campProfile.parts=1e9-3;
open('rhythm');assert.equal(rangeBoard.bounty.value,3,'The offer is capped to the remaining capacity');
rangeBoard.start.onclick();hit(8);finish();
assert.equal(campProfile.parts,1e9);assert.equal(rangeBoard.bounty.value,3);
campProfile=loadCamp();assert.equal(rangeBounty().paid,3,'The capped receipt survives a reload');
day++;step(80);assert.equal(rangeBoard.bounty.badge,null);
rangeBoard.start.onclick();hit(8);finish();
assert.equal(campProfile.parts,1e9);assert(!rangeBounty().claimed,'A full wallet does not consume tomorrow’s target');
`,game);
console.log('PASS armoury daily target in both range modes, warm-up, interrupted rounds, tiers, records, persistence and day rollover');
