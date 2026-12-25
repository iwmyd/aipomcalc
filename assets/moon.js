/* 달: 지금 고른 곳의 하늘에서 달이 있는 자리·차고 기운 모양·기운 방향을 계산해 풍경 위에 그린다(산 뒤로는 가려진다).
 * 자리는 하늘을 가로 180도(가운데가 남중 방향)로 펼쳐 놓은 것이다. 5분마다 sky 와 함께 다시 그린다. 식은 Meeus 의 달 위치 급수 앞쪽 항(오차 0.2도 안팎) */
(() => {
  const rd = Math.PI / 180, S = window.Sky, box = document.querySelector('.scene'); if (!S || !box) return; const si = (x) => Math.sin(x * rd), co = (x) => Math.cos(x * rd);
  const at = (ms, la, lo) => { const d = ms / 864e5 - 10957.5, l0 = 218.316 + 13.17639648 * d, m = 134.963 + 13.06499295 * d, f = 93.272 + 13.2293502 * d, D = 297.85 + 12.19074912 * d, g = 357.529 + 0.98560028 * d;
    const L = l0 + 6.289 * si(m) - 1.274 * si(m - 2 * D) + 0.658 * si(2 * D) - 0.186 * si(g) - 0.059 * si(2 * m - 2 * D) - 0.057 * si(m - 2 * D + g) + 0.053 * si(m + 2 * D) + 0.046 * si(2 * D - g) + 0.041 * si(m - g) - 0.035 * si(D) - 0.031 * si(m + g) + 0.214 * si(2 * m) - 0.114 * si(2 * f), b = 5.128 * si(f) + 0.281 * si(m + f) + 0.278 * si(m - f) + 0.173 * si(2 * D - f) + 0.055 * si(2 * D + f - m) + 0.046 * si(2 * D - f - m);
    const s = S.sun(ms, la, lo), q = S.eq(ms, la, lo, L, b), alt = q.alt - 0.95 * co(q.alt), da = s.az - q.az, e = Math.acos(co(b) * co(L - s.lon)) / rd; return { alt, az: q.az, lit: (1 - co(e)) / 2, wax: si(L - s.lon) > 0, tilt: Math.atan2(si(da) * co(s.alt), co(alt) * si(s.alt) - si(alt) * co(s.alt) * co(da)) }; };
  const name = (m) => (m.lit < 0.03 ? '그믐·초승' : m.lit > 0.97 ? '보름달' : m.lit > 0.44 && m.lit < 0.56 ? (m.wax ? '상현달' : '하현달') : m.lit < 0.5 ? (m.wax ? '초승달' : '그믐달') : m.wax ? '차오르는 달' : '기우는 달');
  let cv = null, mask = {}; const load = (w) => mask[w] || (mask[w] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `/assets/scene/sky${w}.webp`; }));
  const draw = async (k) => {
    const G = k.geo, m = at(k.ms, G[2], G[3]); k.moon = m; m.name = name(m); if (!cv) { cv = document.createElement('canvas'); box.append(cv); } const w = innerWidth >= 1100 ? '' : '-m', W = w ? 960 : 1680, H = w ? 2000 : 945, c = cv.getContext('2d'); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } else c.clearRect(0, 0, W, H);
    const rel = S.w1(m.az - (k.mir ? 0 : 180)); if (!k.fixed && m.alt > 0 && Math.abs(rel) < 90 && m.lit > 0.02) {
      const x = W / 2 + (rel / 90) * (w ? 400 : 780), hz = H * 0.44, y = hz - (hz - H * 0.05) * si(m.alt) ** 0.8, r = w ? 25 : 17, day = Math.max(0, Math.min(1, (k.sun.alt + 8) / 14)), a = 1 - 0.45 * day;
      if (day < 1) { const g = c.createRadialGradient(x, y, r * 0.8, x, y, r * 7); g.addColorStop(0, `rgb(214 226 250 / ${0.2 * m.lit * (1 - day)})`); g.addColorStop(1, 'rgb(214 226 250 / 0)'); c.fillStyle = g; c.fillRect(x - r * 7, y - r * 7, r * 14, r * 14); }
      /* 밝은 반쪽 + 명암 경계 타원. 밝은 쪽이 해를 향한다 */ c.save(); c.translate(x, y); c.rotate(m.tilt); c.globalAlpha = a; const f = c.createLinearGradient(0, -r, 0, r); f.addColorStop(0, '#fffdf4'); f.addColorStop(1, '#e6e9f2'); c.fillStyle = f; c.beginPath(); c.arc(0, 0, r, Math.PI, 0); c.ellipse(0, 0, r, Math.abs(1 - 2 * m.lit) * r, 0, 0, Math.PI, m.lit < 0.5); c.closePath(); c.fill();
      c.clip(); c.fillStyle = `rgb(122 134 160 / ${0.26 - 0.1 * day})`; for (const [p, q, s] of [[-0.3, -0.32, 0.3], [0.16, -0.38, 0.22], [0.36, -0.1, 0.24], [-0.46, 0.08, 0.26], [-0.12, 0.42, 0.2], [0.5, 0.26, 0.14]]) { c.beginPath(); c.ellipse(p * r, q * r, s * r, s * r * 0.8, 0.4, 0, 7); c.fill(); } c.restore();
      const im = await load(w); if (im) { c.globalCompositeOperation = 'destination-in'; if (k.mir) { c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(im, 0, 0, W, H); c.restore(); } else c.drawImage(im, 0, 0, W, H); c.globalCompositeOperation = 'source-over'; } }
    dispatchEvent(new CustomEvent('ac-moon', { detail: cv })); };
  window.Moon = { at, name, draw }; const p0 = S.paint; S.paint = () => { const k = p0(); draw(k); return k; }; S.paint(); let last = innerWidth >= 1100; addEventListener('resize', () => { if (last !== innerWidth >= 1100) { last = !last; draw(S.now); } });
})();
