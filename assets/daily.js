/* 매일 계산기: 애플 기본 계산기 구조의 키패드, 생활 계산 8가지, 기록. 답은 = · 입력을 마쳤을 때만 낸다 */
((root) => {
  const nf = (v, d = 8) => (Math.abs(v) >= 1e16 || (v && Math.abs(v) < 1e-8) ? v.toExponential(6).replace(/\.?0*e\+?/, '×10').replace(/×10(-?)(\d+)$/, (m, g, d) => '×10' + (g ? '⁻' : '') + [...d].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')) : (+v.toPrecision(14)).toLocaleString('ko-KR', { maximumFractionDigits: d })), won = (v) => nf(Math.round(v)) + '원';
  const run = (s, C = root.Calc) => { const open = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length, v = C.evaluate(s.replace(/,/g, '') + ')'.repeat(Math.max(0, open)), 'deg'); if (!Number.isFinite(v)) throw new Error('0으로 나눌 수 없어요'); return +v.toPrecision(14); };
  const U = [['py', '평 → ㎡', (v) => (v * 400) / 121, '㎡', '평'], ['m2', '㎡ → 평', (v) => (v * 121) / 400, '평', '㎡'], ['in', '인치 → cm', (v) => v * 2.54, 'cm', '인치'], ['cm', 'cm → 인치', (v) => v / 2.54, '인치', 'cm'], ['lb', '파운드 → kg', (v) => v * 0.45359237, 'kg', '파운드'], ['kg', 'kg → 파운드', (v) => v / 0.45359237, '파운드', 'kg'], ['geun', '고기 근 → g', (v) => v * 600, 'g', '근'], ['don', '금 돈 → g', (v) => v * 3.75, 'g', '돈'], ['mi', '마일 → km', (v) => v * 1.609344, 'km', '마일'], ['oz', '온스(oz) → g', (v) => v * 28.349523125, 'g', '온스'], ['f', '화씨 → 섭씨', (v) => ((v - 32) * 5) / 9, '℃', '℉'], ['c', '섭씨 → 화씨', (v) => (v * 9) / 5 + 32, '℉', '℃']];
  /* 도구: (값 읽기 함수) → [답, 설명, 기록 제목] 또는 null(아직 덜 넣음) */
  const DAY = 864e5, T = {
    split(g) { const t = g('sp-t'), n = Math.floor(g('sp-n')), u = g('sp-r'); if (!t || !n) return null; const e = Math.ceil(t / n / u - 1e-9) * u, x = e * n - t; return [won(e), x > 0.5 ? `모으면 ${won(x)} 남아요` : '딱 맞아요', `${won(t)} ÷ ${n}명`]; },
    sale(g) { const p = g('sa-p'), a = g('sa-a'), b = g('sa-b'); if (!p || a > 100 || b > 100 || (!a && !b)) return null; const r = p * (1 - a / 100) * (1 - b / 100); return [won(r), `${won(p - r)} 아껴요`, `${won(p)} ${nf(a)}%${b ? ` + ${nf(b)}%` : ''} 할인`]; },
    unit(g) { const [p1, q1, p2, q2] = ['un-p1', 'un-q1', 'un-p2', 'un-q2'].map(g); if (!p1 || !q1 || !p2 || !q2) return null; const a = p1 / q1, b = p2 / q2, lo = Math.min(a, b), hi = Math.max(a, b), k = lo < 50 ? 100 : 1; return [Math.abs(a - b) < 1e-9 ? '똑같아요' : (a < b ? '가' : '나') + ' 이득', Math.abs(a - b) < 1e-9 ? '' : `${nf((1 - lo / hi) * 100, 1)}% 싸요 (${k === 100 ? '100당' : '1당'} ${nf(lo * k, 1)}원)`, `가 ${won(p1)}/${nf(q1)}, 나 ${won(p2)}/${nf(q2)}`]; },
    pct(g) { const m = g('pc-m', 1), a = g('pc-a'), b = g('pc-b'); if (!a || (!b && m !== 'chg')) return null; if (m === 'of') return [nf((a * b) / 100, 4), `${nf(a)}의 ${nf(b)}%`, `${nf(a)}의 ${nf(b)}%`]; if (m === 'rate') return [nf((b / a) * 100, 2) + '%', `${nf(a)} 가운데 ${nf(b)}`, `${nf(b)} ÷ ${nf(a)}`]; const c = (b / a - 1) * 100; return [nf(Math.abs(c), 2) + '%', c > 0 ? '늘었어요' : c < 0 ? '줄었어요' : '그대로예요', `${nf(a)} → ${nf(b)}`]; },
    conv(g) { const u = U.find((q) => q[0] === g('cv-u', 1)), v = g('cv-v'); if (!v && !/^[fc]$/.test(u[0])) return null; const r = nf(u[2](v), 3) + u[3]; return [r, `${nf(v)}${u[4]}`, u[1] + ` ${nf(v)}`]; },
    day(g) { const a = g('dy-a', 1), b = g('dy-b', 1); if (!a || !b) return null; const n = Math.round((Date.parse(b) - Date.parse(a)) / DAY), w = Math.floor(Math.abs(n) / 7), d = Math.abs(n) % 7; return [nf(Math.abs(n)) + '일', `${n < 0 ? '전이에요, ' : ''}${w ? w + '주 ' : ''}${d || !w ? d + '일' : ''}, 첫날도 세면 ${nf(Math.abs(n) + 1)}일`, `${a} ~ ${b}`]; },
    fuel(g) { const d = g('fu-d') * g('fu-r'), e = g('fu-e'), p = g('fu-p'); if (!d || !e || !p) return null; return [won((d / e) * p), `${nf(d / e, 1)}L 써요`, `${nf(d)}km, 연비 ${nf(e, 1)}`]; },
    hour(g) { const w = g('ho-w'), h = g('ho-h'), d = g('ho-d'); if (!w || !h || !d) return null; return [won(w * h * d), `${nf(h * d, 1)}시간, 세금·주휴 빼고`, `시급 ${won(w)} × ${nf(h * d, 1)}시간`]; },
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = { run, U, T, nf }; return; }

  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], main = $('.daily'), store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('ac-' + k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('ac-' + k, JSON.stringify(v)); } catch (e) { /* 저장 불가 */ } } }, buzz = (n = 7) => { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(n); };

  /* ── 기록 ── */
  let log = store.get('day-log', []); const ESC = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), CP = '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/></svg>';
  const drawLog = () => { $('#d-log').innerHTML = log.map((l, i) => `<li><button type="button" class="go" data-i="${i}"><span>${ESC(l.n ? l.n + ', ' + l.q : l.q)}</span><b>${ESC(l.a)}</b></button><button type="button" class="cp" data-c="${i}" aria-label="${ESC(l.a)} 복사">${CP}</button></li>`).join(''); $('#d-clear').hidden = !log.length; };
  const add = (l) => { const p = log[0]; if (p && p.q === l.q && p.a === l.a) return; if (p && l.t && p.t === l.t && Date.now() - p.at < 6e4) log.shift(); log = [{ ...l, at: Date.now() }, ...log].slice(0, 100); store.set('day-log', log); drawLog(); };
  let undo = null; $('#d-clear').addEventListener('click', (e) => { if (undo) { log = undo; undo = null; e.target.textContent = '모두 지우기'; } else { undo = log; log = []; e.target.textContent = '되돌리기'; } store.set('day-log', log); drawLog(); e.target.hidden = false; clearTimeout(e.target.t); if (undo) e.target.t = setTimeout(() => { undo = null; e.target.textContent = '모두 지우기'; e.target.hidden = !log.length; }, 6000); });
  $('#d-log').addEventListener('click', async (e) => { const g = e.target.closest('.go'), c = e.target.closest('.cp'); if (c) copy(log[c.dataset.c].a); else if (g) { const l = log[g.dataset.i]; if (l.t) { for (const k in l.v) { const el = document.getElementById(k); if (el) el.value = l.v[k]; } location.hash = l.t; go(l.t); solve(); } else { expr = l.r; tail = ''; done = true; show(l.a); location.hash = 'calc'; go('calc'); } } });
  if (window.Glass) { Glass.lens($$('.dk'), { edge: 17, bend: 46, blur: 0.8 }); Glass.lens([$('#lcd')], { edge: 26, bend: 80, blur: 5 }); Glass.lens($$('.d-pick button'), { edge: 16, bend: 40, blur: 1.2 }); }
  const say = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('on'), 1800); };

  /* ── 키패드 ── */
  let expr = store.get('day-expr', ''), tail = '', fresh = false, done = false, gone = '', rep = '', asked = ''; const acB = $('#d-ac'); const next = $('#d-next'), undoB = $('#d-undo'), E = $('#d-exp'), R = $('#d-res'), pretty = (s) => s.replace(/\d+(\.\d*)?/g, (m) => { const [a, b] = m.split('.'); return a.replace(/\B(?=(\d{3})+$)/g, ',') + (b !== undefined ? '.' + b : ''); }).replace(/(^|\()−/g, '$1\u0001').replace(/([+−×÷])/g, ' $1 ').replace(/\u0001/g, '−');
  const L0 = $('#lcd'), fit = () => { const el = L0.classList.contains('ing') ? E : R; E.style.fontSize = R.style.fontSize = ''; const w = L0.clientWidth - 44; if (el.scrollWidth > w) el.style.fontSize = Math.max(el === E ? 26 : 18, (parseFloat(getComputedStyle(el).fontSize) * w) / el.scrollWidth) + 'px'; if (el === E && !tail) E.scrollLeft = E.scrollWidth; };
  const NEG = /\(−[\d.]*\)$/, TOK = /\(−[\d.]*\)%?|[\d.]+%?|[^\d.]/g;
  /* 식은 조각마다 단추: 눌러서 그 자리만 고친다. 커서 앞 = expr, 뒤 = tail */
  function draw() { const full = expr + tail, at = expr.length; let p = 0; E.replaceChildren(...(full.match(TOK) || []).map((t) => { p += t.length; const b = document.createElement('button'); b.type = 'button'; b.textContent = pretty(t).trim(); b.dataset.p = p; if (/[+−×÷]/.test(t)) b.className = 'op'; if (tail && p === at) b.classList.add('at'); b.setAttribute('aria-label', b.textContent + ' 고치기'); return b; })); const on = E.querySelector('.at'); E.scrollLeft = on ? on.offsetLeft - 60 : E.scrollWidth; }
  function show(ans, bad) {
    const ok = ans !== undefined && !bad, ing = ans === undefined && !!(expr + tail); if (ok) E.textContent = asked; else draw();
    L0.classList.toggle('ing', ing); R.classList.toggle('bad', !!bad); R.textContent = ans !== undefined ? ans : '0'; if (ok) { R.classList.remove('pop'); void R.offsetWidth; R.classList.add('pop'); }
    const del = !!(expr + tail) && !done; acB.dataset.k = del ? '지우기' : 'AC'; acB.textContent = del ? '⌫' : 'AC'; acB.setAttribute('aria-label', del ? '지우기' : 'AC 전체 지우기');
    next.hidden = !ok; undoB.hidden = !gone || !!expr; if (ok) next.scrollLeft = 0; store.set('day-expr', done ? '' : expr + tail); fit();
  }
  E.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const full = expr + tail, p = +b.dataset.p; expr = full.slice(0, p); tail = full.slice(p); fresh = !!tail || /[\d%)]$/.test(expr); if (!tail) fresh = false; buzz(5); show(); });
  function key(k) {
    const op = /^[+−×÷]$/.test(k);
    if (k === 'AC') { if (expr && !done) gone = expr + tail; expr = tail = ''; done = fresh = false; return show(); }
    if (k === '지우기') { if (done) { expr = ''; done = false; } else if (NEG.test(expr)) { expr = expr.slice(0, -2) + ')'; if (/\($|\(\)$/.test(expr)) expr = expr.replace(/\(\)?$/, ''); } else expr = expr.slice(0, -1); fresh = false; return show(); }
    if (k === '=') { /* 답이 나온 뒤 = 를 또 누르면 마지막 계산을 되풀이한다 */ const full = done ? (rep ? expr + rep : '') : (expr + tail).replace(/(\(−?|[+−×÷])+\)?$/, ''); if (!full) return; try { const v = run(full), a = nf(v), m = full.match(/.([+−×÷](?:[\d.]+|\(−[\d.]+\))%?)$/); rep = m ? m[1] : ''; asked = pretty(full); if (/[+−×÷%(]/.test(full)) add({ q: asked, a, r: String(v).replace('-', '−') }); expr = String(v).replace('-', '−'); tail = ''; done = true; fresh = false; gone = ''; show(a); buzz(14); } catch (e) { show(/나눌|제곱근/.test(e.message) ? '0으로는 나눌 수 없어요' : '식을 다시 확인해 주세요', true); } return; }
    if (done) { if (!op && k !== '%' && k !== '±') expr = ''; done = false; }
    if (fresh && /^[\d.]/.test(k)) expr = expr.replace(/(\(−[\d.]*\)|[\d.]+)%?$/, ''); fresh = false; const last = expr.slice(-1);
    if (NEG.test(expr) && /^[\d.]$/.test(k)) { const q = expr.slice(0, -1); if (k === '.' && /\.\d*$/.test(q)) return; expr = (k !== '.' && /−0$/.test(q) ? q.slice(0, -1) : q) + (k === '.' && /−$/.test(q) ? '0.' : k) + ')'; return show(); }
    if (op) { if (!expr) { if (k !== '−') return; } else if (/[+−×÷]/.test(last)) expr = expr.slice(0, -1); if (last === '(' && k !== '−') return; expr += k; if (/^[+−×÷]/.test(tail)) tail = tail.slice(1); }
    else if (k === '( )') { const o = (expr.match(/\(/g) || []).length - (expr.match(/\)/g) || []).length; expr += o > 0 && /[\d%).]/.test(last) ? ')' : /[\d%)]/.test(last) ? '×(' : '('; }
    else if (k === '.') { const m = expr.match(/[\d.]+$/); if (m && m[0].includes('.')) return; expr += m ? '.' : '0.'; }
    else if (k === '%') { if (!/[\d)]/.test(last) || /\(−\)$/.test(expr)) return; expr += k; }
    else if (k === '±') { expr = NEG.test(expr) ? expr.replace(/\(−([\d.]*)\)$/, '$1') : /^−[\d.]+$/.test(expr) ? expr.slice(1) : /[\d.]+%?$/.test(expr) ? expr.replace(/([\d.]+)(%?)$/, '(−$1)$2') : /\)%?$/.test(expr) ? expr : expr + '(−)'; }
    else { if (/[)%]/.test(last)) expr += '×'; if (/(^|[^\d.])0$/.test(expr)) expr = expr.slice(0, -1); expr += k; }
    if (expr.length > 120) expr = expr.slice(0, 120); show();
  }
  undoB.addEventListener('click', () => { expr = gone; gone = ''; tail = ''; show(); });
  /* 답을 다음 일로 넘기기 */
  const copy = async (t) => { try { await navigator.clipboard.writeText(t.replace(/,(?=\d)/g, '').replace(/(원|일|㎡|평|g|kg|cm|km)$/, '')); buzz(); say(t + ' 복사했어요'); } catch (e) { say('복사하지 못했어요'); } };
  next.addEventListener('click', async (e) => { const n = e.target.dataset.n, a = R.textContent; if (!n) return; if (n === 'copy') return copy(a); if (n === 'book') { location.href = '/book/#add=' + (Math.round(Number(a.replace(/,/g, ''))) || 0); return; } if (n === 'vat') { expr += '×1.1'; done = false; return key('='); } if (n === 'share') { const l = log.find((x) => !x.t), t = l && l.a === a ? l.q + ' = ' + a : a; if (navigator.share) { try { await navigator.share({ text: t }); } catch (err) { /* 취소 */ } } else copy(a); return; } const f = n === 'split' ? 'sp-t' : 'sa-p'; document.getElementById(f).value = nf(Math.max(0, Math.round(Number(a.replace(/,/g, '')) || 0))); history.pushState(null, '', '#' + n); go(n); solve(); });
  /* 액정을 왼쪽으로 밀면 한 글자 지움 */
  { let x0 = null; const L = $('#lcd'); L.addEventListener('pointerdown', (e) => { x0 = e.target.closest('.d-next,.lcd-e') ? null : e.clientX; }); L.addEventListener('pointerup', (e) => { if (x0 !== null && x0 - e.clientX > 40) { key('지우기'); buzz(5); } x0 = null; }); }
  /* 지우기를 길게 누르면 전부 지움 */
  { let t = 0; const stop = () => { clearTimeout(t); t = 0; }; acB.addEventListener('pointerdown', () => { stop(); t = setTimeout(() => { if (acB.dataset.k === '지우기') { key('AC'); buzz(14); } }, 480); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => acB.addEventListener(n, stop)); acB.addEventListener('contextmenu', (e) => e.preventDefault()); }
  /* 왼쪽 아래 키: 다른 계산기로 */
  const modeB = $('#d-mode'), menu = $('#d-menu'), openMenu = (v) => { menu.hidden = !v; modeB.setAttribute('aria-expanded', v); if (v) menu.querySelector('a').focus({ preventScroll: true }); }; document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#d-mode')) openMenu(false); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { e.stopPropagation(); openMenu(false); modeB.focus(); } }, true);
  $('#d-keys').addEventListener('click', (e) => { const b = e.target.closest('.dk'); if (!b) return; if (b === modeB) { buzz(5); return openMenu(menu.hidden); } if (b.dataset.k !== '=') buzz(); key(b.dataset.k); });
  const KB = { Enter: '=', '=': '=', Backspace: '지우기', Escape: 'AC', '*': '×', '/': '÷', '-': '−', '(': '( )', ')': '( )' };
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,dialog') || $('#search').open || (matchMedia('(max-width: 1099px)').matches && main.dataset.view !== 'calc')) return; if (e.key === 'Enter' && e.target.closest('button,a') && !e.target.closest('.dk')) return; const k = KB[e.key] || (/^[\d.+%]$/.test(e.key) ? e.key : null); if (!k) return; e.preventDefault(); e.stopPropagation(); key(k); const b = $(`.dk[data-k="${k}"]`) || (/AC|지우기/.test(k) ? acB : null); if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 110); } }, true);

  /* ── 생활 계산 ── */
  const pk = $('#pick'), pb = [...pk.children], ids = pb.map((b) => b.dataset.t); let cur = 0;
  $('#cv-u').innerHTML = U.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
  { const d = new Date(), s = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; $('#dy-a').value = s; }
  { const v = store.get('day-in', {}); for (const k in v) { const el = document.getElementById(k); if (el) el.value = v[k]; } }
  const read = (id, raw) => { const v = document.getElementById(id).value; return raw ? v : parseFloat(String(v).replace(/[^\d.-]/g, '')) || 0; };
  function solve(quiet) {
    const t = ids[cur], f = $('#f-' + t), r = T[t](read), o = $('#dl-v'); $('#dl-n').textContent = f.dataset.name; o.textContent = r ? r[0] : t === 'unit' ? '가? 나?' : t === 'day' ? '0일' : /pct|conv/.test(t) ? '0' : '0원'; o.classList.toggle('long', o.textContent.length > 9); $('#dl-s').textContent = r ? r[1] : '아래에 숫자를 넣으세요';
    if (t === 'pct') { const m = $('#pc-m').value, L = f.querySelectorAll('.df'); L[1].firstChild.textContent = { of: '기준 수', chg: '처음 수', rate: '전체 수' }[m]; L[2].firstChild.textContent = { of: '퍼센트', chg: '나중 수', rate: '일부 수' }[m]; L[2].querySelector('em').textContent = m === 'of' ? '%' : ''; } if (t === 'conv') $('#cv-v').nextSibling.textContent = U.find((q) => q[0] === $('#cv-u').value)[4];
    f.querySelectorAll('.dq').forEach((d) => { const v = read(d.dataset.for); d.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === v)); });
    if (!quiet) { const v = {}; f.querySelectorAll('input,select').forEach((e) => { v[e.id] = e.value; }); store.set('day-in', { ...store.get('day-in', {}), ...v }); if (r) add({ t, n: f.dataset.name, q: r[2], a: r[0], v }); }
  }
  function pick(i) { const n = ids.length; i = ((i % n) + n) % n; if (i !== cur) buzz(5); cur = i; pb.forEach((b, j) => { b.setAttribute('aria-checked', j === i); b.tabIndex = j === i ? 0 : -1; }); $$('.d-tool').forEach((f, j) => { f.hidden = j !== i; }); solve(true); }
  pk.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick(pb.indexOf(b)); history.replaceState(null, '', '#' + ids[cur]); });
  pk.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 4, ArrowLeft: -1, ArrowUp: -4 }[e.key]; if (!d) return; e.preventDefault(); pick(cur + d); pb[cur].focus(); });
  const tools = $('.d-tools'); let wait; const comma = (el) => { const v = el.value.replace(/[^\d.-]/g, ''); if (v && !isNaN(v)) el.value = Number(v).toLocaleString('ko-KR', { maximumFractionDigits: 6 }); else el.value = '0'; };
  tools.addEventListener('click', (e) => { const b = e.target.closest('.dq button'); if (!b) return; document.getElementById(b.parentNode.dataset.for).value = b.dataset.v; buzz(5); solve(); }); tools.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => solve(), 700); }); tools.addEventListener('change', (e) => { if (e.target.type === 'text') comma(e.target); clearTimeout(wait); solve(); }); tools.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input:not([type=radio])')) e.target.blur(); }); tools.addEventListener('focusin', (e) => { if (e.target.type === 'text') e.target.select(); });

  /* ── 화면 바꾸기 ── */
  function go(h) { h = h || 'calc'; const i = ids.indexOf(h), v = i >= 0 ? 'life' : h === 'life' || h === 'log' ? h : 'calc'; main.dataset.view = v; $$('.tabs [data-tab]').forEach((a) => { if (a.dataset.tab === (v === 'life' ? v : 'calc')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); if (i >= 0) pick(i); else if (v === 'life') pick(cur); fit(); }
  addEventListener('hashchange', () => go(location.hash.slice(1))); drawLog(); show(); pick(0); go(location.hash.slice(1)); scrollTo(0, 0);
  if ('serviceWorker' in navigator && !(navigator.connection || {}).saveData) navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage('warm')); // 나머지 계산기도 기기에 저장
})(typeof self !== 'undefined' ? self : this);
