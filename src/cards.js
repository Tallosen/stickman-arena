"use strict";
/* cards.js — карточки уровня и постоянных улучшений */

/* ── карточки ─────────────────────────────────────────────── */
function card(box, icon, title, sub, cb, rarity) {
  const el = document.createElement("button");el.type="button";
  el.className = rarity === "gold" ? "card gold" : rarity ? "card rare" : "card";
  el.innerHTML = `<canvas width="40" height="52" aria-hidden="true"></canvas><div><b>${title}</b><span class="upgrade-effect">${sub}</span></div>`;
  icon(el.querySelector("canvas").getContext("2d"));
  // One shared latch per offer: a touch's compatibility click or another card
  // cannot spend the same level twice, including while the next offer is queued.
  const choice=box.cardChoice||(box.cardChoice={accepted:false});
  let gesture=null,suppressClick=false;
  const activate=()=>{
    if(choice.accepted||box.cardChoice!==choice)return;
    choice.accepted=true;el.disabled=true;pointer.active=false;
    if(typeof runSaveAction==='function')runSaveAction(cb,true);else cb();
  };
  el.addEventListener('pointerdown',e=>{
    if(e.isPrimary===false){gesture=null;suppressClick=true;return;}
    if(e.button!==0)return;
    suppressClick=false;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,scroll:box.scrollTop||0,moved:false};
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove',e=>{
    if(gesture&&gesture.id===e.pointerId&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>12)gesture.moved=true;
  });
  el.addEventListener('pointercancel',()=>{gesture=null;suppressClick=true;});
  el.addEventListener('lostpointercapture',()=>{if(gesture){gesture=null;suppressClick=true;}});
  el.addEventListener('pointerup',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const tap=!gesture.moved&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<=12&&Math.abs((box.scrollTop||0)-gesture.scroll)<2;
    gesture=null;suppressClick=true;
    if(tap){e.preventDefault();e.stopPropagation();activate();}
  });
  el.onclick=e=>{
    // Native keyboard/assistive activation remains available without a pointer.
    if(!e||e.detail===0||!suppressClick)activate();
  };
  box.appendChild(el);
}
const heroIcon = gear => g => drawHero(g, 18, 50, 1, 0, gear, .62, -.2, 0);
function upgradeArt(key,gear){
  if(typeof spoly!=='function'||typeof drawBossRewardIcon!=='function')return heroIcon(gear);
  return g=>{
    g.save();g.translate(0,6);
    drawBossRewardIcon(g,{kind:'gear',key,level:gear[key]},40);g.restore();
  };
}
const PET_CARD_FRAME={dog:[18,38,.64],cat:[16,37,.54],parrot:[21,37,.67],mole:[18,38,.78],boar:[18,38,.64],chicken:[20,39,.78]};
const petIcon = (type, lvl) => g => {
  const [x,y,scale]=PET_CARD_FRAME[type];
  g.save();g.translate(x,y);g.scale(scale,scale);
  drawPet(g,0,0,type,lvl,1,0,{state:'up',menuScene:true,aim:-.12,swipeT:type==='cat'?CAT_SWIPE_MS*.5:0});g.restore();
};
function rollPet() {
  const all = Object.keys(PETS);
  const common = all.filter(x => !PETS[x].rare && x !== lastPetRoll);
  const rares  = all.filter(x =>  PETS[x].rare && x !== lastPetRoll);
  // One 4% rare roll per new pet offer, not per card. Owned pets only upgrade.
  const pool = (rares.length && Math.random() < RARE_PET_CHANCE) ? rares : common;
  const ty = pool[Math.random() * pool.length | 0] || all[0];
  lastPetRoll = ty;
  return ty;
}

