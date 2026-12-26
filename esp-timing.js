/* ESP extended timing is read-only. Machine/Scale controllers own all commands. */
(function(root){
 'use strict';
 var PREFIX='plugin:timemore-esp.reaplugin:esp:';
 function model(){return {start:null,end:null,cycle:null,blocked:null,pen:null,frozen:false,ready:false,reason:'waiting',resume:false};}
 function begin(m,start,resume){m.blocked=m.cycle;m.cycle=null;m.start=start;m.end=null;m.pen=0;m.frozen=false;m.ready=false;m.reason='waiting';m.resume=!!resume;}
 function accept(m,status,device,now){
  if(!status||status.timerControl!=='penetration'){m.ready=false;m.reason='policy';return false;}
  if(!device||!device.connected){m.ready=false;m.reason='offline';return false;}
  if(!device.cycle){m.ready=false;m.reason=status.version==='0.2.0'?'upgrade':'waiting';return false;}
  if(m.start===null)return false;
  var c=device.cycle,at=Date.parse(c.startedAt),sample=Date.parse(device.lastDataAt);
  if(!isFinite(at)||!isFinite(sample)||now-sample>3500||sample-now>5000){m.ready=false;m.reason='stale';return false;}
  if(m.start!=null){
   if(c.id===m.blocked)return false;
   if(!m.cycle&&c.saved)return false;
   if(at<m.start-3000&&!(m.resume&&!c.saved&&[2,3,4].indexOf(device.phaseRaw)>=0))return false;
  }
  var p=device.penetrationStateRaw===3?c.penetrationSeconds:device.penetrationSeconds;
  if(!Number.isFinite(p)||p<0||p>3599||[2,3].indexOf(device.penetrationStateRaw)<0)return false;
  if(m.cycle&&m.cycle!==c.id)return false;
  m.cycle=c.id;m.pen=p;m.frozen=device.penetrationStateRaw===3;
  m.ready=true;m.reason=device.controlError?'error':'';
  if(m.resume&&m.start!=null&&at<m.start-3000){m.start=at;m.resume=false;}
  return true;
 }
 function matchDevice(devices,id){var physical=id.indexOf(PREFIX)===0?id.slice(PREFIX.length):null;
  return (devices||[]).filter(function(d){if(!d||typeof d.deviceId!=='string')return false;
   var candidate=d.deviceId.indexOf(PREFIX)===0?d.deviceId.slice(PREFIX.length):d.deviceId;
   return d.deviceId===id||!!(physical&&candidate.toLowerCase()===physical.toLowerCase());})[0]||null;}
 var publicAPI={model:model,begin:begin,accept:accept,matchDevice:matchDevice};
 if(typeof module!=='undefined'&&module.exports)module.exports=publicAPI;
 if(!root.document)return;
 var m=model(),selected='',epoch=0,busy=false,lastReceived=0,kind='',seenIdle=false,seenShot=false,localShot=null;
 function put(el,value){if(el&&el.textContent!==value)el.textContent=value;}
 function context(){if(typeof state==='undefined')return null;var d=brewScaleOf(state.devices),id=d&&d.id||((gwSettings||{}).preferredScaleId)||'';
  if(!id)id=prefs.brewSwitchLastId||'';
  return {id:id,esp:id.indexOf(PREFIX)===0&&!!d&&d.state==='connected',online:!!state.scaleConnected,machine:state.machine&&state.machine.state,
   paused:!!_asleep||document.hidden,start:state.shotStart,end:state.shotPourEnd};}
 function select(c){if(selected===c.id)return;selected=c.id;epoch++;m=model();lastReceived=0;kind='';localShot=null;}
 function total(c){var start=m.start!=null?m.start:c.start;
  return start?Math.max(m.pen||0,0,Math.floor(((m.end||c.end||Date.now())-start)/1000)):0;}
 function paint(){var c=context();if(!c||c.paused)return;select(c);
  if(state.connected&&c.machine==='idle'&&!seenShot)seenIdle=true;
  if(c.machine==='espresso'&&c.start&&localShot!==c.start){localShot=c.start;kind='espresso';begin(m,c.start,!seenIdle&&!seenShot);seenShot=true;epoch++;}
  var auxiliary=['steam','hotWater','flush'].indexOf(c.machine)>=0||kind==='aux';
  var show=c.esp&&c.online&&!auxiliary,row=document.getElementById('dualTimerRow');if(!row)return;
  row.classList.toggle('esp-dual',show);
  document.getElementById('espPenBox').hidden=!show;document.getElementById('espTotalLabel').hidden=!show;
  var mon=document.getElementById('monEspPen');if(mon)mon.hidden=!show;
  var title=t('espTimingWait');
  if(!c.online){m.ready=false;m.reason='offline';}
  else if(lastReceived&&Date.now()-lastReceived>3500){m.ready=false;m.reason='stale';}
  if(m.reason==='policy')title=t('espTimingEnable');else if(m.reason==='upgrade')title=t('espTimingUpgrade');
  else if(m.reason==='stale'||m.reason==='offline')title=t('espTimingOffline');
  else if(m.ready)title=t(m.frozen?'espTimingHeld':'espTimingRunning');
  var retained=m.frozen&&m.end!==null;
  var value=m.ready||retained?mmss(m.pen):m.start!==null&&m.reason==='waiting'?'0:00':'—';
  if(retained&&!m.ready)title=t('espTimingHeld')+' · '+title;
  var p=document.getElementById('espPenTime');put(p,value);p.classList.toggle('held',m.frozen);p.title=title;
  document.getElementById('espPenBox').setAttribute('aria-label',t('espPenetration')+' '+value+' · '+title);
  if(show){put(document.getElementById('timerBig'),mmss(total(c)));
   put(document.getElementById('monTimer'),mmss(total(c)));
   put(document.getElementById('monTimerLbl'),t('espTotal'));
   put(document.getElementById('monPenTime'),value);}
  var sw=document.getElementById('wsConnect');if(sw){sw.hidden=false;sw.setAttribute('role','switch');sw.setAttribute('aria-checked',String(c.online));
   sw.setAttribute('aria-label',t(c.online?'espScaleDisconnect':'espScaleConnect'));sw.title=(brewScaleName()||t('rdNoScale'))+' · '+t(c.online?'connStUp':'espScaleConnect');
   sw.classList.toggle('scale-on',c.online);sw.disabled=connLocked()||pouring();}
 }
 function pull(){var c=context();if(!c)return Promise.resolve();select(c);
  if(!c.esp||!c.online||c.paused||busy)return Promise.resolve();
  busy=true;var token=epoch,id=c.id,shot=c.start;
  return api('GET','/api/v1/plugins/timemore-esp.reaplugin/status',null,2500).then(function(s){
   var current=context();if(!current||!current.esp||!current.online||current.paused||token!==epoch||id!==current.id||shot!==current.start)return;
   lastReceived=Date.now();accept(m,s,matchDevice(s.devices,id),Date.now());paint();
  }).catch(function(){if(token===epoch){m.ready=false;m.reason='offline';paint();}}).then(function(){busy=false;});
 }
 publicAPI.refresh=paint;publicAPI.poll=pull;
 publicAPI.begin=function(){var c=context();if(!c)return;select(c);epoch++;
  if(c.machine==='espresso'){kind='espresso';localShot=c.start;begin(m,c.start,!seenIdle&&!seenShot);seenShot=true;}
  else {kind='aux';m=model();}paint();pull();};
 publicAPI.end=function(){if(kind==='espresso'){m.end=state.shotPourEnd||Date.now();paint();}};
 publicAPI.pause=function(){epoch++;m.ready=false;m.reason='waiting';};
 root.ESP_TIMING=publicAPI;
 function boot(){paint();pull();setInterval(function(){if(!document.hidden&&!_asleep){paint();pull();}},1000);
  document.addEventListener('visibilitychange',function(){epoch++;if(!document.hidden){paint();pull();}});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})(typeof window!=='undefined'?window:globalThis);
