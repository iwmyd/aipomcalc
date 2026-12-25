/* 한 줄 계산 — "3억 4.5% 30년", "연봉 5000" 같은 말을 규칙으로 읽어 계산 엔진(calc.js)으로 바로 답한다. 서버·AI 를 쓰지 않는다.
 * 반환 { slug, params, label, value, sub:[[이름, 값]], assume:[적지 않아서 가정한 것] } 또는 null.
 * params 는 그 계산기 입력 칸 이름 그대로 — 답과 계산기 화면의 대표 값이 같은지 test/ask.test.js 가 대조한다. */
(function (root) {
  'use strict';
  const Calc = typeof module !== 'undefined' && module.exports ? require('./calc.js') : root.Calc;
  const nf = (v, d = 0) => (+v.toFixed(d)).toLocaleString('ko-KR', { maximumFractionDigits: d });
  const won = (v) => Math.round(v).toLocaleString('ko-KR') + '원';
  const short = (v) => { const e = Math.floor(v / 1e8), m = Math.round((v % 1e8) / 1e4); return v < 1e4 ? won(v) : (e ? nf(e) + '억' : '') + (e && m ? ' ' : '') + (m ? nf(m) + '만' : '') + '원'; };
  const UNIT = { 억: 1e8, 천만: 1e7, 백만: 1e6, 십만: 1e5, 만: 1e4, 천: 1e3, 백: 100 };
  const MONEY = /(?:\d[\d,]*(?:\.\d+)?\s*(?:억|천만|백만|십만|만|천|백)\s*)+(?:\d[\d,]*(?![\d.%]))?\s*원?|\d[\d,]*(?:\.\d+)?\s*원/g;
  /** "1억 5천만원"·"3억5천"·"1억5000"·"1,200,000원" → 숫자. 억 뒤에 단위 없이 붙은 수는 만 단위로 읽는다 */
  function money(t) {
    let sum = 0, man = false; const eok = /억/.test(t);
    for (const m of t.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(억|천만|백만|십만|만|천|백)?/g)) {
      const n = Number(m[1].replace(/,/g, '')), u = m[2]; let k = u ? UNIT[u] : 1;
      if (eok && !man && ((!u && n >= 10 && n < 1e4) || u === '천' || u === '백')) k *= 1e4; // 3억 5천 = 3억 5천만
      if (u && /만/.test(u)) man = true;
      sum += n * k;
    }
    return Math.round(sum);
  }
  const pad = (n) => String(n).padStart(2, '0'), iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  function ask(raw, now) {
    const today = now || new Date(); let s = ' ' + String(raw || '').trim().replace(/[?？!。]/g, ' ').replace(/퍼센트|프로(?!젝)/g, '%').replace(/\s+/g, ' ') + ' ';
    if (s.length < 3 || s.length > 80 || !/\d/.test(s)) return null;
    const has = (re) => re.test(s), R = (slug, params, label, value, sub = [], assume = []) => ({ slug, params, label, value, sub, assume });
    const cut = (re) => { const m = s.match(re); if (m) s = s.replace(m[0], ' '); return m; };

    // 사칙연산
    if (/^[\d\s.,+\-*/×÷x()^]+$/.test(s) && /\d\)?\s*[+\-*/×÷x^]\s*\(?\d/.test(s) && !/\d{4}-\d{1,2}-\d{1,2}/.test(s)) { try { const e = s.trim().replace(/,/g, '').replace(/\*|x/g, '×').replace(/\//g, '÷').replace(/-/g, '−'), v = Calc.evaluate(e, 'deg'); if (Number.isFinite(v)) return R('basic', { e }, e, nf(v, 8)); } catch (e) { /* 식이 아님 */ } return null; }

    s = s.replace(/(\d{1,3}(?:,\d{3}){2,})(?![\d.,]|\s*[억만천백원])/g, '$1원'); // 쉼표로 쓴 백만 이상은 돈으로 읽는다

    // 날짜: 나이·디데이
    let date = null; const dm = s.match(/(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?/) || s.match(/()(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
    if (dm) { let y = Number(dm[1]) || today.getFullYear(); const mo = +dm[2], d = +dm[3]; let t = new Date(y, mo - 1, d); if (t.getMonth() !== mo - 1) return null; if (!dm[1] && t < new Date(today.getFullYear(), today.getMonth(), today.getDate())) t = new Date(++y, mo - 1, d); date = iso(t); }
    if (date) {
      if (has(/나이|살|생\b|생일|생\s|태어/) && dm[1] && date <= iso(today)) { const x = Calc.age(date, iso(today)); return R('age', { birth: date, today: iso(today) }, '만 나이', x.man + '세', [['연 나이', x.year + '세'], ['세는 나이', x.counting + '세']]); }
      const x = Calc.dday(iso(today), date); return R('dday', { from: iso(today), to: date }, `${date}까지`, x.diff >= 0 ? `D-${x.diff}` : `D+${-x.diff}`, [['날짜 사이', nf(Math.abs(x.diff)) + '일']]);
    }

    // 단위로 바로 알 수 있는 것
    let m = s.match(/(\d[\d,.]*)\s*(?:㎡|m2|m²|제곱미터|제곱)/i); if (m) { const a = +m[1].replace(/,/g, ''), py = +Calc.toPyeong(a).toFixed(2); return R('area', { m2: a }, `${nf(a, 2)}㎡는`, nf(py, 2) + '평'); }
    m = s.match(/(\d[\d,.]*)\s*평/); if (m) { const p = +m[1].replace(/,/g, ''), a = +Calc.toM2(p).toFixed(2); return { ...R('area', { m2: a }, `${nf(p, 2)}평은`, nf(a, 2) + '㎡'), alt: '제곱미터' }; }
    m = s.match(/(\d[\d,.]*)\s*(?:kwh|킬로와트시|킬로와트)/i); if (m) { const k = Math.round(+m[1].replace(/,/g, '')), sm = has(/여름|7월|8월/), x = Calc.electricity(k, sm, 9, 5); return R('electricity', { kwh: k, season: sm ? 'summer' : 'other' }, `${nf(k)}kWh 전기요금`, won(x.total), [['누진', x.step + '단계']], [sm ? '여름(7~8월) 요금' : '여름이 아닌 달 요금']); }
    m = s.match(/(\d[\d,]*)\s*cc/i); if (m) { const cc = +m[1].replace(/,/g, ''), y = s.match(/(\d+)\s*년/), age = y ? Math.max(1, Math.min(30, +y[1])) : 1, x = Calc.carTax(cc, age, 'ice'); return R('car-tax', { cc, age }, `${nf(cc)}cc 연 자동차세`, won(x.total), [['6월·12월 각', won(x.half)]], y ? [] : ['1년차 비영업 승용차']); }
    { const cm = s.match(/(\d{3}(?:\.\d)?)\s*(?:cm|센티)/i) || s.match(/키\s*(\d{3}(?:\.\d)?)/), kg = s.match(/(\d{2,3}(?:\.\d)?)\s*(?:kg|킬로)/i) || s.match(/몸무게\s*(\d{2,3}(?:\.\d)?)/); if (cm && kg && +cm[1] >= 100 && +cm[1] <= 230) { const x = Calc.bmi(+cm[1], +kg[1]); return R('bmi', { height: +cm[1], weight: +kg[1] }, 'BMI', `${nf(x.bmi, 1)} ${x.level}`, [['정상 체중', `${nf(x.normalMin, 1)}~${nf(x.normalMax, 1)}kg`]]); } }

    // 전적·주식·치수처럼 모양이 정해진 것
    m = s.match(/(\d+)\s*승\s*(?:(\d+)\s*무\s*)?(\d+)\s*패/); if (m) { const w = +m[1], d = +(m[2] || 0), l = +m[3]; if (!(w + l)) return null; const x = Calc.winRate(w, l, d, 'exclude', 0); return R('winrate', { w, l, d }, `${w}승 ${d ? d + '무 ' : ''}${l}패 승률`, (x.rate * 100).toFixed(1) + '%', [['야구식 표기', x.rate.toFixed(3).replace(/^0/, '')]], d ? ['무승부는 빼고 계산'] : []); }
    { const b = [...s.matchAll(/(\d[\d,.]*\s*(?:만|천)?(?:\s*\d[\d,]*\s*(?:천|백)?)?\s*원)(?:에|씩)?\s*(\d[\d,]*)\s*주(?!\s*\d*\s*일)/g)].map((x) => ({ price: money(x[1]), qty: +x[2].replace(/,/g, '') })); if (b.length > 1 && b.length < 6) { const x = Calc.avgPrice(b), p = {}; b.forEach((r, i) => { p['pr' + (i + 1)] = r.price; p['q' + (i + 1)] = r.qty; }); return R('avgprice', p, `${b.length}번 나눠 산 평단가`, won(x.avg), [['총 수량', nf(x.qty) + '주'], ['총 매입액', won(x.cost)]]); } }
    m = has(/계단|층고/) && s.match(/(\d[\d,.]*)\s*(mm|cm|m|미터|센티)?/i); if (m) { const n = +m[1].replace(/,/g, ''), H = Math.round(/^(m|미터)$/i.test(m[2] || '') || (!m[2] && n < 20) ? n * 1000 : /cm|센티/i.test(m[2] || '') ? n * 10 : n); if (H < 500 || H > 2e4) return null; const x = Calc.stairs(H, 175, 260); return R('stairs', { H }, `층고 ${nf(H)}mm 계단`, x.n + '단', [['실제 단높이', nf(x.R, 1) + 'mm'], ['계단 길이', nf(x.run) + 'mm']], ['원하는 단높이 175mm', '단너비 260mm']); }
    if (has(/경사|기울기|구배/)) { const a = s.match(/(\d+(?:\.\d+)?)\s*(%|도|°)/); if (!a) return null; const deg = a[2] !== '%', v = +a[1]; if (!v || (deg && v >= 90)) return null; const x = Calc.slope(deg ? Math.tan((v * Math.PI) / 180) : v / 100, 0); return R('slope', deg ? { smode: 'deg', deg: v } : { smode: 'pct', pct: v }, deg ? `경사 ${v}도를 퍼센트로` : `경사 ${v}%의 각도`, deg ? nf(x.pct, 2) + '%' : nf(x.deg, 2) + '°', [deg ? ['비율', '1 : ' + nf(x.n, 2)] : ['비율', '1 : ' + nf(x.n, 2)]]); }

    // 비율·기간·금액을 차례로 떼어 낸다
    const src = s, rm = cut(/(\d[\d,]*(?:\.\d+)?)\s*%/), rate = rm ? +rm[1].replace(/,/g, '') : null;
    const hr = cut(/(\d+(?:\.\d+)?)\s*시간/), wd = cut(/주\s*(\d)\s*일/);
    const ym = cut(/(\d+(?:\.\d+)?)\s*년/), mm = cut(/(\d+)\s*(?:개월|달(?!\s*에))/), half = ym && cut(/\s반\s/);
    const months = ym || mm ? Math.round((ym ? +ym[1] * 12 : 0) + (mm ? +mm[1] : 0) + (half ? 6 : 0)) : 0;
    const ms = [...s.matchAll(MONEY)].map((x) => money(x[0])).filter((v) => v > 0), rest = s.replace(MONEY, ' '), bare = (rest.match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => +x.replace(/,/g, '')).filter((v) => v > 0);
    const pay = (limit) => ms[0] || (bare[0] ? (bare[0] < limit ? bare[0] * 1e4 : bare[0]) : 0); // "연봉 5000" 처럼 단위 없이 쓰면 만 원

    // 직장·세금 가운데 이름이 뚜렷한 것
    if (has(/연차/) && ym) { const y = Math.floor(+ym[1]); if (y < 1 || y > 45) return null; const st = new Date(today.getFullYear() - y, today.getMonth(), today.getDate()), x = Calc.annualLeave(iso(st), iso(today), 0, 0); return R('annual-leave', { start: iso(st), last: iso(today) }, `${y}년 근무하면 쓸 수 있는 연차`, x.cur + '일', [['다음 연차', x.next.days + '일']], [y === 1 ? '첫해에 쓴 연차 없음' : '쓴 연차 없음']); }
    if (has(/육아휴직/)) { const w = pay(1e5), n = months || 12; if (!w || n > 18) return null; const x = Calc.parentalLeave(w, n, 'normal', 0); return R('parental-leave', { pwage: w, pmonths: n, pkind: 'normal' }, `육아휴직 ${n}개월 급여 합계`, won(x.total), [['첫 달', won(x.rows[0].pay)], ['한 달 평균', won(x.total / n)]], [`월 통상임금 ${short(w)}`, '일반 육아휴직']); }
    if (has(/실업급여|구직급여/)) { const w = pay(1e4); if (!w || months < 6) return null; const y = +(months / 12).toFixed(2), x = Calc.unemployment((w * 3) / 92, 8, y, false); return R('unemployment', { wage3m: w * 3, years: y }, '실업급여 총액', won(x.total), [['하루', won(x.daily)], ['받는 일수', x.days + '일']], [`월급 ${short(w)}`, '50세 미만', '하루 8시간']); }
    if (has(/dsr/i)) { const im = src.match(/연(?:봉|소득)\s*(\d[\d,.]*\s*(?:억|천만|백만|만|천)?)/), rs = im && src.replace(im[0], ' ').match(MONEY); if (!rs) return null; let inc = money(im[1]); if (inc < 1e5) inc *= 1e4; const p = money(rs[0]), r = rate ?? 4.5, y = months ? months / 12 : 30, x = Calc.dsr(inc, [{ principal: p, rate: r / 100, months: Math.round(y * 12), method: 'equal-payment' }]); if (!(inc > 0 && p > 0)) return null; return R('dsr', { income: inc, p1: p, r1: r, y1: y }, `연봉 ${short(inc)}, 대출 ${short(p)} DSR`, (x.ratio * 100).toFixed(2) + '%', [['1년에 갚는 돈', won(x.yearly)]], [...(rate === null ? ['연 4.5%'] : []), ...(months ? [] : ['30년']), '다른 대출 없음']); }
    if (has(/프리랜서|3\.3/) && has(/환급|종소세|종합소득세|세금/)) { const a = ms[0]; if (!a) return null; const x = Calc.freelanceTax(a, 0.641, 1, 0); return R('freelance-tax', { income: a }, x.refund >= 0 ? `프리랜서 수입 ${short(a)}, 돌려받을 세금` : `프리랜서 수입 ${short(a)}, 더 낼 세금`, won(Math.abs(x.refund)), [['미리 낸 3.3%', won(x.prepaid + x.prepaidLocal)]], ['단순경비율 64.1%', '부양가족 본인 1명']); }
    if (has(/취득세|취등록세/) && ms[0]) { const a = ms[0]; if (has(/차|suv|승합|화물/i)) { const k = has(/경차/) ? 'light' : has(/전기차/) ? 'ev' : has(/승합|화물/) ? 'van' : 'car', x = Calc.carAcqTax(a, k), nm = { light: '경차', ev: '전기차', van: '승합·화물차', car: '승용차' }[k]; return R('car-acq', { price: a, kind: k }, `${short(a)} ${nm} 취득세`, won(x.pay), [['세율', nf(x.rate * 100, 1) + '%'], ...(x.cut ? [['감면', won(x.cut)]] : [])], ['비영업용']); } const x = Calc.homeAcqTax(a, 1, false, true, false, false); return R('home-acq-tax', { hprice: a, hhomes: 1, harea: 1 }, `${short(a)} 집 취득세`, won(x.total), [['취득세율', nf(x.rate * 100, 2) + '%'], ['지방교육세', won(x.edu)]], ['1주택', '전용 85㎡ 이하', '감면 없음']); }
    if (has(/중도\s*상환/) && ms[0]) { const e = months, r = rate ?? 1.2; if (e >= 36) return null; const x = Calc.prepayFee(ms[0], r / 100, e, 36); return R('prepay', { repay: ms[0], feeRate: r, feePeriod: 36, elapsed: e }, `${short(ms[0])} 중도상환수수료`, won(x.fee), [['남은 부과 기간', x.remain + '개월']], [...(rate === null ? ['수수료율 1.2%'] : []), '부과 기간 3년', ...(e ? [] : ['대출 직후'])]); }
    if (has(/군적금|장병내일/)) { const a = ms[0] || (bare[0] && bare[0] < 1e4 ? bare[0] * 1e4 : 0), n = months || 18; if (!a || n > 24) return null; const br = [18, 20, 21, 24].find((b) => n <= b), x = Calc.military(a, (rate ?? 5) / 100, n); return R('military', { branch: br, months: n, monthly: a, rate: rate ?? 5 }, `군적금 월 ${short(x.monthly)}, 전역 때`, won(x.total), [['정부 매칭지원금', won(x.match)], ['넣은 원금', won(x.paid)]], [`${n}개월`, ...(rate === null ? ['연 5%'] : [])]); }
    if (has(/이적|피파|fc|bp/i) && ms[0]) { const x = Calc.fcFee([{ price: BigInt(ms[0]) }], has(/pc방|피시방/i), has(/top/i)); return R('fc-transfer', { ftot: String(ms[0]), ...(has(/pc방|피시방/i) ? { fpc: 1 } : {}) }, `${Calc.korBP(BigInt(ms[0]))} BP 판매, 받는 금액`, Calc.korBP(x.receive) + ' BP', [['수수료', Calc.korBP(x.final) + ' BP']], has(/pc방|피시방/i) ? ['프리미엄 PC방 할인'] : ['할인·쿠폰 없음']); }

    // 급여
    if (has(/시급|최저임금/)) { const h = ms[0] || bare[0]; if (!h || h < 1000 || h > 1e6) return null; const H = hr ? +hr[1] : 8, D = wd ? +wd[1] : 5; if (H > 24 || D < 1 || D > 7) return null; const x = Calc.wage(h, H, D, { tax: 'earned', pension: true, health: true, employ: true, family: 1, probation: false, absentDays: 0, juhyu: true }); return R('wage', { hourly: h, hours: H, days: D }, `시급 ${won(h)} 월 실수령액`, won(x.net), [['월급(세전)', won(x.gross)], ['주휴수당(주)', won(x.rate * x.holidayHours)]], [...(hr ? [] : ['하루 8시간']), ...(wd ? [] : ['주 5일']), '4대보험·소득세 공제']); }
    if (has(/퇴직금/)) { const w = pay(1e4); if (!w || months < 1) return null; const days = Math.round((months / 12) * 365), x = Calc.severance(w * 3, 92, days, 0, 0); if (!x.eligible) return null; return R('severance', { wage3m: w * 3, days3m: 92, serviceDays: days }, '예상 퇴직금(세전)', won(x.amount), [['1일 평균임금', won(x.daily)]], [`월급 ${short(w)} 기준`, '상여·연차수당 없음']); }
    if (has(/연봉|실수령|월급|세후/) && !has(/대출|적금/)) { let a = pay(1e5); if (!a) return null; const mon = has(/월급/) && !has(/연봉/); if (mon) a *= 12; if (a < 1e6 || a > 1e10) return null; const x = Calc.salary(a, 2e5, 1, 0, Calc.CUR); return R('salary', { year: String(Calc.CUR.year), annual: a, nontax: 200000, family: 1, kids: 0 }, `${mon ? '월급 ' + short(a / 12) : '연봉 ' + short(a)} 실수령액`, won(x.net), [['월 공제', won(x.deduct)], ['연 실수령', won(x.netYear)]], ['비과세 식대 월 20만 원', '부양가족 본인 1명']); }

    // 부가세·퍼센트
    if (has(/부가세|부가가치세|vat/i)) { const a = ms[0] || bare[0]; if (!a) return null; const inc = has(/포함|합계|빼|제외/), x = Calc.vat(a, inc ? 'total' : 'supply'); return R('vat', { mode: inc ? 'total' : 'supply', amount: a }, inc ? '공급가액' : '합계금액', won(inc ? x.supply : x.total), [['부가세(10%)', won(x.tax)]], [inc ? '부가세가 포함된 금액으로 계산' : '부가세를 뺀 공급가로 계산']); }
    if (rate !== null && !months) {
      const a = ms[0] || bare[0], isW = ms.length > 0 || /원/.test(src), f = (v) => (isW ? won(v) : nf(v, 4));
      if (a && has(/할인|세일|깎|싸게|내리|내려|인하|감소/)) { const v = Calc.percent.apply(a, -rate); return { ...R('percent', { p4a: a, p4b: -rate }, `${f(a)}에서 ${rate}% 할인`, f(v), [['깎이는 금액', f(a - v)]]), out: 'o4' }; }
      if (a && has(/인상|오르|올라|올리|증가|더하/)) { const v = Calc.percent.apply(a, rate); return { ...R('percent', { p4a: a, p4b: rate }, `${f(a)}에서 ${rate}% 인상`, f(v), [['늘어나는 금액', f(v - a)]]), out: 'o4' }; }
      if (a && /의\s*\d[\d.,]*\s*%/.test(src)) return { ...R('percent', { p1a: a, p1b: rate }, `${f(a)}의 ${rate}%`, f(Calc.percent.of(a, rate))), out: 'o1' };
    }

    // 저축·투자
    const P = ms[0] || 0, monthly = has(/매달|매월|월\s|달마다|한\s*달/);
    if (has(/모으|모을|만들기|목표/) && P) { if (!months || months % 12) return null; const y = months / 12, r = rate ?? 3.5, x = Calc.goal(P, y, r / 100, 0); return R('goal', { target: P, years: y, rate: r, initial: 0 }, `${short(P)} 모으기, 매달`, won(x.monthly), [['넣는 돈', won(x.paid)], ['이자로 채움', won(Math.max(0, x.interest))]], rate === null ? ['연 3.5%'] : []); }
    if (has(/적금|예금|정기/) && P) { if (!months || months > 120) return null; const dep = !has(/적금/), r = rate ?? 3.5, x = dep ? Calc.deposit(P, r / 100, months, 'simple', 0.154) : Calc.savings(P, r / 100, months, 'simple', 0.154); return R('savings', { kind: dep ? 'deposit' : 'savings', amount: P, rate: r, months, compound: 'simple', tax: '0.154' }, `${dep ? '예금' : '적금 월'} ${short(P)}, ${months}개월 뒤`, won(x.total), [['세후 이자', won(x.net)]], [...(rate === null ? ['연 3.5%'] : []), '단리', '이자 세금 15.4%']); }
    if ((has(/복리|투자|굴리|불리/) || (monthly && !has(/대출|할부|갚/))) && P && months >= 12 && months % 12 === 0) { const y = months / 12, r = rate ?? 5, mo = monthly || ms.length > 1, i = ms.length > 1 ? ms[0] : mo ? 0 : P, a = ms.length > 1 ? ms[1] : mo ? P : 0; if (y > 60) return null; const x = Calc.compound(i, a, r / 100, y, 'monthly', 0); return R('compound', { initial: i, monthly: a, rate: r, years: y, freq: 'monthly', tax: '0' }, `${y}년 뒤 금액`, won(x.total), [['넣은 원금', won(x.paid)], ['불어난 이자', won(x.net)]], [...(rate === null ? ['연 5%'] : []), '월복리', '세금 제외']); }

    // 전월세·중개
    if (has(/월세|전환/) && has(/전세|보증금|전환/) && P && !has(/복비|중개/)) { const x = Calc.rentConvert(P, 0.0325); return R('rent', { convert: P }, `보증금 ${short(P)} → 월세 상한`, won(x.monthly), [['적용 전환율', nf(x.legalRate * 100, 2) + '%']], ['법정 전환율']); }
    if (has(/복비|중개/) && P) { const le = has(/전세|월세|임대/), x = Calc.brokerage('house', le ? 'lease' : 'sale', le ? 0 : P, le ? P : 0, 0, false); return R('brokerage', le ? { kind: 'house', deal: 'lease', deposit: P } : { kind: 'house', deal: 'sale', price: P }, `${short(P)} ${le ? '전세' : '매매'} 중개보수 상한`, won(x.total), [['상한 요율', nf(x.rate * 100, 1) + '%']], ['주택', '부가세 별도']); }

    // 할부·대출
    if (has(/할부/) && P && months) { if (has(/차|자동차/)) { if (months < 6 || months > 120) return null; const r = rate ?? 5.9, x = Calc.carLoan(P, 0, r / 100, months); return R('car-loan', { price: P, downMode: 'won', down: 0, rate: r, months }, `자동차 할부 ${months}개월, 매달`, won(x.monthly), [['총 이자', won(x.totalInterest)]], [...(rate === null ? ['연 5.9%'] : []), '선납금 없음']); } if (months < 2 || months > 36) return null; const r = rate ?? 15, x = Calc.installment(P, r / 100, months); return R('installment', { amount: P, feeRate: r, months }, `${months}개월 할부 첫 달`, won(x.first), [['총 수수료', won(x.totalFee)]], rate === null ? ['수수료율 연 15%'] : []); }
    if (P && (has(/대출|이자|주담대|빌리|갚|상환/) || (rate !== null && months))) {
      const mon = months || 360, r = rate ?? 4.5; if (mon % 12 || mon > 480 || r > 100) return null; const way = has(/원금\s*균등/) ? 'equal-principal' : has(/만기|일시/) ? 'bullet' : 'equal-payment', x = Calc.loan(P, r / 100, mon, way), nm = { 'equal-payment': '원리금균등', 'equal-principal': '원금균등', bullet: '만기일시' }[way];
      return R('loan', { principal: P, rate: r, years: mon / 12, schedMethod: way }, `${short(P)} 대출 첫 달 상환액`, won(x.first), [['총 이자', won(x.totalInterest)], ['총 상환액', won(x.totalPayment)]], [...(rate === null ? ['연 4.5%'] : []), ...(months ? [] : ['30년']), nm]);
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
  /** 서로 다른 주제의 예문 n 개. seen 에 든 예문은 피한다. 답이 나오는 것만 돌려준다 */
  function random(n, { seen = [], now } = {}) {
    const day = now || new Date(), out = [], S = new Set(seen), names = Object.keys(GEN); for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
    const late = names.filter((k) => seen.slice(0, 9).some((q) => { const a = ask(q, day); return a && a.slug === k; })), order = [...names.filter((k) => !late.includes(k)), ...late]; // 바로 전에 나온 주제는 뒤로
    for (const k of order) { if (out.length >= n) break; for (let t = 0; t < 6; t++) { const [q, title] = GEN[k](day); if (S.has(q)) continue; const a = ask(q, day); if (a && a.slug === k) { out.push({ q, t: title, a }); break; } } }
    return out;
  }
  const href = (a) => { const q = new URLSearchParams(a.params).toString(); return `/${a.slug}/${q ? '?' + q : ''}`; };
  const api = { ask, money, href, short, random, GEN, EX: ['3억 4.5% 30년', '연봉 5000', '적금 월 50만 2년 4%', '84㎡ 몇 평', '12만원 15% 할인'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CalcAsk = api;
})(this);
