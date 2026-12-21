'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const game=require('./arena-harness.cjs')({native:true});
for(const name of ['camp-wardrobe','camp-buildings','harbour','fishing','camp-progress','camp-workshops','fishing-fish','fishing-scene','menu-scene']){
 game.run(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'));
}
game.run('reset()');
const snapshot=()=>game.run('JSON.stringify({P,meta,inventory,campProfile,campDraft})');
const before=snapshot(),g=game.ctx,frames=process.argv.includes('--frames');
const plate=createCanvas(960,456),top=plate.getContext('2d'),panels=createCanvas(1440,496),tiles=panels.getContext('2d');
const pixels=new Set();
for(let i=0;i<12;i++){
 const x=(i%3)*320,y=Math.floor(i/3)*114;
 top.fillStyle=['#e5e3c9','#c9dfdf','#f3d9a1'][i%3];top.fillRect(x,y,320,114);
 game.box.drawCatchFish(top,i,x+160,y+57,195);
 const a=top.getImageData(x+20,y+4,280,106).data;
 let count=0;for(let j=0;j<a.length;j+=4)if(a[j]!==a[0])count++;
 assert(count>700,'Missing fish '+i);
}
for(let route=0;route<4;route++)for(let level=0;level<4;level++)for(const sky of [0,1,2]){
 const fn=()=>game.box.drawFishingPier(g,{time:1.75,route,sky,level,phase:'won',cast:.5,depth:0,fish:3*route+2,still:false});
 fn();assert.equal(g.getTransform().a,1);assert.equal(g.globalAlpha,1);
 if(sky===0){
  const area=g.getImageData(0,0,900,365).data;
  pixels.add(require('node:crypto').createHash('sha256').update(area).digest('hex'));
 }
 if(frames&&route===level&&sky!==1)tiles.drawImage(game.canvas,level*360,sky*124,360,248);
 if(frames&&route===1&&level===3&&sky===1)fs.writeFileSync('audit/223-pier.png',game.canvas.toBuffer('image/png'));
 game.box.drawFishingTrophy(g,{level,trophy:3*route+sky,records:[1,1]},1);
}
assert.equal(pixels.size,16);
assert.equal(before,snapshot());
if(frames){
 fs.writeFileSync('audit/223-shores.png',panels.toBuffer('image/png'));
 fs.writeFileSync('audit/223-fish.png',plate.toBuffer('image/png'));
}
console.log('PASS 12 fish sprites, 4 locations, 4 lodge silhouettes and 3 skies');
