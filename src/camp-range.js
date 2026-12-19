"use strict";
const RANGE_DURATION=20000;
const RANGE_BEAT_MS=600;
const RANGE_COUNT_IN=4;
const RANGE_HIT_WINDOW=155;
const RANGE_RHYTHM_LANES=[[224,114],[336,81],[449,113]];
const RANGE_RHYTHM_CHART=[0,0,1,2,1,0,2,1,0,1,2,2,1,0,1,0];
const RANGE_RHYTHM_DURATION=(RANGE_COUNT_IN+RANGE_RHYTHM_CHART.length)*RANGE_BEAT_MS;
const RANGE_LANES=[[352,110],[451,72],[253,126],[406,131],[277,67],[459,110],[342,80],[237,99]];
const RANGE_DUEL_SIDES=[1,0,1,1,0,0,1,0];
const RANGE_DRILLS=[
  ['Всплывающие мишени','Pop-up targets'],
  ['Подвижные мишени','Moving targets'],
  ['Бей по звезде','Hit the star']
];
let rangeSession=null,rangeBoard=null;

function refreshRangeDock(){
  const balance=document.getElementById('campDockBalance');
  if(balance){
    balance.replaceChildren();
    balance.appendChild(createPartsBadge(economyCampBalance()));
  }
}

function addRangeBounty(board,controls){
  if(typeof rangeBounty!=='function'||!rangeBounty().amount)return;
  const row=campNode('div',undefined,'range-bounty');
  row.id='rangeBounty';row.setAttribute('role','status');
  if(typeof drawBuildingIcon==='function'){
    const icon=campNode('canvas');icon.width=icon.height=80;icon.setAttribute('aria-hidden','true');
    drawBuildingIcon(icon.getContext('2d'),'armoury');row.appendChild(icon);
  }
  const label=campNode('span'),count=campNode('strong');
  row.appendChild(label);row.appendChild(count);controls.appendChild(row);
  board.bounty={row,label,count};
}

function updateRangeBounty(ui,s){
  // Keep the idle board current at midnight without rewriting the live region on each shot.
  if(ui.day===contractDay()&&ui.hits===Math.min(s.hits,ui.target)&&ui.playing===s.playing)return;
  const {amount,target,claimed,day,paid}=rangeBounty();
  const capacity=1e9-economyCampBalance(),full=!claimed&&capacity===0;
  const eligible=s.mode==='rhythm'||economyRangeTier()===2;
  const hits=eligible&&(!s.finished||s.finishedDay===day)?Math.min(s.hits,target):0;
  const ready=!claimed&&!full&&hits===target&&s.playing;
  ui.hits=Math.min(s.hits,target);ui.target=target;ui.day=day;ui.playing=s.playing;
  ui.row.classList.toggle('is-ready',ready);
  ui.row.classList.toggle('is-paid',paid>0);
  ui.label.textContent=paid?gameText('Сегодня получено','Earned today'):
    claimed?gameText('Задание закрыто','Goal closed'):
    full?gameText('Лимит деталей','Parts limit reached'):
    ready?gameText('Доиграй раунд','Finish the round'):
    !eligible?gameText('Цель дня в «Ритме»','Daily goal in Rhythm'):
    s.playing?gameText('Цель дня · попадания','Daily target · hits'):
    gameText('Попадания за раунд','Hits in one round');
  ui.count.textContent=paid?'✓':claimed||full?'':hits+'/'+target;
  ui.row.title=gameText('Оружейная · '+target+' попаданий за раунд, раз в день','Armoury · '+target+' hits in one round, once per day');
  const value=claimed?paid:Math.min(amount,capacity);
  if(ui.value!==value){
    if(ui.badge)ui.badge.remove();
    ui.value=value;ui.badge=value?createPartsBadge(value,true):null;
    if(ui.badge)ui.row.appendChild(ui.badge);
  }
}

function leaveCampRange(){
  rangeBoard?.observer?.disconnect();
  rangeMusicStop();
  rangeSession=null;
  rangeBoard=null;
}

function pauseCampRangeClock(){
  if(!rangeSession)return;
  rangeSession.last=null;
  if(rangeSession.mode==='rhythm')rangeMusicStop();
}
document.addEventListener('visibilitychange',pauseCampRangeClock);

