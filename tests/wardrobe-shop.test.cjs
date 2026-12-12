const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const db=new Map();let failing=false;
function boot(){
 const box={assert,
  localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>{if(failing)throw Error('Storage unavailable');db.set(k,v);}}};
 vm.createContext(box);for(const file of ['config','camp-wardrobe','camp-progress'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),box);
 return code=>vm.runInContext(code,box);
}
let run=boot();run(`
assert.equal(WARDROBE_ITEMS.length,22);assert.equal(campProfile.parts,0);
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
run(`
const voyager={head:'mariner',scarf:'poncho',emblem:'anchor'};
assert(saveCamp({...campProfile,parts:160}));
assert.equal(wardrobeQuote(voyager,campProfile).cost,114);
assert(saveWardrobeLook(voyager,114));
assert(!saveWardrobeLook(voyager,114));
`);
run=boot();run(`
assert.equal(campProfile.parts,46);
assert.deepEqual(campProfile.wardrobe.look,{head:'mariner',scarf:'poncho',emblem:'anchor'});
const falconer={head:'falcon',scarf:'cravat',emblem:'firefly'};
assert.equal(wardrobeQuote(falconer,campProfile).locked.id,'falcon');
assert(!saveWardrobeLook(falconer,20));
assert(saveCamp({...campProfile,clean:1,kills:3499}));
assert.equal(wardrobeQuote(falconer,campProfile).locked.id,'firefly');
assert(!saveWardrobeLook(falconer,20));
assert.equal(campProfile.parts,46);
assert(saveCamp({...campProfile,kills:3500}));
assert(saveWardrobeLook(falconer,20));
assert(!campProfile.wardrobe.owned.includes('falcon')&&!campProfile.wardrobe.owned.includes('firefly'));
`);
run=boot();run(`
assert.equal(campProfile.parts,26);assert.deepEqual(campProfile.wardrobe.look,{head:'falcon',scarf:'cravat',emblem:'firefly'});
assert(!campReadOnly);assert(!wardrobeQuote(campProfile.wardrobe.look,campProfile).locked);
`);
db.set(run('CAMP_KEY'),run('JSON.stringify({...blankCamp(),version:1,clean:1,kills:500,wardrobe:undefined})'));
run=boot();run(`
const earned={head:'falcon',scarf:null,emblem:'firefly'};
assert(!campReadOnly);assert(campProfile.legacyWeaponGoals.includes('crowd'));
assert(!wardrobeQuote(earned,campProfile).locked);assert(saveWardrobeLook(earned,0));
`);
run=boot();run(`
assert.equal(campProfile.wardrobe.look.head,'falcon');assert.equal(campProfile.wardrobe.look.emblem,'firefly');
assert.equal(campProfile.parts,0);

const budget={...blankCamp(),parts:60};
budget.wardrobe.owned=['plume'];budget.wardrobe.look.head='plume';
const draft={head:'pilot',scarf:null,emblem:'anchor',cape:'classic'};
const available=(slot,look)=>wardrobeShelf(slot,'affordable',budget,look).map(item=>item.id);
const originalBudget=JSON.stringify(budget),originalDraft=JSON.stringify(draft);
// Remaining budget for the head is 36 after the anchor. Replace the pilot in the quote.
assert.deepEqual(available('head',draft),['mariner']);
const withCap={...draft,head:'mariner'};
assert.deepEqual(available('head',withCap),['mariner'],'Current unpurchased selection fits exactly');
assert.deepEqual(available('emblem',withCap),['anchor']);
assert.deepEqual(available('scarf',withCap),[],'Free, quest and over-budget items are excluded');
assert.deepEqual(available('cape',withCap),[]);
assert.equal(JSON.stringify(budget),originalBudget);assert.equal(JSON.stringify(draft),originalDraft);
budget.parts=59;assert.deepEqual(available('head',withCap),[],'One missing part matters');
`);
run(`
// A v0.216 outfit has no pet fields. Quotes and failed payments leave it intact.
const legacy={version:1,owned:['plume'],look:{head:'plume',scarf:null,emblem:null}};
assert(saveCamp({...campProfile,parts:60,wardrobe:legacy}));
`);
run=boot();run(`
assert(!campReadOnly);assert.equal(campProfile.wardrobe.look.head,'plume');
const dog=PET_SKINS.find(s=>s.id==='dog_courier'),cat=PET_SKINS.find(s=>s.id==='cat_calico');
assert.equal(petSkinQuote('dog',dog.id,campProfile).cost,dog.parts);
assert.equal(petSkinQuote('cat',dog.id,campProfile),null);
assert.equal(petSkinQuote('unknown',null,campProfile),null);
assert.deepEqual(campProfile.wardrobe.petLooks,{});
assert(!savePetSkin('dog',dog.id,0));
assert(!savePetSkin('dog','dog_rescue',84));
`);failing=true;assert(!run('savePetSkin("dog",dog.id,dog.parts)'));failing=false;
run(`
assert.equal(campProfile.parts,60);assert.deepEqual(campProfile.wardrobe.ownedPetSkins,[]);
assert(savePetSkin('dog',dog.id,dog.parts));assert(!savePetSkin('dog',dog.id,dog.parts));
assert(savePetSkin('cat',cat.id,cat.parts));assert.equal(campProfile.parts,60-dog.parts-cat.parts);
assert.deepEqual(campProfile.wardrobe.petLooks,{dog:dog.id,cat:cat.id});
assert(saveWardrobeLook({...campProfile.wardrobe.look,scarf:'kerchief'},0));
assert.deepEqual(campProfile.wardrobe.ownedPetSkins,[dog.id,cat.id]);
`);
run=boot();run(`
const wardrobe=campProfile.wardrobe,balance=campProfile.parts;
assert.deepEqual(wardrobe.look,{head:'plume',scarf:'kerchief',emblem:null});
assert.deepEqual(wardrobe.petLooks,{dog:'dog_courier',cat:'cat_calico'});
assert.throws(()=>readCampWardrobe({...wardrobe,ownedPetSkins:['missing']},campProfile));
assert.throws(()=>readCampWardrobe({...wardrobe,petLooks:{dog:'cat_calico'}},campProfile));
assert.deepEqual(readCampWardrobe({...wardrobe,ownedPetSkins:[]},campProfile).petLooks,{});
assert(savePetSkin('dog',null,0));assert.deepEqual(campProfile.wardrobe.petLooks,{cat:'cat_calico'});
assert(savePetSkin('dog','dog_courier',0));assert.equal(campProfile.parts,balance);
`);
console.log('PASS hero outfits and pet skins, independent purchases, unlocks, legacy saves, rollback, ownership and shelf filters');
