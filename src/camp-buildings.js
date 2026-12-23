"use strict";
// Per-level benefits change camp earnings and shopping, never the combat wallet.
const CAMP_BUILDINGS={
 armoury:{name:['Оружейная','Armoury'],x:206,costs:[20,54,104],benefit:4,
  tiers:[['Стенд','Weapon rack'],['Крытая галерея','Timber gallery'],['Бастион','Bastion'],['Дозорная башня','Watchtower']]},
 keep:{name:['Штаб','HQ'],x:450,costs:[28,66,132],benefit:2,
  tiers:[['Палатка','Field tent'],['Походный шатёр','Command tent'],['Крепость','Fortress'],['Цитадель','Citadel']]},
 forge:{name:['Кузница','Forge'],x:721,costs:[24,60,112],benefit:10,
  tiers:[['Верстак','Workbench'],['Мастерская','Workshop'],['Плавильный горн','Furnace'],['Медная кузница','Copper forge']]}
};
const CAMP_SKIES=[['День','Day'],['Закат','Dusk'],['Ночь','Night']];
function campBuildingBenefit(id,level){
 const def=Object.hasOwn(CAMP_BUILDINGS,id)&&CAMP_BUILDINGS[id];
 return def&&Number.isInteger(level)&&level>0&&level<=def.costs.length?level*def.benefit:0;
}
function campBuilt(levels){return levels.keep+levels.armoury+levels.forge;}
function campDevelopment(profile){
 return campBuilt(profile.buildings)+(profile.harbour?harbourBuilt(profile.harbour):0)+(profile.fishing?.level||0)+(profile.kennel?.level||0);
}
function readCampBuildings(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==3)throw Error('Invalid buildings');
 const result={};
 for(const [id,b] of Object.entries(CAMP_BUILDINGS)){
  const level=value[id];
  if(!Number.isInteger(level)||level<0||level>b.costs.length)throw Error('Invalid building level');
  result[id]=level;
 }
 return result;
}
function canChangeCampSite(){
 return !campReadOnly&&!campSaveError&&!Playables.blocked&&(!running||menuHasRun);
}
function buyCampBuilding(id,expectedLevel){
 if(!canChangeCampSite()||typeof id!=='string')return false;
 const profile=campDraft||campProfile,port=!!profile.harbour&&Object.hasOwn(HARBOUR_SITES,id);
 const sites=port?HARBOUR_SITES:CAMP_BUILDINGS;
 if(!Object.hasOwn(sites,id))return false;
 const level=(port?profile.harbour.levels:profile.buildings)[id],cost=sites[id].costs[level];
 if(level!==expectedLevel||!Number.isSafeInteger(cost)||profile.parts<cost)return false;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>buyCampBuilding(id,expectedLevel));
 const changed=port?{harbour:upgradeHarbour(profile.harbour,id)}:{buildings:{...profile.buildings,[id]:level+1}};
 return saveCamp({...profile,parts:profile.parts-cost,...changed});
}
function setCampSky(sky){
 if(!canChangeCampSite()||!Number.isInteger(sky)||sky<0||sky>=CAMP_SKIES.length)return false;
 const profile=campDraft||campProfile;
 if(sky*3>campDevelopment(profile))return false;
 if(sky===profile.sky)return true;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>setCampSky(sky));
 return saveCamp({...profile,sky});
}
