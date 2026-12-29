/* 阿富汗地圖統計：站主版。來訪列表一次抓下來，篩選和交叉都在手機上算；逐筆動作（紀錄、熱區、錯誤）才另外問後端。
   路徑的算法：把「一進來就在的地圖」和「關掉卡片回到同一張地圖」拿掉，剩下的才是使用者自己選的站。 */
(function(){
'use strict';
const S=window.AFGS,A=S.A,esc=S.esc,num=S.num,stay=S.stay,day=S.day,md=S.md,flag=S.flag,land=S.land,row=S.row,DAY=S.DAY,OFF=S.OFF,LAND='M224 288l6 1l-6 2l-9-2l-4-3l7 2l3-3l3 3zM651 262l6 0l-2 4l-3 1l-3-5l2 0zM706 262l2 1l-3 4l1 1l-3 0l-2 4l-4 1l-4-1l1-2l12-8zM709 252l5 4l3-1l-5 8l-2 0l0-3l-2-1l1-4l-4-6l4 2l0 1zM460 207l1 4l-2 0l-5 19l-3 1l-3-1l-1-7l2-3l0-8l6-3l3-5l2 3zM647 208l4 2l2 8l5 3l1 4l2 0l5 7l1 4l-1 7l-7 13l-6 2l-3-2l-3 2l-6-2l-2-4l-3-1l0-2l-2 2l2-5l-4 4l-3-5l-6-2l-11 1l-5 4l-7 0l-7 2l-3-2l2-4l-3-7l-2-5l1 1l-1-2l1 2l-1-4l1-5l0 1l5-4l9-2l4-6l2 1l-1-1l4-5l3 0l5 2l2-5l4-1l-1-1l1-1l6 2l2 0l1 1l-3 5l9 5l3-5l1-8l2 0l1 6zM609 200l-2 0l1-1l4-2l3 0l-6 3zM577 194l5-1l9 4l-10-1l-10-2l1-2l5 2zM664 191l-5 2l-2-2l3-1l2 1l2-3l0 3zM628 182l1 4l2 1l6-4l12 5l6 4l-1 3l3 3l5 3l-6-1l-7-5l-4 4l-7-3l-3 1l2-2l-1-4l-9-4l-1 1l-2-2l3-2l-3 0l-3-2l4-1l3 1zM610 177l-3 3l-7 0l2 3l5-2l-4 3l3 7l-2 0l1-2l-2 0l-1-4l-1 1l0 5l-2 0l0-4l-1-1l2-7l2-2l8 0zM572 192l-3 0l-4-4l-8-12l-6-6l0-1l4 1l13 10l-1 1l5 5l0 6zM596 176l2 2l-2 0l-4 10l-2 0l-3-2l-7 0l-2-7l1-3l2 1l5-3l7-8l5 3l-3 5l1 2zM613 163l0 3l-1 1l0-2l-1 1l0 3l-3-1l-1-4l-1 1l-2 1l1-2l6-2l0-2l2 3zM522 168l-1 0l-1-2l0-6l2 1l2 4l-2 3zM603 143l1 0l1 3l-2 2l0 3l5 1l0 3l-1-1l-6-2l1-1l-2-1l0-3l1 1l0-5l2 0zM215 140l5 1l3 2l-5 0l-1 2l-6-2l4 0l-2-2l2-1zM201 134l11 5l-8 1l2-1l-5-2l-5-2l-6 1l5-2l6 0zM602 134l-1 2l-1-2l0-1l1-2l2-2l1 1l-2 4zM642 106l-1 4l-7 1l-2 2l-2-2l-8 1l2 2l-3 4l-2-5l6-4l6 0l2-4l2 1l4-2l2-6l2-1l1 3l-2 6zM648 92l3-1l0 2l-5 3l-3-1l-1 2l-2 0l0-2l3-2l1-4l4 3zM113 83l-4-1l-6-4l5 1l5 4zM248 79l-2 1l2 0l6 3l0 4l-2-1l0-2l-3 2l-2-1l-6 0l4-6l3-2l0 2zM647 79l2 3l-3-1l-1 3l2 4l-2-1l-1 1l0-7l-1-5l0-3l2-1l-1 0l3 7zM346 75l-6 1l2-2l-1-2l4-2l4 1l-3 4zM354 63l-2 2l4 0l-2 3l2 0l5 6l2 1l0 2l-15 3l5-3l-4-1l3-1l-1-2l3 0l0-1l-4-2l0-2l-1 1l-1-3l2-3l4 0zM190 49l10 4l-5 0l-1-1l-5 2l-3-1l2-4l2 0zM331 47l0 1l2 2l-10 3l-9-1l2-1l-4-1l4 0l-5-1l2-2l6 2l12-2zM0 42l10 4l1 1l0-1l5 0l4 2l-5 1l0 2l-3 0l-9-2l0-1l-3 0l1 1l-1 1l0-8zM720 50l-5 1l4 3l-1 1l-11 2l-6 3l-3-1l-11 1l-3 4l2 1l0 3l-3 1l1 1l-3 1l-1 3l-3 0l-3 4l-3-9l1-3l15-8l2-3l-9 4l-1-3l-6 1l-5 3l2 2l-7 0l0-1l-3 0l-16 1l-14 9l6 1l4 0l3 4l-3 7l-4 4l-6 6l-3 1l-2-1l-10 7l4 6l-1 4l-5 1l-1-4l2-1l-5-2l2-3l-2-1l-7 2l2-3l-1-1l-7 4l-1 1l3 2l7 0l0 1l-7 4l6 7l-1 2l1 1l-1 4l-6 7l-5 3l-10 3l-1 2l-1 0l0-2l-3 0l-5 3l-1 2l7 7l1 4l-1 4l-8 6l0-3l-3-1l-2-3l-3-1l0-2l-2 0l-2 9l8 7l2 8l-5-3l-3-7l-3-4l0 1l1-7l-4-11l-3 3l-3-1l1-4l-6-10l-2 0l0 2l-7 1l-1 3l-9 7l-3 1l-1 11l-5 5l-8-16l-2-11l-4 1l-8-9l-10 1l-8-1l-2-3l-4 1l-6-3l-3-4l-4 0l6 10l0-2l1 0l1 4l4 0l5-5l1 5l6 3l-4 5l-1 2l-4 4l-6 1l-1 2l-7 3l-10 3l-2-9l-7-9l-1-4l-8-9l1-3l-2 4l-3-5l6 14l3 2l1 7l4 5l8 7l-2 2l4 2l13-3l0 3l-7 13l-14 13l-3 4l0 8l3 5l1 7l-2 3l-10 8l1 8l-6 3l0 6l-5 5l-8 6l-7 0l-6 2l-2-2l-1-5l-6-9l-1-10l-5-8l0-4l3-11l-3-11l-6-8l1-9l-2-3l-5 1l-3-4l-11 3l-7 0l-6 1l-3-1l-8-6l-4-6l-3-2l-2-5l2-5l0-6l-1-2l2-5l6-8l7-5l0-5l5-3l2-4l8 2l7-3l16-2l3 1l-1 6l17 7l2-1l0-2l3-2l15 4l4-1l6 1l4-7l0-4l-7 1l-10-1l-3-6l6-3l9-2l10 2l4 0l2-2l-10-6l5-5l-8 2l3 3l-5 1l-3-2l2-1l-6-1l-3 3l-3 5l3 3l-5 2l-3-2l-3 1l2 1l-1 0l-3-1l3 6l-2-1l0 3l-1 0l-6-8l0-2l-13-8l-1 0l0 3l12 8l-3-1l0 3l-2 2l-1-4l-13-9l-5 3l-7 0l0 2l-4 2l-3 3l1 2l-4 4l-7 1l-2-2l-5 0l-1-12l3-1l12 0l1-1l1-4l-7-4l0-1l6 0l-1-3l2 1l5-1l0-2l5-1l1-3l7-1l2-1l-2-3l1-3l4-1l0 1l1 1l-3 2l3 3l3-1l3 1l7-2l4 1l4-1l0-5l5 1l1-3l-2-1l11-2l-2-1l-10 1l-3-1l0-5l8-4l-3-2l-4 1l-1 2l-7 4l-2 2l4 3l-4 3l-2 5l-6 1l-5-8l-4 2l-6 0l-1-7l28-16l18-2l7 1l-3 1l2 1l2-1l17 4l1 2l-2 1l-14 0l4 1l0 3l4 1l-1-2l1 0l5 1l2-1l-1-1l4-2l4 1l1-2l-2-3l6 1l1 1l-3 1l2 1l14-5l2 0l-2 2l11-2l2 1l2-1l-2-1l1-1l16 4l1-1l-4-2l-1-3l7-4l6 2l-2 1l2 2l-1 3l2 1l-4 4l2 1l5-4l-1-1l1-1l-3-1l2-2l-3-2l4-1l-1-2l2 1l0 2l2 1l-1-2l3-1l8 2l-2-4l13-1l-2-1l2-1l28-3l7-2l5 2l8 0l6 1l-9 4l27 2l1-1l7 0l3 1l1 1l-1 1l6 2l2-2l15 1l-2-2l3-1l18 2l7 2l12 0l4 3l14 0l3 2l3-1l-2-1l1-1l16 1l3 9zM179 41l0 2l3-2l3 5l4-4l0-2l6 1l2 1l-1 2l1 1l-4 2l-5 0l-3 3l-11 6l-3 6l3 0l1 4l20 4l1 3l4 5l3-3l-3-4l7-4l-4-5l2-2l-1-5l8 0l9 3l0 4l4 2l6-5l6 7l-1 1l9 4l3 2l1 3l-9 4l-13 0l-9 6l12-4l2 1l-2 1l1 4l6 0l2-2l1 2l-11 5l-1 0l0-2l3-2l-5 1l-7 4l1 3l-7 1l3 0l-4 0l-2 4l-1-1l1 2l-2 3l-1-4l0 2l-1 0l3 5l-12 8l3 9l-1 4l-2-2l-3-6l-2-2l-10-1l0 2l-2 1l-8-1l-5 2l-2 2l-1 10l3 6l4 3l5-1l2-2l1-3l7-1l-4 11l8 0l3 1l-1 9l5 4l4-1l5 2l4-5l6-3l2 1l-2 1l1 5l1-2l-1-2l3-2l4 3l6 1l6-1l-1 0l0 1l11 8l6 0l5 4l3 5l-1 3l4 0l0 2l1-1l6 2l1 2l9 1l9 4l2 5l-1 3l-7 8l-2 10l-3 8l-2 2l-11 4l-3 7l-10 12l-4 1l-5-2l3 6l-4 3l-7 1l1 3l-1 1l-5 0l0 2l3 1l-3 2l-1 3l-4 1l0 2l4 1l-7 7l2 4l-6 1l-1 2l-8-5l0-6l3-3l-3-1l2-5l3 1l1-4l-2-1l0 3l-2-1l3-7l-1-5l4-9l3-25l-3-5l-9-6l-8-15l-3-2l0-3l3-4l-2-1l0-2l8-10l-2-9l-3-1l-3 4l-9-6l0-2l-4-5l-7-1l-7-4l-4 1l-14-6l-4-3l-1-6l-7-5l0-2l-5-5l-4-5l-2-1l1 4l10 13l-1 1l-4-3l-1-3l-5-3l2-2l-3-2l-4-7l-6-3l-8-12l1-10l-1-5l3 0l1 2l-1-4l-9-4l-1-3l-2-1l-10-10l-26-6l-2 1l0 1l-7 2l2-5l-7 4l1 1l-1 2l-9 4l-13 3l15-6l1-3l-10 1l0-2l-4-1l-4-3l3-3l7-2l-1-1l1-1l-8 1l-6-2l7-2l6 1l-11-5l10-4l11-2l40 5l15-2l2-1l4 2l3-1l0 1l6-1l13 2l2 1l-3 1l11 0l2 1l2-1l-2-1l2 0l4-1l9 3l6-1l0-1l2 0l3 1l0 1l4-3l-5-2l0-2l3-2l4 1l3 3l-2 1l4 0zM132 34l-1 1l7 0l2-1l4 3l1-1l-2-2l6 1l2 3l7 3l-3 0l0 1l-9 0l-13 1l-5-1l-3-2l10-1l-11 0l-1-1l5-1l-7 0l3-2l8-1zM187 34l1 1l7-3l4 3l-1 1l6-2l8 3l4 0l8 3l2 2l-4 1l14 3l-4 4l-5-3l-3 0l0 2l7 4l-1 2l-8-2l6 3l-10-2l-8-3l-7 0l1-2l8 0l2-4l-12-5l-19-1l-2-1l2 0l-3 0l0-2l3-3l5-1l-1 2zM159 32l7 1l-2 1l3 1l0 2l-4 0l-8-2l4 0l-2-2l2-1zM174 34l-5 2l-1-2l1-2l10 0l-5 2zM119 37l-5 1l-6-2l4-3l-2-2l7 0l12 2l-7 2l-3 2zM650 29l-1 1l-11 1l-4-2l4-1l12 1zM163 27l2 0l-1 3l-6 0l0-1l-3 0l0-2l8 0zM144 28l4 0l-1 2l-14 1l3-1l-9 0l-2 0l4-3l13 2l-3-2l5 1zM475 39l-8-1l-4-2l9-5l-1-1l11-3l16 0l-21 4l-6 4l0 2l4 2zM171 26l11 3l16 0l2 0l-1 2l-24-1l-3-3l-6-1l5 0zM128 25l-2 2l-9 1l-3 0l4-2l10-1zM160 23l-8 0l-3-2l4 1l7 1zM570 23l-11 1l5-3l6 2zM397 21l6 1l-5 1l-4 3l-8-2l-5-3l16 0zM411 19l4 1l-3 1l-15-1l-2-1l6 0l10 0zM560 22l-10 0l-8-3l10-2l8 3l0 2zM186 21l2 0l-10 3l-10-3l-1-1l4-2l4-1l11 4zM223 14l13 1l-11 2l4 0l-11 3l-12 1l3 1l-1 0l1 1l-9 3l4 0l-5 2l-18-1l3-1l-1-2l7 1l-6-2l6-2l-4-2l10 0l-11 0l-8-3l24-2l22 0zM306 13l12 2l-21 1l17 0l2 1l-2 1l14-2l8 1l-16 3l5 0l-4 2l0 3l2 1l-6 1l3 1l1 2l-2 0l2 1l-8 2l2 3l-5-1l6 2l0 2l-3 0l-4-2l1 1l-3 2l8 0l-35 9l-2 4l-4 2l1 1l-2 4l-6-2l-5-1l-9-9l0-2l-1 0l6-6l-7 1l0-3l6 1l-9-2l3-2l-6-4l-8-3l-14 0l-6-2l9-1l-12-2l15-2l-5-1l15-4l20-1l12 2l-5-2l7-1l33-1z';
const NAME={'map:north':'阿富汗地圖','map:kabul':'喀布爾市區圖','map:tajikistan':'塔吉克段地圖','map:full':'全圖','sec:permit':'Permit 清單','sec:sos':'緊急聯絡','sec:border':'過境步驟','sec:ethnic':'阿富汗民族','sec:money':'領錢／換匯','sec:stats':'訪問統計','sec:veil':'布卡開場',
  'layer:sight':'景點圖層','layer:trans':'交通圖層','layer:hotel':'住宿圖層','layer:permit':'Permit 圖層','out:maps':'Google Maps','out:instagram':'Instagram','out:whatsapp':'WhatsApp','out:tel':'打電話','out:source':'資料出處','-map':'只看地圖','-end':'沒有下一站','-etc':'其他'},
  ETH={pashtun:'普什圖',tajik:'塔吉克',hazara:'哈扎拉',uzbek:'烏茲別克',turkmen:'土庫曼'},SCOPE={'map:north':'north','map:kabul':'city','map:tajikistan':'tj','map:full':'full'},
  SRC={bio:['個人檔案連結',1],instagram:['Instagram',2],direct:['直接打開',3],story:['限時動態',4],post:['貼文',5],whatsapp:['WhatsApp',6]},DEV={ios:['iPhone／iPad',1],android:['Android',2],desktop:['電腦',3]},
  TYPE={node_enter:'打開',node_exit:'離開',node_click:'點擊',marker_tap:'點地圖上的點',map_tap:'點地圖空白處',map_zoom:'切換範圍',scroll_depth:'整頁捲到',language_switch:'換語言',photo_view:'看大圖',video_play:'播影片',video_progress:'影片看到',copy:'複製',outbound_click:'點外部連結',error:'程式錯誤'},
  KIND={owner:'自己',bot:'機器人',test:'測試'},WD='日一二三四五六';
const name=n=>{if(!n)return '—';if(NAME[n])return NAME[n];const i=A.idx(n);return i>=0?A.name(i):n.indexOf('ethnic:')===0?'民族：'+(ETH[n.slice(7)]||n.slice(7)):n;},
  srcName=s=>SRC[s]?SRC[s][0]:s,srcCol=s=>'var(--c'+(SRC[s]?SRC[s][1]:0)+')',devName=d=>DEV[d]?DEV[d][0]:d,devCol=d=>'var(--c'+(DEV[d]?DEV[d][1]:0)+')',pct=(a,b)=>b?Math.round(a/b*100)+'%':'—',avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,mid=(a,q)=>a.length?a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*(q||.5)))]:null;
