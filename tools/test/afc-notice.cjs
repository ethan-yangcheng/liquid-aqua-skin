'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync('index.html','utf8');
function fn(name){let p=html.indexOf('function '+name+'('),b=html.indexOf('{',p),depth=1,i=b+1;for(;depth;i++){if(html[i]==='{')depth++;if(html[i]==='}')depth--;}return html.slice(p,i);}
async function scenario(responses,opts={}){
 let now=0,calls=0,notices=[];
 const c={AFC_ID:'auto-flow-cal.reaplugin',state:{shotStart:10,shotRunning:!!opts.running},_asleep:false,_afc:null,_afcNoticeToken:0,_afcNoticeSeen:{},
 Date:{now:()=>now},setTimeout:f=>{now+=1000;if(opts.interrupt)c.state.shotStart++;if(opts.running)c.state.shotRunning=false;f();},
 fcalProfileTitle:s=>s.workflow.profile.title,syncAfcRow(){},
 afcIsV2:s=>!!(s&&s.plugin&&s.machines&&typeof s.enabled==='boolean'),
 api:async()=>{calls++;const r=responses[Math.min(calls-1,responses.length-1)];if(r instanceof Error)throw r;return r;},
 openAfcChangeNotice:(...args)=>notices.push(args)};
 vm.createContext(c);vm.runInContext(fn('afcVerifiedShotChange')+'\n'+fn('afcCheckShotChange')+'\n'+fn('afcV2Machine'),c);
 const shot={id:'shot-a',workflow:{profile:{title:'Test'}}};
 await c.afcCheckShotChange(shot);return {c,shot,calls,notices};
}
const status=decisions=>({plugin:{id:'auto-flow-cal.reaplugin'},enabled:true,machines:{'s:123':{programs:{}}},target:{serial:'123'},decisions});
const decision={reason:'applied_verified',kind:'learning',shotId:'shot-a',previous:1,applied:1.053};
(async()=>{
 let r=await scenario([status([decision])]);assert.equal(r.calls,1);assert.equal(r.notices.length,1);assert.equal(r.c.afcV2Machine(status([])).programs!=null,true);
 await r.c.afcCheckShotChange(r.shot);assert.equal(r.notices.length,1,'same shot only once');
 r=await scenario([...Array(7).fill(status([])),status([decision])]);assert.equal(r.calls,8);assert.equal(r.notices.length,1,'delayed verified change');
 for(const d of [[],[{...decision,shotId:'other'}],[{...decision,reason:'proposed'}],[{...decision,kind:'manual'}],[{...decision,applied:1}]]){
  r=await scenario([status(d)]);assert.equal(r.notices.length,0);assert.ok(r.calls<=31);
 }
 r=await scenario([status([]),status([decision])],{interrupt:true});assert.equal(r.notices.length,0,'new shot cancels');
 r=await scenario([new Error('temporary'),status([decision])]);assert.equal(r.notices.length,1,'transient failure retries');
 r=await scenario([status([decision])],{running:true});assert.equal(r.calls,1);assert.equal(r.notices.length,1,'finished feed before idle snapshot still checks after idle');
 r=await scenario([{...status([]),enabled:false}]);assert.equal(r.calls,1);assert.equal(r.notices.length,0);
 console.log('PASS AFC 2.1.1 cold start, serial, verified shot identity, delayed result, no-change, duplicate, interruption and retry');
})().catch(e=>{console.error(e);process.exitCode=1;});
