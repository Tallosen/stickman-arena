const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const box={assert,console};vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/menu-scene.js'),'utf8'),box);
vm.runInContext(`
assert.equal(MENU_COMPANIONS.length,6);
for(const p of MENU_COMPANIONS){
 let min=Infinity,max=-Infinity,stops=0,moves=0;
 for(let t=0;t<60;t+=.025){
  const q=menuCompanionPose(p,t),next=menuCompanionPose(p,t+.025);
  assert(Object.values(q).filter(v=>typeof v==='number').every(Number.isFinite));
  assert(q.x>=p.a-1e-7&&q.x<=p.b+1e-7);assert(q.y>=p.y-p.arc-1e-7&&q.y<=p.y+1e-7);
  assert(Math.abs(q.x-next.x)<3,'Teleport at loop/turn');assert(Math.abs(q.y-next.y)<1);
  if(q.moving)moves++;else stops++;
  if(!q.moving)assert.equal(q.bob,0,'Pet hops while resting');
  if(q.type!=='parrot')assert(Math.hypot((q.x-450)/372,(q.y-465)/109)<.94,'Pet feet outside camp');
  min=Math.min(min,q.x);max=Math.max(max,q.x);
 }
 assert(moves>0&&stops>0);assert(max-min>p.b-p.a-1,'Pet never traverses route');
}
assert(!/setInterval|requestAnimationFrame|setTimeout/.test(${JSON.stringify(fs.readFileSync(path.join(__dirname,'../src/menu-scene.js'),'utf8'))}));
`,box);
// Battle, camp and the fitting room render the same equipped skin. An explicit
// preview of the original is still possible after a player equips an outfit.
const h=require('./arena-harness.cjs')({native:true,width:146,height:112});
h.run('reset();ctx.vackyStableSketch=true;');
const skins=h.run('PET_SKINS');
assert.equal(new Set(skins.map(s=>s.id)).size,skins.length);
function portrait(type,face,state){
 h.box.subject={type,face,state};
 h.run('ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(74,89);ctx.scale(1.8,1.8);drawPet(ctx,0,0,subject.type,3,subject.face,.4,subject.state);ctx.restore();');
 return h.canvas.toBuffer('image/png');
}
for(const pet of h.run('Object.keys(PETS)')){
 const options=skins.filter(s=>s.pet===pet);
 assert.equal(options.length,2);
 for(const [face,pose] of [[1,{menuScene:true,state:'up'}],[-1,{type:pet,state:'up',walk:.7,gunKick:40,pounce:.35}]]){
  h.box.campProfile={};
  const original=portrait(pet,face,pose),seen=new Set([original.toString('base64')]);
  for(const skin of options){
   const preview=portrait(pet,face,{...pose,_skinId:skin.id});seen.add(preview.toString('base64'));
   h.box.campProfile={wardrobe:{petLooks:{[pet]:skin.id}}};
   assert.deepEqual(portrait(pet,face,pose),preview);
   assert.deepEqual(portrait(pet,face,{...pose,_skinId:null}),original);
   assert.deepEqual(portrait(pet,face,{...pose,_skinId:skins.find(s=>s.pet!==pet).id}),original);
  }
  assert.equal(seen.size,3,'Distinct companions and skins for '+pet);
 }
}
console.log('PASS: six bounded routes, continuous turns, twelve distinct companion skins in camp and battle, saved looks and preview isolation');
