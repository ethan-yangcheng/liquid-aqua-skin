// ESP remains a real Scale although its name is claimed by a BLE plugin.
var ESP_ID='plugin:timemore-esp.reaplugin:esp:AA:BB:CC:DD:EE:FF';
var ESP_DEVICE={id:ESP_ID,name:'BM-ESP',type:'scale',state:'connected',connectionRole:'primary'};
var ESP_MANIFEST={id:'timemore-esp.reaplugin',loaded:true,drivers:[{id:'esp',type:'scale',ble:{match:{name:{exact:'BM-ESP'},serviceUuids:['fff0']}}}],api:[{id:'ui',type:'http'},{id:'status',type:'http'}]};

test('ESP plugin scale stays in the inventory and is selected as the brewing scale',function(T){
 var old=state.devices,was=prefs.dosingScaleId;
 setPluginDevices([ESP_MANIFEST]);state.devices=[ESP_DEVICE];prefs.dosingScaleId='';
 T.ok(pluginClaimsName('BM-ESP'),'plugin name rule read');
 T.ok(!pluginOwnedScale(ESP_DEVICE),'plugin scale is exempt from the native-device filter');
 T.eq(scaleDevices().length,1,'ESP remains visible');
 T.eq(brewScaleOf(state.devices).id,ESP_ID,'primary role wins');
 T.ok(pluginHasUI(ESP_MANIFEST),'diagnostics page can open');
 state.devices=old;prefs.dosingScaleId=was;setPluginDevices([]);
});

test('new dosing filter does not disconnect or forget an ESP plugin scale',function(T){
 var old=state.devices,was=api,dose=prefs.dosingScaleId,calls=[];
 api=function(m,p,b){calls.push({m:m,p:p,b:b});return Promise.resolve({});};
 setPluginDevices([ESP_MANIFEST]);state.devices=[ESP_DEVICE];prefs.dosingScaleId=ESP_ID;
 letGoPluginOwnedScales();
 T.eq(calls.length,0,'no disconnect or forget for the real plugin scale');
 T.eq(prefs.dosingScaleId,ESP_ID,'no accidental preference clearing');
 state.devices=old;prefs.dosingScaleId=dose;api=was;setPluginDevices([]);
});

test('ESP weight and flow reach the main UI and real extraction graph',function(T){
 var socket=(window.__offlineSockets||[]).filter(function(s){return /\/ws\/v1\/scale\/snapshot$/.test(s.url);})[0];
 T.ok(socket&&socket.onmessage,'real scale WebSocket receiver captured');if(!socket)return;
 var running=state.shotRunning,machine=state.machine,connected=state.scaleConnected;
 state.shotRunning=true;state.machine={state:'espresso',substate:'pouring'};
 socket.onmessage({data:JSON.stringify({status:'connected'})});
 socket.onmessage({data:JSON.stringify({timestamp:new Date().toISOString(),weight:63.2,weightFlow:4.5,battery:83,timerValue:12000})});
 T.eq(state.scaleConnected,true,'connected status accepted');
 T.eq(state.scaleWeight,63.2,'grams preserved');T.eq(state.scaleFlow,4.5,'grams per second preserved');
 T.eq(chart.weight[chart.weight.length-1],63.2,'weight plotted');
 T.eq(chart.wflow[chart.wflow.length-1],4.5,'weight flow plotted');
 state.shotRunning=running;state.machine=machine;state.scaleConnected=connected;
});

test('ESP late-on reconnect is allowed only for the selected plugin scale while idle',function(T){
 var old={p:gwSettings.preferredScaleId,d:prefs.dosingScaleId,r:prefs.brewReconnect,s:state.connected,m:state.machine,c:state.scaleConnected,run:state.shotRunning,a:_asleep,b:_connBusy,ds:_dosingScanning,fw:fwHoldsAwake,co:connOpen};
 gwSettings.preferredScaleId=ESP_ID;prefs.dosingScaleId='';prefs.brewReconnect=true;
 state.connected=true;state.machine={state:'idle'};state.scaleConnected=false;state.shotRunning=false;
 state.steamRunning=false;state.waterRunning=false;state.flushRunning=false;state.deviceBusy=false;
 _asleep=false;_connBusy='';_dosingScanning=false;fwHoldsAwake=function(){return false;};connOpen=function(){return false;};
 T.ok(brewReconnectAllowed(ESP_ID),'ESP preference eligible');
 state.shotRunning=true;T.ok(!brewReconnectAllowed(ESP_ID),'no scanning during a shot');state.shotRunning=false;
 _asleep=true;T.ok(!brewReconnectAllowed(ESP_ID),'no scanning asleep');_asleep=false;
 T.ok(!brewReconnectAllowed('plugin:other.reaplugin:s:A'),'no other plugin target');
 gwSettings.preferredScaleId=old.p;prefs.dosingScaleId=old.d;prefs.brewReconnect=old.r;
 state.connected=old.s;state.machine=old.m;state.scaleConnected=old.c;state.shotRunning=old.run;
 _asleep=old.a;_connBusy=old.b;_dosingScanning=old.ds;fwHoldsAwake=old.fw;connOpen=old.co;
});

test('the standard tare action works without a brand-specific path',function(T){
 var old=api,calls=[],connected=state.scaleConnected;
 api=function(m,p){calls.push(m+' '+p);return Promise.resolve({});};state.scaleConnected=true;
 doTare();
 return Promise.resolve().then(function(){
  T.ok(calls.indexOf('PUT /api/v1/scale/tare')>=0,'Decaid Scale tare API');
  api=old;state.scaleConnected=connected;
 });
});
