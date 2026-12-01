"use strict";
const RANGE_DURATION=20000;
const RANGE_LANES=[[352,110],[451,72],[253,126],[406,131],[277,67],[459,110],[342,80],[237,99]];
const RANGE_DUEL_SIDES=[1,0,1,1,0,0,1,0];
const RANGE_DRILLS=[
  ['Всплывающие мишени','Pop-up targets'],
  ['Подвижные мишени','Moving targets'],
  ['Бей по звезде','Hit the star']
];
let rangeSession=null,rangeBoard=null;

function refreshRangeDock(){
  const label=document.getElementById('campWorkshopLabel');
  const balance=document.getElementById('campDockBalance');
  if(label)label.textContent=gameText('Мастерская','Workshop');
  if(balance){
    balance.replaceChildren();
    balance.appendChild(createPartsBadge(economyCampBalance()));
  }
}

function leaveCampRange(){
  rangeBoard?.observer?.disconnect();
  rangeSession=null;
  rangeBoard=null;
}

function pauseCampRangeClock(){if(rangeSession)rangeSession.last=null;}
document.addEventListener('visibilitychange',pauseCampRangeClock);

function newRangeSession(){
  return {playing:false,finished:false,elapsed:0,hits:0,shots:0,points:0,streak:0,
    last:null,lastPaint:-Infinity,lastShot:-Infinity,impact:null,aim:352,aimY:110,showAim:false};
}

function rangeDrill(s){
  return s.playing?(s.elapsed<6500?0:s.elapsed<13000?1:2):0;
}
function rangeTargets(s){
  const drill=rangeDrill(s),r=rangeBoard?.radius||32;
  if(drill===2){
    // Separate lanes stay at least two fingertip diameters apart on a phone.
    const beat=Math.sin((s.elapsed-13000)/800);
    const lanes=[{x:255+beat*10,y:107-beat*19,r},{x:437-beat*10,y:100+beat*19,r}];
    const gold=RANGE_DUEL_SIDES[s.hits%RANGE_DUEL_SIDES.length];
    return {drill,live:lanes[gold],decoy:lanes[1-gold]};
  }
  if(drill===1){
    const t=(s.elapsed-6500)/800+s.hits*1.6;
    return {drill,live:{x:350+Math.sin(t)*100,y:99+Math.sin(t*.8)*28,r}};
  }
  const [x,y]=RANGE_LANES[s.hits%RANGE_LANES.length];
  return {drill,live:{x,y,r}};
}

function paintTarget(g,x,y,r,kind='normal'){
  g.save();
  g.strokeStyle='#5c4333';g.lineWidth=3;
  scircle(g,x,y+2,r,'#a16e42');
  scircle(g,x,y,r,'#f0d2a0');
  g.lineWidth=1.5;g.strokeStyle='#a76c49';
  if(kind==='decoy'){
    scircle(g,x,y,r*.78,'#79867a');scircle(g,x,y,r*.55,'#b3b9a5');
    g.strokeStyle='#46534e';g.lineWidth=r*.13;
    sline(g,x-r*.24,y-r*.24,x+r*.24,y+r*.24);sline(g,x+r*.24,y-r*.24,x-r*.24,y+r*.24);
  }else if(kind==='gold'){
    scircle(g,x,y,r*.80,'#8c672d');scircle(g,x,y,r*.68,'#edc16a');
    g.strokeStyle='#644c35';g.lineWidth=1.6;g.fillStyle='#71502f';g.beginPath();
    for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=r*(i%2?.21:.44);
      if(!i)g.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d);else g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}
    g.closePath();g.fill();g.stroke();
  }else{
    scircle(g,x,y,r*.78,'#bb5e3b');scircle(g,x,y,r*.54,'#fbdfab');scircle(g,x,y,r*.30,'#bb5e3b');
  }
  g.restore();
}

function drawCampRangeStand(g,x,y,tier,time){
  g.save();g.translate(x,y);g.strokeStyle='#755a40';g.lineWidth=4;
  g.fillStyle='#75674f22';g.beginPath();g.ellipse(0,4,43,8,0,0,7);g.fill();
  for(const side of [-1,1])sline(g,side*26,-29,side*31,3);
  if(tier){
    sline(g,-37,-28,37,-28);
    const offset=tier===2?Math.sin(time*1.5)*13:0;
    sline(g,offset,-28,offset,-45);paintTarget(g,offset,-50,19);
    if(tier===2){g.fillStyle='#527971';g.fillRect(-30,-27,60,4);}
  }else{
    g.fillStyle='#ead7b2';g.fillRect(-33,-37,66,27);g.strokeRect(-33,-37,66,27);
    g.strokeStyle='#6b7767';g.lineWidth=2;
    for(const radius of [8,4])scircle(g,0,-24,radius);
    sline(g,-14,-24,-5,-24);sline(g,5,-24,14,-24);sline(g,0,-32,0,-37);
  }
  g.restore();
}

