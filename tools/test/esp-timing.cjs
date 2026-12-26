'use strict';
const assert=require('assert/strict'),E=require('../../esp-timing.js');
const now=Date.now(),id='plugin:timemore-esp.reaplugin:esp:AA:BB';
function device(overrides={}){return {deviceId:id,connected:true,phaseRaw:2,penetrationStateRaw:2,penetrationSeconds:4,
 lastDataAt:new Date(now).toISOString(),cycle:{id:'new',startedAt:new Date(now-4000).toISOString(),saved:false,penetrationSeconds:null},...overrides};}
const status={version:'0.2.1',timerControl:'penetration'};
let m=E.model();E.begin(m,now-4000,false);
assert(E.accept(m,status,device(),now));assert.equal(m.pen,4);assert.equal(m.frozen,false);
assert(E.accept(m,status,device({phaseRaw:3,penetrationStateRaw:3,penetrationSeconds:6,cycle:{...device().cycle,penetrationSeconds:6}}),now));
assert.equal(m.pen,6);assert.equal(m.frozen,true);
E.begin(m,now+1000,false);assert.equal(m.pen,0);
assert.equal(E.accept(m,status,device(),now),false,'previous cycle never populates a new shot');
assert.equal(m.pen,0);
m=E.model();E.begin(m,now,false);
assert.equal(E.accept(m,status,device({lastDataAt:new Date(now-5000).toISOString()}),now),false);
assert.equal(E.accept(m,{timerControl:'decaid'},device(),now),false);assert.equal(m.reason,'policy');
assert.equal(E.accept(m,{version:'0.2.0',timerControl:'penetration'},device({cycle:null}),now),false);assert.equal(m.reason,'upgrade');
assert.equal(E.accept(m,status,device({connected:false}),now),false);
assert.equal(E.accept(m,status,device({cycle:{...device().cycle,saved:true}}),now),false,'do not adopt an old completed cycle');
assert.equal(E.accept(m,status,device(),now),false,'old active cycle rejected when machine was seen idle');
m=E.model();E.begin(m,now,true);assert(E.accept(m,status,device(),now),'reloaded live page can recover an active native cycle');
assert.equal(m.start,now-4000);
assert.equal(E.matchDevice([device({deviceId:'other'})],id),null);
assert.equal(E.matchDevice([device({deviceId:'aa:bb'})],id).deviceId,'aa:bb');
assert(E.matchDevice([device({deviceId:id.toLowerCase()})],id));
console.log('PASS ESP timing: native run/hold, previous-cycle isolation, stale/disabled/old plugin, disconnect, active reload and exact primary identity');
