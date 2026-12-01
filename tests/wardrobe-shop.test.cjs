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
console.log('PASS wardrobe purchase, storage failure, re-equip, persistence and quest ownership');
