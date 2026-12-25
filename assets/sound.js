/* 일셈 소리 — 고요한 호수에 떨어지는 물방울. 음원 파일 없이 모두 직접 합성한다(저작권·내려받기 없음).
 * 화면 설정에서 켰을 때만 glass.js 가 이 파일을 부른다. 같은 엔진으로 런칭 영상 소리도 만든다(brand/launch). */
(function (W) {
  const hz = (m) => 440 * 2 ** ((m - 69) / 12), KEY = { 0: 62, 1: 64, 2: 66, 3: 69, 4: 71, 5: 74, 6: 76, 7: 78, 8: 81, 9: 83, '00': 62, '.': 86 };
  /** 라장조 다섯 음만 쓴다 — 어떤 순서로 눌러도 부딪히지 않는다 */
  const CH = [[38, 57, 62, 66, 73], [35, 57, 62, 66, 69], [43, 55, 62, 66, 71], [40, 55, 59, 66, 71]], PENTA = [74, 76, 78, 81, 83, 86, 88, 90];
  function engine(ctx, out) {
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), nd = noise.getChannelData(0); let p = 0; for (let i = 0; i < nd.length; i++) { p = p * 0.96 + (Math.random() * 2 - 1) * 0.04; nd[i] = p * 5; }
    for (let i = 0; i < 4800; i++) { const k = i / 4800; nd[i] = nd[i] * k + nd[nd.length - 4800 + i] * (1 - k); }
    const len = Math.floor(ctx.sampleRate * 3.6), ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let q = 0; for (let i = 0; i < len; i++) { const x = i / len, a = 0.75 - 0.68 * x; q += ((Math.random() * 2 - 1) - q) * a; d[i] = q * (1 - x) ** 3.2 * Math.min(1, i / 900); } }
    const room = ctx.createConvolver(), wet = ctx.createGain(), dry = ctx.createGain(); room.buffer = ir; wet.gain.value = 0.62; room.connect(wet).connect(out); dry.connect(out);
    const to = (n, pan, send) => { const s = ctx.createStereoPanner(), w = ctx.createGain(); s.pan.value = pan; w.gain.value = send; n.connect(s); s.connect(dry); s.connect(w).connect(room); };
    const tone = (t, f0, f1, bend, dec, g, pan, send, type) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + bend); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + dec); o.connect(a); to(a, pan, send); o.start(t); o.stop(t + dec + 0.03); };
    /** 물방울: 물에 닿으며 생긴 공기 방울이 작아져 음이 올라간다. 뒤이어 튀어 오른 작은 방울 하나 */
    const drop = (t, m, g = 0.2, pan = 0, send = 0.8) => { const f = hz(m); tone(t, f * 0.72, f, 0.045, 0.2, g, pan, send); tone(t + 0.012, f * 1.5, f * 2.02, 0.03, 0.08, g * 0.16, pan, send); tone(t + 0.1, f * 1.12, f * 1.5, 0.03, 0.1, g * 0.24, pan * 0.6, send); };
    /** 울림 그릇: 길게 사라지는 맑은 음 */
    const bowl = (t, m, g = 0.07, pan = 0, d = 4.5) => { const f = hz(m); [[1, 1, d], [1.003, 0.6, d], [2.01, 0.22, d * 0.55], [2.76, 0.1, d * 0.3]].forEach(([k, a, e]) => { const o = ctx.createOscillator(), n = ctx.createGain(); o.frequency.value = f * k; n.gain.setValueAtTime(0.0001, t); n.gain.exponentialRampToValueAtTime(g * a, t + 0.03); n.gain.exponentialRampToValueAtTime(0.0001, t + e); o.connect(n); to(n, pan, 0.9); o.start(t); o.stop(t + e + 0.05); }); };
    /** 잔잔한 화음: 6초에 걸쳐 차오르고 빠진다 */
    const pad = (t, d, ms, g = 0.02) => ms.forEach((m, j) => [-1, 1].forEach((k) => { const o = ctx.createOscillator(), n = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = j ? 'triangle' : 'sine'; o.frequency.value = hz(m); o.detune.value = k * 4; l.type = 'lowpass'; l.frequency.value = 620; const v = g * (j ? 1 : 1.5); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + d * 0.42); n.gain.setValueAtTime(v, t + d * 0.58); n.gain.linearRampToValueAtTime(0, t + d); o.connect(l).connect(n); to(n, k * 0.5, 0.7); o.start(t); o.stop(t + d + 0.05); }));
    /** 호숫가 물결: 아주 낮은 물소리가 천천히 밀려왔다 물러난다 */
    const water = (t, g = 0.05) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), n = ctx.createGain(), l = ctx.createOscillator(), a = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(g, t + 4); l.frequency.value = 0.09; a.gain.value = g * 0.45; l.connect(a).connect(n.gain); s.connect(f).connect(n); to(n, 0, 0.15); s.start(t); l.start(t); return () => { s.stop(); l.stop(); }; };
    return { drop, bowl, pad, water, CH, PENTA };
  }
  W.SoundKit = { engine, hz };
  if (!W.document || W.OfflineOnly) return;

  const get = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  let ctx, E, fxG, bgG, tm = 0, next = 0, bar = 0, dropAt = 0, stop = null;
  const vol = () => (Number(get('ac-vol') || 60) / 100) ** 1.6, up = () => { if (!ctx) { ctx = new (W.AudioContext || W.webkitAudioContext)({ latencyHint: 'interactive' }); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.connect(ctx.destination); fxG = ctx.createGain(); fxG.connect(lim); bgG = ctx.createGain(); bgG.gain.value = 0; bgG.connect(lim); E = { fx: engine(ctx, fxG), bg: engine(ctx, bgG) }; } fxG.gain.value = vol() * 1.5; return ctx; };
  const plan = () => { const n = ctx.currentTime + 2.5; while (next < n) { E.bg.pad(next, 14, CH[bar % 4]); if (bar % 2) E.bg.bowl(next + 3, CH[bar % 4][3] + 12, 0.035, 0.3); next += 9; bar++; } while (dropAt < n) { E.bg.drop(dropAt, PENTA[Math.floor(Math.random() * 8)], 0.03 + Math.random() * 0.05, Math.random() * 1.4 - 0.7, 1.3); dropAt += 1.6 + Math.random() * 4.2; } };
  const bgm = (on) => { if (on) { up(); if (!stop) { stop = E.bg.water(ctx.currentTime + 0.05); next = ctx.currentTime + 0.1; dropAt = ctx.currentTime + 1.2; plan(); tm = setInterval(plan, 900); } bgG.gain.setTargetAtTime(vol() * 1.4, ctx.currentTime, 0.8); } else if (stop) { bgG.gain.setTargetAtTime(0, ctx.currentTime, 0.25); clearInterval(tm); const s = stop; stop = null; setTimeout(s, 1500); } };
  const wake = () => { if (get('ac-bgm')) bgm(true); if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume(); };
  /* 계산기 키마다 다른 음, = 은 물결 셋, 지우기는 낮은 물방울 하나, 나머지 단추는 작은 물방울 */
  const play = (e) => { if (!get('ac-fx')) return; up(); ctx.resume(); const t = ctx.currentTime + 0.005, k = e.closest('.dk, .k'), x = k ? (k.dataset.k || k.textContent).trim() : '', F = E.fx; if (KEY[x]) return F.drop(t, KEY[x], 0.2); if (k && /^(=|Enter)$/.test(x)) { [74, 81, 86].forEach((m, i) => F.drop(t + i * 0.11, m, 0.17 - i * 0.03, (i - 1) * 0.3)); return F.bowl(t + 0.2, 74, 0.05); } if (k && /^(AC|C|⌫|clear|back|del)$/i.test(x)) return F.drop(t, 54, 0.2); if (k) return F.drop(t, 59, 0.18); if (e.closest('#t-go, .ask-row button, .b-ok, .b-line button')) { F.drop(t, 69, 0.18); return F.drop(t + 0.13, 78, 0.12, 0.2); } F.drop(t, 78, 0.07); };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button, a[href], summary, label'); if (b && !b.closest('[data-snd]')) play(b); }, true);
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !document.querySelector('.d-keys') || e.target.closest('input, textarea, select, dialog')) return; if (KEY[e.key] || /^(Enter|=)$/.test(e.key)) { if (!get('ac-fx')) return; up(); ctx.resume(); if (KEY[e.key]) E.fx.drop(ctx.currentTime, KEY[e.key], 0.2); else [74, 81, 86].forEach((m, i) => E.fx.drop(ctx.currentTime + i * 0.11, m, 0.16 - i * 0.03)); } });
  ['pointerdown', 'keydown'].forEach((n) => addEventListener(n, wake, { passive: true })); document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else wake(); });
  W.Sound = { sync: () => { up(); ctx.resume(); bgm(!!get('ac-bgm')); }, test: () => { up(); ctx.resume(); E.fx.drop(ctx.currentTime + 0.02, 74, 0.2); E.fx.drop(ctx.currentTime + 0.2, 81, 0.12, 0.2); }, get state() { return ctx ? ctx.state : 'none'; }, get ctx() { return ctx; }, get out() { return [fxG, bgG]; } };
  if (get('ac-bgm')) wake();
})(typeof window === 'undefined' ? globalThis : window);
