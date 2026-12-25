/* 일셈 — 언어 바꾸기. 주소는 그대로 두고 화면의 글만 바꾼다(같은 내용의 쪽을 언어 수만큼 늘리지 않는다).
 * 사전 lang/<코드>.json = { "한국어 문장": "번역" }. 숫자는 {0}{1}, 원 금액은 ₩{0} 으로 바꿔 찾으므로 계산 결과처럼 매번 달라지는 글도 번역된다.
 * 문장 안의 굵은 글씨·링크는 <0>…</0> 로 표시해 어순이 달라져도 제자리를 찾는다. 사용자가 쓴 글(translate="no")은 건드리지 않는다 */
(() => {
  const W = window, D = document, R = D.documentElement, get = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const LIST = [['ko', '한국어'], ['en', 'English'], ['zh', '简体中文'], ['ja', '日本語'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pt', 'Português'], ['vi', 'Tiếng Việt'], ['id', 'Bahasa Indonesia']];
  const code = R.dataset.lang && LIST.some((l) => l[0] === R.dataset.lang) ? R.dataset.lang : 'ko', KO = /[가-힣ㄱ-ㅎ]/, miss = new Set(), rev = new Map(), src = D.currentScript;
  let dict = null, words = null;
  const n0 = (v) => +v.replace(/,/g, ''), U = { 억: 1e8, 천만: 1e7, 백만: 1e6, 십만: 1e5, 만: 1e4, 천: 1e3 }, fmt = (v) => (+v.toFixed(4)).toLocaleString('en-US', { maximumFractionDigits: 4 });
  const NUM = /((?:\d[\d,]*(?:\.\d+)?(?:억|천만|백만|십만|만|천)(?![가-힣]{2,}원)\s?)+)(\d[\d,]*(?![\d.%]|\s?[가-힣%]))?(\s?원(?![가-힣]?(?:금|리|칙|래|천|문|본|격|인|형|통|룸)))?|(\d[\d,]*(?:\.\d+)?)(원(?!금|리|칙|래|천|문|본|격|인|형|통|룸))?/g;
  /** 글 → [열쇠, 숫자들] */
  const tok = (s) => { const a = []; return [s.replace(/\s+/g, ' ').trim().replace(NUM, (m, big, rest, won, n, won2, at, all) => {
    if (/[<\/{]$/.test(all.slice(0, at)) && /^[>\/]/.test(all.slice(at + m.length))) return m; /* <0> 같은 자리표시 */
    if (big) { let v = 0; for (const x of big.matchAll(/(\d[\d,]*(?:\.\d+)?)(억|천만|백만|십만|만|천)/g)) v += n0(x[1]) * U[x[2]]; if (rest) v += n0(rest); a.push(fmt(v)); return (won ? '₩' : '') + `{${a.length - 1}}` + (/\s$/.test(m) ? ' ' : ''); }
    a.push(n); return (won2 ? '₩' : '') + `{${a.length - 1}}`; }), a]; };
  const fill = (t, a) => t.replace(/\{(\d+):([^|}]*)\|([^}]*)\}/g, (_, i, one, many) => (a[i] === '1' ? one : many)).replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : a[i]));
  const look = (s) => { const [k, a] = tok(s); if (!KO.test(k)) return fill(k, a); const v = dict[k]; return v === undefined ? null : fill(v, a); };
  /** 글 한 토막. 통째로 없으면 구분 기호로 나눠 본다 */
  const t = (s) => { if (!dict || typeof s !== 'string' || !KO.test(s)) return s; const pre = s.match(/^\s*/)[0], post = s.match(/\s*$/)[0], b = s.trim(); let v = look(b); if (v === null) { const p = b.split(/( [·→/|=] |: |, |\n| \(|\)$)/); if (p.length > 1) { const q = p.map((x, i) => (i % 2 || !KO.test(x) ? x : look(x))); if (q.every((x) => x !== null) || (/ · /.test(b) && q.some((x, i) => !(i % 2) && x !== null && x !== p[i]))) v = q.map((x, i) => (x === null ? p[i] : x)).join(''); } } if (v === null) { miss.add(tok(b)[0]); return s; } return pre + v + post; };

  const INL = /^(A|B|STRONG|EM|SPAN|SMALL|I|SUP|SUB|MARK|U|CODE|KBD|BR|ABBR|TIME|OUTPUT|LABEL|SVG|CANVAS|IMG|INPUT|BUTTON|SELECT)$/i, OPQ = /^(BR|SVG|CANVAS|IMG|INPUT|BUTTON|SELECT|OUTPUT)$/i, SKIP = 'script,style,template,textarea,[translate="no"],noscript', ATT = ['placeholder', 'aria-label', 'title', 'alt', 'data-label', 'aria-valuetext', 'aria-roledescription', 'label'];
  const own = (e) => { for (const n of e.childNodes) if (n.nodeType === 3 && KO.test(n.data)) return true; return false; };
  const unit = (e) => { if (!own(e)) return false; let any = false; for (const c of e.children) { any = true; if (!INL.test(c.tagName) || c.matches(SKIP)) return false; if (!OPQ.test(c.tagName)) for (const g of c.getElementsByTagName('*')) if (!INL.test(g.tagName) || g.matches(SKIP)) return false; } return any; };
  const ser = (e) => { let o = '', i = 0; for (const n of e.childNodes) { if (n.nodeType === 3) o += n.data; else if (n.nodeType === 1) { o += OPQ.test(n.tagName) || !n.textContent.trim() ? `<${i}/>` : `<${i}>${ser(n)}</${i}>`; i++; } } return o; };
  const put = (e, s) => { const kids = [...e.children], out = []; let i = 0; const RX = /<(\d+)\/>|<(\d+)>/g; let m; while ((m = RX.exec(s))) { if (m.index > i) out.push(s.slice(i, m.index)); const k = m[1] || m[2]; if (m[1]) { if (kids[k]) out.push(kids[k]); i = RX.lastIndex; } else { const end = `</${k}>`; let d = 1, p = RX.lastIndex; while (d) { const a = s.indexOf(end, p), b = s.indexOf(`<${k}>`, p); if (a < 0) { p = s.length + end.length; break; } if (b >= 0 && b < a) { d++; p = b + 3; } else { d--; p = a + end.length; } } if (kids[k]) { put(kids[k], s.slice(RX.lastIndex, p - end.length)); out.push(kids[k]); } i = RX.lastIndex = p; } } if (i < s.length) out.push(s.slice(i)); e.replaceChildren(...out); };
  const attrs = (e) => { for (const a of ATT) { const v = e.getAttribute(a); if (v && KO.test(v)) { const n = t(v); if (n !== v) e.setAttribute(a, n); } } };
  const walk = (e) => { if (e.nodeType === 3) { if (KO.test(e.data) && e.parentElement && !e.parentElement.closest(SKIP)) { const n = t(e.data); if (n !== e.data) e.data = n; } return; } if (e.nodeType !== 1 || e.matches(SKIP)) return; attrs(e); if (!KO.test(e.textContent) && !e.querySelector(ATT.map((a) => `[${a}]`).join())) return;
    if (e.dataset.tr) { const v = dict['@' + e.dataset.tr]; if (v !== undefined) { if (e.textContent !== v) e.textContent = v; return; } }
    if (unit(e)) { const s = ser(e), v = look(s); if (v !== null) { put(e, v); for (const c of e.querySelectorAll('*')) { attrs(c); if (OPQ.test(c.tagName)) walk(c); } return; } miss.add(tok(s)[0]); if (W.__trx) return; }
    for (const c of [...e.childNodes]) walk(c); };
  const head = () => { const h = D.title; D.title = t(h.replace(/ \| 일셈$/, '')) + (/ \| 일셈$/.test(h) ? ' | ' + (dict['일셈'] || 'Ilsem') : ''); };
  const start = () => { if (W.CalcAsk) { const f = CalcAsk.ask; CalcAsk.ask = (q, n) => f(toKo(q), n); } if (W.CalcSearch && !W.__trx) { const f = CalcSearch.search, N = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); CalcSearch.search = (I, q) => { const k = N(q).trim(); if (!k || KO.test(q)) return f(I, q); const w = k.split(/\s+/), h = I.map((x) => { const n = N(t(x.n)), l = N(t(x.l)); return [x, n.startsWith(k) ? 3 : w.every((v) => n.includes(v)) ? 2 : w.every((v) => (n + ' ' + l).includes(v)) ? 1 : 0]; }).filter((v) => v[1]).sort((a, b) => b[1] - a[1]).map((v) => v[0]); return h.length ? { hits: h, fuzzy: false, via: '' } : f(I, toKo(q)); }; } walk(D.body); head(); const o = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATT }; new MutationObserver((l) => { const S = new Set(); for (const m of l) { if (m.type === 'attributes') attrs(m.target); else if (m.type === 'characterData') S.add(m.target); else if (m.addedNodes.length) S.add(m.target); } for (const n of S) if (n.isConnected && !(n.parentElement && [...S].some((q) => q !== n && q.nodeType === 1 && q.contains(n)))) { const p = n.nodeType === 1 ? n : n.parentElement; if (!p || p.closest(SKIP)) continue; walk(n); } }).observe(D.body, o);
    const P = CanvasRenderingContext2D.prototype; for (const k of ['fillText', 'strokeText', 'measureText']) { const f = P[k]; P[k] = function (s, ...a) { return f.call(this, t(String(s)), ...a); }; } };
  const free = () => { R.classList.remove('tr'); dispatchEvent(new Event('ac-lang')); };

  /* 한 줄 계산: 다른 언어로 물어도 한국어 열쇠말로 바꿔 같은 규칙으로 계산한다. 사전의 "$ask" = [["300 million 같은 말의 정규식", "한국어"], …] */
  const toKo = (s) => { if (!dict || KO.test(s)) return s; if (rev.has(s)) return rev.get(s); let q = ' ' + s.toLowerCase().replace(/₩\s*([\d,.]+)/g, '$1원') + ' '; for (const [a, b] of words) q = q.replace(a, b); return q.replace(/\s+/g, ' ').trim(); };
  const show = (s) => { const v = t(s); if (v !== s) rev.set(v, s); return v; };

  const flag = (c) => `/assets/flags/${c}.webp`, set = (c) => { try { c === 'ko' ? localStorage.removeItem('ac-lang') : localStorage.setItem('ac-lang', c); } catch (e) { /* 저장 불가 */ } const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href !== location.href) location.replace(u); else location.reload(); };
  W.Lang = { code, LIST, t, toKo, show, flag, set, miss, tok, brand: () => (dict && dict['일셈']) || (code === 'ko' ? '일셈' : 'Ilsem') };
  const box = D.getElementById('langs'); if (box) { box.innerHTML = LIST.map(([c, n]) => `<button type="button" role="radio" lang="${c === 'zh' ? 'zh-Hans' : c}" aria-checked="${c === code}" data-l="${c}"><img src="${flag(c)}" alt="" width="40" height="30" loading="lazy"><span>${n}</span></button>`).join(''); box.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b && b.dataset.l !== code) set(b.dataset.l); }); }
  D.querySelectorAll('[data-lang-now]').forEach((i) => { i.src = flag(code); });
  const LD = D.getElementById('lang'); if (LD) { D.querySelectorAll('[data-lang-open]').forEach((b) => b.addEventListener('click', () => LD.showModal())); LD.addEventListener('click', (e) => { if (e.target === LD || e.target.closest('[data-close-lang]')) LD.close(); }); }
  if (W.__trx) { dict = {}; words = []; start(); return; }
  if (code === 'ko') return;
  if (/[?&]lang=/.test(location.search) && get('ac-lang') !== code) { try { localStorage.setItem('ac-lang', code); } catch (e) { /* 저장 불가 */ } }
  R.lang = code === 'zh' ? 'zh-Hans' : code; const V = Object.fromEntries((src.dataset.v || '').split(',').map((x) => x.split(':'))), g = /^\/(guide|loan-)/.test(location.pathname), one = (n) => fetch(`/assets/lang/${n}.json?v=${V[n]}`).then((r) => { if (!r.ok) throw r.status; return r.json(); });
  Promise.all([one(code), g ? one(code + '-g').catch(() => ({})) : {}]).then(([a, b]) => { dict = { ...a, ...b }; words = (a.$ask || []).map(([x, y]) => [new RegExp(x, 'gi'), y]); start(); free(); }).catch(() => free());
})();
