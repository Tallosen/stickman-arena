"use strict";
function newKennelView(type){
 return {type:KENNEL_PETS.includes(type)?type:'dog',building:false,preview:false,lesson:null,actionAt:-Infinity,notice:''};
}
function kennelNote(index){
 if(typeof playSound!=='function')return;
 const f=[330,440,554][index];
 const layers=index<0?[soundTone(295,220,.19,.12),soundTone(220,165,.18,.09,.08)]:
  [soundTone(f,f,.24,.14,0,'bell'),soundTone(f/2,f/2,.22,.07)];
 playSound('kennel'+index,null,{gap:.07,layers},.65,false);
}
function kennelProgress(n,total){
 const dots=campNode('span',undefined,'kennel-dots');dots.setAttribute('aria-hidden','true');
 for(let i=0;i<total;i++)dots.appendChild(campNode('i',undefined,i<n?'lit':''));
 return dots;
}
function renderKennelPanel(parent,state,control,redraw){
 const q=state.school,k=campProfile.kennel,type=q.type,rank=k.ranks[type],level=k.level;
 q.sync=null;
 const button=(id,label,cls,act,pressed=null)=>{
  const b=control(id,cls,pressed,act);b.textContent=label;return b;
 };
 const switchTab=building=>{
  q.building=building;q.preview=building&&level<3;q.notice='';q.lesson=null;q.actionAt=-Infinity;
  redraw(building?'kennelSite':'kennelSkills');
 };
 parent.classList.add('kennel-plan');
 const view=campNode('div',undefined,'site-view kennel-view'),tools=campNode('div',undefined,'site-tools kennel-tools');
 parent.appendChild(view);parent.appendChild(tools);
 const canvas=campNode('canvas');canvas.width=900;canvas.height=620;canvas.id='kennelScene';state.canvas=canvas;
 canvas.setAttribute('aria-hidden','true');view.appendChild(canvas);
 const bar=campNode('div',undefined,'kennel-bar');view.appendChild(bar);
 bar.appendChild(button('kennelSkills',gameText('Тренировка','Training'),'kennel-tab',()=>switchTab(false),!q.building));
 bar.appendChild(button('kennelSite',gameText('Постройка','Building')+' · '+level+'/3','kennel-tab',()=>switchTab(true),q.building));
 if(q.lesson)renderKennelCommands(state,tools,button,redraw);
 else if(q.building)renderKennelSite(state,tools,button,redraw,switchTab);
 else{
  const picker=campNode('div',undefined,'kennel-picker');picker.setAttribute('role','group');
  picker.setAttribute('aria-label',gameText('Выбери питомца','Choose a pet'));tools.appendChild(picker);
  for(const key of KENNEL_PETS){
   const id='kennelPet-'+key;
   const b=button(id,'','kennel-pet',()=>{
    q.type=key;q.notice='';q.actionAt=state.time;redraw(id);
   },key===type);
   const icon=campNode('canvas');icon.width=100;icon.height=64;icon.setAttribute('aria-hidden','true');
   paintPetShop(icon,key,campProfile.wardrobe.petLooks?.[key]??null,false);
   b.title=PETS[key].name+' · '+k.ranks[key]+'/3';b.setAttribute('aria-label',b.title);
   b.appendChild(icon);b.appendChild(kennelProgress(k.ranks[key],3));picker.appendChild(b);
  }
  const skill=kennelSkill(type,rank),master=rank===3,locked=!master&&rank>=kennelCap(level);
  const card=campNode('div',undefined,'kennel-card'),title=campNode('div',undefined,'kennel-heading');
  title.appendChild(campNode('strong',PETS[type].name+' · '+skill.name));
  title.appendChild(campNode('b',rank+'/3'));card.appendChild(title);
  const stat=campNode('div',undefined,'kennel-stat');
  stat.appendChild(campNode('span',skill.stat));
  stat.appendChild(campNode('b',skill.value+(master?'':' → '+kennelSkill(type,rank+1).value)));card.appendChild(stat);
  const hint=campNode('small',q.notice||gameText('Со следующего обычного забега','Applies in your next normal run'));
  hint.setAttribute('role','status');if(q.notice)hint.classList.add('kennel-receipt');card.appendChild(hint);
  tools.appendChild(card);
  const row=campNode('div',undefined,'kennel-buttons');tools.appendChild(row);
  const train=button('kennelTrain',locked?gameText('Улучшить питомник','Upgrade kennel'):master?gameText('Практика','Practice'):gameText('Тренировать','Train'),'site-buy',()=>{
   if(performance.now()<state.lockUntil)return;
   if(locked){switchTab(true);return;}
   q.lesson=kennelLesson(type,rank);q.notice='';q.actionAt=-Infinity;redraw('kennelReplay');
  });
  train.disabled=!master&&!locked&&(campReadOnly||campSaveError);row.appendChild(train);
  const earned=kennelUniformOpen(campProfile,type);
  row.appendChild(button('kennelLook',earned?gameText('Гвардия','Guard'):gameText('Облики','Outfits'),
   'kennel-secondary'+(earned?' earned':''),()=>openCampPanel('campShop',{kennelPet:type})));
 }
 state.last=-Infinity;tickCampBuilder(performance.now(),true);
}
function renderKennelSite(state,tools,button,redraw,switchTab){
 const q=state.school,level=campProfile.kennel.level,max=level===3,cost=KENNEL_COSTS[level];
 const to=Math.min(3,level+1);
 if(!max){
  const pair=campNode('div',undefined,'kennel-buttons equal');
  for(const preview of [false,true]){
   const id=preview?'kennelAfter':'kennelBefore';
   pair.appendChild(button(id,preview?gameText('После','After'):gameText('Сейчас','Now'),'kennel-secondary',
    ()=>{q.preview=preview;redraw(id);},q.preview===preview));
  }
  tools.appendChild(pair);
 }
 const card=campNode('div',undefined,'kennel-card');
 const name=[null,['Домик','Lodge'],['Учебный двор','Training yard'],['Гвардейский двор','Guard yard']][to];
 card.appendChild(campNode('strong',gameText(...name)+' · '+['','I','II','III'][to]));
 card.appendChild(campNode('span',to===3?gameText('Обученные питомцы оживают на 1 с быстрее','Trained pets revive 1 s faster'):
  (to===1?gameText('Откроет II ранг для всех питомцев','Unlocks rank II for every pet'):
   gameText('Откроет III ранг для всех питомцев','Unlocks rank III for every pet'))));
 const perk=to===3?gameText('На III ранге — облик «Гвардия лагеря»','Rank III earns a Camp guard outfit'):
  gameText('Тренировки бесплатны','Training is free');
 const short=!max&&cost>campProfile.parts;
 const sub=campNode('small',q.notice||(short?gameText('Не хватает деталей · ','More parts needed · ')+(cost-campProfile.parts):perk));
 sub.setAttribute('role','status');card.appendChild(sub);tools.appendChild(card);
 const buy=button('kennelBuy',max?gameText('К тренировкам','Back to training'):level?gameText('Улучшить','Upgrade'):gameText('Построить','Build'),'site-buy',()=>{
  if(performance.now()<state.lockUntil)return;
  if(max){switchTab(false);return;}
  if(buyKennelLevel(level)){
   q.preview=false;q.notice=to===3?'':gameText('Готово! ','Built! ')+gameText(...name);
   state.lockUntil=performance.now()+550;menuScenePainted=false;soundCue('build',null,.6);
  }
  refreshCampMenu();
 });
 if(!max){buy.appendChild(createPartsBadge(cost));buy.disabled=short||campReadOnly||campSaveError;}
 tools.appendChild(buy);
}
function renderKennelCommands(state,tools,button,redraw){
 const q=state.school,l=q.lesson;
 const row=campNode('div',undefined,'kennel-heading'),prompt=campNode('strong');
 prompt.id='kennelPrompt';prompt.setAttribute('role','status');row.appendChild(prompt);
 const dots=kennelProgress(l.hits,l.steps.length);row.appendChild(dots);tools.appendChild(row);
 const pad=campNode('div',undefined,'kennel-pad');tools.appendChild(pad);
 const commands=[['Щит','Guard','trial'],['Цель','Aim','workshop'],['Рывок','Dash','roles']];
 const keys=commands.map(([ru,en,icon],i)=>{
  const b=button('kennelCmd-'+i,'','kennel-key',()=>{
   if(l.phase!=='input')return;
   const ok=matchKennelCommand(l,i);kennelNote(ok?i:-1);
   if(l.phase==='complete'){
    const saved=l.rank===3||awardKennelLesson(l);
    if(saved){
     q.lesson=null;q.actionAt=state.time;state.lockUntil=performance.now()+500;
     q.notice=l.rank===3?gameText('Отлично! Все команды выполнены','Perfect! All commands matched'):
      gameText('Навык улучшен','Skill upgraded')+' · '+kennelSkill(q.type,l.rank+1).value+
       (kennelUniformOpen(campProfile,q.type)?gameText(' · Гвардия открыта',' · Guard unlocked'):'');
     soundCue('chest',null,.48);
    }
    refreshCampMenu();return;
   }
   q.sync();
  });
  const symbol=campNode('span',undefined,'camp-route-icon route-'+icon);symbol.setAttribute('aria-hidden','true');
  b.setAttribute('aria-keyshortcuts',String(i+1));
  b.appendChild(symbol);b.appendChild(campNode('span',gameText(ru,en)));pad.appendChild(b);
  return b;
 });
 const actions=campNode('div',undefined,'kennel-buttons equal');tools.appendChild(actions);
 actions.appendChild(button('kennelCancel',gameText('Назад','Back'),'kennel-secondary',()=>{q.lesson=null;redraw('kennelTrain');}));
 const replay=button('kennelReplay',gameText('Ещё раз','Replay'),'kennel-secondary',()=>{
  Object.assign(l,{age:0,hits:0,phase:'show',flash:-1,cue:-1});q.sync();
 });
 actions.appendChild(replay);
 q.sync=()=>{
  const show=l.phase==='show',miss=l.phase==='miss',done=l.phase==='complete';
  const label=show?gameText('Запомни команды','Watch the commands'):miss?gameText('Промах! Попробуй ещё','Miss! Try again'):
   done?gameText('Повтори тренировку','Retry training'):gameText('Повтори по порядку','Repeat in order');
  const cue=l.flash>=0?' · '+keys[l.flash].textContent:'';
  prompt.textContent=label+(show?cue:'');
  keys.forEach((b,i)=>{
   b.disabled=l.phase!=='input';b.classList.toggle('signal',l.flash===i);b.classList.toggle('miss',miss&&l.flash===i);
  });
  Array.from(dots.children).forEach((dot,i)=>dot.classList.toggle('lit',i<(show?l.cue+1:l.hits)));
  replay.classList.toggle('earned',miss);
 };
 q.sync();
}
function tickKennel(state,now,force){
 const q=state.school,l=q.lesson,still=builderReducedMotion();
 const busy=l&&(l.phase==='show'||l.phase==='input'&&l.flash!==-1);
 if(!force&&Number.isFinite(state.last)&&((still&&!busy)||now-state.last<(busy?32:52)))return;
 const dt=Number.isFinite(state.last)?Math.min(.1,Math.max(0,now-state.last)/1000):0;
 state.last=now;state.time+=dt;
 if(busy){
  l.age+=dt;
  if(l.phase==='show'){
   const t=l.age-.4,index=Math.floor(t/.76);
   if(index>=l.steps.length){l.phase='input';l.flash=-1;l.age=0;q.sync();}
   else if(index>=0&&l.cue!==index){l.cue=index;l.flash=l.steps[index];kennelNote(l.flash);q.sync();}
   else if(l.flash!==-1&&t-index*.76>.59){l.flash=-1;q.sync();}
  }else if(l.age>.23){l.flash=-1;q.sync();}
 }
 if(still&&!force&&dt)return;
 const k=campProfile.kennel,level=Math.min(3,k.level+(q.building&&q.preview?1:0));
 const age=(state.time-q.actionAt)/1.8;
 drawKennelScene(state.canvas.getContext('2d'),{level,sky:campProfile.sky,time:state.time,
  type:q.type,rank:k.ranks[q.type],action:age>0&&age<1?age:0,still});
}
