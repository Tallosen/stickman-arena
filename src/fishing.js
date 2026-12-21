"use strict";
// Three species per fishing spot, ordered by rarity. Store exact weights in grams.
const FISH_TYPES=[
 {name:['Окунь','Perch'],min:150,max:2100},
 {name:['Щука','Pike'],min:1000,max:12600},
 {name:['Золотой карп','Golden carp'],min:2600,max:22400},
 {name:['Скумбрия','Mackerel'],min:240,max:1800},
 {name:['Красный луциан','Red snapper'],min:900,max:12400},
 {name:['Крылатка','Lionfish'],min:200,max:1500},
 {name:['Сельдь','Herring'],min:120,max:760},
 {name:['Лосось','Salmon'],min:1300,max:18500},
 {name:['Арктический голец','Arctic char'],min:850,max:9700},
 {name:['Тунец','Tuna'],min:6500,max:102000},
 {name:['Сибас','Sea bass'],min:950,max:11800},
 {name:['Синий марлин','Blue marlin'],min:32000,max:352000}
];
const FISH_LODGE_COSTS=[20,55,95],FISH_FIRST_BONUS=[3,5,8],FISH_DAILY_LIMIT=3;
const settledCatches=new WeakSet();
function fishName(id){return gameText(...FISH_TYPES[id].name);}
function fishWeight(grams){
 const kg=String(grams/1000);
 return gameText(kg.replace('.',',')+' кг',kg+' kg');
}
function newFishing(){
 return {level:0,records:Array(FISH_TYPES.length).fill(0),trophy:-1,day:0,paid:0};
}
function fishingSpotOpen(route,profile=campProfile){
 return route===0||Number.isInteger(route)&&route>0&&route<FISH_TYPES.length/3&&!!profile.harbour?.claimed.includes(route);
}
function validFish(id,grams,profile){
 if(!contractCount(id,FISH_TYPES.length-1)||!Number.isInteger(grams))return false;
 const species=FISH_TYPES[id];
 return grams>=species.min&&grams<=species.max&&fishingSpotOpen(Math.floor(id/3),profile);
}
function readFishing(raw,profile){
 if(raw===undefined)return newFishing();
 const {level,records,trophy,day,paid}=raw||{};
 if(!contractCount(level,FISH_LODGE_COSTS.length)||!contractCount(day,1e8)||!contractCount(paid,FISH_DAILY_LIMIT)||
    !Array.isArray(records)||records.length!==FISH_TYPES.length||
    !FISH_TYPES.every((_,i)=>records[i]===0||validFish(i,records[i],profile))||
    trophy!==-1&&(!contractCount(trophy,records.length-1)||!records[trophy])||
    paid&&!records.some(Boolean))throw Error('Invalid fishing record');
 return {level,records:[...records],trophy,day,paid};
}
function fishingDaily(profile=campProfile,day=contractDay()){
 const f=profile.fishing;
 // A clock rollback must not refill yesterday's bonus or erase today's count.
 return {paid:f.day>day?FISH_DAILY_LIMIT:f.day===day?f.paid:0,bonus:2+f.level};
}
function upgradeFishingLodge(expectedLevel){
 if(!canChangeCampSite())return false;
 const profile=campDraft||campProfile,f=profile.fishing,cost=FISH_LODGE_COSTS[f.level];
 if(expectedLevel!==f.level||cost===undefined||profile.parts<cost)return false;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>upgradeFishingLodge(expectedLevel));
 return saveCamp({...profile,parts:profile.parts-cost,fishing:{...f,level:f.level+1}});
}
function setFishingTrophy(id){
 if(!canChangeCampSite())return false;
 const profile=campDraft||campProfile,f=profile.fishing;
 if(id!==-1&&(!contractCount(id,FISH_TYPES.length-1)||!f.records[id]))return false;
 if(id===f.trophy)return true;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>setFishingTrophy(id));
 return saveCamp({...profile,fishing:{...f,trophy:id}});
}
function awardCatch(token){
 if(!canChangeCampSite()||!token||typeof token!=='object'||Array.isArray(token)||settledCatches.has(token))return null;
 const profile=campDraft||campProfile,f=profile.fishing,{id,grams}=token;
 if(!validFish(id,grams,profile))return null;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>awardCatch(token));
 const day=contractDay(),{paid,bonus}=fishingDaily(profile,day),eligible=paid<FISH_DAILY_LIMIT;
 const first=!f.records[id],record=grams>f.records[id];
 const daily=eligible?Math.min(bonus,1e9-profile.parts):0;
 const amount=Math.min(1e9-profile.parts,daily+(first?FISH_FIRST_BONUS[id%3]:0));
 if(record||eligible){
  const next={...f};
  if(eligible){next.day=day;next.paid=paid+1;}
  if(record){
   next.records=[...f.records];next.records[id]=grams;
   if(!f.records.some(Boolean))next.trophy=id;
  }
  if(!saveCamp({...profile,parts:profile.parts+amount,fishing:next}))return null;
 }
 settledCatches.add(token);
 return {id,grams,amount,first,record,daily};
}
