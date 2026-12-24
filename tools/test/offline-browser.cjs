// Run existing browser suites against a fully intercepted, synthetic gateway.
// No request can reach a real machine or an external site.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const harness=fs.readFileSync(path.join(__dirname,'harness.js'),'utf8');
const base=process.env.SKIN_PREVIEW_URL||'http://127.0.0.1:4179';
const args=process.argv.slice(2),suites=args.length?args:['pluginsurf','pluginscale','gw095','listicons','connretry','esp','brewingdevices','flowfit'];
const langs=(process.env.TEST_LANGS||'en,zh').split(',');
const themes=(process.env.TEST_THEMES||'light').split(',');
const profile={title:'Offline test',target_weight:40,steps:[{name:'Extract',pump:'pressure',pressure:6,flow:2,temperature:92,seconds:30,sensor:'coffee',transition:'fast'}]};
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 let failures=0,total=0;
 try {
  for(const theme of themes) for(const lang of langs) for(const name of suites){
   assert.match(name,/^[a-z0-9-]+$/i);
   const suite=fs.readFileSync(path.join(__dirname,'suites',name+'.js'),'utf8');
   const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.stack||e.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===base&&url.pathname==='/__offline_suite.html')return route.fulfill({status:200,contentType:'text/html',body:html.replace('</body>','<script>'+harness+'\n'+suite+'</script></body>')});
    if(url.origin===base&&!url.pathname.startsWith('/api/')&&!url.pathname.startsWith('/ws/'))return route.continue();
    let body={};
    if(url.pathname==='/api/v1/beans')body=[{id:'offline-bean',name:'Offline bean',roaster:'Test',archived:false,batches:[]}];
    if(/\/(devices|profiles|shots|plugins|grinders)$/.test(url.pathname))body=[];
    if(url.pathname==='/api/v1/profiles')body=[{id:'offline',profile,isDefault:true},{id:'offline-custom',profile:{...profile,title:'Offline custom'},isDefault:false,visibility:'visible',metadata:{}}];
    if(url.pathname==='/api/v1/workflow')body={profile,context:{targetDoseWeight:18,targetYield:40}};
    const shot={id:'offline-shot',createdAt:new Date().toISOString(),workflow:{profile,context:{targetDoseWeight:18,targetYield:40}},measurements:[{shotTime:0,pressure:0},{shotTime:25,pressure:6}]};
    if(url.pathname==='/api/v1/shots')body={items:[shot]};
    if(url.pathname==='/api/v1/shots/offline-shot')body=shot;
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
   });
   await page.addInitScript(({lang,theme})=>{
    localStorage.setItem('aurora_prefs',JSON.stringify({lang,fx:true,night:theme==='dark'}));
    window.__offlineSockets=[];
    window.WebSocket=class{static OPEN=1;static CLOSED=3;constructor(url){this.url=url;this.readyState=3;window.__offlineSockets.push(this);}close(){}send(){}};
   },{lang,theme});
   try {
    await page.goto(base+'/__offline_suite.html');
    await page.waitForSelector('#__test',{state:'attached',timeout:40000});
    const report=await page.locator('#__test').textContent();
    const count=report.match(/(\d+)\/(\d+) passed/);
    if(count)total+=Number(count[2]);
    if(!report.includes('\nGREEN\n')){failures++;console.log('FAIL '+lang+'/'+name+'\n'+report);}
    else console.log('PASS '+theme+'/'+lang+'/'+name+' '+(count?count[0]:''));
    if(errors.length){failures++;console.log('PAGE ERRORS '+lang+'/'+name,errors);}
    if(process.env.DEVICE_PREVIEWS&&lang==='zh'&&name==='brewingdevices'){
     const out=path.join(root,'output/playwright');fs.mkdirSync(out,{recursive:true});
     await page.evaluate(()=>{
      document.querySelectorAll('.overlay.show,.editpage.show').forEach(e=>e.classList.remove('show'));
      state.machine={state:'idle',substate:'ready'};state.shotRunning=false;_asleep=false;afterPageChange();
     });
     for(const kind of ['esp','bookoo']){
      await page.evaluate(kind=>{bdFixture(kind,true);syncHdrState();},kind);
      await page.locator('#cgScale img').evaluate(img=>img.decode());
      await page.locator('#btnConnect').screenshot({path:path.join(out,'devices-'+kind+'.png')});
     }
     await page.evaluate(()=>{bdFixture('esp',false);});
     await page.locator('#cgScale img').evaluate(img=>img.decode());
     await page.locator('#btnConnect').screenshot({path:path.join(out,'devices-offline.png')});
     await page.locator('#btnSettings').screenshot({path:path.join(out,'settings-gear.png')});
     await page.evaluate(()=>document.body.classList.add('night'));
     await page.locator('#btnSettings').screenshot({path:path.join(out,'settings-gear-night.png')});
     await page.evaluate(()=>document.body.classList.remove('night'));
     await page.evaluate(()=>{bdFixture('esp',true);renderConnModal();document.getElementById('connOverlay').classList.add('show');ovSync();});
     await page.waitForTimeout(400);
     await page.locator('#connOverlay .modal').screenshot({path:path.join(out,'devices-sheet.png')});
    }

   } catch(e){failures++;console.log('FAIL '+lang+'/'+name+' '+e.message);}
   await context.close();
  }
 }finally{await browser.close();}
 console.log(JSON.stringify({totalCases:total,failedRuns:failures,langs,themes,suites}));
 if(failures)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
