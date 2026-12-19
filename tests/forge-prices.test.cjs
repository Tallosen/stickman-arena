'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const h=require('./arena-harness.cjs')(),run=h.run,db=new Map();
h.box.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
for(const name of ['camp-buildings','camp-wardrobe','camp-progress','economy','camp-ui']){
 run(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'));
}
run(`reset();
 const outfit={head:'plume',scarf:'ribbon',emblem:'anchor'};
 const quote=()=>wardrobeQuote(outfit,campProfile);
 const dogPrice=()=>petSkinQuote('dog','dog_courier',campProfile).cost;
 const inBudget=()=>wardrobeShelf('head','affordable',campProfile,outfit).some(it=>it.id==='plume');
`);
for(const [level,total,pet] of [[0,68,26],[1,63,24],[2,56,21],[3,49,19]]){
 run(`campProfile={...blankCamp(),parts:${total},buildings:{armoury:3,keep:3,forge:${level}}}`);
 const before=run('JSON.stringify(campProfile)');
 assert.equal(run('quote().cost'),total,'Each item is rounded before adding it to the outfit');
 assert.equal(run('dogPrice()'),pet);
 assert(run('inBudget()'));
 assert.equal(run('JSON.stringify(campProfile)'),before,'Preview must not spend any parts');
 run('campProfile.parts--');
 assert(!run('inBudget()'));
 assert(!run('saveWardrobeLook(outfit,quote().cost)'));
}

// Inspect the displayed price and balance in both fitting rooms.
const nodes=[],element=h.box.document.createElement;
h.ctx.createLinearGradient=()=>({addColorStop(){}});
h.box.document.createElement=tag=>{
 const node={...element(tag),children:[],appendChild(child){this.children.push(child);return child;}};
 nodes.push(node);return node;
};
function checkPrice(id,expected){
 const button=nodes.find(node=>node.id===id);
 const price=button.children.at(-1);
 const badge=price.className==='parts-badge'?price:price.children[0];
 assert.equal(badge.children[1].textContent,String(expected),id);
}
run(`let uiLanguage='ru';campProfile.parts=68;
 wardrobeDraft={...outfit,cape:'classic'};renderWardrobe(campNode('div'));`);
assert.equal(nodes.find(n=>n.className==='forge-saving').textContent,'Кузница −30%');
checkPrice('wardrobeItem-plume',20);checkPrice('wardrobeSave',49);
nodes.length=0;
run(`uiLanguage='en';petSkinDraft='dog_courier';renderPetBoutique(campNode('div'));`);
assert.equal(nodes.find(n=>n.className==='forge-saving').textContent,'Forge −30%');
checkPrice('petSkin-dog_courier',19);checkPrice('petSkinSave',19);
assert(!run('saveWardrobeLook({...outfit,head:"laurel"},29)'));
assert(!run('saveWardrobeLook({...outfit,cape:"royal"},49)'));
assert(!run('saveWardrobeLook(outfit,56)'),'Stale price after forge upgrade');
assert(!run('savePetSkin("dog","dog_courier",21)'));
assert.equal(db.size,0);
assert(run('saveWardrobeLook(outfit,49)'));
assert(!run('saveWardrobeLook(outfit,49)'));
assert(run('savePetSkin("dog","dog_courier",19)'));
assert(!run('savePetSkin("dog","dog_courier",19)'));
run('campProfile=loadCamp()');
assert.equal(run('campProfile.buildings.forge'),3);
assert.equal(run('campProfile.parts'),0);
assert.equal(run('quote().cost+dogPrice()'),0);
assert(run('saveWardrobeLook(emptyWardrobe().look,0)&&saveWardrobeLook(outfit,0)'));
assert(run('savePetSkin("dog",null,0)&&savePetSkin("dog","dog_courier",0)'));
assert.equal(run('loadCamp().parts'),0);
console.log('PASS forge discounts, item and outfit prices, budget filter, quest locks, ownership and reload');
