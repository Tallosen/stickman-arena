"use strict";
// The harbour has its own three sites so existing camp saves keep the original layout.
const HARBOUR_SITES={
 yard:{name:['Верфь','Shipyard'],x:187,costs:[24,62,110],benefit:1,
  tiers:[['Рыбацкая лодка','Fishing boat'],['Шлюп','Sloop'],['Бриг','Brig'],['Флагман','Flagship']]},
 beacon:{name:['Маяк','Lighthouse'],x:450,costs:[28,68,124],benefit:1,
  tiers:[['Сигнальный костёр','Signal fire'],['Дозорный огонь','Signal tower'],['Каменный маяк','Stone beacon'],['Башня приливов','Tide tower']]},
 market:{name:['Рынок','Market'],x:732,costs:[20,56,108],benefit:20,
  tiers:[['Пристань','Quay'],['Лавка купца','Merchant stall'],['Торговый ряд','Market hall'],['Торговый дом','Trading house']]}
};
const SEA_ROUTES=[
 {name:['Тихая бухта','Quiet Bay'],stages:6,parts:5},
 {name:['Рифы','Reefs'],stages:10,parts:10},
 {name:['Фьорд','Fjord'],stages:15,parts:18},
 {name:['Остров короны','Crown Isle'],stages:20,parts:28}
];
function voyageName(route){return gameText(...SEA_ROUTES[route].name);}
function newHarbour(){return {levels:{yard:0,beacon:0,market:0},voyage:null,claimed:[]};}
function harbourBuilt(h){return h?h.levels.yard+h.levels.beacon+h.levels.market:0;}
function voyageOffer(h,route){
 const base=SEA_ROUTES[route],levels=h.levels;
 return {route,open:levels.beacon>=route,goal:base.stages-levels.yard*HARBOUR_SITES.yard.benefit,
  parts:Math.floor(base.parts*(100+levels.market*HARBOUR_SITES.market.benefit)/100)};
}
function readHarbour(raw){
 if(raw===undefined)return newHarbour();
 if(!raw||Array.isArray(raw)||!raw.levels||Object.keys(raw.levels).length!==3)throw Error('Invalid harbour');
 const h=newHarbour();
 for(const [id,def] of Object.entries(HARBOUR_SITES)){
  const lv=raw.levels[id];
  if(!Number.isInteger(lv)||lv<0||lv>def.costs.length)throw Error('Invalid harbour level');
  h.levels[id]=lv;
 }
 const open=route=>Number.isInteger(route)&&route>=0&&route<=h.levels.beacon;
 if(!Array.isArray(raw.claimed)||raw.claimed.length>SEA_ROUTES.length||
    new Set(raw.claimed).size!==raw.claimed.length||!raw.claimed.every(open))throw Error('Invalid voyage chests');
 h.claimed=[...raw.claimed];
 if(raw.voyage!==null){
  const {route,progress}=raw.voyage||{};
  if(!open(route)||!Number.isInteger(progress)||progress<0||progress>voyageOffer(h,route).goal)throw Error('Invalid voyage');
  h.voyage={route,progress};
 }
 return h;
}
function voyagePhase(h){
 if(!h?.voyage)return 'idle';
 return h.voyage.progress>=voyageOffer(h,h.voyage.route).goal?'ready':'sailing';
}
function upgradeHarbour(h,id){
 const levels={...h.levels,[id]:h.levels[id]+1},next={...h,levels};
 // A ship refit benefits the trip in progress, even if it completes the crossing.
 if(h.voyage){
  const {route,progress}=h.voyage;
  next.voyage={route,progress:Math.min(progress,voyageOffer(next,route).goal)};
 }
 return next;
}
function dispatchVoyage(route){
 if(!canChangeCampSite()||!Number.isInteger(route)||route<0||route>=SEA_ROUTES.length)return false;
 const profile=campDraft||campProfile,h=profile.harbour;
 if(h.voyage||!voyageOffer(h,route).open)return false;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>dispatchVoyage(route));
 return saveCamp({...profile,harbour:{...h,voyage:{route,progress:0}}});
}
function progressVoyage(h,stages){
 if(h?.voyage&&stages>0){
  const trip=h.voyage;
  trip.progress=Math.min(voyageOffer(h,trip.route).goal,trip.progress+stages);
 }
}
function collectVoyage(expected){
 if(!canChangeCampSite())return null;
 const profile=campDraft||campProfile,h=profile.harbour;
 if(h.voyage!==expected||voyagePhase(h)!=='ready')return null;
 if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>collectVoyage(expected));
 const {route}=expected,amount=Math.min(1e9-profile.parts,voyageOffer(h,route).parts);
 const first=!h.claimed.includes(route),claimed=first?[...h.claimed,route]:h.claimed;
 const next={...profile,parts:profile.parts+amount,harbour:{...h,claimed,voyage:null}};
 return saveCamp(next)?{route,amount,first}:null;
}
