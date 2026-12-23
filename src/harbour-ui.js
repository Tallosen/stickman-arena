"use strict";
function voyageItem(n){return n?WARDROBE_ITEMS.find(item=>item.quest==='voyage'+n):null;}
function harbourSiteAt(x,y){
 if(typeof campProfile!=='undefined'&&campProfile.harbour?.levels?.yard&&x>=338&&x<=402&&y>=373&&y<=457)return 'voyage';
 if(x>=614&&x<=769&&y>=429&&y<519)return 'fishing';
 if(x>=30&&x<336&&y>=72&&y<=534)return 'yard';
 if(x>=336&&x<594&&y>=12&&y<=440)return 'beacon';
 if(x>=594&&x<=878&&y>=95&&y<=506)return 'market';
 if(x>=336&&x<594&&y>440&&y<567)return 'voyage';
 return null;
}
function refreshHarbourDock(){
 const button=document.getElementById('btnHarbour'),label=document.getElementById('harbourLabel');
 if(!button||!label)return;
 const h=campProfile.harbour,phase=voyagePhase(h),v=h.voyage;
 let title=gameText('Гавань','Harbour');
 if(phase==='ready')title=gameText('Сундук','Chest');
 else if(v)title+=' '+v.progress+'/'+voyageOffer(h,v.route).goal;
 label.textContent=title;button.classList.toggle('has-cargo',phase==='ready');
 button.setAttribute('aria-label',phase==='ready'?gameText('Гавань · Забрать сундук','Harbour · Collect chest'):title);
}
function renderDistricts(state,control){
 const nav=document.getElementById('campDistricts');if(!nav)return;
 nav.setAttribute('aria-label',gameText('Район лагеря','Camp district'));
 for(const [id,port,name,icon] of [
  ['districtCamp',false,gameText('Лагерь','Camp'),'buildings'],
  ['districtHarbour',true,gameText('Гавань','Harbour'),'harbour'],
  ['districtFishing','fish',gameText('Рыбалка','Fishing'),'fish'],
  ['districtKennel','kennel',gameText('Питомник','Kennel'),'pets']]){
  const current=state.school?'kennel':state.angling?'fish':state.port;
  const b=control(id,'district-tab',port===current,()=>{
   if(port===current)return;
   beginCampBuilder(port==='kennel'?'kennel':port==='fish'?'fishing':port?'harbour':'keep');renderCampPanel();resetCampScroll();
   document.getElementById(id)?.focus({preventScroll:true});
  });
  const symbol=campNode('span',undefined,'camp-route-icon route-'+icon);symbol.setAttribute('aria-hidden','true');
  b.appendChild(symbol);b.appendChild(campNode('span',name));nav.appendChild(b);
 }
}
function drawHarbourIcon(g,id){
 const {poly,line,box,disc}=campWorkshopTools(g);
 const ink='#493b2b',cream='#fff0c8',ochre='#eba84a',sea='#417b7b';
 g.lineCap='round';g.lineJoin='round';
 if(id==='yard'){
  line(20,5,20,29,ink,2.4);
  poly([20,4,30,7,20,10],ochre,ink,1.8);
  poly([17,9,17,24,4,24],cream,ink,2);
  poly([23,12,23,24,35,24],sea,ink,2);
  poly([3,27,37,27,30,34,10,34],ochre,ink,2);
  for(const x of [13,20,27])disc(x,30.5,1.15,ink,null);
 }else if(id==='beacon'){
  poly([14,14,26,14,30,35,10,35],cream,ink,2);
  poly([13.5,18,26.5,18,28,25,12,25],'#b95842',ink,1.5);
  box(14,8,12,7,'#ffd965',ink,1,2);
  poly([11,8,20,2,29,8],'#bc5d43',ink,2);
  for(const x of [5,29])line(x,11,x+6,10,ochre,2.1);
  line(11,15,29,15,ink,2.8);box(18,29,4,6,sea,ink,1,1.6);
 }else{
  box(7,15,26,19,cream,ink,1,2.3);box(11,22,9,7,'#855539',ink,1,1.6);
  box(23,21,6,13,sea,ink,1,2);
  poly([8,6,32,6,37,16,3,16],sea,ink,2);
  for(let i=0;i<5;i++){
   const x=3+i*6.8;box(x,14,6.8,5.5,i%2?cream:ochre,ink,2,1.4);
   if(i%2)poly([8+4.8*i,7,8+4.8*(i+1),7,x+6.6,14,x,14],cream,null);
  }
 }
}
function harbourBenefit(control,id,lv,step,showRoutes){
 const lighthouse=id==='beacon',yard=id==='yard',amount=HARBOUR_SITES[id].benefit;
 const button=control('siteBenefit','site-benefit sea-perk',null,()=>showRoutes(true,lighthouse?step:undefined));
 const icon=campNode('span',undefined,'camp-route-icon route-harbour');
 const text=campNode('span',undefined,'site-perk-label');
 const title=lighthouse?voyageName(step):yard?gameText('Длина рейса','Voyage length'):gameText('Детали за рейс','Voyage parts');
 const sub=lighthouse?(lv===step?gameText('Все пути открыты','All routes open'):gameText('Новый маршрут','New route')):
  yard?gameText('Меньше стадий','Fewer stages'):gameText('Бонус к добыче','Extra cargo');
 text.appendChild(campNode('strong',title));text.appendChild(campNode('small',sub));
 const numbers=campNode('span',undefined,'site-perk-values');
 const value=n=>lighthouse?(n+1)+'/4':yard?(n?'−':'')+n*amount:(n?'+':'')+(n*amount)+'%';
 if(lv!==step)numbers.appendChild(campNode('span',value(lv)+' →'));
 numbers.appendChild(campNode('b',value(step)));button.appendChild(icon);button.appendChild(text);button.appendChild(numbers);
 button.title=gameText('К рейсам','View voyages');
 return button;
}
function renderHarbourStrip(view,state,control,showRoutes,redraw){
 const h=campProfile.harbour,v=h.voyage,phase=voyagePhase(h),total=campDevelopment(campProfile);
 const strip=campNode('div',undefined,'port-strip');view.appendChild(strip);
 const button=control('siteVoyages','port-jump',null,()=>showRoutes(!state.routes));
 const symbol=campNode('span',undefined,'camp-route-icon route-'+(state.routes?'buildings':'harbour'));
 button.appendChild(symbol);
 const title=state.routes?gameText('Постройки','Buildings'):phase==='ready'?gameText('Корабль вернулся','Ship returned'):
  phase==='sailing'?voyageName(v.route):gameText('Морские рейсы','Sea voyages');
 button.appendChild(campNode('span',title));
 if(!state.routes&&v){
  button.appendChild(campNode('b',phase==='ready'?gameText('Сундук','Chest'):v.progress+'/'+voyageOffer(h,v.route).goal));
 }
 if(!state.routes&&phase==='ready')button.classList.add('has-cargo');
 strip.appendChild(button);
 const sky=control('siteHarbourSky','port-light',null,()=>{
  const next=(campProfile.sky+1)%(Math.min(2,Math.floor(total/3))+1);
  if(setCampSky(next)){state.animation=null;menuScenePainted=false;}
  refreshCampMenu();document.getElementById('siteHarbourSky')?.focus({preventScroll:true});
 });
 sky.disabled=total<3||campReadOnly||campSaveError;
 sky.appendChild(builderSkyIcon(campProfile.sky));sky.appendChild(campNode('span',total+'/24'));
 sky.setAttribute('aria-label',gameText('Смена времени суток','Change lighting')+' · '+gameText(...CAMP_SKIES[campProfile.sky])+' · '+total+'/24');
 strip.appendChild(sky);
}
function drawSeaDestination(g,route){
 const {disc,poly,line,box}=campWorkshopTools(g);
 g.lineCap=g.lineJoin='round';g.save();g.scale(2,2);
 const sky=['#f7d893','#ffc09a','#9ecddc','#393e69'][route];
 const water=['#75b3ab','#4a989f','#588eae','#527595'][route];
 disc(30,27,25,sky,'#735331',2);
 g.save();g.clip();
 disc(41,15,6.5,'#fff2b0',null);
 if(route===3)disc(38,13,6,'#393e69',null);
 box(2,30,56,24,water,null,0);
 for(const [x,y,w] of [[4,37,10],[24,44,13],[37,39,12],[12,47,7],[20,35,5]])line(x,y,x+w,y,'#d7f0d7',1.8);
 if(route===0){
  poly([8,34,17,29,28,27,41,31,49,35],'#f6cf84','#695338',1.7);
  line(23,29,28,14,'#885833',3);
  for(const [x,y] of [[12,18],[18,10],[36,9],[43,19],[32,24]])
   poly([28,15,(28+x)/2,Math.min(12,y-3),x,y],'#557855','#405441',1.8);
 }else if(route===1){
  poly([4,31,15,19,25,30,38,25,54,33],'#85695e','#60514c',1.5);
  for(const [x,y,u,w] of [[29,36,29,14],[29,27,20,22],[20,22,20,15],[29,32,39,25],[39,25,39,18],[39,23,45,20]]){
   line(x,y,u,w,'#803e32',5.3);line(x,y,u,w,'#fb8256',2.4);
  }
 }else if(route===2){
  poly([3,32,17,12,24,23,32,7,45,27,53,18,60,32],'#48677c','#405469',1.7);
  poly([24,23,32,7,41,21,34,18,32,23,29,19],'#f4fcff',null);
  poly([4,33,16,24,24,35,13,39],'#f1ffff','#759baa',1.6);
 }else{
  poly([7,34,22,28,42,30,53,36],'#93806d','#59453b',1.6);
  poly([12,16,23,21,29,9,36,21,46,16,41,32,17,32],'#f6c451','#714429',2.1);
  poly([26,24,29,20,33,24,29,28],'#bd5e42','#8a4929',1.4);
 }
 g.restore();g.restore();
}
function seaRewardIcon(item){
 const image=campNode('canvas');image.width=image.height=88;image.setAttribute('aria-hidden','true');
 drawWardrobeIcon(image.getContext('2d'),item.slot,item.id,44,44,78);
 return image;
}
function stageLabel(n){
 const unit=n===1?'стадия':n>=2&&n<=4?'стадии':'стадий';
 return gameText(n+' '+unit,n+' stages');
}
function renderSeaRoutes(tools,state,control,redraw,select,showRoutes){
 const h=campProfile.harbour,trip=h.voyage,phase=voyagePhase(h),receipt=state.receipt;
 const route=trip?.route??state.route,offer=voyageOffer(h,route),item=voyageItem(route);
 const first=receipt?receipt.first:!h.claimed.includes(route);
 const heading=campNode('div',undefined,'sea-routes');tools.appendChild(heading);
 for(let i=0;i<SEA_ROUTES.length;i++){
  const locked=i>h.levels.beacon,done=h.claimed.includes(i);
  const b=control('voyage-'+i,'sea-route',i===route,()=>{
   if(trip||i===state.route&&!receipt)return;
   state.route=i;state.receipt=null;redraw('voyage-'+i);
  });
  const img=campNode('canvas');img.width=120;img.height=108;img.setAttribute('aria-hidden','true');drawSeaDestination(img.getContext('2d'),i);
  b.appendChild(img);b.disabled=!!trip;
  b.appendChild(campNode('span',gameText(...[['Бухта','Bay'],['Рифы','Reefs'],['Фьорд','Fjord'],['Корона','Crown']][i])));
  if(locked||done)b.appendChild(campNode('i',locked?['','I','II','III'][i]:'✓',locked?'sea-locked':'sea-earned'));
  b.setAttribute('aria-label',voyageName(i)+(locked?' · '+gameText('Маяк ','Lighthouse ')+i:done?gameText(' · Получено',' · Claimed'):''));
  heading.appendChild(b);
 }
 const ticket=campNode('div',undefined,'sea-ticket');ticket.setAttribute('aria-live','polite');tools.appendChild(ticket);
 const line=campNode('div',undefined,'sea-line');ticket.appendChild(line);
 const title=receipt?gameText('Груз получен','Cargo received'):voyageName(route);
 line.appendChild(campNode('strong',title));
 line.appendChild(createPartsBadge(receipt?receipt.amount:offer.parts,true));
 const goal=trip?trip.progress+'/'+offer.goal:stageLabel(offer.goal);
 if(!receipt){
  const progress=campNode('div',undefined,'sea-progress');
  if(trip){
   const meter=campNode('progress');meter.value=trip.progress;meter.max=offer.goal;meter.setAttribute('aria-label',voyageName(route));progress.appendChild(meter);
   progress.appendChild(campNode('span',gameText('Пройдено стадий ','Stages cleared ')+goal));
  }else progress.appendChild(campNode('span',goal+gameText(' · за один или несколько забегов',' · across one or more runs')));
  ticket.appendChild(progress);
 }
 if(item&&(!receipt||first)){
  const row=campNode('div',undefined,'sea-loot');row.appendChild(seaRewardIcon(item));
  row.appendChild(campNode('span',(first?'':'✓ ')+wardrobeName(item)));ticket.appendChild(row);
 }else if(receipt){
  ticket.appendChild(campNode('small',gameText('Детали доставлены в лагерь','Parts delivered to camp')));
 }
 let text,action;
 if(receipt){
  text=item&&first?gameText('Примерить','Try on'):gameText('Новый рейс','New voyage');
  action=item&&first?()=>openCampPanel('campShop',route):()=>showRoutes(true,route);
 }else if(!offer.open){
  text=gameText('Улучшить маяк','Upgrade lighthouse')+' · '+['','I','II','III'][route];
  action=()=>select('beacon');
 }else if(phase==='ready'){
  text=gameText('Забрать сундук','Collect chest');
  action=()=>{
   const reward=collectVoyage(trip);
   if(reward){state.receipt=reward;state.route=reward.route;state.lockUntil=performance.now()+400;SFX.chest?.();}
   refreshCampMenu();document.getElementById('voyageAction')?.focus({preventScroll:true});
  };
 }else if(trip){
  text=gameText('Вернуться в лагерь','Back to camp');action=closeCampPanel;
 }else{
  text=gameText('Отправить корабль','Set sail');
  action=()=>{
   if(dispatchVoyage(route)){
    state.departedAt=state.time;state.lockUntil=performance.now()+400;SFX.build?.();
   }
   refreshCampMenu();document.getElementById('voyageAction')?.focus({preventScroll:true});
  };
 }
 const b=control('voyageAction','site-buy',null,()=>{
  if(performance.now()>=state.lockUntil)action();
 });
 b.textContent=text;b.disabled=(!trip&&offer.open&&!receipt||phase==='ready')&&(campReadOnly||campSaveError);
 if(trip&&phase==='sailing')b.classList.add('at-sea');
 if(receipt&&route>0){
  const row=campNode('div',undefined,'sea-actions');
  const go=control('fishHere','site-buy',null,()=>{
   if(performance.now()<state.lockUntil)return;
   beginCampBuilder('fishing');campBuilder.angling.route=route;
   renderCampPanel();resetCampScroll();document.getElementById('fishCast')?.focus({preventScroll:true});
  });
  go.textContent=gameText('Рыбалка','Fishing');row.appendChild(b);row.appendChild(go);ticket.appendChild(row);
 }else ticket.appendChild(b);
}
