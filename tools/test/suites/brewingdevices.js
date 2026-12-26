// The maintained fork deliberately exposes only machine + brewing scale.
var BD_ESP='plugin:timemore-esp.reaplugin:esp:AA:BB:CC:DD:EE:FF';
function bdFixture(kind,up){
  var id=kind==='esp'?BD_ESP:'bookoo-mini';
  var devices=[{id:'de1',type:'machine',name:'Decent DE1',state:up?'connected':'discovered'},
    {id:id,type:'scale',name:kind==='esp'?'BM-ESP':'BOOKOO Mini',state:up?'connected':'discovered',connectionRole:up?'primary':null},
    {id:'aux',type:'scale',name:'Old dosing scale',state:'connected',connectionRole:'auxiliary'},
    {id:'gr',type:'grinder',name:'Grinder',state:'connected'}];
  gwSettings.preferredScaleId=id;state.devices=devices;state.connected=up;state.scaleConnected=up;
  state.scaleName=kind==='esp'?'BM-ESP':'BOOKOO Mini';prefs.dosingScaleId='aux';
  updateConnUI(up?'on':'off');return devices;
}
function bdKeep(run){
 var was={devices:state.devices,connected:state.connected,scale:state.scaleConnected,name:state.scaleName,gw:gwSettings,dose:prefs.dosingScaleId};
 gwSettings=Object.assign({},gwSettings||{});
 function done(){state.devices=was.devices;state.connected=was.connected;state.scaleConnected=was.scale;state.scaleName=was.name;gwSettings=was.gw;prefs.dosingScaleId=was.dose;updateConnUI();}
 return Promise.resolve().then(run).then(done,function(e){done();throw e;});
}
test('header has exactly the two local product photos, never auxiliary glyphs',function(T){
 T.eq(T.all('#btnConnect .cglyph').length,2,'two devices');
 T.eq(T.el('#cgDosing'),null,'no dosing glyph');T.eq(T.el('#cgGrinder'),null,'no grinder glyph');
 T.eq(T.el('#cgThermo'),null,'no extra device glyph');
 T.ok(T.el('#cgMachine img').src.indexOf('/assets/devices/decent-de1.png')>=0,'actual DE1 image');
 T.eq(T.css(T.el('#btnConnect .conn-grid'),'display'),'flex','two photos share a row');
 return Promise.all(T.all('#btnConnect img').map(function(img){return img.decode();})).then(function(){
   T.all('#btnConnect img').forEach(function(img){T.ok(img.naturalWidth>0&&img.naturalWidth<=256,'compact photo loaded');});
 });
});
test('connected ESP is red-scale photo with two green lights; discovery is dark',function(T){return bdKeep(function(){
 bdFixture('esp',true);
 T.ok(T.el('#cgScale img').src.indexOf('timemore-esp.png')>=0,'red ESP photo');
 T.ok(T.el('#cgMachine').classList.contains('up'),'machine green');
 T.ok(T.el('#cgScale').classList.contains('up'),'scale green');
 T.eq(T.css(T.el('#cgScale .cg-dot'),'display'),'none','no large circle behind photo');
 T.eq(getComputedStyle(T.el('#cgScale'),'::after').backgroundColor,'rgb(37, 196, 123)','small green lamp');
 T.eq(getComputedStyle(T.el('#cgScale'),'::after').width,'8px','small lamp size');
 bdFixture('esp',false);
 T.ok(!T.el('#cgMachine').classList.contains('up')&&!T.el('#cgScale').classList.contains('up'),'discovered devices stay dark');
 T.ok(T.el('#cgScale img').src.indexOf('timemore-esp.png')>=0,'selected ESP survives disconnect');
 T.eq(T.css(T.el('#cgScale .cg-dot'),'display'),'none','no offline background circle');
 T.eq(getComputedStyle(T.el('#cgScale'),'::after').backgroundColor,'rgb(102, 106, 120)','small dark lamp');
});});
test('Bookoo uses its own photo; stale previous name cannot override an offline ESP preference',function(T){return bdKeep(function(){
 bdFixture('bookoo',true);T.ok(T.el('#cgScale img').src.indexOf('bookoo-mini.png')>=0,'Bookoo photo');
 state.devices=[];state.scaleConnected=false;gwSettings.preferredScaleId=BD_ESP;state.scaleName='BOOKOO Mini';updateConnUI();
 T.ok(T.el('#cgScale img').src.indexOf('timemore-esp.png')>=0,'selected device ID wins over old name');
});});
test('real devices WebSocket switches pictures and lamps and ignores an auxiliary scale',function(T){return bdKeep(function(){
 var devices=bdFixture('esp',true);
 devicesFrame({devices:devices,connectionStatus:{phase:'ready'}});
 T.ok(T.el('#cgScale').classList.contains('up'),'connected by real receiver');
 devicesFrame({devices:[devices[0],devices[2],devices[3]],connectionStatus:{phase:'ready'}});
 T.eq(state.scaleConnected,false,'auxiliary is not brewing scale');T.ok(!T.el('#cgScale').classList.contains('up'),'auxiliary cannot light green');
 T.eq(dosingId(),'','legacy preference disabled');T.eq(dosingHasReading(),false,'no auxiliary reading');
});});
test('device sheet has exactly two roles even with extra plugins, with photo headings',function(T){return bdKeep(function(){
 bdFixture('esp',true);renderConnModal();
 T.eq(T.all('#connList [data-cell]').map(function(e){return e.dataset.cell;}).join(','),'machine,scaleBrew','two roles only');
 T.eq(T.all('#connList .cn-sec-g img').length,2,'photos in both headings');
 T.eq(T.el('#connList [data-cell="grinder"]'),null,'no grinder controls');
 T.eq(T.el('#connList [data-cell="dosingScale"]'),null,'no dosing controls');
 T.ok(T.el('#connList').textContent.indexOf('Old dosing scale')<0,'auxiliary does not show as current');
});});
test('scale settings retain primary choice, discovery and reconnect; no dosing settings',function(T){return bdKeep(function(){
 var old=spCat;spCat='scale';renderSpContent();
 var b=T.el('#spContent');T.ok(!!b.querySelector('#setBrewReconnect'),'reconnect setting exists');
 T.eq(b.querySelectorAll('[onclick*="pickScale(\'dosing\'"]').length,0,'no dosing choices');
 T.ok(b.textContent.indexOf(t('dosingScale'))<0,'no dosing section label');
 T.ok(b.textContent.indexOf(t('scaleBrew'))>=0,'brewing scale remains');spCat=old;
});});
test('no auxiliary probe, hold or grinder registration/socket is started by the fork',function(T){
 var old=api,calls=[];api=function(m,p,b){calls.push({m:m,p:p,b:b});return Promise.resolve({});};
 return Promise.all([probeDosingSupport(),ensurePluginGrinders(),loadGrinderInfo(),loadGrinderState()]).then(function(){
  syncDosing();dosingMaybeHold();
  T.eq(dosingSupported(),false,'auxiliary support off');T.eq(calls.length,0,'no removed-device API activity');
  T.ok(!(window.__offlineSockets||[]).some(function(s){return /grinder\/snapshot|\/scales\//.test(s.url); }),'no removed-device WebSockets');
  api=old;
 },function(e){api=old;throw e;});
});
test('grinder controls cannot reappear after recipe/device sync; bean page exposes beans only',function(T){
 syncGrinder();updateGrindRow();
 T.eq(T.css(T.el('#grinderCard'),'display'),'none','grinder card absent');
 T.ok(T.el('#grinderCard').hasAttribute('inert'),'not keyboard accessible');
 bgTab='bean';renderBgHead();
 T.eq(T.all('#bgHeadTabs [role="tab"]').length,1,'only bean tab');
 T.eq(T.el('#bgHeadTabs').textContent,t('beans'),'bean tab name');
 bgSetTab('grinder');T.eq(bgTab,'bean','stale grinder navigation ignored');
 T.ok(bgGuideHtml().indexOf(t('bgGuideGrinder'))<0,'no grinder setup guide');
 var before=bgSel;bgSelectNew('grinder');T.eq(bgSel,before,'no grinder editor');
});
test('every drink workflow omits grinder configuration and cannot apply grind suggestions',function(T){
 var old=_wf;['espresso','americano','latte'].forEach(function(k){_wf={kind:k,i:0};T.ok(wfSteps().indexOf('grinder')<0,k+' has no grinder step');});_wf=old;
 T.eq(aiApplyOf({apply:{field:'grind',to:5}}),null,'AI cannot offer a grinder setting');
 T.eq(aiApplyOne({field:'grind',to:5}),false,'old AI pins cannot set grind');
 T.eq(rsSug('change','why',{field:'grind',to:5}).apply,null,'analysis keeps advice but no grinder action');
});
test('installed grinder plugin settings and recommendations disappear; ESP and AFC remain',function(T){
 var old=pluginsCache,cat=spCat;
 pluginsCache=[{id:'bookoo-mt80.reaplugin',name:'Bookoo MT80'},{id:'xbloom-grinder.reaplugin',name:'xBloom Studio'},{id:'mahlkoenig-e64.reaplugin',name:'E64 WS'},
 {id:'custom-grinder',name:'Other grinder',drivers:[{type:'grinder'}]},
 {id:'timemore-esp.reaplugin',name:'TIMEMORE ESP',loaded:true},{id:AFC_ID,name:'Auto Flow Calibration',loaded:true}];
 spCat='plugins';var load=loadPlugins;loadPlugins=function(){};
 try{renderSpContent();renderPluginList();
  T.eq(T.all('#pluginList .plugin-item').length,2,'only ESP and AFC remain');
  T.ok(T.el('#pluginList').textContent.indexOf('TIMEMORE ESP')>=0,'ESP settings retained');
  T.ok(T.el('#pluginList').textContent.indexOf('Auto Flow Calibration')>=0,'AFC retained');
  T.eq(T.el('#gpList'),null,'no recommendations');T.eq(T.el('#gpSteps'),null,'no orphan instructions');T.eq(GRINDER_PLUGINS.length,0,'no install registry');
 }finally{pluginsCache=old;spCat=cat;loadPlugins=load;}
});
test('a shot locks connection actions and primary reconnect keeps its safety checks',function(T){return bdKeep(function(){
 bdFixture('esp',true);var old=state.shotRunning;state.shotRunning=true;renderConnModal();
 T.ok(T.all('#connList .cn-acts button').every(function(b){return b.disabled;}),'no reconnect while extracting');
 T.ok(!brewReconnectAllowed(BD_ESP),'background reconnect yields to shot');state.shotRunning=old;
});});

test('a connected primary beats an old disconnected primary when selecting the scale photo',function(T){return bdKeep(function(){
 bdFixture('esp',true);state.devices.unshift({id:'old-bookoo',name:'BOOKOO Mini',type:'scale',state:'disconnected',connectionRole:'primary'});
 gwSettings.preferredScaleId='old-bookoo';updateConnUI();
 T.eq(brewScaleOf(state.devices).id,BD_ESP,'actual connected primary');
 T.ok(T.el('#cgScale img').src.indexOf('timemore-esp.png')>=0,'actual ESP photo wins');
 prefs.dosingScaleId=BD_ESP;T.eq(brewScaleOf(state.devices).id,BD_ESP,'obsolete dosing preference cannot exclude a primary scale');
});});

test('settings uses a flat gear in a round tactile key and still opens settings',function(T){
 var b=T.el('#btnSettings'),gear=b.querySelector('svg.flat-gear');
 T.ok(!!gear,'flat vector gear');T.eq(b.querySelector('img'),null,'no dimensional image');
 T.eq(b.getAttribute('aria-label'),t('settings'),'localized accessible name');
 T.eq(T.css(b,'width'),'50px','touch target');T.eq(T.css(b,'borderRadius'),'50%','round key');
 b.click();T.ok(T.el('#settingsPage').classList.contains('show'),'settings opens normally');closeSettingsPage();
});
test('round power key follows confirmed machine state and disconnect; device label is hidden',function(T){
 var old={connected:state.connected,machine:state.machine};var b=T.el('#btnSleep');
 try{state.connected=true;state.machine={state:'idle'};updateShotBtn();
 T.ok(b.classList.contains('machine-awake'),'awake green');T.eq(b.getAttribute('aria-pressed'),'true','accessible state');
 T.eq(T.css(b,'width'),'50px','round power key');T.eq(T.css(b,'borderRadius'),'50%','round power shape');
 T.ok(b.querySelector('svg.flat-power'),'flat power glyph');T.eq(getComputedStyle(b,'::after').height,'3px','power indicator');
 state.machine={state:'sleeping'};updateShotBtn();T.ok(!b.classList.contains('machine-awake'),'sleep off');
 T.eq(b.getAttribute('aria-pressed'),'false','sleep accessible');
 state.connected=false;state.machine={state:'idle'};updateShotBtn();T.ok(!b.classList.contains('machine-awake'),'disconnected off');T.ok(b.disabled,'disconnected disabled');
 T.eq(T.css(T.el('#connLbl'),'display'),'none','no device word');
 }finally{state.connected=old.connected;state.machine=old.machine;updateShotBtn();}
});
test('header clock, matched device enclosure and charge-coloured battery',function(T){
 var old=state.battery;
 try{
 T.eq(T.css(T.el('#hdrClock'),'fontSize'),'30px','enlarged clock');
 T.ok(T.css(T.el('#hdrClock'),'fontFamily').indexOf('Liquid Dot Numbers')>=0,'dot numerals');
 T.eq(Math.round(T.box(T.el('#btnConnect')).height),Math.round(T.box(T.el('.hdr-aux')).height),'matching header heights');
 [[0,'red'],[20,'red'],[21,'yellow'],[50,'yellow'],[51,'green'],[100,'green']].forEach(function(x){
  [false,true].forEach(function(charging){setBattery(x[0],charging,'gw');var p=T.el('#battPill');
   T.ok(p.classList.contains('charge-'+x[1]),x[0]+'% colour independent of charging');
   T.eq(p.style.getPropertyValue('--battery-level'),x[0]+'%','fill tracks charge');
   T.eq(p.querySelectorAll('.hifi-battery-fill i.lit').length,Math.ceil(x[0]/20),'segmented charge');
   T.ok(p.getAttribute('aria-label').indexOf(x[0]+'%')>=0,'accessible charge');
  });
 });
 T.eq(T.css(T.el('#battPct'),'display'),'none','battery silhouette replaces numeric pill');
 T.eq(T.el('#battPill .batt-bolt'),null,'no lightning icon');
 }finally{state.battery=old;updateBatteryUI();}
});
