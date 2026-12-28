/* 翻面 Flip: a one-button runner. The world has a day side (up) and a night side (down). */
{
  const cv = document.getElementById('game'), cx = cv.getContext('2d');
  const btn = document.getElementById('play'), out = document.getElementById('score');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const C = { ink: '#17103a', sun: '#ffe45c', sunShade: '#e9b92e', pink: '#ff9ec4', pinkShade: '#e86fa0', spikeEdge: '#43346f' };
  const HINT = '點畫面或按空白鍵翻面';

  let W = 0, H = 0, mid = 0, u = 1, px;            // u: size unit
  let mode = 'demo', side = 1, flip = 1, x = 0, speed = 0, things = [], nextAt = 0, points = 0, t = 0, last = 0, visible = true, overAt = 0;
  let best = 0;
  try { best = +localStorage.getItem('sis-flip-best') || 0; } catch {}

  const reset = m => { mode = m; side = 1; flip = 1; x = 0; points = 0; things = []; nextAt = W * .75; speed = u * 6.2; };

  const size = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return;
    const wasWidth = W;
    W = r.width; H = r.height; mid = H * .5; u = Math.max(34, Math.min(58, H / 8, W / 9)); px = W * (W < 700 ? .22 : .28);
    cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    if (wasWidth !== W && mode !== 'over') reset(mode);
    draw();
  };

  const spawn = () => {
    while (nextAt < x + W + u * 4) {
      const s = Math.random() < .5 ? 1 : -1;
      things.push({ x: nextAt, s, kind: 'spike', n: Math.random() < .35 ? 2 : 1 });
      if (Math.random() < .7) things.push({ x: nextAt + u * .3, s: -s, kind: 'orb' });
      // The gap always leaves time for one flip, however fast the run gets.
      nextAt += Math.max(u * 4.4, speed * .62) + Math.random() * u * 3.2;
    }
    things = things.filter(o => o.x > x - px - u * 3);
  };

  const press = () => {
    if (mode === 'play') side = -side;
    else if (performance.now() - overAt > 350) { reset('play'); btn.hidden = true; out.textContent = '0 分'; if (calm.matches) { last = 0; requestAnimationFrame(tick); } }
  };

  const end = () => {
    mode = 'over'; overAt = performance.now();
    const s = Math.floor(points), record = s > best;
    if (record) { best = s; try { localStorage.setItem('sis-flip-best', best); } catch {} }
    out.textContent = record ? `${s} 分，新紀錄` : `${s} 分，最高 ${best} 分`;
    btn.textContent = '再玩一次'; btn.hidden = false;
  };

  const step = dt => {
    t += dt;
    if (mode === 'over') return;
    x += speed * dt;
    if (mode === 'play') speed = Math.min(u * 14, speed + u * .16 * dt);
    flip += (side - flip) * Math.min(1, dt * 18);
    spawn();
    const me = x + px;
    if (mode === 'demo') { const o = things.find(o => o.kind === 'spike' && o.x > me - u * .6 && o.x - me < u * 2.1); if (o && o.s === side) side = -side; }
    for (const o of things) {
      const d = o.x - me;
      if (o.kind === 'orb') { if (!o.got && Math.abs(d) < u * .7 && flip * o.s > .3) { o.got = true; if (mode === 'play') { points += 5; out.textContent = `${Math.floor(points)} 分`; } } }
      else if (mode === 'play') {
        const reach = o.n === 2 ? u * .72 : u * .5;
        if (Math.abs(d) < reach && flip * o.s > .35) return end();
        if (!o.past && d < -reach) { o.past = true; points += 1; out.textContent = `${Math.floor(points)} 分`; }
      }
    }
  };

  /* Everything is drawn standing on the horizon; the night side is the same drawing turned over. */
  const hills = (k, amp, base, color) => {
    cx.fillStyle = color; cx.beginPath(); cx.moveTo(-4, 0);
    for (let i = -4; i <= W + 12; i += 12) { const q = (i + x * k) / u; cx.lineTo(i, -(base + amp * (Math.sin(q * .42) + .6 * Math.sin(q * .23 + 2)))); }
    cx.lineTo(W + 12, 0); cx.fill();
  };
  const rock = (o, night) => {
    const X = o.x - x;
    for (let i = 0; i < o.n; i++) {
      const c = X + (i - (o.n - 1) / 2) * u * .62, h = u * (i ? .95 : 1.25), w = u * .36;
      cx.fillStyle = night ? C.pink : C.ink; cx.beginPath(); cx.moveTo(c - w, 0); cx.quadraticCurveTo(c - w * .3, -h * .5, c, -h); cx.quadraticCurveTo(c + w * .3, -h * .5, c + w, 0); cx.fill();
      cx.fillStyle = night ? C.pinkShade : C.spikeEdge; cx.beginPath(); cx.moveTo(c + w * .1, 0); cx.quadraticCurveTo(c + w * .1, -h * .5, c, -h); cx.quadraticCurveTo(c + w * .3, -h * .5, c + w, 0); cx.fill();
    }
  };
  const orb = o => {
    if (o.got) return;
    const X = o.x - x, y = -u * .85 - Math.sin(t * 4 + o.x) * u * .08;
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(X, y, u * .24, 0, 7); cx.fill();
    cx.fillStyle = C.sun; cx.beginPath(); cx.arc(X, y, u * .15, 0, 7); cx.fill();
  };

  const draw = () => {
    cx.clearRect(0, 0, W, H);
    let g = cx.createLinearGradient(0, 0, 0, mid); g.addColorStop(0, '#ff6f59'); g.addColorStop(1, '#ffb08a');
    cx.fillStyle = g; cx.fillRect(0, 0, W, mid);
    g = cx.createLinearGradient(0, mid, 0, H); g.addColorStop(0, '#2f49e6'); g.addColorStop(1, '#1a2694');
    cx.fillStyle = g; cx.fillRect(0, mid, W, H - mid);

    const r = Math.min(mid * .3, u * 1.5);
    cx.fillStyle = C.sun; cx.beginPath(); cx.arc(W * .74, mid - r * 1.55, r, 0, 7); cx.fill();
    cx.save(); cx.translate(W * .2, mid + r * 1.95); cx.rotate(-.4); cx.fillStyle = '#dfe6ff'; cx.beginPath(); cx.arc(0, 0, r, .28 * Math.PI, 1.72 * Math.PI); cx.arc(r * .75, 0, r * .779, -1.716, 1.716, true); cx.fill(); cx.restore();
    cx.fillStyle = '#fff';
    for (let i = 0; i < 26; i++) { const sx = (((i * .618 % 1) * W - x * .04) % (W + 20) + W + 20) % (W + 20); cx.globalAlpha = .35 + .3 * (i % 3) / 2; cx.beginPath(); cx.arc(sx, mid + u * 1.7 + (i * 61 % 97) / 97 * Math.max(0, mid - u * 2), 1.2 + i % 3 * .6, 0, 7); cx.fill(); }
    cx.globalAlpha = 1;

    for (const s of [1, -1]) {
      cx.save(); cx.translate(0, mid); cx.scale(1, s);
      hills(.12, u * .42, u * 1.35, s > 0 ? '#ff8f70' : '#2338c4'); hills(.3, u * .3, u * .72, s > 0 ? '#f4523f' : '#1c2cae');
      cx.translate(0, -u * .1);
      for (const o of things) if (o.s === s) o.kind === 'orb' ? orb(o) : rock(o, s < 0);
      cx.restore();
    }
    cx.fillStyle = C.ink; cx.fillRect(0, mid - u * .1, W, u * .2);

    /* The runner */
    const run = mode === 'over' ? 0 : t * 15, w = u * .42, h = u * 1.02, sq = 1 - Math.abs(flip);
    cx.save(); cx.translate(px, mid - flip * u * .1); cx.scale(1 + sq * .25, flip || .01);
    if (mode === 'over') cx.rotate(-.35);
    cx.strokeStyle = C.ink; cx.lineWidth = u * .13; cx.lineCap = 'round';
    for (const p of [0, Math.PI]) { const a = Math.sin(run + p); cx.beginPath(); cx.moveTo(a > 0 ? w * .3 : -w * .3, -u * .3); cx.lineTo(a * w * .75, -u * .06 - Math.max(0, Math.cos(run + p)) * u * .12); cx.stroke(); }
    const bob = Math.abs(Math.sin(run)) * u * .05; cx.translate(0, -u * .2 - bob);
    cx.fillStyle = C.sun; cx.beginPath(); cx.roundRect(-w, -h + u * .1, w * 2, h - u * .1, [w, w, u * .16, u * .16]); cx.fill();
    cx.save(); cx.clip(); cx.fillStyle = C.sunShade; cx.beginPath(); cx.ellipse(-w * 1.05, -h * .35, w * .75, h * .8, 0, 0, 7); cx.fill(); cx.restore();
    cx.fillStyle = C.ink;
    const blink = t % 3.4 < .12 && mode !== 'over' ? .15 : 1;
    for (const e of [.08, .6]) { cx.beginPath(); cx.ellipse(w * e, -h * .55, u * .065, u * .1 * blink, 0, 0, 7); cx.fill(); }
    cx.restore();
  };

  const tick = now => {
    const dt = last ? Math.min(.04, (now - last) / 1000) : 0; last = now;
    if (visible) { step(dt); draw(); }
    if (visible && !document.hidden && (!calm.matches || mode === 'play')) requestAnimationFrame(tick); else last = 0;
  };
  const wake = () => { if (!last && visible && !document.hidden) { if (calm.matches && mode !== 'play') draw(); else requestAnimationFrame(tick); } };

  cv.addEventListener('pointerdown', e => { if (e.button === 0) press(); });
  cv.addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
  btn.addEventListener('click', () => { overAt = 0; press(); cv.focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', wake);
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible && mode === 'play') { reset('demo'); btn.textContent = '開始玩'; btn.hidden = false; out.textContent = HINT; } wake(); });
  seen.observe(cv);
  const sized = new ResizeObserver(size); sized.observe(cv);
  size(); reset('demo'); x = 0; spawn(); draw(); wake();

  /* The logo turns half way round and still reads SIS. */
  const mark = document.getElementById('turn'); let turns = 0;
  mark.addEventListener('click', () => { mark.firstElementChild.style.transform = `rotate(${++turns * 180}deg)`; });
}
