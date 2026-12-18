'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),w=900,h=620;
const game=require('./arena-harness.cjs')({native:true,width:w,height:h});
// Native canvas accepts a missing end angle, browsers reject the whole frame.
const nativeEllipse=game.ctx.ellipse;
game.ctx.ellipse=function(...args){
 assert(args.length>=7,'Canvas ellipse needs both start and end angles');
 return nativeEllipse.apply(this,args);
};
game.run('Math.random=()=>.17'); // Keep the hero and companions in the same pose for each comparison.
for(const name of ['camp-buildings','camp-progress','ranking','camp-keep','camp-workshops','camp-landscape','menu-scene','camp-contracts']){
 game.run(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'));
}
game.run('reset();rankingProfile.best=2457;');
const full='{...blankCamp(),parts:600,kills:3500,bosses:4,midBossWins:3,stage:20,wins:1,shotgunStage:10,clean:1,bossTypes:[...CAMP_BOSSES],trialWins:{rush:true},style:"ember"}';
const max={armoury:3,keep:3,forge:3};
const snapshot=()=>game.run('JSON.stringify({P,meta,inventory,campProfile,campDraft,rankingProfile,score})');
const dir=path.join(root,'audit'),version=game.run('VERSION').replace('.','');
fs.mkdirSync(dir,{recursive:true});
function save(name,canvas=game.canvas){
 fs.writeFileSync(path.join(dir,'buildings-v'+version+'-'+name+'.png'),canvas.toBuffer('image/png'));
}
function paint(buildings,sky=0,time=0){
 const before=snapshot(),site=buildings===undefined?'null':JSON.stringify({buildings,sky});
 game.run(`paintArenaCamp(canvas.getContext("2d"),900,620,${time},${site});`);
 assert.equal(snapshot(),before,'Rendering a construction preview changed the player or the saved camp');
 const g=game.ctx;g.save();g.globalCompositeOperation='destination-over';g.fillStyle='#f7efdf';g.fillRect(0,0,w,h);g.restore();
 return g.getImageData(0,0,w,h).data;
}
// Compare the roof of the selected building, excluding most props and pets.
// Other buildings stay fully built so a newly unlocked background cannot pass this check.
const roofs={armoury:[102,70,285,204],keep:[285,20,615,190],forge:[615,74,836,229]};
function changed(a,b,[left,top,right,bottom]){
 let count=0;
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  const i=4*(x+y*w);
  if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>70)count++;
 }
 return count;
}
for(const champion of [false,true]){
 game.run('campProfile='+(champion?full:'blankCamp()')+';');
 assert.equal(game.run('menuCampRewards().complete'),champion);
 for(const [id,box] of Object.entries(roofs)){
  let previous=paint({...max,[id]:0});
  const area=(box[2]-box[0])*(box[3]-box[1]);
  for(let level=1;level<=3;level++){
   const next=paint({...max,[id]:level});
   assert(changed(previous,next,box)>area*.18,'Too little visible change in '+id+' at level '+level+' (champion '+champion+')');
   previous=next;
  }
 }
}
// The golden crown should remain distinct above the gate, including at the first paid tier.
function crownGold(pixels){
 let count=0;
 for(let y=16;y<104;y++)for(let x=416;x<484;x++){
  const i=(y*w+x)*4;
  if(pixels[i]>190&&pixels[i+1]>130&&pixels[i+1]-pixels[i+2]>35&&pixels[i]-pixels[i+2]>55)count++;
 }
 return count;
}
for(let keep=0;keep<=3;keep++){
 game.run('campProfile='+full+';');
 const crowned=paint({...max,keep});
 game.run('campProfile.clean=0;');
 const ordinary=paint({...max,keep});
 assert(crownGold(crowned)>crownGold(ordinary)+450,'Champion crown hidden at HQ level '+keep);
}
game.run('campProfile='+full+';');
const finished=paint(max);
for(const [goal,box] of [['bosses',[47,307,108,350]],['midBossWins',[134,205,284,239]],['wins',[53,210,103,309]]]){
 game.run('campProfile='+full+';campProfile.'+goal+'=0;');
 assert(changed(finished,paint(max),box)>350,'Upgrades hid quest decoration '+goal);
}
game.run('campProfile='+full+';');
const skies=[];
for(const [sky,name] of ['day','dusk','night'].entries()){
 const image=paint(max,sky);save(name);
 for(const previous of skies)assert(changed(image,previous,[0,0,900,175])>12000,'Sky presets look too similar');
 skies.push(image);
}
const sheet=createCanvas(4*360,2*248),ctx=sheet.getContext('2d');
for(const champion of [false,true]){
 game.run('campProfile='+(champion?full:'blankCamp()')+';');
 for(let tier=0;tier<=3;tier++){
  const levels={keep:tier,forge:tier,armoury:tier};
  const preview=paint(levels);
  game.run('campProfile.buildings='+JSON.stringify(levels)+';');
  const actual=paint();
  assert.equal(changed(preview,actual,[0,0,w,h]),0,'Preview differs from the built scene');
  ctx.drawImage(game.canvas,360*tier,champion?248:0,360,248);
 }
}
save('tiers',sheet);
for(const time of [2,8,19,37])paint(max,2,time);
console.log('PASS camp buildings: nine distinct upgrades, legacy quest decorations, three skies and side-effect-free previews.');
