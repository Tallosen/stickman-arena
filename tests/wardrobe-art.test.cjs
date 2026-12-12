const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const make=require('./arena-harness.cjs');
const h=make({native:true,width:240,height:240});
h.run('reset();ctx.vackyStableSketch=true;');
h.run(fs.readFileSync(path.join(__dirname,'../src/camp-wardrobe.js'),'utf8'));
const catalog=h.run('Object.fromEntries(WARDROBE_SLOTS.map(slot=>[slot,WARDROBE_ITEMS.filter(item=>item.slot===slot).map(item=>item.id)]))');
const none={head:null,scarf:null,emblem:null};
const starter={helm:0,jacket:0,gloves:0,boots:0,cape:0,gun:0,scope:0,clip:0,_w:'basic',_holdWeapon:true};
const full={helm:4,jacket:4,gloves:4,boots:4,cape:4,gun:4,scope:3,clip:3,_w:'laser',_holdWeapon:true};
function render(gear,look,pose=null,face=1){
 const outfit=look===undefined?gear:{...gear,_look:look};
 h.box.drawCase={gear:outfit,pose,face};
 const before=JSON.stringify(outfit);
 h.run(`ctx.clearRect(0,0,W,H);drawHero(ctx,120,190,drawCase.face,1.7,drawCase.gear,1.55,drawCase.face<0?2.9:.24,0,drawCase.pose);`);
 assert.equal(JSON.stringify(outfit),before,'Drawing a preview must not change its gear or cosmetics');
 return h.canvas.toBuffer('image/png');
}
for(const [gear,pose,face] of [[starter,null,1],[full,null,-1],[full,{yaw:.45,headYaw:.35},1],[{...full,_chem:true},null,1]]){
 h.box.campProfile={};const base=render(gear,undefined,pose,face);
 assert.deepEqual(render(gear,none,pose,face),base);
 for(const [slot,items] of Object.entries(catalog)){
  const views=new Set();
  for(const id of items){
   const only={[slot]:id};const worn=render(gear,only,pose,face);
   assert(!worn.equals(base),slot+' '+id+' is hidden');views.add(worn.toString('base64'));
   h.box.campProfile={wardrobe:{look:only}};
   assert.deepEqual(render(gear,undefined,pose,face),worn,'Saved look should be worn outside the shop');
   assert.deepEqual(render(gear,none,pose,face),base,'Empty draft should override the saved look');
   h.box.campProfile={};
  }
  assert.equal(views.size,items.length,'Each item has an individual silhouette');
 }
 for(const stacked of [{head:'plume',scarf:'ribbon',emblem:'star'},{head:'mariner',scarf:'poncho',emblem:'anchor'},{head:'falcon',scarf:'cravat',emblem:'firefly'},{head:'scout',scarf:'rangerWrap',emblem:'chevron'},{head:'centurion',scarf:'rangerWrap',emblem:'chevron'}]){
  const all=render(gear,stacked,pose,face);
  for(const slot of Object.keys(stacked))assert(!all.equals(render(gear,{...stacked,[slot]:null},pose,face)),'Slot covered in combined outfit: '+slot);
 }
}
for(const [slot,items] of Object.entries(catalog))for(const id of items){
 h.run('ctx.clearRect(0,0,W,H);drawWardrobeIcon(ctx,'+JSON.stringify(slot)+','+JSON.stringify(id)+',60,60,44)');
 const pixels=h.ctx.getImageData(0,0,120,120).data;let count=0;
 for(let y=0;y<120;y++)for(let x=0;x<120;x++)if(pixels[(y*120+x)*4+3]){
  assert(x>=38&&x<=82&&y>=38&&y<=82,'Cropped shop icon: '+id);count++;
 }
 assert(count>80,'Too little visible artwork: '+id);
}
if(process.argv.includes('--frames')){
 const gallery=make({native:true,width:760,height:404});gallery.box.campProfile={};
 gallery.box.figures=[
  {head:'pilot',scarf:'ribbon',emblem:'compass'},{head:'plume',scarf:'mantle',emblem:'fox'},
  {head:'tricorn',scarf:'fur',emblem:'star'},{head:'laurel',scarf:'kerchief',emblem:'bolt'}
 ];gallery.box.basicGear={...starter,_holdWeapon:false,_holstered:true};gallery.box.armorGear={...full,_holdWeapon:false,_holstered:true};
 gallery.run(`reset();ctx.vackyStableSketch=true;ctx.fillStyle='#f6eddc';ctx.fillRect(0,0,W,H);
 for(let i=0;i<4;i++){const x=i*190+95,g={...basicGear,_look:figures[i]};
  drawHero(ctx,x,185,1,.6,g,2.4,0,0,null);
  ctx.strokeStyle='#e2d4b8';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-60,202);ctx.lineTo(x+60,202);ctx.stroke();
  drawHero(ctx,x,383,1,.6,{...armorGear,_look:figures[i]},2.4,0,0,{yaw:-.15,headYaw:-.1});
 }`);
 const dest=path.join(__dirname,'../audit/wardrobe-art.png');fs.writeFileSync(dest,gallery.canvas.toBuffer('image/png'));
}
console.log('PASS: entire wardrobe in starter, mirrored armored, camp and gas-suit poses; independent slots, draft isolation and well-framed icons.');
