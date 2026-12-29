/* 阿富汗地圖統計：公開畫面（七種語言，只有加總）和兩版共用的工具。站主登入後才另外下載 stats-owner.js */
(function(){
'use strict';
const A=window.AFG,API=window.AFG_API||'https://afghanistan-analytics.islanderwalk-tools.workers.dev',DAY=864e5,OFF=270*6e4,
  sec=document.getElementById('stats'),box=document.getElementById('stats-panel'),L=()=>Math.max(0,['zh','en','ja','ko','th','ru','ur'].indexOf(A.lang())),
  TAG=['zh-TW','en','ja','ko','th','ru','ur'],still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const T={
  range:['近 30 天','Last 30 days','過去30日間','최근 30일','30 วันล่าสุด','Последние 30 дней','پچھلے 30 دن'],
  people:['30 天訪客','Visitors, 30 days','30日間の訪問者','30일 방문자','ผู้เข้าชม 30 วัน','Посетители за 30 дней','30 دن کے وزیٹر'],
  top:['大家最常看','Most viewed places','よく見られている場所','가장 많이 본 곳','สถานที่ที่คนดูมากที่สุด','Самые просматриваемые места','سب سے زیادہ دیکھے گئے مقامات'],
  from:['從哪裡來','Where visitors are','訪問者の国・地域','방문자 지역','ผู้เข้าชมมาจากไหน','Откуда посетители','وزیٹر کہاں سے ہیں'],
  other:['其他地區','Elsewhere','その他','기타 지역','ที่อื่น ๆ','Другие страны','دیگر علاقے'],
  since:['景點排行從 {d} 起累積','Place ranking counts from {d}','場所の順位は{d}から集計','장소 순위는 {d}부터 집계','อันดับสถานที่นับตั้งแต่ {d}','Рейтинг мест ведётся с {d}','مقامات کی درجہ بندی {d} سے شمار ہے'],
  empty:['還沒有資料','No data yet','まだデータがありません','아직 데이터가 없습니다','ยังไม่มีข้อมูล','Пока нет данных','ابھی کوئی ڈیٹا نہیں'],
  retry:['重試','Try again','再試行','다시 시도','ลองอีกครั้ง','Повторить','دوبارہ کوشش کریں'],
  note:['這個頁面會記錄來訪的 IP、大概城市、設備和看過的點位，只有站主看得到明細；這裡只公開加總。',
    'This page records each visit: IP address, approximate city, device and the places opened. Only the site owner sees the details; only totals are public here.',
    'このページは訪問ごとに IP アドレス、おおよその都市、端末、開いた場所を記録します。詳細を見られるのはサイト運営者だけで、ここでは合計のみ公開しています。',
    '이 페이지는 방문할 때마다 IP 주소, 대략적인 도시, 기기, 열어본 장소를 기록합니다. 상세 내용은 사이트 운영자만 볼 수 있고, 여기에는 합계만 공개합니다.',
    'หน้านี้บันทึก IP เมืองโดยประมาณ อุปกรณ์ และสถานที่ที่เปิดดูในการเข้าชมแต่ละครั้ง มีเพียงเจ้าของเว็บเท่านั้นที่เห็นรายละเอียด ที่นี่แสดงเฉพาะยอดรวม',
    'Страница записывает при каждом посещении IP-адрес, примерный город, устройство и открытые места. Подробности видит только владелец сайта, здесь публикуются лишь итоги.',
    'یہ صفحہ ہر وزٹ پر آئی پی ایڈریس، اندازاً شہر، ڈیوائس اور دیکھے گئے مقامات محفوظ کرتا ہے۔ تفصیل صرف سائٹ کا مالک دیکھ سکتا ہے، یہاں صرف مجموعی اعداد دکھائے جاتے ہیں۔'],
  off:['不要記錄我','Don’t record me','記録しない','기록하지 않기','ไม่ต้องบันทึกฉัน','Не записывать меня','میرا ریکارڈ نہ رکھیں'],
  offed:['已停止記錄這個瀏覽器：之後只算一次來訪，不留任何細節。','Recording is off in this browser. Visits are only counted, with no details kept.','このブラウザでは記録を停止しました。今後は訪問回数だけを数え、詳細は残しません。','이 브라우저에서는 기록을 껐습니다. 앞으로 방문 횟수만 세고 상세 정보는 남기지 않습니다.','หยุดบันทึกในเบราว์เซอร์นี้แล้ว จะนับเพียงจำนวนครั้งที่เข้าชม ไม่เก็บรายละเอียด','Запись в этом браузере отключена. Учитывается только сам факт посещения, без подробностей.','اس براؤزر میں ریکارڈنگ بند ہے۔ اب صرف وزٹ کی گنتی ہوگی، کوئی تفصیل محفوظ نہیں ہوگی۔'],
  on:['恢復記錄','Turn recording back on','記録を再開','다시 기록하기','เปิดการบันทึกอีกครั้ง','Включить запись снова','ریکارڈنگ دوبارہ شروع کریں'],
  own:['站主登入','Owner sign-in','運営者ログイン','운영자 로그인','เจ้าของเข้าสู่ระบบ','Вход для владельца','مالک لاگ اِن']
},t=k=>T[k][L()];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const mem={},get=k=>{try{return JSON.parse(localStorage.getItem(k));}catch(e){return mem[k];}},put=(k,v)=>{mem[k]=v;try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const num=n=>n==null?'—':Math.round(n).toLocaleString('en-US');
function stay(ms){                                    // 停留時間：不到一分鐘講秒，超過一小時講時分
  if(ms==null||isNaN(ms))return '—';const s=Math.round(ms/1000),u=[['秒','分','小時'],['s','min','h'],['秒','分','時間'],['초','분','시간'],['วิ','นาที','ชม.'],['с','мин','ч'],['سیکنڈ','منٹ','گھنٹے']][L()],p=(n,i)=>n+'<small> '+u[i]+'</small>';
  return s<60?p(s,0):s<3600?p(Math.floor(s/60),1)+(s%60?' '+p(s%60,0):''):p(Math.floor(s/3600),2)+' '+p(Math.floor(s%3600/60),1);
}
const day=ts=>new Date(ts+OFF).toISOString().slice(0,10),md=d=>+d.slice(5,7)+'/'+ +d.slice(8,10);
const flag=c=>/^[A-Z]{2}$/.test(c||'')?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):'🌐';
const land=c=>{if(!c)return t('other');try{return new Intl.DisplayNames([TAG[L()]],{type:'region'}).of(c)||c;}catch(e){return c;}};
const times=n=>[n+' 次',n+(n===1?' visit':' visits'),n+' 回',n+'회',n+' ครั้ง',n+' посещ.',n+' وزٹ'][L()];

/* ── 後端 ── */
async function api(path,o){
  o=o||{};const k=get('afg.k')||window.AFG_KEY,h=o.pub?{}:k?{Authorization:'Bearer '+k}:{};if(o.body)h['Content-Type']='application/json';
  const c=new AbortController(),tm=setTimeout(()=>c.abort(),20000);
  try{const r=await fetch(API+path,{method:o.body?'POST':'GET',headers:h,body:o.body?JSON.stringify(o.body):undefined,signal:c.signal}),j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||r.status);e.status=r.status;e.code=j.error;throw e;}return j;}
  finally{clearTimeout(tm);}
}

