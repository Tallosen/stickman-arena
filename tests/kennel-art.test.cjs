'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{createCanvas}=require('@napi-rs/canvas');
const game=require('./arena-harness.cjs')({native:true});
for(const name of ['camp-wardrobe','camp-buildings','harbour','fishing','kennel','camp-progress','ranking','camp-keep',
 'camp-workshops','camp-landscape','camp-residents','kennel-scene','fishing-fish','fishing-scene',
 'harbour-ship','harbour-scene','menu-scene','camp-contracts']){
 game.run(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'));
}
game.run('reset()');
const snapshot=()=>game.run('JSON.stringify({P,meta,inventory,campProfile,campDraft})');
const before=snapshot(),g=game.ctx,frames=process.argv.includes('--frames');
const pets=['dog','cat','chicken','parrot','mole','boar'];
const state=()=>{
 const {a,b,c,d,e,f}=g.getTransform();
 return [a,b,c,d,e,f,g.globalAlpha,g.lineWidth,g.lineJoin,g.lineCap,g.globalCompositeOperation,
  g.getLineDash(),Object.hasOwn(g,'vackyStableSketch'),g.vackyStableSketch];
};
function render(draw){
 g.clearRect(0,0,900,620);
 const saved=state();
 draw();
 assert.deepEqual(state(),saved,'Drawing leaked canvas state');
}
const pixels=(x=0,y=0,w=900,h=620)=>g.getImageData(x,y,w,h).data;
const digest=(...rect)=>createHash('sha256').update(pixels(...rect)).digest('hex');
function kennel(opts){
 const o=Object.freeze({level:2,sky:0,type:'dog',rank:1,time:1.75,action:0,still:false,...opts});
 render(()=>game.box.drawKennelScene(g,o));
}
// Hold the pet, rank and clock fixed so only the architecture varies.
const architecture=new Set();
for(let level=0;level<4;level++){
 const skies=new Set();
 for(const sky of [0,1,2]){
  kennel({level,sky});
  skies.add(digest(0,0,900,110));
  if(!sky)architecture.add(digest(160,0,580,268));
 }
 assert.equal(skies.size,3,'Missing sky variant at level '+level);
}
assert.equal(architecture.size,4,'Each upgrade must change the lodge');
const actors=new Set(),poses=new Set();
for(const type of pets){
 kennel({type});actors.add(digest(200,190,420,340));
 // Exclude the moving target, rank sign, sky and flags from the action check.
 const movement=new Set();
 for(const action of [0,.16,.34,.48,.53,.74,.96]){
  kennel({type,action});movement.add(digest(200,248,430,280));
  if(action===.48){
   const hit=digest();poses.add(hit);
   kennel({type,action});assert.equal(digest(),hit,'Unstable impact for '+type);
  }
 }
 assert(movement.size>=4,'Missing training poses for '+type);
 kennel({type,still:true,time:0});const idle=digest();
 kennel({type,still:true,time:12.5,action:.5});
 assert.equal(digest(),idle,'Reduced motion failed for '+type);
}
assert.equal(actors.size,pets.length);assert.equal(poses.size,pets.length);
g.save();g.translate(16,25);g.scale(.6,.65);g.globalAlpha=.7;
g.vackyStableSketch=false;
kennel({type:'boar',action:.35});
delete g.vackyStableSketch;g.restore();

// Each specialist requires the corresponding building. The crops are tight
// enough to catch a resident being accidentally moved into another workshop.
const resident=(key,level,time,phase='idle')=>{
 const levels=Object.freeze({[key]:level});
 render(()=>key==='yard'?game.box.drawHarbourCrew(g,time,levels,phase):
  game.box.drawCampResidents(g,time,Object.freeze({buildings:levels})));
};
render(()=>{});const blank=digest(),crew=new Set();
for(const [key,rect] of [['armoury',[230,315,115,115]],['forge',[760,282,123,142]],['yard',[289,345,143,128]]]){
 for(const phase of key==='yard'?['idle','sailing','ready']:['idle']){
  resident(key,0,0,phase);assert.equal(digest(),blank,key+' visible before construction');
  for(const lvl of [1,2,3]){
   const motion=new Set();
   for(const time of [0,.36,1.3,2.7]){
    resident(key,lvl,time,phase);motion.add(digest(...rect));
    const area=pixels(...rect);let visible=0;
    for(let i=3;i<area.length;i+=4)if(area[i]>100)visible++;
    assert(visible>800,'Missing resident '+key+' '+phase);
   }
   assert(motion.size>=3,'Static resident '+key+' '+phase);
   if(key==='yard'&&lvl===3)crew.add(digest(...rect));
   const last=digest();resident(key,lvl,2.7,phase);
   assert.equal(digest(),last,'Unstable resident '+key+' '+phase);
  }
 }
}
assert.equal(crew.size,3,'Sailor should react to the voyage phase');
assert.equal(snapshot(),before);
const uniforms=frames?createCanvas(1080,496):null;
for(const [i,type] of pets.entries()){
 const opts={level:3,type,rank:3,sky:i%3,time:2};
 kennel(opts);const normal=digest();
 game.run("campProfile.wardrobe.petLooks."+type+"='"+type+"_honour'");
 kennel(opts);assert.notEqual(digest(),normal,'Missing uniform for '+type);
 if(uniforms)uniforms.getContext('2d').drawImage(game.canvas,i%3*360,Math.floor(i/3)*248,360,248);
 game.run('delete campProfile.wardrobe.petLooks.'+type);
}
assert.equal(snapshot(),before);
if(frames){
 const out=path.join(__dirname,'../audit');
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'224-guard.png'),uniforms.toBuffer('image/png'));
 const sheet=createCanvas(1440,992),tiles=sheet.getContext('2d');
 for(let i=0;i<16;i++){
  kennel({level:i%4,sky:Math.floor(i/4)%3,type:pets[i%6],rank:i%4,time:2,action:i<6?0:.53});
  tiles.drawImage(game.canvas,i%4*360,Math.floor(i/4)*248,360,248);
 }
 fs.writeFileSync(path.join(out,'224-kennel.png'),sheet.toBuffer('image/png'));
 const zones=createCanvas(1080,496),panels=zones.getContext('2d');
 panels.fillStyle='#f9efdd';panels.fillRect(0,0,1080,496);
 for(let i=1;i<=3;i++){
  const t=[0,.22,.9,1.36][i];
  game.box.paintArenaCamp(g,900,620,t,{buildings:{armoury:i,keep:i,forge:i},sky:i-1});
  panels.drawImage(game.canvas,(i-1)*360,0,360,248);
  game.box.drawHarbourScene(g,{yard:i,market:i,beacon:i},i-1,t,['','idle','sailing','ready'][i]);
  panels.drawImage(game.canvas,(i-1)*360,248,360,248);
 }
 fs.writeFileSync(path.join(out,'224-residents.png'),zones.toBuffer('image/png'));
}
console.log('PASS 4 kennel levels, 3 skies, 6 training animations, armourer, smith and 3 sailor phases');
