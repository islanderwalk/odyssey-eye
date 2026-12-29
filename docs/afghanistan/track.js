/* 阿富汗地圖：訪問追蹤 v2
   節點＝使用者現在停在哪裡（地圖範圍、點位卡片、展開的區塊）。每個節點記進入、離開、停留毫秒和上一個節點，後台就能排出整條路徑。
   不記錄：GPS、輸入內容、複製到的文字。?stats 開啟的頁面不計入。在統計區塊按「不要記錄我」之後只算一次來訪。 */
(function(){
'use strict';
var W=window.AFG_API||'https://afghanistan-analytics.islanderwalk-tools.workers.dev',P=new URLSearchParams(location.search),doc=document,nav=navigator;
if(P.has('stats')||location.hash.indexOf('#stats')===0)return;
var IDLE=18e5,PAUSE=18e4,now=Date.now,root=doc.documentElement;
function get(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function rid(){var a=new Uint8Array(12),s='';crypto.getRandomValues(a);for(var i=0;i<12;i++)s+='0123456789abcdefghijklmnopqrstuv'[a[i]&31];return now().toString(36)+s;}
function send(body,last){
  var b=JSON.stringify(body);
  if(last&&nav.sendBeacon&&nav.sendBeacon(W+'/collect',b))return null;
  return fetch(W+'/collect',{method:'POST',body:b,keepalive:b.length<6e4});
}

/* 從哪裡來：網址參數優先，再看來源網站，再看是不是在某個 App 裡面開的 */
function source(){
  var p=P.get('src')||P.get('from')||P.get('utm_source');
  if(p==='ig')return P.get('utm_content')==='link_in_bio'?'bio':'instagram';                     // Instagram 自己加在連結後面的參數
  if(p)return p.toLowerCase().replace(/[^\w.\-\u4e00-\u9fff]/g,'').slice(0,40)||'direct';
  var h='';try{h=doc.referrer?new URL(doc.referrer).hostname.replace(/^(www|l|lm|m)\./,''):'';}catch(e){}
  if(/instagram/i.test(h)||(!h&&/Instagram/.test(nav.userAgent)))return 'instagram';
  if(h&&h!==location.hostname)return h;
  return 'direct';
}
var utm={};['source','medium','campaign','content','term'].forEach(function(k){var v=P.get('utm_'+k);if(v)utm[k]=v;});
var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}

/* 不要記錄我：只送一次「有人來過」 */
if(get('afg.off')===1||nav.globalPrivacyControl===true||nav.doNotTrack==='1'){
  var once=send({v:2,min:1,now:now(),sid:rid(),n:1,s:{t0:now(),src:source(),lang:nav.language||''}});if(once)once.catch(function(){});return;
}

var mq=function(q){return !!(window.matchMedia&&matchMedia(q).matches);},cn=nav.connection||{};
function num(x){return typeof x==='number'&&isFinite(x)?x:undefined;}
var dev={sw:screen.width,sh:screen.height,vw:innerWidth,vh:innerHeight,dpr:Math.round((window.devicePixelRatio||1)*100)/100,orient:innerWidth>innerHeight?'landscape':'portrait',touch:nav.maxTouchPoints||0,cores:num(nav.hardwareConcurrency),mem:num(nav.deviceMemory),
  scheme:mq('(prefers-color-scheme: dark)')?'dark':'light',rm:mq('(prefers-reduced-motion: reduce)'),net:cn.type,etype:cn.effectiveType,down:num(cn.downlink),rtt:num(cn.rtt),save:cn.saveData};
if(nav.getBattery)nav.getBattery().then(function(b){dev.batt=Math.round(b.level*100);dev.charging=b.charging;}).catch(function(){});

/* 訪客與來訪 */
var V=get('afg.v');if(!V||!V.id)V={id:rid(),fa:now(),n:0};
var S,q=[],perf={},lite=false,vis=!doc.hidden,mark=now(),act=now(),cur=null,taps=0,errs=0,entry='';
function begin(){
  var o=get('afg.s');
  if(!S&&o&&o.id&&now()-o.last<IDLE)S=o;                                  // 30 分鐘內重新整理或回來，算同一次
  else{V.n++;put('afg.v',V);S={id:rid(),t0:now(),last:now(),seq:0,ms:0,ev:0,flags:0,path:[],depth:0};entry='';cur=null;taps=errs=0;}
}
function tick(){                                                          // 只算看得見、而且三分鐘內有動作的時間
  var t=now(),end=Math.min(t,act+PAUSE);
  if(vis&&end>mark){S.ms+=end-mark;if(cur)cur.ms+=end-mark;}
  mark=t;
}
function ev(type,node,prev,ms,val){S.seq++;S.ev++;S.last=now();q.push([S.seq,now(),type,node||null,prev||null,ms==null?null:Math.round(ms),val==null?null:String(val)]);if(q.length>=60)flush();}
function leave(){
  if(!cur)return;tick();
  var x={};if(cur.read)x.read=cur.read;if(cur.of){x.p=cur.p;x.of=cur.of;}
  S.path[S.path.length-1]=[cur.node,Math.round(cur.ms)];
  ev('node_exit',cur.node,null,cur.ms,Object.keys(x).length?JSON.stringify(x):null);
}
function enter(n){
  if(!n||(cur&&cur.node===n))return;var p=cur&&cur.node;leave();
  cur={node:n,ms:0,read:0,p:0,of:0};if(S.path.length<200)S.path.push([n,0]);else S.path[199]=[n,0];
  if(!entry)entry=S.entry||(S.entry=n);
  if(/^(sight|hotel|transport):/.test(n))S.flags|=2;
  ev('node_enter',n,p);
}
function flush(last){
  tick();if(cur)S.path[S.path.length-1]=[cur.node,Math.round(cur.ms)];
  if(!q.length&&!last)return;
  var e=q.splice(0,110),b={v:2,now:now(),vid:V.id,sid:S.id,n:V.n,fa:V.fa,
    s:{t0:S.t0,src:S.src||(S.src=source()),ref:S.ref||(S.ref=doc.referrer||''),qs:S.qs||(S.qs=location.search.slice(1)),utm:utm,entry:S.entry,lang:nav.language||'',langs:nav.languages?[].slice.call(nav.languages,0,6):[],tz:tz,tzo:-new Date().getTimezoneOffset(),wd:nav.webdriver===true,d:dev},
    p:perf,r:{t1:now(),ms:Math.round(S.ms),ev:S.ev,flags:S.flags,exit:cur&&cur.node,path:S.path},e:e};
  put('afg.s',S);
  var r=send(b,last);
  if(r)r.then(function(x){if(x.status>=500)throw 0;return x.json().then(function(j){if(j.lite)lite=true;},function(){});}).catch(function(){if(q.length<400)q=e.concat(q);});
}

/* 現在在哪個節點：卡片 → 正在看的展開區塊 → 地圖範圍 */
var A=window.AFG||{id:function(){return null;},lang:function(){return 'zh';},unit:function(){return null;}},card=doc.getElementById('card'),lb=doc.getElementById('lb'),SEC={'permit-acc':'permit','sos-acc':'sos','border-steps':'border','ethnic-acc':'ethnic','atm-acc':'money','stats':'stats'},Z={zNorth:'north',zCity:'kabul',zTj:'tajikistan',zFull:'full'};
function scope(){for(var k in Z){var b=doc.getElementById(k);if(b&&b.getAttribute('aria-pressed')==='true')return 'map:'+Z[k];}return 'map:north';}
function where(){
  if(card&&card.classList.contains('show')&&card.hasAttribute('data-i'))return A.id(+card.getAttribute('data-i'));
  var o=doc.querySelector('main > .acc.open');
  if(o&&SEC[o.id]){var r=o.getBoundingClientRect();if(r.top<innerHeight*.72&&r.bottom>innerHeight*.28)return 'sec:'+SEC[o.id];}
  return scope();
}
function sync(){enter(where());}
var wait=0;function soon(){if(!wait)wait=setTimeout(function(){wait=0;sync();},120);}

begin();sync();
var mo=new MutationObserver(soon);
if(card)mo.observe(card,{attributes:true,attributeFilter:['class','data-i']});
[].forEach.call(doc.querySelectorAll('main > .acc'),function(a){mo.observe(a,{attributes:true,attributeFilter:['class']});});
Object.keys(Z).forEach(function(k){var b=doc.getElementById(k);if(b)mo.observe(b,{attributes:true,attributeFilter:['aria-pressed']});});
if(lb)new MutationObserver(function(){
  if(lb.classList.contains('show')&&!lb.__on){lb.__on=1;S.flags|=8;var c=lb.querySelector('.lbc');ev('photo_view',cur&&cur.node,null,null,c?c.textContent.split('/')[0].trim():1);}
  else if(!lb.classList.contains('show'))lb.__on=0;
}).observe(lb,{attributes:true,attributeFilter:['class']});

/* 有動作：更新閒置計時；隔太久回來算新的一次 */
function awake(){var t=now();if(t-S.last>IDLE&&t-act>IDLE){tick();S.last=0;put('afg.s',null);S=null;begin();mark=t;act=t;sync();return;}if(t-act>PAUSE){tick();mark=t;}act=t;}
['pointerdown','keydown','touchstart'].forEach(function(n){addEventListener(n,awake,{passive:true,capture:true});});

/* 點擊 */
function out(a){
  var h=a.getAttribute('href')||'',k=/^tel:/.test(h)?'tel':/google\.[a-z.]+\/maps|maps\.app|maps\.google/.test(h)?'maps':/instagram\.com/.test(h)?'instagram':/wa\.me|whatsapp/.test(h)?'whatsapp':/^https?:/.test(h)?'source':'';
  if(!k)return false;var v='';if(k==='source')try{v=new URL(h).hostname;}catch(e){}
  S.flags|=4;ev('outbound_click','out:'+k,cur&&cur.node,null,v||null);flush();return true;
}
doc.addEventListener('click',function(e){
  var t=e.target;if(!t||!t.closest)return;var x;
  if((x=t.closest('a[href]'))&&out(x))return;
  if(x=t.closest('.copybtn')){S.flags|=4;ev('copy',cur&&cur.node,null,null,/^\+/.test(x.getAttribute('data-coord')||'')?'phone':'coord');return;}
  if(t.closest('[data-setlang]'))return;                                  // 真的換過去才記，見下面
  for(var k in Z)if(t.closest('#'+k)){S.flags|=1;var s=scope();if(s!=='map:'+Z[k])ev('map_zoom','map:'+Z[k],s);return;}
  if(x=t.closest('.modeseg button[data-mode]')){S.flags|=1;ev('node_click','layer:'+x.getAttribute('data-mode'),cur&&cur.node);return;}
  if(x=t.closest('[data-eth]')){ev('node_click','ethnic:'+x.getAttribute('data-eth'),cur&&cur.node);return;}
  if(x=t.closest('.card .nav[data-go]')){ev('node_click',A.id(+x.getAttribute('data-go')),cur&&cur.node,null,'next');return;}
  if((x=t.closest('.fc[data-i]'))){ev('node_click',A.id(+x.getAttribute('data-i')),cur&&cur.node,null,'strip');return;}
  var box=t.closest('#mapbox');
  if(box&&!t.closest('#card')){                                           // 卡片蓋在地圖上，點卡片不算點地圖
    S.flags|=1;var pin=t.closest('[data-i]'),u=A.unit(e.clientX,e.clientY),xy=u?u.join(','):null;
    if(pin&&pin.getAttribute('data-i')>=0){                               // 點很密時地圖會挑最近的那個，所以等卡片打開再看是哪一個
      var was=cur&&cur.node,id=A.id(+pin.getAttribute('data-i'));
      setTimeout(function(){ev('marker_tap',card&&card.classList.contains('show')?A.id(+card.getAttribute('data-i')):id,was,null,xy);},0);
    }
    else if(!lite&&taps++<30)ev('map_tap',scope(),null,null,xy);
  }
},true);
/* 換語言：等畫面真的換了才記；慢網連點幾次只算一次 */
var lg=A.lang();new MutationObserver(function(){var l=A.lang();if(l!==lg){ev('language_switch',cur&&cur.node,null,null,lg+'>'+l);lg=l;}}).observe(root,{attributes:true,attributeFilter:['lang']});
/* 布卡開場：用手掀開（lift）、點一下掀開（tap）還是直接看地圖（skip），花了多久 */
function veil(){var v=window.VEIL;if(!v||!v.how)return false;ev('node_click','sec:veil',cur&&cur.node,v.ms,v.how);return true;}
if(!veil())doc.addEventListener('veil',veil);
doc.addEventListener('copy',function(){var n=String(getSelection()||'').length;if(n){S.flags|=4;ev('copy',cur&&cur.node,null,null,'text:'+n);}});

/* 捲動：整頁四個里程碑、卡片內文讀到哪、照片看到第幾張 */
var sw=0;
function depth(){
  sw=0;act=now();var h=root.scrollHeight,p=h?Math.round((scrollY+innerHeight)/h*100):0;
  if(!lite)[25,50,75,100].forEach(function(m){if(p>=m-1&&S.depth<m){S.depth=m;ev('scroll_depth',cur&&cur.node,null,null,m);}});
  soon();
}
addEventListener('scroll',function(e){
  var t=e.target;act=now();
  if(t===doc||t===root||t===doc.body){if(!sw)sw=setTimeout(depth,350);return;}
  if(!cur||!t.classList)return;
  if(t.classList.contains('photos')){var w=t.clientWidth||1,k=Math.round(Math.abs(t.scrollLeft)/w)+1;cur.of=t.children.length;if(k>1)S.flags|=8;if(k>cur.p)cur.p=k;}
  else if(t.classList.contains('body')&&t.closest('.card')){var r=Math.round((t.scrollTop+t.clientHeight)/t.scrollHeight*100);if(r>cur.read)cur.read=Math.min(100,r);}
},{passive:true,capture:true});

/* 影片 */
doc.addEventListener('play',function(e){if(e.target.tagName==='VIDEO'&&!e.target.__p){e.target.__p=[];S.flags|=8;ev('video_play',cur&&cur.node);}},true);
doc.addEventListener('timeupdate',function(e){var v=e.target;if(v.tagName!=='VIDEO'||!v.__p||!v.duration)return;act=now();var p=v.currentTime/v.duration*100;[25,50,75,99].forEach(function(m){if(p>=m&&v.__p.indexOf(m)<0){v.__p.push(m);ev('video_progress',cur&&cur.node,null,null,m===99?100:m);}});},true);

/* 錯誤與速度 */
/* Instagram、Facebook 塞進頁面的程式出錯，不是這個網頁的錯 */
var INJ=/dispatchToBridge|sendPostMessage|webkit\.messageHandlers|_AutofillCallback|instantSearchSDK|^Script error\.? *$/;
function bug(m,st){if(INJ.test(m+' '+(st||'')))return;if(errs++<5)ev('error',cur&&cur.node,null,null,String(m).slice(0,200)+(st?' ⏎ '+String(st).split('\n').slice(0,3).join(' ⏎ ').slice(0,360):''));}
addEventListener('error',function(e){if(e.target&&e.target!==window&&e.target.tagName){perf.rerr=(perf.rerr||0)+1;return;}bug(e.message||'error',e.error&&e.error.stack||(e.filename||'')+':'+(e.lineno||''));},true);
addEventListener('unhandledrejection',function(e){var r=e.reason||{};bug('promise: '+(r.message||r),r.stack);});
try{new PerformanceObserver(function(l){l.getEntries().forEach(function(x){perf.lcp=Math.round(x.startTime);});}).observe({type:'largest-contentful-paint',buffered:true});}catch(e){}
try{new PerformanceObserver(function(l){l.getEntries().forEach(function(x){if(x.name==='first-contentful-paint')perf.fcp=Math.round(x.startTime);});}).observe({type:'paint',buffered:true});}catch(e){}   // 用監聽的：載入事件可能比第一次畫面還早
function speed(){
  var n=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
  if(n.responseStart>0)perf.ttfb=Math.round(n.responseStart);if(n.domContentLoadedEventEnd>0)perf.dcl=Math.round(n.domContentLoadedEventEnd);if(n.loadEventEnd>0)perf.load=Math.round(n.loadEventEnd);
}
if(doc.readyState==='complete')setTimeout(speed,50);else addEventListener('load',function(){setTimeout(speed,50);});

/* 每 5 秒送一批；離開或切到背景時用 beacon 送最後一批 */
setTimeout(function(){flush();},1500);setInterval(function(){if(vis)flush();},5000);
doc.addEventListener('visibilitychange',function(){tick();vis=!doc.hidden;mark=now();if(!vis)flush(true);else awake();});
addEventListener('pagehide',function(){tick();vis=false;flush(true);});
if(!window.AFG||!window.__afgReady)bug('主程式沒有啟動');
})();
