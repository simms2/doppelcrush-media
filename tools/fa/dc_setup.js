// DoppelCrush celebrity-couple scorer (runs in the browser on commons.wikimedia.org)
(async () => {
const B = window.FA_BASE;
if (!window.faceapi) {
  await new Promise((res, rej) => { const s = document.createElement('script'); s.src = B + 'face-api.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
await faceapi.nets.tinyFaceDetector.loadFromUri(B + 'models');
await faceapi.nets.faceLandmark68Net.loadFromUri(B + 'models');
await faceapi.nets.faceRecognitionNet.loadFromUri(B + 'models');
window.opts = new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 });
window.LIC_OK = l => { if (!l) return false; l = l.toLowerCase(); if (/nc|nd/.test(l.replace(/cc0/, ''))) return false; return /^cc by|^cc0|public domain|^pd/.test(l); };
window.strip = s => (s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
window.cos = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / Math.sqrt(x * y); };
window.map = m => Math.round(Math.max(0, Math.min(100, (m - 0.70) / (0.92 - 0.70) * 100)));
const wsrc = URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)'], { type: 'text/javascript' }));
window.SW = new Worker(wsrc); window.SWP = {}; window.sid = 0; SW.onmessage = e => { SWP[e.data] && SWP[e.data](); delete SWP[e.data]; };
window.wsleep = ms => new Promise(r => { const id = ++window.sid; SWP[id] = r; SW.postMessage({ id, ms }); });

window.idb = await new Promise((res, rej) => { const r = indexedDB.open('dc', 1); r.onupgradeneeded = () => { r.result.createObjectStore('p'); r.result.createObjectStore('meta'); }; r.onsuccess = () => res(r.result); r.onerror = rej; });
window.iput = (st, k, v) => new Promise((res, rej) => { const t = idb.transaction(st, 'readwrite'); t.objectStore(st).put(v, k); t.oncomplete = res; t.onerror = rej; });
window.iall = st => new Promise((res, rej) => { const t = idb.transaction(st); const s = t.objectStore(st); const out = {}; const c = s.openCursor(); c.onsuccess = () => { const cu = c.result; if (cu) { out[cu.key] = cu.value; cu.continue(); } else res(out); }; c.onerror = rej; });
window.DBX = await iall('p');
const meta = await iall('meta'); window.CPM = meta.CPM || {}; window.ORR = meta.ORR || {};
window.CP = Object.values(CPM).sort((x, y) => y.fame - x.fame);

window.catFiles = async (cat) => {
  const base = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*';
  const J = async u => { const r = await fetch(u); const t = await r.text(); if (t[0] !== '{') throw new Error('RL ' + t.slice(0, 30)); return JSON.parse(t); };
  const subsOf = async c => ((await J(base + '&list=categorymembers&cmtype=subcat&cmlimit=100&cmtitle=' + encodeURIComponent('Category:' + c))).query?.categorymembers || []).map(x => x.title.replace(/^Category:/, ''));
  const bad = /film|signature|famil|award|house|album|song|tour|works|book|role|character|portrait|paint|drawing|statue|wax|tattoo|logo|car\b|grave|team|band|video|audio|art |caricature|with |and /i;
  let l1 = (await subsOf(cat)).filter(s => !bad.test(s));
  const byYear = l1.filter(s => /by year|by date|photographs|people|in events|at events/i.test(s));
  let l2 = []; for (const b of byYear.slice(0, 2)) l2.push(...(await subsOf(b)).filter(s => !bad.test(s)));
  let all = [...l1.filter(s => !byYear.includes(s)), ...l2];
  const yr = s => { const m = s.match(/(19|20)\d\d/g); return m ? +m[m.length - 1] : 0; };
  all.sort((a, b) => yr(b) - yr(a)); all = all.slice(0, 7);
  const out = [];
  await Promise.all([cat, ...all].map(async c => { const j = await J(base + '&generator=categorymembers&gcmtype=file&gcmlimit=40&gcmtitle=' + encodeURIComponent('Category:' + c) + '&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=520'); for (const p of Object.values(j.query?.pages || {})) out.push(p); }));
  return out;
};

window.pc2 = async (name, cat, force) => {
  if (DBX[name] && !force) return;
  const pages = await catFiles(cat); const seen = new Set(); const last = name.split(' ').slice(-1)[0].toLowerCase();
  const cands = [];
  for (const p of pages) {
    if (seen.has(p.title)) continue; seen.add(p.title);
    const t = p.title.toLowerCase(); const ii = (p.imageinfo || [])[0]; if (!ii) continue;
    if (/ and | & |with|family|wedding|kids|children|\bvs\b|signature|logo|poster|\.svg|\.pdf|\.webm|\.ogv|\.gif|\.tif|grave|house/.test(t)) continue;
    const m = ii.extmetadata || {}; const lic = (m.LicenseShortName || {}).value; if (!LIC_OK(lic)) continue; if ((ii.width || 0) < 500) continue;
    const c = { title: p.title, url: ii.thumburl || ii.url, lic, artist: strip((m.Artist || {}).value).slice(0, 60), date: strip((m.DateTimeOriginal || {}).value).slice(0, 10) };
    c.pr = (t.includes('crop') ? 2 : 0) + (t.includes(last) ? 1.5 : 0) + ((c.date || '') > '2015' ? 1 : 0); cands.push(c);
  }
  cands.sort((a, b) => b.pr - a.pr || (b.date || '').localeCompare(a.date || ''));
  const good = [];
  await Promise.all(cands.slice(0, 20).map(async c => {
    try {
      const img = await faceapi.fetchImage(c.url);
      const all = await faceapi.detectAllFaces(img, opts); if (all.filter(d => d.score >= 0.5).length !== 1) return;
      const d = await faceapi.detectSingleFace(img, opts).withFaceLandmarks().withFaceDescriptor();
      if (!d || d.detection.box.width < 90) return;
      c.q = d.detection.score * Math.min(1, d.detection.box.width / 220);
      c.e = Array.from(d.descriptor, v => Math.round(v * 1e4) / 1e4);
      const b = d.detection.box; c.box = { x: b.x, y: b.y, w: b.width, h: b.height }; delete c.pr; good.push(c);
    } catch (e) {}
  }));
  good.sort((a, b) => b.q - a.q); DBX[name] = { cat, n: cands.length, ph: good.slice(0, 5) }; await iput('p', name, DBX[name]);
};

window.WDQ3 = async (occ, minA, minB, prop = 'P26') => {
  const q = `SELECT DISTINCT ?a ?aL ?b ?bL ?ca ?cb ?sa ?sb WHERE {
 ${occ ? `?a wdt:P106 wd:${occ} .` : ''}
 ?a p:${prop} ?st . ?st ps:${prop} ?b .
 ?a wikibase:sitelinks ?sa . FILTER(?sa >= ${minA})
 FILTER NOT EXISTS {?st pq:P582 []} FILTER NOT EXISTS {?st pq:P1534 []}
 FILTER NOT EXISTS {?a wdt:P570 []}
 ?b wikibase:sitelinks ?sb . FILTER(?sb >= ${minB})
 FILTER NOT EXISTS {?b wdt:P570 []}
 ?a wdt:P569 ?da . FILTER(YEAR(?da) >= 1940)
 ?a wdt:P373 ?ca . ?b wdt:P373 ?cb .
 ?a rdfs:label ?aL FILTER(LANG(?aL)='en') ?b rdfs:label ?bL FILTER(LANG(?bL)='en')
}`;
  const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q)); if (!r.ok) throw new Error(r.status);
  return (await r.json()).results.bindings.map(x => ({ a: x.aL.value, b: x.bL.value, ca: x.ca.value, cb: x.cb.value, sa: +x.sa.value, sb: +x.sb.value }));
};
window.OCC = { Q33999: 'actor', Q10800557: 'film actor', Q10798782: 'tv actor', Q177220: 'singer', Q4610556: 'model', Q937857: 'footballer', Q947873: 'TV presenter', Q2252262: 'rapper', Q2526255: 'film director', Q639669: 'musician', Q245068: 'comedian', Q3665646: 'basketball', Q10833314: 'tennis', Q753110: 'songwriter', Q3282637: 'film producer', Q578109: 'tv producer', Q1930187: 'journalist', Q36180: 'writer', Q17125263: 'youtuber', Q2066131: 'athlete', Q10841764: 'racing driver', Q11513337: 'athletics', Q12299841: 'cricketer', Q19204627: 'nfl', Q82955: 'politician', Q183945: 'record producer', Q130857: 'DJ', Q11774891: 'ice hockey', Q11338576: 'boxer', Q14089670: 'rugby' };
window.addRows = (rows, src) => { for (const r of rows) { if (r.a === r.b) continue; const k = [r.a, r.b].sort().join('|'); if (!CPM[k]) CPM[k] = { ...r, src, fame: Math.min(r.sa, r.sb) }; } window.CP = Object.values(CPM).sort((x, y) => y.fame - x.fame); };
window.fetchCouples = async () => {
  const jobs = [['partner', () => WDQ3(null, 20, 8, 'P451')], ...Object.keys(OCC).map(o => [OCC[o], () => WDQ3(o, 15, 8)])];
  for (const [nm, f] of jobs) {
    if (typeof ORR[nm] === 'number') continue;
    ORR[nm] = 'running';
    for (let t = 0; t < 3; t++) { try { const r = await f(); ORR[nm] = r.length; addRows(r, nm); await iput('meta', 'CPM', CPM); await iput('meta', 'ORR', ORR); break; } catch (e) { ORR[nm] = 'ERR ' + e; await wsleep(8000); } }
  }
};