function makeRangeBackdrop(tier){
  const canvas=campNode('canvas');canvas.width=520;canvas.height=210;
  const g=canvas.getContext('2d');
  g.lineJoin='round';g.lineCap='round';g.vackyStableSketch=true;
  if(!tier){
    g.fillStyle='#2f504d';g.fillRect(0,0,520,210);
    g.strokeStyle='#45645e';g.lineWidth=1;g.beginPath();
    for(let x=0;x<=520;x+=20){g.moveTo(x,0);g.lineTo(x,210);}
    for(let y=0;y<=210;y+=20){g.moveTo(0,y);g.lineTo(520,y);}
    g.stroke();
    // Chalk front and side elevations of the target shown in the finished range.
    g.strokeStyle='#adc5ad';g.lineWidth=2;
    for(const [x,radius] of [[178,57],[361,14]]){
      sline(g,x-7,119,x-14,173);sline(g,x+7,119,x+15,173);
      sline(g,x-29,174,x+30,174);
      for(const scale of [1,.74,.47,.20]){
        g.beginPath();g.ellipse(x,83,radius*scale,54*scale,-.04,0,Math.PI*2);g.stroke();
      }
    }
    g.strokeStyle='#edd09a';g.lineWidth=1.4;
    sline(g,92,30,92,174);sline(g,86,34,98,27);sline(g,86,178,98,171);
    sline(g,114,190,242,190);sline(g,119,185,112,195);sline(g,244,185,237,195);
    g.setLineDash([4,5]);g.strokeStyle='#83a69c';
    sline(g,108,83,401,83);sline(g,178,12,178,168);sline(g,239,31,374,31);sline(g,226,135,380,135);
    return canvas;
  }
  const sky=g.createLinearGradient(0,0,0,196);
  sky.addColorStop(0,'#efdbc0');sky.addColorStop(1,'#fae9ca');g.fillStyle=sky;g.fillRect(0,0,520,210);
  g.fillStyle='#efd097';g.beginPath();g.arc(411,51,29,0,7);g.fill();
  g.strokeStyle='#b7b893';g.lineWidth=1.2;
  spoly(g,[[-5,130],[-5,100],[48,87],[88,99],[164,61],[220,86],[291,57],[347,83],[404,78],[462,49],[526,70],[526,155]],'#bfbea0');
  g.strokeStyle='#a9ae8d';
  spoly(g,[[-3,134],[-3,118],[71,101],[137,112],[209,91],[287,101],[366,82],[415,102],[526,75],[526,143]],'#afb291');
  g.fillStyle='#d5c095';g.fillRect(0,126,520,84);
  g.fillStyle='#e6d2a5';g.beginPath();g.moveTo(0,158);g.quadraticCurveTo(236,121,520,144);g.lineTo(520,210);g.lineTo(0,210);g.fill();
  g.strokeStyle='#ab9774';g.lineWidth=2;sline(g,-5,183,526,183);g.strokeStyle='#dcc69e';sline(g,-8,189,526,189);
  g.strokeStyle='#b29f79';g.lineWidth=1.4;
  for(const [x,y] of [[24,157],[144,166],[191,146],[303,173],[474,165]]){sline(g,x-3,y-3,x,y);sline(g,x,y,x+2,y-5);}
  if(tier===2){
    g.strokeStyle='#806c4f';g.lineWidth=5;sline(g,219,167,491,167);
    g.lineWidth=2;g.strokeStyle='#bea778';sline(g,219,166,491,166);
    for(const x of [221,489]){g.strokeStyle='#806c4f';sline(g,x,168,x,174);}
  }
  return canvas;
}

