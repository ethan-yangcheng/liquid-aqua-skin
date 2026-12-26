'use strict';
const {chromium}=require('playwright'),assert=require('assert/strict'),fs=require('fs');
const base=process.env.SKIN_PREVIEW_URL||'http://127.0.0.1:4186';
const ESP='plugin:timemore-esp.reaplugin:esp:AA:BB';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 fs.mkdirSync('output/playwright/esp-timing',{recursive:true});let checks=0;
 try{for(const width of [1280,820])for(const theme of ['light','dark']){
  const ctx=await browser.newContext({viewport:{width,height:width===1280?800:1180},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[],requests=[];
  let now=Date.now(),status={version:'0.2.1',timerControl:'penetration',devices:[]},settings={},devices=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin===base&&!/^\/(api|ws)\//.test(u.pathname))return route.continue();
   requests.push({path:u.pathname,method:req.method(),body:req.postDataJSON()});
   let body={};
   if(u.pathname==='/api/v1/plugins/timemore-esp.reaplugin/status')body=status;
   if(u.pathname==='/api/v1/settings'){if(req.method()==='POST')Object.assign(settings,req.postDataJSON());body=settings;}
   if(u.pathname==='/api/v1/devices')body=devices;
   if(u.pathname==='/api/v1/devices/disconnect')devices.forEach(d=>{if(d.id===req.postDataJSON().deviceId)d.state='disconnected';});
   if(u.pathname==='/api/v1/devices/connect')devices.forEach(d=>{if(d.id===req.postDataJSON().deviceId)d.state='connected';});
   if(/\/(profiles|plugins|beans|grinders)$/.test(u.pathname))body=[];
   if(u.pathname==='/api/v1/shots')body={items:[]};
   return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
  });
  await p.addInitScript(({theme,now})=>{localStorage.setItem('aurora_prefs',JSON.stringify({lang:'zh',night:theme==='dark',fx:true}));window.__clock=now;Date.now=()=>window.__clock;window.WebSocket=class{static OPEN=1;constructor(){this.readyState=3}close(){}send(){}};},{theme,now});
  await p.goto(base+'/index.html');await p.waitForTimeout(1600);
  const start=now-4000,cycle={id:'cup-1',startedAt:new Date(start).toISOString(),saved:false,penetrationSeconds:null};
  status.devices=[{deviceId:ESP,connected:true,mode:'espresso',phaseRaw:2,penetrationStateRaw:2,penetrationSeconds:4,brewSeconds:0,lastDataAt:new Date(now).toISOString(),cycle}];
  await p.evaluate(({ESP,start})=>{state.connected=true;state.scaleConnected=true;state.scaleName='BM-ESP';state.scaleWeight=12.3;state.devices=[{id:ESP,type:'scale',name:'BM-ESP',connectionRole:'primary',state:'connected'}];gwSettings.preferredScaleId=ESP;state.machine={state:'espresso',substate:'preinfusion'};state.shotStart=start;state.shotRunning=true;state.shotPourEnd=null;updateScaleUI();updateShotBtn();updateConnUI('on');ESP_TIMING.begin();},{ESP,start});
  await p.waitForFunction(()=>document.getElementById('espPenTime').textContent==='0:04');
  assert.equal(await p.locator('#timerBig').textContent(),'0:04');checks++;
  await p.evaluate(()=>{state.scaleWeight=100;updateScaleUI();});
  assert(await p.evaluate(()=>{var a=document.getElementById('weightTap').getBoundingClientRect(),b=document.querySelector('#weightTap .lt-val').getBoundingClientRect();return b.right<=a.right+1&&b.left>=document.getElementById('wsConnect').getBoundingClientRect().right;}),'100g fits beside switch');checks++;
  assert.equal(await p.evaluate(()=>{var original=doTare,count=0;doTare=()=>count++;document.querySelector('#wsConnect span').dispatchEvent(new MouseEvent('click',{bubbles:true}));doTare=original;return count;}),0,'disabled switch never bubbles into tare');
  now+=8000;status.devices[0]={...status.devices[0],phaseRaw:3,penetrationStateRaw:3,penetrationSeconds:6,brewSeconds:6,lastDataAt:new Date(now).toISOString(),cycle:{...cycle,penetrationSeconds:6}};
  await p.evaluate(now=>{__clock=now;state.machine.substate='pouring';},now);await p.evaluate(()=>ESP_TIMING.poll());
  await p.waitForFunction(()=>document.getElementById('espPenTime').textContent==='0:06');
  assert.equal(await p.locator('#timerBig').textContent(),'0:12');checks++;
  await p.evaluate(()=>openMonitor(false));await p.waitForTimeout(80);
  assert.equal(await p.locator('#monPenTime').textContent(),'0:06');assert.equal(await p.locator('#monTimer').textContent(),'0:12');checks++;
  await p.waitForTimeout(400);await p.screenshot({path:`output/playwright/esp-timing/${width}-${theme}-monitor.png`});await p.evaluate(()=>closeMonitor(true));await p.waitForTimeout(450);
  now=start+23000;status.devices[0].lastDataAt=new Date(now).toISOString();
  await p.evaluate(now=>{__clock=now;state.shotPourEnd=now;state.shotRunning=false;state.machine={state:'idle'};ESP_TIMING.end();updateMachineUI();updateShotBtn();},now);
  assert.equal(await p.locator('#espPenTime').textContent(),'0:06');assert.equal(await p.locator('#timerBig').textContent(),'0:23');checks++;
  await p.screenshot({path:`output/playwright/esp-timing/${width}-${theme}-main.png`});
  await p.locator('.live-row').screenshot({path:`output/playwright/esp-timing/${width}-${theme}-readings.png`});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);checks++;
  await p.evaluate(()=>{state.scaleConnected=false;updateScaleUI();});
  assert.equal(await p.locator('#espPenBox').isVisible(),false,'disconnected ESP uses single timer');checks++;
  await p.evaluate(()=>{state.scaleConnected=true;updateScaleUI();});
  const before=requests.filter(r=>r.path.includes('timemore-esp.reaplugin')).length;
  await p.evaluate(()=>{state.devices=[{id:'bookoo',name:'BOOKOO Mini',type:'scale',state:'connected',connectionRole:'primary'}];gwSettings.preferredScaleId='bookoo';state.scaleName='BOOKOO Mini';updateScaleUI();});
  assert.equal(await p.locator('#espPenBox').isVisible(),false);await p.evaluate(()=>ESP_TIMING.poll());
  assert.equal(requests.filter(r=>r.path.includes('timemore-esp.reaplugin')).length,before);checks++;
  devices=[{id:'bookoo',type:'scale',name:'BOOKOO Mini',state:'connected',connectionRole:'primary'}];settings.preferredScaleId='bookoo';
  await p.evaluate(()=>toggleBrewScale());
  assert(requests.some(r=>r.path==='/api/v1/devices/disconnect'&&r.body.deviceId==='bookoo'));
  assert.equal(settings.preferredScaleId,null);checks++;
  await p.evaluate(()=>{state.scaleConnected=false;updateScaleUI();});assert.equal(await p.locator('#wsConnect').getAttribute('aria-checked'),'false');checks++;
  await p.evaluate(()=>toggleBrewScale());
  assert(requests.some(r=>r.path==='/api/v1/devices/connect'&&r.body.deviceId==='bookoo'&&r.body.connectionRole==='primary'));checks++;
  assert(requests.filter(r=>r.path.includes('timemore-esp.reaplugin')).every(r=>r.method==='GET'),'timing view is read-only');
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS',width,theme,'dual timer, sum clock, monitor, Bookoo fallback, switches and no page errors');
 }
 console.log('PASS',checks,'ESP UI checks; all gateway traffic intercepted');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
