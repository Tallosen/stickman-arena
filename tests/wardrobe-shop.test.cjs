const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const db=new Map();let failing=false;
function boot(){
 const box={WEAPONS:{basic:{},shotgun:{},sniper:{},laser:{}},assert,gameText:r=>r,
  localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>{if(failing)throw Error('Storage unavailable');db.set(k,v);}}};
 vm.createContext(box);for(const file of ['camp-wardrobe','camp-progress'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),box);
 return code=>vm.runInContext(code,box);
}
let run=boot();run(`
assert.equal(WARDROBE_ITEMS.length,12);assert.equal(campProfile.parts,0);
const free={head:null,scarf:'kerchief',emblem:'bolt'};
assert(saveWardrobeLook(free,0));assert.equal(campProfile.wardrobe.look.emblem,'bolt');
const desired={head:'plume',scarf:'ribbon',emblem:'fox'};
const oldLook=JSON.stringify(campProfile.wardrobe.look);
assert.equal(wardrobeQuote(desired,campProfile).cost,88);assert.equal(JSON.stringify(campProfile.wardrobe.look),oldLook);
assert(!saveWardrobeLook(desired,88));assert(saveCamp({...campProfile,parts:100}));
assert(!saveWardrobeLook(desired,0));assert(!saveWardrobeLook({...desired,head:'laurel'},60));
assert(!saveWardrobeLook({...desired,scarf:'plume'},88));assert.equal(campProfile.parts,100);
`);failing=true;assert(!run('saveWardrobeLook(desired,88)'));failing=false;
assert.equal(run('campProfile.parts'),100);assert.equal(run('campProfile.wardrobe.owned.length'),0);
run(`assert(saveWardrobeLook(desired,88));assert.equal(campProfile.parts,12);assert(!saveWardrobeLook(desired,88));assert.equal(campProfile.wardrobe.owned.length,3);`);
run=boot();run(`assert.equal(campProfile.wardrobe.look.head,'plume');assert.equal(campProfile.parts,12);
const old={...campProfile.wardrobe.look};assert(saveWardrobeLook(emptyWardrobe().look,0));assert(saveWardrobeLook(old,0));assert.equal(campProfile.parts,12);
assert(saveCamp({...campProfile,rangeBest:12}));assert(saveWardrobeLook({...old,emblem:'compass'},0));assert.equal(campProfile.wardrobe.owned.length,3);
assert.throws(()=>readCampWardrobe({version:1,owned:['laurel'],look:old},campProfile));
`);
run(`
const classic={...campProfile.wardrobe.look,cape:'classic'};
const royal={...classic,cape:'royal'};
assert(!saveWardrobeLook({...classic,cape:'unknown'},0));assert(!saveWardrobeLook({...classic,cape:null},0));
assert.equal(wardrobeQuote(royal,campProfile).locked.quest,'clear');assert(!saveWardrobeLook(royal,0));
assert(saveCamp({...campProfile,parts:80,wins:1}));
const outfit={...royal,head:'pilot'};const quote=wardrobeQuote(outfit,campProfile);
assert.equal(quote.cost,62);assert.equal(quote.cape,'royal');assert(!quote.locked);
assert.equal(campProfile.style,'classic');assert(!saveWardrobeLook(outfit,61));assert.equal(campProfile.parts,80);
`);
failing=true;assert(!run('saveWardrobeLook(outfit,62)'));failing=false;
run(`
assert.equal(campProfile.style,'classic');assert.equal(campProfile.wardrobe.look.head,'plume');assert.equal(campProfile.parts,80);
assert(saveWardrobeLook(outfit,62));assert.equal(campProfile.style,'royal');assert.equal(campProfile.parts,18);
assert.equal(campProfile.wardrobe.look.head,'pilot');assert(!Object.hasOwn(campProfile.wardrobe.look,'cape'));
assert(!saveWardrobeLook(outfit,62));assert(!campProfile.wardrobe.owned.includes('royal'));
`);
run=boot();run(`
assert.equal(campProfile.parts,18);assert.equal(campProfile.style,'royal');assert.equal(campProfile.wardrobe.look.head,'pilot');
// Old saves/callers with only accessory slots keep the selected cape.
assert(saveWardrobeLook({...campProfile.wardrobe.look,scarf:null},0));assert.equal(campProfile.style,'royal');
assert(saveWardrobeLook({...campProfile.wardrobe.look,cape:'classic'},0));assert.equal(campProfile.style,'classic');
assert(wardrobeShelf('cape','all',campProfile).length===6);assert.equal(wardrobeShelf('cape','parts',campProfile).length,0);
assert(wardrobeShelf('cape','owned',campProfile).some(item=>item.id==='royal'));assert(!wardrobeShelf('cape','owned',campProfile).some(item=>item.id==='tide'));
assert.equal(wardrobeShelf('cape','quest',campProfile).length,5);
for(const slot of Object.keys(WARDROBE_SLOT_NAMES)){
 for(const item of wardrobeShelf(slot,'parts',campProfile))assert(item.slot===slot&&item.parts>0);
 for(const item of wardrobeShelf(slot,'quest',campProfile))assert(item.slot===slot&&item.quest);
 for(const item of wardrobeShelf(slot,'owned',campProfile))assert(!item||wardrobeOwned(item,campProfile.wardrobe,campProfile));
}
`);
console.log('PASS wardrobe purchases, mixed cape and accessory saves, rollback, existing ownership and combined source/category filtering');
