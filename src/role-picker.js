"use strict";
// This drill is visual only. It never simulates hits or edits the active run.
function drawRolePreview(now,force=false){
 const canvas=document.getElementById('rolePreview');if(!canvas)return;
 const reduced=(typeof menuMotionQuery!=='undefined'&&menuMotionQuery?.matches)||visualFX('lowFX');
 if(!force&&(reduced||now-arsenalPreviewLast<50))return;
 arsenalPreviewLast=now;
 const g=canvas.getContext('2d'),id=campProfile.role,scout=id==='scout',assault=id==='assault';
 const t=reduced?.42:now/1000,cycle=t%3.8,flash=id==='guard'&&!reduced&&cycle>2.65&&cycle<3.05?(3.05-cycle)*1000:0;
 const volley=assault&&!reduced&&cycle<2.4&&cycle%.45<.08;
 g.save();g.scale(2,2);g.vackyStableSketch=true;g.clearRect(0,0,200,200);
 // The signal flag carries the same insignia as the role selector.
 const tint=HERO_ROLES[id].color;
 g.lineJoin='round';g.lineCap='round';
 g.fillStyle='#edcd83';g.beginPath();g.arc(147,50,24,0,7);g.fill();
 g.fillStyle='#dbd3ad';g.beginPath();g.moveTo(0,90);g.lineTo(32,79);g.lineTo(83,111);
 g.lineTo(146,81);g.lineTo(198,107);g.lineTo(198,151);g.lineTo(0,151);g.fill();
 g.fillStyle='#ccc49e';g.beginPath();g.moveTo(0,104);g.quadraticCurveTo(100,145,200,109);g.lineTo(200,150);g.lineTo(0,150);g.fill();
 g.fillStyle='#e7d8b2';g.fillRect(0,145,200,55);
 g.fillStyle='#79674724';g.beginPath();g.ellipse(94,168,92,14,0,0,7);g.fill();
 g.lineWidth=3.5;g.strokeStyle='#7b6040';sline(g,17,28,17,156);
 const flutter=Math.sin(t*3)*2;
 g.beginPath();g.moveTo(17,34);g.lineTo(62+flutter,37);g.lineTo(61+flutter,88);g.lineTo(40,79);g.lineTo(17,85);g.closePath();
 g.fillStyle=tint;g.fill();g.lineWidth=2;g.stroke();drawRoleInsignia(g,id,39+flutter/2,57,38);
 for(const [x,y] of [[37,165],[63,183],[164,157],[137,185]]){
  g.strokeStyle='#9e9c72';g.lineWidth=1.6;sline(g,x-4,y-5,x,y);sline(g,x,y,x+2,y-6);
 }
 const gait=scout?t*10:Math.sin(t*2)*.28,x=104-(volley?3:0),y=166+(scout?Math.sin(t*20)*1.6:0);
 g.save();g.translate(x,y);g.scale(1.95,1.95);
 drawRoleWorld(g,{role:id,x:0,y:-17,hp:5,runMs:t*1000,roleState:{moving:scout,dx:1,dy:0,burst:assault?3100:0,shield:flash?25000:0,flash}});
 g.restore();
 const gear={_w:campProfile.weapon,_campStyle:campProfile.style,_holdWeapon:true,helm:0,jacket:0,gloves:0,boots:0,cape:0,gun:0,clip:0};
 drawHero(g,x,y,1,gait,gear,2.1,0,volley?1:0,{lean:scout?.11:0,headTilt:Math.sin(t*2)*.02});
 g.restore();
}
function renderRolePicker(content){
 const id=campProfile.role,role=HERO_ROLES[id],page=campNode('div',undefined,'role-picker');
 content.appendChild(page);
 const banner=campNode('div',undefined,'role-banner role-'+id);
 const scene=campNode('canvas');scene.id='rolePreview';scene.width=scene.height=400;scene.setAttribute('aria-hidden','true');
 banner.appendChild(scene);
 const info=campNode('div',undefined,'role-info');info.setAttribute('aria-live','polite');
 info.appendChild(campNode('small',campText('nextRunShort')));
 info.appendChild(campNode('strong',heroRoleName(id)));
 info.appendChild(campNode('span',gameText(...role.skill),'role-perk'));
 info.appendChild(campNode('span',gameText(...role.trade),'role-trade'));
 banner.appendChild(info);page.appendChild(banner);
 const list=campNode('div',undefined,'role-options');list.setAttribute('role','group');list.setAttribute('aria-label',campText('roles'));
 for(const [key,details] of Object.entries(HERO_ROLES)){
  const b=campNode('button',undefined,'role-choice role-'+key);b.id='role-'+key;b.type='button';
  b.disabled=campReadOnly;b.setAttribute('aria-pressed',String(key===id));
  b.setAttribute('aria-label',[heroRoleName(key),gameText(...details.skill),gameText(...details.trade)].join(' · '));
  const icon=campNode('canvas');icon.width=icon.height=144;icon.setAttribute('aria-hidden','true');
  drawRoleInsignia(icon.getContext('2d'),key,72,72,138);
  b.appendChild(icon);b.appendChild(campNode('span',heroRoleName(key)));
  b.onclick=()=>{
   if(!campPanelActive||campActiveSection!=='campEquipment'||campArsenalView!=='roles'||document.getElementById(b.id)!==b||
      Playables.blocked||campReadOnly||campProfile.role===key)return;
   if(campChoose('role',key))menuScenePainted=false;
   refreshCampMenu();document.getElementById(b.id)?.focus({preventScroll:true});
  };
  list.appendChild(b);
 }
 page.appendChild(list);
 if(typeof menuHasRun!=='undefined'&&menuHasRun&&P.role!==id){
  page.appendChild(campNode('div',gameText('В текущем забеге','Current run')+' · '+heroRoleName(P.role),'role-current'));
 }
 drawRolePreview(0,true);
}
