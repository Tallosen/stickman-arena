const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
let clock=0;const paint=new Proxy({},{get:(target,key)=>target[key]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
const box={assert,console,document:{hidden:false,addEventListener(){}},performance:{now:()=>clock},advance:ms=>clock+=ms,Playables:{blocked:false,storage:{}},campPanelActive:true,runSaveDepth:0,campDraft:null,campReadOnly:false,campProfile:{weapon:'basic',rangeTier:2,rangeBest:0,rangeScoreBest:0,parts:48},gameText:r=>r,soundCue(){},paint};
const audio={beats:[],notes:[],shots:[],stops:0};
Object.assign(box,{
  audio,ARSENAL_BRANCHES:['basic','shotgun','sniper','laser'],arsenalPreviewLevel:0,
  campRangeOpen:()=>box.campPanelActive, campWeaponOpen:w=>w!=='shotgun',
  rangeMusicBeat:n=>audio.beats.push(n),rangeMusicNote:(...args)=>audio.notes.push(args),
  rangeMusicShot:(...args)=>audio.shots.push(args),rangeMusicStop:()=>audio.stops++
});
vm.createContext(box);for(const file of ['economy','camp-range'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),box);
vm.runInContext(`
function saveCamp(next){campProfile=next;return true;}
paintRangePractice=(g,s)=>{rangeBoard.frame={...rangeTargets(s),session:s,serial:s.hits};};
rangeBoard={canvas:{getContext:()=>paint},backdrop:{},status:{},radius:32};
rangeSession=newRangeSession();rangeSession.playing=true;rangeSession.last=0;tickCampRange(0,true);
function fire(hit=true){advance(220);tickCampRange(performance.now(),true);const f=rangeBoard.frame,p=hit?f.live:{x:1,y:1};shootAtRange(p.x,p.y,f);}
for(let i=0;i<3;i++)fire();assert.equal(rangeSession.points,8);assert.equal(rangeSession.streak,3);
fire(false);assert.equal(rangeSession.streak,0);assert.equal(rangeSession.points,8);
const old=rangeBoard.frame;fire();advance(200);shootAtRange(old.live.x,old.live.y,old);assert.equal(rangeSession.hits,4);
advance(6300);tickCampRange(performance.now(),true);assert.equal(rangeBoard.frame.drill,1);
const start=rangeSession.elapsed;document.hidden=true;pauseCampRangeClock();advance(9000);tickCampRange(performance.now());document.hidden=false;tickCampRange(performance.now());assert.equal(rangeSession.elapsed,start);
advance(6100);tickCampRange(performance.now(),true);assert.equal(rangeBoard.frame.drill,2);const f=rangeBoard.frame;shootAtRange(f.decoy.x,f.decoy.y,f);assert(rangeSession.impact.wrong);assert.equal(rangeSession.hits,4);
while(rangeSession.hits<12)fire();advance(8000);tickCampRange(performance.now(),true);assert(rangeSession.finished&&rangeSession.compassUnlocked);
assert.equal(campProfile.rangeBest,12);assert.equal(campProfile.rangeScoreBest,rangeSession.points);assert.equal(campProfile.parts,48);
assert(!recordRangeBest(3,19));const score=campProfile.rangeScoreBest;assert(recordRangeBest(13,13));assert.equal(campProfile.rangeScoreBest,score);
// Rhythm shares the range screen while keeping its rounds independent of paid drill records.
const records=[campProfile.rangeBest,campProfile.rangeScoreBest,campProfile.parts];
campProfile.rangeTier=0;arsenalPreviewLevel=4;campProfile.weapon='laser';
assert.equal(newRangeSession().mode,'rhythm');assert.equal(newRangeSession().level,4);
for(const [branch,level,cue] of [['basic',4,'minigun'],['sniper',1,'arrow'],['sniper',4,'sniper'],['laser',4,'laser']]){
 campProfile.weapon=branch;arsenalPreviewLevel=level;
 for(const mode of ['practice','rhythm']){
  const session=newRangeSession(mode);
  assert.equal(session.weapon,branch);assert.equal(session.level,level);assert.equal(rangeShotCue(session),cue);
 }
}
for(const [stored,expected] of [['shotgun','basic'],['goldSniper','basic'],['minigun','laser']]){
 campProfile.weapon=stored;assert.equal(newRangeSession().weapon,expected);assert.equal(campProfile.weapon,stored);
}
campProfile.weapon='laser';
paintRangeRhythm=()=>{};
function restartSong(){
 rangeSession=newRangeSession('rhythm');
 rangeBoard.button={};document.activeElement=rangeBoard.button;
 rangeSession.playing=true;rangeSession.last=performance.now();tickCampRange(performance.now(),true);
}
function songTime(ms){advance(ms-rangeSession.elapsed);tickCampRange(performance.now(),true);}
function tapNote(step){const [x,y]=RANGE_RHYTHM_LANES[RANGE_RHYTHM_CHART[step]];shootAtRange(x,y);}
restartSong();
assert.equal(rangeSession.weapon,'laser');assert.equal(rangeSession.level,4);
assert.equal(audio.beats.at(-1),-4);
for(let b=1;b<4;b++)songTime(b*600);
assert.deepEqual([...audio.beats.slice(-4)],[-4,-3,-2,-1]);tapNote(0);assert.equal(rangeSession.shots,0);
songTime(2400);tapNote(0);assert.equal(rangeSession.hits,1);assert.equal(rangeSession.perfect,1);
songTime(2520);tapNote(0);assert.equal(rangeSession.hits,1);
songTime(3120);tapNote(1);assert.equal(rangeSession.hits,2);assert.equal(rangeSession.perfect,1);
songTime(3400);tapNote(2);assert.equal(rangeSession.hits,2);assert.equal(rangeSession.streak,0);
songTime(4200);shootAtRange(22,22);assert.equal(rangeSession.hits,2);
songTime(5000);tapNote(4);assert.equal(rangeSession.hits,2);assert.equal(rangeSession.impact.early,false);
assert.deepEqual(Array.from(audio.notes,n=>[...n]),[[0,'laser','perfect'],[1,'laser','good']]);
assert.equal(audio.shots.length,5);
songTime(5400);tapNote(5);assert.equal(rangeSession.streak,1);
const elapsed=rangeSession.elapsed;
Playables.blocked=true;pauseCampRangeClock();advance(8000);tickCampRange(performance.now());tapNote(6);
Playables.blocked=false;tickCampRange(performance.now());assert.equal(rangeSession.elapsed,elapsed);
songTime(6500);assert.equal(rangeSession.streak,0);
songTime(RANGE_RHYTHM_DURATION);assert(rangeSession.finished);assert(rangeStatus(rangeSession,0).includes('3/16'));
assert.deepEqual([campProfile.rangeBest,campProfile.rangeScoreBest,campProfile.parts],records);
restartSong();
const key=(k,repeat=false)=>handleCampRangeKey({key:k,repeat,preventDefault(){}});
assert.equal(key('x'),false);
for(let i=0;i<16;i++){
 songTime((i+4)*600);key(String(1+RANGE_RHYTHM_CHART[i]),true);assert.equal(rangeSession.hits,i);
 if(i%2)tapNote(i);else key(String(1+RANGE_RHYTHM_CHART[i]));
 assert.equal(rangeSession.hits,i+1);
}
songTime(RANGE_RHYTHM_DURATION);assert(rangeSession.finished);assert.equal(rangeSession.perfect,16);
assert.equal(rangeSession.bestStreak,16);assert.equal(rangeSession.points,48);
assert.deepEqual([campProfile.rangeBest,campProfile.rangeScoreBest,campProfile.parts],records);
assert.equal(campProfile.weapon,'laser');assert.equal(arsenalPreviewLevel,4);
const endHits=rangeSession.hits;tapNote(0);assert.equal(rangeSession.hits,endHits);
const stops=audio.stops;leaveCampRange();assert.equal(audio.stops,stops+1);assert.equal(rangeSession,null);
`,box);console.log('PASS range drills and independent playable rhythm, count-in, weapon tiers, notes, hit grading, keyboard, pause, retry and records');
