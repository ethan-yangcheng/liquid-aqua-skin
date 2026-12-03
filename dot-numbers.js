// Use round-dot numerals only at 24px or larger. Text-node changes from live
// measurements do not trigger re-measurement; structural changes and resize do.
(function(){
  'use strict';
  var selector='.weight-num,.timer-big,.gauge-val,.dose-num,.rv,.grind-val,.th-val,'
    +'.mon-big,#monDose,#monYield,#monRatio,.live-num,#kpValue,.kp-key,.ps-slot,'
    +'.ls-stat .v,.lock-clock,.bg-dial,.ph-live .tm';
  var pending=false;
  function refresh(){pending=false;
    document.querySelectorAll(selector).forEach(function(el){
      var use=parseFloat(getComputedStyle(el).fontSize)>=24;
      if(el.classList.contains('dot-number')!==use) el.classList.toggle('dot-number',use);
    });
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh);}}
  document.addEventListener('DOMContentLoaded',function(){
    refresh();
    new MutationObserver(function(changes){
      if(changes.some(function(m){
        if(m.type==='childList') return Array.prototype.some.call(m.addedNodes,function(n){return n.nodeType===1;});
        if(!m.target.matches(selector)) return false;
        if(m.attributeName==='style') return true;
        function withoutDot(s){return String(s||'').split(/\s+/).filter(function(c){return c&&c!=='dot-number';}).sort().join(' ');}
        return withoutDot(m.oldValue)!==withoutDot(m.target.getAttribute('class'));
      })) schedule();
    }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['style','class']});
    new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    window.addEventListener('resize',schedule,{passive:true});
  });
})();
