// Light/dark, populated UI audit. All API traffic is synthetic; no hardware writes.
'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const base=process.env.SKIN_PREVIEW_URL||'http://127.0.0.1:4186';
const profile={title:'甜甜萃',target_weight:100,steps:[{name:'预浸',pump:'flow',flow:3,temperature:93,seconds:8},{name:'萃取',pump:'pressure',pressure:6,temperature:93,seconds:35}]};
const record={id:'audit-shot',timestamp:'2026-12-20T10:00:00',workflow:{profile,machine:{flowCalibration:1},context:{targetDoseWeight:18,targetYield:100,coffeeName:'耶加雪菲',coffeeRoaster:'示例烘焙'}},annotations:{actualDoseWeight:18,actualYield:100},measurements:[]};
for(let i=0;i<=172;i++){const sec=i/4,stamp=new Date(Date.UTC(2026,11,20,10,0)+sec*1000).toISOString();record.measurements.push({machine:{timestamp:stamp,state:{state:'espresso',substate:'pouring'},pressure:sec<8?2:6,flow:sec<8?3:2.4,profileFrame:sec<8?0:1,groupTemperature:93,mixTemperature:92.8},scale:{timestamp:stamp,weight:Math.max(0,sec-8)*2.8,weightFlow:sec<8?0:2.8}});}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 const out=path.resolve('output/playwright/hifi-audit');fs.mkdirSync(out,{recursive:true});const report=[],errors=[];
 try{for(const width of [1280,820,390])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:width===1280?800:1180},serviceWorkers:'block'}),p=await context.newPage();
  p.on('pageerror',e=>errors.push({width,theme,error:e.message}));
  await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base&&!/^\/(api|ws)\//.test(u.pathname))return r.continue();
   let body={};const q=u.pathname;
   if(q==='/api/v1/profiles')body=[{id:'audit-profile',profile,isDefault:true}];
   if(q==='/api/v1/workflow')body=record.workflow;
   if(q==='/api/v1/beans')body=[{id:'audit-bean',name:'耶加雪菲',roaster:'示例烘焙',archived:false,batches:[]}];
   if(q==='/api/v1/shots')body={items:[record]};
   if(q.startsWith('/api/v1/shots/'))body=record;
   if(/\/(devices|plugins|grinders)$/.test(q))body=[];
   if(q==='/api/v1/settings')body={chargingState:{batteryPercent:76,usbChargerOn:false}};
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
  });
  await p.addInitScript(({theme})=>{localStorage.setItem('aurora_prefs',JSON.stringify({lang:'zh',fx:true,night:theme==='dark'}));window.WebSocket=class{static OPEN=1;constructor(){this.readyState=3}close(){}send(){}}},{theme});
  await p.goto(base+'/index.html'+(width===390?'?phone=1':''));await p.waitForTimeout(600);
  if(width===390){
   for(const tab of ['status','log','bean','cam','set']){
    await p.evaluate(({tab,theme})=>{prefs.night=theme==='dark';applyNight();phoneGo(tab);},{tab,theme});await p.waitForTimeout(300);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'phone overflow');
    await p.screenshot({path:path.join(out,`${width}-${theme}-phone-${tab}.png`)});report.push({width,theme,name:'phone-'+tab});
   }
   await context.close();console.log(`PASS ${width}/${theme}: 5 phone pages`);continue;
  }
  await p.evaluate(({theme,record})=>{
   prefs.night=theme==='dark';applyNight();state.connected=true;state.machine={state:'idle',substate:'ready'};state.scaleConnected=true;state.groupTemp=93;state.mixTemp=92.8;state.targetGroupTemp=93;
   state.devices=[{id:'de1',type:'machine',name:'DE1',state:'connected'},{id:'bookoo-mini',name:'BOOKOO Mini',type:'scale',state:'connected',connectionRole:'primary'}];
   updateMachineUI();updateScaleUI();updateConnUI();updateShotBtn();syncShotLock();slFull[record.id]=record;
  },{theme,record});
  async function clear(){await p.evaluate(()=>{
   if(_monOpen)closeMonitor(true);if(_fcal)closeFlowCal();
   document.querySelectorAll('.editpage.show,.overlay.show').forEach(e=>e.classList.remove('show'));
   document.body.classList.remove('ep-list','ep-edit');_wf=null;afterPageChange();
  });}
  async function screen(name,action,capture=true){
   await clear();await p.evaluate(action);await p.waitForTimeout(220);await p.evaluate(()=>document.fonts.ready);
   const info=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,ink:getComputedStyle(document.body).getPropertyValue('--ink').trim(),panels:document.querySelectorAll('.editpage.show,.overlay.show').length}));
   assert.equal(info.overflow,false,`${width}/${theme}/${name}: horizontal overflow`);
   if(capture)await p.screenshot({path:path.join(out,`${width}-${theme}-${name}.png`)});
   report.push({width,theme,name,...info});
  }
  await screen('main',()=>{});
  await screen('monitor',()=>openMonitor(false));
  const cats=await p.evaluate(()=>SP_CATS.map(c=>c.id));
  for(const cat of cats){await screen('settings-'+cat,()=>openSettingsPage(),false);await p.evaluate(cat=>spSelect(cat),cat);await p.waitForTimeout(100);await p.screenshot({path:path.join(out,`${width}-${theme}-settings-${cat}.png`)});}
  await screen('profiles',()=>openEditPage());
  await screen('profile-editor',()=>{openEditPage();epSelect(allProfiles[0]);});
  await screen('beans',()=>openBeanModal());
  await screen('bean-editor',()=>{openBeanModal();bgSelectNew('bean');});
  await screen('history',()=>openShotLog());
  await screen('shot-detail',()=>{openShotLog();renderShotDetail(slFull['audit-shot']);});
  await screen('calibrator',()=>openFlowCal(slFull['audit-shot']));
  await screen('workflow',()=>openWorkflow());
  await screen('workflow-recipe',()=>{openWorkflow();wfPickKind('espresso');_wf.i=wfSteps().indexOf('recipe');renderWf();});
  await screen('keypad',()=>openKeypad('doseOut'));
  await screen('devices',()=>openConnModal());
  await screen('shot-feedback',()=>openDyeFor(slFull['audit-shot']));
  await screen('calibration-notice',()=>openAfcChangeNotice('甜甜萃',1,1.053));
  // Real navigation and control interactions, isolated from the gateway.
  await clear();await p.locator('#btnSettings').click();await p.waitForTimeout(220);
  assert.ok(await p.locator('#settingsPage').evaluate(e=>e.classList.contains('show')));
  await p.evaluate(()=>closeSettingsPage());await p.waitForTimeout(220);
  await p.evaluate(()=>{const before=settings.doseOut;adjust('doseOut',.5);if(!(settings.doseOut>before))throw Error('Yield adjustment failed');});
  await context.close();console.log(`PASS ${width}/${theme}: ${report.filter(r=>r.width===width&&r.theme===theme).length} page states`);
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({report,errors},null,2));
 assert.deepEqual(errors,[],'no runtime page errors');console.log(`PASS ${report.length} light/dark page states; populated fixtures; isolated navigation and yield controls`);
})().catch(e=>{console.error(e);process.exitCode=1});