window.INFL = new Set(); window.RUN = { done: 0, rl: 0, stop: false, t0: Date.now(), last: '', gap: 300, minFame: 15 };
window.nextP = () => { for (const c of CP) { if (c.fame < RUN.minFame) break; for (const [n, cat] of [[c.a, c.ca], [c.b, c.cb]]) if (!DBX[n] && !INFL.has(n)) { INFL.add(n); return [n, cat]; } } return null; };
window.W = async () => { while (!RUN.stop) { const it = nextP(); if (!it) { await wsleep(5000); continue; } const [n, c] = it; try { await pc2(n, c); RUN.done++; RUN.last = n; INFL.delete(n); await wsleep(RUN.gap); } catch (e) { INFL.delete(n); if (/RL|Failed to fetch|JSON/.test(String(e))) { RUN.rl++; await wsleep(30000); } else { DBX[n] = { cat: c, n: 0, ph: [], err: String(e).slice(0, 80) }; } } } };
window.scoreAll = (k = 4) => { const out = []; for (const c of CP) { const A = DBX[c.a], B2 = DBX[c.b]; if (!A || !B2 || !A.ph?.length || !B2.ph?.length) continue; const a = A.ph.slice(0, k), b = B2.ph.slice(0, k); let s = 0, n = 0; for (const x of a) for (const y of b) { s += cos(x.e, y.e); n++; } out.push({ ...c, score: map(s / n), na: a.length, nb: b.length }); } return out.sort((x, y) => y.score - x.score); };
window.DC_READY = true;
})();
