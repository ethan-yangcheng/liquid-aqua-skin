'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const h=fs.readFileSync(require('node:path').join(__dirname,'../../index.html'),'utf8');
const c={chart:{pressure:[0,6,10],flow:[3,2],wflow:[2],weight:[150],groupTemp:[92],targetPressure:[12]},_monOpen:false,state:{shotRunning:true},chartReviewing:false,axisSpan:(want)=>Math.max(10,want)};
vm.createContext(c);
vm.runInContext(h.slice(h.indexOf('var _extractionAxis='),h.indexOf('function _drawChartNow(){')),c);
assert.equal(c.extractionAxes(30,false,true).max,10);
assert.equal(c.extractionAxes(30,true,true).max,10);
assert.equal(c.extractionYMax(),10,'exactly 10, weight, temperature and targets do not expand the axis');
c.chart.flow.push(10.1);assert.equal(c.extractionYMax(),12,'flow over 10 expands to 12');
c.chart.flow.push(1);assert.equal(c.extractionYMax(),12,'later low flow keeps this shot expanded');
c.chart={pressure:[6],flow:[2],wflow:[2]};assert.equal(c.extractionYMax(),10,'new shot resets the scale');
c.chart.pressure.push(Infinity,NaN);assert.equal(c.extractionYMax(),10,'invalid samples ignored');
c.chart.wflow.push(11);assert.equal(c.extractionYMax(),12,'weight flow expands too');
c.chart.wflow.push(1);assert.equal(c.extractionYMax(),12,'later low readings do not shrink this shot');
c.chart={pressure:[6,10.01],flow:[2],wflow:[]};assert.equal(c.extractionYMax(),12,'pressure peak expands');
c.chart={pressure:[6,6],flow:[2,2],wflow:[]};assert.equal(c.extractionYMax(),10);
c.chart.pressure.shift();c.chart.pressure.push(11);assert.equal(c.extractionYMax(),12,'fixed-size rolling buffer still detects a new peak');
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
console.log('PASS: both charts use 10/12 thresholds, actual P/F/weight-flow peaks, per-shot reset, invalid samples, 93% live edge and shared temperature timeline.');
