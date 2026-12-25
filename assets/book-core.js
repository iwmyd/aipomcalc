/* 가계부 핵심(화면 없음, node 로 검사): 내역 읽기 · 분류 · 중복 찾기 · 반복 · 백업 · CSV. 서버 전송 없음 */
((root) => {
  'use strict';
  const VER = 1, CATS = {
    out: [['식비', 'utensils', 'orange'], ['카페·간식', 'coffee', 'amber'], ['장보기', 'cart', 'green'], ['교통', 'car', 'red'], ['쇼핑', 'card', 'cyan'], ['집·공과금', 'home', 'teal'], ['통신·구독', 'phone', 'indigo'], ['건강', 'heart', 'pink'], ['교육', 'book', 'slate'], ['문화·여가', 'gamepad', 'violet'], ['경조·선물', 'gift', 'rose'], ['보험·세금', 'landmark', 'blue'], ['기타', 'tax', 'stone']],
    in: [['월급', 'briefcase', 'amber'], ['부수입', 'trend', 'green'], ['환불', 'swap', 'sky'], ['기타 수입', 'piggy', 'emerald']], move: [['내 계좌 이체', 'swap', 'blue']] };
  /* 가게 이름에 흔히 들어가는 말. 위에서부터 먼저 맞는 것 */
  const SEED = [
    ['카페·간식', /스타벅스|투썸|이디야|메가\s?(엠지씨|MGC|커피)|컴포즈|빽다방|커피|카페|coffee|cafe|베이커리|파리바게|뚜레쥬르|던킨|배스킨|공차|디저트|도넛|빵집|제과|아이스크림|설빙/i],
    ['장보기', /이마트(?!24)|홈플러스|롯데마트|코스트코|하나로|농협\s?마트|마트|슈퍼|시장|정육|청과|반찬|마켓컬리|컬리|오아시스|프레시|트레이더스/i],
    ['통신·구독', /skt|sk\s?텔레콤|\bkt\b|lg\s?u|유플러스|알뜰폰|통신|넷플릭스|netflix|유튜브|youtube|스포티파이|spotify|멜론|지니뮤직|디즈니|티빙|웨이브|왓챠|멤버십|구독|아이클라우드|icloud|구글\s?원/i],
    ['교통', /택시|카카오\s?t\b|버스|지하철|교통|코레일|ktx|srt|주유|충전소|오일|칼텍스|s-?oil|현대오일|주차|하이패스|도로공사|톨게이트|항공|쏘카|그린카|티머니|캐시비|후불교통/i],
    ['건강', /약국|병원|의원|치과|한의원|안과|피부과|이비인후과|내과|정형외과|소아과|헬스|필라테스|요가|짐\b|gym|의료/i],
    ['집·공과금', /월세|관리비|전기|가스|수도|한국전력|한전|도시가스|난방|아파트|임대|이사|부동산|인테리어/i],
    ['보험·세금', /보험|생명|화재|손해|세금|국세|지방세|위택스|홈택스|국민연금|건강보험|과태료|범칙금/i],
    ['교육', /학원|교육|학교|서점|문고|교보|예스24|알라딘|인강|클래스|유치원|어린이집|토익|시험/i],
    ['문화·여가', /cgv|메가박스|롯데시네마|영화|공연|티켓|전시|노래|pc방|피씨방|게임|steam|스팀|넥슨|호텔|숙박|야놀자|여기어때|에어비앤비|볼링|골프|스크린|여행|찜질/i],
    ['경조·선물', /축의|부의|조의|경조|화환|꽃|플라워|선물|기부|후원|헌금/i],
    ['쇼핑', /쿠팡(?!이츠)|11번가|지마켓|g마켓|옥션|네이버\s?(페이|쇼핑)|스마트스토어|무신사|지그재그|에이블리|올리브영|다이소|이케아|유니클로|자라|백화점|아울렛|의류|신발|전자|하이마트|애플|삼성스토어|오늘의집|알리|테무|미용|헤어|네일/i],
    ['식비', /식당|배달|요기요|배민|배달의민족|쿠팡이츠|김밥|국밥|분식|치킨|피자|버거|맥도날드|롯데리아|맘스터치|써브웨이|한식|중식|일식|초밥|스시|돈까스|고기|갈비|삼겹|족발|보쌈|곱창|냉면|국수|칼국수|우동|라멘|파스타|찌개|해장|순대|떡볶이|포차|호프|주점|술집|맥주|이자카야|횟집|푸드|키친|점심|저녁|아침|식사|밥|gs25|cu\b|씨유|세븐일레븐|이마트24|미니스톱|편의점/i],
  ], SEED_IN = [['월급', /급여|월급|상여|성과급|보너스/], ['환불', /환불|취소|캐시백|환급/], ['부수입', /이자|배당|중고|당근|수당|정산|원고료|용돈/]];

  const p2 = (n) => String(n).padStart(2, '0'), iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, real = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : ''; };
  const norm = (s) => String(s || '').toLowerCase().replace(/\(주\)|㈜|주식회사/g, '').replace(/[^\p{L}\p{N}]/gu, '');
  /** 가게 이름 → 항목. learned: {정규화 이름: 항목}. 똑같은 이름 → 흔한 말 → 내가 고친 것과 닮은 정도(두 글자 조각) 순서 */
  function classify(name, type = 'out', learned = {}) {
    if (type === 'move') return { cat: '내 계좌 이체', conf: 1 };
    const n = norm(name), ok = new Set(CATS[type].map((c) => c[0])), L = learned[type + ':' + n]; if (L && ok.has(L)) return { cat: L, conf: 1 };
    for (const [c, re] of type === 'in' ? SEED_IN : SEED) if (re.test(name)) return { cat: c, conf: 0.8 };
    const g = (s) => { const r = new Set(); for (let i = 0; i < s.length - 1; i++) r.add(s.slice(i, i + 2)); return r; }, a = g(n); let best = 0, cat = '';
    for (const k in learned) { if (!k.startsWith(type + ':') || !ok.has(learned[k])) continue; const b = g(k.slice(type.length + 1)); if (!b.size || !a.size) continue; let h = 0; for (const x of a) if (b.has(x)) h++; const s = (2 * h) / (a.size + b.size); if (s > best) { best = s; cat = learned[k]; } }
    return best >= 0.5 ? { cat, conf: best } : { cat: type === 'in' ? '기타 수입' : '기타', conf: 0 };
  }

  /* ── 글자 → 내역 ── */
  const AMT = /([+\-−–]\s*)?(?:₩|\\|￦)?\s*([+\-−–]\s*)?(\d{1,3}(?:[,.]\s?\d{3})+|\d+(?:\.\d+)?\s*만\s*(?:\d{1,4})?|\d{2,9})\s*(원|윈|웜|운(?=\s|$)|[¢￠&¥€£©](?=\s|$)|(?<=[,.]\s?\d{3})%)?/g, SKIP = /잔\s?액|누\s?적|한\s?도|총\s?\d+\s?건|이번\s?달|지난\s?달|이용\s?금액\s?합계|결제\s?예정|포인트\s?잔|평균|예산|남은|보유|쓴\s?(돈|금액)|^\s*(지출|수입|합계|전체)\s/, TIME = /(오전|오후)?\s*([01]?\d|2[0-3])\s?:\s?([0-5]\d)(?::[0-5]\d)?/;
  const amounts = (s) => { const r = []; for (const m of s.matchAll(AMT)) { const comma = /[,.]\s?\d{3}/.test(m[3]), won = !!m[4], man = /만/.test(m[3]); if (!comma && !won && !man) continue; const v = man ? Math.round(parseFloat(m[3]) * 1e4) + (+(m[3].match(/만\s*(\d+)$/) || [0, 0])[1]) : +m[3].replace(/[,.\s]/g, ''); if (!v || v > 1e11) continue; const sg = (m[1] || m[2] || '').trim(); r.push({ v, sign: sg ? (sg === '+' ? 1 : -1) : 0, i: m.index, e: m.index + m[0].length, won }); } return r; };
  /** 날짜 한 개 찾기 → {d:'2026-12-25', i, e}. 연도가 없으면 오늘보다 뒤가 되지 않는 해 */
  function dateIn(s, today) {
    let m = s.match(/(20\d\d)\s?[.\-/년]\s?(1[0-2]|0?[1-9])\s?[.\-/월]\s?(3[01]|[12]\d|0?[1-9])(?!\d)\s?일?\.?/); if (m) { const d = real(+m[1], +m[2], +m[3]); if (d) return { d, i: m.index, e: m.index + m[0].length }; }
    m = s.match(/(?<![\d,.:])(1[0-2]|0?[1-9])\s?(월|[./\-])\s?(3[01]|[12]\d|0?[1-9])(?![\d,:])\s?일?/); if (m && !/^\s?원/.test(s.slice(m.index + m[0].length))) { const T = new Date(today + 'T12:00'); let d = real(T.getFullYear(), +m[1], +m[3]); if (d && Date.parse(d) - Date.parse(today) > 3 * 864e5) d = real(T.getFullYear() - 1, +m[1], +m[3]); if (d) return { d, i: m.index, e: m.index + m[0].length }; }
    m = s.trim().match(/^(1[0-2]|[1-9])[^\s\d,.:]?[8B]?\s(3[01]|[12]\d|[1-9])\s?일$/) || s.trim().match(/^(1[0-2]|[1-9])[^\s\d,.:]{1,2}\s?(3[01]|[12]\d|0?[1-9])\s?[^\s\d,.:]?$/); if (m) { const T = new Date(today + 'T12:00'); let d = real(T.getFullYear(), +m[1], +m[2]); if (d && Date.parse(d) - Date.parse(today) > 3 * 864e5) d = real(T.getFullYear() - 1, +m[1], +m[2]); if (d) return { d, i: 0, e: s.length }; } // '12월'을 '128'로, '12월 23일'을 '12g 23원'으로 읽었을 때(31원 이하 거래는 없다고 본다)
    { const T = new Date(today + 'T12:00'), back = (n) => { T.setDate(T.getDate() - n); return iso(T); };
      m = s.match(/(지난\s?달|저번\s?달|이번\s?달)\s?(3[01]|[12]\d|0?[1-9])\s?일/); if (m) { const b = new Date(T.getFullYear(), T.getMonth() - (/이번/.test(m[1]) ? 0 : 1), 1, 12), d = real(b.getFullYear(), b.getMonth() + 1, +m[2]); if (d) return { d, i: m.index, e: m.index + m[0].length }; }
      m = s.match(/(지난\s?주|저번\s?주|이번\s?주)?\s?([월화수목금토일])요일/); if (m && (m[1] || /^\s*[월화수목금토일]요일/.test(s))) { const w = (T.getDay() + 6) % 7, k = '월화수목금토일'.indexOf(m[2]), n = /지난|저번/.test(m[1] || '') ? w - k + 7 : (w - k + 7) % 7; return { d: back(n), i: m.index, e: m.index + m[0].length }; }
      m = s.match(/^\s*(3[01]|[12]\d|[1-9])일(?=\s)/); if (m) { const y = T.getFullYear(), mo = T.getMonth() - (+m[1] > T.getDate() ? 1 : 0), b = new Date(y, mo, 1, 12), d = real(b.getFullYear(), b.getMonth() + 1, +m[1]); if (d) return { d, i: m.index, e: m.index + m[0].length }; } }
    m = s.match(/(그제|그저께|어제|오늘)/); if (m) { const T = new Date(today + 'T12:00'); T.setDate(T.getDate() - ({ 오늘: 0, 어제: 1 }[m[1]] ?? 2)); return { d: iso(T), i: m.index, e: m.index + m[0].length }; }
    return null;
  }
  const JUNK = /\[?web\s?발신\]?|\[[^\]]{0,8}발신\]?|\[?국외발신\]?|일시불|할부|\d{1,2}\s?개월|승인\s?취소|취소|승인|결제\s?완료|결제|사용|이용|출금|입금|이체|누적.*$|잔액.*$|체크카드|신용카드|체크|(?<=^|\s)카드(?=\s|$)|(?:kb국민|국민|신한|삼성|현대|롯데|우리|하나|농협|nh|비씨|bc|카카오뱅크|카뱅|토스뱅크|토스|케이뱅크|기업|ibk)\s?(?:카드|은행|뱅크)?(?:\s?\(?\d{3,4}\)?)?(?=\s|$|\]|승인|출금|입금|취소)|[가-힣]\s?\*\s?[가-힣]?\s?님?|\(\d{4}\)|\*{2,}\d*|[월화수목금토일]요일/gi;
  const clean = (s) => s.replace(JUNK, ' ').replace(/[|<>›»·•,:;"'`~_=…\[\]{}]+/g, ' ').replace(/\(\s*\)/g, ' ').replace(/(^|\s)[^\p{L}\p{N}\s]+(?=\s|$)/gu, ' ').replace(/(^|\s)[a-z0-9ㄱ-ㅎㅏ-ㅣ](?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim().replace(/^[oO0]{1,2}\s+(?=[가-힣])/, '').replace(/([가-힣]\S*)(?:\s+(?:[A-Za-z]{1,2}|운))+$/, '$1').replace(/빚(?![은어다])/g, '빛');
  const kind = (s, sign) => /취소|환불|캐시백/.test(s) ? 'back' : sign > 0 || /입금|급여|월급|이자\s|수입/.test(s) ? 'in' : 'out';
  const cut = (s, l) => l.filter(Boolean).sort((a, b) => b.i - a.i).reduce((q, x) => q.slice(0, x.i) + ' ' + q.slice(x.e), s), payOf = (s) => (s.match(/(kb국민|국민|신한|삼성|현대|롯데|우리|하나|농협|비씨|카카오뱅크|토스뱅크|케이뱅크|기업)\s?(카드|체크|은행|뱅크)?/i) || [''])[0].trim() || (/현금/.test(s) ? '현금' : '');
  /** rows: [{t:글자, y, h, c:확신도}] 또는 글자 한 덩어리 → [{date,time,name,amt,type,cat,conf,low,row}] */
  function parse(input, { today = iso(new Date()), learned = {} } = {}) {
    const rows = (typeof input === 'string' ? input.split(/\r?\n/).map((t, i) => ({ t, y: i * 40, h: 24 })) : input).map((r) => ({ ...r, t: r.t.normalize('NFC').replace(/[Oo](?=[,.]?\d{3})|(?<=\d[,.]?)[Oo]/g, '0').replace(/\s+/g, ' ').trim() })).filter((r) => r.t), all = rows.map((r) => r.t).join('\n'), out = [];
    const make = (o) => { const back = o.k === 'back', type = back || o.k === 'in' ? 'in' : 'out', c = classify(o.name, type, learned); out.push({ date: o.date || today, time: o.time || '', name: o.name || '이름 없음', amt: o.amt, type, cat: back ? '환불' : c.cat, conf: back ? 1 : c.conf, pay: o.pay || '', low: !o.name || !o.date || (o.c ?? 100) < 55, y: o.y, h: o.h }); };
    const timeOf = (s) => { const m = s.match(TIME); if (!m) return null; let h = +m[2]; if (m[1] === '오후' && h < 12) h += 12; if (m[1] === '오전' && h === 12) h = 0; return { t: p2(h) + ':' + m[3], i: m.index, e: m.index + m[0].length }; };
    /* ① 종이 영수증: 합계 한 건 */
    if (/사업자|대표자|과세|부가세|공급가|승인\s?번호|거래\s?번호/.test(all) && /합\s?계|총\s?액|결제\s?금액|받을\s?금액|판매\s?금액/.test(all)) {
      const T = rows.filter((r) => /합\s?계|총\s?액|결제\s?금액|받을\s?금액|판매\s?금액|신용\s?카드/.test(r.t) && !/과세|면세|부가|할인/.test(r.t)).map((r) => ({ r, a: amounts(r.t.replace(/(\d)\s+(?=\d{3}\b)/g, '$1,')).pop() })).filter((x) => x.a).sort((a, b) => b.a.v - a.a.v)[0];
      if (T) { let date = null, time = null, i = -1; for (const r of rows) { date = date || dateIn(r.t, today); time = time || timeOf(r.t); } const nm = rows.map((r) => r.t).find((t) => /상호|가맹점\s?명?|매장\s?명?/.test(t)); i = nm ? 0 : rows.findIndex((r) => /[가-힣a-z]{2}/i.test(r.t) && !/영수증|고객|신용|매출|전표|사업자|대표|주소|tel|전화/i.test(r.t)); make({ date: date && date.d, time: time && time.t, name: clean((nm || (rows[i] || { t: '' }).t).replace(/.*(상호|가맹점\s?명?|매장\s?명?)\s?[:.]?/, '')), amt: T.a.v, k: 'out', y: T.r.y, h: T.r.h, c: T.r.c, pay: payOf(all) }); return out; }
    }
    /* ② 문자·알림: 승인·출금·입금 + 날짜가 가까이 있는 덩어리 */
    const START = /발신\]|web\s?발신|카드\s?\(\d{4}\)|(카드|은행|뱅크|페이)[^\n]{0,14}(승인|출금|입금|취소)|^\[?(kb|신한|삼성|현대|롯데|우리|하나|농협|nh)[^\n]{0,18}(승인|출금|입금|취소)/i, st = rows.map((r, i) => (START.test(r.t) ? i : -1)).filter((i) => i >= 0), used = new Set();
    st.forEach((s, n) => { if (used.has(s) || (st[n - 1] === s - 1 && !out.some((o) => o.s === s - 1) && !amounts(rows[s - 1].t).length)) { if (used.has(s)) return; } const end = Math.min(rows.length, s + 8, ...st.filter((x) => x > s && amounts(rows.slice(s, x).map((r) => r.t).join(' ')).length)), B = []; for (let i = s; i < end; i++) { if (i > s && !rows[i].t) break; B.push(i); } const T = B.map((i) => rows[i].t), am = T.flatMap((t, j) => (/^\s*(누적|잔액|한도)/.test(t) ? [] : amounts(t.replace(/(누적|잔액|한도).*/, '')).map((a) => ({ ...a, j }))))[0]; if (!am) return; let d = null, tm = null, dj = -1; T.forEach((t, j) => { if (!d && (d = dateIn(t, today))) dj = j; if (!tm) tm = timeOf(t); });
      const rest = T.map((t, j) => { const u = t.replace(/(누적|잔액|한도).*/, ''); return clean(cut(u, [...amounts(u), dateIn(u, today), timeOf(u)])); }), name = [...(dj >= 0 ? rest.slice(dj) : []), ...rest].find((x) => /[가-힣a-z]{2}/i.test(x)) || ''; const full = T.join(' ');
      make({ date: d && d.d, time: tm && tm.t, name, amt: am.v, k: kind(full.replace(/누적.*/, ''), am.sign), pay: payOf(full), y: rows[s].y, h: rows[B[B.length - 1]].y + rows[B[B.length - 1]].h - rows[s].y, c: rows[s].c }); B.forEach((i) => used.add(i)); });
    if (out.length) return out;
    /* ③ 앱 내역 목록: 날짜 머리글 아래로 이름·금액이 이어진다 */
    let day = '', hold = null, last = null; const gap = (a, b) => a && b && b.y - (a.y + a.h) < Math.max(a.h, b.h) * 1.9;
    for (const r of rows) {
      const d = dateIn(r.t, today), tm = timeOf(r.t), am = amounts(r.t), skip = SKIP.test(r.t); let rest = clean(cut(r.t, [...am, d, tm]));
      if (d && !am.length) { day = d.d; if (last && last.o && gap(last, r) && tm) { last.o.date = d.d; last.o.time = tm.t; } if (!/[가-힣a-z]{2}/i.test(rest)) { hold = null; continue; } }
      if (d && am.length && !rest) { day = d.d; hold = null; continue; } // 날짜 + 그날 합계
      if (d) day = d.d;
      if (!am.length) { if (tm && last && last.o && gap(last, r)) { last.o.time = last.o.time || tm.t; if (last.o.name === '이름 없음' && rest) last.o.name = rest; hold = null; } else if (/[가-힣a-z]{2}/i.test(rest) && !skip) hold = { ...r, rest }; if (last && gap(last, r)) last = { ...r, o: last.o }; continue; }
      if (skip) { hold = null; continue; }
      if (!/[가-힣a-z]{2}/i.test(rest) && last && last.o && gap(last, r) && !hold && !am.some((x) => x.sign)) { last = { ...r, o: last.o }; continue; } // 앞 내역의 잔액 줄
      const near = hold && gap(hold, r); if (!/[가-힣a-z]{2}/i.test(rest) && near) rest = hold.rest; const a = am.find((x) => x.sign) || am[0]; const o = { date: day, time: tm && tm.t, name: rest, amt: a.v, k: kind(r.t, a.sign), y: near ? hold.y : r.y, h: near ? r.y + r.h - hold.y : r.h, c: r.c, pay: payOf(r.t) }; make(o); last = { ...r, o: out[out.length - 1] }; hold = null;
    }
    return out;
  }
  /** 한 줄 쓰기: "점심 9천원", "어제 택시 12,800", "+월급 280만" */
  function line(s, opt = {}) {
    const today = opt.today || iso(new Date()), plus = /^\s*\+/.test(s); let q = s.replace(/^\s*\+/, '').replace(/(\d+(?:\.\d+)?)\s?천\s?(\d{1,3})?(?:원|(?=\s|$))/g, (m, a, b) => Math.round(a * 1e3) + (+b || 0) + '원').replace(/(\d+(?:\.\d+)?)\s?만\s?(\d{1,4})?(?:원|(?=\s|$))/g, (m, a, b) => Math.round(a * 1e4) + (+b || 0) + '원'); const d = dateIn(q, today); if (d) q = q.slice(0, d.i) + ' ' + q.slice(d.e); q = q.replace(/(?<![\d,])(\d{3,9})(?![\d,원])/g, '$1원');
    const a = amounts(q).pop(); if (!a) return null; const name = q.slice(0, a.i) + ' ' + q.slice(a.e), pay = payOf(name), nm = name.replace(/현금|카드로?/g, ' ').replace(/[^\p{L}\p{N}\s·&.\-]/gu, ' ').replace(/\s+/g, ' ').trim(), type = plus || SEED_IN.some(([, re]) => re.test(nm)) ? 'in' : /적금|예금|저축|청약|이체|송금/.test(nm) && CATS.move ? 'move' : 'out', c = type === 'move' ? { cat: CATS.move.find((k) => /저축|적금/.test(k[0])) ? CATS.move.find((k) => /저축|적금/.test(k[0]))[0] : CATS.move[0][0], conf: 1 } : classify(nm, type, opt.learned); return { date: d ? d.d : today, time: '', name: nm || (type === 'in' ? '수입' : '지출'), amt: a.v, type, cat: c.cat, conf: c.conf, pay };
  }

  /* ── 데이터 관리 ── */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8), TY = ['out', 'in', 'move'];
  /** 바깥에서 온 내역은 모두 여기를 지난다: 모르는 값은 버리고 길이·범위를 맞춘다. 못 쓰면 null */
  function fix(x) { if (!x || typeof x !== 'object') return null; const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(x.date), amt = Math.round(Number(x.amt)); if (!m || !real(+m[1], +m[2], +m[3]) || !(amt > 0) || amt > 1e12) return null; const type = TY.includes(x.type) ? x.type : 'out', s = (v, n) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n), cat = s(x.cat, 20); return { id: typeof x.id === 'string' && /^[\w:.\-]{1,60}$/.test(x.id) ? x.id : uid(), date: x.date, time: /^\d\d:\d\d$/.test(x.time) ? x.time : '', name: s(x.name, 60) || '이름 없음', amt, type, cat: CATS[type].some((c) => c[0] === cat) ? cat : CATS[type][CATS[type].length - 1][0], pay: s(x.pay, 20), memo: s(x.memo, 200), at: Number(x.at) > 0 ? Number(x.at) : Date.now(), del: Number(x.del) > 0 ? Number(x.del) : 0 }; }
  /** 같은 내역인가: 날짜·금액·종류가 같고, 시각이 둘 다 있으면 시각이, 아니면 이름이 닮아야 */
  const same = (a, b) => { if (a.date !== b.date || a.amt !== b.amt || a.type !== b.type) return false; if (a.time && b.time) return a.time === b.time; const x = norm(a.name), y = norm(b.name); return x === y || (x.length > 1 && y.length > 1 && (x.includes(y) || y.includes(x))); };
  const dupes = (list, have) => list.map((x) => have.some((h) => !h.del && same(x, h)));
  /** 두 기록 합치기: 같은 id 는 나중에 고친 쪽, 다른 id 라도 같은 내역이면 하나만 */
  function merge(have, inc) { const m = new Map(have.map((x) => [x.id, x])); let add = 0, upd = 0, dup = 0, bad = 0; const day = new Map(); have.forEach((x) => { if (!x.del) (day.get(x.date) || day.set(x.date, []).get(x.date)).push(x); }); for (const r of inc) { const x = fix(r); if (!x) { bad++; continue; } const h = m.get(x.id); if (h) { if (x.at > h.at) { m.set(x.id, x); upd++; } else dup++; continue; } if (!x.del && (day.get(x.date) || []).some((y) => same(x, y))) { dup++; continue; } m.set(x.id, x); add++; } return { list: [...m.values()], add, upd, dup, bad }; }
  const crc = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); };
  const pack = (tx, meta) => { const body = { tx, meta }; return JSON.stringify({ app: 'aipom-book', ver: VER, made: new Date().toISOString(), count: tx.length, sum: crc(JSON.stringify(body)), body }); };
  function unpack(text) { let j; try { j = JSON.parse(text); } catch (e) { throw new Error('백업 파일이 아니거나 깨졌어요'); } if (!j || j.app !== 'aipom-book') throw new Error('이 가계부의 백업 파일이 아니에요'); if (j.ver > VER) throw new Error('더 새로운 버전에서 만든 파일이에요. 화면을 새로고침한 뒤 다시 해 주세요'); if (!j.body || !Array.isArray(j.body.tx) || crc(JSON.stringify(j.body)) !== j.sum) throw new Error('파일 내용이 중간에 바뀌었거나 잘렸어요'); return j.body; }
  /* 비밀번호 백업: PBKDF2 + AES-GCM (브라우저 기본 암호 기능) */
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const keyOf = async (pw, salt, it) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  async function lock(text, pw) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 600000, d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(pw, salt, it), new TextEncoder().encode(text)); return JSON.stringify({ app: 'aipom-book-lock', ver: VER, it, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(d)) }); }
  const locked = (t) => /^\s*\{"app":"aipom-book-lock"/.test(t);
  async function unlock(text, pw) { let j; try { j = JSON.parse(text); if (!(j.it >= 1e5 && j.it <= 5e6)) throw 0; } catch (e) { throw new Error('파일이 깨졌어요'); } try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(j.iv) }, await keyOf(pw, un64(j.salt), j.it), un64(j.data))); } catch (e) { throw new Error('비밀번호가 다르거나 파일이 깨졌어요'); } }
  /* CSV: 엑셀에서 바로 열리게 BOM, 수식으로 실행되는 글자는 막는다 */
  const T_KO = { out: '지출', in: '수입', move: '이체' }, cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && isNaN(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const toCsv = (tx) => '\ufeff' + [['날짜', '시각', '종류', '항목', '내용', '금액', '결제 수단', '메모'], ...tx.map((x) => [x.date, x.time, T_KO[x.type], x.cat, x.name, x.amt, x.pay, x.memo])].map((r) => r.map(cell).join(',')).join('\r\n');
  function csvRows(t) { t = t.replace(/^\ufeff/, ''); const head = t.slice(0, 2000), sep = [',', '\t', ';'].sort((a, b) => head.split(b).length - head.split(a).length)[0], rows = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const h = t[i]; if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; } else if (h === '"' && !c) q = true; else if (h === sep) { r.push(c); c = ''; } else if (h === '\n') { r.push(c.replace(/\r$/, '')); rows.push(r); r = []; c = ''; } else c += h; } if (c || r.length) { r.push(c); rows.push(r); } return rows; }
  /** 은행·카드사에서 받은 CSV 도 읽는다: 제목 줄을 찾아 날짜·금액·내용 칸을 짝짓는다 */
  function fromCsv(text, opt = {}) {
    const rows = csvRows(text), F = { date: /날짜|일자|일시|거래일|이용일|승인일|date/i, time: /시각|시간|time/i, out: /출금|지출\s?금액|찾으신|withdraw/i, in: /입금|수입\s?금액|맡기신|deposit/i, amt: /금액|amount/i, name: /내용|가맹점|적요|사용처|이용처|상호|거래처|받는|기재|description/i, cat: /항목|분류|카테고리|category/i, type: /종류|구분|type/i, pay: /결제\s?수단|카드\s?(명|번호|이름)?$|계좌/i, memo: /메모|비고|memo/i }; let hi = -1, map = {};
    for (let i = 0; i < Math.min(rows.length, 30); i++) { const m = {}; rows[i].forEach((c, j) => { for (const k of ['date', 'time', 'out', 'in', 'cat', 'type', 'name', 'pay', 'memo', 'amt']) if (m[k] === undefined && F[k].test(c) && !/잔액|취소|수수료|포인트/.test(c) && c.length < 20) { m[k] = j; break; } }); if (m.date !== undefined && (m.amt !== undefined || m.out !== undefined || m.in !== undefined)) { hi = i; map = m; break; } }
    if (hi < 0) throw new Error('날짜와 금액 칸을 찾지 못했어요. 첫 줄에 날짜·내용·금액 제목이 있어야 해요'); const num = (s) => { const v = parseFloat(String(s || '').replace(/[,\s원₩]/g, '')); return isFinite(v) ? v : 0; }, list = []; let bad = 0;
    for (const r of rows.slice(hi + 1)) { if (!r.some((c) => c.trim())) continue; const g = (k) => (map[k] === undefined ? '' : (r[map[k]] || '').trim()), raw = g('date').replace(/^(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), d = dateIn(raw, opt.today || iso(new Date())); let amt = num(g('amt')), type = 'out'; const ty = g('type'); if (map.out !== undefined || map.in !== undefined) { const o = num(g('out')), n = num(g('in')); if (o || n) { type = o ? 'out' : 'in'; amt = o || n; } } if (/수입|입금/.test(ty)) type = 'in'; else if (/이체/.test(ty) && CATS.move.some((c) => c[0] === g('cat'))) type = 'move'; if (amt < 0) { amt = -amt; if (map.amt !== undefined && !ty && map.cat === undefined) type = 'in'; }
      const name = g('name').replace(/^'(?=[=+\-@])/, ''), tm = (g('time') || raw).match(TIME), c = g('cat'), x = d && fix({ date: d.d, time: tm ? p2(tm[2]) + ':' + tm[3] : '', name, amt, type, cat: CATS[type].some((k) => k[0] === c) ? c : classify(name, type, opt.learned).cat, pay: g('pay'), memo: g('memo').replace(/^'(?=[=+\-@])/, '') }); if (x) list.push(x); else bad++; }
    return { list, bad };
  }
  /** 은행 CSV 는 EUC-KR 인 경우가 많다 */
  const decode = (buf) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { return new TextDecoder('euc-kr').decode(buf); } };
  /** 매달 반복: 아직 안 만든 달만, 정해진 id 로(두 번 만들지 않는다). 31일은 그달 마지막 날로 */
  function repeat(rules, have, today) { const ids = new Set(have.map((x) => x.id)), out = []; for (const r of rules) { let [y, m] = r.from.split('-').map(Number); for (let i = 0; i < 240; i++) { const last = new Date(y, m, 0).getDate(), d = `${y}-${p2(m)}-${p2(Math.min(r.day, last))}`; if (d > today) break; const id = `r:${r.id}:${y}-${p2(m)}`; if (d >= r.from && !ids.has(id)) { const x = fix({ ...r, id, date: d, time: '', at: Date.now(), del: 0 }); if (x) out.push(x); } if (++m > 12) { m = 1; y++; } } } return out; }
  /** 한 달 정리 */
  function month(tx, ym, today = iso(new Date())) { const L = tx.filter((x) => !x.del && x.date.startsWith(ym)), s = (t, l = L) => l.reduce((a, x) => a + (x.type === t ? x.amt : 0), 0), back = L.reduce((a, x) => a + (x.cat === '환불' ? x.amt : 0), 0), [y, m] = ym.split('-').map(Number), P = m === 1 ? `${y - 1}-12` : `${y}-${p2(m - 1)}`, now = ym === today.slice(0, 7), upto = now ? today.slice(8) : '31', prev = tx.filter((x) => !x.del && x.type === 'out' && x.date.startsWith(P) && x.date.slice(8) <= upto), cats = {}; L.forEach((x) => { if (x.type === 'out') cats[x.cat] = (cats[x.cat] || 0) + x.amt; }); return { list: L.sort((a, b) => (b.date + (b.time || '00:00')).localeCompare(a.date + (a.time || '00:00')) || b.at - a.at), out: s('out'), in: s('in'), back, cats: Object.entries(cats).sort((a, b) => b[1] - a[1]), prev: prev.length ? prev.reduce((a, x) => a + x.amt, 0) : null, days: new Date(y, m, 0).getDate(), left: now ? new Date(y, m, 0).getDate() - +today.slice(8) + 1 : 0 }; }
  const api = { VER, CATS, T_KO, iso, norm, classify, parse, line, fix, uid, same, dupes, merge, pack, unpack, lock, locked, unlock, toCsv, fromCsv, decode, repeat, month };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BookCore = api;
})(typeof self !== 'undefined' ? self : this);