const L=s=>new Date(s+OFF),hm=ts=>L(ts).toISOString().slice(11,16),hms=ts=>L(ts).toISOString().slice(11,19),when=ts=>md(day(ts))+' '+hm(ts),D0=ts=>Math.floor((ts+OFF)/DAY)*DAY-OFF,
  ago=ts=>{const m=Math.round((Date.now()-ts)/6e4);return m<1?'剛剛':m<60?m+' 分鐘前':m<1440?Math.round(m/60)+' 小時前':m<43200?Math.round(m/1440)+' 天前':md(day(ts));};
const langName=l=>{if(!l)return '';try{return new Intl.DisplayNames(['zh-TW'],{type:'language'}).of(l);}catch(e){return l;}},scr=r=>r.d&&r.d.sw?r.d.sw+'×'+r.d.sh:null,code=v=>v?v.slice(-5):'舊紀錄';
/* 每個維度：怎麼取值、怎麼稱呼。點任何一條長條都能用它篩選 */
const DIM={src:['來源',r=>r.src||'direct',srcName],cc:['國家',r=>r.cc,c=>flag(c)+' '+land(c)],city:['城市',r=>r.city,x=>x],dev:['設備',r=>r.dev,devName],os:['系統',r=>r.os&&r.os+(r.osv?' '+r.osv:''),x=>x],br:['瀏覽器',r=>r.br,x=>x],model:['機型',r=>r.model,x=>x],scr:['螢幕',scr,x=>x],
  net:['網路',r=>r.d&&(r.d.net||r.d.etype),x=>x],lang:['語言',r=>r.lang,langName],tz:['時區',r=>r.tz,x=>x],org:['電信商',r=>r.org,x=>x],node:['看過',null,name]};