/* ── 走勢圖：手指左右滑看每一點，直的滑還是捲動頁面 ── */
const nice=m=>{const p=Math.pow(10,Math.floor(Math.log10(m||1)));return [1,2,3,4,5,6,8,10].map(k=>k*p).find(v=>v>=m-1e-9);};
function trend(el,read,P,o){
  o=o||{};const n=P.length,W=Math.max(220,el.clientWidth),H=o.h||156,top=16,bot=22,all=[];P.forEach(p=>{if(p.v!=null)all.push(p.v);if(p.p!=null)all.push(p.p);});
  const max=(o.nice||nice)(Math.max.apply(null,all.concat(o.min||1))),X=i=>n<2?W/2:5+(W-10)*i/(n-1),Y=v=>top+(H-top-bot)*(1-v/max),f=o.fmt||num,strip=s=>s.replace(/<[^>]+>/g,'');
  const line=k=>{let d='',on=0,dots='';P.forEach((p,i)=>{const v=p[k];if(v==null){on=0;return;}d+=(on?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);if(!on&&(i===n-1||P[i+1][k]==null))dots+='<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="3" fill="var(--accent)"/>';on=1;});return [d,k==='v'?dots:''];};
  const [d,dots]=line('v'),q=o.prev?line('p')[0]:'',solid=d.indexOf('M',1)<0&&d,first=P.findIndex(p=>p.v!=null),last=n-1-P.slice().reverse().findIndex(p=>p.v!=null),ax=[0,Math.floor((n-1)/2),n-1].filter((v,i,a)=>a.indexOf(v)===i),g=[max,max/2].filter(v=>o.fmt||v%1===0);
  el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" height="'+H+'" aria-hidden="true" style="direction:ltr"><defs><linearGradient id="sxg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".22"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>'
    +g.map(v=>'<path d="M0 '+Y(v)+'H'+W+'" stroke="var(--border)"/><text x="0" y="'+(Y(v)-4)+'" font-size="12" fill="var(--muted)">'+strip(f(v))+'</text>').join('')+'<path d="M0 '+Y(0)+'H'+W+'" stroke="var(--border)"/>'
    +(solid?'<path d="'+d+'L'+X(last)+' '+Y(0)+'L'+X(first)+' '+Y(0)+'Z" fill="url(#sxg)"/>':'')+(q?'<path d="'+q+'" fill="none" stroke="var(--c0)" stroke-width="1.6" stroke-dasharray="1 4" stroke-linecap="round"/>':'')
    +'<path d="'+d+'" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'+dots
    +ax.map(i=>'<text x="'+(i===0?0:i===n-1?W:X(i))+'" y="'+(H-4)+'" font-size="12" fill="var(--muted)" text-anchor="'+(n<2||(i&&i<n-1)?'middle':i?'end':'start')+'">'+P[i].k+'</text>').join('')
    +'<g class="cx"><path stroke="var(--text)" stroke-opacity=".45"/><circle r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/></g></svg>';
  let at=-1;const cx=el.querySelector('.cx'),set=i=>{i=Math.max(0,Math.min(n-1,i));if(i===at)return;at=i;const p=P[i];cx.children[0].setAttribute('d','M'+X(i)+' '+top+'V'+Y(0));const c=cx.children[1];c.style.display=p.v==null?'none':'';if(p.v!=null){c.setAttribute('cx',X(i));c.setAttribute('cy',Y(p.v));}read.innerHTML=o.say(p,i);el.setAttribute('aria-valuenow',i);el.setAttribute('aria-valuetext',strip(o.say(p,i)));};
  const hit=e=>set(Math.round((e.clientX-el.getBoundingClientRect().left-5)/(W-10)*(n-1)));
  el.onpointerdown=hit;el.onpointermove=e=>{if(e.pointerType==='mouse'||e.pressure>0||e.buttons)hit(e);};
  el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-valuemin',0);el.setAttribute('aria-valuemax',n-1);el.setAttribute('aria-label',o.label||'');
  el.onkeydown=e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(s){e.preventDefault();set(at+s);}};set(o.at==null?n-1:o.at);
}
/* 橫條列：左名右數，下面一條比例 */
const row=o=>'<li><button type="button" class="sx-li'+(o.img||o.ic?' th':'')+'" '+(o.act||'')+'>'+(o.img?'<img src="'+o.img+'" alt="" loading="lazy" decoding="async">':o.ic?'<span class="ic">'+o.ic+'</span>':'')
  +'<span class="nm">'+o.name+(o.sub?'<small>'+o.sub+'</small>':'')+'</span><span class="vl">'+o.val+(o.more?'<small>'+o.more+'</small>':'')+'</span><span class="br"><i style="width:'+Math.max(1.5,o.pct)+'%'+(o.color?';background:'+o.color:'')+'"></i></span></button></li>';
