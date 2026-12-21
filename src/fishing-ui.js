"use strict";
function fishingPicture(id){
 const c=campNode('canvas');c.width=180;c.height=100;c.setAttribute('aria-hidden','true');
 drawCatchFish(c.getContext('2d'),id,90,50,157);
 return c;
}
function fishingLine(parent,title,sub,cls='fish-line'){
 const line=campNode('div',undefined,cls);
 line.appendChild(campNode('strong',title));
 if(sub!==undefined)line.appendChild(campNode('span',sub));
 parent.appendChild(line);return line;
}
function renderFishingPanel(parent,state,control,redraw){
 const q=state.angling,f=campProfile.fishing,lv=f.level,open=fishingSpotOpen(q.route),busy=fishingBusy(q);
 const total=f.records.filter(Boolean).length,log=q.tab==='log',house=q.tab==='house';
 parent.classList.add('fish-plan');
 const view=campNode('div',undefined,'site-view fish-view');parent.appendChild(view);
 const image=campNode('canvas');image.width=900;image.height=620;image.id='fishScene';state.canvas=image;
 image.setAttribute('aria-hidden','true');view.appendChild(image);
 const picker=campNode('div',undefined,'fish-picker');view.appendChild(picker);
 const reset=(route,tab,focus)=>{
  if(fishingBusy(q))return;
  const next=state.angling=newFishingGame(route);
  next.tab=tab;next.selected=f.trophy>=0&&Math.floor(f.trophy/3)===route?f.trophy:route*3;
  redraw(focus);
 };
 for(const step of [-1,1]){
  const id=step===1?'fishNext':'fishPrev';
  const b=control(id,'fish-step',null,()=>reset((4+q.route+step)%4,q.tab,id));
  b.textContent=step===1?'›':'‹';b.disabled=busy;
  b.setAttribute('aria-label',step===1?gameText('Следующее место','Next spot'):gameText('Предыдущее место','Previous spot'));
  picker.appendChild(b);
  if(step===-1){
   const name=campNode('strong',voyageName(q.route));
   const dots=campNode('span',undefined,'fish-dots');
   for(let i=0;i<4;i++)dots.appendChild(campNode('i',undefined,i===q.route?'active':fishingSpotOpen(i)?'open':''));
   name.appendChild(dots);picker.appendChild(name);
  }
 }
 const tools=campNode('div',undefined,'site-tools fish-tools');parent.appendChild(tools);
 const nav=campNode('div',undefined,'fish-nav');tools.appendChild(nav);
 for(const [key,name] of [['play',gameText('Ловля','Fish')],['log',gameText('Улов ','Log ')+total+'/12'],['house',gameText('Домик','Lodge')]]){
  const b=control('fish-'+key,'',q.tab===key,()=>{
   if(q.tab===key||fishingBusy(q))return;
   reset(q.route,key,'fish-'+key);
   if(key==='log'&&q.receipt){state.angling.selected=q.fish;redraw('fish-log');}
  });
  b.textContent=name;b.disabled=busy;nav.appendChild(b);
 }
 const ticket=campNode('div',undefined,'fish-ticket');tools.appendChild(ticket);
 const button=(id,label,fn,cls='site-buy')=>{
  const b=control(id,cls,null,fn);b.textContent=label;ticket.appendChild(b);return b;
 };
 const noSave=campReadOnly||campSaveError;
 if(house){
  const cost=FISH_LODGE_COSTS[lv],next=lv+(cost?1:0);
  const title=gameText(...[['Причал','Jetty'],['Хижина рыбака','Fishing hut'],['Дом рыбака','Fishing lodge'],['Дом капитана','Captain’s lodge']][next]);
  const head=fishingLine(ticket,title);
  if(cost){
   const peek=control('fishPreview','fish-peek',q.preview,()=>{q.preview=!q.preview;redraw('fishPreview');});
   peek.textContent=q.preview?gameText('Сейчас','Now'):gameText('После','After');head.appendChild(peek);
  }else head.appendChild(campNode('b','✓ III'));
  const bonus=n=>'+'+(2+n);
  fishingLine(ticket,gameText('Первые 3 улова в день','First 3 catches daily'),(cost?bonus(lv)+' → ':'')+bonus(next),'fish-fact');
  fishingLine(ticket,gameText('Ширина зоны','Zone width'),(cost?39+lv*4+' → ':'')+(39+next*4)+'%','fish-fact');
  const grace=fishingSkill(lv,campProfile.buildings.forge,0).grace.toFixed(2);
  fishingLine(ticket,gameText('До срыва · кузница','Line limit · Forge'),gameText(grace.replace('.',',')+' с',grace+' s'),'fish-fact');
  if(cost){
   const b=button('fishBuy',campProfile.parts<cost?gameText('Не хватает','Need more'):lv?gameText('Улучшить','Upgrade'):gameText('Построить','Build'),()=>{
    if(performance.now()<state.lockUntil)return;
    if(upgradeFishingLodge(lv)){
     q.preview=false;state.lockUntil=performance.now()+700;menuScenePainted=false;SFX.build?.();
    }
    refreshCampMenu();
   });
   b.appendChild(createPartsBadge(campProfile.parts<cost?cost-campProfile.parts:cost));b.disabled=noSave||campProfile.parts<cost;
  }else button('fishNow',gameText('На рыбалку','Go fishing'),()=>reset(q.route,'play','fishCast'));
 }else if(!open){
  fishingLine(ticket,gameText('Место закрыто','Spot locked'));
  const row=campNode('div',undefined,'fish-shadows');ticket.appendChild(row);
  for(let i=0;i<3;i++)row.appendChild(fishingPicture(q.route*3+i));
  ticket.appendChild(campNode('span',gameText('Забери сундук за рейс «','Collect the chest from ')+voyageName(q.route)+gameText('»',''),'fish-hint'));
  button('fishVoyage',gameText('К рейсам','Voyages'),()=>{
   beginCampBuilder('harbour');campBuilder.routes=true;campBuilder.route=q.route;
   redraw('voyageAction');resetCampScroll();
  });
 }else if(log){
  const row=campNode('div',undefined,'fish-album');ticket.appendChild(row);
  for(let i=0;i<3;i++){
   const id=q.route*3+i,k='fishCard'+id;
   const b=control(k,'fish-card',q.selected===id,()=>{q.selected=id;redraw(k);});
   b.appendChild(fishingPicture(id));b.appendChild(campNode('span',f.records[id]?fishWeight(f.records[id]):'—'));
   if(!f.records[id])b.classList.add('unknown');
   if(id===f.trophy)b.appendChild(campNode('i','★'));
   b.setAttribute('aria-label',fishName(id));row.appendChild(b);
  }
  const id=q.selected;
  if(f.records[id]){
   fishingLine(ticket,fishName(id),fishWeight(f.records[id]));
   const mounted=f.trophy===id;
   const b=button('fishMount',mounted?gameText('Снять со стенда','Remove trophy'):gameText('На стенд лагеря','Display in camp'),()=>{
    if(performance.now()<state.lockUntil)return;
    if(setFishingTrophy(mounted?-1:id)){state.lockUntil=performance.now()+400;menuScenePainted=false;soundCue('click');}
    refreshCampMenu();
   },'site-buy'+(mounted?' at-sea':''));
   b.disabled=noSave;
  }else{
   const info=fishingLine(ticket,fishName(id));info.appendChild(createPartsBadge(FISH_FIRST_BONUS[id%3],true));
   button('fishTry',gameText('Поймать','Go fishing'),()=>reset(q.route,'play','fishCast'));
  }
 }else if(q.phase==='won'||q.phase==='lost'){
  const r=q.receipt;
  ticket.setAttribute('role','status');
  if(r){
   const headline=fishingLine(ticket,r.first?gameText('Новый вид!','New species!'):r.record?gameText('Новый рекорд!','New record!'):gameText('Поймана!','Landed!'));
   if(r.amount)headline.appendChild(createPartsBadge(r.amount,true));
   const line=fishingLine(ticket,fishName(r.id),fishWeight(r.grams),'fish-caught');
   line.insertBefore(fishingPicture(r.id),line.firstChild);
   ticket.appendChild(campNode('small',f.trophy===r.id?gameText('★ Рекорд на стенде лагеря','★ Record displayed in camp'):gameText('Выбери трофей во вкладке «Улов»','Pick a trophy in the log'),'fish-hint'));
  }else if(q.phase==='lost'){
   fishingLine(ticket,gameText('Рыба сорвалась','It got away'));
   ticket.appendChild(campNode('span',gameText('Зажми, чтобы тянуть. Отпусти, чтобы ослабить леску.','Hold to reel in. Release to ease the line.'),'fish-hint'));
  }else{
   fishingLine(ticket,fishName(q.fish),fishWeight(q.token.grams));
   const retry=button('fishSave',gameText('Сохранить улов','Save catch'),()=>finishCatch(state));
   retry.disabled=noSave;
  }
  if(r||q.phase==='lost')button('fishAgain',gameText('Ещё заброс','Fish again'),()=>{
   if(performance.now()>=q.lock)reset(q.route,'play','fishCast');
  });
 }else{
  renderFishingPlay(q,ticket,button,nav,picker,noSave);
 }
 state.last=-Infinity;tickCampBuilder(performance.now(),true);
}
function renderFishingPlay(q,ticket,button,nav,picker,noSave){
 const {bonus,paid}=fishingDaily();
 const daily=fishingLine(ticket,gameText('Улов дня','Daily catch'),paid+'/3');
 daily.appendChild(paid<3?createPartsBadge(bonus,true):campNode('b','✓'));
 const hint=campNode('span',gameText('Забрось, когда метка над нужной рыбой','Cast when the marker is over your fish'),'fish-hint');
 const track=campNode('div',undefined,'fish-track');
 ticket.appendChild(track);
 const lanes=campNode('div',undefined,'fish-lanes');track.appendChild(lanes);
 for(let i=0;i<3;i++)lanes.appendChild(fishingPicture(q.route*3+i));
 const band=campNode('div',undefined,'fish-band'),pin=campNode('div',undefined,'fish-pin');track.appendChild(band);track.appendChild(pin);
 ticket.appendChild(hint);
 const b=button('fishCast',gameText('Забросить','Cast'),()=>{
  if(q.phase!=='idle')return;
  castFishingLine(q,campProfile.fishing.level,campProfile.buildings.forge);
  fishingSfx('cast');
  for(const area of [nav,picker])for(const el of area.querySelectorAll('button'))el.disabled=true;
  syncFishingMeter(q);
 });
 b.disabled=noSave;b.setAttribute('aria-describedby','fishHint');hint.id='fishHint';
 const hold=e=>{
  if(!fishingBusy(q)||q.held||Playables.blocked||campBuilder?.angling!==q)return;
  if(e.type==='pointerdown'){
   if(e.isPrimary===false||e.button!==0)return;
   b.setPointerCapture?.(e.pointerId);q.pointer=e.pointerId;
  }
  e.preventDefault();q.held=true;fishingSfx('reel');
 };
 const release=e=>{
  if(e.pointerId!=null&&q.pointer!==e.pointerId)return;
  q.held=false;q.pointer=null;
 };
 b.onpointerdown=hold;b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;
 b.onkeydown=e=>{
  if(e.key!==' '&&e.key!=='Enter')return;
  e.stopPropagation();
  if(fishingBusy(q)){e.preventDefault();if(!e.repeat)hold(e);}
 };
 b.onkeyup=e=>{if(e.key===' '||e.key==='Enter')release(e);};
 b.onblur=release;b.oncontextmenu=e=>e.preventDefault();
 q.ui={b,daily,track,band,pin,hint};
 syncFishingMeter(q);
}
function syncFishingMeter(q){
 const {b,daily,track,band,pin,hint}=q.ui;
 const busy=fishingBusy(q);
 pin.style.left=(busy?q.pressure:q.cast)*100+'%';
 if(!busy)return;
 if(!q.ui.gauge){
  track.classList.add('reeling');
  daily.replaceChildren(campNode('strong',fishName(q.fish)));
  const gauge=campNode('progress');gauge.max=1;gauge.setAttribute('aria-label',gameText('Улов','Catch'));
  q.ui.gauge=gauge;daily.appendChild(gauge);
  band.style.width=q.skill.band*100+'%';
  hint.textContent=gameText('Удерживай метку в зелёной зоне','Keep the marker in the green zone');
 }
 q.ui.gauge.value=q.progress;
 band.style.left=(fishingTarget(q)-q.skill.band/2)*100+'%';
 track.style.setProperty('--risk',q.strain*100+'%');
 track.classList.toggle('danger',q.strain>.38);
 const target=fishingTarget(q),label=q.phase==='cast'?gameText('Клюёт…','Biting…'):
  q.held?(q.pressure>=target?gameText('Отпусти','Release'):gameText('Тяни…','Reeling…')):
  q.pressure<target?gameText('Зажми','Hold'):gameText('Подожди…','Wait…');
 if(b.textContent!==label)b.textContent=label;
 b.classList.toggle('at-sea',q.held);
}
