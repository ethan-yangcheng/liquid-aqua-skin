'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync('index.html','utf8');
const code=html.slice(html.indexOf('function toggleBrewScale(){'),html.indexOf('function updateScaleUI(){'));
function harness(fail=''){
 const requests=[],d={id:'esp',type:'scale',connectionRole:'primary'},c={state:{scaleConnected:true,devices:[d]},gwSettings:{preferredScaleId:'esp'},prefs:{},_connBusy:'',opened:0,
  connLocked(){return !!c._connBusy||!!c.locked;},pouring(){return !!c.running;},brewScaleOf(){return c.state.devices[0]||null;},deviceById(){return c.state.devices[0]||null;},
  openConnModal(){c.opened++;},syncWeightBlock(){},savePrefs(){},toast(){},t:x=>x,apiErrorText:e=>e.message,refreshConnDevices:async()=>{},
  async api(method,path,body){requests.push({method,path,body});if(fail&&path.includes(fail))throw Error('test failure');},
  async connectDevice(id,body){requests.push({path:'connect',body});if(fail==='connect')throw Error('failed');}};
 vm.createContext(c);vm.runInContext(code,c);return {c,requests};
}
(async()=>{
 let {c,requests}=harness();assert(await c.toggleBrewScale());assert.equal(c.gwSettings.preferredScaleId,null);assert.equal(c.prefs.brewSwitchLastId,'esp');
 assert.equal(requests[0].body.preferredScaleId,null);assert(requests[1].path.endsWith('/disconnect'));assert.equal(c._connBusy,'');
 c.state.scaleConnected=false;await c.toggleBrewScale();assert.equal(c.gwSettings.preferredScaleId,'esp');assert(requests.some(r=>r.path==='connect'&&r.body.connectionRole==='primary'));
 ({c,requests}=harness('disconnect'));assert.equal(await c.toggleBrewScale(),false);assert.equal(c.gwSettings.preferredScaleId,'esp');assert.equal(requests.at(-1).body.preferredScaleId,'esp');assert.equal(c._connBusy,'');
 for(const prop of ['locked','running']){({c,requests}=harness());c[prop]=true;await c.toggleBrewScale();assert.equal(requests.length,0);}
 ({c,requests}=harness());c.state.devices=[];c.gwSettings.preferredScaleId=null;c.state.scaleConnected=false;await c.toggleBrewScale();assert.equal(c.opened,1);assert.equal(requests.length,0);
 ({c,requests}=harness());c.state.devices[0].connectionRole='auxiliary';await c.toggleBrewScale();assert.equal(c.opened,1);assert.equal(requests.length,0);
 console.log('PASS scale switch: remembers primary, clears reconnect preference, reconnects selected primary, rolls back failure, busy/pour guards and no auxiliary takeover');
})().catch(e=>{console.error(e);process.exitCode=1;});