/* 數字跑上去：只在第一次出現時跑，系統關掉動畫就直接給結果 */
function count(root){
  if(still())return;root.querySelectorAll('[data-up]').forEach(el=>{const to=+el.getAttribute('data-up'),t0=performance.now();if(!(to>4))return;(function f(now){const p=Math.max(0,Math.min(1,(now-t0)/620)),e=1-Math.pow(1-p,3);el.textContent=num(to*e);if(p<1)requestAnimationFrame(f);})(t0);});
}

/* ── 底部明細：手機返回鍵會先關它 ── */
let sh=null,after=null;
function sheet(title,html,o){
  o=o||{};const body='<div class="sx-sh">'+(o.back?'<button type="button" class="sx-x" data-back aria-label="返回">‹</button>':'')+'<h3>'+title+'</h3><button type="button" class="sx-x" data-close aria-label="關閉">×</button></div><div class="sx-sb">'+html+'</div>';
  if(!sh){sh=document.createElement('div');sh.className='sx';sh.style.padding=0;sh.innerHTML='<div class="sx-scrim" data-close></div><div class="sx sx-sheet" role="dialog" aria-modal="true" tabindex="-1"></div>';document.body.appendChild(sh);document.documentElement.style.overflow='hidden';try{history.pushState({sx:1},'');}catch(e){}
    sh.addEventListener('click',e=>{if(e.target.closest('[data-close]'))close();});sh.last=document.activeElement;}
  const p=sh.lastChild;p.innerHTML=body;p.focus({preventScroll:true});sh.onback=o.back||null;const b=p.querySelector('[data-back]');if(b)b.onclick=()=>o.back();return p.querySelector('.sx-sb');
}
function gone(){if(!sh)return;const l=sh.last;sh.remove();sh=null;document.documentElement.style.overflow='';if(l&&l.isConnected&&l.focus)l.focus({preventScroll:true});if(S.live&&S.onclose)S.onclose();if(after){const f=after;after=null;setTimeout(f,30);}}
function close(then){after=typeof then==='function'?then:null;if(!sh){gone();if(after){after();after=null;}return;}if(history.state&&history.state.sx)history.back();else gone();}
addEventListener('popstate',()=>{if(sh&&!(history.state&&history.state.sx))gone();});
addEventListener('keydown',e=>{if(e.key==='Escape'&&sh)close();});
function toast(m,ms){const d=document.createElement('div');d.className='sx sx-toast';d.setAttribute('role','status');d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),ms||2600);}
async function copy(s){try{await navigator.clipboard.writeText(s);}catch(e){const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();}toast('已複製');}
/* 跳到地圖上的點位 */
function goto(i){close(()=>{A.box.scrollIntoView({block:'start',behavior:still()?'auto':'smooth'});setTimeout(()=>A.show(i),still()?0:420);});}