function renderCampRange(content){
  rangeBoard?.observer?.disconnect();
  if(!rangeSession)rangeSession=newRangeSession();
  const tier=economyRangeTier(),balance=economyCampBalance();
  const layout=campNode('div',undefined,'range-layout');
  const top=campNode('div',undefined,'range-heading');
  top.appendChild(campNode('strong',gameText('Оружейный тир','Shooting range')));
  const purse=campNode('span',undefined,'range-balance');
  purse.appendChild(campNode('span',gameText('Детали лагеря','Camp parts')));
  purse.appendChild(createPartsBadge(balance));top.appendChild(purse);
  layout.appendChild(top);content.appendChild(layout);

  if(tier===2&&campProfile.rangeBest<12){
    const prize=campNode('small',gameText('Компас стрелка · 12 попаданий за серию','Marksman compass · 12 hits in one round'),'camp-footnote');
    layout.appendChild(prize);
  }
  const button=campNode('button',undefined,'range-board');
  button.type='button';button.id='rangeBoard';button.disabled=tier===0;
  button.setAttribute('aria-label',tier?gameText('Выстрелить. Стрелки — прицел, пробел — выстрел','Shoot. Arrow keys to aim, Space to fire'):gameText('Чертёж тира','Shooting range blueprint'));
  const canvas=campNode('canvas');canvas.width=520;canvas.height=210;
  canvas.setAttribute('aria-hidden','true');button.appendChild(canvas);layout.appendChild(button);
  const controls=campNode('div',undefined,'range-controls');
  const status=campNode('p',undefined,'range-status');status.id='rangeStatus';
  controls.appendChild(status);layout.appendChild(controls);
  rangeBoard={button,canvas,status,radius:32,backdrop:makeRangeBackdrop(tier)};

  // Keep a fingertip-sized bullseye when the sketch fits a narrow screen.
  const sizeTarget=()=>{
    if(rangeBoard?.button!==button)return;
    const width=canvas.getBoundingClientRect().width;
    if(width>0)rangeBoard.radius=Math.max(29,Math.min(56,23*520/width));
    tickCampRange(performance.now(),true);
  };
  if(typeof ResizeObserver==='function'){
    rangeBoard.observer=new ResizeObserver(sizeTarget);rangeBoard.observer.observe(canvas);
  }
  let touch=null;
  button.onpointerdown=e=>{
    touch=e.isPrimary&&e.pointerType==='touch'?{x:e.clientX,y:e.clientY,time:performance.now(),frame:rangeBoard.frame}:null;
  };
  button.onpointercancel=()=>{touch=null;};
  button.onclick=e=>{
    if(rangeBoard?.button!==button)return;
    const r=canvas.getBoundingClientRect(),keyboard=!e||e.detail===0;
    const start=touch;touch=null;
    if(start&&!keyboard&&(performance.now()-start.time>650||Math.hypot(e.clientX-start.x,e.clientY-start.y)>14))return;
    const x=keyboard?rangeSession.aim:((start?.x??e.clientX)-r.left)*520/r.width;
    const y=keyboard?rangeSession.aimY:((start?.y??e.clientY)-r.top)*210/r.height;
    shootAtRange(x,y,start?.frame||rangeBoard.frame,keyboard);
  };
  if(tier<2){
    const cost=ECONOMY_PRICES.range[tier],buy=campNode('button',undefined,'range-action');
    buy.id='rangeBuild';buy.type='button';buy.disabled=balance<cost||campReadOnly;
    const label=tier?gameText('Открыть три рубежа','Unlock three drills'):gameText('Построить тир','Build range');
    buy.appendChild(campNode('span',label));buy.appendChild(createPartsBadge(cost));
    buy.onclick=()=>{
      if(document.getElementById(buy.id)!==buy||!campPanelActive)return;
      const ok=buyRangeTier(tier);refreshCampMenu();
      if(ok){menuScenePainted=false;document.getElementById('rangeBoard')?.focus({preventScroll:true});}
    };
    controls.appendChild(buy);
  }else{
    const start=campNode('button',undefined,'range-action');
    start.id='rangeStart';start.type='button';controls.appendChild(start);
    start.onclick=()=>{
      if(rangeBoard?.start!==start||Playables.blocked||rangeSession?.playing||!campPanelActive||campActiveSection!=='campWorkshop')return;
      rangeSession=newRangeSession();rangeSession.playing=true;rangeSession.last=performance.now();
      start.hidden=true;button.focus({preventScroll:true});tickCampRange(performance.now(),true);
    };
    start.hidden=rangeSession.playing;
    const clock=campNode('div',undefined,'range-clock');
    const remaining=campNode('strong');clock.appendChild(remaining);
    const meter=campNode('span',undefined,'range-meter');const fill=campNode('i');
    meter.appendChild(fill);clock.appendChild(meter);controls.appendChild(clock);
    meter.setAttribute('aria-hidden','true');clock.hidden=!rangeSession.playing;
    Object.assign(rangeBoard,{start,clock,remaining,fill});
  }
  sizeTarget();
}

