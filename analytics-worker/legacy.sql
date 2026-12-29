-- 舊統計（legacy 表的原始紀錄）→ v=1 的來訪。每句都能重跑，不會重複。
-- 舊後端把同一次來訪記兩筆：打開一筆（dwell=0）、離開又一筆（dwell>0）。這裡把離開那筆併回它打開的那筆；
-- 找不到打開紀錄的離開紀錄自成一次來訪。沒有收過的欄位一律留 NULL。

-- 1. 來訪
WITH v AS (SELECT id, json_extract(raw,'$.t') t, COALESCE(json_extract(raw,'$.dwell'),0) d, json_extract(raw,'$.visitor') who, json_extract(raw,'$.device') dev, COALESCE(json_extract(raw,'$.screen'),'') scr, raw
             FROM legacy WHERE COALESCE(json_extract(raw,'$.kind'),'view')<>'click'),
 m AS (SELECT l.id lid, l.d, (SELECT o.id FROM v o WHERE o.d=0 AND o.who=l.who AND o.dev=l.dev AND o.scr=l.scr AND abs(o.t-(l.t-l.d*1000))<10000 ORDER BY abs(o.t-(l.t-l.d*1000)) LIMIT 1) oid FROM v l WHERE l.d>0),
 s AS (SELECT o.id, o.t t0, (SELECT max(d) FROM m WHERE m.oid=o.id) d, o.raw FROM v o WHERE o.d=0
       UNION ALL SELECT l.id, l.t-l.d*1000, l.d, l.raw FROM v l JOIN m ON m.lid=l.id WHERE m.oid IS NULL),
 geo(city,lat,lon) AS (VALUES('Dushanbe',38.6,68.8),('Boardman',45.8,-119.7),('Mazār-e Sharīf',36.7,67.1),('Kabul',34.5,69.2),('Jalālābād',34.4,70.4),('Nantou',23.9,120.7),('Banqiao',25.0,121.5),('Taipei',25.0,121.5),('Zhubei',24.8,121.0),('Tainan',23.0,120.2),('Tours',47.4,0.7),('Flower Mound',33.0,-97.1),('DeKalb',41.9,-88.8),('Gallatin',36.4,-86.4),('Morgan Hill',37.1,-121.7),('Marietta',34.0,-84.5),('Columbus',40.0,-83.0),('Littleton',39.6,-105.0))
INSERT OR IGNORE INTO sessions(id,vid,v,t0,t1,ms,src,ref,cc,city,lat,lon,ip,asn,org,dev,model,os,br,app,lang,tz,d,kind,dc)
SELECT substr(s.id,-36), 'x'||json_extract(raw,'$.visitor'), 1, s.t0, s.t0+COALESCE(s.d,0)*1000, s.d*1000,
  CASE WHEN json_extract(raw,'$.src')='direct' AND json_extract(raw,'$.device') LIKE '%IG%' THEN 'instagram' ELSE json_extract(raw,'$.src') END,
  NULLIF(json_extract(raw,'$.ref'),''), NULLIF(json_extract(raw,'$.country'),''), NULLIF(json_extract(raw,'$.city'),''), geo.lat, geo.lon,
  COALESCE(NULLIF(json_extract(raw,'$.ip'),''),json_extract(raw,'$.ipMasked')), json_extract(raw,'$.asn'), NULLIF(json_extract(raw,'$.isp'),''),
  CASE WHEN json_extract(raw,'$.device') LIKE 'iP%' THEN 'ios' WHEN json_extract(raw,'$.device') LIKE 'Android%' THEN 'android' WHEN json_extract(raw,'$.device') LIKE '桌面%' THEN 'desktop' END, NULL,
  CASE WHEN json_extract(raw,'$.device') LIKE 'iP%' THEN 'iOS' WHEN json_extract(raw,'$.device') LIKE 'Android%' THEN 'Android' END,
  CASE WHEN json_extract(raw,'$.device') LIKE '%IG%' THEN 'Instagram 內建瀏覽器' END, CASE WHEN json_extract(raw,'$.device') LIKE '%IG%' THEN 'Instagram' END,
  NULLIF(json_extract(raw,'$.lang'),''), NULLIF(json_extract(raw,'$.tz'),''),
  CASE WHEN instr(json_extract(raw,'$.screen'),'x')>0 THEN json_object('sw',CAST(substr(json_extract(raw,'$.screen'),1,instr(json_extract(raw,'$.screen'),'x')-1) AS INT),'sh',CAST(substr(json_extract(raw,'$.screen'),instr(json_extract(raw,'$.screen'),'x')+1) AS INT)) END,
  CASE WHEN json_extract(raw,'$.path')='/x' OR json_extract(raw,'$.ref') LIKE '%example.com%' OR json_extract(raw,'$.isp') LIKE '%Anthropic%' THEN 'test' ELSE 'visitor' END,
  COALESCE(json_extract(raw,'$.vpnLikely'),0)