function newRangeSession(mode=economyRangeTier()?'practice':'rhythm'){
  const selected=campProfile.weapon==='minigun'?'laser':campProfile.weapon;
  const weapon=ARSENAL_BRANCHES.includes(selected)&&campWeaponOpen(selected)?selected:'basic';
  const level=typeof arsenalPreviewLevel==='number'?arsenalPreviewLevel:0;
  return {mode,weapon,level,playing:false,finished:false,elapsed:0,hits:0,shots:0,points:0,streak:0,
    perfect:0,bestStreak:0,lastBeat:-RANGE_COUNT_IN-1,resolved:-1,lane:0,notes:[],
    last:null,lastPaint:-Infinity,lastShot:-Infinity,impact:null,aim:352,aimY:110,showAim:false};
}
function rangeShotCue(s){
  if(s.weapon==='basic')return s.level>=2?'minigun':'rifle';
  return s.weapon==='sniper'&&s.level<2?'arrow':s.weapon;
}
function activeRangeNote(s){
  const cursor=Math.floor(s.elapsed/RANGE_BEAT_MS+.5)-RANGE_COUNT_IN;
  return Math.min(RANGE_RHYTHM_CHART.length-1,Math.max(0,s.resolved+1,cursor));
}
function rhythmTarget(s,i){
  const [x,y]=RANGE_RHYTHM_LANES[RANGE_RHYTHM_CHART[i]];
  return {x,y,r:Math.min(48,rangeBoard.radius)};
}
function tickRangeBeat(s){
  const beat=Math.floor(s.elapsed/RANGE_BEAT_MS)-RANGE_COUNT_IN;
  if(beat!==s.lastBeat&&beat<RANGE_RHYTHM_CHART.length){
    s.lastBeat=beat;
    rangeMusicBeat(beat,s.weapon);
  }
  const expired=Math.min(RANGE_RHYTHM_CHART.length-1,Math.floor(s.elapsed/RANGE_BEAT_MS+.5)-RANGE_COUNT_IN-1);
  if(expired>s.resolved){s.resolved=expired;s.streak=0;}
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
  g.strokeStyle='#594637';g.lineWidth=Math.max(1.7,r*.075);
  scircle(g,x,y+2.5,r,'#936d4a');
  scircle(g,x,y,r,'#f0d8ad');
  g.lineWidth=1.4;g.strokeStyle='#9c7854';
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
    scircle(g,x,y,r*.81,'#ba6145');scircle(g,x,y,r*.55,'#f4dfb6');scircle(g,x,y,r*.28,'#a64c38');
  }
  g.fillStyle='#755c43';
  for(const side of [-1,1]){g.beginPath();g.arc(x+side*r*.91,y,Math.max(1.1,r*.029),0,Math.PI*2);g.fill();}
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
  // This little open-sided gallery is painted once; only the plates and shooter animate.
  const sky=g.createLinearGradient(0,0,0,140);
  sky.addColorStop(0,'#afcfca');sky.addColorStop(1,'#f8eaca');g.fillStyle=sky;g.fillRect(0,0,520,210);
  g.fillStyle='#ffedbd';g.beginPath();g.arc(395,49,21,0,Math.PI*2);g.fill();
  g.strokeStyle='#b7c5b7';g.lineWidth=1.2;
  spoly(g,[[-5,125],[-5,100],[54,79],[89,91],[157,47],[208,81],[251,64],[304,91],[359,69],[419,91],[472,57],[525,80],[525,155]],'#c0cdbb');
  g.strokeStyle='#a6b8a4';
  spoly(g,[[-3,148],[-3,109],[64,93],[112,105],[183,82],[240,102],[307,82],[355,99],[415,85],[462,103],[525,84],[525,150]],'#aebea8');
  g.fillStyle='#93a992';
  for(const [x,y,h] of [[32,125,22],[41,126,30],[153,131,18],[160,130,21],[487,126,31],[499,126,41]]){
    g.beginPath();g.moveTo(x-h*.29,y);g.lineTo(x,y-h);g.lineTo(x+h*.3,y);g.fill();
  }
  g.fillStyle='#c9bb93';g.fillRect(0,126,520,84);
  g.fillStyle='#ecdbb5';g.beginPath();g.moveTo(0,153);g.quadraticCurveTo(216,124,520,139);g.lineTo(520,210);g.lineTo(0,210);g.fill();
  g.fillStyle='#ddc9a3';g.beginPath();g.moveTo(0,162);g.lineTo(0,128);g.lineTo(58,128);g.lineTo(112,164);g.fill();
  // Mark the shooter's station with a woven mat and its two end stripes.
  g.strokeStyle='#778675';g.lineWidth=1.5;
  spoly(g,[[16,162],[107,162],[127,174],[26,174]],'#97a996');
  g.strokeStyle='#e3d7ac';sline(g,25,164,34,172);sline(g,105,164,118,172);
  if(tier===2){
    g.strokeStyle='#806c4f';g.lineWidth=5;sline(g,219,167,491,167);
    g.lineWidth=2;g.strokeStyle='#bea778';sline(g,219,166,491,166);
    for(const x of [221,489]){g.strokeStyle='#806c4f';sline(g,x,168,x,174);}
  }
  // Inside edge of the awning and its timber supports leave the lanes open.
  g.strokeStyle='#66513d';g.lineWidth=2;
  for(const x of [1,508]){
    g.fillStyle='#a58258';g.fillRect(x,0,11,186);g.strokeRect(x,0,11,186);
    g.fillStyle='#c3a16f';g.fillRect(x+2,0,3,179);
    for(const y of [26,159]){g.fillStyle='#725b46';g.fillRect(x-1,y,13,5);}
  }
  g.fillStyle='#775e43';g.fillRect(0,0,520,5);
  for(let i=0;i<14;i++){
    const x=i*38;
    g.fillStyle=i%2?'#e4d7b1':'#66897b';g.beginPath();g.moveTo(x-3,0);g.lineTo(x+36,0);
    g.lineTo(x+32,9);g.quadraticCurveTo(x+15,14,x-6,9);g.closePath();g.fill();
    g.strokeStyle='#6b715d';g.lineWidth=1;g.stroke();
  }
  g.strokeStyle='#76664d';g.lineWidth=1.4;
  g.beginPath();g.moveTo(12,13);g.quadraticCurveTo(85,42,161,10);g.stroke();
  for(const [x,y,c] of [[32,20,'#bc6746'],[57,25,'#d7aa55'],[82,26,'#6e9182'],[107,25,'#bb694c'],[133,20,'#d7aa55']]){
    g.strokeStyle='#867454';spoly(g,[[x-5,y-1],[x+5,y],[x,y+10]],c);
  }
  g.fillStyle='#ae885b';g.fillRect(0,182,520,28);
  g.fillStyle='#d4b989';g.fillRect(0,184,520,4);g.fillStyle='#bb9a6d';g.fillRect(0,188,520,22);
  g.strokeStyle='#816749';g.lineWidth=2;sline(g,0,182,520,182);
  g.strokeStyle='#d2b686';g.lineWidth=1.2;sline(g,18,202,105,201);sline(g,119,197,158,197);sline(g,467,202,501,201);
  return canvas;
}

