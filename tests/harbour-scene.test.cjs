'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const game=require('./arena-harness.cjs')({native:true});
game.run('Math.random=()=>.27');
for(const file of ['camp-wardrobe','camp-buildings','harbour','camp-progress','camp-workshops','harbour-ship','harbour-scene','menu-scene']){
 game.run(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'));
}
game.run('reset()');
const snapshot=()=>game.run('JSON.stringify({P,meta,inventory,campProfile,campDraft})');
const before=snapshot(),g=game.ctx;
let depth=0;
const save=g.save,restore=g.restore;
g.save=function(){depth++;save.call(this);};
g.restore=function(){assert(depth>0);depth--;restore.call(this);};
for(const fn of ['arc','ellipse','lineTo','moveTo','quadraticCurveTo','bezierCurveTo','translate','rotate','scale']){
 const invoke=g[fn];
 g[fn]=function(...args){
  assert(args.every(v=>Number.isFinite(v)||typeof v==='boolean'),fn);
  if(fn==='ellipse')assert(args.length>=7);
  return invoke.apply(this,args);
 };
}
function frame(levels,sky,phase='idle',time=1.43,distance){
 g.clearRect(0,0,900,620);
 game.box.drawHarbourScene(g,levels,sky,time,phase,distance);
 assert.equal(depth,0);
 return g.getImageData(0,0,900,620).data;
}
function changed(a,b){
 let pixels=0;
 for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])pixels++;
 return pixels;
}
const max={yard:3,beacon:3,market:3};
let prior;
for(const sky of [0,1,2]){
 const full=frame(max,sky);
 if(prior)assert(changed(full,prior)>25000,'The sky changes the scene');
 prior=full;
 for(const site of Object.keys(max)){
  let prev=full;
  for(let tier=2;tier>=0;tier--){
   const next=frame({...max,[site]:tier},sky);
   assert(changed(prev,next)>1000,'Visible change at '+site+' tier '+(tier+1));
   prev=next;
  }
 }
 assert(changed(full,frame(max,sky,'sailing'))>100,'Under way');
 assert(changed(frame(max,sky,'sailing',1,0),frame(max,sky,'sailing',1,1))>10000,'Ship moves offshore');
 assert(changed(full,frame(max,sky,'ready'))>100,'Cargo on deck');
 assert(changed(full,frame(max,sky,'idle',2.2))>100,'Moving scene');
}
assert.equal(snapshot(),before);
console.log('PASS harbour upgrade silhouettes, light, animation, chest and drawing state');
