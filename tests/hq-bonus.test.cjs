'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
let stored=null,day=21000,fail=false;
const storage={getItem:()=>stored,setItem:(key,raw)=>{
 assert.equal(key,'vacky_arena_camp_v1');
 if(fail)throw Error('Storage unavailable');
 stored=raw;
}};
const scope=vm.createContext({
 assert,Playables:{storage},Date:{now:()=>day*86400000},running:false,runSaveDepth:0,
 WEAPONS:{basic:{}},P:{stage:1,runMs:1,redKills:0,economy:{earned:2,spent:0,banked:2,events:[]}},score:0,bossRunLog:[]
});
const run=code=>vm.runInContext(code,scope);
for(const name of ['camp-buildings','camp-progress','camp-contracts']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope,{filename:name+'.js'});
}
run(`
 let language='en';
 const gameText=(ru,en)=>language==='en'?en:ru;
 const campNode=(tag,copy)=>({children:[],get text(){return (copy||'')+this.children.map(c=>c.text).join('');},appendChild(c){this.children.push(c);}});
 const createPartsBadge=n=>({text:' +'+n+' '});
 function receipt(){const root=campNode('div');renderRunReceipt(root);return root.text;}
 function rewards(){return contractBoard().map(o=>o.reward);}
 function reload(){campProfile=loadCamp();assert(!campReadOnly);}
 assert(saveCamp({...campProfile,parts:600}));beginCampRun();
 assert.deepEqual(rewards(),[10,15,25]);
 P.redKills=score=99;checkpointCamp();
 assert(buyCampBuilding('keep',0));assert.deepEqual(rewards(),[12,17,27]);
 P.redKills=score=100;
`);
fail=true;
run(`
 assert(!checkpointCamp());assert(!checkpointCamp());
 assert.equal(campProfile.parts,572);assert.equal(campDraft.parts,584);
 assert.equal(P.campRun.contractsPaid.length,1);
`);
fail=false;
run(String.raw`
 assert(retryCampSave());reload();assert(checkpointCamp());
 assert.equal(campProfile.parts,584);assert(buyCampBuilding('keep',1));
 assert.deepEqual(rewards(),[12,19,29]);assert.deepEqual(contractBoard().map(o=>o.hq),[2,4,4]);
 P.pet={type:'dog'};bossRunLog.push({stage:5,id:'hunter'});checkpointCamp();
 assert(buyCampBuilding('keep',2));reload();assert.deepEqual(rewards(),[12,19,31]);
 bossRunLog.push({stage:10,id:'gunner',clean:true});checkpointCamp();checkpointCamp();reload();
 assert.equal(campProfile.parts,600-226+62);assert(contractBoard().every(o=>o.done));
 assert.deepEqual(P.campRun.contractsPaid.map(o=>o.reward),[12,19,31]);
 assert.deepEqual([score,P.economy.earned],[100,2]);
 validateRunContracts(JSON.parse(JSON.stringify(P.campRun)),P,P.economy);
 assert.match(receipt(),/\+64 .*Contracts \+50 · HQ \+12/);
 language='ru';assert.match(receipt(),/\+64 .*Контракты \+50 · Штаб \+12/);
 const invalid=[{reward:11},{reward:18},{reward:12,credited:-1},{reward:12,credited:13},{reward:12,credited:null}];
 for(const payment of invalid)assert.throws(()=>validateRunContracts({...P.campRun,contractsPaid:[{id:'reds100',...payment}]},P,P.economy));
 assert.throws(()=>readContracts(campProfile.contracts,2));
 assert.throws(()=>readContracts({...campProfile.contracts,paid:[null,null,null]},3));
 // A pre-upgrade save already paid the base amount for completed contracts.
 const old=JSON.parse(JSON.stringify(campProfile));
 old.contracts={day:contractDay(),progress:[100,0,0]};old.parts=10;assert(saveCamp(old));reload();
 assert.deepEqual(rewards(),[10,21,31]);assert.equal(contractBoard()[0].hq,0);
 P.redKills=score=0;bossRunLog=[];beginCampRun();P.redKills=score=100;checkpointCamp();
 assert.equal(campProfile.parts,10);assert.equal(P.campRun.contractsPaid.length,0);
`);
day++;
run(`
 assert.deepEqual(rewards(),[16,21,31]);assert(contractBoard().every(o=>!o.done));
 assert(saveCamp({...campProfile,parts:1e9-11}));
 noteContractKill();P.redKills=score=250;P.economy.events.push(2);checkpointCamp();reload();
 assert.equal(campProfile.parts,1e9);assert.deepEqual(rewards(),[11,0,31]);
 assert.deepEqual(contractBoard().map(o=>o.hq),[1,0,6]);assert(contractBoard()[1].limited);
 validateRunContracts(P.campRun,P,P.economy);
 assert(saveCamp({...campProfile,parts:20}));P.redKills=score=420;checkpointCamp();
 assert.equal(campProfile.parts,20);
`);
day--;
run('beginCampRun();P.redKills=score=600;checkpointCamp();assert.equal(campProfile.parts,20);');
console.log('PASS HQ contract bonuses, historical payouts, retry, UTC reset, wallet cap, validation and bilingual receipts');