/* ── 公開畫面 ── */
let D=null,peek=0,jump=/[?&]stats\b/.test(location.search)||/^#stats/.test(location.hash);
const land1=()=>{if(jump){jump=false;sec.scrollIntoView();}};   // 從統計連結進來：內容畫好之後才捲，不然會停在半路
const skel=()=>'<div class="sx"><div class="sx-skel" role="status" aria-label="'+esc(A.tr('載入中…'))+'"><i></i><i></i><i></i></div></div>';
const oops=()=>'<div class="sx"><div class="sx-empty">'+esc(A.tr('統計服務未回應。'))+'<br><button type="button" class="sx-btn" data-p="retry">'+t('retry')+'</button></div></div>';
function foot(){
  const off=get('afg.off')===1;
  return '<p class="sx-note" style="margin-top:22px">'+esc(off?t('offed'):t('note'))+'</p><div class="sx-row"><button type="button" class="sx-btn" data-p="'+(off?'on':'off')+'">'+t(off?'on':'off')+'</button><button type="button" class="sx-btn" data-p="'+(peek?'back':'own')+'">'+(peek?'回到站主版':t('own'))+'</button></div>';
}
function pub(){
  const d=D,P=[],m=Object.fromEntries(d.daily||[]),now=Date.now();for(let i=29;i>=0;i--){const k=day(now-i*DAY);P.push({k:md(k),v:m[k]||(k<d.since?null:0)});}
  const cc=d.countries||[],mc=Math.max(1,...cc.map(c=>c.count)),sum=cc.reduce((a,c)=>a+c.count,0)||1,hs=(d.hotSpots||[]).filter(h=>A.idx(h.name)>=0).slice(0,8),mh=Math.max(1,...hs.map(h=>h.count));
  const k=(n,v)=>'<div><span class="k">'+n+'</span><span class="v">'+v+'</span></div>',up=n=>'<span data-up="'+n+'">'+num(n)+'</span>';
  box.innerHTML='<div class="sx"><div class="sx-kpi">'+k(esc(A.tr('總訪問')),up(d.total))+k(esc(A.tr('今日')),up(d.today))+k(esc(A.tr('平均停留')),stay(d.avgStaySec==null?null:d.avgStaySec*1000))+k(t('people'),up(d.uniqueVisitors))+'</div>'
    +'<section class="sx-sec"><h3>'+t('range')+'</h3><div class="sx-read" style="margin-top:6px"></div><div class="sx-plot"></div></section>'
    +'<section class="sx-sec"><h3>'+t('top')+'</h3>'+(d.spotsSince?'<p class="say">'+t('since').replace('{d}',md(d.spotsSince))+'</p>':'')+(hs.length?'<ul class="sx-list">'+hs.map(h=>{const i=A.idx(h.name);return row({img:A.thumb(i),ic:'📍',name:esc(A.name(i)),val:num(h.count),pct:h.count/mh*100,act:'data-go="'+i+'"'});}).join('')+'</ul>':'<div class="sx-empty">'+t('empty')+'</div>')+'</section>'
    +'<section class="sx-sec"><h3>'+t('from')+'</h3>'+(cc.length?'<ul class="sx-list">'+cc.slice(0,8).map(c=>row({name:flag(c.country)+' '+esc(land(c.country)),val:num(c.count),more:Math.round(c.count/sum*100)+'%',pct:c.count/mc*100,act:'tabindex="-1" style="cursor:default"'})).join('')+'</ul>':'<div class="sx-empty">'+t('empty')+'</div>')+'</section>'+foot()+'</div>';
  trend(box.querySelector('.sx-plot'),box.querySelector('.sx-read'),P,{label:t('range'),say:p=>'<b>'+(p.v==null?'—':times(p.v))+'</b> <span>'+p.k+'</span>'});count(box);
}
async function start(){
  sec.classList.add('sx-on');
  if(get('afg.k')||window.AFG_KEY)return owner();
  if(!D)box.innerHTML=skel();
  try{D=await api('/stats?days=30',{pub:1});if(D.v!==2)D=Object.assign({daily:[],since:'9999'},D,{countries:[],hotSpots:[]});pub();land1();}catch(e){box.innerHTML=oops();}
}
/* ── 站主 ── */
function owner(){
  if(S.owner)return S.owner(box);box.innerHTML=skel();
  const j=document.createElement('script');j.src='stats-owner.js?v='+A.ver.own;j.onload=()=>S.owner(box);j.onerror=()=>{box.innerHTML=oops();};document.head.appendChild(j);
}
/* 站主想看訪客看到的樣子：同一個位置換成公開版 */
async function look(){peek=1;S.live=null;box.innerHTML=skel();try{D=await api('/stats?days=30',{pub:1});pub();sec.scrollIntoView();}catch(e){box.innerHTML=oops();}}
function signout(quiet){if(!quiet)api('/logout',{body:{}}).catch(()=>{});put('afg.k',null);D=null;start();}
const ERR={code:'這個連結已經用過或過期了',password:'密碼不對',short:'密碼至少 8 個字',unset:'還沒有設定密碼',locked:'錯太多次，15 分鐘後再試'};
function login(code){
  const b=sheet(code?'設定站主密碼':'站主登入','<form class="sx-form"><p class="say" style="margin:0 0 12px;color:var(--muted)">'+(code?'自己取一個密碼，至少 8 個字。之後在別的瀏覽器用它登入，手機會問你要不要記住。':'登入後看得到每位訪客的路徑、設備和 IP；這個瀏覽器之後的瀏覽不計入統計。')+'</p>'
    +'<input class="sx-in" style="position:absolute;opacity:0;pointer-events:none;height:1px" tabindex="-1" type="text" name="username" autocomplete="username" value="afghanistan-map" readonly aria-hidden="true"><input class="sx-in" type="password" name="password" autocomplete="'+(code?'new-password':'current-password')+'" minlength="8" required placeholder="密碼" aria-label="密碼">'
    +'<p class="sx-err" role="alert" style="min-height:22px;margin:6px 0;color:var(--bad);font-weight:650"></p><button type="submit" class="sx-btn pri" style="width:100%">'+(code?'設定並登入':'登入')+'</button></form>');
  const f=b.querySelector('form'),er=b.querySelector('.sx-err'),bt=b.querySelector('[type=submit]');setTimeout(()=>f.password.focus(),260);
  f.onsubmit=async e=>{
    e.preventDefault();bt.disabled=true;er.textContent='';
    try{
      const r=await api('/login',{body:code?{code:code,password:f.password.value}:{password:f.password.value},pub:1});put('afg.k',r.token);put('afg.off',null);   // 站主這支手機改用「是我」排除；留著「不要記錄我」的話每次還是會算一次
      // 這個瀏覽器是站主自己：給它編號並標記，之後不計入
      let v=get('afg.v');if(!v||!v.id){v={id:'o'+Date.now().toString(36)+Math.random().toString(36).slice(2,14),fa:Date.now(),n:0};put('afg.v',v);}
      await api('/own',{body:{vid:v.id}}).catch(()=>{});close(owner);
    }catch(x){er.textContent=ERR[x.code]||(x.status?'後端回報錯誤：'+x.message:'連不上統計後端，請再試一次');bt.disabled=false;}
  };
}
box.addEventListener('click',e=>{
  const b=e.target.closest('[data-p],[data-go]');if(!b||S.live)return;const p=b.getAttribute('data-p');
  if(b.hasAttribute('data-go'))return goto(+b.getAttribute('data-go'));
  if(p==='retry')start();else if(p==='off'||p==='on'){put('afg.off',p==='off'?1:null);pub();}else if(p==='back'){peek=0;owner();}else if(p==='own')login();
});
document.querySelectorAll('#langbar button').forEach(b=>b.addEventListener('click',()=>{if(D&&!S.live)pub();}));
let rw=0,lw=innerWidth;addEventListener('resize',()=>{if(innerWidth===lw)return;lw=innerWidth;clearTimeout(rw);rw=setTimeout(()=>{if(S.live)S.live();else if(D)pub();},200);});
const S=window.AFGS={A,api,esc,num,stay,day,md,flag,land,trend,row,count,sheet,close,toast,copy,goto,get,put,signout,still,skel,oops,nice,DAY,OFF,API,start,look,land1,shown:()=>!!sh};
/* 一次性連結 #owner=代碼：拿到就從網址拿掉，不留在歷史紀錄裡 */
const c=/^#stats-owner=([\w-]{8,})/.exec(location.hash);
if(c){try{history.replaceState(history.state,'',location.pathname+location.search+'#stats');}catch(e){}put('afg.k',null);start();login(c[1]);}else start();
})();
