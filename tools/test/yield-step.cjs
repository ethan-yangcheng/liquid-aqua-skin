'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../../index.html'),'utf8');
const ctx={settings:{doseIn:18,doseOut:36},prefs:{profileYields:{}},curProfileObj:null,YIELD_MAX:200,DOSE_MIN:1,DOSE_MAX:60,RATIO_MAX:5,recipeRatio:()=>ctx.settings.doseOut/ctx.settings.doseIn,syncRecipe(){},pushRecipe(){},rememberProfileYield(){},lockedSay(){return false;},savePrefs(){}};
vm.createContext(ctx); const s=html.indexOf('var DOSE_MIN='),e=html.indexOf('// A DE1 profile has no single brew temperature:',s); vm.runInContext(html.slice(s,e),ctx);
ctx.adjust('doseOut',0.5); assert.equal(ctx.settings.doseOut,36.5);
for(const [before,delta,after] of [[74.6,.5,75],[75.1,-.5,75],[74.6,-.5,74.5],[75.1,.5,75.5]]){ctx.settings.doseOut=before;ctx.adjust('doseOut',delta);assert.equal(ctx.settings.doseOut,after);}
ctx.adjustRatio(3); assert.equal(ctx.settings.doseOut,90,'ratio accepts up to 1:5');
ctx.settings.doseOut=199.9; ctx.adjust('doseOut',0.5); assert.equal(ctx.settings.doseOut,200,'yield reaches 200 g');
ctx.settings.doseIn=50; ctx.settings.doseOut=200; ctx.adjustRatio(1); assert.equal(ctx.settings.doseOut,200,'yield clamps at 200 g');
assert.ok(html.includes('var YIELD_MAX=200, RATIO_MAX=5'));
assert.ok(html.includes('get min(){ return Math.max(1,+settings.doseIn||1); }'));
console.log('PASS: upstream 200 g yield ceiling, dose-relative minimum, 1:5 ratio and direct 0.1 g values.');
