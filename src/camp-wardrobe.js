"use strict";
// Saved item IDs are stable across languages. Only purchased pieces need an ownership record.
const WARDROBE_SLOTS=['head','scarf','emblem'];
const WARDROBE_ITEMS=[
 {id:'plume',slot:'head',name:['Алое перо','Scarlet plume'],parts:28},
 {id:'laurel',slot:'head',name:['Лавровый венок','Laurel wreath'],quest:'clear'},
 {id:'pilot',slot:'head',name:['Очки пилота','Pilot goggles'],parts:62},
 {id:'tricorn',slot:'head',name:['Треуголка','Tricorn'],parts:138},
 {id:'kerchief',slot:'scarf',name:['Косынка','Neckerchief']},
 {id:'ribbon',slot:'scarf',name:['Шёлковые ленты','Silk ribbons'],parts:16},
 {id:'mantle',slot:'scarf',name:['Пелерина','Mantle'],quest:'collection'},
 {id:'fur',slot:'scarf',name:['Меховой воротник','Fur collar'],parts:84},
 {id:'bolt',slot:'emblem',name:['Молния','Lightning bolt']},
 {id:'compass',slot:'emblem',name:['Компас стрелка','Marksman compass'],quest:'range'},
 {id:'fox',slot:'emblem',name:['Лиса','Fox'],parts:44},
 {id:'star',slot:'emblem',name:['Полярная звезда','North Star'],quest:'trial'}
];
const WARDROBE_SLOT_NAMES={head:['Голова','Head'],scarf:['Шея','Neck'],emblem:['Эмблемы','Emblems'],cape:['Плащи','Capes']};
const WARDROBE_SOURCES={all:['Все вещи','All items'],owned:['Мои вещи','My items'],parts:['За детали','For parts'],quest:['За задания','Quest rewards']};
function wardrobeCape(id){return {slot:'cape',id,quest:CAMP_STYLE_GOALS[id]};}
function wardrobeName(item){return item.slot==='cape'?campText(item.id):gameText(...item.name);}
function emptyWardrobe(){return {version:1,owned:[],look:{head:null,scarf:null,emblem:null}};}
function wardrobeQuestMet(quest,profile){
 return quest==='range'?profile.rangeBest>=12:campUnlocked(quest,profile);
}
function wardrobeOwned(item,wardrobe,profile){
 if(item.quest)return wardrobeQuestMet(item.quest,profile);
 return !item.parts||wardrobe.owned.includes(item.id);
}
function readCampWardrobe(raw,profile){
 const w=emptyWardrobe();if(raw===undefined)return w;
 if(!raw||raw.version!==1||!Array.isArray(raw.owned)||!raw.look||typeof raw.look!=='object'||Array.isArray(raw.look))throw Error('Invalid wardrobe');
 const paid=WARDROBE_ITEMS.filter(item=>item.parts);
 if(raw.owned.some(id=>!paid.some(item=>item.id===id))||new Set(raw.owned).size!==raw.owned.length)throw Error('Unknown purchase');
 w.owned=raw.owned.slice();
 for(const slot of WARDROBE_SLOTS){
  const id=raw.look[slot];if(id==null)continue;
  const item=WARDROBE_ITEMS.find(it=>it.id===id&&it.slot===slot);
  if(!item)throw Error('Unknown outfit piece');
  if(wardrobeOwned(item,w,profile))w.look[slot]=id;
 }
 return w;
}
function wardrobeQuote(look,profile){
 if(!look||typeof look!=='object'||Array.isArray(look))return null;
 const wardrobe=profile.wardrobe||emptyWardrobe(),purchases=[];
 let cost=0,locked=null;
 for(const slot of WARDROBE_SLOTS){
  if(look[slot]===null)continue;
  const item=WARDROBE_ITEMS.find(it=>it.id===look[slot]&&it.slot===slot);
  if(!item)return null;
  if(wardrobeOwned(item,wardrobe,profile))continue;
  if(item.quest){locked=locked||item;continue;}
  cost+=item.parts;purchases.push(item.id);
 }
 // Existing callers submit just the three accessories; capes keep their established camp field.
 const cape=Object.hasOwn(look,'cape')?look.cape:profile.style;
 if(!CAMP_STYLES.includes(cape))return null;
 if(!campStyleOpen(cape,profile))locked=locked||wardrobeCape(cape);
 const changed=cape!==profile.style||WARDROBE_SLOTS.some(slot=>wardrobe.look[slot]!==look[slot]);
 return {cost,cape,locked,purchases,changed};
}
function saveWardrobeLook(look,displayedCost){
 if(campReadOnly||(typeof Playables!=='undefined'&&Playables.blocked))return false;
 const save=()=>{
  const profile=campDraft||campProfile,prior=profile.wardrobe||emptyWardrobe(),offer=wardrobeQuote(look,profile);
  if(!offer||offer.locked||offer.cost!==displayedCost||offer.cost>profile.parts||!offer.changed)return false;
  const outfit=Object.fromEntries(WARDROBE_SLOTS.map(slot=>[slot,look[slot]]));
  return saveCamp({...profile,style:offer.cape,parts:profile.parts-offer.cost,wardrobe:{version:1,owned:[...prior.owned,...offer.purchases],look:outfit}});
 };
 return typeof runSaveAction==='function'?runSaveAction(save,true):save();
}
function wardrobeCondition(quest,profile){
 switch(quest){
  case 'first':return gameText('Боссы','Bosses')+' '+Math.min(3,profile.bosses)+' / 3';
  case 'shotgun':return gameText('С дробовиком · стадия ','Shotgun run · stage ')+Math.min(10,profile.shotgunStage)+' / 10';
  case 'range':return gameText('Тир','Range')+' '+Math.min(12,profile.rangeBest)+' / 12';
  case 'clear':return gameText('Победить финального босса','Defeat the final boss');
  case 'trial':return gameText('Пройти испытание','Complete a trial');
  case 'collection':return gameText('Виды боссов','Boss types')+' '+profile.bossTypes.length+' / 4';
 }
}
let wardrobeDraft=null,wardrobeSlot='head',wardrobeSource='all',wardrobeArmoured=false,wardrobeSaved=false;
function resetFittingRoom(){
 wardrobeDraft=null;wardrobeSlot='head';wardrobeSource='all';wardrobeArmoured=false;wardrobeSaved=false;
}
function paintFittingRoom(canvas,look,armoured){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 g.clearRect(0,0,w,h);g.fillStyle='#dedeca';g.fillRect(0,0,w,h);
 // Painted cloth and a wooden plinth echo the camp's equipment stand.
 g.fillStyle='#ced3be';g.beginPath();g.moveTo(0,0);g.lineTo(w*.28,0);g.lineTo(w*.14,h*.78);g.lineTo(0,h*.84);g.fill();
 g.fillStyle='#c2c9b2';g.beginPath();g.moveTo(w,0);g.lineTo(w*.82,0);g.lineTo(w*.88,h*.75);g.lineTo(w,h*.81);g.fill();
 g.fillStyle='#e2d2b1';g.fillRect(0,h*.80,w,h*.21);
 const cx=w*.50,base=h*.88;
 g.fillStyle='#b89e79';g.beginPath();g.ellipse(cx,base+6,53,8,0,0,7);g.fill();
 g.fillStyle='#eeddba';g.strokeStyle='#967953';g.lineWidth=2;g.beginPath();g.ellipse(cx,base+2,57,9,0,0,7);g.fill();g.stroke();
 const showCape=armoured||wardrobeSlot==='cape'||look.cape!=='classic'||look.cape!==campProfile.style;
 const gear={_look:look,_holstered:true,_noShadow:true,_w:'basic',_campStyle:look.cape,helm:armoured?3:0,jacket:armoured?3:0,gloves:armoured?2:0,boots:armoured?2:0,cape:showCape?3:0,gun:0};
 drawHero(g,cx,base,1,.75,gear,1.88,0,0);
}
function wardrobeShelf(slot,source,profile){
 const items=slot==='cape'?CAMP_STYLES.map(wardrobeCape):[null,...WARDROBE_ITEMS.filter(item=>item.slot===slot)];
 const w=profile.wardrobe||emptyWardrobe();
 switch(source){
  case 'owned':return items.filter(item=>!item||wardrobeOwned(item,w,profile));
  case 'parts':return items.filter(item=>item?.parts);
  case 'quest':return items.filter(item=>item?.quest);
  default:return items;
 }
}
function renderWardrobe(content){
 if(!wardrobeDraft)wardrobeDraft={...(campProfile.wardrobe||emptyWardrobe()).look,cape:campProfile.style};
 const profile=campProfile,w=profile.wardrobe||emptyWardrobe(),offer=wardrobeQuote(wardrobeDraft,profile);
 const current=control=>campPanelActive&&campActiveSection==='campShop'&&document.getElementById(control.id)===control&&!(typeof Playables!=='undefined'&&Playables.blocked);
 const button=(id,label,fn,cls)=>{
  const b=campNode('button',label,cls);b.type='button';b.id=id;
  b.onclick=()=>{if(current(b))fn();};return b;
 };
 const repaint=id=>{renderCampPanel();document.getElementById(id)?.focus({preventScroll:true});};
 const booth=campNode('div',undefined,'wardrobe-booth');content.appendChild(booth);
 const stage=campNode('canvas');stage.id='wardrobePreview';stage.width=244;stage.height=210;stage.setAttribute('role','img');
 const chosen=WARDROBE_SLOTS.map(slot=>WARDROBE_ITEMS.find(it=>it.id===wardrobeDraft[slot])).filter(Boolean).map(wardrobeName);
 if(wardrobeSlot==='cape'||wardrobeArmoured||wardrobeDraft.cape!=='classic')chosen.push(wardrobeName(wardrobeCape(wardrobeDraft.cape)));
 stage.setAttribute('aria-label',[gameText('Примерка','Outfit preview'),...chosen].join(' · '));booth.appendChild(stage);paintFittingRoom(stage,wardrobeDraft,wardrobeArmoured);
 const controls=campNode('div',undefined,'wardrobe-controls');booth.appendChild(controls);
 const wallet=campNode('div',undefined,'wardrobe-wallet');wallet.appendChild(campNode('span',gameText('В лагере','In camp')));wallet.appendChild(createPartsBadge(profile.parts));controls.appendChild(wallet);
 const armor=button('wardrobeArmor',gameText('В броне','Show armour'),()=>{wardrobeArmoured=!wardrobeArmoured;repaint('wardrobeArmor');},'wardrobe-armour');
 armor.setAttribute('aria-pressed',String(wardrobeArmoured));controls.appendChild(armor);
 const label=offer.cost?gameText('Купить и надеть','Buy & wear'):gameText('Сохранить облик','Save outfit');
 const save=button('wardrobeSave',label,()=>{
  if(saveWardrobeLook(wardrobeDraft,offer.cost)){wardrobeSaved=true;menuScenePainted=false;refreshCampMenu();}
  else {wardrobeSaved=false;renderCampPanel();}
 },'wardrobe-buy');
 if(offer.cost)save.appendChild(createPartsBadge(offer.cost));save.disabled=!offer.changed||!!offer.locked||offer.cost>profile.parts||campReadOnly||campSaveError;
 controls.appendChild(save);
 const status=campNode('small',undefined,'wardrobe-status');status.setAttribute('role','status');
 if(offer.locked)status.textContent=offer.locked.quest==='range'?gameText('Попади 12 раз за одну серию тира','Land 12 hits in one timed round'):gameText('Задание','Quest')+' · '+wardrobeCondition(offer.locked.quest,profile);
 else if(offer.cost>profile.parts)status.textContent=gameText('Не хватает ','Need ')+partsLabel(offer.cost-profile.parts);
 else if(wardrobeSaved)status.textContent=gameText('✓ Облик сохранён','✓ Outfit saved');
 else if(!offer.changed)status.textContent=gameText('Твой текущий облик','Your current outfit');
 else status.textContent=gameText('Идёт примерка','Trying on');
 controls.appendChild(status);
 const slots=campNode('div',undefined,'wardrobe-slots');slots.setAttribute('role','group');slots.setAttribute('aria-label',gameText('Часть образа','Outfit slot'));content.appendChild(slots);
 for(const slot of Object.keys(WARDROBE_SLOT_NAMES)){
  const id='wardrobeSlot-'+slot,b=button(id,gameText(...WARDROBE_SLOT_NAMES[slot]),()=>{wardrobeSlot=slot;repaint(id);});
  b.setAttribute('aria-pressed',String(slot===wardrobeSlot));slots.appendChild(b);
 }
 const filter=campNode('div',undefined,'wardrobe-source-row');
 const filterLabel=campNode('label',gameText('Показать','Show'));filterLabel.setAttribute('for','wardrobeSource');filter.appendChild(filterLabel);
 const select=campNode('select');select.id='wardrobeSource';
 for(const [value,labels] of Object.entries(WARDROBE_SOURCES)){const opt=campNode('option',gameText(...labels));opt.value=value;select.appendChild(opt);}
 select.value=wardrobeSource;select.onchange=()=>{if(!current(select)||!Object.hasOwn(WARDROBE_SOURCES,select.value))return;wardrobeSource=select.value;repaint(select.id);};
 filter.appendChild(select);content.appendChild(filter);
 const shelf=campNode('div',undefined,'wardrobe-shelf');content.appendChild(shelf);
 const items=wardrobeShelf(wardrobeSlot,wardrobeSource,profile);
 if(!items.length){
  const empty=campNode('div',undefined,'wardrobe-empty');
  empty.appendChild(campNode('span',wardrobeSlot==='cape'&&wardrobeSource==='parts'?gameText('Новые плащи открываются за задания','Earn new capes by completing quests'):gameText('В этой подборке пока пусто','No items match this filter')));
  empty.appendChild(button('wardrobeShowAll',gameText('Показать все','Show all'),()=>{wardrobeSource='all';repaint(select.id);},'wardrobe-empty-reset'));shelf.appendChild(empty);
 }
 for(const item of items){
  const key=item?.id||'none',id='wardrobeItem-'+key,selected=(item?.id||null)===wardrobeDraft[wardrobeSlot],name=item?wardrobeName(item):gameText('Без предмета','None');
  const b=button(id,undefined,()=>{wardrobeDraft={...wardrobeDraft,[wardrobeSlot]:item?.id||null};wardrobeSaved=false;repaint(id);},'wardrobe-item');
  b.setAttribute('aria-pressed',String(selected));const icon=campNode('canvas');icon.width=100;icon.height=58;icon.setAttribute('aria-hidden','true');
  const g=icon.getContext('2d');
  if(item?.slot==='cape'){g.save();g.translate(50,8);g.scale(1.13,1.13);paintCampCape(g,item.id);g.restore();}
  else if(item)drawWardrobeIcon(g,item.slot,item.id,50,29,42);
  else {g.strokeStyle='#ab9a79';g.lineWidth=2;g.beginPath();g.arc(50,29,12,0,7);g.stroke();sline(g,43,36,57,22);}
  b.appendChild(icon);b.appendChild(campNode('strong',name));
  const tag=campNode('small');if(item&&item.id===(item.slot==='cape'?profile.style:w.look[item.slot]))tag.textContent=gameText('Надето','Worn');
  else if(item&&!wardrobeOwned(item,w,profile)){
   if(item.quest){tag.textContent=wardrobeCondition(item.quest,profile);b.classList.add('quest-piece');}
   else tag.appendChild(createPartsBadge(item.parts));
  }else tag.textContent=item?gameText('В коллекции','Owned'):'—';
  b.appendChild(tag);shelf.appendChild(b);
 }
 if(wardrobeSlot==='cape')content.appendChild(campNode('p',gameText('В новом забеге узор появится, когда получишь плащ.','Your design appears when you obtain a cape in a new run.'),'wardrobe-cape-hint camp-footnote'));
}
