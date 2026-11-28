"use strict";
function maybeSpawnCaravan(bag){
  if(![5,10,15].includes(bag.stage)||P.stage>=bag.stage+5)return;
  if(bag.stage!==5&&Math.random()>=.5)return;
  const point=enemyFreePoint(bag.x+76,bag.y-26,24);
  P.economy.caravan={stage:bag.stage,x:point.x,y:point.y,heal:false,reroll:false};
}
function caravanInReach(){
  const stall=P.economy?.caravan;
  return !!stall&&running&&(!paused||tradingAtCaravan())&&!ult.on&&!dragonFinale&&!P.abilityMenuOpen&&!bossLootLocked()&&
    !Playables.blocked&&Math.hypot(P.x-stall.x,P.y-stall.y)<=112;
}
function canBuyCaravanItem(kind){
  return caravanInReach()&&(kind==='heal'||kind==='reroll')&&!P.economy.caravan[kind]&&economyWallet()>=ECONOMY_PRICES[kind]&&
    (kind==='heal'?P.hp<P.hpMax:canRedrawGear());
}
function buyCaravanItem(kind){
  if(!canBuyCaravanItem(kind)||hudNoticePriority()!=='caravan')return false;
  if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>buyCaravanItem(kind),true);
  P.economy.spent+=ECONOMY_PRICES[kind];P.economy.caravan[kind]=true;
  if(kind==='heal')P.hp=Math.min(P.hpMax,P.hp+2);else P.economy.rerolls++;
  pointer.active=false;SFX.chest?.();syncCaravanUI();return true;
}
function drawCaravan(g){
  const stall=P.economy?.caravan;
  if(!stall||stall.x<cam.x-85||stall.x>cam.x+W+85||stall.y<cam.y-30||stall.y>cam.y+H+95)return;
  g.save();g.translate(stall.x,stall.y);g.strokeStyle='#594831';g.lineJoin='round';g.lineWidth=2.5;
  g.fillStyle='#64563a28';g.beginPath();g.ellipse(1,6,44,9,0,0,Math.PI*2);g.fill();
  const board=(x,y,w,h,r,color)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();g.stroke();};
  board(-34,-51,4,48,2,'#bf9561');board(29,-51,4,48,2,'#bf9561');
  board(-37,-22,74,22,4,'#bf8a51');board(-39,-24,78,5,2,'#edc68a');
  for(const x of [-24,24]){scircle(g,x,3,9,'#76573d');scircle(g,x,3,4,'#e6bf7c');}
  for(let i=0;i<6;i++){const x=-39+i*13,color=i%2?'#f1ddb1':'#4a8377';
    spoly(g,[[x+5,-59],[x+18,-59],[x+13,-46],[x,-46]],color);board(x,-46,13,6,2,color);}
  if(!stall.heal){board(-28,-36,17,12,2,'#ece0be');g.fillStyle='#a85139';g.fillRect(-21,-34,4,8);g.fillRect(-23,-32,8,4);}
  if(!stall.reroll){g.save();g.translate(15,-30);g.rotate(-.15);board(-6,-8,12,15,2,'#edcd88');g.fillStyle='#47766b';g.fillRect(-3,-4,6,3);g.restore();}
  g.restore();
}
let tradingStall=null,caravanDisplayKey='';
const caravanPanel=document.getElementById('caravanShop');
const caravanCounter=document.getElementById('caravanCounter');
function tradingAtCaravan(){
  return !!tradingStall&&tradingStall===P.economy?.caravan&&running&&paused&&userPaused;
}
function openCaravan(){
  if(!caravanInReach()||hudNoticePriority()!=='caravan')return;
  pauseGame();
  if(!userPaused)return;
  pointer.active=false;
  tradingStall=P.economy.caravan;
  document.body.classList.add('trading-at-caravan');
  caravanPanel.classList.remove('hidden');
  syncCaravanUI();
  document.getElementById('caravanTitle').focus?.({preventScroll:true});
}
function closeCaravan(returnToBattle){
  if(!tradingStall||(returnToBattle&&Playables.blocked))return;
  const resume=returnToBattle&&tradingAtCaravan();
  tradingStall=null;caravanDisplayKey='';
  document.body.classList.remove('trading-at-caravan');
  caravanPanel.classList.add('hidden');
  if(resume)resumeGame();
  else if(userPaused&&running){refreshPauseStats();document.getElementById('btnResume').focus?.({preventScroll:true});}
  pointer.active=false;
  syncCaravanUI();
  if(resume&&!caravanCounter.hidden)document.getElementById('caravanOpen').focus?.({preventScroll:true});
}
function updateCaravanGood(kind){
  const button=document.getElementById('cart-'+kind),heal=kind==='heal',bought=tradingStall[kind];
  const title=heal?gameText('Перевязка','Bandage'):gameText('Сменить карты','Redraw cards');
  const sold=gameText('Куплено','Bought'),cost=ECONOMY_PRICES[kind];
  const usable=heal?P.hp<P.hpMax:canRedrawGear();
  let detail=heal?gameText('До двух сердец','Recover up to 2 hearts'):gameText('На следующем уровне','At your next level');
  if(bought)detail=heal?gameText('Здоровье восстановлено','Health restored'):gameText('Перевыбор в запасе','Redraw stored');
  else if(!usable)detail=heal?gameText('Здоровье полное','Full health'):gameText('Других карт нет','No other cards');
  else if(economyWallet()<cost)detail=gameText('Не хватает деталей','Need more parts');
  const icon=document.createElement('span');icon.className='trade-icon trade-icon-'+kind;icon.setAttribute('aria-hidden','true');
  const copy=document.createElement('span');copy.className='trade-copy';
  const name=document.createElement('strong');name.textContent=title;copy.appendChild(name);
  const hint=document.createElement('small');hint.textContent=detail;copy.appendChild(hint);
  const price=bought?document.createElement('span'):createPartsBadge(cost);
  if(bought){price.className='trade-sold';price.textContent='✓';}
  button.replaceChildren();for(const node of [icon,copy,price])button.appendChild(node);
  button.dataset.sold=String(bought);
  button.disabled=bought||!usable||economyWallet()<cost;
  button.setAttribute('aria-label',[title,detail,bought?sold:partsLabel(cost)].join('. '));
}
function syncCaravanUI(){
  if(!caravanCounter)return;
  if(tradingStall&&!tradingAtCaravan()){closeCaravan(false);return;}
  const shop=tradingAtCaravan();
  if(!shop&&(!caravanInReach()||hudNoticePriority()!=='caravan')){
    if(!caravanCounter.hidden)caravanCounter.hidden=true;
    caravanDisplayKey='';return;
  }
  const q=arenaHUDLayout().notice,stall=P.economy.caravan;
  const key=[shop,q.x,q.y,q.w,uiLanguage,economyWallet(),P.hp,P.hpMax,stall.heal,stall.reroll,canRedrawGear()].join('|');
  if(key===caravanDisplayKey)return;
  caravanDisplayKey=key;caravanCounter.hidden=shop;
  if(!shop){
    caravanCounter.style.left=q.x+'px';caravanCounter.style.top=q.y+'px';caravanCounter.style.maxWidth=q.w+'px';
    document.getElementById('caravanPrompt').textContent=gameText('Торговать','Trade');
    return;
  }
  document.getElementById('caravanTitle').textContent=gameText('Караван','Caravan');
  const wallet=document.getElementById('caravanWallet');
  wallet.replaceChildren();wallet.appendChild(createPartsBadge(economyWallet()));
  wallet.setAttribute('aria-label',gameText('В рюкзаке','Carried parts')+' · '+economyWallet());
  document.getElementById('caravanClose').textContent=gameText('Вернуться в бой','Return to battle');
  updateCaravanGood('heal');updateCaravanGood('reroll');
}
if(caravanCounter&&caravanPanel){
  for(const event of ['pointerdown','pointermove']){
    caravanCounter.addEventListener(event,e=>{e.stopPropagation();pointer.active=false;});
    caravanPanel.addEventListener(event,e=>{e.stopPropagation();pointer.active=false;});
  }
  document.getElementById('caravanOpen').onclick=openCaravan;
  document.getElementById('caravanClose').onclick=()=>closeCaravan(true);
  for(const kind of ['heal','reroll']){
    const button=document.getElementById('cart-'+kind);
    button.onclick=()=>{if(tradingAtCaravan()&&buyCaravanItem(kind)&&document.activeElement===button)document.getElementById('caravanClose').focus?.({preventScroll:true});};
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&tradingStall)closeCaravan(false);});
  document.addEventListener('keydown',e=>{
    if(!tradingAtCaravan())return;
    e.stopPropagation();
    if(e.key==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)closeCaravan(true);return;}
    if(e.code==='KeyF'||e.code==='KeyR'){e.preventDefault();if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)buyCaravanItem(e.code==='KeyF'?'heal':'reroll');return;}
    if(e.key!=='Tab')return;
    const controls=[...caravanPanel.querySelectorAll('button:not(:disabled)')],first=controls[0],last=controls[controls.length-1];
    if(!first)return;
    if(e.shiftKey&&(document.activeElement===first||document.activeElement===document.getElementById('caravanTitle'))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  },true);
  addEventListener('keydown',e=>{
    if(caravanCounter.hidden||e.repeat||e.altKey||e.metaKey||e.ctrlKey||!['KeyF','KeyR'].includes(e.code))return;
    e.preventDefault();buyCaravanItem(e.code==='KeyF'?'heal':'reroll');
  });
}
