"use strict";
let campBuilder=null;
function campBuildingAt(x,y){
 if(typeof campProfile!=='undefined'){
  if(campProfile.buildings?.armoury&&x>=280&&x<=330&&y>=326&&y<=415)return 'armoury';
  if(campProfile.buildings?.forge&&x>=794&&x<=865&&y>=316&&y<=406)return 'forge';
 }
 if(x>=284&&x<=616&&y>=18&&y<=332)return 'keep';
 if(x>=102&&x<284&&y>=75&&y<=383)return 'armoury';
 if(x>616&&x<=839&&y>=74&&y<=398)return 'forge';
 return null;
}
function campBuilderVisible(){return !!campBuilder&&campPanelActive&&campActiveSection==='campBuildings';}
function beginCampBuilder(id){
 if(id==='kennel'||id?.kennelPet){
  campBuilder={id:'keep',school:newKennelView(id.kennelPet),time:0,last:-Infinity,lockUntil:0,canvas:null};
  return;
 }
 if(id==='fishing'){
  campBuilder={id:'keep',angling:newFishingGame(),time:0,last:-Infinity,lockUntil:0,canvas:null};
  return;
 }
 const port=id==='harbour'||Object.hasOwn(HARBOUR_SITES,id);
 const sites=port?HARBOUR_SITES:CAMP_BUILDINGS;
 const levels=port?campProfile.harbour.levels:campProfile.buildings;
 const sailing=port&&id==='harbour'&&!!campProfile.harbour.voyage;
 if(!Object.hasOwn(sites,id)){
  const order=port?['yard','beacon','market']:['keep','armoury','forge'];
  id=order.find(k=>sites[k].costs[levels[k]]<=campProfile.parts)||order.find(k=>levels[k]<3)||order[0];
 }
 campBuilder={id,port,routes:sailing,route:campProfile.harbour.voyage?.route??campProfile.harbour.levels.beacon,
  preview:false,canvas:null,animation:null,last:-Infinity,time:0,lockUntil:0};
}
function endCampBuilder(){campBuilder=null;menuScenePainted=false;}
function drawBuildingIcon(g,id){
 g.save();g.scale(2,2);g.strokeStyle='#493622';g.lineWidth=2;g.lineJoin='round';g.lineCap='round';
 if(typeof HARBOUR_SITES!=='undefined'&&Object.hasOwn(HARBOUR_SITES,id))drawHarbourIcon(g,id);
 else if(id==='keep'){
  g.fillStyle='#c9a270';g.fillRect(6,15,28,18);g.strokeRect(6,15,28,18);
  for(const x of [3,26])spoly(g,[[x,32],[x,9],[x+3,9],[x+3,13],[x+8,13],[x+8,9],[x+11,9],[x+11,32]],'#e3c18c');
  g.beginPath();g.moveTo(16,33);g.lineTo(16,26);g.arc(20,26,4,Math.PI,0);g.lineTo(24,33);g.fillStyle='#76533c';g.fill();g.stroke();
  sline(g,19,6,19,15);spoly(g,[[19,4],[30,5],[27,8],[30,10],[19,10]],'#c96840');
 }else if(id==='armoury'){
  spoly(g,[[6,26],[6,9],[20,5],[34,9],[34,26],[20,36]],'#467575');
  spoly(g,[[11,15],[20,10],[29,15],[29,20],[20,15],[11,20]],'#ffdd94');
  spoly(g,[[11,24],[20,19],[29,24],[29,29],[20,24],[11,29]],'#edbe62');
 }else{
  spoly(g,[[4,17],[29,17],[37,20],[31,24],[25,24],[25,29],[30,33],[8,33],[13,28],[13,24],[6,23]],'#778387');
  spoly(g,[[16,15],[12,9],[18,11],[22,3],[25,11],[29,8],[26,15]],'#e89138');
  g.strokeStyle='#fff0c1';sline(g,8,20,26,20);
 }
 g.restore();
}
function builderSkyIcon(sky){
 const icon=campNode('canvas');icon.width=icon.height=48;icon.setAttribute('aria-hidden','true');
 const g=icon.getContext('2d');g.scale(2,2);g.lineWidth=1.7;g.strokeStyle='#624b30';g.lineCap='round';
 if(sky===2){
  g.beginPath();g.arc(12,12,9,-.85,3.8);g.quadraticCurveTo(8,19,18,5);g.closePath();g.fillStyle='#7fa0bd';g.fill();g.stroke();
  g.fillStyle='#bd8533';g.fillRect(8,5,3,3);
 }else{
  g.save();if(sky){sline(g,2,17,22,17);sline(g,7,21,17,21);g.beginPath();g.rect(0,0,24,17);g.clip();g.translate(0,4);}
  g.beginPath();g.arc(12,12,5.5,0,7);g.fillStyle=sky?'#e9844a':'#f6c454';g.fill();g.stroke();
  for(let i=0;i<8;i++){const a=i*.7854;sline(g,12+8*Math.cos(a),12+8*Math.sin(a),12+10.5*Math.cos(a),12+10.5*Math.sin(a));}
  g.restore();
 }
 return icon;
}
function builderReducedMotion(){return (typeof menuMotionQuery!=='undefined'&&menuMotionQuery?.matches)||visualFX('lowFX');}
function buildingBenefitRow(control,id,level,step){
 const shop=id==='forge',range=id==='armoury';
 const current=campBuildingBenefit(id,level),next=campBuildingBenefit(id,step);
 const button=control('siteBenefit','site-benefit',null,()=>{
  if(range){
   // The first paid range tier is untimed practice. Start on a qualifying mode.
   rangeSession=newRangeSession(economyRangeTier()===2?'practice':'rhythm');
   openCampPanel('campEquipment','range');
  }else if(shop)openCampPanel('campShop');
  else openCampPanel('campGoals','contracts');
 });
 const icon=campNode('span',undefined,'camp-route-icon route-'+(range?'workshop':shop?'shop':'journal'));
 icon.setAttribute('aria-hidden','true');button.appendChild(icon);
 const text=campNode('span',undefined,'site-perk-label');
 const title=shop?gameText('Скидка в магазине','Shop discount'):range?gameText('Тир · ','Range · ')+ARMOURY_HITS+gameText(' попаданий',' hits'):gameText('За контракт','Per contract');
 const sub=shop?gameText('Герой и питомцы','Hero and pets'):range?
  (rangeBounty().claimed?gameText('На сегодня выполнено','Done for today'):gameText('За раунд · раз в день','In one round · daily')):
  gameText('В обычных забегах','In normal runs');
 text.appendChild(campNode('strong',title));text.appendChild(campNode('small',sub));button.appendChild(text);
 const values=campNode('span',undefined,'site-perk-values');
 const value=n=>shop?(n?'−':'')+n+'%':(n?'+':'')+n;
 if(current!==next)values.appendChild(campNode('span',value(current)+' →'));
 if(shop)values.appendChild(campNode('b',value(next)));
 else values.appendChild(createPartsBadge(next,true));
 button.appendChild(values);
 const target=shop?gameText('В магазин','Open shop'):range?gameText('В тир','Open range'):gameText('К контрактам','Open contracts');
 button.title=target;
 const describe=n=>shop?n+'%':partsLabel(n);
 const summary=current===next?describe(current):describe(current)+' → '+describe(next);
 button.setAttribute('aria-label',[title,sub,summary,target].join('. '));
 return button;
}
function renderCampBuilder(content){
 const state=campBuilder,id=state.id,port=state.port;
 const sites=port?HARBOUR_SITES:CAMP_BUILDINGS,levels=port?campProfile.harbour.levels:campProfile.buildings;
 const building=sites[id],total=campDevelopment(campProfile),lv=levels[id],cost=building.costs[lv],max=lv===building.costs.length;
 const parent=campNode('div',undefined,'site-plan');content.appendChild(parent);
 if(port)parent.classList.add('port-plan');
 const redraw=focus=>{renderCampPanel();document.getElementById(focus)?.focus({preventScroll:true});};
 const control=(name,cls,pressed,action)=>{
  const b=campNode('button',undefined,cls);b.id=name;b.type='button';
  if(pressed!==null)b.setAttribute('aria-pressed',String(pressed));
  b.onclick=()=>{
   if(!campBuilderVisible()||campBuilder!==state||Playables.blocked||document.getElementById(name)!==b||b.disabled)return;
   action();
  };
  return b;
 };
 const select=k=>{
  if(k===state.id&&!state.routes)return;
  state.id=k;state.preview=false;state.animation=null;state.routes=false;state.receipt=null;redraw('site-'+k);
 };
 const showRoutes=(active,route)=>{
  state.routes=active;state.preview=false;state.animation=null;state.receipt=null;
  const trip=campProfile.harbour.voyage;
  state.route=trip?.route??route??state.route;
  redraw(active?(trip?'voyageAction':'voyage-'+state.route):'site-'+state.id);
 };
 renderDistricts(state,control);
 if(state.school){renderKennelPanel(parent,state,control,redraw);return;}
 if(state.angling){renderFishingPanel(parent,state,control,redraw);return;}
 const view=campNode('div',undefined,'site-view');parent.appendChild(view);
 const image=campNode('canvas');image.width=900;image.height=620;image.id='siteScene';state.canvas=image;
 image.setAttribute('aria-hidden','true');view.appendChild(image);
 image.onclick=e=>{
  if(!campBuilderVisible()||state.canvas!==image||Playables.blocked)return;
  const p=menuPoint(e,image.getBoundingClientRect()),key=port?harbourSiteAt(p.x,p.y):campBuildingAt(p.x,p.y);
  if(key==='fishing'){
   beginCampBuilder('fishing');campBuilder.angling.route=campProfile.harbour.claimed.at(-1)??0;
   redraw('fishCast');resetCampScroll();return;
  }
  if(key==='voyage'){showRoutes(true);return;}
  if(key)select(key);
 };
 if(port)renderHarbourStrip(view,state,control,showRoutes,redraw);
 else{
 const strip=campNode('div',undefined,'site-skies');view.appendChild(strip);
 const count=campNode('span',total+'/24','site-total');count.setAttribute('aria-label',gameText('Улучшения ','Upgrades ')+total+'/24');strip.appendChild(count);
 CAMP_SKIES.forEach((names,i)=>{
  const locked=i*3>total,label=gameText(...names);
  const b=control('siteSky-'+i,'site-sky',i===campProfile.sky,()=>{
   if(i===campProfile.sky)return;
   if(setCampSky(i)){state.animation=null;menuScenePainted=false;}
   refreshCampMenu();document.getElementById('siteSky-'+i)?.focus({preventScroll:true});
  });
  b.disabled=locked||campReadOnly||campSaveError;
  b.title=label+(locked?gameText(' · нужно улучшений ',' · upgrades needed ')+i*3:'');
  b.setAttribute('aria-label',b.title);b.appendChild(builderSkyIcon(i));b.appendChild(campNode('span',label));
  if(locked)b.appendChild(campNode('small',String(i*3),'site-lock'));
  strip.appendChild(b);
 });
 }
 const tools=campNode('div',undefined,'site-tools');parent.appendChild(tools);
 if(port&&state.routes){
  renderSeaRoutes(tools,state,control,redraw,select,showRoutes);
  state.last=-Infinity;tickCampBuilder(performance.now(),true);return;
 }
 const options=campNode('div',undefined,'site-options');tools.appendChild(options);
 options.setAttribute('role','group');options.setAttribute('aria-label',gameText('Выбери постройку','Select a building'));
 for(const [key,def] of Object.entries(sites)){
  const b=control('site-'+key,'site-choice',key===id,()=>select(key));
  const icon=campNode('canvas');icon.width=icon.height=80;icon.setAttribute('aria-hidden','true');
  drawBuildingIcon(icon.getContext('2d'),key);b.appendChild(icon);b.appendChild(campNode('strong',gameText(...def.name)));
  const meter=campNode('span',undefined,'site-tiers');
  for(let i=0;i<3;i++)meter.appendChild(campNode('i',undefined,i<levels[key]?'built':''));
  b.appendChild(meter);b.setAttribute('aria-label',gameText(...def.name)+' · '+levels[key]+'/3');options.appendChild(b);
 }
 const order=campNode('div',undefined,'site-order');tools.appendChild(order);
 const info=campNode('div',undefined,'site-info');info.setAttribute('aria-live','polite');order.appendChild(info);
 const step=lv+(max?0:1),name=gameText(...building.tiers[step]);
 info.appendChild(campNode('small',max?gameText('Высший уровень','Max level'):gameText('Уровень ','Level ')+lv+' → '+step));
 info.appendChild(campNode('strong',name));
 const perk=port?harbourBenefit(control,id,lv,step,showRoutes):buildingBenefitRow(control,id,lv,step);
 if(!max){
  const compare=campNode('div',undefined,'site-compare');compare.setAttribute('role','group');
  for(const [key,preview,label] of [['siteNow',false,gameText('Сейчас','Now')],['siteCompare',true,gameText('После','After')]]){
   const tab=control(key,'site-toggle',preview===state.preview,()=>{
    if(state.preview===preview)return;
    state.preview=preview;state.animation=null;redraw(key);
   });
   tab.textContent=label;compare.appendChild(tab);
  }
  compare.setAttribute('aria-label',gameText('Сравнить до и после','Compare before and after'));
  order.appendChild(compare);
  order.appendChild(perk);
  if(state.preview)view.appendChild(campNode('span',gameText('После улучшения','After upgrade'),'site-ghost'));
  const insufficient=campProfile.parts<cost;
  const buy=control('siteBuy','site-buy',null,()=>{
   const now=performance.now();if(now<state.lockUntil)return;
   const before=document.createElement('canvas');before.width=900;before.height=620;
   if(!builderReducedMotion())paintBuildingView(before.getContext('2d'),state,false);
   if(!buyCampBuilding(id,lv)){refreshCampMenu();return;}
   if(id==='beacon')state.route=lv+1;
   state.lockUntil=now+880;state.preview=false;menuScenePainted=false;
   state.animation={before,start:now,level:lv+1,id,title:name,unlocked:total+1};
   if(typeof SFX!=='undefined')SFX.build?.();
   refreshCampMenu();document.getElementById('site-'+id)?.focus({preventScroll:true});
  });
  buy.disabled=insufficient||campReadOnly||campSaveError;
  buy.appendChild(campNode('span',insufficient?gameText('Не хватает','Need more'):lv?gameText('Улучшить','Upgrade'):gameText('Построить','Build')));
  buy.appendChild(createPartsBadge(insufficient?cost-campProfile.parts:cost));order.appendChild(buy);
  if(insufficient)info.firstChild.textContent+=' · '+gameText('Цена ','Cost ')+cost;
 }else{
  order.appendChild(campNode('span','✓ III','site-complete'));
  order.appendChild(perk);
  const done=control('siteDone','site-buy',null,port?()=>showRoutes(true):closeCampPanel);
  done.textContent=port?gameText('К рейсам','Voyages'):gameText('В лагерь','Return to camp');order.appendChild(done);
 }
 state.last=-Infinity;tickCampBuilder(performance.now(),true);
}
function paintBuildingView(g,state,preview){
 const {time,id,port}=state;
 if(port){
  const h=campProfile.harbour,shown=preview?upgradeHarbour(h,id):h;
  const sketch=g.vackyStableSketch;g.vackyStableSketch=true;
  g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,900,620);
  g.lineJoin=g.lineCap='round';
  const trip=shown.voyage;
  const sailed=trip?trip.progress/voyageOffer(shown,trip.route).goal:0;
  const launch=state.departedAt===undefined||builderReducedMotion()?1:Math.min(1,(time-state.departedAt)/1.65);
  const distance=(.62+.38*sailed)*launch*launch*(3-2*launch);
  drawHarbourScene(g,shown.levels,campProfile.sky,time,voyagePhase(shown),distance);
  g.restore();g.vackyStableSketch=sketch;
 }else{
  const levels=campProfile.buildings;
  const site=preview?{...campProfile,buildings:{...levels,[id]:levels[id]+1}}:campProfile;
  paintArenaCamp(g,900,620,time,site);
 }
}
function tickCampBuilder(now,force=false){
 const state=campBuilder;
 if(!state?.canvas||!campBuilderVisible()||Playables.blocked)return;
 if(state.school){tickKennel(state,now,force);return;}
 if(state.angling){tickFishing(state,now,force);return;}
 const reduced=builderReducedMotion(),a=state.animation;
 // A save can block the forced first paint. Even a still scene needs that frame on resume.
 if(!force&&Number.isFinite(state.last)&&((reduced&&!a)||now-state.last<(a?32:55)))return;
 if(Number.isFinite(state.last)&&!reduced)state.time+=Math.min(.1,Math.max(0,now-state.last)/1000);
 state.last=now;
 const g=state.canvas.getContext('2d');
 paintBuildingView(g,state,state.preview);
 if(!a)return;
 const age=Math.max(0,now-a.start);
 if(age>=1900){state.animation=null;return;}
 const x=(state.port?HARBOUR_SITES:CAMP_BUILDINGS)[a.id].x,u=Math.min(1,age/800);
 g.save();g.lineCap='round';
 if(!reduced&&u<1){
  const y=585-585*(1-(1-u)**2);
  g.save();g.beginPath();g.rect(0,0,900,y);g.clip();g.clearRect(0,0,900,620);g.drawImage(a.before,0,0);g.restore();
  const light=g.createLinearGradient(0,y-18,0,y+48);
  light.addColorStop(0,'#ffec8c00');light.addColorStop(.24,'#fff2abce');light.addColorStop(1,'#ffde7200');
  g.fillStyle=light;g.fillRect(x-154,y-18,308,66);
  for(let i=0;i<22;i++){
   const k=(i*.382+u)%1,px=x+Math.sin(i*53)*125,py=y+65*k;
   g.globalAlpha=1-k;g.fillStyle=i%2?'#e7aa3c':'#fff4bf';g.fillRect(px,py,6,6);
  }
 }
 if(u>.4||reduced){
  g.globalAlpha=reduced?1:Math.min(1,(age-320)/140,(1900-age)/320);
  const total=a.unlocked;
  const full=state.port?harbourBuilt(campProfile.harbour)===9:campBuilt(campProfile.buildings)===9;
  const label=total===24?gameText('Все постройки улучшены','All buildings upgraded'):
   full?(state.port?gameText('Гавань полностью улучшена','Harbour fully upgraded'):gameText('Лагерь полностью улучшен','Camp fully upgraded')):
   total===3||total===6?gameText('Открыто','Unlocked')+' · '+gameText(...CAMP_SKIES[total/3]):a.title+'  ✓';
  g.font='800 31px system-ui';g.textAlign='center';g.textBaseline='middle';
  const w=Math.min(810,g.measureText(label).width+62);
  g.beginPath();g.roundRect(450-w/2,519,w,65,21);g.fillStyle='#334d3cf5';g.fill();g.strokeStyle='#f6d681';g.lineWidth=3;g.stroke();
  g.fillStyle='#fff6d8';g.fillText(label,450,551,w-24);
 }
 g.restore();
}