function renderCampRange(content){
  rangeBoard?.observer?.disconnect();
  if(!rangeSession)rangeSession=newRangeSession();
  const s=rangeSession,rhythm=s.mode==='rhythm',tier=economyRangeTier(),balance=economyCampBalance();
  const layout=campNode('div',undefined,'range-layout');content.appendChild(layout);
  const top=campNode('div',undefined,'range-heading');layout.appendChild(top);
  const modes=campNode('div',undefined,'range-modes');modes.setAttribute('role','group');
  modes.setAttribute('aria-label',gameText('Вид тренировки','Training mode'));top.appendChild(modes);
  for(const [key,ru,en] of [['rhythm','Ритм','Rhythm'],['practice','Рубежи','Drills']]){
    const tab=campNode('button',gameText(ru,en));tab.type='button';tab.id='rangeMode-'+key;
    tab.setAttribute('aria-pressed',String(s.mode===key));
    tab.onclick=()=>{
      if(document.getElementById(tab.id)!==tab||!campRangeOpen()||rangeSession.mode===key||Playables.blocked||document.hidden)return;
      rangeMusicStop();rangeSession=newRangeSession(key);renderCampPanel();
      document.getElementById(tab.id)?.focus({preventScroll:true});
    };
    modes.appendChild(tab);
  }
  if(rhythm)top.appendChild(campNode('span',gameText('100 уд/мин','100 BPM'),'range-tempo'));
  else if(tier<2)top.appendChild(createPartsBadge(balance));

  const button=campNode('button',undefined,'range-board');
  button.type='button';button.id='rangeBoard';button.disabled=!rhythm&&tier===0;
  if(rhythm)button.classList.add('range-rhythm-board');
  button.setAttribute('aria-label',rhythm?gameText('Стреляй по мишеням в такт. Клавиши 1, 2 и 3 выбирают мишень и стреляют.','Shoot the targets on the beat. Press 1, 2 or 3 to fire at that target.'):tier?gameText('Выстрелить. Стрелки — прицел, пробел — выстрел','Shoot. Arrow keys to aim, Space to fire'):gameText('Чертёж тира','Shooting range blueprint'));
  const canvas=campNode('canvas');canvas.width=520;canvas.height=210;
  canvas.setAttribute('aria-hidden','true');button.appendChild(canvas);layout.appendChild(button);
  const controls=campNode('div',undefined,'range-controls');
  const status=campNode('p',undefined,'range-status');status.id='rangeStatus';
  controls.appendChild(status);layout.appendChild(controls);
  rangeBoard={button,canvas,status,radius:32,backdrop:makeRangeBackdrop(rhythm?1:tier)};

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
    if(rangeBoard?.button!==button||!e.isPrimary||e.button!==0)return;
    if(rhythm){
      const r=canvas.getBoundingClientRect();
      shootAtRange((e.clientX-r.left)*520/r.width,(e.clientY-r.top)*210/r.height);
    }else touch=e.pointerType==='touch'?{x:e.clientX,y:e.clientY,time:performance.now(),frame:rangeBoard.frame}:null;
  };
  button.onpointercancel=()=>{touch=null;};
  button.onclick=e=>{
    if(rangeBoard?.button!==button)return;
    const r=canvas.getBoundingClientRect(),keyboard=!e||e.detail===0;
    if(rhythm){
      if(keyboard){const [x,y]=RANGE_RHYTHM_LANES[rangeSession.lane];shootAtRange(x,y,null,true);}
      return;
    }
    const start=touch;touch=null;
    if(start&&!keyboard&&(performance.now()-start.time>650||Math.hypot(e.clientX-start.x,e.clientY-start.y)>14))return;
    const x=keyboard?rangeSession.aim:((start?.x??e.clientX)-r.left)*520/r.width;
    const y=keyboard?rangeSession.aimY:((start?.y??e.clientY)-r.top)*210/r.height;
    shootAtRange(x,y,start?.frame||rangeBoard.frame,keyboard);
  };
  if(!rhythm&&tier<2){
    const cost=ECONOMY_PRICES.range[tier],buy=campNode('button',undefined,'range-action');
    buy.id='rangeBuild';buy.type='button';buy.disabled=balance<cost||campReadOnly;
    const label=tier?gameText('Открыть три рубежа','Unlock three drills'):gameText('Построить тир','Build range');
    buy.appendChild(campNode('span',label));buy.appendChild(createPartsBadge(cost));
    buy.onclick=()=>{
      if(document.getElementById(buy.id)!==buy||!campRangeOpen()||Playables.blocked)return;
      const ok=buyRangeTier(tier);refreshCampMenu();
      if(ok){menuScenePainted=false;document.getElementById('rangeBoard')?.focus({preventScroll:true});}
    };
    controls.appendChild(buy);
  }else{
    const start=campNode('button',undefined,'range-action');
    start.id='rangeStart';start.type='button';controls.appendChild(start);
    start.onclick=()=>{
      if(rangeBoard?.start!==start||Playables.blocked||document.hidden||rangeSession?.playing||!campRangeOpen())return;
      rangeMusicStop();
      rangeSession=newRangeSession(s.mode);rangeSession.playing=true;rangeSession.last=performance.now();
      start.hidden=true;button.focus({preventScroll:true});tickCampRange(rangeSession.last,true);
    };
    start.hidden=rangeSession.playing;
    const clock=campNode('div',undefined,'range-clock');
    const remaining=campNode('strong');clock.appendChild(remaining);
    const meter=campNode('span',undefined,'range-meter');const fill=campNode('i');
    meter.appendChild(fill);clock.appendChild(meter);controls.appendChild(clock);
    meter.setAttribute('aria-hidden','true');clock.hidden=!rangeSession.playing;
    Object.assign(rangeBoard,{start,clock,remaining,fill});
  }
  addRangeBounty(rangeBoard,controls);
  if(!rhythm&&tier===2&&campProfile.rangeBest<12){
    rangeBoard.prize=campNode('small',gameText('12 попаданий за серию — эмблема компаса','12 hits in a round unlock the compass emblem'),'range-prize');
    controls.appendChild(rangeBoard.prize);
  }
  sizeTarget();
}

