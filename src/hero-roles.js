"use strict";
// A preference belongs to the camp. The active role and its timers belong to one run.
const HERO_ROLES={
 standard:{name:['Универсал','All-rounder'],color:'#526846',
  skill:['Базовые характеристики','Base stats'],
  trade:['Без ограничений','No penalties']},
 assault:{name:['Штурмовик','Assault'],color:'#af552d',
  skill:['4 врага → +25% темпа огня на 4 с','4 kills → +25% fire rate for 4s'],
  trade:['−10% дальности','−10% range']},
 guard:{name:['Страж','Guardian'],color:'#396983',
  skill:['Щит на 1 удар. Восстановление за 25 с без урона','Block 1 hit. Recharge after 25s without damage'],
  trade:['−8% скорости','−8% speed']},
 scout:{name:['Разведчик','Scout'],color:'#28786b',
  skill:['+10% скорости · В движении +35% к зарядке ульты','+10% speed · +35% passive ult charge while moving'],
  trade:['−1 сердце','−1 max HP']}
};
const ROLE_BURST_MS=4000,ROLE_SHIELD_MS=25000;
function validHeroRole(id){return typeof id==='string'&&Object.hasOwn(HERO_ROLES,id);}
function heroRoleName(id){return gameText(...HERO_ROLES[validHeroRole(id)?id:'standard'].name);}
function setRunRole(id,state){
 P.role=validHeroRole(id)?id:'standard';
 P.roleState={kills:state?.kills??0,burst:state?.burst??0,shield:state?.shield??0,flash:0,moving:false,dx:0,dy:0};
}
function saveRunRole(player){
 const {kills,burst,shield}=P.roleState;
 player.role=P.role;player.roleState={kills,burst,shield};
}
function validateRunRole(player){
 if(!Object.hasOwn(player,'role')&&!Object.hasOwn(player,'roleState'))return;
 const s=player.roleState;
 if(!validHeroRole(player.role)||!s||typeof s!=='object'||Array.isArray(s)||
    !Number.isInteger(s.kills)||s.kills<0||s.kills>3||
    !Number.isFinite(s.burst)||s.burst<0||s.burst>ROLE_BURST_MS||
    !Number.isFinite(s.shield)||s.shield<0||s.shield>ROLE_SHIELD_MS||
    (s.kills&&s.burst)||(player.role!=='assault'&&(s.kills||s.burst))||
    (player.role!=='guard'&&s.shield))throw Error('Invalid hero role');
}
// Always scale a fresh gear calculation. Levelling up or picking up a drop cannot stack perks.
function applyRoleStats(stats){
 if(P.role==='assault')stats.range*=.9;
 if(P.role==='guard')stats.speed*=.92;
 if(P.role==='scout'){stats.speed*=1.1;stats.hpMax=Math.max(1,stats.hpMax-1);}
 return stats;
}
function roleOnKill(){
 const s=P.roleState;
 if(P.role!=='assault'||!s||s.burst>0||ult.on||dragonFinale)return;
 if(++s.kills===4){
  s.kills=0;s.burst=ROLE_BURST_MS;
  pops.push({x:P.x,y:P.y-48,txt:gameText('ТЕМП +25%','FIRE RATE +25%'),life:1,col:'#a9471e'});
 }
}
function guardIntercept(){
 const s=P.roleState,ready=s.shield<=0;
 s.shield=ROLE_SHIELD_MS;
 if(!ready)return false;
 P.hurt=P.iframe;s.flash=400;
 pops.push({x:P.x,y:P.y-48,txt:gameText('БЛОК','BLOCK'),life:1,col:'#235679'});
 if(typeof requestRunCheckpoint==='function')requestRunCheckpoint();
 return true;
}
function updateRoleTimers(dt){
 const s=P.roleState;
 if(!s)return;
 if(s.burst>0&&!ult.on&&!dragonFinale)s.burst=Math.max(0,s.burst-dt);
 if(s.flash>0)s.flash=Math.max(0,s.flash-dt);
 if(s.shield>0){
  s.shield=Math.max(0,s.shield-dt);
  if(!s.shield)pops.push({x:P.x,y:P.y-48,txt:gameText('ЩИТ ГОТОВ','SHIELD READY'),life:1,col:'#235679'});
 }
}
function scoutMovement(dt,oldX,oldY,walked){
 const s=P.roleState,dx=P.x-oldX,dy=P.y-oldY;
 s.moving=walked&&!ult.on&&!dragonFinale&&dx*dx+dy*dy>.0001;
 if(!s.moving)return;
 s.dx=dx;s.dy=dy;
 // Bonus applies only to passive charge, never to kill, item or boss bonuses.
 ult.charge=Math.min(ULT_FULL,ult.charge+dt*.35);
}
