/* 한 줄 계산 — "3억 4.5% 30년", "연봉 5천", "87,000원 4명" 같은 말을 규칙으로 읽어 계산 엔진(calc.js)으로 바로 답한다. 서버·AI 를 쓰지 않는다.
 * 순서: ① 말 다듬기(한글 숫자·퍼센트) ② 숫자를 조각으로 나누기(돈·%·기간·사람·크기) ③ 주제별 규칙 ④ 쓰지 않은 숫자는 left 로 알려 준다(말없이 무시하지 않는다).
 * 반환 { slug, params, label, value, sub:[[이름, 값]], assume:[적지 않아서 가정한 것], left:[계산에 넣지 않은 조각], h?:열 주소, out?:화면에서 값이 있는 칸, chk?:화면 대표 값(value 와 다를 때) } 또는 null.
 * params 는 그 계산기 입력 칸 이름 그대로 — 답과 계산기 화면의 값이 같은지 test/ask.test.js 가 대조한다. */
(function (root) {
  'use strict';
  const Calc = typeof module !== 'undefined' && module.exports ? require('./calc.js') : root.Calc;
  const nf = (v, d = 0) => (+v.toFixed(d)).toLocaleString('ko-KR', { maximumFractionDigits: d });
  const won = (v) => Math.round(v).toLocaleString('ko-KR') + '원';
  const short = (v) => { const e = Math.floor(v / 1e8), m = Math.round((v % 1e8) / 1e4); return v < 1e4 ? won(v) : (e ? nf(e) + '억' : '') + (e && m ? ' ' : '') + (m ? nf(m) + '만' : '') + '원'; };
  const SM = { 십: 10, 백: 100, 천: 1e3 }, BG = { 만: 1e4, 억: 1e8, 조: 1e12 }, DG = '영일이삼사오육칠팔구';
  /** 한글 숫자 → 아라비아 숫자: 오천만원 → 5천만원, 1억 오천 → 1억 5천, 만원 → 1만원. "만 나이"의 만은 그대로 */
  const hangul = (t) => t.replace(/(^|[^가-힣]|[억만천백십])([일이삼사오육칠팔구십백천만억]+)(?=(원?)(?:[^가-힣]|$|대출|짜리|씩|을|를|에|으로|이면|만들|모으))/g, (m, p, r, w, at) => {
    if (!/[십백천만억]/.test(r) || (!/[만억]/.test(r) && !w && !/[억만]\s*$/.test(t.slice(0, at + p.length))) || (r === '만' && !w) || (r === '억' && !w)) return m;
    let o = '', prev = /\d$/.test(p) ? 'd' : /[억만천백십]$/.test(p) ? 'u' : ''; for (const c of r) { const d = DG.indexOf(c); if (d > 0) { o += d; prev = 'd'; } else { if (!prev || (prev === 'u' && SM[c])) o += /[억만천백십]$/.test(p) && !o && BG[c] ? '' : '1'; o += c; prev = 'u'; } } return p + o;
  });
  const AFTER = '(?!\\s*(?:%|년|개월|달|주|일|시간|분|명|인|사람|평|㎡|m2|m²|제곱|cc|kwh|kw|km|cm|mm|m|kg|g|도|°|회|살|세|점|층|승|무|패|리터|l(?![a-z])))';
  const MONEY = new RegExp('(?:\\d[\\d,]*(?:\\.\\d+)?\\s*(?:[십백천]?\\s*[만억조]|[십백천])\\s*)+(?:\\d[\\d,]*(?![\\d,.])' + AFTER + ')?\\s*(?:원|₩)?|₩\\s*\\d[\\d,]*|\\d[\\d,]*(?:\\.\\d+)?\\s*(?:원|₩)', 'gi');
  /** "4천5백만원"·"3억5천"·"1억5000"·"1,200,000원" → 숫자. 억 뒤에 만 없이 붙은 천·백·네 자리 수는 만 단위로 읽는다 */
  function money(t) {
    let sum = 0, sec = 0, eok = false, man = false, tail = 0; const s = hangul(String(t));
    for (const m of s.matchAll(/(\d[\d,]*(?:\.\d+)?)?\s*([십백천]?)\s*([만억조]?)/g)) {
      if (!m[0].trim()) continue; const n = m[1] === undefined ? (m[2] || !sec ? 1 : 0) : Number(m[1].replace(/,/g, ''));
      sec += n * (SM[m[2]] || 1); tail = m[2] || m[3] ? 0 : n; if (m[3]) { sum += sec * BG[m[3]]; sec = 0; if (m[3] === '만') man = true; else eok = true; }
    }
    if (eok && !man && sec >= 10 && sec < 1e4 && !(tail && tail < 10)) sec *= 1e4;
    return Math.round(sum + sec);
  }
  const pad = (n) => String(n).padStart(2, '0'), iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const real = (y, m, d) => { const t = new Date(y, m - 1, d); return t.getMonth() === m - 1 && t.getDate() === d ? iso(t) : null; };
  const DAYS = { 크리스마스: [12, 25], 성탄절: [12, 25], 새해: [1, 1], 신정: [1, 1], 삼일절: [3, 1], 어린이날: [5, 5], 어버이날: [5, 8], 스승의날: [5, 15], 현충일: [6, 6], 제헌절: [7, 17], 광복절: [8, 15], 개천절: [10, 3], 한글날: [10, 9], 발렌타인데이: [2, 14], 밸런타인데이: [2, 14], 화이트데이: [3, 14], 빼빼로데이: [11, 11], 할로윈: [10, 31], 핼러윈: [10, 31], 설날: '설날', 설: '설날', 구정: '설날', 추석: '추석', 한가위: '추석', 부처님오신날: '부처님오신날', 석가탄신일: '부처님오신날' };

  /** 숫자 조각: { k:종류, v:값, raw, i, won:'원'을 직접 씀, unit:만·억을 직접 씀, u:썼는지 } */
  const KINDS = [['pct', /^(\d[\d,]*(?:\.\d+)?)\s*%/], ['sqm', /^(\d[\d,.]*)\s*(?:㎡|m2|m²|제곱미터|제곱(?!근))/i], ['py', /^(\d[\d,.]*)\s*평(?!균|일|점|단)/], ['kwh', /^(\d[\d,]*)\s*(?:kwh|킬로와트시?|키로와트시?|kw)/i], ['cc', /^(\d[\d,]*)\s*cc/i],
    ['cm', /^(\d[\d,.]*)\s*(?:cm|센티(?:미터)?|센치)/i], ['mm', /^(\d[\d,.]*)\s*(?:mm|밀리)/i], ['km', /^(\d[\d,.]*)\s*(?:km|킬로미터|키로(?!\s*(?:와트|그램)))/i], ['kg', /^(\d[\d,.]*)\s*(?:kg|킬로그램|킬로|키로그램)/i], ['liter', /^(\d[\d,.]*)\s*(?:리터|ℓ|l(?![a-z]))/i], ['inch', /^(\d[\d,.]*)\s*(?:인치|inch|")/i], ['ft', /^(\d[\d,.]*)\s*(?:피트|ft)/i], ['lb', /^(\d[\d,.]*)\s*(?:파운드|lbs?)/i], ['mile', /^(\d[\d,.]*)\s*(?:마일|miles?)/i], ['geun', /^(\d[\d,.]*)\s*근(?!무|로)/],
    ['m', /^(\d[\d,.]*)\s*(?:미터|m(?![a-z²]))/i], ['deg', /^(\d+(?:\.\d+)?)\s*(?:도(?!약)|°)/], ['hour', /^(\d+(?:\.\d+)?)\s*시간/], ['min', /^(\d+)\s*분(?!의)/], ['half', /^(\d+)\s*년\s*반(?=\s|$)/], ['year', /^(\d+(?:\.\d+)?)\s*년(?!생|식)/], ['month', /^(\d+)\s*(?:개월|달)/], ['people', /^(\d+)\s*(?:명|인(?!치|상|하|원)|사람)/], ['age', /^(\d+)\s*(?:세(?!후|전|금|대|일)|살)/], ['share', /^(\d[\d,]*)\s*주(?!\s*\d|택|일|차|담|식|휴|간|말|급)/], ['day', /^(\d+)\s*일/], ['point', /^(\d+(?:\.\d+)?)\s*점/], ['floor', /^(\d+)\s*층/], ['homes', /^(\d)\s*주택/], ['num', /^(\d[\d,]*(?:\.\d+)?)/]];
  function cutUp(s) {
    const out = []; const ms = [...s.matchAll(MONEY)].map((m) => { const raw = m[0].trim(); return { k: 'money', v: money(raw), raw, i: m.index, e: m.index + m[0].length, won: /[원₩]/.test(raw), unit: /[만억조]/.test(raw), z: /^\s*씩/.test(s.slice(m.index + m[0].length)) }; }).filter((x) => x.v > 0);
    for (let i = 0; i < s.length;) {
      const m = ms.find((x) => x.i === i); if (m) { out.push(m); i = m.e; continue; }
      if (!/\d/.test(s[i]) || (i && /[\d.]/.test(s[i - 1]))) { i++; continue; }
      const t = s.slice(i), h = KINDS.find(([, re]) => re.test(t)), r = h && t.match(h[1]); if (!r) { i++; continue; }
      const v = Number(r[1].replace(/,/g, '')); if (Number.isFinite(v)) out.push({ k: h[0] === 'half' ? 'year' : h[0], v: h[0] === 'half' ? v + 0.5 : v, raw: r[0].trim(), i, e: i + r[0].length }); i += r[0].length;
    }
    return out;
  }

  function ask(raw, now) {
    const a = answer(raw, now); if (!a) return null; if (!a.left || !a.left.length) delete a.left; return a;
  }
  function answer(raw, now) {
    const today = now || new Date(), T0 = iso(today); let s = ' ' + String(raw || '').trim().replace(/[?？!。]/g, ' ').replace(/퍼센트|프로(?!젝)|퍼(?=\s|$|\s*(?:할인|세일|인상))/g, '%').replace(/4대\s*보험/g, '사대보험').replace(/(?<=[%\s])off(?![a-z])/gi, ' 할인').replace(/(금리|이율|이자율)\s*(\d{1,2}(?:\.\d+)?)(?![\d.,]|\s*[%개년만억천백])/g, '$1 $2%').replace(/\s+/g, ' ') + ' ';
    if (s.length < 3 || s.length > 80) return null; s = hangul(s); if (/로또|당첨금|토토/.test(s)) return null; // 세율 구간이 따로 있는 당첨금은 답하지 않는다
    const has = (re) => re.test(s); let P = []; const left = () => P.filter((p) => !p.u && !(p.k === 'num' && p.v < 1)).map((p) => p.raw);
    const R = (slug, params, label, value, sub = [], assume = [], x = {}) => ({ slug, params, label, value, sub, assume, left: left(), ...x });
    const B = (e, label, value, sub = [], assume = []) => { const v = Calc.evaluate(e, 'deg'); if (!Number.isFinite(v)) return null; return R('basic', { e }, label, value ? value(v) : nf(v, 8), sub, assume); };
    if (/^\s*0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}\s*$/.test(s)) return null; // 전화번호

    // ── 사칙연산: 숫자끼리, 말로 쓴 연산(곱하기·빼면), 돈끼리(5만원+3만원) ──
    {
      let m = s.match(/^\s*(\d+(?:\.\d+)?)\s*(의|\s)?\s*(\d+)?\s*제곱\s*$/); if (m && !m[2] && !m[3] && +m[1] >= 10) m = null; if (m) m = [m[0], m[1], m[3]]; if (m) return B(`${m[1]}^${m[2] || 2}`, `${m[1]}의 ${m[2] || 2}제곱`);
      m = s.match(/^\s*(?:루트|√)\s*\(?(\d+(?:\.\d+)?)\)?\s*$/); if (m) return B(`√(${m[1]})`, `루트 ${m[1]}`);
      let W = false; const N = (t) => t.replace(MONEY, (x) => { W = W || /[원만억천₩]/.test(x); return ' ' + money(x) + ' '; });
      m = s.match(/^\s*([\d,.\s십백천만억조원]+?)\s*(에서|에)\s*([\d,.\s십백천만억조원%]+?)\s*(?:을|를)?\s*(빼면|빼기|뺀|더하면|더하기|더한|곱하면|나누면)[가-힣\s]*$/);
      if (m && !/%/.test(m[3])) { const op = /빼|뺀/.test(m[4]) ? '−' : /더/.test(m[4]) ? '+' : /곱/.test(m[4]) ? '×' : '÷', e = (N(' ' + m[1] + ' ') + op + N(' ' + m[3] + ' ')).replace(/[\s,]/g, ''); if (/^\d[\d.]*[+−×÷]\d[\d.]*$/.test(e)) return B(e, e, (v) => (W ? won(v) : nf(v, 8))); }
      const t = N(s.replace(/=\s*(?:얼마|몇)?\s*$/, ' ').replace(/나누기/g, '÷').replace(/곱하기/g, '×').replace(/더하기|플러스/g, '+').replace(/빼기|마이너스/g, '−')).replace(/(?<=[\d)%]\s*)[xX*](?=\s*[\d(])/g, '×').replace(/\//g, '÷').replace(/(?<=[\d)%]\s*)[-–](?=\s*[\d(])/g, '−').replace(/(?:은|는)?\s*(?:얼마|몇)?\s*$/, ' ');
      if (/^[\d\s.,+\-−×÷()^%√]+$/.test(t) && /[\d)%]\s*[+−×÷^]\s*[(\-−√]?\s*\d/.test(t) && !/^\s*\d{4}\s*[-−.÷]\s*\d{1,2}\s*[-−.÷]\s*\d{1,2}\s*$/.test(s.replace(/\//g, '÷')) && !(/^\s*\d{1,2}÷\d{1,2}\s*$/.test(t) && !/나누기|÷/.test(s) && has(/까지|부터/))) {
        const e = t.replace(/[\s,]/g, '').replace(/^-/, '−'); try { const v = Calc.evaluate(e, 'deg'); if (Number.isFinite(v)) return R('basic', { e }, e, W ? won(v) : nf(v, 8)); } catch (x) { /* 식이 아님 */ } return null;
      }
    }

    s = s.replace(/(\d{1,3}(?:,\d{3}){2,})(?![\d.,]|\s*[억만천백원])/g, '$1원'); // 쉼표로 쓴 백만 이상은 돈으로 읽는다

    // ── 날짜 ──
    const birth = has(/나이|몇\s*살|생\b|생일|년생|생\s|태어|만\s*나이/), dates = [], eat = (m) => { s = s.slice(0, m.index) + ' '.repeat(m[0].length) + s.slice(m.index + m[0].length); };
    const yy = (y) => (y > 99 ? y : birth ? (y > today.getFullYear() % 100 ? 1900 : 2000) + y : 2000 + y);
    const YMD = /(\d{4}|(?<!\d)\d{2})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일?(?!\d)/, DOT = birth ? /(?<![\d.])(\d{4}|\d{2})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})(?![\d%])/ : /(?<![\d.])(\d{4})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})(?![\d%])/;
    for (const re of [YMD, YMD, DOT, DOT, /()(\d{1,2})\s*월\s*(\d{1,2})\s*일/, /()(\d{1,2})\s*월\s*(\d{1,2})\s*일/, /()(?<![\d.])(\d{1,2})\s*\/\s*(\d{1,2})(?![\d.])(?=[^]*(?:까지|부터|며칠|디데이))/]) {
      const m = s.match(re); if (!m) continue; let y = m[1] ? yy(+m[1]) : today.getFullYear(), d = real(y, +m[2], +m[3]); if (!d) return null; if (!m[1] && !dates.length && d < T0) d = real(++y, +m[2], +m[3]); if (!m[1] && dates.length && d < dates[0].d) d = real(y + 1, +m[2], +m[3]); if (!d) return null; dates.push({ d, i: m.index }); eat(m);
    }
    if (birth && !dates.length) { const m = s.match(/(?<!\d)(\d{2})(\d{2})(\d{2})(?!\d)/), d = m && real(yy(+m[1]), +m[2], +m[3]); if (d) { dates.push({ d, i: m.index }); eat(m); } }
    if (!dates.length && has(/까지|며칠|디데이|d-?day|남/i)) for (const k in DAYS) { const at = s.indexOf(k); if (at < 0) continue; const next = has(/내년/), y = today.getFullYear() + (next ? 1 : 0); let d; if (Array.isArray(DAYS[k])) { d = real(y, ...DAYS[k]); if (d < T0) d = real(y + 1, ...DAYS[k]); } else d = Object.keys(Calc.HOLIDAYS).find((x) => Calc.HOLIDAYS[x] === DAYS[k] && (next ? x.startsWith(String(y)) : x >= T0)); if (!d) return null; dates.push({ d, i: at, n: k }); break; }
    P = cutUp(s); const of = (k) => P.filter((p) => p.k === k), first = (k) => P.find((p) => p.k === k && !p.u), use = (p) => { if (p) p.u = 1; return p; }, val = (k) => { const p = use(first(k)); return p ? p.v : 0; };
    const after = (re, ks) => { const m = s.match(re); return m ? P.find((p) => ks.includes(p.k) && p.i >= m.index + m[0].length - 1 && /^(?:은|는|이|가|을|를|약|월|총|세전|\s)*$/.test(s.slice(m.index + m[0].length, p.i))) : null; };
    dates.sort((a, b) => a.i - b.i); const [d1, d2] = dates.map((x) => x.d);
    if (birth && !d1) { const mm = s.match(/(?<!\d)(\d{4}|\d{2})\s*년\s*(\d{1,2})\s*월\s*생/); if (mm) { const b = real(yy(+mm[1]), +mm[2], 1); if (!b || b > T0) return null; P = []; const x = Calc.age(b, T0); return R('age', { birth: b, today: T0 }, '만 나이', x.man + '세', [['연 나이', x.year + '세'], ['세는 나이', x.counting + '세']], [`${+mm[2]}월 1일생`]); }
      const m = s.match(/(?<!\d)(\d{4}|\d{2})\s*년\s*생/); if (m) { const y = yy(+m[1]); if (y > today.getFullYear() || y < 1900) return null; P = []; const n = today.getFullYear() - y; return R('age', { birth: `${y}-01-01`, today: T0 }, `${y}년생 만 나이`, n + '세', [['생일이 지나지 않았으면', n - 1 + '세'], ['세는 나이', n + 1 + '세']], ['생일이 지난 사람']); } }
    if (d1) {
      if (birth && dates.length === 1 && (d1 > T0 || !/\d{2,4}\s*(?:년|[-./])/.test(String(raw)) && !/\d{6}/.test(String(raw)))) return null;
      if (has(/전역/) && dates.length === 1) { const sp = P.filter((p) => p.k === 'year' || p.k === 'month').map(use), n = sp.reduce((a, p) => a + (p.k === 'year' ? p.v * 12 : p.v), 0) || 18, t = new Date(+d1.slice(0, 4), +d1.slice(5, 7) - 1 + n, +d1.slice(8)), to = Calc.addDays(iso(t), -1), x = Calc.dday(T0, to); return R('x-date', {}, `${d1} 입대, 전역하는 날`, to, [['오늘부터', x.diff >= 0 ? `D-${x.diff}` : `D+${-x.diff}`]], [`복무 ${n}개월`], { h: `/dday/?from=${T0}&to=${to}` }); }
      if (birth && dates.length === 1 && d1 <= T0) { const x = Calc.age(d1, T0); return R('age', { birth: d1, today: T0 }, '만 나이', x.man + '세', [['연 나이', x.year + '세'], ['세는 나이', x.counting + '세']]); }
      if (has(/연차/) && d1 <= T0) { const x = Calc.annualLeave(d1, T0, 0, 0); if (x) return R('annual-leave', { start: d1, last: T0 }, `${d1} 입사, 쓸 수 있는 연차`, x.cur + '일', [['다음 연차', x.next.date + ', ' + x.next.days + '일']], ['쓴 연차 없음']); }
    }
    const dn = first('day'), DN = dn && s.slice(dn.e).match(/^\s*(뒤|후|전|째|동안)/);
    if ((d1 && !d2 && dn && !has(/까지/)) || (!d1 && dn && P.length === 1 && (DN || has(/부터/)) && !has(/근무|입사|연차/))) {
      const from = d1 || T0, n = dn.v * (DN && DN[1] === '전' ? -1 : 1), add = DN && DN[1] === '째' ? n - 1 : n, to = Calc.addDays(from, add), wd = '일월화수목금토'[new Date(to + 'T12:00').getDay()]; if (!add || Math.abs(add) > 36500) return null; use(dn);
      return R('dday', { from, to, add }, DN && DN[1] === '째' ? `${d1 || '오늘'}부터 ${nf(n)}일째 되는 날` : `${d1 || '오늘'}부터 ${nf(Math.abs(n))}일 ${n < 0 ? '전' : '뒤'}`, to, [['요일', wd + '요일']], [], { out: 'out' });
    }
    if (d1 && d2) { const x = Calc.dday(d1, d2); return R('dday', { from: d1, to: d2 }, `${d1}부터 ${d2}까지`, nf(Math.abs(x.diff)) + '일', [['시작일을 1일로 세면', nf(Math.abs(x.diff) + 1) + '일']], [], { out: 'out' }); }
    if (d1 && !has(/퇴직금/)) { const x = Calc.dday(T0, d1); return R('dday', { from: T0, to: d1 }, `${d1}까지`, x.diff >= 0 ? `D-${x.diff}` : `D+${-x.diff}`, [['날짜 사이', nf(Math.abs(x.diff)) + '일']]); }

    if (!P.length && !has(/전기차.*자동차세|최저\s*(?:임금|시급)/)) return null;
    // ── 전적·평균·주식처럼 모양이 정해진 것 ──
    let m = s.match(/(\d+)\s*승\s*(?:(\d+)\s*무\s*)?(\d+)\s*패/); const late = m && !m[2] && s.match(/패\s*(\d+)\s*무/); if (late) m[2] = late[1]; if (m) { P = []; const w = +m[1], d = +(m[2] || 0), l = +m[3]; if (!(w + l)) return null; const x = Calc.winRate(w, l, d, 'exclude', 0); return R('winrate', { w, l, d }, `${w}승 ${d ? d + '무 ' : ''}${l}패 승률`, (x.rate * 100).toFixed(1) + '%', [['야구식 표기', x.rate.toFixed(3).replace(/^0/, '')]], d ? ['무승부는 빼고 계산'] : []); }
    if (has(/평균/) && !has(/단가|임금/) && P.length > 1 && new Set(P.map((p) => p.k)).size === 1) { const v = P.map((p) => use(p).v), e = `(${v.join('+')})÷${v.length}`; return B(e, `${v.length}개의 평균`, P[0].k === 'money' ? won : (x) => nf(x, 2)); }
    { const b = [...s.matchAll(/(\d[\d,.]*\s*(?:[십백천]?만|천)?(?:\s*\d[\d,]*\s*[천백]?)?\s*원?)(?:에|씩)?\s+(\d[\d,]*)\s*주(?!\s*\d*\s*일|택)/g)].map((x) => ({ price: money(x[1]), qty: +x[2].replace(/,/g, '') })); if (b.length > 1 && b.length < 6 && b.every((r) => r.price > 0 && r.qty > 0)) { P = []; const x = Calc.avgPrice(b), p = {}; b.forEach((r, i) => { p['pr' + (i + 1)] = r.price; p['q' + (i + 1)] = r.qty; }); return R('avgprice', p, `${b.length}번 나눠 산 평단가`, won(x.avg), [['총 수량', nf(x.qty) + '주'], ['총 매입액', won(x.cost)]]); } }

    // ── 단위 ──
    const conv = (label, value, sub = []) => R('x-conv', {}, label, value, sub, [], { h: '/app/#conv' });
    if (first('hour') && has(/몇\s*분/) || (first('hour') && first('min') && P.length === 2)) { const h = val('hour'), mi = val('min'); return conv(`${h}시간 ${mi ? mi + '분' : ''}`.trim(), nf(h * 60 + mi, 1) + '분', [['시간으로', nf(h + mi / 60, 2) + '시간']]); }
    if (P.length <= 2 && (first('inch') || first('ft')) && !has(/원/)) { const f = val('ft'), i = val('inch'); return conv(f && i ? `${f}피트 ${i}인치` : f ? `${nf(f, 2)}피트` : `${nf(i, 2)}인치`, nf(f * 30.48 + i * 2.54, 2) + 'cm'); }
    if (P.length === 1) {
      const q = P[0], v = q.v, U = { lb: () => [`${nf(v, 2)}파운드`, nf(v * 0.45359237, 2) + 'kg'], mile: () => [`${nf(v, 2)}마일`, nf(v * 1.609344, 2) + 'km'], geun: () => [`고기 ${nf(v, 2)}근`, nf(v * 600) + 'g'], kg: () => has(/파운드|lb/i) && [`${nf(v, 2)}kg`, nf(v / 0.45359237, 2) + '파운드'], km: () => has(/마일|mile/i) && [`${nf(v, 2)}km`, nf(v / 1.609344, 2) + '마일'], cm: () => has(/인치|inch/i) && [`${nf(v, 2)}cm`, nf(v / 2.54, 2) + '인치'], deg: () => !has(/경사|기울기|구배/) && has(/화씨|섭씨|온도/) && (/화씨\s*\d/.test(s) || /섭씨(?:로|는)?/.test(s.slice(q.e)) ? [`화씨 ${v}도`, '섭씨 ' + nf(((v - 32) * 5) / 9, 1) + '도'] : [`섭씨 ${v}도`, '화씨 ' + nf((v * 9) / 5 + 32, 1) + '도']) }[q.k], r = U && U(); if (r) { use(q); return conv(...r); }
    }
    if (first('py') && first('money') && has(/평당/)) { const p = use(first('py')), w = use(first('money')); return B(`${p.v}×${w.v}`, `${nf(p.v, 2)}평, 평당 ${short(w.v)}이면`, won); }
    const land = has(/취득세|취등록세|복비|중개|대출|전세|월세|매매/);
    if (first('sqm') && !land) { const a = use(first('sqm')).v, py = +Calc.toPyeong(a).toFixed(2); return R('area', { m2: a }, `${nf(a, 2)}㎡는`, nf(py, 2) + '평'); }
    if (first('py') && !land) { const p = use(first('py')).v, a = +Calc.toM2(p).toFixed(2); if (has(/헥타르|ha/i)) return conv(`${nf(p, 2)}평`, nf(a / 1e4, 4) + 'ha', [['제곱미터', nf(a, 2) + '㎡']]); return { ...R('area', { m2: a }, `${nf(p, 2)}평은`, nf(a, 2) + '㎡'), alt: '제곱미터' }; }
    if (first('kwh') || (has(/전기\s*(?:요금|세|료)|kwh/i) && !has(/자동차|당/) && first('num'))) { const k = Math.round(use(first('kwh') || first('num')).v), sm = has(/여름|7월|8월/); P.forEach((p) => { if (p.k === 'month' || (p.k === 'num' && /[78]/.test(p.raw) && sm)) p.u = 1; }); if (k > 5000) return null; const x = Calc.electricity(k, sm, 9, 5); return R('electricity', { kwh: k, season: sm ? 'summer' : 'other' }, `${nf(k)}kWh 전기요금`, won(x.total), [['누진', x.step + '단계']], [sm ? '여름(7~8월) 요금' : '여름이 아닌 달 요금']); }
    if (has(/자동차세/) && has(/화물|승합|\d\s*톤|영업용/)) return null; // 배기량이 아닌 적재량·정원으로 매긴다
    if (first('cc') || (has(/자동차세/) && !has(/취득/))) {
      const ev = has(/전기차|수소차/) && !first('cc'), dec = P.find((p) => p.k === 'num' && !p.won && ((p.v >= 0.6 && p.v <= 8 && /\./.test(p.raw)) || (p.v >= 600 && p.v <= 8000 && !(p.v >= 1990 && p.v <= today.getFullYear() + 1 && /^\s*년\s*식/.test(s.slice(p.e)))))), my = s.match(/(\d{4}|\d{2})\s*년\s*식/), cc = ev ? 0 : first('cc') ? val('cc') : dec ? Math.round(use(dec).v * (dec.v < 10 ? 1000 : 1)) : 0; if (!ev && !cc) return null;
      if (my) P.filter((p) => p.i >= my.index && p.i < my.index + my[0].length).forEach(use); const y = first('year'), age = my ? Math.max(1, today.getFullYear() - yy(+my[1]) + 1) : y ? Math.max(1, Math.min(30, use(y).v)) : 1, x = Calc.carTax(cc, age, ev ? 'ev' : 'ice'), p = ev ? { fuel: 'ev' } : { cc, age };
      return R('car-tax', p, ev ? '전기차 연 자동차세' : `${nf(cc)}cc 연 자동차세`, won(x.total), [['6월·12월 각', won(x.half)]], ev ? ['비영업 승용차'] : my ? [`${age}년차`] : y ? [] : ['1년차 비영업 승용차']);
    }
    { const m1 = s.match(/(\d)\s*m\s*(\d{2})(?!\d)/i), hs = m1 ? +m1[1] * 100 + +m1[2] : 0, two = has(/bmi|비만/i) ? of('num').filter((p) => p.v >= 30 && p.v <= 230) : [], c = first('cm') || after(/키\s*/, ['num', 'cm']) || (two.length === 2 && two[0]), k = first('kg') || after(/몸무게\s*|체중\s*/, ['num', 'kg']) || (two.length === 2 && two[1]), H = hs || (c && c.v); if (H && k && H >= 100 && H <= 230) { use(c); use(k); if (m1) P.filter((p) => p !== k).forEach(use); const x = Calc.bmi(H, k.v); return R('bmi', { height: H, weight: k.v }, 'BMI', `${nf(x.bmi, 1)} ${x.level}`, [['정상 체중', `${nf(x.normalMin, 1)}~${nf(x.normalMax, 1)}kg`]]); } }
    { const c = has(/적정|정상|표준/) && has(/몸무게|체중/) && first('cm'); if (c && c.v >= 100 && c.v <= 230) { use(c); const x = Calc.bmi(c.v, 60); return R('x-bmi', {}, `키 ${nf(c.v, 1)}cm 정상 체중`, `${nf(x.normalMin, 1)}~${nf(x.normalMax, 1)}kg`, [], ['BMI 18.5~22.9'], { h: '/bmi/?height=' + c.v }); } }
    if (has(/계단|층고/)) { const q = first('mm') || first('cm') || first('m') || first('num'); if (!q) return null; use(q); of('floor').forEach(use); const H = Math.round(q.k === 'm' || (q.k === 'num' && q.v < 20) ? q.v * 1000 : q.k === 'cm' ? q.v * 10 : q.v); if (H < 500 || H > 2e4) return null; const x = Calc.stairs(H, 175, 260); return R('stairs', { H }, `층고 ${nf(H)}mm 계단`, x.n + '단', [['실제 단높이', nf(x.R, 1) + 'mm'], ['계단 길이', nf(x.run) + 'mm']], ['원하는 단높이 175mm', '단너비 260mm']); }
    if (has(/경사|기울기|구배/)) { const rt = s.match(/(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)/); if (rt) { P = []; const pct = (+rt[1] / +rt[2]) * 100, x = Calc.slope(pct / 100, 0); return R('slope', { smode: 'ratio', ratio: +(+rt[2] / +rt[1]).toFixed(4) }, `경사 ${rt[1]}:${rt[2]}를 퍼센트로`, nf(x.pct, 2) + '%', [['각도', nf(x.deg, 2) + '°']]); } const a = first('pct') || first('deg'); if (!a) return null; use(a); const deg = a.k === 'deg', v = a.v; if (!v || (deg && v >= 90)) return null; const x = Calc.slope(deg ? Math.tan((v * Math.PI) / 180) : v / 100, 0); return R('slope', deg ? { smode: 'deg', deg: v } : { smode: 'pct', pct: v }, deg ? `경사 ${v}도를 퍼센트로` : `경사 ${v}%의 각도`, deg ? nf(x.pct, 2) + '%' : nf(x.deg, 2) + '°', [['비율', '1 : ' + nf(x.n, 2)]]); }
    if (first('liter') && first('money')) { const l = use(first('liter')), w = use(first('money')); return B(`${w.v}×${l.v}`, `${won(w.v)}, ${nf(l.v, 1)}리터`, won); }

    // ── 돈·비율·기간을 읽는 도우미 ──
    const pct = first('pct'), rate = pct ? pct.v : null, cash = () => P.filter((p) => !p.u && (p.k === 'money' || p.k === 'num')), Ms = () => P.filter((p) => !p.u && p.k === 'money');
    /** 큰돈 자리(대출·전세·연봉…): "5천"·"5000"처럼 만·원 없이 쓰면 만 원 단위, 백만 이상이면 그대로 원 */
    const big = (p) => (!p ? 0 : p.won || p.unit || p.v >= 1e6 ? p.v : p.v < 1e5 ? p.v * 1e4 : p.v);
    const amount = () => { const p = Ms()[0] || cash().filter((q) => !(q.k === 'num' && /^20[2-3]\d$/.test(q.raw)))[0]; use(p); return big(p); };
    const span = () => { const y = first('year'), mo = first('month'); if (!y && !mo) return 0; use(y); use(mo); return Math.round((y ? y.v * 12 : 0) + (mo ? mo.v : 0)); };
    const takeRate = (d) => { use(pct); return rate ?? d; };
    const yr = s.match(/(?<!\d)(2026|2027)\s*년?(?=\s)/), YR = yr && has(/연봉|월급|시급|최저임금|실수령|세후/) ? (P.filter((p) => p.i === yr.index).forEach(use), yr[1] === '2027' ? Calc.Y2027 : Calc.Y2026) : null;
    /** 연봉·월급 → 한 달 금액(세전) */
    const pay = () => { const yearly = after(/연봉\s*/, ['money', 'num']) || (has(/연봉/) && !has(/월급/) ? Ms()[0] || cash()[0] : null), p = yearly || after(/(?:월급|통상임금|급여|월)\s*/, ['money', 'num']) || Ms()[0] || cash()[0]; if (!p) return 0; use(p); const v = big(p); return yearly ? v / 12 : v; };

    // ── 매달 나가는 돈 ──
    if (has(/구독|통신비|관리비|회비|보험료|학원비|렌트|렌탈|용돈|월세|교통비|커피/) && !pct && (first('year') || first('month')) && cash().length === 1 && !has(/전세|보증금|전환|복비|중개|대출|모으|적금|월급|연봉/)) { const n = span(), a = use(cash()[0]).v; return B(`${a}×${n}`, `매달 ${won(a)}, ${n % 12 ? n + '개월' : n / 12 + '년'} 동안`, won); }

    // ── n분의 1 ──
    { const w = s.match(/(둘|셋|넷|다섯|여섯)이?서?|(?:^|[^가-힣])(두|세|네)\s*(?:명|사람)/), pp = P.find((p) => p.k === 'people' && p.v > 1), n = pp ? pp.v : w ? { 둘: 2, 셋: 3, 넷: 4, 다섯: 5, 여섯: 6, 두: 2, 세: 3, 네: 4 }[w[1] || w[2]] : 0, c = cash().filter((p) => !(p.k === 'num' && p.v < 100)); const q = c[0];
      if (n > 1 && n < 1000 && c.length === 1 && !first('year') && !first('month') && !pct && !has(/연봉|월급|대출|세금|취득|보증금|적금|부양|자녀|시급|일당/)) { use(q); use(pp); P.forEach((p) => { if (p.v === 1 && (p.k === 'people' || (p.k === 'num' && has(/분의\s*1/)))) p.u = 1; }); if (q.z || has(/인당|명당|한\s*사람당|각자|각각/)) return B(`${q.v}×${n}`, `${nf(q.v)}원씩 ${n}명이면 모두`, won); const e = Math.ceil(q.v / n - 1e-9); return R('basic', { e: `${q.v}÷${n}` }, `${nf(q.v)}원, ${n}명이 나누면 한 사람`, won(e), e * n - q.v ? [['모으면 남는 돈', won(e * n - q.v)]] : [], [], { chk: nf(Math.floor(q.v / n)) }); } }

    // ── 직장·세금 가운데 이름이 뚜렷한 것 ──
    if (has(/연차\s*수당/)) { const w = pay(), d = first('day'); if (!w || !d) return null; use(d); return B(`${Math.round(w)}÷209×8×${d.v}`, `연차 ${d.v}일 수당(세전)`, won, [], [`월 통상임금 ${short(w)}`, '하루 8시간']); }
    if (has(/연차/)) { const nth = s.match(/(\d+)\s*년\s*차/), y = nth ? +nth[1] - 1 : 0; if (nth) P.forEach(use); const mo = nth ? y * 12 : span(); if (mo < 1 || mo > 540) return null; const st = new Date(today.getFullYear(), today.getMonth() - mo, today.getDate()), x = Calc.annualLeave(iso(st), T0, 0, 0), Y = Math.floor(mo / 12); return R('annual-leave', { start: iso(st), last: T0 }, `${mo % 12 ? mo + '개월' : Y + '년'} 근무하면 쓸 수 있는 연차`, x.cur + '일', [['다음 연차', x.next.days + '일']], [Y === 1 ? '첫해에 쓴 연차 없음' : '쓴 연차 없음']); }
    if (has(/육아휴직|육휴/)) { const six = has(/6\s*\+\s*6|부모\s*함께/), k = six ? 'six' : has(/한부모/) ? 'single' : 'normal'; if (six) P.filter((p) => p.v === 6 && p.k === 'num').forEach(use); const n = span() || (six ? 6 : 12), w = pay(); if (!w || n > 18) return null; const x = Calc.parentalLeave(w, n, k, 6); return R('parental-leave', { pwage: Math.round(w), pmonths: n, pkind: k, ...(six ? { ptogether: 6 } : {}) }, `육아휴직 ${n}개월 급여 합계`, won(x.total), [['첫 달', won(x.rows[0].pay)], ['한 달 평균', won(x.total / n)]], [`월 통상임금 ${short(w)}`, { normal: '일반 육아휴직', six: '부모 함께 육아휴직(6+6)', single: '한부모' }[k]]); }
    if (has(/실업급여|구직급여/)) { const h = first('hour'), ag = first('age'), H = h ? Math.max(1, Math.min(8, use(h).v)) : 8, old = !!(ag && use(ag).v >= 50), mo = span() || 24, given = !!P.find((p) => p.u && /year|month/.test(p.k)), w = pay(); if (!w || mo < 6) return null; const y = +(mo / 12).toFixed(2), w3 = Math.round(w * 3), x = Calc.unemployment(w3 / 92, H, y, old); return R('unemployment', { wage3m: w3, years: y, hours: H, older: old ? 1 : 0 }, '실업급여 총액', won(x.total), [['하루', won(x.daily)], ['받는 일수', x.days + '일']], [`월급 ${short(w)}`, old ? '50세 이상' : '50세 미만', `하루 ${H}시간`, ...(given ? [] : ['2년 근무'])]); }
    if (has(/dsr/i)) {
      const im = after(/연(?:봉|소득)\s*/, ['money', 'num']); if (!im) return null; use(im); const inc = big(im), L = [], ord = P.filter((p) => !p.u); let cur = null;
      for (const p of ord) { if (p.k === 'money' || (p.k === 'num' && p.v >= 100)) { cur = { p, r: null, y: null }; L.push(cur); } else if (cur && p.k === 'pct' && cur.r === null) { cur.r = p.v; p.u = 1; } else if (cur && p.k === 'year' && cur.y === null) { cur.y = p.v; p.u = 1; } } if (!L.length || L.length > 3) return null; L.forEach((l) => use(l.p));
      const ls = L.map((l) => ({ P: big(l.p), r: l.r ?? 4.5, y: l.y ?? 30 })), x = Calc.dsr(inc, ls.map((l) => ({ principal: l.P, rate: l.r / 100, months: Math.round(l.y * 12), method: 'equal-payment' }))), q = { income: inc }; if (!(inc > 0)) return null; ls.forEach((l, i) => { q['p' + (i + 1)] = l.P; q['r' + (i + 1)] = l.r; q['y' + (i + 1)] = l.y; });
      return R('dsr', q, `연봉 ${short(inc)}, 대출 ${short(ls.reduce((a, l) => a + l.P, 0))} DSR`, (x.ratio * 100).toFixed(2) + '%', [['1년에 갚는 돈', won(x.yearly)]], [...(L.some((l) => l.r === null) ? ['연 4.5%'] : []), ...(L.some((l) => l.y === null) ? ['30년'] : []), ...(L.length > 1 ? [] : ['다른 대출 없음'])]);
    }
    if (has(/프리랜서|3\.3/) && has(/환급|종소세|종합소득세/)) { if (rate === 3.3) use(pct); const mo = has(/월\s*\d/) && !has(/연\s*\d/), v = amount(), a = mo && v < 5e7 ? v * 12 : v; if (!a) return null; const x = Calc.freelanceTax(a, 0.641, 1, 0); return R('freelance-tax', { income: a }, x.refund >= 0 ? `프리랜서 수입 ${short(a)}, 돌려받을 세금` : `프리랜서 수입 ${short(a)}, 더 낼 세금`, won(Math.abs(x.refund)), [['미리 낸 3.3%', won(x.prepaid + x.prepaidLocal)]], ['단순경비율 64.1%', '부양가족 본인 1명']); }
    if ((rate === 3.3 || has(/프리랜서/)) && !first('year') && !first('month') && !has(/대출|적금|예금|이자|의\s*3\.3/)) { if (pct) use(pct); const q = Ms()[0] || cash()[0], a = q ? (has(/프리랜서/) ? big(use(q)) : use(q).v) : 0; if (!a) return null; const v = Calc.percent.apply(a, -3.3); return R('percent', { p4a: a, p4b: -3.3 }, `${short(a)}에서 3.3% 떼면`, won(v), [['떼는 세금', won(a - v)]], [], { out: 'o4' }); }
    if (has(/취득세|취등록세/) && has(/상가|토지|땅|증여|상속|오피스텔|분양권|농지|공장|건물/)) return null; // 집을 사는 경우와 세율이 다르다
    if (has(/취득세|취등록세/)) {
      const homes = first('homes'), sq = first('sqm'), py = first('py'), y = first('year'); if (homes) use(homes); if (sq) use(sq); if (py) use(py); const a = amount(); if (!a) return null;
      if (has(/자동차|승용차|중고차|신차|차량|suv|승합|화물|경차|전기차|수소차|아이오닉|테슬라|모델\s*[3yxs]|ev\d|(?:^|\s)차(?=[\s를는값])/i) && !has(/아파트|주택|빌라|집/)) { const k = has(/경차/) ? 'light' : has(/전기차|수소차|아이오닉|테슬라|ev\d/i) ? 'ev' : has(/승합|화물/) ? 'van' : 'car', x = Calc.carAcqTax(a, k), nm = { light: '경차', ev: '전기차', van: '승합·화물차', car: '승용차' }[k]; return R('car-acq', { price: a, kind: k }, `${short(a)} ${nm} 취득세`, won(x.pay), [['세율', nf(x.rate * 100, 1) + '%'], ...(x.cut ? [['감면', won(x.cut)]] : [])], ['비영업용']); }
      void y; const n = homes ? Math.min(4, Math.max(1, homes.v)) : 1, adj = has(/조정/), m2 = sq ? sq.v : py ? Calc.toM2(py.v) : 0, small = sq ? !(sq.v > 85 || (sq.v === 85 && has(/초과|넘/))) : !(py && m2 > 112), fst = has(/생애\s*최초/), x = Calc.homeAcqTax(a, n, adj, small, fst, false);
      return R('home-acq-tax', { hprice: a, hhomes: n, hadj: adj ? 1 : 0, harea: small ? 1 : 0, hfirst: fst ? 1 : 0 }, `${short(a)} 집 취득세`, won(x.total), [['취득세율', nf(x.rate * 100, 2) + '%'], ['지방교육세', won(x.edu)], ...(x.relief ? [['감면', won(x.relief)]] : [])], [`${n}주택`, ...(n > 1 && !adj ? ['비조정지역'] : []), small ? '전용 85㎡ 이하' : '전용 85㎡ 초과', ...(fst ? ['생애최초 감면'] : ['감면 없음'])]);
    }
    if (has(/중도\s*상환/)) { const r = takeRate(1.2), e = span(), a = amount(); if (!a) return null; const x = Calc.prepayFee(a, r / 100, Math.min(e, 36), 36); return R('prepay', { repay: a, feeRate: r, feePeriod: 36, elapsed: Math.min(e, 36) }, `${short(a)} 중도상환수수료`, won(x.fee), [['남은 부과 기간', x.remain + '개월']], [...(rate === null ? ['수수료율 1.2%'] : []), '부과 기간 3년', ...(e ? [] : ['대출 직후'])]); }
    if (has(/군적금|장병내일/)) { const n = span() || 18, r = takeRate(5), a = amount(); if (!a || n > 24) return null; const br = [18, 20, 21, 24].find((b) => n <= b), x = Calc.military(a, r / 100, n); return R('military', { branch: br, months: n, monthly: a, rate: r }, `군적금 월 ${short(x.monthly)}, 전역 때`, won(x.total), [['정부 매칭지원금', won(x.match)], ['넣은 원금', won(x.paid)]], [`${n}개월`, ...(rate === null ? ['연 5%'] : [])]); }
    if (has(/이적|피파|fc|bp/i) && Ms()[0]) { const v = use(Ms()[0]).v, x = Calc.fcFee([{ price: BigInt(v) }], has(/pc방|피시방/i), has(/top/i)); return R('fc-transfer', { ftot: String(v), ...(has(/pc방|피시방/i) ? { fpc: 1 } : {}) }, `${Calc.korBP(BigInt(v))} BP 판매, 받는 금액`, Calc.korBP(x.receive) + ' BP', [['수수료', Calc.korBP(x.final) + ' BP']], has(/pc방|피시방/i) ? ['프리미엄 PC방 할인'] : ['할인·쿠폰 없음']); }

    // ── 급여 ──
    const NET = { tax: 'earned', pension: true, health: true, employ: true, family: 1, probation: false, absentDays: 0, juhyu: true };
    const min = has(/최저\s*(?:임금|시급)/) && !cash().find((p) => p.v >= 5000) ? YR || Calc.CUR : null;
    if (min && !first('hour') && !first('day')) { const Y = min, g = Y.minWage * 209; return R('wage', { hourly: Y.minWage, hours: 8, days: 5 }, `${Y.year}년 최저임금 월급(세전)`, won(g), [['시급', won(Y.minWage)]], ['주 40시간, 월 209시간'], { out: 'out' }); }
    if (!min && has(/시급/) && has(/연봉|월급/) && !after(/시급\s*/, ['money', 'num'])) { const w = pay(); if (!w) return null; return B(`${Math.round(w)}÷209`, `월급 ${short(w)}을 시급으로`, won, [], ['주 40시간, 월 209시간']); }
    const work = Ms()[0] && Ms()[0].v >= 5000 && Ms()[0].v <= 2e5 && first('hour') && (first('day') || has(/알바|월급|주\s*\d+\s*시간/));
    if (has(/시급|최저\s*임금/) || work) {
      const q = (min && { v: min.minWage }) || after(/시급\s*/, ['money', 'num']) || Ms()[0] || cash().find((p) => p.v >= 1000); if (!q || q.v < 1000 || q.v > 1e6) return null; use(q); const h = q.v, hs = of('hour'), wk = s.match(/주\s*(\d+)\s*시간/), hh = hs[0]; use(hh);
      if (hh && hh.v >= 100) return B(`${h}×${hh.v}`, `시급 ${won(h)}, ${nf(hh.v)}시간이면`, won); const D0 = first('day'), D = wk ? Math.min(5, Math.max(1, Math.ceil(hh.v / 8))) : D0 ? use(D0).v : 5, days = wk ? 5 : D, H = wk ? hh.v / 5 : hh ? hh.v : 8; if (H > 24 || H <= 0) return null; if (days > 7) return B(`${h}×${H}×${days}`, `시급 ${won(h)}, 하루 ${H}시간 ${days}일`, won, [], ['세금·주휴수당 제외']);
      const x = Calc.wage(h, H, days, NET); return R('wage', { hourly: h, hours: H, days }, `시급 ${won(h)} 월 실수령액`, won(x.net), [['월급(세전)', won(x.gross)], ['주휴수당(주)', won(x.rate * x.holidayHours)]], [...(hh ? [] : ['하루 8시간']), ...(D0 || wk ? (wk ? ['주 5일로 나눔'] : []) : ['주 5일']), '4대보험·소득세 공제']);
    }
    if (has(/일당/)) { const q = Ms()[0] || cash()[0], d = first('day'); if (!q) return null; use(q); const v = big(q), wk = /주\s*\d\s*일/.test(s); if (!d) return null; use(d); return wk ? B(`${v}×${d.v}×365÷7÷12`, `일당 ${short(v)}, 주 ${d.v}일이면 한 달`, won, [], ['세금 제외']) : B(`${v}×${d.v}`, `일당 ${short(v)}, ${d.v}일이면`, won, [], ['세금 제외']); }
    if (has(/주급/)) { const a = amount(); return a ? B(`${a}×365÷7÷12`, `주급 ${short(a)}이면 한 달`, won, [], ['세금 제외']) : null; }
    if (first('hour') && first('day') && P.length === 2) { const h = use(first('hour')), d = use(first('day')); return B(`${h.v}×${d.v}`, `하루 ${h.v}시간씩 ${d.v}일`, (v) => nf(v, 1) + '시간'); }
    if (has(/퇴직금/)) { let days = 0; if (d1) days = Calc.dday(d1, T0).diff; else days = Math.round((span() / 12) * 365); const yearly = has(/연봉/), w = pay(); if (!w || !days) return null; const w3 = Math.round(w * 3), x = Calc.severance(w3, 92, days, 0, 0); if (!x.eligible) return null; return R('severance', { wage3m: w3, days3m: 92, serviceDays: days }, '예상 퇴직금(세전)', won(x.amount), [['1일 평균임금', won(x.daily)]], [yearly ? `월급 ${short(w)}(연봉÷12) 기준` : `월급 ${short(w)} 기준`, '상여·연차수당 없음']); }
    if (has(/(?:이자|배당금?|배당)/) && has(/세후|세금/) && !has(/대출|적금|예금/) && Ms()[0]) { const a = use(Ms()[0]).v, v = Calc.percent.apply(a, -15.4); return R('percent', { p4a: a, p4b: -15.4 }, `${short(a)}에서 세금 15.4% 떼면`, won(v), [['떼는 세금', won(a - v)]], ['이자·배당 원천징수 15.4%'], { out: 'o4' }); }

    // ── 퍼센트·부가세 ──
    const src = s, f = (v, w) => (w ? won(v) : nf(v, 4)), pc = of('pct');
    if (has(/법칙/) && pct) { use(pct); P.forEach((p) => { if (p.v === 72) p.u = 1; }); return rate > 0 ? B(`72÷${rate}`, `연 ${rate}%면 두 배가 되는 데`, (v) => '약 ' + nf(v, 1) + '년', [], ['72의 법칙']) : null; }
    if (has(/마진/) && has(/원가/) && !pct) { const c = after(/원가\s*/, ['money', 'num']), p = after(/(?:판매가|판가|정가|팔면)\s*/, ['money', 'num']); if (!c || !p || !(p.v > 0)) return null; use(c); use(p); return B(`(${p.v}−${c.v})÷${p.v}×100`, `원가 ${nf(c.v)}, 판매가 ${nf(p.v)} 마진율`, (v) => nf(v, 2) + '%', [['남는 돈', won(p.v - c.v)]], ['판매가 기준']); }
    if (has(/부가세|부가가치세|vat|세금\s*계산서/i) && !has(/복비|중개/)) { if (rate === 10) use(pct); const q = Ms()[0] || cash()[0]; if (!q) return null; use(q); const a = q.v, inc = has(/포함|합계|빼|제외/) && !has(/공급가|별도|포함하면|포함해서|더하/), x = Calc.vat(a, inc ? 'total' : 'supply'); return R('vat', { mode: inc ? 'total' : 'supply', amount: a }, inc ? '공급가액' : '합계금액', won(inc ? x.supply : x.total), [['부가세(10%)', won(x.tax)]], [inc ? '부가세가 포함된 금액으로 계산' : '부가세를 뺀 공급가로 계산']); }
    const c2 = cash(), sal = has(/연봉|월급/), amt = (p) => (sal ? big(p) : p.v);
    if (c2.length === 2 && !pct && !first('year') && !first('month') && has(/%|할인율|인상률|증가율|감소율|수익률|증감률|상승률/) && !has(/의\s*몇/)) { const [x, y] = c2.map((p) => amt(use(p))), w = c2.some((p) => p.k === 'money') || sal, v = Calc.percent.change(x, y); return R('percent', { p3a: x, p3b: y }, `${f(x, w)}에서 ${f(y, w)}으로`, nf(Math.abs(v), 2) + '%', [[v < 0 ? '줄었어요' : '늘었어요', f(Math.abs(y - x), w)]], [], { out: 'o3' }); }
    if (c2.length === 2 && !pct && has(/의\s*몇\s*%|의\s*몇\s*퍼|몇\s*%/)) { const [x, y] = c2.map((p) => use(p).v), w = c2.some((p) => p.k === 'money'); return R('percent', { p2a: x, p2b: y }, `${f(x, w)}은 ${f(y, w)}의`, nf(Calc.percent.ratio(x, y), 4) + '%', [], [], { out: 'o2' }); }
    if (pct && !first('year') && !first('month') && !has(/대출|예금|적금|이자|마통|할부|전환|월세|파킹|중개|복비/)) {
      const q = Ms()[0] || c2.find((p) => !(p.k === 'num' && p.v < 1)), w = q && (q.k === 'money' || sal || /원/.test(src)), sale = (label, v, sub) => R('x-sale', {}, label, v, sub, [], { h: '/app/#sale' }); if (!q) return null; use(q); use(pct); const a = amt(q);
      if (has(/할인|세일|깎|싸게|쿠폰|적립/) && has(/원가|정가\s*(?:는|얼마)?\s*$|할인\s*전|원래/) && !/원가\s*\d|정가\s*\d/.test(s)) { if (rate >= 100) return null; const v = a / (1 - rate / 100); return sale(`${rate}% 할인해서 ${f(a, w)}이면 원래 가격`, f(v, w), [['깎인 금액', f(v - a, w)]]); }
      if (has(/할인|세일|깎|싸게|쿠폰/)) { let v = a; const seq = pc.map((p) => use(p).v), cp = cash().filter((p) => p.k === 'money'); seq.forEach((r) => { v *= 1 - r / 100; }); cp.forEach((p) => { use(p); v -= p.v; }); if (seq.length > 1 || cp.length) return v > 0 ? sale(`${f(a, w)}에서 ${seq.map((r) => r + '%').join(', ')}${cp.length ? ', ' + cp.map((p) => won(p.v)).join(', ') : ''} 할인`, f(v, w), [['깎이는 금액', f(a - v, w)]]) : null; }
      const down = has(/할인|세일|깎|싸게|내리|내려|인하|감소|빼|줄|손실|하락/), up = has(/인상|오르|올라|올리|증가|더하|늘|수익|상승|추가/);
      if (down || up) { const v = Calc.percent.apply(a, down ? -rate : rate); return R('percent', { p4a: a, p4b: down ? -rate : rate }, `${f(a, w)}${down || has(/인상|오르|올/) ? '에서' : '에'} ${rate}% ${down ? (has(/할인|세일|깎|싸게/) ? '할인' : '빼면') : has(/인상|오르|올/) ? '인상' : '더하면'}`, f(v, w), [[down ? (has(/할인|세일|깎|싸게/) ? '깎이는 금액' : '줄어드는 금액') : '늘어나는 금액', f(Math.abs(v - a), w)]], [], { out: 'o4' }); }
      if (!sal && !has(/세후|실수령/)) { const v = Calc.percent.of(a, rate); return R('percent', { p1a: a, p1b: rate }, `${f(a, w)}의 ${rate}%`, f(v, w), /의\s*\d[\d.,]*\s*%|%\s*(?:는|은)/.test(src) ? [] : [['빼면', f(a - v, w)], ['더하면', f(a + v, w)]], [], { out: 'o1' }); }
    }

    // ── 연봉·월급 실수령 ──
    if (has(/연봉|실수령|월급|세후|세전|사대보험/) && !has(/대출|적금|한도|주담대/)) {
      const fam = after(/(?:부양\s*가족|가족)\s*/, ['people', 'num']) || (has(/가족/) && first('people')), kid = after(/(?:자녀|아이)\s*/, ['people', 'num']); if (kid) use(kid); if (fam && fam !== kid) use(fam); const F = fam && fam !== kid ? Math.max(1, Math.min(11, fam.v)) : 1, K = kid ? Math.min(10, kid.v) : 0, Y = YR || Calc.CUR;
      const NT = has(/식대\s*(?:없|빼|제외)|비과세\s*(?:없|0)/) ? 0 : 2e5, ntx = NT ? '비과세 식대 월 20만 원' : '비과세 없음'; const inv = has(/받으려면|받으면|이면\s*(?:연봉|세전)|되려면/) && has(/세후|실수령/) && has(/연봉|세전|월급/), q = Ms()[0] || cash()[0]; if (!q) return null; use(q); const v = big(q); if (inv && v >= 1e6 && v <= 5e7) { let lo = v * 12, hi = v * 24; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (Calc.salary(mid, 2e5, F, K, Y).net < v) lo = mid; else hi = mid; } const an = Math.ceil(hi / 1e4) * 1e4, x = Calc.salary(an, 2e5, F, K, Y); return R('salary', { year: String(Y.year), annual: an, nontax: 200000, family: F, kids: K }, `월 ${short(v)} 받으려면 연봉`, short(an), [['월 실수령액', won(x.net)]], ['비과세 식대 월 20만 원', F > 1 ? `부양가족 본인 포함 ${F}명` : '부양가족 본인 1명'], { chk: won(x.net) }); }
      const mon = !has(/연봉/) || /월급\s*\d/.test(s) ? has(/월급|월\s*\d|사대보험/) || v <= 2e7 : false; if (mon && has(/연봉(?:으로|은|이|\s*얼마|\s*$)/) && !has(/세후|실수령/)) return B(`${v}×12`, `월급 ${short(v)}이면 연봉`, won); const a = mon ? v * 12 : v; if (a < 1e6 || a > 1e10) return null;
      const x = Calc.salary(a, NT, F, K, Y), ins = x.pension + x.health + x.care + x.employ, who = mon ? '월급 ' + short(a / 12) : '연봉 ' + short(a), one = has(/국민연금/) ? ['국민연금', x.pension] : has(/건강보험|건보/) ? ['건강보험', x.health] : has(/고용보험/) ? ['고용보험', x.employ] : null; return R('salary', { year: String(Y.year), annual: a, nontax: NT, family: F, kids: K }, `${who} ${one ? one[0] + ', 한 달에' : '실수령액'}`, won(one ? one[1] : x.net), [...(one ? [['월 실수령액', won(x.net)]] : []), ...(has(/보험|연금/) ? [['4대보험', won(ins)]] : []), ['월 공제', won(x.deduct)], ['연 실수령', won(x.netYear)]], [...(YR ? [`${Y.year}년 기준`] : []), ntx, F > 1 ? `부양가족 본인 포함 ${F}명` : '부양가족 본인 1명', ...(K ? [`자녀 ${K}명`] : [])], { chk: won(x.net) });
    }

    // ── 전월세·중개 ──
    if (has(/복비|중개/)) {
      const rent = after(/(?<!전)월세\s*/, ['money', 'num']), dep = after(/(?:보증금|전세)\s*/, ['money', 'num']), le = has(/전세|월세|임대|보증금/), vat = has(/부가세/), kind = has(/오피스텔/) ? 'officetel' : has(/상가|토지|땅|사무실|공장/) ? 'other' : 'house', nk = { house: '주택', officetel: '오피스텔', other: '상가·토지' }[kind], va = vat ? '부가세 포함' : '부가세 별도'; [first('py'), first('sqm')].forEach((p) => p && use(p));
      if (rent && rent !== dep) { use(rent); if (dep) use(dep); const r = big(rent), d = dep ? big(dep) : cash()[0] ? big(use(cash()[0])) : 0, x = Calc.brokerage(kind, 'lease', 0, d, r, vat); return R('brokerage', { kind, deal: 'lease', deposit: d, rent: r, vat: vat ? 1 : 0 }, `보증금 ${short(d)}, 월세 ${short(r)} 중개보수 상한`, won(x.total), [['거래금액', short(x.amount)], ['상한 요율', nf(x.rate * 100, 1) + '%']], [nk, va]); }
      const p = amount(); if (!p) return null; const x = Calc.brokerage(kind, le ? 'lease' : 'sale', le ? 0 : p, le ? p : 0, 0, vat); return R('brokerage', { kind, deal: le ? 'lease' : 'sale', ...(le ? { deposit: p } : { price: p }), vat: vat ? 1 : 0 }, `${short(p)} ${le ? '전세' : '매매'} 중개보수 상한`, won(x.total), [['상한 요율', nf(x.rate * 100, 1) + '%']], [nk, va]);
    }
    if (has(/월세|전환/) && !has(/대출/)) {
      const rent = after(/(?<!전)월세\s*/, ['money', 'num']), dep = after(/(?:보증금|전세)\s*/, ['money', 'num']), bs = has(/기준\s*금리/) && rate !== null ? takeRate(0) : null, lr = bs !== null ? bs + 2 : rate !== null && rate > 2 && rate <= 10 ? takeRate(0) : null, baseRate = lr ? +(lr - 2).toFixed(2) : 3.25, L = Calc.rentConvert(1e8, baseRate / 100).legalRate, as = lr ? [`전환율 ${lr}%`] : ['법정 전환율'];
      if (rent && has(/전세/)) { use(rent); const r = big(rent), d = dep && dep !== rent ? big(use(dep)) : 0, more = Math.round((r * 12) / L); return R('rent', { convert: more, ...(lr ? { baseRate } : {}) }, d ? `보증금 ${short(d)}, 월세 ${short(r)}을 전세로` : `월세 ${short(r)}을 전세로`, won(d + more), [['적용 전환율', nf(L * 100, 2) + '%']], as, { chk: won(Calc.rentConvert(more, baseRate / 100).monthly) }); }
      const p = amount(); if (!p) return null; const x = Calc.rentConvert(p, baseRate / 100); return R('rent', { convert: p, ...(lr ? { baseRate } : {}) }, `보증금 ${short(p)} → 월세 상한`, won(x.monthly), [['적용 전환율', nf(x.legalRate * 100, 2) + '%']], as);
    }

    // ── 저축·투자 ──
    if (has(/청년\s*(?:도약|미래|희망)|isa|연금저축|irp/i)) return null; // 정부 기여금·세제가 따로 있는 상품은 일반 적금으로 답하지 않는다
    const each = P.some((p) => p.z) || has(/매달\s*\d|매월\s*\d|월\s*\d|달마다|한\s*달에\s*\d/), mos = P.reduce((a, p) => a + (p.k === 'year' ? p.v * 12 : p.k === 'month' ? p.v : 0), 0), save = has(/적금|예금|정기|파킹|저축/) || (each && rate === null && mos <= 36 && has(/모으|모을/));
    if (has(/모으|모을|만들기|만들려|목표/) && !each && !save) { const mo = span(), r = takeRate(3.5), t = amount(); if (!t || mo < 12 || mo > 600) return null; const y = +(mo / 12).toFixed(4), x = Calc.goal(t, y, r / 100, 0); return R('goal', { target: t, years: y, rate: r, initial: 0 }, `${short(t)} 모으기, 매달`, won(x.monthly), [['넣는 돈', won(x.paid)], ['이자로 채움', won(Math.max(0, x.interest))]], rate === null ? ['연 3.5%'] : []); }
    if (save) { const n0 = span(), n = n0 || 12; if (!n0 && rate === null) return null; const r = takeRate(3.5), dep = !has(/적금/) && !(each && !has(/예금/)), q = Ms()[0] || cash()[0]; if (!q || n > 120) return null; use(q); const a = big(q), t0 = has(/비과세/), cp = has(/복리/) ? 'monthly' : 'simple', x = (dep ? Calc.deposit : Calc.savings)(a, r / 100, n, cp, t0 ? 0 : 0.154); return R('savings', { kind: dep ? 'deposit' : 'savings', amount: a, rate: r, months: n, compound: cp, tax: t0 ? '0' : '0.154' }, `${dep ? '예금' : '적금 월'} ${short(a)}, ${n}개월 뒤`, won(x.total), [['세후 이자', won(x.net)]], [...(rate === null ? ['연 3.5%'] : []), ...(n0 ? [] : ['12개월']), cp === 'simple' ? '단리' : '월복리', t0 ? '비과세' : '이자 세금 15.4%']); }
    const loanish = has(/대출|주담대|빌리|갚|상환|마통|마이너스|이자/);
    if (has(/단리/) && !loanish) { const n = span(), r = takeRate(3.5), a = amount(); if (!a || !n) return null; return B(`${a}+${a}×${r}%×${n}÷12`, `${short(a)}, ${r}% 단리 ${n}개월 뒤`, won, [['이자', won((a * r * n) / 1200)]], ['세금 제외']); }
    if ((has(/복리|투자|굴리|불리|뒤|후/) || each) && !loanish && !has(/할부/)) { const mo = span(), r = takeRate(5), c = cash().filter((p) => p.k === 'money' || p.v >= 10); if (!c.length || mo < 12 || mo > 720 || mo % 12) return null; const y = mo / 12, v = c.slice(0, 2).map((p) => big(use(p))), i = v.length > 1 ? v[0] : each ? 0 : v[0], a = v.length > 1 ? v[1] : each ? v[0] : 0, x = Calc.compound(i, a, r / 100, y, 'monthly', 0); return R('compound', { initial: i, monthly: a, rate: r, years: y, freq: 'monthly', tax: '0' }, `${y}년 뒤 금액`, won(x.total), [['넣은 원금', won(x.paid)], ['불어난 이자', won(x.net)]], [...(rate === null ? ['연 5%'] : []), '월복리', '세금 제외']); }

    // ── 할부·대출 ──
    if (has(/할부/)) {
      const n = span(), dn2 = s.match(/선납(?:금)?\s*/), dp = dn2 && after(/선납(?:금)?\s*/, ['money', 'num', 'pct']); if (dp) use(dp); const free = has(/무이자/), rp = P.find((p) => p.k === 'pct' && !p.u); if (rp) use(rp); const r0 = free ? 0 : rp ? rp.v : null, a = amount(); if (!a || !n) return null;
      if (has(/자동차|승용차|중고차|신차|(?:^|\s)차(?=\s)/) && !has(/주차/)) { if (n < 6 || n > 120) return null; const r = r0 ?? 5.9, pm = dp && dp.k === 'pct', down = !dp ? 0 : pm ? Math.round((a * dp.v) / 100) : big(dp), x = Calc.carLoan(a, down, r / 100, n); return R('car-loan', { price: a, downMode: pm ? 'pct' : 'won', ...(pm ? { downPct: dp.v } : { down }), rate: r, months: n }, `자동차 할부 ${n}개월, 매달`, won(x.monthly), [['총 이자', won(x.totalInterest)]], [...(r0 === null ? ['연 5.9%'] : []), down ? `선납금 ${short(down)}` : '선납금 없음']); }
      if (n < 2 || n > 36) return null; const r = r0 ?? 15, x = Calc.installment(a, r / 100, n); return R('installment', { amount: a, feeRate: r, months: n }, `${n}개월 할부 첫 달`, won(x.first), [['총 수수료', won(x.totalFee)]], free ? ['무이자'] : r0 === null ? ['수수료율 연 15%'] : []);
    }
    if ((loanish || (rate !== null && (first('year') || first('month')))) && !has(/갈아타|대환|연체|한도|얼마\s*빌|이면\s*대출\s*얼마/)) {
      const yi = has(/연\s*이자/), lone = yi || has(/한\s*달\s*이자|(?<!개)월\s*이자|이자만|이자\s*(?:얼마)?\s*$|매달\s*이자/), mo = span() || (yi ? 12 : 0), r = takeRate(4.5), p = amount(); if (!p || r > 100 || (lone && rate === null)) return null; const way = has(/원금\s*균등/) ? 'equal-principal' : has(/만기|일시|거치|(?:뒤|후)에?\s*갚|마통|마이너스|이자만|전세\s*(?:자금\s*)?대출/) || (lone && !mo) ? 'bullet' : 'equal-payment', nm = { 'equal-payment': '원리금균등', 'equal-principal': '원금균등', bullet: '만기일시' }[way], as = rate === null ? ['연 4.5%'] : [];
      if (lone && mo && !has(/이자만|한\s*달|(?<!개)월\s*이자|매달/) && way !== 'equal-principal') return B(`${p}×${r}%×${mo}÷12`, `${short(p)} ${r}%, ${mo % 12 ? mo + '개월' : mo / 12 + '년'} 이자`, won, [['한 달 이자', won((p * r) / 1200)]], ['만기일시상환']);
      if (lone || (way === 'bullet' && has(/마통|마이너스/))) { const x = Calc.loan(p, r / 100, Math.max(12, mo || 12), 'bullet'); return R('loan', { principal: p, rate: r, years: +(Math.max(12, mo || 12) / 12).toFixed(4), schedMethod: 'bullet' }, `${short(p)} ${r}% 한 달 이자`, won(x.first), [['1년 이자', won((p * r) / 100)]], [...as, '만기일시상환']); }
      const M = mo || (way === 'bullet' ? 24 : 360); if (M > 480) return null; if (M < 12) { const x = Calc.loan(p, r / 100, M, way); return B(way === 'bullet' ? `${p}×${r}%÷12` : `${p}×${r / 100}÷12÷(1−(1+${r / 100}÷12)^(0−${M}))`, `${short(p)} 대출 첫 달 상환액`, () => won(x.first), [['총 이자', won(x.totalInterest)]], [...as, `${M}개월`, nm]); }
      const x = Calc.loan(p, r / 100, M, way); return R('loan', { principal: p, rate: r, years: +(M / 12).toFixed(4), schedMethod: way }, `${short(p)} 대출 첫 달 상환액`, won(x.first), [['총 이자', won(x.totalInterest)], ['총 상환액', won(x.totalPayment)]], [...as, ...(mo ? [] : [M / 12 + '년']), nm]);
    }
    return null;
  }
  /* ── 랜덤 예문: 주제마다 말투·금액·기간을 섞어 만든다. q = 입력 칸에 쓰는 말, t = 화면에 뜨는 제목 ── */
  const rn = (a, b, st = 1) => +(a + Math.floor(Math.random() * (Math.floor((b - a) / st + 1e-9) + 1)) * st).toFixed(4), of = (l) => l[Math.floor(Math.random() * l.length)];
  const eok = () => of([rn(3, 9) * 1e7, rn(10, 60) * 1e7, rn(1, 9) * 1e8]), mw = (v) => short(v), c0 = (n) => nf(n);
  const GEN = {
    loan: () => { const p = eok(), r = rn(3, 6.5, 0.1), y = of([5, 10, 15, 20, 25, 30, 35, 40]); return of([[`${mw(p)} ${r}% ${y}년`, `${mw(p)} 대출 첫 달 상환액`], [`${mw(p)} 대출 ${y}년`, `${mw(p)} 빌리면 매달 갚는 돈`], [`${mw(p)} 주담대 ${r}% ${y}년`, `${mw(p)} 주담대, 한 달에 얼마?`], [`${mw(p)} 원금균등 ${r}% ${y}년`, `${mw(p)} 원금균등 첫 달 상환액`]]); },
    salary: () => { const a = rn(2800, 15000, 100), w = rn(210, 900, 10); return of([[`연봉 ${a}`, `연봉 ${mw(a * 1e4)} 실수령액`], [`연봉 ${mw(a * 1e4)} 세후`, `연봉 ${mw(a * 1e4)}, 통장에 찍히는 돈`], [`월급 ${w}`, `월급 ${mw(w * 1e4)} 세후 금액`], [`월급 ${w}만원 실수령`, `월급 ${mw(w * 1e4)}, 실제로 받는 돈`]]); },
    savings: () => { const m = rn(10, 200, 5), n = of([6, 12, 24, 36]), r = rn(2, 6, 0.1), d = rn(3, 100) * 1e6; return of([[`적금 월 ${m}만 ${n}개월 ${r}%`, `매달 ${m}만원 적금, 만기에 받는 돈`], [`예금 ${mw(d)} ${n}개월 ${r}%`, `예금 ${mw(d)} 만기 금액`], [`적금 월 ${m}만원 ${n}개월`, `적금 ${n}개월 부으면 받는 돈`]]); },
    compound: () => { const m = rn(10, 200, 10), y = rn(5, 30), r = rn(3, 9), p = rn(5, 100, 5) * 1e6; return of([[`매달 ${m}만원 ${y}년 ${r}%`, `매달 ${m}만원씩 ${y}년 모으면`], [`${mw(p)} 복리 ${r}% ${y}년`, `${mw(p)}, 복리로 ${y}년 뒤`]]); },
    goal: () => { const p = of([1e7, 2e7, 3e7, 5e7, 7e7, 1e8, 2e8, 3e8, 5e8, 1e9]), y = rn(1, 20); return [`${mw(p)} 모으기 ${y}년`, of([`${y}년 안에 ${mw(p)} 모으려면 매달`, `${mw(p)} 모으기, 한 달에 얼마?`])]; },
    area: () => { const a = of([49, 59, 74, 84, 101, 114, 135, rn(20, 200)]), p = rn(7, 70); return of([[`${a}㎡ 몇 평`, `${a}㎡는 몇 평일까`], [`${p}평`, `${p}평은 몇 ㎡일까`]]); },
    percent: () => { const a = rn(1, 60) * 1e4 + of([0, 5000, 9000]), r = of([5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70]), b = rn(20, 5000, 10), k = rn(2, 95); return of([[`${c0(a)}원 ${r}% 할인`, `${c0(a)}원짜리 ${r}% 할인가`], [`${c0(b)}의 ${k}%`, `${c0(b)}의 ${k}%는 얼마`], [`${c0(a)}원 ${rn(2, 15)}% 인상`, `${c0(a)}원이 오르면`]]); },
    wage: () => { const h = Calc.CUR.minWage + rn(0, 60) * 100, H = rn(4, 9), d = rn(2, 6); return of([[`시급 ${c0(h)}원 하루 ${H}시간 주 ${d}일`, `주 ${d}일 ${H}시간 알바 월급`], [`시급 ${c0(h)}원`, `시급 ${c0(h)}원이면 한 달에`]]); },
    severance: () => { const w = rn(210, 700, 10), y = rn(1, 25); return [`월급 ${w} ${y}년 퇴직금`, of([`${y}년 다니고 받는 퇴직금`, `월급 ${mw(w * 1e4)}, ${y}년 근무 퇴직금`])]; },
    vat: () => { const a = rn(3, 900) * 1e4; return of([[`${mw(a)} 부가세 포함`, `부가세 포함 ${mw(a)}, 공급가액은`], [`${mw(a)} 부가세`, `공급가 ${mw(a)}에 부가세 더하면`]]); },
    rent: () => { const p = rn(3, 60) * 1e7; return [`보증금 ${mw(p)} 월세로 전환`, `전세 ${mw(p)}을 월세로 바꾸면`]; },
    brokerage: () => { const p = rn(10, 150) * 1e7; return of([[`${mw(p)} 매매 복비`, `${mw(p)} 집 살 때 복비`], [`${mw(p)} 전세 복비`, `전세 ${mw(p)} 중개수수료`]]); },
    installment: () => { const p = rn(3, 60) * 1e5, n = of([3, 6, 10, 12, 18, 24]); return [`${mw(p)} ${n}개월 할부`, `${mw(p)} ${n}개월 할부 첫 달`]; },
    'car-loan': () => { const p = rn(12, 80) * 1e6, n = of([24, 36, 48, 60, 72]); return [`자동차 ${mw(p)} 할부 ${n}개월`, `${mw(p)} 차, 할부로 사면 매달`]; },
    electricity: () => { const k = rn(120, 780, 10); return of([[`${k}kwh`, `한 달 ${k}kWh 쓴 전기요금`], [`8월 ${k}kwh`, `여름에 ${k}kWh 쓰면`]]); },
    'car-tax': () => { const c = of([998, 1368, 1598, 1999, 2497, 2999, 3470, 3778]), y = rn(1, 12); return [`${c}cc ${y}년`, `${c0(c)}cc ${y}년 된 차 자동차세`]; },
    bmi: () => { const h = rn(150, 192), w = rn(43, 105); return [`키 ${h} 몸무게 ${w}`, `키 ${h}cm에 ${w}kg이면`]; },
    dday: (now) => { const y = now.getFullYear(), L = [['3월 새 학기', 3, 2], ['어린이날', 5, 5], ['광복절', 8, 15], ['한글날', 10, 9], ['크리스마스', 12, 25], ['화이트데이', 3, 14], ['근로자의 날', 5, 1], ['현충일', 6, 6], ['7월 첫날', 7, 1], ['새해 첫날', 1, 1]], [n, m, d] = of(L), t = new Date(y, m - 1, d), Y = t <= now ? y + 1 : y; return [`${Y}-${pad(m)}-${pad(d)}까지 며칠`, `${n}까지 며칠 남았을까`]; },
    age: (now) => { const y = rn(now.getFullYear() - 75, now.getFullYear() - 2), m = rn(1, 12), d = rn(1, 28); return [`${y}-${pad(m)}-${pad(d)} 나이`, `${y}년 ${m}월생 만 나이`]; },
    basic: () => { const a = rn(12, 980), b = rn(3, 99), c = rn(2, 60); return of([[`${a}*${b}`, `${a} 곱하기 ${b}`], [`(${a}+${b})*${c}`, '괄호가 있는 계산'], [`${a * b}/${b}`, `${c0(a * b)} 나누기 ${b}`]]); },
    winrate: () => { const w = rn(8, 95), l = rn(5, 90); return of([[`${w}승 ${l}패`, `${w}승 ${l}패면 승률은`], [`${w}승 ${rn(1, 6)}무 ${l}패`, '무승부가 있는 승률']]); },
    avgprice: () => { const a = rn(8, 90) * 1000, b = Math.round((a * rn(55, 90)) / 100 / 100) * 100, x = rn(5, 60, 5), y = rn(5, 60, 5); return [`${c0(a)}원 ${x}주 ${c0(b)}원 ${y}주`, of(['물타기한 뒤 평단가', `${c0(a)}원에 사고 ${c0(b)}원에 더 사면`])]; },
    stairs: () => { const h = rn(2300, 4200, 50); return [`층고 ${h} 계단`, `층고 ${nf(h / 1000, 2)}m면 계단 몇 단`]; },
    slope: () => { const d = rn(3, 45), p = rn(2, 40); return of([[`경사 ${d}도`, `경사 ${d}도는 몇 %`], [`경사 ${p}%`, `경사 ${p}%는 몇 도`]]); },
    'annual-leave': () => { const y = rn(1, 25); return [`${y}년 근무 연차`, `${y}년 다니면 연차 며칠`]; },
    'parental-leave': () => { const w = rn(210, 520, 10), n = of([3, 6, 9, 12]); return [`월급 ${w} 육아휴직 ${n}개월`, `육아휴직 ${n}개월 동안 받는 돈`]; },
    unemployment: () => { const w = rn(210, 500, 10), y = rn(1, 12); return [`월급 ${w} ${y}년 실업급여`, `${y}년 일하고 받는 실업급여`]; },
    dsr: () => { const a = rn(3500, 12000, 100), p = rn(10, 50) * 1e7; return [`연봉 ${a} 대출 ${mw(p)} DSR`, `연봉 ${mw(a * 1e4)}에 ${mw(p)} 대출 DSR`]; },
    'freelance-tax': () => { const a = rn(6, 35) * 1e6; return [`프리랜서 ${mw(a)} 환급`, `프리랜서 ${mw(a)} 벌면 세금 환급`]; },
    'home-acq-tax': () => { const p = rn(20, 150) * 1e7; return [`${mw(p)} 아파트 취득세`, `${mw(p)} 집 사면 취득세`]; },
    'car-acq': () => { const p = rn(13, 90) * 1e6, k = of(['자동차', '전기차', '경차']); return k === '경차' ? [`경차 ${mw(rn(13, 20) * 1e6)} 취득세`, '경차 살 때 내는 취득세'] : [`${k} ${mw(p)} 취득세`, `${mw(p)} ${k} 취득세`]; },
    prepay: () => { const p = rn(1, 40) * 1e7, e = rn(1, 32); return [`${mw(p)} 중도상환 ${e}개월`, `${e}개월 만에 ${mw(p)} 미리 갚으면`]; },
    military: () => { const a = rn(20, 55, 5), n = of([18, 20, 21]); return [`군적금 월 ${a}만 ${n}개월`, `군적금 월 ${a}만원, 전역 때 받는 돈`]; },
    'fc-transfer': () => { const a = rn(1, 95) * of([1e7, 1e8, 1e9]); return of([[`${mw(a).replace('원', '')} 이적시장 수수료`, '이적시장에 팔면 받는 BP'], [`${mw(a).replace('원', '')} 이적시장 pc방`, 'PC방에서 팔면 받는 BP']]); },
  };
  GEN.split = () => { const n = rn(2, 8), a = rn(12, 240) * 1000 + of([0, 0, 500]); return of([[`${c0(a)}원 ${n}명`, `${c0(a)}원, ${n}명이 나눠 내면`], [`${mw(Math.round(a / 1e4) * 1e4)} ${n}명`, `밥값 ${mw(Math.round(a / 1e4) * 1e4)}, ${n}명이면 한 사람`]]); };
  const SLUG = { split: 'basic' }, EVERY = ['split', 'percent', 'salary', 'loan', 'dday', 'savings', 'wage', 'area', 'vat', 'electricity']; // 처음 뜨는 카드는 누구나 쓰는 주제로
  /** 서로 다른 주제의 예문 n 개. seen 에 든 예문은 피한다. 답이 나오는 것만 돌려준다 */
  function random(n, { seen = [], now } = {}) {
    const day = now || new Date(), out = [], S = new Set(seen), names = Object.keys(GEN); for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
    const late = names.filter((k) => seen.slice(0, 9).some((q) => { const a = ask(q, day); return a && a.slug === (SLUG[k] || k); })), order = [...names.filter((k) => !late.includes(k)), ...late]; { const i = order.findIndex((k) => EVERY.includes(k)); order.unshift(...order.splice(i, 1)); } // 바로 전에 나온 주제는 뒤로
    for (const k of order) { if (out.length >= n) break; for (let t = 0; t < 6; t++) { const [q, title] = GEN[k](day); if (S.has(q)) continue; const a = ask(q, day); if (a && a.slug === (SLUG[k] || k)) { out.push({ q, t: title, a }); break; } } }
    return out;
  }
  const href = (a) => { if (a.h) return a.h; const q = new URLSearchParams(a.params).toString(); return `/${a.slug}/${q ? '?' + q : ''}`; };
  const api = { ask, money, href, short, random, GEN, SLUG, EX: ['3억 4.5% 30년', '연봉 5000', '적금 월 50만 2년 4%', '84㎡ 몇 평', '12만원 15% 할인'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CalcAsk = api;
})(this);
