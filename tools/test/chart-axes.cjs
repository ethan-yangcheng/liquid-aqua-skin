'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const h=fs.readFileSync(require('node:path').join(__dirname,'../../index.html'),'utf8');
const c={_monOpen:false,state:{shotRunning:true},chartReviewing:false,axisSpan:(want)=>Math.max(10,want)};
vm.createContext(c);
vm.runInContext(h.slice(h.indexOf('function extractionAxes('),h.indexOf('function _drawChartNow(){')),c);
assert.equal(c.extractionAxes(30,false,true).max,10);
assert.equal(c.extractionAxes(30,true,true).max,14);
assert.equal(c.extractionAxes(30,false,true).tick,1);
for(const t of [0.1,1,5,30,100,180]){
  const span=c.extractionSpan(t,{total:200},true,100);
  assert.ok(Math.abs(t/span-0.93)<1e-9,'live edge at 93%, independent of guide duration');
}
c.chartReviewing=true;
assert.equal(c.extractionSpan(30,{total:45},true,100),45,'review keeps guide extent');
c.chartReviewing=false;c.state.shotRunning=false;
assert.equal(c.extractionSpan(30,null,true,100),30,'idle graph keeps recorded extent');
// Both canvases must use the exact same span; their display time is shared.
assert.equal((h.match(/var SPAN=.*extractionSpan\(ELAPSED,guide,timed,N\)/g)||[]).length,2);
console.log('PASS: Streamline main/zoom scales, 1-unit ticks, 93% live edge, guide-independent live time, shared temperature timeline and review extent.');
