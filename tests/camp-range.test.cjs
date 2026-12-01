const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
let clock=0;const paint=new Proxy({},{get:(target,key)=>target[key]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
const box={assert,console,document:{hidden:false,addEventListener(){}},performance:{now:()=>clock},advance:ms=>clock+=ms,Playables:{blocked:false,storage:{}},campPanelActive:true,campActiveSection:'campWorkshop',runSaveDepth:0,campDraft:null,campReadOnly:false,campProfile:{weapon:'basic',rangeTier:2,rangeBest:0,rangeScoreBest:0,parts:48},gameText:r=>r,soundCue(){},paint};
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
`,box);console.log('PASS range drills, taps, streak, centre, decoy, pause and separate records');