function shootRhythmTarget(s,x,y,now,keyboard){
  if(!s.playing||s.elapsed<(RANGE_COUNT_IN-1)*RANGE_BEAT_MS+RANGE_BEAT_MS/2||s.resolved===RANGE_RHYTHM_CHART.length-1)return;
  const step=activeRangeNote(s),target=rhythmTarget(s,step);
  const offset=s.elapsed-(step+RANGE_COUNT_IN)*RANGE_BEAT_MS;
  if(offset < -RANGE_BEAT_MS/2)return;
  const aim=Math.hypot(x-target.x,y-target.y)<=target.r;
  const timely=Math.abs(offset)<=RANGE_HIT_WINDOW;
  const hit=aim&&timely,perfect=hit&&Math.abs(offset)<=76;
  s.resolved=step;s.shots++;s.lastShot=now;s.streak=hit?s.streak+1:0;
  s.showAim=keyboard;s.aim=x;s.aimY=y;
  const gain=hit?(perfect?3:2):0;
  s.impact={x,y,hit,center:perfect,gain,early:offset<0,aim};
  rangeMusicShot(s.weapon,rangeShotCue(s));
  if(hit){
    s.notes[step]=perfect?'perfect':'good';
    s.hits++;s.points+=gain;if(perfect)s.perfect++;
    s.bestStreak=Math.max(s.bestStreak,s.streak);
    rangeMusicNote(step,s.weapon,perfect?'perfect':'good');
  }
  tickCampRange(now,true);
}
function shootAtRange(x,y,frame,keyboard=false){
  const s=rangeSession,now=performance.now();
  if(!s||!rangeBoard||!campRangeOpen()||Playables.blocked||document.hidden||!Number.isFinite(x+y))return;
  tickCampRange(now);
  if(s.finished||now-s.lastShot<95)return;
  if(s.mode==='rhythm'){shootRhythmTarget(s,x,y,now,keyboard);return;}
  if(!economyRangeTier()||now-s.lastShot<180)return;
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
  soundCue(rangeShotCue(s),null,.7);
  tickCampRange(now,true);
}