function canRedrawGear(){
  if(heroBuildComplete())return false;
  if(!P.pet)return true;
  const slots=P.pet.lvl<PET_MAX?3:4;
  return GK.filter(upgradeableGear).length>slots;
}
function offerCards(savedOffer=null,previousOffer=null) {
  if(typeof bossRewardPending!=='undefined'&&bossRewardPending)return;
  if(heroBuildComplete()){
    queuedLevels=0;P.xp=P.xpNext;return;
  }
  paused = true;pointer.active=false;
  const title = document.getElementById("levelTitle");
  if (title) title.textContent = gameText("УРОВЕНЬ ","LEVEL ") + P.lvl;
  const pool = GK.filter(upgradeableGear);
  const pick = [];
  while (pick.length < Math.min(3, pool.length)) {
    const c = pool[Math.random() * pool.length | 0];
    if (!pick.includes(c)) pick.push(c);
  }
  // Exclusive firearms only arrive in the once-per-run air delivery.
  pendingRare=null;

  // четвёртая строка всегда отдана питомцу
  const petRow = !P.pet || P.pet.lvl < PET_MAX;
  if (!P.pet) pendingPet = savedOffer?.pet||rollPet();
  if (petRow) pick.push("@pet");
  else {                                          // питомец на максимуме — добираем вещью
    const rest = pool.filter(c => !pick.includes(c));
    if (rest.length) pick.push(rest[Math.random() * rest.length | 0]);
  }

  if(savedOffer){pick.length=0;pick.push(...savedOffer.pick);}
  if(previousOffer){
    const fresh=pool.filter(key=>!previousOffer.pick.includes(key));
    if(fresh.length&&!pick.some(key=>fresh.includes(key)))pick[0]=fresh[Math.floor(Math.random()*fresh.length)];
  }
  if(typeof activeLevelOffer!=='undefined')activeLevelOffer={pick:[...pick],pet:pendingPet};
  if(typeof requestRunCheckpoint==='function')requestRunCheckpoint();
  const close = () => {
    if(typeof activeLevelOffer!=='undefined')activeLevelOffer=null;
    queuedLevels = Math.max(0, queuedLevels - 1);
    document.getElementById("levelup").classList.add("hidden");
    if (heroBuildComplete()) {
      queuedLevels=0;paused=false;
      P.xp=P.xpNext;
    } else if (queuedLevels > 0) (typeof Playables==='undefined'?setTimeout:Playables.delay)(() => { SFX.level(); offerCards(); }, 120);
    else paused = false;
  };
  const box = document.getElementById("cards"); box.innerHTML = "";box.cardChoice={accepted:false};box.scrollTop=0;
  for (const key of pick) {
    if (key === "@rare") {
      const w = pendingRare, W2 = WEAPONS[w];
      const isGold = W2.rarity === "gold"&&P.gear.gun>=3;
      const gain=Math.round((weaponCombatRating(w)/Math.max(.01,weaponCombatRating(P.wtype))-1)*100);
      card(box, heroIcon({ ...P.gear, _w: w }),
        `${weaponFormName(w,P.gear.gun)} <span class="rr">${isGold ? gameText("ЗОЛОТОЕ","GOLD") : gameText("РЕДКОЕ","RARE")}</span>`,
        W2.desc+(isGold?gameText(" · высший класс"," · top tier"):gameText(` · сейчас сильнее на ${Math.max(4,gain)}%`,` · ${Math.max(4,gain)}% stronger now`)), () => {
          if(P.campRun&&w!=='shotgun')P.campRun.shotgunOnly=false;
          P.wtype = w; applyGear();
          ult.bag = []; // новый тип оружия сразу получает правильный набор ульт
          SFX.chest(); (typeof Playables==='undefined'?setTimeout:Playables.delay)(() => SFX.level(), 160);
          close();
        }, isGold ? "gold" : true);
      continue;
    }
    if (key === "@pet") {
      const ty = P.pet ? P.pet.type : pendingPet;
      const lv = P.pet ? P.pet.lvl + 1 : 1;
      const isRare = !!PETS[ty].rare && !P.pet;
      const title = `${PETS[ty].name} <span class="upgrade-rank">${"★".repeat(lv)}</span>` +
                    (isRare ? ' <span class="rr">'+gameText('РЕДКИЙ','RARE')+'</span>' : "");
      let detail=P.pet?gameText("Питомец становится сильнее","Your pet grows stronger"):PETS[ty].desc;
      if(P.pet&&(ty==='dog'||ty==='cat')){
        const key=ty==='dog'?'dogDmg':'catDmg',stats=petStats({type:ty,lvl:lv});
        const label=ty==='dog'?gameText('Урон пули','Bullet damage'):gameText('Урон когтей','Claw damage');
        detail=label+' '+petStats(P.pet)[key].toFixed(1)+' → '+stats[key].toFixed(1);
      }
      card(box, petIcon(ty, lv), title, detail, () => {
          if (P.pet) { P.pet.lvl++; P.pet.hpMax = petStats(P.pet).hp; P.pet.hp = P.pet.hpMax; }
          else { P.pet = makePet(ty); if (isRare) { SFX.chest(); (typeof Playables==='undefined'?setTimeout:Playables.delay)(() => SFX.level(), 160); } }
          close();
        }, isRare);
      continue;
    }
    const g = { ...P.gear, _w: P.wtype }; g[key]++;
    const nm = key === "gun" ? weaponFormName(P.wtype,g.gun) : GEAR[key].name;
    card(box, upgradeArt(key,g), `${nm} <span class="upgrade-rank">${"★".repeat(g[key])}</span>`, GEAR[key].desc, () => {
      P.gear[key]++; applyGear(); P.hp = Math.min(P.hpMax, P.hp + 1); close();
    });
  }
  document.getElementById("queueTag").textContent =
    queuedLevels > 1 ? gameText(`ещё уровней в очереди: ${queuedLevels - 1}`,`more levels queued: ${queuedLevels - 1}`) :
    gameText('Выбери усиление','Choose an upgrade');
  const reroll=document.getElementById('levelReroll');
  if(reroll){
    const tokens=P.economy?.rerolls||0,alternative=pool.some(key=>!pick.includes(key))||!P.pet;
    reroll.hidden=!tokens||!alternative;reroll.textContent=gameText('Сменить карты','Redraw cards')+' · '+tokens;
    const offer=typeof activeLevelOffer!=='undefined'?activeLevelOffer:null;
    reroll.onclick=()=>{
      if(!offer||offer!==activeLevelOffer||!levelOpen()||!paused||box.cardChoice.accepted||!P.economy.rerolls||Playables.blocked||!alternative)return;
      runSaveAction(()=>{box.cardChoice.accepted=true;P.economy.rerolls--;offerCards(null,offer);},true);
    };
  }
  const dialog=document.getElementById("levelup");
  dialog.classList.remove("hidden");
  dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.key!=='Tab')return;
    const buttons=[...dialog.querySelectorAll('button:not(:disabled):not([hidden])')];
    const first=buttons[0],last=buttons[buttons.length-1];
    if(e.shiftKey&&(document.activeElement===first||document.activeElement===title)){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  };
  title?.focus?.({preventScroll:true});
}

