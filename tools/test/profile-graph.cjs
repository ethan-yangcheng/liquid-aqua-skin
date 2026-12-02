'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const h=fs.readFileSync(require('node:path').join(__dirname,'../../index.html'),'utf8');
const series=['pressure','flow','weight','wflow','frame','groupTemp','mixTemp','targetGroup','targetMix','targetFlow','targetPressure','t','wt'];
function env(){
 const c={curProfileObj:{id:'a',profile:{title:'A'}},state:{machine:{state:'idle'}},chart:{},CHART_SERIES:series,
  drawChart(){},t:k=>k,simulateProfile:()=>({pts:[{t:0,p:0,f:0},{t:30,p:6,f:2}],total:30}),shotSlice:s=>s.measurements||[],
  api:(m,u)=>c.respond(m,u),respond:()=>Promise.resolve({items:[]})};
 vm.createContext(c);vm.runInContext(h.slice(h.indexOf('var _profileGraphSeq='),h.indexOf('function viewLastShotGraph(){')),c);return c;
}
function shot(id,title,p=7){return {id,workflow:{profile:{title}},measurements:[0,1].map(i=>({machine:{timestamp:new Date(i*1000).toISOString(),pressure:p,flow:2},scale:{weight:i*2,weightFlow:2}}))};}
(async()=>{
 let c=env();c.respond=(m,u)=>Promise.resolve(u.includes('?')?{items:[{id:'last',workflow:{profile:{title:'A'}}}]}:shot('last','A'));
 await c.refreshSelectedProfileGraph();assert.equal(c._profileGraphMode,'recorded');assert.equal(c.chart.pressure[1],7);
 c.curProfileObj={id:'b',profile:{title:'B'}};c.respond=()=>Promise.resolve({items:[]});await c.refreshSelectedProfileGraph();
 assert.equal(c._profileGraphMode,'preview');assert.equal(c.chart.pressure[1],6,'new profile uses recipe, never previous shot');
 c=env();let resolve;c.respond=()=>new Promise(r=>resolve=r);const stale=c.refreshSelectedProfileGraph();
 c.curProfileObj={id:'b',profile:{title:'B'}};c.respond=()=>Promise.resolve({items:[]});await c.refreshSelectedProfileGraph();
 resolve({items:[shot('late','A',9)]});await stale;assert.equal(c.chart.pressure[1],6,'late A cannot overwrite B');
 c=env();c.respond=()=>new Promise(r=>resolve=r);const pending=c.refreshSelectedProfileGraph();
 c.cancelSelectedProfileGraph();c.state.shotRunning=true;c.chart.pressure=[1,2,3];resolve({items:[shot('late','A')]});await pending;
 assert.deepEqual(c.chart.pressure,[1,2,3],'late history cannot overwrite live data');
 c=env();let pages=[];c.respond=(m,u)=>{
  pages.push(u);return Promise.resolve(u.includes('offset=0')?{items:Array.from({length:50},(_,i)=>({id:'other'+i,workflow:{profile:{title:'Other'}}}))}:{items:[shot('older','A',8)]});};
 await c.refreshSelectedProfileGraph();assert.equal(c.chart.pressure[1],8);assert.ok(pages[1].includes('offset=50'),'search past latest page');
 c=env();c.respond=()=>Promise.reject(Error('offline'));await c.refreshSelectedProfileGraph();assert.equal(c._profileGraphMode,'preview');
 assert.equal(c._profileGraphKey,null,'failed history can retry');
 c=env();c.respond=()=>Promise.resolve({items:[shot('empty','A'),shot('older','A',8)]});
 const empty=shot('empty','A');empty.measurements=[];c.respond=()=>Promise.resolve({items:[empty,shot('older','A',8)]});
 await c.refreshSelectedProfileGraph();assert.equal(c.chart.pressure[1],8,'unmeasured newest shot falls back to last actual extraction');
 console.log('PASS: per-profile last extraction, recipe fallback, rapid switches, live cancellation, pagination, offline retry and empty-record fallback.');
})().catch(e=>{console.error(e);process.exitCode=1;});