FROM s LEFT JOIN geo ON geo.city=json_extract(raw,'$.city');

-- 2. 點擊掛回當時那次來訪（同一個訪客、在他打開之後、兩小時內最近的一次），名稱換成新的節點代號
WITH n(k,node) AS (VALUES('spot:Kabul','map:kabul'),('spot:謝瓦基佛塔','sight:shewaki-stupa'),('spot:地雷博物館','sight:mine-museum'),('spot:坦克墳場','sight:tank-graveyard'),('spot:Bamiyan 大佛龕','sight:bamiyan-buddhas'),('spot:Walid','hotel:walid'),('spot:巴布爾花園','sight:babur-gardens'),('spot:納迪爾沙陵','sight:nadir-shah-tomb'),('spot:Sardar 佛寺','sight:tepe-sardar'),('spot:槍市','sight:gun-market'),('spot:帖木兒沙陵','sight:timur-shah-tomb'),('spot:游泳池山','sight:swimming-pool-hill'),('spot:蘇聯糧倉','sight:soviet-silo'),('spot:蘇聯馬賽克','sight:soviet-mosaic'),
  ('mode:permit','layer:permit'),('mode:sight','layer:sight'),('mode:trans','layer:trans'),('mode:hotel','layer:hotel'),
  ('ethnic:哈扎拉','ethnic:hazara'),('ethnic:ہزارہ','ethnic:hazara'),('ethnic:烏茲別克','ethnic:uzbek'),('ethnic:ازبک','ethnic:uzbek'),('ethnic:塔吉克','ethnic:tajik'),('ethnic:تاجک','ethnic:tajik'),('ethnic:土庫曼','ethnic:turkmen'),('ethnic:ترکمان','ethnic:turkmen'),('ethnic:普什圖','ethnic:pashtun'),
  ('accordion:阿富汗民族','sec:ethnic'),('accordion:Ethnic groups of Afghanistan','sec:ethnic'),('accordion:افغانستان کے نسلی گروہ','sec:ethnic'),('accordion:訪問統計','sec:stats'),('accordion:Permit 清單','sec:permit'),('accordion:喀布爾領錢／換匯','sec:money'),('accordion:過境步驟手冊','sec:border'),('accordion:سرحد عبور کرنے کی مرحلہ وار رہنمائی','sec:border'),('accordion:緊急聯絡','sec:sos')),
 c AS (SELECT id, json_extract(raw,'$.t') t, 'x'||json_extract(raw,'$.visitor') vid, json_extract(raw,'$.action')||':'||json_extract(raw,'$.label') k, json_extract(raw,'$.label') label FROM legacy WHERE json_extract(raw,'$.kind')='click'),
 h AS (SELECT c.*, (SELECT s.id FROM sessions s WHERE s.vid=c.vid AND s.v=1 AND s.t0<=c.t+3000 AND c.t-s.t0<7200000 ORDER BY s.t0 DESC LIMIT 1) sid FROM c)
INSERT OR IGNORE INTO events(sid,seq,ts,type,node,prev,ms,val)
SELECT sid, row_number() OVER (PARTITION BY sid ORDER BY t,id), t, 'node_click', n.node, NULL, NULL, CASE WHEN n.node IS NULL THEN label END FROM h LEFT JOIN n ON n.k=h.k WHERE sid IS NOT NULL;

-- 3. 把點擊排成路徑（只有順序，沒有停留，停留一律 NULL）。頁面區塊點第二下是收起來，不算一站
UPDATE sessions SET path=(SELECT json_group_array(json_array(node,NULL)) FROM (SELECT node,seq FROM (SELECT node,seq,row_number() OVER (PARTITION BY node ORDER BY seq) k FROM events e WHERE e.sid=sessions.id AND e.node IS NOT NULL) WHERE node NOT LIKE 'sec:%' OR k%2=1 ORDER BY seq))
 WHERE v=1 AND EXISTS(SELECT 1 FROM events e WHERE e.sid=sessions.id AND e.node IS NOT NULL);

-- 4. 每次來訪的點擊數，和訪客表
UPDATE sessions SET ev=(SELECT count(*) FROM events e WHERE e.sid=sessions.id) WHERE v=1;
INSERT OR IGNORE INTO visitors(id,first_at,last_at,visits,kind) SELECT vid, min(t0), max(t1), count(*), CASE WHEN min(kind)='test' AND max(kind)='test' THEN 'test' ELSE 'visitor' END FROM sessions WHERE v=1 GROUP BY vid;