function shootAtRange(x,y,frame,keyboard=false){
  const s=rangeSession,now=performance.now();
  if(!s||!rangeBoard||!campPanelActive||campActiveSection!=='campWorkshop'||!economyRangeTier()||Playables.blocked||document.hidden)return;
  tickCampRange(now);
  if(s.finished||now-s.lastShot<180||!Number.isFinite(x+y))return;
  // Judge a moving plate where it was drawn when touched. A held press cannot
  // leak into the next drill, another round or a replacement target.
  if(frame&&(frame.session!==s||frame.serial!==s.hits||frame.drill!==rangeDrill(s)))return;
  const targets=frame||rangeTargets(s),target=targets.live;
  const offset=Math.hypot(target.x-x,target.y-y),hit=offset<=target.r,center=hit&&offset<=target.r*.32;
  const wrong=!hit&&targets.decoy&&Math.hypot(targets.decoy.x-x,targets.decoy.y-y)<=targets.decoy.r;
  s.lastShot=now;s.shots++;s.streak=hit?s.streak+1:0;
  const multiplier=Math.min(3,1+Math.floor(s.streak/3)),gain=hit?(center?2:1)*multiplier:0;
  if(hit){s.hits++;s.points+=gain;}
  s.impact={x,y,hit,center,wrong,gain,multiplier};
  s.showAim=keyboard;s.aim=Math.max(0,Math.min(520,x));s.aimY=Math.max(0,Math.min(210,y));
  const w=campProfile.weapon;soundCue(w==='sniper'?'arrow':w==='basic'?'rifle':w,null,.7);
  tickCampRange(now,true);
}