/* ── 狀態：寫進網址，連結打開就是同一個畫面 ── */
const F={d:30};let metric='visits',hour=0,nt='sight',ns='n',dt='os',more={},rows=[],meta={},loaded=0,root=null,wz=null,busy=0;
function readHash(){
  const q=new URLSearchParams((/^#stats\?(.*)$/.exec(location.hash)||[])[1]||'');Object.keys(DIM).concat('kind').forEach(k=>{F[k]=(q.get(k)||'').split('|').filter(Boolean);});
  F.d=[7,30,90,0].indexOf(+q.get('d'))>=0&&q.has('d')?+q.get('d'):30;metric=q.get('m')||'visits';
}
function link(){const q=new URLSearchParams();q.set('d',F.d);Object.keys(DIM).concat('kind').forEach(k=>{if(F[k].length)q.set(k,F[k].join('|'));});if(metric!=='visits')q.set('m',metric);return '#stats?'+q;}
const save=()=>{try{history.replaceState(history.state,'',location.pathname+location.search+link());}catch(e){}};

/* ── 資料 ── */
const isNew=r=>r.path&&r.v===2;
function stops(path){const o=[];let m=null;(path||[]).forEach(p=>{const n=p[0];if(/^map:/.test(n)){if(m===null||n===m){m=n;return;}m=n;}if(o[o.length-1]!==n)o.push(n);});return o;}
async function load(days){
  const j=await S.api('/stats?view=sessions&hide=&days='+days);
  rows=j.rows.map(a=>{const o={};j.cols.forEach((c,i)=>{o[c]=a[i];});o.st=stops(o.path);if(!o.vid)o.vid=null;return o;});meta=j;loaded=days;
}
const ok=(r,skip)=>(r.kind==='visitor'||F.kind.indexOf(r.kind)>=0)&&Object.keys(DIM).every(k=>k===skip||!F[k].length||(k==='node'?(r.path||[]).some(p=>F.node.indexOf(p[0])>=0):F[k].indexOf(DIM[k][1](r))>=0));
function span(){const n=Date.now(),a=F.d?D0(n)-(F.d-1)*DAY:Math.min(D0(meta.since||n),D0(n));return [a,n+6e4];}
const inSpan=(a,b,skip)=>rows.filter(r=>r.t0>=a&&r.t0<b&&ok(r,skip));
function agg(R){
  const st=R.filter(r=>r.ms>0).map(r=>r.ms),v=new Set(),v2=new Set(),again=new Set(),deep=R.filter(isNew);R.forEach(r=>{if(!r.vid)return;v.add(r.vid);if(r.v===2){v2.add(r.vid);if(r.n>1)again.add(r.vid);}});
  return {visits:R.length,visitors:v.size||(R.length?null:0),ret:v2.size?again.size/v2.size*100:null,stay:avg(st),nodes:avg(deep.map(r=>r.st.length)),deep:deep.length};
}
const tally=(R,g)=>{const m=new Map();R.forEach(r=>{const k=g(r);if(k!=null&&k!=='')m.set(k,(m.get(k)||0)+1);});return Array.from(m).sort((a,b)=>b[1]-a[1]);};
const FMT={visits:num,visitors:num,today:num,ret:v=>v==null?'—':Math.round(v)+'%',stay:stay,nodes:v=>v==null?'—':(Math.round(v*10)/10)+'<small> 站</small>'},KN={visits:'訪問',today:'今日',visitors:'訪客',ret:'回訪率',stay:'平均停留',nodes:'平均看幾站'};

/* ── 一段一段畫 ── */
const seg=(a,list,cur,cls)=>'<div class="sx-seg'+(cls?' '+cls:'')+'" role="group">'+list.map(x=>'<button type="button" data-a="'+a+'" data-v="'+x[0]+'" aria-pressed="'+(String(cur)===String(x[0]))+'">'+x[1]+'</button>').join('')+'</div>';
const empty=(m,more)=>'<div class="sx-empty">'+m+(more||'')+'</div>',na='<span class="sx-na">未收集</span>',sect=(id,h,say,body)=>'<section class="sx-sec" id="sx-'+id+'"><h3>'+h+'</h3>'+(say?'<p class="say">'+say+'</p>':'')+body+'</section>',bold=x=>'<b style="color:var(--text)">'+x+'</b>';
const fold=(id,h,b)=>'<details data-f="'+id+'"'+(more['f'+id]?' open':'')+'><summary>'+h+'</summary>'+b+'</details>';
const PARTS=[['sum','總覽'],['path','路徑'],['spot','景點'],['from','來源'],['geo','地區'],['dev','設備'],['who','訪客'],['time','時段'],['log','紀錄']];
const range=()=>F.d?'近 '+F.d+' 天':'全部';

function head(R){
  const chips=Object.keys(DIM).map(k=>F[k].map(v=>'<button type="button" class="sx-chip" aria-pressed="true" data-a="drop" data-k="'+k+'" data-v="'+esc(v)+'" aria-label="拿掉篩選 '+esc(DIM[k][2](v))+'">'+esc(DIM[k][2](v))+' <i>×</i></button>').join('')).join('')+F.kind.map(k=>'<button type="button" class="sx-chip" aria-pressed="true" data-a="kind" data-v="'+k+'">含'+KIND[k]+' <i>×</i></button>').join('');
  return '<div class="sx-bar"><button type="button" class="sx-fbtn" data-a="filter">'+range()+(chips?'・已篩選':'')+' <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1.5 1.5 4.5 4.5 4.5-4.5"/></svg></button><nav class="sx-jump" aria-label="跳到">'+PARTS.map(p=>'<button type="button" data-a="jump" data-v="'+p[0]+'">'+p[1]+'</button>').join('')+'</nav></div>'
    +'<div class="sx-chips">'+chips+'</div><p class="sx-live" id="sx-live"><span class="sx-dot"></span><span>讀取即時人數…</span></p>'+mine();
}
/* 很像站主自己的來訪：先比「和手上這支同一種螢幕」，少見的尺寸就夠認人；常見尺寸要再加上同時區、同電信商 */
const COMMON=['375×667','375×812','390×844','393×852','402×874','414×896','428×926','430×932','440×956','420×912','360×800','412×915','393×873','1920×1080'],MYDEV=/iPhone|iPad/.test(navigator.userAgent)?'ios':/Android/.test(navigator.userAgent)?'android':'desktop',MYSCR=screen.width+'×'+screen.height;
function twins(){
  const no=S.get('afg.notme')||[],V=rows.filter(r=>r.kind==='visitor'),m={},L0=navigator.language,me=V.filter(r=>r.dev===MYDEV&&scr(r)===MYSCR&&(!r.lang||r.lang===L0));if(me.length>=3&&COMMON.indexOf(MYSCR)<0&&no.indexOf('mine')<0)return ['mine',me];
  V.forEach(r=>{const k=[r.dev,scr(r)||'',r.lang||''].concat(scr(r)&&COMMON.indexOf(scr(r))<0?[]:[r.tz||'',r.org||'']).join('|');(m[k]=m[k]||[]).push(r);});return Object.keys(m).filter(k=>m[k].length>=8&&m[k].length>=rows.length*.15&&no.indexOf(k)<0).map(k=>[k,m[k]]).sort((a,b)=>b[1].length-a[1].length)[0];
}
function mine(){
  const t=twins();if(!t)return '';const r=t[1][0],own=t[0]==='mine',pl=tally(t[1],x=>x.city||x.cc),rare=scr(r)&&COMMON.indexOf(scr(r))<0;
  return '<div class="sx-card" style="margin-top:12px;flex:none"><b>這 '+t[1].length+' 次是你自己嗎？</b><p style="margin:5px 0 0;font-size:13.5px;color:var(--muted)">'+(own?'螢幕和你手上這支一樣，都是 '+MYSCR+'，語言也一樣，這個尺寸很少見。':'同一種手機：'+[devName(r.dev),scr(r),r.lang&&langName(r.lang)].concat(rare?[]:[r.tz,r.org]).filter(Boolean).map(esc).join('・')+(rare?'，這個螢幕尺寸很少見。':'。'))+'打開的地方：'+pl.slice(0,5).map(x=>esc(x[0])+' '+x[1]).join('、')+(pl.length>5?' 等':'')+'。'+'排除後，公開頁的總數也會跟著變少，之後隨時可以加回來。</p><div class="sx-row"><button type="button" class="sx-btn pri" data-a="me" data-v="'+esc(t[0])+'">是我，不要算</button><button type="button" class="sx-btn" data-a="notme" data-v="'+esc(t[0])+'">不是我</button></div></div>';
}
function kpis(R,P){
  const a=agg(R),b=agg(P),n=Date.now(),t=D0(n),T=inSpan(t,n+6e4).length,Y=inSpan(t-DAY,n-DAY).length,all=rows.filter(r=>ok(r)).length;
  const diff=(x,y,pt)=>{if(!F.d)return '';if(x==null)return '從 '+md(day(meta.deepSince||n))+' 起收集';if(y==null||!P.length)return '上期沒有資料';const d=pt?x-y:y?(x-y)/y*100:null;if(d==null)return '上期是 0';if(Math.abs(d)<1)return '和上期一樣';return '<span class="'+(d>0?'sx-up':'sx-down')+'">'+(d>0?'▲':'▼')+' '+Math.abs(Math.round(d))+(pt?' 點':'%')+'</span> 比上期';};
  const k=(id,v,d,up)=>'<button type="button" data-a="metric" data-v="'+id+'" aria-pressed="'+(metric===id)+'"><span class="k">'+KN[id]+'</span><span class="v"'+(up?' data-up="'+v+'"':'')+'>'+FMT[id](v)+'</span><span class="d">'+d+'</span></button>';
  return '<div class="sx-kpi">'+k('visits',a.visits,F.d?diff(a.visits,b.visits):'從 '+md(day(meta.since||n))+' 起',1)+k('today',T,T===Y?'和昨天同時一樣':'<span class="'+(T>Y?'sx-up':'sx-down')+'">'+(T>Y?'▲':'▼')+' '+Math.abs(T-Y)+'</span> 比昨天同時',1)+k('visitors',a.visitors,diff(a.visitors,b.visitors),1)+k('ret',a.ret,diff(a.ret,b.ret,1))+k('stay',a.stay,diff(a.stay,b.stay))+k('nodes',a.nodes,diff(a.nodes,b.nodes))+'</div>'+(all!==a.visits?'<p class="sx-note">目前篩選下累計 '+num(all)+' 次訪問。</p>':'');
}
function points(R){                                 // 走勢圖的點：逐日，或最近 7 天逐時；今日則和昨天比
  const n=Date.now(),out=[],all=rows.filter(r=>ok(r)),cutT=(a,b)=>all.filter(r=>r.t0>=a&&r.t0<b),val=X=>metric==='visits'||metric==='today'?X.length:X.length?agg(X)[metric]:null,slot=(a,w,k,full,back)=>{const X=cutT(a,a+w),Z=back?cutT(a-back,a-back+w):[];out.push({k:k,full:full,v:a>n?null:a+w<(meta.since||0)-DAY?null:val(X),p:back&&a-back+w>(meta.since||0)?val(Z):null});};
  if(metric==='today'){const t=D0(n);for(let h=0;h<24;h++)slot(t+h*36e5,36e5,h+' 時','今天 '+h+'–'+(h+1)+' 時',DAY);return out;}
  if(hour){const t=Math.floor((n+OFF)/36e5)*36e5-OFF;for(let h=167;h>=0;h--){const a=t-h*36e5;slot(a,36e5,md(day(a)),md(day(a))+'（'+WD[L(a).getUTCDay()]+'）'+hm(a),0);}return out;}
  const s=span();for(let a=s[0];a<=D0(n);a+=DAY)slot(a,DAY,md(day(a)),md(day(a))+'（'+WD[L(a).getUTCDay()]+'）',F.d?F.d*DAY:0);return out;
}
function drawTrend(R){
  const el=root.querySelector('#sx-trend');if(!el)return;const f=FMT[metric],P=points(R),prev=P.some(p=>p.p!=null)&&!hour,nt=m=>{const s=m/1000;return ([10,20,30,60,120,180,300,600,900,1200,1800,3600,7200].find(x=>x>=s)||Math.ceil(s/3600)*3600)*1000;};
  S.trend(el,root.querySelector('#sx-read'),P,{prev:prev,fmt:metric==='stay'?stay:metric==='ret'?f:metric==='nodes'?v=>String(Math.round(v*10)/10):null,nice:metric==='stay'?nt:null,label:KN[metric]+'走勢',at:metric==='today'?L(Date.now()).getUTCHours():null,
    say:p=>'<b>'+(p.v==null?'沒有資料':f(p.v)+(metric==='visits'||metric==='today'?' 次':metric==='visitors'?' 人':''))+'</b> <span>'+p.full+(prev&&p.p!=null?'・'+(metric==='today'?'昨天':'上一期')+' '+f(p.p):'')+'</span>'});
  root.querySelector('#sx-key').innerHTML=prev?'<span><i></i>'+(metric==='today'?'今天':range())+'</span><span><i class="p"></i>'+(metric==='today'?'昨天':'前 '+F.d+' 天')+'</span>':'';
}
/* 路徑：直的四層。帶子的顏色是來源，粗細是人次。窄的格子改成直書，名字才放得下 */
const tw=s=>Array.from(s).reduce((a,c)=>a+(c.charCodeAt(0)>255?12.4:7.1),0);
function halves(nm){const m=nm.lastIndexOf(' ',Math.ceil(nm.length*.62));if(m>1)return [nm.slice(0,m),nm.slice(m+1)];const c=Array.from(nm),h=Math.ceil(c.length/2);return /[A-Za-z]/.test(nm)?[nm,'']:[c.slice(0,h).join(''),c.slice(h).join('')];}
function tagIn(nm,n,x,y,w,H){
  const cx=x+w/2,num1=tw(String(n))+3<=w,T=(t,X,Y,o)=>'<text x="'+X.toFixed(1)+'" y="'+Y.toFixed(1)+'" text-anchor="middle"'+(o||'')+'>'+esc(t)+'</text>',h=halves(nm),mx=Math.max(tw(h[0]),tw(h[1]));
  if(tw(nm)+8<=w)return T(nm,cx,y+H/2-3)+T(n,cx,y+H/2+13,' class="m"');
  if(h[1]&&mx+6<=w)return H<60?T(h[0],cx,y+H/2-3)+T(h[1],cx,y+H/2+12):T(h[0],cx,y+H/2-10)+T(h[1],cx,y+H/2+5)+T(n,cx,y+H/2+21,' class="m"');
  const room=H-(num1?22:8),foot=num1?T(n,cx,y+H-7,' class="m"'):'',latin=/[A-Za-z]{2}/.test(nm),up=y+5+room/2;
  if(H>=60&&latin){const r=(t,X)=>T(t,0,0,' transform="translate('+(X-4).toFixed(1)+' '+up.toFixed(1)+') rotate(90)"');if(w>=17&&tw(nm)<=room)return r(nm,cx)+foot;if(w>=33&&h[1]&&mx<=room)return r(h[0],cx+8)+r(h[1],cx-7)+foot;}
  else if(H>=60){const per=Math.floor(room/13.4),c=Array.from(nm),col=(a,X)=>a.map((q,i)=>T(q,X,up-(a.length*13.4)/2+11+i*13.4)).join('');if(w>=16&&c.length<=per)return col(c,cx)+foot;if(w>=31&&c.length<=per*2){const k=Math.ceil(c.length/2);return col(c.slice(0,k),cx+7.5)+col(c.slice(k),cx-7.5)+foot;}}
  return num1?T(n,cx,y+H/2+4,' class="m"'):'';
}
function flow(Q,W){
  const N=Q.length,HH=[42,100,100,100],G=40,T=20,gap=3,K=W<330?5:6,TI=['從哪裡來','第一站','下一站','離開時停在'],U=Q.map(r=>({s:r.src||'direct',k:[r.src||'direct',r.st[0]||'-map',r.st[1]||'-end',r.exit||(r.path.length?r.path[r.path.length-1][0]:'-map')]})),C=[];
  for(let t=0;t<4;t++){
    const c=tally(U,u=>u.k[t]),sp=c.filter(x=>x[0]==='-end'||x[0]==='-map'),nm=c.filter(x=>sp.indexOf(x)<0),room=K-(sp.length?0:-1),keep=nm.length>room?nm.slice(0,room-1):nm,etc=nm.slice(keep.length);
    const l=keep.concat(etc.length?[['-etc',etc.reduce((a,x)=>a+x[1],0)]]:[],sp).map(x=>({k:x[0],n:x[1],o:0,i:0})),at={};l.forEach(x=>{at[x.k]=x;});etc.forEach(x=>{at[x[0]]=at['-etc'];});C.push({l:l,at:at});
  }
  const sc=Math.min.apply(null,C.map(c=>(W-gap*(c.l.length-1))/N));C.forEach(c=>{let x=(W-c.l.reduce((a,q)=>a+q.n*sc,0)-gap*(c.l.length-1))/2;c.l.forEach((q,i)=>{q.x=x;q.w=q.n*sc;q.r=i;x+=q.w+gap;});});
  const Y=[];HH.reduce((a,h,t)=>{Y[t]=a+T;return a+T+h+G-T*.35;},0);let g='',b='';
  for(let t=0;t<3;t++){
    const m={};U.forEach(u=>{const a=C[t].at[u.k[t]],z=C[t+1].at[u.k[t+1]],s=SRC[u.s]?u.s:'',k=a.r+'|'+z.r+'|'+s;(m[k]=m[k]||{a:a,z:z,s:s,n:0}).n++;});
    const E=Object.keys(m).map(k=>m[k]),so=s=>SRC[s]?SRC[s][1]:9;E.slice().sort((p,q)=>p.z.r-q.z.r||so(p.s)-so(q.s)).forEach(e=>{e.x0=e.a.x+e.a.o*sc;e.a.o+=e.n;});E.slice().sort((p,q)=>p.a.r-q.a.r||so(p.s)-so(q.s)).forEach(e=>{e.x1=e.z.x+e.z.i*sc;e.z.i+=e.n;});
    const y0=Y[t]+HH[t],y1=Y[t+1],h=(y0+y1)/2,p=v=>v.toFixed(1);E.forEach(e=>{const w=e.n*sc;g+='<path d="M'+p(e.x0)+' '+y0+'C'+p(e.x0)+' '+h+' '+p(e.x1)+' '+h+' '+p(e.x1)+' '+y1+'H'+p(e.x1+w)+'C'+p(e.x1+w)+' '+h+' '+p(e.x0+w)+' '+h+' '+p(e.x0+w)+' '+y0+'Z" fill="'+srcCol(e.s)+'" fill-opacity=".42" data-e="'+t+':'+e.a.k+' '+(t+1)+':'+e.z.k+'"/>';});
  }
  C.forEach((c,t)=>{b+='<rect x="0" y="'+(Y[t]-19)+'" width="'+(tw(TI[t])+10)+'" height="19" fill="var(--surface)" fill-opacity=".85"/><text class="t" x="0" y="'+(Y[t]-6)+'">'+TI[t]+'</text>';c.l.forEach(q=>{const nm=t?name(q.k):q.k==='-etc'?'其他':srcName(q.k);
    b+='<rect x="'+q.x.toFixed(1)+'" y="'+Y[t]+'" width="'+Math.max(1.5,q.w).toFixed(1)+'" height="'+HH[t]+'" rx="'+Math.min(6,q.w/3).toFixed(1)+'" fill="'+(t?'var(--surface-muted)':'color-mix(in srgb,'+srcCol(q.k)+' 34%,var(--surface))')+'" stroke="'+(t?'var(--border)':srcCol(q.k))+'" data-a="tier" data-t="'+t+'" data-v="'+esc(q.k)+'" data-n="'+q.n+'"><title>'+esc(nm+' '+q.n)+'</title></rect>'+tagIn(nm,q.n,q.x,Y[t],q.w,HH[t]);});});
  return '<svg viewBox="0 0 '+W+' '+(Y[3]+HH[3]+2)+'" role="img" aria-label="路徑流向圖">'+g+b+'</svg>';
}
function pathPart(R){
  const Q=R.filter(r=>r.path),Z=Q.filter(isNew),old=R.length-Q.length,since=md(day(meta.deepSince||Date.now())),mix=Q.length-Z.length,note='<p class="sx-note">'+(mix?num(mix)+' 次是 '+since+' 以前的舊紀錄，路徑由點擊順序排出來，沒有每一站停多久':'完整路徑從 '+since+' 起收集')+(old?'；另有 '+num(old)+' 次舊紀錄沒有路徑（未收集）':'')+'。</p>',me=rows.filter(r=>r.kind==='owner'&&r.st.length).length;
  if(!Q.length)return sect('path','大家怎麼走','',empty('還沒有別人的路徑，新訪客一進來就會出現。',me&&F.kind.indexOf('owner')<0?'<div style="margin-top:12px"><button type="button" class="sx-btn" data-a="fkind" data-v="owner">先看我自己的 '+me+' 次</button></div>':'')+note);
  const first=tally(Q.filter(r=>r.st.length),r=>r.st[0])[0],none=Z.filter(r=>!r.st.length).length,ex=tally(Q,r=>r.exit)[0],src=tally(Q,r=>r.src||'direct'),n=k=>Z.filter(k).length,
    say=(first?'最多人第一個打開'+bold('「'+esc(name(first[0]))+'」')+'（'+first[1]+' 次）':'還沒有人打開任何一站')+(Z.length?'，'+pct(none,Z.length)+' 只看了地圖就走':'')+'。',steps=[['進站',Z.length],['動手點過',n(r=>r.flags&15)],['打開過點位',n(r=>r.flags&2)],['複製或點外部連結',n(r=>r.flags&2&&r.flags&4)]];
  const rt=tally(Q.filter(r=>r.st.length>1),r=>[r.src||'direct'].concat(r.st.slice(0,5)).join('>')).filter(x=>x[1]>1).slice(0,more.route?12:4),tags=tally([].concat.apply([],Q.map(r=>Array.from(new Set(r.st)))),x=>x).slice(0,more.tags?40:9);
  return sect('path','大家怎麼走',say,'<div class="sx-key" style="margin-bottom:8px">'+src.map(s=>'<span><i class="q" style="background:'+srcCol(s[0])+'"></i>'+esc(srcName(s[0]))+' '+s[1]+'</span>').join('')+'</div><div class="sx-flow" id="sx-flow"></div>'
    +'<h4 style="margin:16px 0 8px;font-size:14px">點一站，看停多久、接著去哪</h4><div class="sx-tags">'+tags.map(x=>'<button type="button" class="sx-tag" data-a="node" data-v="'+esc(x[0])+'">'+esc(name(x[0]))+' <em>'+x[1]+'</em></button>').join('')+(tags.length>=9&&!more.tags?'<button type="button" class="sx-tag" data-a="more" data-v="tags">全部…</button>':'')+'</div>'
    +(Z.length?'<h4 style="margin:22px 0 4px;font-size:14px">走到哪一步</h4>'+steps.map((s,i)=>'<div class="sx-step"><span>'+s[0]+'</span><span><b>'+s[1]+'</b> <em>'+pct(s[1],Z.length)+(i&&steps[i-1][1]>s[1]?'・少 '+(steps[i-1][1]-s[1]):'')+'</em></span><span class="br"><i style="width:'+Math.max(1,s[1]/Z.length*100)+'%;opacity:'+(1-i*.16)+'"></i></span></div>').join(''):'')
    +(rt.length?'<h4 style="margin:22px 0 2px;font-size:14px">最多人走的路線</h4>'+rt.map(x=>'<div class="sx-route"><span class="p">'+x[0].split('>').map((k,i)=>(i?'<s>→</s>':'')+'<span>'+esc(i?name(k):srcName(k))+'</span>').join('')+'</span><span class="m">'+x[1]+' 次</span></div>').join(''):'')+note);
}
/* 每個節點：打開幾次、停多久、最後停在這裡的比例 */
function nodes(Q){
  const m={};Q.forEach(r=>{const s=new Set();r.path.forEach(p=>{const o=m[p[0]]=m[p[0]]||{k:p[0],n:0,s:0,ms:0,t:0,z:0,x:0};o.n++;if(p[1]!=null){o.ms+=p[1];o.t++;}if(!s.has(p[0])){s.add(p[0]);o.s++;if(r.v===2)o.z++;}});if(r.v===2&&r.exit&&m[r.exit])m[r.exit].x++;});
  return Object.keys(m).map(k=>{const o=m[k];o.avg=o.t?o.ms/o.t:null;o.out=o.z?o.x/o.z*100:null;return o;});
}
function spotPart(R){
  const Q=R.filter(r=>r.path),all=nodes(Q),is={sight:/^sight:/,trip:/^(transport|hotel):/,page:/^(sec|map):/}[nt],seen=all.filter(o=>is.test(o.k)),by={n:o=>o.s,avg:o=>o.avg,out:o=>o.out}[ns],fm={n:o=>num(o.s)+' 次',avg:o=>stay(o.avg),out:o=>Math.round(o.out)+'%'},l=seen.filter(o=>by(o)!=null);
  l.sort((a,b)=>by(b)-by(a)||b.s-a.s);const max=Math.max.apply(null,l.map(by).concat(1e-9)),top=l.slice(0,more.spot?99:8),never=nt==='page'?[]:A.ids.filter(k=>k!=='sight:kabul'&&is.test(k)&&!seen.some(o=>o.k===k)),best=all.filter(o=>/^sight:/.test(o.k)).sort((a,b)=>b.s-a.s)[0],long=all.filter(o=>/^sight:/.test(o.k)&&o.t>=3).sort((a,b)=>b.avg-a.avg)[0];
  return sect('spot','哪些地方最多人看',best?bold(esc(name(best.k)))+' 最多人看'+(long?'；停最久的是 '+bold(esc(name(long.k)))+'，平均 '+stay(long.avg):'')+'。':'',
    seg('nt',[['sight','景點'],['trip','交通住宿'],['page','頁面區塊']],nt)+'<div style="height:8px"></div>'+seg('ns',[['n','多少人次'],['avg','停多久'],['out','從這裡離開']],ns)
    +(top.length?'<ul class="sx-list" style="margin-top:8px">'+top.map(o=>{const i=A.idx(o.k),t=i>=0&&A.thumb(i);return row({img:t||'',ic:t?'':/^map:/.test(o.k)?'🗺️':/^sec:/.test(o.k)?'📄':'📍',name:esc(name(o.k)),val:fm[ns](o),sub:ns==='n'?(o.avg==null?'停多久未收集':'平均停 '+stay(o.avg).replace(/<\/?small>/g,'')):o.s+' 次來訪看過',pct:by(o)/max*100,act:'data-a="node" data-v="'+esc(o.k)+'"'});}).join('')+'</ul>':empty(seen.length?'舊紀錄沒有這個數字，從 '+md(day(meta.deepSince||Date.now()))+' 起收集。':'這個範圍還沒有資料。'))
    +'<div class="sx-row">'+(l.length>8&&!more.spot?'<button type="button" class="sx-btn" data-a="more" data-v="spot">看全部 '+l.length+' 個</button>':'')+'<button type="button" class="sx-btn" data-a="heat">在地圖上看大家點哪裡</button></div>'
    +(never.length&&top.length?fold('never','還沒有人看過的 '+never.length+' 個','<p class="sx-note" style="margin:0 0 6px">'+never.map(k=>esc(name(k))).join('、')+'</p>'):''));
}
/* 環圖：最多六塊，其餘併成其他；名字和數字都在旁邊，不靠顏色認 */
function ring(l,total,cn,lab,act,mid2){
  const big=l.slice(0,5),rest=l.slice(5).reduce((a,x)=>a+x[1],0),q=rest?big.concat([['',rest]]):big,R=52,r=36,gap=q.length>1?.035:0;let a=-Math.PI/2,s='';
  q.forEach(x=>{const w=x[1]/total*Math.PI*2,b=a+gap/2,e=a+Math.max(gap/2+.02,w-gap/2),p=(k,t)=>(64+k*Math.cos(t)).toFixed(2)+' '+(64+k*Math.sin(t)).toFixed(2),big2=e-b>Math.PI?1:0;s+=w>6.27?'<circle cx="64" cy="64" r="44" fill="none" stroke="'+cn(x[0])+'" stroke-width="16"/>':'<path d="M'+p(R,b)+'A'+R+' '+R+' 0 '+big2+' 1 '+p(R,e)+'L'+p(r,e)+'A'+r+' '+r+' 0 '+big2+' 0 '+p(r,b)+'Z" fill="'+(x[0]?cn(x[0]):'var(--c0)')+'"/>';a+=w;});
  return '<div class="sx-ring"><svg viewBox="0 0 128 128" aria-hidden="true">'+s+'<text x="64" y="63" text-anchor="middle" font-size="21" font-weight="800" fill="var(--text)">'+num(total)+'</text><text x="64" y="79" text-anchor="middle" font-size="12" fill="var(--muted)">'+(mid2||'次')+'</text></svg><ul class="lg">'+q.map(x=>'<li><button type="button" '+(x[0]?'data-a="dim" data-k="'+act+'" data-v="'+esc(x[0])+'"':'disabled')+'><i style="background:'+(x[0]?cn(x[0]):'var(--c0)')+'"></i><span>'+esc(x[0]?lab(x[0]):'其他')+'</span><em>'+num(x[1])+'・'+pct(x[1],total)+'</em></button></li>').join('')+'</ul></div>';
}
function fromPart(R){
  const l=tally(R,DIM.src[1]);if(!l.length)return sect('from','從哪裡點進來','',empty('這個範圍沒有來訪。'));
  const q=l.slice(0,6).map(x=>{const X=R.filter(r=>DIM.src[1](r)===x[0]),Y=X.filter(isNew),a=agg(X);return {k:x[0],n:x[1],stay:a.stay,st:a.nodes,see:Y.length?Y.filter(r=>r.flags&2).length/Y.length*100:null,out:Y.length?Y.filter(r=>r.flags&4).length/Y.length*100:null};}),good=q.filter(x=>x.n>=5&&x.stay).sort((a,b)=>b.stay-a.stay)[0];
  return sect('from','從哪裡點進來',good&&q.length>1?bold(esc(srcName(good.k)))+' 來的人看最久，平均 '+stay(good.stay)+'。':'',ring(l,R.length,srcCol,srcName,'src')
    +'<div style="overflow-x:auto;margin-top:14px"><table class="sx-tb"><thead><tr><th>來源</th><th>停留</th><th>站數</th><th>看點位</th><th>外連</th></tr></thead><tbody>'+q.map(x=>'<tr data-a="dim" data-k="src" data-v="'+esc(x.k)+'"><th>'+esc(srcName(x.k))+'</th><td>'+(x.stay==null?na:stay(x.stay))+'</td><td>'+(x.st==null?na:Math.round(x.st*10)/10)+'</td><td>'+(x.see==null?na:Math.round(x.see)+'%')+'</td><td>'+(x.out==null?na:Math.round(x.out)+'%')+'</td></tr>').join('')+'</tbody></table></div>'
    +'<h4 style="margin:20px 0 4px;font-size:14px">做一條分得出來源的連結</h4><p class="sx-note" style="margin:0 0 8px">貼在不同地方就用不同連結，之後這裡會分開算。點一下複製。</p><div class="sx-tags">'+['bio','story','post','whatsapp'].map(k=>'<button type="button" class="sx-tag" data-a="mk" data-v="'+k+'"><i style="background:'+srcCol(k)+'"></i>'+srcName(k)+'</button>').join('')+'<button type="button" class="sx-tag" data-a="mkown">自己取名…</button></div>');
}
function geoPart(R){
  const c=tally(R,DIM.cc[1]),z=c.reduce((a,x)=>a+x[1],0),max=c.length?c[0][1]:1,ct=tally(R,DIM.city[1])[0];
  return sect('geo','訪客在哪裡',c.length?c.length+' 個國家和地區，'+bold(esc(land(c[0][0])))+' 最多（'+pct(c[0][1],z)+'）'+(ct?'；城市最多的是 '+esc(ct[0]):'')+'。':'',
    '<div class="sx-world" id="sx-world"></div><p class="sx-note">位置由 IP 推得，只到城市；開 VPN 的人會出現在機房那邊。</p>'+(c.length?'<ul class="sx-list" style="margin-top:6px">'+c.slice(0,more.cc?99:6).map(x=>{const cs=tally(R.filter(r=>r.cc===x[0]),DIM.city[1]);return row({name:flag(x[0])+' '+esc(land(x[0])),sub:cs.slice(0,3).map(y=>esc(y[0])+' '+y[1]).join('・'),val:num(x[1]),more:pct(x[1],z),pct:x[1]/max*100,act:'data-a="dim" data-k="cc" data-v="'+x[0]+'"'});}).join('')+'</ul>'+(c.length>6&&!more.cc?'<div class="sx-row"><button type="button" class="sx-btn" data-a="more" data-v="cc">看全部 '+c.length+' 個</button></div>':''):empty('這個範圍沒有來訪。')));
}
function drawWorld(R){
  const el=root.querySelector('#sx-world');if(!el)return;const m={};R.forEach(r=>{if(r.lat==null)return;const k=r.lat+','+r.lon,o=m[k]=m[k]||{x:(r.lon+180)*2,y:(90-r.lat)*2,n:0,c:r.city||land(r.cc),v:r.city?['city',r.city]:['cc',r.cc]};o.n++;});
  const P=Object.keys(m).map(k=>m[k]).sort((a,b)=>b.n-a.n),W=el.clientWidth,vb=wz||[20,16,700,276],u=vb[2]/W,rad=n=>Math.min(17,4.5+Math.sqrt(n)*1.5)*u,H=vb[2]*276/700;
  el.innerHTML='<svg viewBox="'+[vb[0],vb[1],vb[2],H].map(v=>v.toFixed(1)).join(' ')+'" role="img" aria-label="訪客分布地圖"><path d="'+LAND+'"/>'+P.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+rad(p.n).toFixed(2)+'" fill="var(--c1)" fill-opacity=".78" stroke="var(--surface)" stroke-width="'+(1.5*u).toFixed(2)+'"/>').join('')+(wz?P.slice(0,14).map(p=>'<text x="'+(p.x+rad(p.n)+3*u)+'" y="'+(p.y+4*u)+'" font-size="'+12*u+'" font-weight="700" fill="var(--text)">'+esc(p.c)+' '+p.n+'</text>').join(''):'')+'</svg>'+(wz?'<button type="button" class="sx-btn" data-a="world" style="margin:8px">看全世界</button>':'');
  el.querySelector('svg').onclick=e=>{const b=el.querySelector('svg').getBoundingClientRect(),x=vb[0]+(e.clientX-b.left)*u,y=vb[1]+(e.clientY-b.top)*u,near=P.map(p=>[Math.hypot(p.x-x,p.y-y)/u,p]).filter(q=>q[0]<30).sort((a,c)=>a[0]-c[0]);if(!near.length)return;if(!wz&&near.length>1){const q=near.map(p=>p[1]),x0=Math.min.apply(null,q.map(p=>p.x)),x1=Math.max.apply(null,q.map(p=>p.x)),y0=Math.min.apply(null,q.map(p=>p.y)),y1=Math.max.apply(null,q.map(p=>p.y)),w=Math.max(46,(x1-x0)*1.7,(y1-y0)*1.7*700/276);wz=[(x0+x1)/2-w*.44,(y0+y1)/2-w*276/700/2,w];drawWorld(R);}else view(b2=>dimSheet(near[0][1].v[0],near[0][1].v[1],b2));};
}
function devPart(R){
  const l=tally(R,DIM.dev[1]);if(!l.length)return sect('dev','用什麼設備','',empty('這個範圍沒有來訪。'));
  const t=tally(R,DIM[dt][1]),z=t.reduce((a,x)=>a+x[1],0),max=t.length?t[0][1]:1,miss=R.length-z,g={};R.forEach(r=>{const k=[r.model||devName(r.dev),DIM.os[1](r)||'',r.app||r.br||''].join('|');(g[k]=g[k]||[]).push(r);});
  const cards=Object.keys(g).map(k=>g[k]).sort((a,b)=>b.length-a.length).slice(0,8),pf=k=>R.map(r=>r.perf&&r.perf[k]).filter(v=>v>0),sec=v=>v==null?na:(v/1000).toFixed(1)+' 秒',fcp=pf('fcp'),ld=pf('load'),lcp=pf('lcp'),bad=R.reduce((a,r)=>a+(r.perf&&r.perf.rerr||0),0);
  return sect('dev','用什麼設備','',ring(l,R.length,devCol,devName,'dev')+'<div style="height:14px"></div>'+seg('dt',['os','br','model','scr','net','lang','tz','org'].map(k=>[k,DIM[k][0]]),dt,'scroll')
    +(t.length?'<ul class="sx-list" style="margin-top:6px">'+t.slice(0,more.dt?99:6).map(x=>row({name:esc(DIM[dt][2](x[0])),val:num(x[1]),more:pct(x[1],R.length),pct:x[1]/max*100,act:'data-a="dim" data-k="'+dt+'" data-v="'+esc(x[0])+'"'})).join('')+'</ul>'+(t.length>6&&!more.dt?'<div class="sx-row"><button type="button" class="sx-btn" data-a="more" data-v="dt">看全部 '+t.length+' 種</button></div>':''):'')+(miss?'<p class="sx-note">'+num(miss)+' 次未收集'+(dt==='net'?'：iPhone 不提供網路類型':dt==='model'?'：Safari 不會說是哪一型，Instagram 內建瀏覽器才會':'')+'。</p>':'')
    +'<h4 style="margin:22px 0 0;font-size:14px">典型的設備</h4><div class="sx-cards">'+cards.map(X=>{const r=X[0],d=r.d||{},o=(k,v)=>'<dt>'+k+'</dt><dd>'+(v==null||v===''?na:esc(v))+'</dd>';return '<div class="sx-card"><b>'+esc(r.model||devName(r.dev))+'</b><span class="sx-na">'+X.length+' 次・'+pct(X.length,R.length)+'</span><dl>'+o('系統',DIM.os[1](r))+o('瀏覽器',r.br&&r.br+(r.brv?' '+r.brv:''))+o('螢幕',d.sw&&d.sw+'×'+d.sh+(d.dpr?' @'+d.dpr+'x':''))+o('觸控',d.touch==null?null:d.touch?d.touch+' 點':'沒有')+o('處理器',d.cores&&d.cores+' 核心')+o('記憶體',d.mem&&d.mem+' GB')+o('電量',d.batt==null?null:d.batt+'%'+(d.charging?' 充電中':''))+o('網路',d.net||d.etype)+o('外觀',d.scheme&&(d.scheme==='dark'?'深色':'淺色'))+o('語言',langName(r.lang))+'</dl></div>';}).join('')+'</div>'
    +fold('speed','開頁速度','<div class="sx-mini"><div><span>看到畫面</span><b>'+sec(mid(fcp))+'</b><small>慢的 '+(fcp.length?(mid(fcp,.9)/1000).toFixed(1)+' 秒':'—')+'</small></div><div><span>主圖出現</span><b>'+sec(mid(lcp))+'</b><small>慢的 '+(lcp.length?(mid(lcp,.9)/1000).toFixed(1)+' 秒':'—')+'</small></div><div><span>全部載完</span><b>'+sec(mid(ld))+'</b><small>圖片失敗 '+bad+' 張</small></div></div><p class="sx-note">一般的那一位是中間值；「慢的」是十個裡最慢那個。</p>'));
}
function people(R){
  const m=new Map();R.forEach(r=>{const k=r.vid||'old|'+[r.dev,scr(r)||'',r.tz||'',r.org||'',r.city||''].join('|');if(!m.has(k))m.set(k,[]);m.get(k).push(r);});return Array.from(m).sort((a,b)=>b[1][0].t0-a[1][0].t0);
}
const devLine=r=>[r.model||devName(r.dev),DIM.os[1](r),r.app||r.br].filter(Boolean).map(esc).join('・'),place=r=>r.cc?flag(r.cc)+' '+esc(r.city||land(r.cc)):'位置未收集';
function whoPart(R){
  const l=people(R),n=more.who||8,Q=R.filter(r=>r.v===2),b=[['第 1 次',r=>r.n===1],['第 2 次',r=>r.n===2],['第 3–5 次',r=>r.n>2&&r.n<6],['第 6 次以上',r=>r.n>5]].map(x=>[x[0],Q.filter(x[1])]),mx=Math.max.apply(null,b.map(x=>x[1].length).concat(1)),a=agg(b[0][1]),c=agg(Q.filter(r=>r.n>1));
  return sect('who','每一位訪客',Q.length&&c.visits?'再回來的人平均看 '+stay(c.stay)+'，第一次來的看 '+stay(a.stay)+'。':'',(l.length?l.slice(0,n).map(x=>{const X=x[1],r=X[0];return '<button type="button" class="sx-v" data-a="who" data-v="'+esc(x[0])+'"><span class="a"><span class="sx-code">#'+esc(code(r.vid))+'</span><span>'+place(r)+'</span>'+(r.kind!=='visitor'?'<span class="sx-badge">'+(KIND[r.kind]||r.kind)+'</span>':'')+(r.dc?'<span class="sx-badge">機房 IP</span>':'')+'<time>'+ago(r.t0)+'</time></span><span class="b">'+devLine(r)+'</span><span class="c">'+(X.length>1?X.length+' 次來訪・':'')+'停 '+(r.ms?stay(r.ms).replace(/<\/?small>/g,''):'未收集')+(r.path?'・看 '+r.st.length+' 站':'')+(r.ip?'・<span class="sx-code">'+esc(r.ip)+'</span>':'')+'</span></button>';}).join('')+(l.length>n?'<div class="sx-row"><button type="button" class="sx-btn" data-a="whomore" style="width:100%">再看 20 位（共 '+l.length+' 位）</button></div>':''):empty('這個範圍沒有來訪。'))
    +(Q.length?fold('nth','來第幾次',b.map(x=>'<div class="sx-step"><span>'+x[0]+'</span><span><b>'+x[1].length+'</b> <em>'+pct(x[1].length,Q.length)+'</em></span><span class="br" style="height:8px"><i style="width:'+Math.max(.6,x[1].length/mx*100)+'%"></i></span></div>').join('')):''));
}
function timePart(R){
  const m=Array.from({length:7},()=>new Array(24).fill(0));R.forEach(r=>{const d=L(r.t0);m[d.getUTCDay()][d.getUTCHours()]++;});let bx=0,bd=0,bh=0;m.forEach((a,d)=>a.forEach((v,h)=>{if(v>bx){bx=v;bd=d;bh=h;}}));
  const lv=v=>v?Math.max(1,Math.ceil(v/bx*4)):0,bg=k=>k?'color-mix(in srgb,var(--accent) '+[0,28,50,74,100][k]+'%,var(--surface))':'var(--surface-muted)',B=[['10 秒內',0,1e4],['10–30 秒',1e4,3e4],['30–60 秒',3e4,6e4],['1–3 分',6e4,18e4],['3–10 分',18e4,6e5],['10 分以上',6e5,1e12]],Z=R.filter(r=>r.ms>0),h=B.map(b=>Z.filter(r=>r.ms>=b[1]&&r.ms<b[2]).length),hm2=Math.max.apply(null,h.concat(1));
  return sect('time','什麼時候來看',bx?'最多人在'+bold('星期'+WD[bd]+' '+bh+'–'+(bh+1)+' 點')+'。':'','<p class="sx-read" id="sx-hr"><span>手指在格子上滑，看每個時段幾次</span></p><div class="sx-heat" id="sx-heat">'+[1,2,3,4,5,6,0].map(d=>'<span>'+WD[d]+'</span>'+m[d].map((v,i)=>'<i data-d="'+d+'" data-h="'+i+'" data-n="'+v+'" style="background:'+bg(lv(v))+'"></i>').join('')).join('')+'<span></span>'+[0,6,12,18].map(x=>'<span class="hh">'+x+' 點</span>').join('')+'</div><p class="sx-key" style="margin-top:6px"><span>少 '+[0,1,2,3,4].map(k=>'<i class="q" style="margin:0 2px 0 0;background:'+bg(k)+'"></i>').join('')+' 多</span><span>喀布爾時間</span></p>'
    +fold('len','一次待多久',Z.length?B.map((b,i)=>'<div class="sx-step"><span>'+b[0]+'</span><span><b>'+h[i]+'</b> <em>'+pct(h[i],Z.length)+'</em></span><span class="br" style="height:8px"><i style="width:'+Math.max(.6,h[i]/hm2*100)+'%"></i></span></div>').join(''):empty('還沒有停留資料。')));
}
function wireHeat(){
  const el=root.querySelector('#sx-heat'),rd=root.querySelector('#sx-hr');if(!el)return;let on=null;
  const at=e=>{const b=el.getBoundingClientRect(),c=Array.from(el.querySelectorAll('i')),f=c[0].getBoundingClientRect(),z=c[c.length-1].getBoundingClientRect(),x=Math.min(23,Math.max(0,Math.floor((e.clientX-f.left)/(z.right-f.left)*24))),y=Math.floor((e.clientY-f.top)/(z.bottom-f.top)*7);if(y<0||y>6)return;const q=c[y*24+x];if(on)on.classList.remove('on');on=q;q.classList.add('on');rd.innerHTML='<b>'+q.dataset.n+' 次</b> <span>星期'+WD[q.dataset.d]+' '+q.dataset.h+'–'+(+q.dataset.h+1)+' 點</span>';};
  el.onpointerdown=at;el.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons||e.pressure>0)at(e);};
}

