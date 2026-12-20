"use strict";
// Three signed orders on the camp stand correspond to the same three journal entries.
let campGoalView='journal',contractMinute=-1,contractShownDay=-1;
function drawContractStand(g){
 const board=campProfile.contracts,day=contractDay(),ids=contractIds(day);
 g.save();g.translate(161,519);g.lineCap='round';g.lineJoin='round';
 const plank=(x,y,w,h,r,fill,line='#65472e',weight=3)=>{
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();g.strokeStyle=line;g.lineWidth=weight;g.stroke();
 };
 g.fillStyle='#75532c2b';g.beginPath();g.ellipse(1,3,61,9,0,0,7);g.fill();
 for(const x of [-39,30])plank(x,-44,9,48,3,'#b68a53');
 plank(-54,-61,108,49,4,'#96623f');
 plank(-57,-69,114,11,3,'#dcac68');
 g.fillStyle='#805239';g.fillRect(-53,-57,106,4);
 for(let i=0;i<3;i++){
  const done=board?.day===day&&board.progress[i]===DAILY_CONTRACTS[ids[i]].target;
  g.save();g.translate((i-1)*32,-51);g.rotate([.095,-.055,-.12][i]);
  plank(-13,0,26,34,2,done?'#dce4bc':'#fff1c8','#67492f',2);
  g.fillStyle=done?'#49644b':'#b14b32';g.beginPath();g.arc(0,1,3.8,0,7);g.fill();
  if(done){g.beginPath();g.moveTo(-7,16);g.lineTo(-2,22);g.lineTo(7,11);g.lineWidth=4;g.strokeStyle='#49644b';g.stroke();}
  else{g.fillStyle='#96673e';g.fillRect(-8,10,16,2.4);g.fillRect(-8,16,11,2.4);g.fillStyle='#b14b32';g.beginPath();g.arc(6,25,4,0,7);g.fill();}
  g.restore();
 }
 for(const x of [-49,49]){g.fillStyle='#65472e';g.beginPath();g.arc(x,-63,2.1,0,7);g.fill();}
 g.restore();
}
function contractInsignia(order){
 const art=campNode('canvas');art.width=art.height=128;art.setAttribute('aria-hidden','true');
 const g=art.getContext('2d'),id=order.id;
 g.scale(2,2);g.lineJoin='round';g.lineCap='round';
 const ink='#493728',base=DAILY_CONTRACTS[id].reward,dark=order.done?'#46604b':base===10?'#85503f':base===15?'#3e5e66':'#5f4b65';
 const line=(points,fill,edge=ink,width=2.5)=>{
  g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);
  if(fill){g.closePath();g.fillStyle=fill;g.fill();}g.lineWidth=width;g.strokeStyle=edge;g.stroke();
 };
 const disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
 line([[32,3],[57,12],[55,41],[45,52],[32,60],[19,52],[9,41],[7,12]],'#e4b962');
 line([[32,8],[52,15],[50,39],[41,49],[32,54],[23,49],[14,39],[12,15]],dark,'#765535',1.5);
 const cream='#fff0c8';
 if(order.done)line([[21,31],[29,39],[44,23]],null,cream,5);
 else if(id.startsWith('reds')){
  disc(32,30,14,cream);disc(32,30,11,dark);disc(32,30,5,'#ffb17a');
  for(const [x,y] of [[0,1],[0,-1],[1,0],[-1,0]])line([[32+x*9,30+y*9],[32+x*16,30+y*16]],null,cream,2.5);
 }else if(id==='partner'){
  for(const [x,y] of [[21,28],[28,22],[37,22],[44,28]])disc(x,y,3.6,cream);
  for(const [x,y] of [[32,35],[27,38],[37,38]])disc(x,y,5.6,cream);
 }else if(id==='event'||id==='events'){
  line([[25,18],[25,43]],null,cream,3.5);
  line([[25,19],[44,19],[39,25],[44,31],[25,31]],'#edba61',cream,2);
  line([[21,43],[31,43]],null,cream,3);
 }else{
  line([[18,24],[26,29],[32,18],[38,29],[46,24],[42,37],[22,37]],'#f2bf57',cream);
  line([[23,42],[41,42]],null,cream,3);disc(32,31,2.4,dark);
 }
 return art;
}
function tickContractClock(){
 if(!campPanelActive||campActiveSection!=='campGoals')return;
 const minute=Math.floor(Date.now()/60000);if(contractMinute===minute)return;
 if(contractShownDay!==contractDay()){renderCampPanel();return;}
 contractMinute=minute;
 const left=1440-minute%1440,clock=document.getElementById('contractReset');
 if(clock)clock.textContent=gameText('Смена через ','Resets in ')+String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
}
function renderContractTabs(content){
 const orders=contractBoard(),count=orders.filter(o=>o.done).length;
 const tabs=campNode('div',undefined,'camp-arsenal-tabs contract-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label',campText('tasks'));
 for(const [view,label] of [['journal',campText('journal')],['contracts',gameText('Контракты','Contracts')]]){
  const button=campNode('button',label);button.id='campGoals-'+view;button.type='button';
  if(view==='contracts')button.appendChild(campNode('span',count+'/3','contract-count'));
  button.setAttribute('aria-pressed',String(campGoalView===view));
  button.onclick=()=>{
   if(!campPanelActive||campActiveSection!=='campGoals'||document.getElementById(button.id)!==button||campGoalView===view||(typeof Playables!=='undefined'&&Playables.blocked))return;
   campGoalView=view;renderCampPanel();resetCampScroll();document.getElementById(button.id)?.focus({preventScroll:true});
  };
  tabs.appendChild(button);
 }
 content.appendChild(tabs);
 contractShownDay=contractDay();contractMinute=-1;
 if(campGoalView!=='contracts')return;
 const board=campNode('div',undefined,'contract-board');board.id='contractBoard';content.appendChild(board);
 const bar=campNode('div',undefined,'contract-bar');board.appendChild(bar);
 bar.appendChild(campNode('strong',count===3?gameText('Всё выполнено','All complete'):gameText('Заказы дня','Daily orders')));
 const clock=campNode('span');clock.id='contractReset';bar.appendChild(clock);tickContractClock();
 const list=campNode('ol');board.appendChild(list);
 for(const order of orders){
  const row=campNode('li',undefined,'contract-order'+(order.done?' is-done':''));list.appendChild(row);
  row.appendChild(contractInsignia(order));
  const copy=campNode('div');row.appendChild(copy);copy.appendChild(campNode('strong',order.title));
  const gauge=campNode('div',undefined,'contract-gauge'),progress=campNode('progress');copy.appendChild(gauge);
  progress.max=order.target;progress.value=order.progress;progress.setAttribute('aria-label',order.title);
  const status=order.limited?gameText('Лимит','Capped'):order.done?gameText('Получено','Paid'):order.progress+'/'+order.target;
  gauge.appendChild(progress);gauge.appendChild(campNode('span',status));
  const pay=campNode('div',undefined,'contract-pay');row.appendChild(pay);
  pay.appendChild(createPartsBadge(order.reward,true));
  if(order.hq){
   pay.title=gameText('Включая бонус штаба +','Includes HQ bonus +')+order.hq;
   const label=campNode('small',gameText('Штаб +','HQ +')+order.hq);label.setAttribute('aria-label',pay.title);
   pay.appendChild(label);
  }
 }
 board.appendChild(campNode('p',gameText('Только обычные забеги · Детали сразу в лагерь','Normal runs only · Parts go straight to camp')));
}
function renderRunReceipt(root){
 const {earned,spent,banked,events}=P.economy,bonus=(events?.length||0)*4;
 const paid=P.testRun||P.trial!=='normal'?[]:P.campRun?.contractsPaid||[];
 const contracts=paid.reduce((sum,item)=>sum+contractCredited(item),0),hq=paid.reduce((sum,item)=>sum+contractHQShare(item),0),details=[];
 const receipt=campNode('div',undefined,'camp-delivery');
 receipt.appendChild(campNode('strong',gameText('В лагерь за забег','Banked this run')));
 receipt.appendChild(createPartsBadge(banked+contracts,true));root.appendChild(receipt);
 if(earned>bonus)details.push(gameText('Добыча','Loot')+' +'+(earned-bonus));
 if(bonus)details.push(gameText('События','Events')+' +'+bonus);
 if(contracts)details.push(gameText('Контракты','Contracts')+' +'+(contracts-hq));
 if(hq)details.push(gameText('Штаб','HQ')+' +'+hq);
 if(spent)details.push(gameText('Караван','Caravan')+' −'+spent);
 if(bonus||contracts||spent)receipt.appendChild(campNode('small',details.join(' · ')));
 const h=campProfile.harbour,trip=h?.voyage;
 if(!P.testRun&&trip){
  const status=voyagePhase(h)==='ready'?gameText('Сундук готов','Chest ready'):
   voyageName(trip.route)+' '+trip.progress+'/'+voyageOffer(h,trip.route).goal;
  receipt.appendChild(campNode('small',gameText('Гавань · ','Harbour · ')+status));
 }
 if(!P.testRun&&P.trial==='normal'&&!paid.length){
  const next=contractBoard().find(o=>!o.done&&o.progress>0);
  if(next)root.appendChild(campNode('p',next.title+' · '+next.progress+'/'+next.target,'camp-explainer'));
 }
}
