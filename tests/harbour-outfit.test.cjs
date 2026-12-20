'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const h=require('./arena-harness.cjs')({native:true,width:1100,height:420});
const db=new Map();
h.box.assert=assert;
h.box.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
for(const name of ['camp-wardrobe','camp-progress']){
 h.run(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'));
}
h.run(`
reset();
let uiLanguage='ru';
const destinations=[null,['Рифы','Reefs'],['Фьорд','Fjord'],['Остров короны','Crown Isle']];
function voyageName(n){return gameText(...destinations[n]);}
const seaLook={head:'bicorne',scarf:'storm',emblem:'wheel'};
const start=emptyWardrobe(),before=JSON.stringify(campProfile);
const rewards=[1,2,3].map(n=>WARDROBE_ITEMS.find(it=>it.quest==='voyage'+n));
for(const [i,item] of rewards.entries()){
 assert(item&&item.id===seaLook[item.slot]&&!item.parts);
 assert(!wardrobeOwned(item,start,{}));
 assert(!wardrobeOwned(item,start,{harbour:{claimed:[String(i+1)]}}));
 assert(!saveWardrobeLook({...start.look,[item.slot]:item.id},0));
 for(const lang of ['ru','en']){
  uiLanguage=lang;
  assert.equal(wardrobeName(item),item.name[lang==='ru'?0:1]);
  assert(wardrobeCondition(item.quest,campProfile).includes(voyageName(i+1)));
 }
}
assert.equal(JSON.stringify(campProfile),before);
const forged={...start,owned:['wheel'],look:seaLook};
assert.throws(()=>readCampWardrobe(forged,campProfile),'A voyage item cannot be a purchase');
const profile=blankCamp();
profile.parts=100;
profile.harbour={claimed:[]};
const initial={...start.look,scarf:'kerchief'};
profile.wardrobe={...start,look:initial};
assert(saveCamp(profile));
for(const route of [3,1,2]){
 const claimed=[...campProfile.harbour.claimed,route];
 assert(saveCamp({...campProfile,harbour:{claimed}}));
 assert.deepEqual(campProfile.wardrobe.look,initial,'Receiving a chest must preserve the worn outfit');
 const read=readCampWardrobe({...start,look:seaLook},campProfile);
 for(const [i,item] of rewards.entries()){
  const has=source=>wardrobeShelf(item.slot,source,campProfile).some(it=>it?.id===item.id);
  assert(has('quest')&&has('all')&&!has('parts')&&!has('affordable'));
  const unlocked=claimed.includes(i+1);
  assert.equal(has('owned'),unlocked);
  assert.equal(read.look[item.slot],unlocked?item.id:null);
 }
 const quote=wardrobeQuote(seaLook,campProfile);
 assert.equal(quote.cost,0);assert.equal(!!quote.locked,claimed.length<3);
 if(quote.locked)assert(!saveWardrobeLook(seaLook,0));
}
assert(saveWardrobeLook(seaLook,0));
assert(!saveWardrobeLook(seaLook,0));assert.equal(campProfile.parts,100);
assert.deepEqual(campProfile.wardrobe.owned,[]);
const raw=JSON.parse(campStore().getItem(CAMP_KEY));
assert.deepEqual(readCampWardrobe(raw.wardrobe,raw).look,seaLook);
assert(saveWardrobeLook({...seaLook,head:'plume'},28));
assert.equal(campProfile.parts,72);assert.deepEqual(campProfile.wardrobe.owned,['plume']);
assert(saveWardrobeLook(seaLook,0));assert.equal(campProfile.parts,72);
ctx.vackyStableSketch=true;
const heroGear={_w:'basic',_holstered:true,helm:0,jacket:0,cape:0,gloves:0,boots:0,gun:0};
`);
for(const slot of ['head','scarf','emblem']){
 const render=look=>{
  h.run('ctx.clearRect(0,0,W,H);drawHero(ctx,150,360,1,.6,{...heroGear,_look:'+look+'},4,0,0)');
  return h.canvas.toBuffer('image/png');
 };
 assert(!render('seaLook').equals(render('{...seaLook,'+slot+':null}')),'Hidden item in full marine outfit: '+slot);
}
if(process.argv.includes('--frames')){
 h.run(`
 ctx.fillStyle='#f8eedb';ctx.fillRect(0,0,W,H);
 for(let i=0;i<3;i++){
  const item=rewards[i],x=88+166*i;
  ctx.fillStyle='#e2e4cc';ctx.beginPath();ctx.roundRect(x-70,16,140,126,17);ctx.fill();
  drawWardrobeIcon(ctx,item.slot,item.id,x,79,119);
 }
 drawHero(ctx,124,386,1,.6,{...heroGear,_look:seaLook},2.9,0,0);
 drawHero(ctx,365,386,1,.6,{...heroGear,_look:seaLook,helm:4,jacket:4,gloves:4,boots:4,cape:4},2.9,0,0,{yaw:-.15,headYaw:-.1});
 ctx.save();ctx.translate(508,0);
 for(const armoured of [false,true]){
  const panel=document.createElement('canvas');panel.width=488;panel.height=420;
  paintFittingRoom(panel,{...seaLook,cape:'classic'},armoured);
  ctx.drawImage(panel,0,0,244,210);
  drawHero(ctx,310,204,1,.7,{...heroGear,_holstered:false,_holdWeapon:true,_look:seaLook,helm:armoured?3:0,jacket:armoured?3:0,gun:armoured?3:0},2.4,.15,0);
  ctx.translate(0,210);
 }
 ctx.restore();
 `);
 const dir=path.join(__dirname,'../audit');
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'harbour-outfit.png'),h.canvas.toBuffer('image/png'));
}
console.log('PASS voyage wardrobe: unlocked by route, no auto-equip, bilingual labels, equipment, persistence, mixed purchase and rendering');
