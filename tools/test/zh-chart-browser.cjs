// Offline integration checks. Requires playwright on NODE_PATH and a local
// static skin server (SKIN_PREVIEW_URL, default http://127.0.0.1:4179).
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const previewBase=process.env.SKIN_PREVIEW_URL||'http://127.0.0.1:4179';
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:'block'}),errors=[];
  const records=['A','B'].map((title,k)=>({id:'shot-'+title,workflow:{profile:{title}},measurements:[0,10,30].map((t,i)=>({machine:{timestamp:new Date(t*1000).toISOString(),state:{state:'espresso',substate:'pouring'},pressure:k?11:6,flow:2,profileFrame:0,groupTemperature:92},scale:{weight:i*10,weightFlow:2}}))}));
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin===previewBase&&!u.pathname.startsWith('/api/')&&!u.pathname.startsWith('/ws/')) return route.continue();
   // No request ever reaches a coffee machine or an external API.
   const p=u.pathname;
   let body={};
   if(/\/(devices|profiles|shots|plugins|beans|grinders)$/.test(p))body=[];
   const profile={title:'离线测试曲线',target_weight:40,steps:[{name:'萃取',pump:'pressure',pressure:6,flow:2,temperature:92,seconds:30,sensor:'coffee',transition:'fast'}]};
   if(p==='/api/v1/profiles')body=[{id:'offline-test',isDefault:false,profile}];
   if(p==='/api/v1/workflow')body={profile,context:{targetDoseWeight:18,targetYield:40}};
   if(p==='/api/v1/shots'&&u.searchParams.has('profileTitle'))body={items:records.filter(s=>s.workflow.profile.title===u.searchParams.get('profileTitle')).map(s=>({id:s.id,workflow:s.workflow}))};
   if(p.startsWith('/api/v1/shots/'))body=records.find(s=>s.id===decodeURIComponent(p.split('/').pop()))||{};
   return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.addInitScript(()=>{
   localStorage.setItem('aurora_prefs',JSON.stringify({lang:'zh',fx:false}));
   window.WebSocket=class{static OPEN=1;static CLOSED=3;constructor(){this.readyState=3;}close(){}send(){}};
  });
  await page.goto(process.env.SKIN_PREVIEW_URL||'http://127.0.0.1:4179');
  await page.waitForFunction(()=>typeof extractionAxes==='function'&&document.documentElement.lang==='zh-Hans');
  await page.evaluate(()=>document.fonts.ready);
  const metrics=await page.evaluate(()=>{
   const result={};
   for(const sel of ['.brand .hdr-clock','.dose-num','.set-name','.set-desc']){
    const el=document.querySelector(sel);if(el){const s=getComputedStyle(el);result[sel]={weight:s.fontWeight,size:s.fontSize,line:s.lineHeight,font:s.fontFamily};}
   }
   return result;
  });
  assert.equal(metrics['.brand .hdr-clock'].weight,'800');
  assert.equal(metrics['.dose-num'].weight,'800');
  await page.waitForFunction(()=>document.getElementById('doseInVal').classList.contains('dot-number'));
  await page.evaluate(()=>document.fonts.load('24px "Liquid Dot Numbers"','0123456789.:'));
  await page.evaluate(()=>document.fonts.load('40px "Liquid Dot Numbers Heavy"','0123456789.:'));
  const boldInk=await page.evaluate(()=>{
    function ink(f){const cv=document.createElement('canvas');cv.width=120;cv.height=120;const c=cv.getContext('2d');c.font='64px "'+f+'"';c.fillText('8',20,90);const p=c.getImageData(0,0,120,120).data;let n=0;for(let i=3;i<p.length;i+=4)n+=p[i];return n;}
    return ink('Liquid Dot Numbers Heavy')/ink('Liquid Dot Numbers');
  });
  assert.ok(boldInk>1.15,'the heavy font has visibly thicker dots, not just a CSS weight declaration');
  const dotCheck=await page.evaluate(async()=>{
   const result={loaded:document.fonts.check('24px "Liquid Dot Numbers"','100.0'),small:getComputedStyle(document.querySelector('.brand .hdr-clock')).fontFamily,
    large:getComputedStyle(document.getElementById('doseInVal')).fontFamily,unit:getComputedStyle(document.getElementById('doseInUnit')).fontFamily};
   const el=document.createElement('span');el.className='arbitrary-new-dialog-value';el.style.fontSize='14px';el.textContent='12.0';document.body.appendChild(el);
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   result.smallDynamic=el.classList.contains('dot-number');
   el.style.fontSize='15px';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   result.largeDynamic=el.classList.contains('dot-number');
   el.style.fontSize='14px';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   result.shrunk=el.classList.contains('dot-number');el.remove();
   const cv=document.createElement('canvas'),c=cv.getContext('2d');c.font='72px "Liquid Dot Numbers"';
   result.equalDigits=Math.abs(c.measureText('1111').width-c.measureText('8888').width)<0.01;
   result.dotsHaveInk=c.measureText('0123456789.:').actualBoundingBoxAscent>30;
   return result;
  });
  assert.ok(dotCheck.loaded&&dotCheck.large.includes('Liquid Dot Numbers'));
  assert.ok(dotCheck.small.includes('Liquid Dot Numbers Heavy')&&!dotCheck.unit.includes('Liquid Dot Numbers'));
  assert.equal(metrics['.brand .hdr-clock'].size,'30px');
  assert.ok(!dotCheck.smallDynamic&&dotCheck.largeDynamic&&!dotCheck.shrunk);
  assert.ok(dotCheck.equalDigits&&dotCheck.dotsHaveInk,'valid visible font with stable digit widths');
  const exceptions=await page.evaluate(()=>{
   const out={};for(const sel of ['#doseInVal','#doseOutVal','#ratioTag','#brewTempVal','#shotSum','#doseInUnit','.dose-lbl']){
    out[sel]=getComputedStyle(document.querySelector(sel)).fontFamily;
   }return out;
  });
  for(const sel of ['#doseInVal','#doseOutVal','#ratioTag','#brewTempVal','#shotSum'])assert.ok(exceptions[sel].includes('Liquid Dot Numbers'),sel);
  assert.ok(!exceptions['#doseInUnit'].includes('Liquid Dot Numbers')&&!exceptions['.dose-lbl'].includes('Liquid Dot Numbers'));
  const audit=await page.evaluate(async()=>{
   const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const tests=document.createElement('section');tests.innerHTML='<div style="font-size:20px">123 <span id="smallNested" style="font-size:12px">456</span></div><input id="fontInput" style="font-size:15px" value="150.0"><svg><text id="fontSvg" style="font-size:15px">12</text></svg>';
   document.body.appendChild(tests);await wait();
   const nested=getComputedStyle(document.getElementById('smallNested')).fontFamily;
   const input=getComputedStyle(document.getElementById('fontInput')).fontFamily;
   const svg=getComputedStyle(document.getElementById('fontSvg')).fontFamily;
   const ctx=document.createElement('canvas').getContext('2d');ctx.font='14px Inter';const canvasSmall=ctx.font;ctx.font='15px Inter';const canvasLarge=ctx.font;
   const pages=[];
   for(const run of [()=>openSettingsPage(),()=>openEditPage(),()=>openShotLog(),()=>openBeanModal()]){
    run();await wait();pages.push(document.querySelectorAll('.dot-number').length);
   }
   const missing=Array.from(document.querySelectorAll('body *')).filter(el=>!['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName)&&!el.closest('[contenteditable="true"]')&&Array.from(el.childNodes).some(n=>n.nodeType===3&&/\d/.test(n.nodeValue))&&parseFloat(getComputedStyle(el).fontSize)>=15&&!getComputedStyle(el).fontFamily.includes('Liquid Dot Numbers')).map(el=>el.tagName+'#'+el.id+'.'+el.className);
   const heavy=['timerBig','pressureVal','flowVal','monTimer','monPressureVal','monFlowVal'].map(id=>getComputedStyle(document.getElementById(id)).fontFamily);
   const ratios={main:document.getElementById('ratioTag').textContent,fullscreen:document.getElementById('monRatio').textContent};
   tests.remove();
   document.querySelectorAll('.editpage.show').forEach(el=>el.classList.remove('show'));afterPageChange();
   return {nested,input,svg,canvasSmall,canvasLarge,pages,missing,heavy,ratios};
  });
  assert.ok(!audit.nested.includes('Liquid Dot Numbers'));
  assert.ok(audit.input.includes('Liquid Dot Numbers')&&audit.svg.includes('Liquid Dot Numbers'));
  assert.ok(!audit.canvasSmall.includes('Liquid Dot Numbers')&&audit.canvasLarge.includes('Liquid Dot Numbers'));
  assert.deepEqual(audit.missing,[],'all rendered/hidden pages follow the numeric threshold');
  assert.ok(audit.heavy.every(f=>f.includes('Liquid Dot Numbers Heavy')),'timer and gauges use the heavier real font');
  assert.ok(!audit.ratios.main.includes(':')&&!audit.ratios.fullscreen.includes(':'));
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.editpage')).every(el=>getComputedStyle(el).opacity==='0'));
  console.log('PASS: 15px threshold, nested small numbers, inputs, SVG/canvas, dynamic settings/profiles/history/beans, heavier primary readings and ratio-only displays.',JSON.stringify(audit));
  console.log('PASS: local dot font loaded; large/small/unit split, dynamic size changes and equal-width digits.',JSON.stringify(dotCheck));
  fs.mkdirSync('output/playwright',{recursive:true});
  await page.screenshot({path:'output/playwright/zh-restored-main.png'});
  await page.locator('#recipeNormal').screenshot({path:'output/playwright/dot-recipe-preview.png'});
  await page.locator('#btnShot').screenshot({path:'output/playwright/dot-header-preview.png'});
  await page.waitForTimeout(350);
  const profiles=await page.evaluate(async()=>{
   function profile(id,title){return {id,profile:{title,steps:[{name:'萃取',pump:'pressure',pressure:6,flow:2,temperature:92,seconds:30,transition:'fast'}]}};}
   const out=[];
   for(const p of [profile('a','A'),profile('b','B'),profile('new','New')]){
    curProfileObj=p;await refreshSelectedProfileGraph(true);_drawChartNow();drawTempChart();
    out.push({title:p.profile.title,mode:_profileGraphMode,p:chart.pressure.slice(),max:extractionYMax(),label:document.getElementById('chartTitle').textContent});
   }
   return out;
  });
  console.log('Profile history fixtures:',JSON.stringify(profiles));
  assert.equal(profiles[0].mode,'recorded');assert.equal(profiles[0].p[1],6);
  assert.equal(profiles[1].mode,'recorded');assert.equal(profiles[1].p[1],11);assert.equal(profiles[1].max,12);
  assert.equal(profiles[2].mode,'preview');assert.equal(profiles[2].max,10);
  assert.ok(profiles[2].label.includes('配方预览'));
  await page.screenshot({path:'output/playwright/zh-new-profile-preview.png'});
  const graph=await page.evaluate(()=>{
   const labels=[],real=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(s,x,y){labels.push(String(s));return real.apply(this,arguments);};
   state.shotRunning=true;state.machine.state='espresso';state.machineSeen=true;
   prefs.fx=false;chart.mode='espresso';chartReviewing=false;chartReviewLabel=null;reviewProfile=null;_asleep=false;_pageOpen=false;_chartLegendMode=null;
   chart.t=[];chart.wt=[];
   for(const k of ['pressure','flow','weight','wflow','frame','targetPressure','targetFlow','groupTemp','mixTemp','targetGroup','targetMix'])chart[k]=[];
   for(let i=0;i<=100;i++){
    chart.t.push(i*300);chart.wt.push(i*300);chart.pressure.push(i<20?i/20*6:6+(i>70?-(i-70)/30:0));
    chart.flow.push(i<15?5:2.5);chart.wflow.push(i<20?0:2.2);chart.weight.push(i*0.4);chart.frame.push(0);
    chart.targetPressure.push(6);chart.targetFlow.push(0);chart.groupTemp.push(92);chart.mixTemp.push(93);chart.targetGroup.push(92);chart.targetMix.push(93);
   }
   settings.doseOut=100;prefs.chartHide={weight:true,_streamlineV:1};_chartBgKey=null;
   _drawChartNow();drawTempChart();
   const main=labels.slice();labels.length=0;_monOpen=true;
   document.getElementById('monitorPage')?.classList.add('show');
   _chartBgKey=null;_drawChartNow();
   _monOpen=false;CanvasRenderingContext2D.prototype.fillText=real;
   return {main,expanded:labels,axes:extractionAxes(30,false,true),flow:vis('wflow'),weight:vis('weight')};
  });
  assert.ok(graph.main.includes('10'),'main graph labels include 10');
  assert.ok(graph.main.includes('9'),'one-unit ticks');
  assert.ok(graph.flow&&!graph.weight,'weight flow shown by default');
  assert.equal(graph.axes.max,10);
  assert.ok(graph.expanded.includes('10')&&!graph.expanded.includes('14'),'expanded graph also uses 10');
  const expanded=await page.evaluate(()=>{
   const labels=[],real=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(s){labels.push(String(s));return real.apply(this,arguments);};
   chart.flow.push(10.1);chart.pressure.push(5);chart.t.push(30300);
   _monOpen=false;openMonitor(false);_chartBgKey=null;_drawChartNow();
   const max=extractionYMax();CanvasRenderingContext2D.prototype.fillText=real;
   return {labels,max};
  });
  assert.equal(expanded.max,12);assert.ok(expanded.labels.includes('12')&&!expanded.labels.includes('14'));
  await page.waitForFunction(()=>getComputedStyle(document.getElementById('monPage')).opacity==='1');
  await page.screenshot({path:'output/playwright/zh-expanded-12.png'});
  await page.screenshot({path:'output/playwright/zh-streamline-live.png'});
  assert.deepEqual(errors,[],'no browser script errors');
  console.log('PASS: restored Chinese computed styles, simulated live chart 0–10/tick 1, weight flow visibility and no browser errors.');
  console.log(JSON.stringify({metrics,profiles,graph,expanded}));
  // Run the repository's existing curve/interpolation/steam regression suite.
  const path=require('node:path'),root=path.join(__dirname,'../..');
  const inline=fs.readFileSync(path.join(__dirname,'harness.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'suites/chartfx.js'),'utf8');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('</body>','<script>'+inline+'</script></body>');
  await page.route('**/chart-regression.html',route=>route.fulfill({status:200,contentType:'text/html',body:html}));
  await page.goto(previewBase+'/chart-regression.html');
  await page.waitForSelector('#__test',{state:'attached',timeout:20000});
  const report=await page.locator('#__test').textContent();
  console.log(report);
  assert.ok(report.includes('\nGREEN\n'),'existing chartfx suite');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
