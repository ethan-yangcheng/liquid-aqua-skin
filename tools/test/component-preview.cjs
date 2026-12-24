// Original UI, synthetic gateway, no external writes or device commands.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
const p=await b.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block'}),errors=[];
p.on('pageerror',e=>errors.push(e.message));
const profile={title:'甜甜萃',target_weight:100,steps:[{name:'预浸',pump:'flow',flow:3,temperature:93,seconds:8},{name:'萃取',pump:'pressure',pressure:6,temperature:93,seconds:35}]};
await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin==='http://127.0.0.1:4186'&&!/^\/(api|ws)\//.test(u.pathname))return r.continue();
let body={};if(u.pathname==='/api/v1/profiles')body=[{id:'preview',profile,isDefault:true}];
if(u.pathname==='/api/v1/workflow')body={profile,context:{targetDoseWeight:18,targetYield:100}};
if(/\/(shots|beans|devices|plugins|grinders)$/.test(u.pathname))body=[];
return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});});
await p.addInitScript(()=>{localStorage.setItem('aurora_prefs',JSON.stringify({lang:'zh',fx:true}));window.WebSocket=class{static OPEN=1;constructor(){this.readyState=3}close(){}send(){}}});
await p.goto('http://127.0.0.1:4186/index.html');await p.waitForTimeout(1500);
await p.evaluate(()=>{
state.machine={state:'idle',substate:'ready'};state.connected=true;state.scaleConnected=true;state.scaleName='BM-ESP';state.groupTemp=93;state.mixTemp=92.8;state.targetGroupTemp=93;
state.devices=[{id:'de1',type:'machine',name:'Decent DE1',state:'connected'},{id:'plugin:timemore-esp.reaplugin:esp:AA:BB',type:'scale',name:'BM-ESP',state:'connected',connectionRole:'primary'}];
updateConnUI('on');updateMachineUI();updateScaleUI();syncHdrState();updateShotBtn();
syncShotLock();
settings.doseIn=18;settings.doseOut=100;syncRecipe();
chartReviewing=true;chartReviewLabel='本曲线上次实际萃取';const start=Date.now()-43000;
['t','wt','pressure','flow','wflow','weight','frame','groupTemp','mixTemp','targetGroup','targetMix','targetPressure','targetFlow'].forEach(k=>chart[k]=[]);
for(let i=0;i<=86;i++){let s=i/2;chart.t.push(start+s*1000);chart.wt.push(start+s*1000);chart.pressure.push(s<8?s/4:6-(s-8)*.04);chart.flow.push(s<8?3:2+Math.sin(s)*.03);chart.wflow.push(s<8?0:2.3);chart.weight.push(s<8?0:(s-8)*2.3);chart.frame.push(s<8?0:1);chart.groupTemp.push(93);chart.mixTemp.push(92.8);chart.targetGroup.push(93);chart.targetMix.push(93);chart.targetPressure.push(6);chart.targetFlow.push(3)}drawChart();
});
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
if(await p.locator('#recipeNormal .ms-btn').first().evaluate(e=>getComputedStyle(e).boxShadow==='none'))throw Error('Raised recipe keys missing');
await p.evaluate(()=>{
 syncShotSum();syncAux();
 const units=[...document.querySelectorAll('.hdr-aux .header-unit')];
 if(units.length<3||units.some(e=>getComputedStyle(e).fontSize!=='11px'))throw Error('Header units inconsistent');
 const tank=document.getElementById('tankCard').getBoundingClientRect();
 document.querySelectorAll('#tankCard .ht-l').forEach(e=>{if(e.getBoundingClientRect().right>tank.right-4)throw Error('Tank label clipped');});
 const tag=document.querySelector('.cc-tags .car-tag');if(tag&&getComputedStyle(tag).borderRadius!=='10px')throw Error('Tag radius');
 const fav=document.querySelector('.cc-actions .cur-fav').getBoundingClientRect(),list=document.querySelector('.cc-actions .list-btn').getBoundingClientRect();
 if(Math.abs(fav.width-list.width)>.1||Math.abs(fav.height-list.height)>.1)throw Error('Favourite/list size mismatch');
 if(!document.querySelector('.timer-row svg.flat-clock'))throw Error('Flat clock icon missing');
});
const out=path.resolve('output/playwright');fs.mkdirSync(out,{recursive:true});
await p.screenshot({path:path.join(out,'original-finish-main.png'),fullPage:true});
await p.locator('#btnConnect').screenshot({path:path.join(out,'original-finish-devices.png')});
await p.locator('#recipeNormal').screenshot({path:path.join(out,'original-finish-controls.png')});
await p.screenshot({path:path.join(out,'hifi-light-main.png'),fullPage:true});
await p.locator('header').screenshot({path:path.join(out,'hifi-light-header.png')});
await p.evaluate(()=>{state.machine.state='sleeping';updateShotBtn();});
await p.locator('#btnSleep').screenshot({path:path.join(out,'hifi-switch-asleep.png')});
await p.evaluate(()=>{state.machine.state='idle';updateShotBtn();});
await p.evaluate(()=>{document.body.classList.add('night');drawChart();});
await p.waitForTimeout(300);
await p.screenshot({path:path.join(out,'hifi-dark-main.png'),fullPage:true});
await p.locator('#recipeNormal').screenshot({path:path.join(out,'hifi-dark-controls.png')});
for(const theme of ['light','dark']){
 await p.evaluate(theme=>{document.body.classList.toggle('night',theme==='dark');},theme);
 for(const [name,open] of [['settings','openSettingsPage'],['beans','openBeanModal'],['profiles','openEditPage'],['history','openShotLog']]){
  await p.evaluate(open=>window[open](),open);await p.waitForTimeout(350);
  await p.screenshot({path:path.join(out,'hifi-'+theme+'-'+name+'.png'),fullPage:true});
  await p.evaluate(()=>{document.querySelectorAll('.editpage.show,.overlay.show').forEach(e=>e.classList.remove('show'));afterPageChange();});
 }
}
await p.evaluate(async()=>{
 await document.fonts.load('26px "Liquid Dot Numbers Compact"');
 const c=document.createElement('canvas').getContext('2d');c.font='26px "Liquid Dot Numbers Compact"';
 if(!(c.measureText('1').width<c.measureText('8').width))throw Error('Compact 1 spacing not applied');
 c.font='30px "Liquid Dot Numbers Heavy"';if(Math.abs(c.measureText('1').width-c.measureText('8').width)>.01)throw Error('Live readings no longer fixed width');
});
await p.evaluate(()=>{document.body.classList.remove('night');document.querySelector('link[href="hifi-finish.css"]').disabled=true;drawChart();});
await p.evaluate(()=>{document.querySelector('link[href="component-finish.css"]').disabled=true});
await p.screenshot({path:path.join(out,'original-before-main.png'),fullPage:true});
if(errors.length)throw Error(errors.join('\n'));console.log('PASS original UI preview; all gateway requests intercepted; no page errors');await b.close();
})().catch(e=>{console.error(e);process.exitCode=1});