/* ── 紀錄：在後端找，一次 40 筆 ── */
const LG={q:'',type:[],rows:[],show:12,end:false,last:0,err:null},MAIN='node_enter,node_click,outbound_click,copy,photo_view,video_play,language_switch,error';
function logQs(x,all){const h=['owner','bot','test'].filter(k=>F.kind.indexOf(k)<0),p=new URLSearchParams(Object.assign({view:'events',limit:40,from:span()[0],hide:h.join(',')},x));if(!all){if(LG.q){const q=LG.q.toLowerCase(),has=x=>String(x).toLowerCase().indexOf(q)>=0,put=(k,l)=>{if(l.length)p.set(k,l.slice(0,25).join(','));};p.set('q',LG.q);put('qn',A.ids.concat(Object.keys(NAME)).filter(n=>n[0]!=='-'&&has(name(n))));put('qc',tally(rows,r=>r.cc).map(x=>x[0]).filter(c=>has(land(c))));put('qs',Object.keys(SRC).filter(k=>has(SRC[k][0])));put('qd',Object.keys(DEV).filter(k=>has(DEV[k][0])));}if(LG.type.length)p.set('type',LG.type.join(','));else if(!LG.q)p.set('type',MAIN);}if(F.node.length)p.set('node',F.node.join(','));if(F.src.length)p.set('source',F.src.join(','));if(F.cc.length)p.set('country',F.cc.join(','));if(F.dev.length)p.set('device',F.dev.join(','));return '/stats?'+p;}
function what(e){
  const v=e.val;switch(e.type){case 'node_exit':return '離開 '+name(e.node)+'，停了 '+stay(e.ms).replace(/<\/?small>/g,'');case 'node_enter':return '打開 '+name(e.node);case 'scroll_depth':return '整頁捲到 '+v+'%';case 'language_switch':return '換語言 '+(v||'').split('>').map(langName).join(' → ');
    case 'photo_view':return '看大圖，第 '+v+' 張（'+name(e.node)+'）';case 'video_play':return '播影片（'+name(e.node)+'）';case 'video_progress':return '影片看到 '+v+'%（'+name(e.node)+'）';case 'copy':return '複製'+(v==='coord'?'座標':v==='phone'?'電話':'文字 '+String(v||'').replace('text:','')+' 字')+'（'+name(e.node)+'）';
    case 'outbound_click':return '點外部連結 '+name(e.node)+(v?' '+v:'')+(e.prev?'（在 '+name(e.prev)+'）':'');case 'error':return '程式錯誤：'+v;case 'map_zoom':return '切到 '+name(e.node);case 'marker_tap':return '點地圖上的 '+name(e.node);case 'map_tap':return '點地圖空白處';case 'node_click':return '點 '+name(e.node)+(v==='next'?'（上一個／下一個）':v==='strip'?'（照片列）':'');}
  return (TYPE[e.type]||e.type)+' '+name(e.node);
}
const logRow=(e,n)=>'<button type="button" class="sx-log'+(n?' new':'')+'" data-a="who" data-v="'+esc(e.vid||'')+'"><span class="l1"><time>'+(day(e.ts)===day(Date.now())?'':md(day(e.ts))+' ')+hms(e.ts)+'</time><b>'+esc(what(e))+'</b></span><span class="l2"><span class="sx-code">#'+esc(code(e.vid))+'</span> '+place(e)+'・'+esc([e.model||devName(e.dev),srcName(e.src||'direct'),e.ip].filter(Boolean).join('・'))+(e.kind!=='visitor'?'・'+(KIND[e.kind]||e.kind):'')+'</span></button>';
function logPart(){
  return sect('log','每一個動作','','<input class="sx-in" id="sx-q" type="search" enterkeyhint="search" autocapitalize="off" autocomplete="off" placeholder="找景點、城市、手機、IP、電信商…" aria-label="搜尋紀錄" value="'+esc(LG.q)+'"><div class="sx-chips" id="sx-ty"></div><div id="sx-lg" style="margin-top:8px"></div><div class="sx-row" id="sx-lm"></div>'
    +fold('exp','匯出目前篩選的結果','<div class="sx-row" style="margin:0 0 12px"><button type="button" class="sx-btn" data-a="exp" data-v="csv">動作 CSV</button><button type="button" class="sx-btn" data-a="exp" data-v="json">動作 JSON</button><button type="button" class="sx-btn" data-a="exp" data-v="visits">來訪 CSV</button></div>')+'<div id="sx-er"></div>');
}
const TY=[['node_enter','打開'],['marker_tap','點地圖'],['node_click','點按鈕'],['outbound_click','外部連結'],['copy','複製'],['photo_view','看大圖'],['video_play','影片'],['language_switch','換語言'],['node_exit','停留'],['error','錯誤']];
function drawLog(){
  const g=root.querySelector('#sx-lg');if(!g)return;root.querySelector('#sx-ty').innerHTML=TY.map(t=>'<button type="button" class="sx-chip" style="min-height:44px" data-a="ty" data-v="'+t[0]+'" aria-pressed="'+(LG.type.indexOf(t[0])>=0)+'">'+t[1]+'</button>').join('');
  g.innerHTML=LG.err?empty('紀錄讀不到。','<br><button type="button" class="sx-btn" data-a="logre">重試</button>'):LG.rows.length?LG.rows.slice(0,LG.show).map(e=>logRow(e,e.fresh)).join(''):LG.last?empty(LG.q||LG.type.length?'沒有符合的紀錄。':'這個範圍還沒有動作紀錄。'):S.skel();LG.rows.forEach(e=>{e.fresh=0;});
  root.querySelector('#sx-lm').innerHTML=LG.rows.length>LG.show||(LG.rows.length&&!LG.end)?'<button type="button" class="sx-btn" data-a="logmore" style="width:100%">再看更多</button>':'';
}
async function getLog(add){
  const id=++LG.id||(LG.id=1);LG.err=null;if(!add){LG.rows=[];LG.last=0;LG.end=false;LG.show=12;drawLog();}
  try{const j=await S.api(logQs(add?{skip:LG.rows.length}:{}));if(id!==LG.id)return;LG.rows=LG.rows.concat(j.rows);LG.end=j.rows.length<40;LG.last=j.now;}catch(e){if(id!==LG.id)return;LG.err=e;if(e.status===401)return S.signout(1);}drawLog();
}
async function errors(){
  const el=root.querySelector('#sx-er');if(!el)return;try{const j=await S.api('/stats?view=events&type=error&limit=200&hide=bot,test&from='+span()[0]),m={};j.rows.forEach(e=>{const k=(e.val||'').split(' ⏎ ')[0];(m[k]=m[k]||{n:0,e:e}).n++;});const l=Object.keys(m).sort((a,b)=>m[b].n-m[a].n).slice(0,6);
    el.innerHTML=fold('err','程式錯誤'+(l.length?'（'+j.rows.length+' 次）':'：沒有'),l.length?l.map(k=>'<div class="sx-route"><span class="p">'+esc(k)+'</span><span class="m">'+m[k].n+' 次・最近 '+when(m[k].e.ts)+'・'+esc(m[k].e.model||devName(m[k].e.dev)||'')+'</span></div>').join(''):'<p class="sx-note">這段時間沒有收到錯誤。</p>');}catch(e){el.innerHTML='';}
}
/* 每 15 秒問一次有沒有新動作；區塊收起或切走就不問 */
async function poll(){
  const el=root&&root.querySelector('#sx-live'),last=rows.find(r=>r.kind==='visitor');if(!el||document.hidden||!document.getElementById('stats').classList.contains('open')||S.shown())return;
  if(Date.now()-meta.now>6e5&&!busy){loaded=0;return apply();}
  try{const j=await S.api(logQs({view:'live',limit:40,after:LG.last||Date.now()-6e4,from:''}));const f=j.rows.filter(e=>!LG.rows.some(o=>o.sid===e.sid&&o.seq===e.seq)),nv=new Set(f.filter(e=>!rows.some(r=>r.id===e.sid)).map(e=>e.sid)).size;LG.last=j.now||LG.last;
    el.innerHTML='<span class="sx-dot'+(j.online?' on':'')+'"></span><span>'+(j.online?bold(j.online+' 人')+' 正在看':'現在沒有人在看')+'</span>'+(last?'<span>・最近一次 '+ago(last.t0)+'</span>':'')+(nv?' <button type="button" class="sx-chip" data-a="reload">'+nv+' 次新來訪，更新數字</button>':'');
    if(f.length&&!LG.err){f.forEach(e=>{e.fresh=1;});LG.rows=f.concat(LG.rows).slice(0,400);drawLog();}}catch(e){if(e.status===401)S.signout(1);}
}
/* 匯出：在 App 內建瀏覽器裡直接下載常常沒反應，能分享就開分享選單 */
async function give(nm,type,text){
  const b=new Blob([text],{type:type});try{const f=new File([b],nm,{type:type});if(navigator.canShare&&navigator.canShare({files:[f]})&&navigator.maxTouchPoints>0){await navigator.share({files:[f]});return;}}catch(e){if(e.name==='AbortError')return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=nm;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4e3);
}
const csv=t=>'\ufeff'+t.map(r=>r.map(v=>{v=v==null?'':typeof v==='object'?JSON.stringify(v):String(v);if(/^[=+\-@\t]/.test(v)&&isNaN(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',')).join('\r\n');
async function exp(k){
  const st=day(Date.now());if(k==='visits'){const R=cur(),c=['time'].concat(meta.cols);return give('afghanistan-visits-'+st+'.csv','text/csv',csv([c].concat(R.map(r=>[L(r.t0).toISOString().slice(0,19).replace('T',' ')].concat(meta.cols.map(x=>r[x]))))));}
  S.toast('正在整理…');const all=[];for(let i=0;i<10;i++){const j=await S.api(logQs({limit:1000,skip:i*1000}));all.push.apply(all,j.rows);if(j.rows.length<1000)break;}
  if(!all.length)return S.toast('沒有可以匯出的紀錄');if(k==='json')return give('afghanistan-log-'+st+'.json','application/json',JSON.stringify(all,null,1));
  const c=Object.keys(all[0]);give('afghanistan-log-'+st+'.csv','text/csv',csv([['time'].concat(c)].concat(all.map(e=>[L(e.ts).toISOString().slice(0,19).replace('T',' ')].concat(c.map(x=>e[x]))))));
}

/* ── 底部明細 ── */
let stack=[];const back=()=>{stack.pop();stack[stack.length-1](stack.length>1?back:null);};
function view(f){if(!S.shown())stack=[];stack.push(f);f(stack.length>1?back:null);}
const mini=a=>'<div class="sx-mini">'+a.map(x=>'<div><span>'+x[0]+'</span><b>'+x[1]+'</b>'+(x[2]?'<small>'+x[2]+'</small>':'')+'</div>').join('')+'</div>',
  bars=(l,z,k,lab,n)=>'<ul class="sx-list">'+l.slice(0,n||5).map(x=>row({name:esc(lab(x[0])),val:num(x[1]),more:pct(x[1],z),pct:x[1]/l[0][1]*100,act:'data-a="'+(k==='node'?'node':'dim')+'" data-k="'+k+'" data-v="'+esc(x[0])+'"'})).join('')+'</ul>';
function nodeSheet(k,bk){
  const R=cur().filter(r=>r.path),Q=R.filter(r=>r.path.some(p=>p[0]===k)),o=nodes(Q).find(x=>x.k===k),i=A.idx(k);if(!o)return S.sheet(esc(name(k)),empty('這個範圍沒有人打開過。'),{back:bk});
  const nx=tally([].concat.apply([],Q.map(r=>r.st.map((n,j)=>n===k?(r.st[j+1]||'-end'):null).filter(Boolean))),x=>x),pv=tally([].concat.apply([],Q.map(r=>r.st.map((n,j)=>n===k?(j?r.st[j-1]:'src:'+(r.src||'direct')):null).filter(Boolean))),x=>x),co=tally([].concat.apply([],Q.map(r=>Array.from(new Set(r.path.map(p=>p[0]))).filter(n=>n!==k&&/^(sight|hotel|transport):/.test(n)))),x=>x).filter(x=>x[1]>1),lab=x=>x.indexOf('src:')===0?'從 '+srcName(x.slice(4))+' 進來就看這裡':name(x),th=i>=0&&A.thumb(i);
  S.sheet(esc(name(k)),(th?'<img src="'+th+'" alt="" style="float:right;width:64px;height:64px;border-radius:12px;object-fit:cover;margin:0 0 8px 12px">':'')+'<p style="margin:0 0 10px;color:var(--muted)">'+Q.length+' 次來訪看過這裡，佔 '+pct(Q.length,R.length)+'。</p><div style="clear:both"></div>'+mini([['打開',o.n+' 次'],['平均停留',o.avg==null?na:stay(o.avg)],['從這裡離開',o.out==null?na:Math.round(o.out)+'%']])
    +'<h4>接著去哪</h4>'+(nx.length?bars(nx,nx.reduce((a,x)=>a+x[1],0),'node',lab,6):empty('沒有資料'))+'<h4>從哪裡過來</h4>'+(pv.length?bars(pv,pv.reduce((a,x)=>a+x[1],0),'node',lab,5):empty('沒有資料'))+(co.length?'<h4>看了這裡的人也看</h4>'+bars(co,Q.length,'node',name,5):'')
    +'<div class="sx-row">'+(i>=0?'<button type="button" class="sx-btn pri" data-a="goto" data-v="'+i+'">在地圖上打開</button>':'')+'<button type="button" class="sx-btn" data-a="only" data-k="node" data-v="'+esc(k)+'">只看看過這裡的人</button></div>',{back:bk});
}
function dimSheet(k,v,bk){
  const all=cur(),R=all.filter(r=>DIM[k][1](r)===v),a=agg(R),Q=R.filter(r=>r.path),b=agg(all),ks=['src','cc','city','dev','os','lang','org'].filter(x=>x!==k&&!(k==='city'&&x==='cc')),sp=tally([].concat.apply([],Q.map(r=>Array.from(new Set(r.path.map(p=>p[0]))).filter(n=>/^sight:/.test(n)))),x=>x);
  S.sheet(esc(DIM[k][2](v)),mini([['來訪',num(R.length)+' 次',pct(R.length,all.length)],['平均停留',stay(a.stay),'全部 '+stay(b.stay).replace(/<\/?small>/g,'')],['看幾站',a.nodes==null?'—':Math.round(a.nodes*10)/10,b.nodes==null?'':'全部 '+Math.round(b.nodes*10)/10]])
    +(sp.length?'<h4>他們看什麼</h4>'+bars(sp,Q.length,'node',name,5):'')+ks.map(x=>{const l=tally(R,DIM[x][1]);return l.length?'<h4>'+DIM[x][0]+'</h4>'+bars(l,R.length,x,DIM[x][2],x==='city'?6:4):'';}).join('')+'<div class="sx-row"><button type="button" class="sx-btn pri" data-a="only" data-k="'+k+'" data-v="'+esc(v)+'">整頁只看這些人</button></div>',{back:bk});
}
/* 一位訪客：每次來訪的時間軸，動作夾在站與站中間 */
async function whoSheet(v,bk){
  if(v.indexOf('old|')===0){const X=(people(cur()).find(p=>p[0]===v)||[0,[]])[1];return S.sheet('舊紀錄',mini([['來訪',X.length+' 次'],['平均停留',stay(agg(X).stay)],['路徑',na]])+facts(X[0]||{})+'<h4>每次來訪</h4>'+X.map(r=>'<div class="sx-route"><span class="p">'+when(r.t0)+'</span><span class="m">停 '+(r.ms?stay(r.ms):'未收集')+'・'+esc(srcName(r.src||'direct'))+(r.ip?'・<span class="sx-code">'+esc(r.ip)+'</span>':'')+'</span></div>').join('')+'<div class="sx-row"><button type="button" class="sx-btn" data-a="mesid" data-v="'+esc(X.map(r=>r.id).join(','))+'">這是我自己，不要算</button></div>',{back:bk});}
  S.sheet('訪客 #'+esc(code(v)),S.skel(),{back:bk});let j;try{j=await S.api('/stats?visitor_id='+encodeURIComponent(v));}catch(e){return S.sheet('訪客 #'+esc(code(v)),empty('讀不到這位訪客。'),{back:bk});}
  const X=j.sessions,E={};j.events.forEach(e=>{(E[e.sid]=E[e.sid]||[]).push(e);});whoSheet.last=X;const own=X[0].kind==='owner',fst=j.visitor&&j.visitor.first_at||X[X.length-1].t0;
  S.sheet('訪客 #'+esc(code(v)),'<p style="margin:0 0 10px;color:var(--muted)">'+place(X[0])+'・'+devLine(X[0])+'</p>'+mini([['來過',(j.visitor?j.visitor.visits:X.length)+' 次'],['總共停留',stay(X.reduce((a,r)=>a+(r.ms||0),0))],['第一次來',md(day(fst)),hm(fst)]])
    +X.map((s,i)=>'<h4>'+when(s.t0)+(s.n?'・第 '+s.n+' 次':'')+'</h4><p class="sx-note" style="margin:0">從 '+esc(srcName(s.src||'direct'))+' 進來，停 '+(s.ms?stay(s.ms):'未收集')+(s.ip&&(i===0||s.ip!==X[i-1].ip)?'・IP <span class="sx-code">'+esc(s.ip)+'</span>':'')+'</p>'+line(s,E[s.id]||[],i)).join('')+facts(X[0])
    +'<div class="sx-row"><button type="button" class="sx-btn" data-a="own" data-v="'+esc(v)+'" data-on="'+(own?0:1)+'">'+(own?'不是我，重新計入':'這是我自己，不要算')+'</button></div>',{back:bk});
}
function line(s,E,i){
  if(s.v===1)return E.length?'<ol class="sx-tl">'+E.map(e=>'<li><b>'+esc(what(e))+'</b><small>'+hms(e.ts)+'</small></li>').join('')+'</ol><p class="sx-note">舊紀錄只有點擊，沒有每一站停多久。</p>'+((s.path||[]).some(p=>A.idx(p[0])>=0)?'<button type="button" class="sx-btn" data-a="play" data-v="'+i+'" style="margin-top:8px">在地圖上重播這一趟</button>':''):'<p class="sx-note">舊紀錄，沒有收集路徑。</p>';const o=[],ex={};E.forEach(e=>{if(e.type==='node_exit')(ex[e.node]=ex[e.node]||[]).push(e.ms);});const sk={node_exit:1,node_enter:1,marker_tap:1,map_tap:1};
  E.filter((e,j)=>!(e.type==='scroll_depth'&&E[j+1]&&E[j+1].type==='scroll_depth')).forEach(e=>{if(e.type==='node_enter'){const m=ex[e.node]&&ex[e.node].shift();o.push('<li><b>'+esc(name(e.node))+'</b><small>'+hms(e.ts)+(m==null?'':'・停 '+stay(m).replace(/<\/?small>/g,''))+'</small></li>');}else if(!sk[e.type]&&!(e.type==='node_click'&&A.idx(e.node)>=0))o.push('<li class="s">'+esc(what(e))+' <small>'+hms(e.ts)+'</small></li>');});
  if(!o.length)s.path.forEach(p=>o.push('<li><b>'+esc(name(p[0]))+'</b><small>停 '+stay(p[1]).replace(/<\/?small>/g,'')+'</small></li>'));
  return '<ol class="sx-tl">'+o.join('')+'<li class="s">離開'+(s.exit?'，最後停在 '+esc(name(s.exit)):'')+' <small>'+hms(s.t1)+'</small></li></ol><button type="button" class="sx-btn" data-a="play" data-v="'+i+'" style="margin-top:8px">在地圖上重播這一趟</button>';
}
function facts(r){
  const d=r.d||{},p=r.perf||{},o=(k,v)=>'<dt>'+k+'</dt><dd>'+(v==null||v===''?na:v)+'</dd>',e=v=>v==null||v===''?null:esc(v);
  return '<h4>設備和連線</h4><dl class="sx-dl">'+o('IP',r.ip&&'<span class="sx-code">'+esc(r.ip)+'</span>')+o('電信商',e(r.org&&r.org+(r.asn?'（AS'+r.asn+'）':'')+(r.dc?'・機房':'')))+o('位置',r.cc&&place(r)+(r.region?'・'+esc(r.region):''))+o('時區',e(r.tz))+o('語言',e([langName(r.lang),r.langs].filter(Boolean).join('；')))+o('機型',e(r.model))+o('系統',e(DIM.os[1](r)))+o('瀏覽器',e(r.br&&r.br+(r.brv?' '+r.brv:'')))+o('螢幕',e(d.sw&&d.sw+'×'+d.sh+'，視窗 '+d.vw+'×'+d.vh+'，像素比 '+d.dpr))+o('觸控點',e(d.touch))+o('處理器',e(d.cores&&d.cores+' 核心'))+o('記憶體',e(d.mem&&d.mem+' GB'))+o('電量',e(d.batt==null?null:d.batt+'%'+(d.charging?'，充電中':'')))+o('網路',e([d.net,d.etype,d.down&&d.down+' Mbps',d.rtt!=null&&d.rtt+' ms'].filter(Boolean).join('・')))+o('外觀',e(d.scheme&&(d.scheme==='dark'?'深色':'淺色')+(d.rm?'，減少動態':'')))+o('連線',e([r.http,r.tls,r.colo&&'機房 '+r.colo].filter(Boolean).join('・')))+o('速度',e(p.fcp&&'看到畫面 '+(p.fcp/1000).toFixed(1)+' 秒'+(p.lcp?'，主圖 '+(p.lcp/1000).toFixed(1)+' 秒':'')+(p.load?'，載完 '+(p.load/1000).toFixed(1)+' 秒':'')))+o('來源網址',e(r.ref))+o('網址參數',e(r.qs))+o('瀏覽器自報',r.ua&&'<span style="font-weight:500;font-size:12px">'+esc(r.ua)+'</span>')+'</dl>';
}
function filterSheet(){
  const s=span(),b=['src','cc','dev'].map(k=>{const l=tally(inSpan(s[0],s[1],k),DIM[k][1]).slice(0,12);F[k].forEach(v=>{if(!l.some(x=>x[0]===v))l.push([v,0]);});return l.length?'<h4>'+DIM[k][0]+'</h4><div class="sx-chips" style="padding:0">'+l.map(x=>'<button type="button" class="sx-chip" style="min-height:44px" data-a="fx" data-k="'+k+'" data-v="'+esc(x[0])+'" aria-pressed="'+(F[k].indexOf(x[0])>=0)+'">'+esc(DIM[k][2](x[0]))+' <i>'+x[1]+'</i></button>').join('')+'</div>':'';}).join('');
  const kc=k=>rows.filter(r=>r.kind===k&&r.t0>=s[0]).length,any=Object.keys(DIM).concat('kind').some(k=>F[k].length);
  S.sheet('要看哪些','<h4 style="margin-top:2px">時間</h4>'+seg('days',[[7,'7 天'],[30,'30 天'],[90,'90 天'],[0,'全部']],F.d)+b+'<h4>平常不算進來的</h4><div class="sx-chips" style="padding:0">'+Object.keys(KIND).map(k=>'<button type="button" class="sx-chip" style="min-height:44px" data-a="fkind" data-v="'+k+'" aria-pressed="'+(F.kind.indexOf(k)>=0)+'">'+KIND[k]+' <i>'+kc(k)+'</i></button>').join('')+'</div><div class="sx-row" style="margin-top:20px"><button type="button" class="sx-btn pri" data-a="done" style="flex:1">看這 '+num(cur().length)+' 次</button>'+(any?'<button type="button" class="sx-btn" data-a="clear">清除</button>':'')+'<button type="button" class="sx-btn" data-a="share">複製連結</button></div>');
}

/* ── 在地圖上重播 ── */
let run=null;
function layer(){let g=A.box.querySelector('.sx-over');if(!g){g=document.createElementNS('http://www.w3.org/2000/svg','svg');g.setAttribute('class','sx-over');g.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;overflow:visible;direction:ltr';A.box.appendChild(g);}return g;}
const spot=i=>{const p=A.pin(i);if(!p)return null;const q=(p.querySelector&&(p.querySelector('i')||p.querySelector('circle,rect')))||p,a=q.getBoundingClientRect(),b=A.box.getBoundingClientRect();return a.width?[a.left+a.width/2-b.left,a.top+a.height/2-b.top]:null;};
function bar(t,sub,btn){let b=document.querySelector('.sx-play');if(!b){b=document.createElement('div');b.className='sx sx-play';document.body.appendChild(b);}b.innerHTML='<p>'+t+'<small>'+sub+'</small></p>'+(btn||'')+'<button type="button" class="sx-x" data-a="stop" aria-label="結束">×</button>';}
function stop(){if(run){run.off=1;run=null;}const g=A.box.querySelector('.sx-over');if(g)g.remove();const b=document.querySelector('.sx-play');if(b)b.remove();document.querySelectorAll('.zoomseg button').forEach(x=>x.removeEventListener('click',reheat));}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function play(s){
  stop();const me=run={},P=s.path||[],T=P.length;A.show(-1);A.box.scrollIntoView({block:'center',behavior:S.still()?'auto':'smooth'});await wait(450);let trail=[],scope=null;
  for(let i=0;i<T&&!me.off;i++){
    const n=P[i][0],k=A.idx(n),kd=k>=0&&A.kind(k);let to=SCOPE[n]||(kd==='city'?(A.scope()==='city'?'city':scope==='city'?'city':A.scope()):null);if(k>=0&&kd!=='city'&&A.scope()==='city')to='north';if(k>=0&&(k===38||k===39)&&A.scope()!=='tj'&&A.scope()!=='full')to='tj';
    if(to&&to!==A.scope()){A.setScope(to);trail=[];layer().innerHTML='';await wait(S.still()?30:430);}scope=A.scope();if(me.off)return;
    bar(esc(name(n)),'第 '+(i+1)+'／'+T+' 站'+(P[i][1]==null?'':'・停 '+stay(P[i][1]).replace(/<\/?small>/g,''))+'・'+esc(srcName(s.src||'direct'))+' 進來');
    const xy=k>=0&&spot(k),g=layer();if(xy){const last=trail[trail.length-1];trail.push(xy);
      g.innerHTML=trail.map((p,j)=>j?'<path d="M'+trail[j-1]+'L'+p+'" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" fill="none" opacity="'+(j===trail.length-1?1:.45)+'"'+(j===trail.length-1&&!S.still()?' stroke-dasharray="900" stroke-dashoffset="900"><animate attributeName="stroke-dashoffset" from="900" to="0" dur=".9s" fill="freeze"/></path>':'/>'):'').join('')+trail.map((p,j)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="11" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/><text x="'+p[0]+'" y="'+(p[1]+4)+'" text-anchor="middle" font-size="12" font-weight="800" fill="var(--on-accent)">'+(j+1)+'</text>').join('')+'<circle cx="'+xy[0]+'" cy="'+xy[1]+'" r="16" fill="none" stroke="var(--accent)" stroke-width="2.5">'+(S.still()?'':'<animate attributeName="r" values="12;24" dur="1s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1s" repeatCount="indefinite"/>')+'</circle>';}
    await wait(Math.min(2600,900+Math.log1p(P[i][1]/1000)*320));
  }
  if(!me.off)bar('離開了','最後停在 '+esc(name(s.exit))+'・共 '+stay(s.ms).replace(/<\/?small>/g,''),'<button type="button" class="sx-btn" data-a="replay">再播一次</button>');play.s=s;
}
/* 熱區：點擊用地圖自己的座標存，所以不同手機的手指疊得在一起 */
let taps=null;
function reheat(){setTimeout(drawHeat,S.still()?40:460);}
function drawHeat(){
  if(!taps)return;const c=A.scope()==='city',m=A.ctm(),b=A.box.getBoundingClientRect(),g=layer();if(!m)return;const l=taps.filter(t=>t.c===c).map(t=>[m.a*t.x+m.c*t.y+m.e-b.left,m.b*t.x+m.d*t.y+m.f-b.top]).filter(p=>p[0]>-20&&p[1]>-20&&p[0]<b.width+20&&p[1]<b.height+20),n=l.length,top=Math.max.apply(null,l.map(p=>l.filter(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<16).length).concat(3));
  g.innerHTML='<defs><radialGradient id="sxh"><stop offset="0" stop-color="#e5ab6b" stop-opacity="'+Math.min(.5,1.25/top).toFixed(3)+'"/><stop offset="1" stop-color="#e5ab6b" stop-opacity="0"/></radialGradient></defs>'+l.map(p=>'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="26" fill="url(#sxh)"/>').join('');
  bar('大家點哪裡',n?'這張圖上 '+n+' 次點擊，越亮越多；可以切換上面的範圍':'這張圖上還沒有點擊');
}
async function heat(){
  S.toast('讀取點擊…',1200);let j;try{j=await S.api(logQs({type:'marker_tap,map_tap',limit:1000},1));}catch(e){return S.toast('點擊資料讀不到');}
  taps=j.rows.map(e=>{const q=/^(-?\d+),(-?\d+)$/.exec(e.val||''),s=e.type==='map_tap'?e.node:e.prev;return q&&{x:+q[1],y:+q[2],c:s==='map:kabul'};}).filter(Boolean);
  stop();A.show(-1);A.box.scrollIntoView({block:'center',behavior:S.still()?'auto':'smooth'});await wait(480);document.querySelectorAll('.zoomseg button').forEach(b=>b.addEventListener('click',reheat));drawHeat();
}

/* ── 整頁 ── */
const cur=()=>{const s=span();return inSpan(s[0],s[1]);};
function draw(keep){
  const s=span(),R=inSpan(s[0],s[1]),P=F.d?inSpan(s[0]-F.d*DAY,Date.now()-F.d*DAY):[],W=root.clientWidth-24,ex=['owner','bot','test'].map(k=>[KIND[k],rows.filter(r=>r.kind===k&&r.t0>=s[0]).length]).filter(x=>x[1]),part=meta.total>meta.sent;
  let an=null,y0=0;if(keep){an=Array.from(root.querySelectorAll('.sx-sec')).find(x=>x.getBoundingClientRect().bottom>90);if(an){y0=an.getBoundingClientRect().top;an=an.id;}}
  root.innerHTML='<div class="sx">'+head(R)+'<section class="sx-sec" id="sx-sum" style="padding-top:4px">'+kpis(R,P)+'<div style="height:14px"></div><div class="sx-read" id="sx-read"></div><div class="sx-plot" id="sx-trend"></div><div class="sx-key" id="sx-key"></div><div class="sx-row">'+seg('days',[[7,'7 天'],[30,'30 天'],[90,'90 天'],[0,'全部']],F.d)+(metric==='today'?'':seg('hour',[[0,'逐日'],[1,'逐時']],hour))+'<button type="button" class="sx-btn" data-a="table">看數字</button></div>'+(hour&&metric!=='today'?'<p class="sx-note">逐時只畫最近 7 天。</p>':'')+'</section>'
    +pathPart(R)+spotPart(R)+fromPart(R)+geoPart(R)+devPart(R)+whoPart(R)+timePart(R)+logPart()
    +'<p class="sx-note" style="margin-top:26px">時間一律用喀布爾時間。'+(ex.length?'已排除：'+ex.map(x=>x[0]+' '+x[1]+' 次').join('、')+'。':'')+(part?'資料很多，這裡只載入最近 '+num(meta.sent)+' 次來訪。':'')+(rows.some(r=>r.v===1)?'標「未收集」的是 '+md(day(meta.deepSince||Date.now()))+' 以前的舊紀錄，當時沒有收這些欄位。':'')+'</p><div class="sx-row"><button type="button" class="sx-btn" data-a="pub">看訪客看到的版本</button><button type="button" class="sx-btn" data-a="out">登出</button></div></div>';
  drawTrend(R);const f=root.querySelector('#sx-flow'),Q=R.filter(r=>r.path);if(f&&Q.length)f.innerHTML=flow(Q,Math.max(240,f.clientWidth));drawWorld(R);wireHeat();drawLog();save();
  if(an){const e=document.getElementById(an);if(e)scrollBy(0,e.getBoundingClientRect().top-y0);}
}
async function apply(keep){                          // 改了篩選：需要更早的資料才再問後端
  const need=F.d?Math.max(60,F.d*2):400;if(need>loaded){busy=1;try{await load(need);}catch(e){busy=0;return fail(e);}busy=0;}
  draw(keep!==false);if(S.shown()&&stack.length===1&&stack[0]===filterSheet)filterSheet();getLog();errors();
}
function fail(e){if(e.status===401){S.toast('登入過期了，請再登入一次');return S.signout(1);}root.innerHTML=S.oops().replace('data-p="retry"','data-a="reload"');}
const flip=(k,v)=>{const a=F[k],i=a.indexOf(v);if(i<0)a.push(v);else a.splice(i,1);};
async function own(body,msg){try{const r=await S.api('/own',{body:body});for(let t=Date.now()-7*DAY;t>r.oldest-DAY;t-=7*DAY)await S.api('/rollup?before='+t,{body:{}});S.toast(msg);loaded=0;S.close();await apply();}catch(e){S.toast('沒有改成功，請再試一次');}}
const ACT={
  filter:()=>view(filterSheet),days:v=>{F.d=+v;if(!F.d)hour=0;apply();},fx:(v,b)=>{flip(b.dataset.k,v);apply();},fkind:v=>{flip('kind',v);apply();},kind:v=>{flip('kind',v);apply();},drop:(v,b)=>{flip(b.dataset.k,v);apply();},
  clear:()=>{Object.keys(DIM).concat('kind').forEach(k=>{F[k]=[];});apply();},done:()=>S.close(),share:()=>S.copy(location.origin+location.pathname+link()),only:(v,b)=>{F[b.dataset.k]=[v];S.close(()=>{apply(false).then(()=>root.scrollIntoView());});},
  jump:v=>{const e=document.getElementById('sx-'+v);if(e)e.scrollIntoView({behavior:S.still()?'auto':'smooth'});},metric:v=>{metric=v;draw(true);},hour:v=>{hour=+v;draw(true);},nt:v=>{nt=v;more.spot=0;draw(true);},ns:v=>{ns=v;draw(true);},dt:v=>{dt=v;more.dt=0;const e=root.querySelector('.sx-seg.scroll'),x=e?e.scrollLeft:0;draw(true);const f=root.querySelector('.sx-seg.scroll');if(f)f.scrollLeft=x;},more:v=>{more[v]=1;draw(true);},whomore:()=>{more.who=(more.who||8)+20;draw(true);},
  node:v=>{if(v[0]==='-'||v.indexOf('src:')===0)return;view(b=>nodeSheet(v,b));},dim:(v,b)=>{const k=b.dataset.k;view(x=>dimSheet(k,v,x));},who:v=>{if(v)view(b=>whoSheet(v,b));},goto:v=>S.goto(+v),
  tier:(v,b)=>{const t=+b.dataset.t;root.querySelectorAll('#sx-flow path[data-e]').forEach(p=>{p.style.opacity=p.dataset.e.split(' ').indexOf(t+':'+v)>=0?1:.18;});if(v==='-etc'||v==='-end'||v==='-map')return S.toast(name(v)+'：'+b.dataset.n+' 次來訪');setTimeout(()=>t?ACT.node(v):view(x=>dimSheet('src',v,x)),S.still()?0:220);},
  world:()=>{wz=null;drawWorld(cur());},heat:()=>S.close(heat),mk:v=>S.copy(location.origin+location.pathname+'?src='+v),mkown:()=>view(b=>{const e=S.sheet('這條連結叫什麼','<p style="margin:0 0 10px;color:var(--muted)">例如 reels、朋友群、名片。統計裡會用這個名字分開算。</p><form><input class="sx-in" name="n" maxlength="30" autocomplete="off" autocapitalize="off" aria-label="連結名稱" placeholder="名稱"><button type="submit" class="sx-btn pri" style="width:100%;margin-top:10px">複製連結</button></form>',{back:b});const f=e.querySelector('form');setTimeout(()=>f.n.focus(),260);f.onsubmit=x=>{x.preventDefault();const n=f.n.value.trim().toLowerCase().replace(/\s+/g,'-');if(n){S.copy(location.origin+location.pathname+'?src='+encodeURIComponent(n));S.close();}};}),
  ty:v=>{const i=LG.type.indexOf(v);if(i<0)LG.type.push(v);else LG.type.splice(i,1);getLog();},logmore:()=>{LG.show+=40;if(LG.rows.length<LG.show&&!LG.end)getLog(1);else drawLog();},logre:()=>getLog(),exp:v=>exp(v).catch(()=>S.toast('匯出失敗，請再試一次')),reload:async()=>{loaded=0;await apply();S.toast('已更新');},
  play:v=>{const s=whoSheet.last[+v];S.close(()=>play(s));},replay:()=>play(play.s),stop:stop,own:(v,b)=>own({vid:v,on:b.dataset.on==='1'},b.dataset.on==='1'?'已標成你自己，不再計入':'已重新計入'),mesid:v=>own({sids:v.split(',')},'已排除'),
  me:v=>{const t=twins();if(t&&t[0]===v)own({sids:t[1].map(r=>r.id)},'已排除 '+t[1].length+' 次');},notme:v=>{S.put('afg.notme',(S.get('afg.notme')||[]).concat(v));draw(true);},out:()=>{S.live=null;S.signout();},pub:()=>S.look(),
  table:()=>{const P=points(cur()).filter(p=>p.v!=null||p.p!=null).reverse();view(b=>S.sheet(KN[metric],'<table class="sx-tb"><thead><tr><th>時間</th><th>'+KN[metric]+'</th><th>上一期</th></tr></thead><tbody>'+P.map(p=>'<tr><th>'+p.full+'</th><td>'+FMT[metric](p.v)+'</td><td>'+FMT[metric](p.p)+'</td></tr>').join('')+'</tbody></table>',{back:b}));}
};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.sx [data-a]');if(!b||!S.live)return;const f=ACT[b.getAttribute('data-a')];if(f)f(b.getAttribute('data-v')||'',b);});
document.addEventListener('toggle',e=>{const f=e.target.dataset&&e.target.dataset.f;if(f)more['f'+f]=e.target.open;},true);
let sp=0;addEventListener('scroll',()=>{if(sp||!S.live)return;sp=requestAnimationFrame(()=>{sp=0;const n=root.querySelector('.sx-jump');if(!n)return;let c='sum';PARTS.forEach(p=>{const e=document.getElementById('sx-'+p[0]);if(e&&e.getBoundingClientRect().top<150)c=p[0];});if(n.dataset.c===c)return;n.dataset.c=c;n.querySelectorAll('button').forEach(b=>{const on=b.dataset.v===c;b.setAttribute('aria-current',on);if(on)n.scrollLeft=b.offsetLeft-n.offsetLeft-n.clientWidth/2+b.offsetWidth/2;});});},{passive:true});
let ty=0;document.addEventListener('input',e=>{if(e.target.id!=='sx-q')return;clearTimeout(ty);ty=setTimeout(()=>{LG.q=e.target.value.trim();getLog();},350);});
S.owner=async box=>{
  root=box;readHash();S.live=()=>{if(rows.length)draw(true);};S.onclose=save;                  // 關掉明細會退回上一筆瀏覽紀錄，網址要補回目前的篩選
 root.innerHTML=S.skel();
  try{await load(F.d?Math.max(60,F.d*2):400);}catch(e){return fail(e);}
  draw(false);S.land1();S.count(root);getLog();errors();poll();clearInterval(S.owner.t);S.owner.t=setInterval(poll,15e3);
};
})();