function handleCampRangeKey(e){
  if(!rangeSession||!campRangeOpen()||Playables.blocked||document.hidden||document.activeElement!==rangeBoard?.button)return false;
  if(rangeSession.mode==='rhythm'){
    const keys=['1','2','3'];
    if(!keys.includes(e.key)&&!['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))return false;
    e.preventDefault();if(e.repeat)return true;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      rangeSession.lane=(rangeSession.lane+(e.key==='ArrowLeft'?2:1))%3;
      rangeSession.showAim=true;tickCampRange(performance.now(),true);return true;
    }
    if(keys.includes(e.key))rangeSession.lane=keys.indexOf(e.key);
    const [x,y]=RANGE_RHYTHM_LANES[rangeSession.lane];shootAtRange(x,y,null,true);return true;
  }
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return false;
  e.preventDefault();rangeSession.showAim=true;
  const dx=e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0,dy=e.key==='ArrowUp'?-12:e.key==='ArrowDown'?12:0;
  rangeSession.aim=Math.max(195,Math.min(497,rangeSession.aim+dx));rangeSession.aimY=Math.max(44,Math.min(159,rangeSession.aimY+dy));
  tickCampRange(performance.now(),true);return true;
}

function paintRangePractice(g,s,tier,now){
  const targets=rangeTargets(s);
  rangeBoard.frame={...targets,session:s,serial:s.hits};
  const paintPlate=(target,kind)=>{
    g.lineCap='round';g.lineWidth=5;g.strokeStyle='#776446';sline(g,target.x,target.y+12,target.x,tier===2?163:172);
    g.lineWidth=1.4;g.strokeStyle='#d2b686';sline(g,target.x-1,target.y+12,target.x-1,tier===2?162:171);
    g.strokeStyle='#71624d';
    if(tier===2){g.lineWidth=2;scircle(g,target.x,163,4,'#b3b39a');}
    else spoly(g,[[target.x-12,174],[target.x,166],[target.x+12,174]],'#a3815a');
    paintTarget(g,target.x,target.y,target.r,kind);
  };
  if(targets.decoy)paintPlate(targets.decoy,'decoy');
  paintPlate(targets.live,targets.decoy?'gold':'normal');
  paintRangeShooter(g,s,targets.live,now);
}
function paintRangeShooter(g,s,target,now){
  const weapon=s.weapon,level=s.level,age=now-s.lastShot,scale=1.68,hy=169;
  const tip=gunMuzzlePoint(weapon,level);
  // Give the longest barrels room on the mat, clear of the leftmost touch target.
  const hx=Math.min(76,166-(8.5+tip.x*1.3)*scale);
  const point=age<325&&s.impact?s.impact:s.mode==='practice'&&s.showAim?{x:s.aim,y:s.aimY}:target;
  const aim=Math.atan2(point.y-(hy-36*scale),Math.max(45,point.x-hx));
  drawHero(g,hx,hy,1,.24,{helm:1,jacket:1,gloves:1,boots:1,cape:1,gun:level,_w:weapon,_holdWeapon:true,_campStyle:campProfile.style},scale,aim,age<90?1:0,{yaw:.18,headYaw:.15});
  if(s.showAim&&s.mode==='practice'){
    g.strokeStyle='#284e48';g.lineWidth=1.8;
    const x=s.aim,y=s.aimY;sline(g,x-10,y,x-4,y);sline(g,x+4,y,x+10,y);sline(g,x,y-10,x,y-4);sline(g,x,y+4,x,y+10);
  }
  if(!s.impact||age>=460)return;
  const impact=s.impact;
  if(age<125){
    const anchor=heroRestWeaponAnchor(weapon,level,1,aim,1);
    const forward=6.5+tip.x*1.3,perp=tip.y*1.3,cs=Math.cos(aim),sn=Math.sin(aim);
    const fromX=hx+(anchor[0]+cs*forward-sn*perp)*scale,fromY=hy+(anchor[1]+sn*forward+cs*perp)*scale;
    const endX=impact.x,endY=impact.y,dx=endX-fromX,dy=endY-fromY;
    const kind=weaponShotKind(weapon,level),u=Math.min(1,.22+age/106),x=fromX+dx*u,y=fromY+dy*u;
    g.strokeStyle=weapon==='laser'?'#367c87':'#86643e';g.lineWidth=2;
    if(weapon==='laser'&&level===4){
      g.lineWidth=5;sline(g,fromX,fromY,endX,endY);g.strokeStyle='#d4fff0';g.lineWidth=2;sline(g,fromX,fromY,endX,endY);
    }else if(kind==='sniper')drawSniperProjectile(g,x,y,Math.atan2(dy,dx),false,1.25);
    else if(kind==='pellet'){
      for(let i=-1;i<=1;i++){const ty=y+i*8*u;sline(g,x-8*cs,ty-8*sn,x,ty);}
    }else{
      const length=kind==='arrow'?23:weapon==='laser'?21:12;
      g.lineWidth=weapon==='laser'?4:2;sline(g,x-length*cs,y-length*sn,x,y);
      if(kind==='arrow'){sline(g,x-6*cs+3*sn,y-6*sn-3*cs,x,y);sline(g,x-6*cs-3*sn,y-6*sn+3*cs,x,y);}
    }
  }
  g.globalAlpha=Math.min(1,Math.max(0,(460-age)/190));
  if(age<200){
    g.strokeStyle=impact.hit?'#fff5c8':'#775d47';g.lineWidth=2.5;
    g.beginPath();g.arc(impact.x,impact.y,5+age/24,0,Math.PI*2);g.stroke();
  }
  const text=s.mode==='rhythm'?(impact.hit?impact.center?gameText('Точно!','Perfect!'):gameText('В такт','On beat'):!impact.aim?'×':impact.early?gameText('Рано','Early'):gameText('Поздно','Late')):impact.hit?'+'+impact.gain:impact.wrong?gameText('Нужна ★','Aim for ★'):'×';
  const x=Math.max(42,Math.min(477,impact.x)),y=Math.max(30,impact.y-17-Math.min(11,age/22));
  g.font='900 20px system-ui';g.textAlign='center';g.strokeStyle='#fff4d8';g.lineWidth=4;g.strokeText(text,x,y);
  g.fillStyle=impact.center?'#8b4f23':impact.hit?'#37564c':'#814d36';g.fillText(text,x,y);
}

function paintRangeRhythm(g,s,now){
  const current=activeRangeNote(s),target=rhythmTarget(s,current),r=target.r;
  const offset=(RANGE_COUNT_IN+current)*RANGE_BEAT_MS-s.elapsed;
  const nextLane=RANGE_RHYTHM_CHART[current],colors=['#a85339','#337366','#3e6782'];
  const pending=s.resolved<RANGE_RHYTHM_CHART.length-1&&!s.finished;
  for(const [lane,[x,y]] of RANGE_RHYTHM_LANES.entries()){
    const live=pending&&lane===nextLane;
    g.save();
    g.fillStyle='#695b422c';g.beginPath();g.ellipse(x+3,171,18,3,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#765e43';g.lineWidth=5;sline(g,x,y+12,x,168);
    g.lineWidth=1.5;spoly(g,[[x-11,169],[x,162],[x+11,169]],'#a98658');
    g.strokeStyle=live?'#5c4532':'#81765e';g.lineWidth=live?3:2;
    scircle(g,x,y+2,r,live?'#a87845':'#a39579');
    scircle(g,x,y,r,live?'#ffe5a0':'#dfd2b4');
    g.lineWidth=1.4;scircle(g,x,y,r*.77,live?colors[lane]:['#987264','#698579','#718593'][lane]);
    g.fillStyle='#fffae8';g.font='800 24px system-ui';g.textAlign='center';g.fillText(String(lane+1),x,y+8);
    if(live){
      g.strokeStyle='#775637';g.lineWidth=1.6;
      spoly(g,[[x-6,y-r-10],[x+6,y-r-10],[x,y-r-3]],'#f1bd62');
    }
    if(live&&s.playing){
      const ring=r+Math.min(1,Math.abs(offset)/RANGE_BEAT_MS)*18+2;
      const onBeat=Math.abs(offset)<=RANGE_HIT_WINDOW;
      g.strokeStyle='#78633f';g.lineWidth=onBeat?5:3.5;g.beginPath();g.arc(x,y,ring,0,Math.PI*2);g.stroke();
      g.strokeStyle=onBeat?'#fff8d5':'#e9b65b';g.lineWidth=onBeat?2.8:1.6;g.stroke();
    }
    if(s.showAim&&s.lane===lane){g.fillStyle='#354a43';g.fillRect(x-8,174,16,3);}
    g.restore();
  }
  // Four brass-mounted strips hold the sixteen note lamps.
  g.strokeStyle='#796446';g.lineWidth=1.4;
  for(let bar=0;bar<4;bar++){
    const x=193+bar*70;
    spoly(g,[[x+2,186],[x+65,186],[x+67,188],[x+67,200],[x+65,202],[x+2,202],[x,200],[x,188]],'#526059');
  }
  for(let i=0;i<RANGE_RHYTHM_CHART.length;i++){
    const x=203+i*16+Math.floor(i/4)*6,active=i===current&&pending;
    g.fillStyle=active?'#ffd77d':i<=s.resolved?(s.notes[i]?'#a5e1ba':'#af816b'):'#6d7971';
    g.strokeStyle=active?'#fff2c9':'#39473f';g.lineWidth=active?1.7:1;
    scircle(g,x,194,active?4.8:3.6,g.fillStyle);
  }
  if(s.playing&&s.elapsed<RANGE_BEAT_MS*RANGE_COUNT_IN){
    const count=RANGE_COUNT_IN-Math.floor(s.elapsed/RANGE_BEAT_MS);
    g.fillStyle='#654d32';g.font='800 24px system-ui';g.textAlign='center';g.fillText(String(count),75,44);
  }
  paintRangeShooter(g,s,target,now);
}
function rangeStatus(s,tier){
  if(s.mode==='rhythm'){
    if(s.finished)return gameText('Мелодия ','Melody ')+s.hits+'/'+RANGE_RHYTHM_CHART.length+' · '+gameText('точных ','perfect ')+s.perfect+' · '+gameText('серия ','streak ')+s.bestStreak;
    if(!s.playing){
      const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
      return touch?gameText('Коснись цели, когда кольцо сойдётся.','Tap as the ring meets the target.'):gameText('Кольцо сошлось — стреляй мышью или клавишами 1–3.','As the ring meets the target, click or press 1–3.');
    }
    if(s.elapsed<RANGE_BEAT_MS*RANGE_COUNT_IN-RANGE_HIT_WINDOW)return gameText('Вступление · ','Count in · ')+Math.max(1,RANGE_COUNT_IN-Math.floor(s.elapsed/RANGE_BEAT_MS));
    return gameText('Ноты ','Notes ')+s.hits+'/'+RANGE_RHYTHM_CHART.length+' · '+gameText('серия ','streak ')+s.streak;
  }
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
  if(document.hidden||Playables.blocked){if(s.last!==null)pauseCampRangeClock();return;}
  const rhythm=s.mode==='rhythm',duration=rhythm?RANGE_RHYTHM_DURATION:RANGE_DURATION;
  if(s.playing){
    if(s.last!==null)s.elapsed+=Math.max(0,now-s.last);s.last=now;
    if(rhythm)tickRangeBeat(s);
    if(s.elapsed>=duration){
      s.elapsed=duration;s.playing=false;s.finished=true;force=true;
      if(rhythm)rangeMusicStop();
      const hadCompass=campProfile.rangeBest>=12;
      if(board.bounty)s.finishedDay=contractDay();
      if(typeof settleRangeRound==='function'){
        const reward=settleRangeRound(s.hits,s.points,rhythm);
        if(reward>0)refreshRangeDock();
      }else if(!rhythm)recordRangeBest(s.hits,s.points);
      if(!rhythm){
        s.compassUnlocked=!hadCompass&&campProfile.rangeBest>=12;
        if(s.compassUnlocked&&board.prize)board.prize.hidden=true;
      }
      if(typeof campSaveError!=='undefined'&&campSaveError&&typeof refreshCampMenu==='function'){refreshCampMenu();return;}
    }
  }
  if(board.bounty)updateRangeBounty(board.bounty,s);
  if(!force&&(!s.playing&&now-s.lastShot>550&&s.lastPaint>=s.lastShot+460||now-s.lastPaint<32))return;
  s.lastPaint=now;
  const tier=economyRangeTier(),g=board.canvas.getContext('2d');
  g.save();g.vackyStableSketch=true;g.drawImage(board.backdrop,0,0);
  if(rhythm)paintRangeRhythm(g,s,now);else if(tier)paintRangePractice(g,s,tier,now);g.restore();
  const value=rangeStatus(s,tier);
  if(board.status.textContent!==value)board.status.textContent=value;
  if(board.start){
    const label=rhythm?s.finished?gameText('Сыграть ещё','Play again'):gameText('Начать мелодию','Play melody'):s.finished?gameText('Ещё серия · 20 с','Play again · 20 s'):gameText('Три рубежа · 20 с','Three drills · 20 s');
    if(board.start.textContent!==label)board.start.textContent=label;
    board.start.hidden=s.playing;board.clock.hidden=!s.playing;
    if(s.playing){
      const remaining=Math.ceil((duration-s.elapsed)/1000)+gameText(' с',' s');
      if(board.remaining.textContent!==remaining)board.remaining.textContent=remaining;
      board.fill.style.transform='scaleX('+Math.max(0,1-s.elapsed/duration)+')';
    }
  }
}
