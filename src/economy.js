"use strict";
const ECONOMY_PRICES = {heal:6, reroll:5, range:[16,40]};
// The workshop nut is the same sprite in the wallet, prices and combat notices.
let partsStamp;
function drawPartsToken(ctx,x,y,size){
  if(!partsStamp){
    const tile=document.createElement('canvas');tile.width=tile.height=64;
    const g=tile.getContext('2d');g.scale(2,2);g.lineJoin='round';
    const outline=(points,fill,edge)=>{
      g.beginPath();g.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
      g.closePath();g.fillStyle=fill;g.fill();
      if(edge){g.lineWidth=1.8;g.strokeStyle=edge;g.stroke();}
    };
    outline([2,12,10,3,23,3,30,12,29,21,21,29,9,29,2,22],'#ba7535','#5c3823');
    outline([2,12,10,3,23,3,30,12,23,22,10,22],'#edb95b','#664329');
    outline([4,12,11,5,21,5,18,8,12,8],'#ffe5a6');
    outline([11,11,15,8,20,9,22,13,18,17,13,17,10,14],'#77502f','#6c4528');
    outline([12,14,15,11,19,11,20,13,17,16,14,16],'#fae7b9');
    partsStamp=tile;
  }
  ctx.drawImage(partsStamp,x,y,size,size);
}
function partsLabel(amount){
  const tens=amount%100,units=amount%10;
  const unit=tens>=11&&tens<=14?'деталей':units===1?'деталь':units>=2&&units<=4?'детали':'деталей';
  return gameText(amount+' '+unit,amount+(amount===1?' part':' parts'));
}
function createPartsBadge(amount,gain=false){
  const badge=document.createElement('span'),image=document.createElement('canvas'),number=document.createElement('span');
  badge.className='parts-badge';badge.setAttribute('role','img');
  badge.setAttribute('aria-label',(gain?'+':'')+partsLabel(amount));
  image.width=image.height=48;image.setAttribute('aria-hidden','true');drawPartsToken(image.getContext('2d'),0,0,48);
  number.textContent=(gain?'+':'')+amount;number.setAttribute('aria-hidden','true');
  badge.appendChild(image);badge.appendChild(number);return badge;
}
function freshRunEconomy(){
  return {earned:0,spent:0,rerolls:0,banked:0,settled:false,stages:[],bags:[],events:[],caravan:null};
}
function validateRunEconomy(e){
  const validSources=(list,allowed)=>Array.isArray(list)&&list.length<=allowed.length&&new Set(list).size===list.length&&list.every(n=>allowed.includes(n));
  const waves=Array.from({length:20},(_,i)=>i+1).filter(n=>n%5!==0);
  if(!e||!validSources(e.stages,waves)||!validSources(e.bags,[5,10,15,20])||
     (Object.hasOwn(e,'events')&&!validSources(e.events,[2,7,12,17]))||
     e.earned!==e.stages.length*2+e.bags.length*8+(e.events?.length||0)*4||!Number.isSafeInteger(e.spent)||e.spent<0||e.spent>e.earned||
     !Number.isInteger(e.rerolls)||e.rerolls<0||e.rerolls>3||e.rerolls*5>e.spent||e.settled!==false||e.banked!==0)throw Error('Invalid parts ledger');
  const c=e.caravan;
  if(c!==null&&(!c||![5,10,15].includes(c.stage)||!e.bags.includes(c.stage)||!Number.isFinite(c.x)||!Number.isFinite(c.y)||
    c.x<0||c.x>WORLD||c.y<0||c.y>WORLD||typeof c.heal!=='boolean'||typeof c.reroll!=='boolean'))throw Error('Invalid caravan');
}
function economyWallet(){const e=P.economy;return e&&!e.settled?e.earned-e.spent:0;}
function economyCampBalance(){return campProfile.parts;}
function economyRangeTier(){return campProfile.rangeTier;}
function creditRunParts(stage,bag=false){
  const e=P.economy;
  if(!e||e.settled||P.testRun&&!campTestProgressAllowed())return 0;
  const events=bag?e.bags:e.stages;
  if(events.includes(stage))return 0;
  events.push(stage);
  const amount=bag?8:2;e.earned+=amount;
  return amount;
}
function creditEventParts(stage){
  const e=P.economy;
  if(!e||e.settled||P.testRun&&!campTestProgressAllowed()||stage!==P.stage||![2,7,12,17].includes(stage)||e.events.includes(stage))return 0;
  e.events.push(stage);e.earned+=4;
  return 4;
}
function settleRunParts(){
  const e=P.economy;if(!e||e.settled)return;
  const amount=P.testRun&&!campTestProgressAllowed()?0:economyWallet();
  const previous=campDraft||campProfile,next={...previous};
  if(amount&&!campReadOnly){
    next.parts=Math.min(1e9,next.parts+amount);
    if(!saveCamp(next))campDraft=next;
    e.banked=next.parts-previous.parts;
  }
  e.settled=true;
}
function buyRangeTier(expectedTier){
  if(Playables.blocked||campReadOnly)return false;
  if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>buyRangeTier(expectedTier),true);
  const next=campDraft||campProfile,cost=ECONOMY_PRICES.range[next.rangeTier];
  if(expectedTier!==next.rangeTier||cost===undefined||next.parts<cost)return false;
  return saveCamp({...next,parts:next.parts-cost,rangeTier:next.rangeTier+1});
}
const ARMOURY_HITS=8;
function rangeBounty(profile=campProfile){
  const tier=profile.buildings?.armoury;
  const amount=tier?campBuildingBenefit('armoury',tier):0;
  const day=amount?contractDay():-1,claim=profile.rangeClaim;
  // Sharing the claim across both modes also prevents collecting again after an upgrade.
  return {amount,target:ARMOURY_HITS,day,claimed:!!amount&&claim?.day>=day,paid:claim?.day===day?claim.paid:0};
}
function rangeResultValid(hits,points){
  return Number.isSafeInteger(hits)&&hits>=1&&hits<=1000&&Number.isSafeInteger(points)&&points>=0&&points<=hits*6;
}
function rangeRecords(profile,hits,points){
  const rangeBest=Math.max(profile.rangeBest,hits),rangeScoreBest=Math.max(profile.rangeScoreBest||0,points);
  if(rangeBest===profile.rangeBest&&rangeScoreBest===(profile.rangeScoreBest||0))return profile;
  return {...profile,rangeBest,rangeScoreBest};
}
function recordRangeBest(hits,points=0){
  if(!rangeResultValid(hits,points)||Playables.blocked||campReadOnly)return false;
  const profile=campDraft||campProfile,next=rangeRecords(profile,hits,points);
  if(next===profile)return false;
  if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>recordRangeBest(hits,points));
  return saveCamp(next);
}
// Only the timer ending in the range calls this. Keep the claim, wallet and
// optional drill record in one save, even when a campaign is paused in the menu.
function settleRangeRound(hits,points,rhythm){
  if(!rangeResultValid(hits,points)||typeof rhythm!=='boolean'||Playables.blocked||campReadOnly)return 0;
  if(typeof canChangeCampSite==='function'&&!canChangeCampSite())return 0;
  const profile=campDraft||campProfile;
  if(rhythm?(hits>RANGE_RHYTHM_CHART.length||points<hits*2||points>hits*3):profile.rangeTier!==2)return 0;
  const task=rangeBounty(profile);
  const paid=hits>=task.target&&!task.claimed?Math.min(task.amount,1e9-profile.parts):0;
  if(!paid){
    if(!rhythm)recordRangeBest(hits,points);
    return 0;
  }
  if(!runSaveDepth&&Playables.storage.transaction)return runSaveAction(()=>settleRangeRound(hits,points,rhythm));
  const records=rhythm?profile:rangeRecords(profile,hits,points);
  const next={...records,parts:profile.parts+paid,rangeClaim:{day:task.day,paid}};
  if(!saveCamp(next)){campDraft=next;return 0;}
  return paid;
}
