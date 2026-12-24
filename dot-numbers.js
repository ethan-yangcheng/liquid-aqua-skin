// Numeric-only face across every page, dialog, field and chart at >=15px.
(function(){
  'use strict';
  var MIN=15,pending=false,roots=new Set(),skip=/^(SCRIPT|STYLE|NOSCRIPT)$/;
  function numeric(el){
    if(skip.test(el.tagName)||el.closest('[contenteditable="true"]'))return false;
    if(el.matches('input,textarea,select'))return !/^(password|checkbox|radio|file|hidden|color|range|submit|button|reset|image)$/.test(el.type);
    return Array.prototype.some.call(el.childNodes,function(n){return n.nodeType===3&&/\d/.test(n.nodeValue);});
  }
  function font(el){
    if(!numeric(el)){if(el.classList.contains('dot-number')||el.classList.contains('dot-number-small'))el.classList.remove('dot-number','dot-number-small');return;}
    var cs=getComputedStyle(el),use=parseFloat(cs.fontSize)>=MIN;
    var base=cs.fontFamily.replace(/['"]?Liquid Dot Numbers(?: Heavy| Compact)?['"]?\s*,?\s*/g,'').trim()||'sans-serif';
    if(el.style.getPropertyValue('--dot-base-font')!==base)el.style.setProperty('--dot-base-font',base);
    if(el.classList.contains('dot-number')!==use)el.classList.toggle('dot-number',use);
    if(el.classList.contains('dot-number-small')===use)el.classList.toggle('dot-number-small',!use);
  }
  function refresh(){pending=false;var list=Array.from(roots);roots.clear();
    list.filter(function(r){return !list.some(function(o){return o!==r&&o.contains(r);});}).forEach(function(root){
      if(!root.isConnected)return;font(root);
      var w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT),el;while((el=w.nextNode()))font(el);
    });
  }
  function schedule(root){roots.add(root&&root.nodeType===1?root:document.body);if(!pending){pending=true;requestAnimationFrame(refresh);}}
  function classes(s){return String(s||'').replace(/\bdot-number(?:-small)?\b/g,'').trim();}
  function styles(s){return String(s||'').replace(/--dot-base-font\s*:[^;]+;?/g,'').trim();}
  document.addEventListener('DOMContentLoaded',function(){
    schedule(document.body);
    new MutationObserver(function(changes){
      changes.forEach(function(m){
        if(m.type==='characterData')return schedule(m.target.parentElement);
        if(m.type==='childList')return schedule(m.target);
        if(m.attributeName==='class'&&classes(m.oldValue)===classes(m.target.getAttribute('class')))return;
        if(m.attributeName==='style'&&styles(m.oldValue)===styles(m.target.getAttribute('style')))return;
        schedule(m.target);
      });
    }).observe(document.body,{childList:true,characterData:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['style','class','value']});
    new MutationObserver(function(){schedule(document.body);}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    window.addEventListener('resize',function(){schedule(document.body);},{passive:true});
    document.addEventListener('input',function(e){schedule(e.target);},{passive:true});
  });
  [window.CanvasRenderingContext2D,window.OffscreenCanvasRenderingContext2D].forEach(function(Type){
    if(!Type)return;var d=Object.getOwnPropertyDescriptor(Type.prototype,'font');if(!d||!d.set||!d.get||!d.configurable)return;
    Object.defineProperty(Type.prototype,'font',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){
      d.set.call(this,v);var actual=d.get.call(this),m=actual.match(/^(.*?([\d.]+)px\s+)(.+)$/);
      if(m&&parseFloat(m[2])>=MIN&&actual.indexOf('Liquid Dot Numbers')<0)d.set.call(this,m[1]+'"Liquid Dot Numbers", '+m[3]);
    }});
  });
})();