function handleCampRangeKey(e){
  if(!rangeSession||document.activeElement!==rangeBoard?.button||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return false;
  e.preventDefault();rangeSession.showAim=true;
  const dx=e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0,dy=e.key==='ArrowUp'?-12:e.key==='ArrowDown'?12:0;
  rangeSession.aim=Math.max(195,Math.min(497,rangeSession.aim+dx));rangeSession.aimY=Math.max(44,Math.min(159,rangeSession.aimY+dy));
  tickCampRange(performance.now(),true);return true;
}

function paintRangePractice(g,s,tier,now){
  const targets=rangeTargets(s),age=now-s.lastShot;
  rangeBoard.frame={...targets,session:s,serial:s.hits};
  const paintPlate=(target,kind)=>{
    g.lineCap='round';g.lineWidth=4;g.strokeStyle='#786549';sline(g,target.x,target.y+12,target.x,tier===2?163:172);
    if(tier===2){g.lineWidth=2;scircle(g,target.x,163,4,'#aca78c');}
    else sline(g,target.x-11,173,target.x+11,173);
    paintTarget(g,target.x,target.y,target.r,kind);
  };
  if(targets.decoy)paintPlate(targets.decoy,'decoy');
  paintPlate(targets.live,targets.decoy?'gold':'normal');
  const weapon=campProfile.weapon,scale=1.76,hx=76,hy=169;
  const point=age<325&&s.impact?s.impact:s.showAim?{x:s.aim,y:s.aimY}:targets.live;
  const aim=Math.atan2(point.y-(hy-36*scale),Math.max(45,point.x-hx));
  drawHero(g,hx,hy,1,.24,{helm:1,jacket:1,gloves:1,boots:1,cape:1,gun:0,_w:weapon,_holdWeapon:true,_campStyle:campProfile.style},scale,aim,age<90?1:0,{yaw:.18,headYaw:.15});
  if(s.showAim){
    g.strokeStyle='#284e48';g.lineWidth=1.8;
    const x=s.aim,y=s.aimY;sline(g,x-10,y,x-4,y);sline(g,x+4,y,x+10,y);sline(g,x,y-10,x,y-4);sline(g,x,y+4,x,y+10);
  }
  if(!s.impact||age>=460)return;
  const impact=s.impact;
  if(age<125){
    const tip=gunMuzzlePoint(weapon,0),anchor=heroRestWeaponAnchor(weapon,0,1,aim,1);
    const forward=6.5+tip.x*1.3,perp=tip.y*1.3,cs=Math.cos(aim),sn=Math.sin(aim);
    const fromX=hx+(anchor[0]+cs*forward-sn*perp)*scale,fromY=hy+(anchor[1]+sn*forward+cs*perp)*scale;
    g.strokeStyle=weapon==='laser'?'#4ba2ad':'#a07b49';g.lineWidth=2;sline(g,fromX,fromY,impact.x,impact.y);
  }
  g.globalAlpha=Math.min(1,Math.max(0,(460-age)/190));
  if(age<200){
    g.strokeStyle=impact.hit?'#fff5c8':'#775d47';g.lineWidth=2.5;
    g.beginPath();g.arc(impact.x,impact.y,5+age/24,0,Math.PI*2);g.stroke();
  }
  const text=impact.hit?'+'+impact.gain:impact.wrong?gameText('Нужна ★','Aim for ★'):'×';
  const x=Math.max(42,Math.min(477,impact.x)),y=Math.max(30,impact.y-17-Math.min(11,age/22));
  g.font='900 20px system-ui';g.textAlign='center';g.strokeStyle='#fff4d8';g.lineWidth=4;g.strokeText(text,x,y);
  g.fillStyle=impact.center?'#8b4f23':impact.hit?'#37564c':'#814d36';g.fillText(text,x,y);
}

function rangeStatus(s,tier){
  if(!tier)return gameText('2 детали за стадию · 8 за рюкзак босса','2 parts per wave · 8 per boss pack');
  if(s.finished){
    return gameText('Очки ','Score ')+s.points+' · '+gameText('попадания ','hits ')+s.hits+'/'+s.shots+' · '+gameText('рекорд ','best ')+(campProfile.rangeScoreBest||0)+(s.compassUnlocked?gameText(' · Открыт компас стрелка!',' · Marksman compass unlocked!'):'');
  }
  if(s.playing)return gameText(...RANGE_DRILLS[rangeDrill(s)])+' · '+s.points+gameText(' очк.',' pts')+(s.streak>=3?' · ×'+Math.min(3,1+Math.floor(s.streak/3)):'');
  if(s.shots)return gameText('Разминка · попадания ','Practice · hits ')+s.hits+'/'+s.shots;
  if(tier===1)return gameText('Попади в центр. После попадания мишень меняет место.','Aim for the centre. Each hit reveals a new target.');
  return campProfile.rangeScoreBest>0?gameText('Рекорд ','Best ')+campProfile.rangeScoreBest+gameText(' очк.',' pts')+' · '+gameText('Рекорд попаданий ','Most hits ')+campProfile.rangeBest
    :campProfile.rangeBest>0?gameText('Рекорд попаданий ','Most hits ')+campProfile.rangeBest:gameText('Центр даёт 2 очка. Три попадания подряд — множитель.','Bullseyes give 2 points. Three hits in a row build a multiplier.');
}

function tickCampRange(now,force=false){
  const s=rangeSession,board=rangeBoard;if(!s||!board)return;
  if(document.hidden||Playables.blocked){s.last=null;return;}
  if(s.playing){
    if(s.last!==null)s.elapsed+=Math.max(0,now-s.last);s.last=now;
    if(s.elapsed>=RANGE_DURATION){
      const hadCompass=campProfile.rangeBest>=12;
      s.elapsed=RANGE_DURATION;s.playing=false;s.finished=true;force=true;recordRangeBest(s.hits,s.points);
      s.compassUnlocked=!hadCompass&&campProfile.rangeBest>=12;
    }
  }
  if(!force&&(!s.playing&&now-s.lastShot>550&&s.lastPaint>=s.lastShot+460||now-s.lastPaint<32))return;
  s.lastPaint=now;
  const tier=economyRangeTier(),g=board.canvas.getContext('2d');
  g.save();g.vackyStableSketch=true;g.drawImage(board.backdrop,0,0);
  if(tier)paintRangePractice(g,s,tier,now);g.restore();
  const value=rangeStatus(s,tier);
  if(board.status.textContent!==value)board.status.textContent=value;
  if(board.start){
    const label=s.finished?gameText('Ещё серия · 20 с','Play again · 20 s'):gameText('Три рубежа · 20 с','Three drills · 20 s');
    if(board.start.textContent!==label)board.start.textContent=label;
    board.start.hidden=s.playing;board.clock.hidden=!s.playing;
    if(s.playing){
      const remaining=Math.ceil((RANGE_DURATION-s.elapsed)/1000)+gameText(' с',' s');
      if(board.remaining.textContent!==remaining)board.remaining.textContent=remaining;
      board.fill.style.transform='scaleX('+Math.max(0,1-s.elapsed/RANGE_DURATION)+')';
    }
  }
}
