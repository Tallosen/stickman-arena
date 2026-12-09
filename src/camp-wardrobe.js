"use strict";
// Saved item IDs are stable across languages. Only purchased pieces need an ownership record.
const WARDROBE_SLOTS=['head','scarf','emblem'];
const WARDROBE_ITEMS=[
 {id:'plume',slot:'head',name:['Алое перо','Scarlet plume'],parts:28},
 {id:'mariner',slot:'head',name:['Шкиперская фуражка','Skipper’s cap'],parts:36},
 {id:'falcon',slot:'head',name:['Шлем сокола','Falcon helm'],quest:'clean'},
 {id:'laurel',slot:'head',name:['Лавровый венок','Laurel wreath'],quest:'clear'},
 {id:'pilot',slot:'head',name:['Очки пилота','Pilot goggles'],parts:62},
 {id:'tricorn',slot:'head',name:['Треуголка','Tricorn'],parts:138},
 {id:'kerchief',slot:'scarf',name:['Косынка','Neckerchief']},
 {id:'ribbon',slot:'scarf',name:['Шёлковые ленты','Silk ribbons'],parts:16},
 {id:'cravat',slot:'scarf',name:['Шейный бант','Silk bow'],parts:20},
 {id:'poncho',slot:'scarf',name:['Пончо странника','Wayfarer poncho'],parts:54},
 {id:'mantle',slot:'scarf',name:['Пелерина','Mantle'],quest:'collection'},
 {id:'fur',slot:'scarf',name:['Меховой воротник','Fur collar'],parts:84},
 {id:'bolt',slot:'emblem',name:['Молния','Lightning bolt']},
 {id:'compass',slot:'emblem',name:['Компас стрелка','Marksman compass'],quest:'range'},
 {id:'anchor',slot:'emblem',name:['Якорь','Anchor'],parts:24},
 {id:'firefly',slot:'emblem',name:['Светлячок','Firefly'],quest:'crowd'},
 {id:'fox',slot:'emblem',name:['Лиса','Fox'],parts:44},
 {id:'star',slot:'emblem',name:['Полярная звезда','North Star'],quest:'trial'}
];
const WARDROBE_SLOT_NAMES={head:['Голова','Head'],scarf:['Шея','Neck'],emblem:['Эмблемы','Emblems'],cape:['Плащи','Capes']};
const WARDROBE_SOURCES={all:['Все вещи','All items'],affordable:['По карману','Within budget'],owned:['Мои вещи','My items'],parts:['За детали','For parts'],quest:['За задания','Quest rewards']};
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
  case 'clean':return gameText('Босс без урона','Defeat a boss unhurt');
  case 'crowd':{
   const goal=CAMP_GOALS.find(g=>g.id===quest);
   return gameText('Враги','Enemies')+' '+Math.min(goal.target,goal.value(profile))+' / '+goal.target;
  }
  case 'trial':return gameText('Пройти испытание','Complete a trial');
  case 'collection':return gameText('Виды боссов','Boss types')+' '+profile.bossTypes.length+' / 4';
 }
}
let wardrobeDraft=null,wardrobeSlot='head',wardrobeSource='all',wardrobeArmoured=false,wardrobeSaved=false;
function resetFittingRoom(){
 wardrobeDraft=null;wardrobeSlot='head';wardrobeSource='all';wardrobeArmoured=false;wardrobeSaved=false;
}
function paintFittingRoom(canvas,look,armoured){
 const g=canvas.getContext('2d');
 g.save();g.scale(canvas.width/244,canvas.height/210);
 g.clearRect(0,0,244,210);
 const linen=g.createLinearGradient(0,20,0,169);
 linen.addColorStop(0,'#e7d8b8');linen.addColorStop(.52,'#f8ecd0');linen.addColorStop(1,'#e1d3ad');
 g.fillStyle=linen;g.fillRect(0,0,244,170);
 g.fillStyle='#ffedbc';g.beginPath();g.moveTo(170,17);g.lineTo(193,17);g.lineTo(92,167);g.lineTo(45,167);g.fill();
 g.fillStyle='#d3b88a';g.fillRect(0,167,244,43);
 g.fillStyle='#b29a73';g.fillRect(0,166,244,2);
 // A tied curtain frames each side of the open stall.
 for(const side of [0,1]){
  g.save();if(side){g.translate(244,0);g.scale(-1,1);}
  g.fillStyle='#916d4d';g.fillRect(3,8,7,167);g.fillStyle='#c39865';g.fillRect(5,8,3,167);
  g.beginPath();g.moveTo(0,9);g.lineTo(43,9);g.quadraticCurveTo(39,46,16,85);
  g.quadraticCurveTo(13,100,29,157);g.lineTo(15,154);g.lineTo(3,161);g.lineTo(0,157);g.closePath();
  g.fillStyle='#67847a';g.fill();g.strokeStyle='#4b645a';g.lineWidth=1.5;g.stroke();
  g.strokeStyle='#92aa96';g.lineWidth=2;g.beginPath();g.moveTo(28,19);g.quadraticCurveTo(28,48,13,80);
  g.moveTo(12,97);g.quadraticCurveTo(12,124,20,147);g.stroke();
  g.strokeStyle='#dcc089';g.lineWidth=3.5;sline(g,1,86,16,83);g.restore();
 }
 for(let i=0;i<8;i++){
  const x=i*30.5;g.beginPath();g.moveTo(x,0);g.lineTo(x+30.5,0);g.lineTo(x+30.5,11);
  g.quadraticCurveTo(x+16,20,x,12);g.closePath();g.fillStyle=i%2?'#e4c996':'#496f62';g.fill();
  g.strokeStyle='#716749';g.lineWidth=1.2;g.stroke();
 }
 // A spool and its loose thread identify the tent as the outfitter's.
 g.strokeStyle='#897352';g.lineWidth=1.4;g.beginPath();g.moveTo(208,170);g.bezierCurveTo(227,173,215,181,237,177);g.stroke();
 g.fillStyle='#a26653';g.fillRect(198,154,14,15);g.strokeStyle='#dfb09a';g.lineWidth=1;
 for(const y of [157,161,165])sline(g,198,y,212,y-1);
 g.fillStyle='#bb9161';g.strokeStyle='#795e43';g.lineWidth=1.1;
 for(const y of [152,168]){g.fillRect(195,y,20,3);g.strokeRect(195,y,20,3);}
 g.fillStyle='#b49b73';g.beginPath();g.ellipse(122,190,84,12,0,0,Math.PI*2);g.fill();
 g.strokeStyle='#876b4f';g.lineWidth=1.6;
 spoly(g,[[64,169],[183,169],[206,194],[39,194]],'#ad7157');
 g.beginPath();g.moveTo(49,190);g.lineTo(69,173);g.lineTo(179,173);g.lineTo(195,190);g.closePath();
 g.strokeStyle='#e6c997';g.lineWidth=1.6;g.stroke();
 for(const x of [70,95,120,145,170]){
  g.fillStyle='#efcf94';g.beginPath();g.moveTo(x,190);g.lineTo(x+4,187.5);g.lineTo(x+8,190);g.lineTo(x+4,192.5);g.closePath();g.fill();
 }
 g.fillStyle='#6b594b44';g.beginPath();g.ellipse(124,182,32,5,0,0,Math.PI*2);g.fill();
 const showCape=armoured||wardrobeSlot==='cape'||look.cape!=='classic'||look.cape!==campProfile.style;
 const gear={_look:look,_holstered:true,_noShadow:true,_w:'basic',_campStyle:look.cape,helm:armoured?3:0,jacket:armoured?3:0,gloves:armoured?2:0,boots:armoured?2:0,cape:showCape?3:0,gun:0};
 drawHero(g,127,182,1,.75,gear,2.1,0,0);
 g.restore();
}
function wardrobeShelf(slot,source,profile,look=profile.wardrobe?.look||emptyWardrobe().look){
 const items=slot==='cape'?CAMP_STYLES.map(wardrobeCape):WARDROBE_ITEMS.filter(item=>item.slot===slot);
 const w=profile.wardrobe||emptyWardrobe();
 const choices=slot!=='cape'&&look[slot]?[...items,null]:items;
 switch(source){
  case 'affordable':return items.filter(item=>item.parts&&!wardrobeOwned(item,w,profile)&&wardrobeQuote({...look,[slot]:item.id},profile).cost<=profile.parts);
  case 'owned':return choices.filter(item=>!item||wardrobeOwned(item,w,profile));
  case 'parts':return items.filter(item=>item.parts);
  case 'quest':return items.filter(item=>item?.quest);
  default:return choices;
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
 const repaint=id=>{
  renderCampPanel();
  const control=document.getElementById(id)||document.getElementById('wardrobeSlot-'+wardrobeSlot);
  control?.focus({preventScroll:true});
 };
 const booth=campNode('div',undefined,'wardrobe-booth');content.appendChild(booth);
 const mannequin=campNode('div',undefined,'wardrobe-mannequin');booth.appendChild(mannequin);
 const stage=campNode('canvas');stage.id='wardrobePreview';stage.width=244;stage.height=210;stage.setAttribute('role','img');
 const chosen=WARDROBE_SLOTS.map(slot=>WARDROBE_ITEMS.find(it=>it.id===wardrobeDraft[slot])).filter(Boolean).map(wardrobeName);
 if(wardrobeSlot==='cape'||wardrobeArmoured||wardrobeDraft.cape!=='classic')chosen.push(wardrobeName(wardrobeCape(wardrobeDraft.cape)));
 stage.setAttribute('aria-label',[gameText('Примерка','Outfit preview'),...chosen].join(' · '));
 mannequin.appendChild(stage);paintFittingRoom(stage,wardrobeDraft,wardrobeArmoured);
 const controls=campNode('div',undefined,'wardrobe-controls');booth.appendChild(controls);
 const wallet=campNode('div',undefined,'wardrobe-wallet');wallet.appendChild(campNode('span',gameText('Детали','Parts')));wallet.appendChild(createPartsBadge(profile.parts));controls.appendChild(wallet);
 const armor=button('wardrobeArmor',gameText('В броне','Show armour'),()=>{wardrobeArmoured=!wardrobeArmoured;repaint('wardrobeArmor');},'wardrobe-armour');
 armor.setAttribute('aria-pressed',String(wardrobeArmoured));mannequin.appendChild(armor);
 const selected=wardrobeSlot==='cape'?wardrobeCape(wardrobeDraft.cape):WARDROBE_ITEMS.find(item=>item.id===wardrobeDraft[wardrobeSlot]);
 controls.appendChild(campNode('strong',selected?wardrobeName(selected):gameText('Твой образ','Your outfit'),'wardrobe-chosen'));
 const status=campNode('small',undefined,'wardrobe-status');status.setAttribute('role','status');
 if(offer.locked){
  const requirement=wardrobeCondition(offer.locked.quest,profile);
  status.textContent=offer.locked.slot===wardrobeSlot?requirement:wardrobeName(offer.locked)+' · '+requirement;
 }else if(offer.cost>profile.parts)status.textContent=gameText('Не хватает ','Need ')+partsLabel(offer.cost-profile.parts);
 else if(wardrobeSaved)status.textContent=gameText('Облик сохранён','Outfit saved');
 else if(offer.purchases.length>1)status.textContent=gameText('К покупке · ','Items to buy · ')+offer.purchases.length;
 else if(offer.changed)status.textContent=gameText('На примерке','Trying on');
 else status.textContent=gameText('Текущий облик','Current outfit');
 controls.appendChild(status);
 const actions=campNode('div',undefined,'wardrobe-actions');controls.appendChild(actions);
 const label=offer.cost?gameText('Купить','Buy'):gameText('Сохранить','Save');
 const save=button('wardrobeSave',label,()=>{
  if(saveWardrobeLook(wardrobeDraft,offer.cost)){wardrobeSaved=true;menuScenePainted=false;refreshCampMenu();document.getElementById('wardrobeSlot-'+wardrobeSlot)?.focus({preventScroll:true});}
  else {wardrobeSaved=false;renderCampPanel();}
 },'wardrobe-buy');
 if(offer.cost)save.appendChild(createPartsBadge(offer.cost));
 save.disabled=!offer.changed||!!offer.locked||offer.cost>profile.parts||campReadOnly||campSaveError;
 actions.appendChild(save);
 const undoLabel=gameText('Отменить примерку','Discard try-on');
 const revert=button('wardrobeRevert',undefined,()=>{
  wardrobeDraft=null;wardrobeSaved=false;repaint('wardrobeSlot-'+wardrobeSlot);
 },'wardrobe-revert');
 revert.disabled=!offer.changed;revert.title=undoLabel;revert.setAttribute('aria-label',undoLabel);actions.appendChild(revert);
 const slots=campNode('div',undefined,'wardrobe-slots');slots.setAttribute('role','group');slots.setAttribute('aria-label',gameText('Часть образа','Outfit slot'));content.appendChild(slots);
 for(const slot of Object.keys(WARDROBE_SLOT_NAMES)){
  const id='wardrobeSlot-'+slot,b=button(id,gameText(...WARDROBE_SLOT_NAMES[slot]),()=>{wardrobeSlot=slot;repaint(id);});
  b.setAttribute('aria-pressed',String(slot===wardrobeSlot));slots.appendChild(b);
 }
 const filter=campNode('div',undefined,'wardrobe-source-row');
 const filterLabel=campNode('label',gameText('Фильтр витрины','Shop filter'),'camp-sr-only');filterLabel.setAttribute('for','wardrobeSource');filter.appendChild(filterLabel);
 const select=campNode('select');select.id='wardrobeSource';
 for(const [value,labels] of Object.entries(WARDROBE_SOURCES)){const opt=campNode('option',gameText(...labels));opt.value=value;select.appendChild(opt);}
 select.value=wardrobeSource;select.onchange=()=>{if(!current(select)||!Object.hasOwn(WARDROBE_SOURCES,select.value))return;wardrobeSource=select.value;repaint(select.id);};
 filter.appendChild(select);
 const category=wardrobeShelf(wardrobeSlot,'all',profile).filter(Boolean);
 const owned=category.filter(item=>wardrobeOwned(item,w,profile)).length;
 filter.appendChild(campNode('span',gameText('В коллекции ','Collected ')+owned+' / '+category.length,'wardrobe-count'));content.appendChild(filter);
 const shelf=campNode('div',undefined,'wardrobe-shelf');content.appendChild(shelf);
 const items=wardrobeShelf(wardrobeSlot,wardrobeSource,profile,wardrobeDraft);
 if(!items.length){
  const empty=campNode('div',undefined,'wardrobe-empty');
  const emptyLabel=wardrobeSlot==='cape'&&['affordable','parts'].includes(wardrobeSource)?gameText('Плащи открываются за задания','Complete quests to earn capes'):wardrobeSource==='affordable'?gameText('Под этот бюджет пока нет обновок','No new items fit this budget'):gameText('В этой подборке пока пусто','No items match this filter');
  empty.appendChild(campNode('span',emptyLabel));
  empty.appendChild(button('wardrobeShowAll',gameText('Показать все','Show all'),()=>{wardrobeSource='all';repaint(select.id);},'wardrobe-empty-reset'));shelf.appendChild(empty);
 }
 for(const item of items){
  const key=item?.id||'none',id='wardrobeItem-'+key,selected=(item?.id||null)===wardrobeDraft[wardrobeSlot],name=item?wardrobeName(item):gameText('Снять','Remove');
  const b=button(id,undefined,()=>{wardrobeDraft={...wardrobeDraft,[wardrobeSlot]:item?.id||null};wardrobeSaved=false;repaint(id);},'wardrobe-item');
  b.setAttribute('aria-pressed',String(selected));
  if(!item)b.classList.add('empty-piece');
  const icon=campNode('canvas');icon.width=100;icon.height=58;icon.setAttribute('aria-hidden','true');
  const g=icon.getContext('2d');
  if(item?.slot==='cape'){g.save();g.translate(50,8);g.scale(1.13,1.13);paintCampCape(g,item.id);g.restore();}
  else if(item)drawWardrobeIcon(g,item.slot,item.id,50,29,42);
  else {g.strokeStyle='#ab9a79';g.lineWidth=2;g.beginPath();g.arc(50,29,12,0,7);g.stroke();sline(g,43,36,57,22);}
  const mount=campNode('span',undefined,'wardrobe-mount');mount.appendChild(icon);b.appendChild(mount);b.appendChild(campNode('strong',name));
  const tag=campNode('small');if(item&&item.id===(item.slot==='cape'?profile.style:w.look[item.slot]))tag.textContent=gameText('Надето','Worn');
  else if(item&&!wardrobeOwned(item,w,profile)){
   if(item.quest){tag.textContent=wardrobeCondition(item.quest,profile);b.classList.add('quest-piece');}
   else tag.appendChild(createPartsBadge(item.parts));
  }else tag.textContent=item?gameText('В коллекции','Owned'):'';
  b.appendChild(tag);shelf.appendChild(b);
 }
 if(wardrobeSlot==='cape')content.appendChild(campNode('p',gameText('В новом забеге узор появится, когда получишь плащ.','Your design appears when you obtain a cape in a new run.'),'wardrobe-cape-hint camp-footnote'));
}
