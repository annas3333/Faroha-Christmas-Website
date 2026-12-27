/* The rotating Christmas tree: every branch and ornament has a 3D position on a cone,
   projected and depth-sorted each frame. Units: base of tree at (0,0), top near y = -560. */
const Tree = (() => {
  const r = rng(5);
  const TOP = -545, BOTTOM = -55, RAD = 205;
  const radiusAt = h => 14 + RAD * Math.pow(h, .92);          // h: 0 top .. 1 bottom
  const yAt = h => TOP + h * (BOTTOM - TOP);
  const LED = [['255,205,100'], ['255,80,80', '90,230,130'], ['110,170,255', '230,245,255'],
               ['255,80,80', '255,200,80', '90,230,140', '110,170,255', '235,120,255']];
  const items = [];
  const add = (type, h, th, depth, extra) => items.push({ type, h, th, rad: radiusAt(h) * depth, y: yAt(h), kick: 0, ...extra });

  // foliage
  for (let i = 0; i < 430; i++) {
    const h = Math.pow((i + .5) / 430, .68);
    add('leaf', h, i * 2.39996, .58 + r() * .42, { v: i % 3, size: 40 + h * 34 + r() * 12 });
  }
  // inner fill keeps the tree dense from every side
  for (let i = 0; i < 110; i++) { const h = Math.sqrt((i + .5) / 110); add('leaf', h, i * 2.39996 + 1, .3 * r(), { v: 2, size: 46 + h * 40 }); }
  // LED strand spiralling around the branches
  for (let i = 0; i < 150; i++) { const h = .06 + .92 * i / 149; add('led', h, i * .262, 1.02, { i }); }
  // twinkling fairy lights
  const TW = ['255,230,160', '255,150,120', '170,220,255', '190,255,190', '255,190,240'];
  for (let i = 0; i < 70; i++) add('tw', .08 + r() * .9, r() * TAU, .9 + r() * .15, { c: TW[i % 5], p: r() * TAU });

  // ornaments: spread evenly so there is always something to tap at the front
  const toys = ['santa', 'sleigh', 'deer', 'deer', 'santa', 'sleigh', 'deer'];
  const rest = ['bell', 'cane', 'candle', 'gift', 'star', 'horse', 'bow'];
  const kinds = [];
  for (let i = 0; i < 70; i++) kinds.push(i % 10 === 3 ? toys[(i / 10) | 0] : i % 2 ? rest[((i / 2) | 0) % rest.length] : 'ball');
  const BALL = ['#d92f3f', '#f2b93b', '#2e9e63', '#3b6fd6', '#cfd8ea', '#a33fb0'];
  kinds.forEach((k, i) => {
    const h = .1 + .86 * Math.pow((i + .5) / kinds.length, .85);
    add('orn', h, i * 2.39996 + .5, 1.06, { kind: k, color: BALL[i % BALL.length], size: k === 'ball' ? 10 + (i * 7 % 8) : 17, p: r() * TAU });
  });
  // ribbons
  for (let i = 0; i < 90; i++) { const h = .2 + .72 * i / 89; add('ribbon', h, -i * .19 + 2, 1.0, { i }); }

  const leafSprites = [['#0f4a30', '#1d6b43'], ['#135638', '#2a8250'], ['#0a3524', '#155238']].map(([a, b]) => {
    const c = makeCanvas(96, 72), g = c.getContext('2d'), q = rng(a.charCodeAt(2) * 31 + b.charCodeAt(3));
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = 10 + q() * 76, y = 14 + q() * 34, len = 9 + q() * 13, ang = Math.PI / 2 + (x - 48) / 48 * -1.1 + (q() - .5);
      g.strokeStyle = q() > .5 ? a : b; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
    }
    g.strokeStyle = 'rgba(225,240,255,.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 10; i++) { const x = 16 + q() * 64, y = 12 + q() * 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 2); g.stroke(); }
    return c;
  });

  let angle = 0, ledMode = 0, ledFlash = 0, topKick = 0;
  let projected = [];

  function project(it) {
    const a = it.th + angle, z = Math.cos(a) * it.rad;
    return { it, x: Math.sin(a) * it.rad, y: it.y + z * .16, z };
  }

  /* Small detailed decorations, drawn around (0,0). `k` is the click animation 1 -> 0. */
  const art = {
    ball(c, o, k) {
      circle(c, 0, 0, o.size, o.color);
      circle(c, 0, o.size * .1, o.size * .82, 'rgba(0,0,0,.12)');
      circle(c, -o.size * .32, -o.size * .34, o.size * .28, 'rgba(255,255,255,.75)');
      rect(c, -3, -o.size - 4, 6, 5, '#e9c46a');
      if (o.size > 13) { c.strokeStyle = 'rgba(255,240,200,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-o.size, 0); c.quadraticCurveTo(0, o.size * .5, o.size, 0); c.stroke(); }
    },
    bell(c) {
      c.fillStyle = '#f4c542'; c.beginPath(); c.moveTo(-14, 10); c.quadraticCurveTo(-10, 8, -9, -4); c.arc(0, -4, 9, Math.PI, 0); c.quadraticCurveTo(10, 8, 14, 10); c.fill();
      circle(c, 0, 13, 4, '#b98620'); poly(c, [[0, -12], [-10, -18], [-9, -9]], '#d92f3f'); poly(c, [[0, -12], [10, -18], [9, -9]], '#d92f3f');
    },
    cane(c) {
      const p = () => { c.beginPath(); c.moveTo(4, 18); c.lineTo(4, -8); c.arc(-4, -8, 8, 0, Math.PI, true); c.stroke(); };
      c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = '#fff'; p(); c.setLineDash([5, 6]); c.strokeStyle = '#d92f3f'; p(); c.setLineDash([]);
    },
    candle(c, o, k) {
      rrect(c, -5, -6, 10, 22, 2, '#f7ecd2'); rect(c, -9, 15, 18, 5, '#e9b949');
      const f = 1 + k + .12 * Math.sin(App.time * 11 + o.p);
      glow(c, 0, -13, 20 * f, '255,180,70', .9); ellipse(c, 0, -13 - k * 3, 3.5 * f, 7 * f, '#ffe58a');
    },
    gift(c, o, k) {
      rect(c, -12, -8, 24, 22, o.color); rect(c, -3, -8, 6, 22, '#ffe08a');
      c.save(); c.translate(0, -k * 16); rect(c, -14, -13, 28, 7, o.color); rect(c, -3, -13, 6, 7, '#ffe08a');
      ellipse(c, -6, -16, 6, 3.5, '#ffe08a'); ellipse(c, 6, -16, 6, 3.5, '#ffe08a'); c.restore();
    },
    star(c, o, k) { glow(c, 0, 0, 28 + k * 30, '255,220,120', .7 + .3 * Math.sin(App.time * 3 + o.p)); star(c, 0, 0, 15, '#ffdf7a', k * TAU); },
    horse(c) {                                                  // little rocking horse
      c.strokeStyle = '#d92f3f'; c.lineWidth = 3; c.beginPath(); c.arc(0, -8, 22, .9, 2.25); c.stroke();
      ellipse(c, 0, 2, 11, 7, '#c98a4b'); poly(c, [[5, 0], [12, -16], [19, -12], [12, 3]], '#c98a4b');
      rect(c, -8, 6, 4, 9, '#a96d35'); rect(c, 5, 6, 4, 9, '#a96d35'); circle(c, 14, -12, 1.5, '#222');
    },
    bow(c) {
      for (const s of [-1, 1]) { poly(c, [[0, 0], [17 * s, -10], [17 * s, 8]], '#d92f3f'); poly(c, [[0, 0], [11 * s, 19], [3 * s, 17]], '#b81f30'); }
      circle(c, 0, 0, 5, '#ffcf66');
    },
    santa(c, o, k) {
      const wave = Math.sin(k * 20) * 6 * k;
      ellipse(c, 0, 8, 13, 14, '#d92f3f'); rect(c, -13, 8, 26, 4, '#2b2320'); rect(c, -3, 7, 6, 6, '#f2c14e');
      c.strokeStyle = '#d92f3f'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(9, 2); c.lineTo(19, -8 + wave); c.stroke();
      circle(c, 20, -10 + wave, 3.5, '#fff');
      circle(c, 0, -10, 9, '#f2c3a0'); ellipse(c, 0, -3, 9, 7, '#fff');
      poly(c, [[-11, -14], [11, -14], [6, -28], [-13, -25]], '#d92f3f'); rrect(c, -11, -18, 22, 6, 3, '#fff'); circle(c, -14, -24, 4, '#fff');
      circle(c, -3, -11, 1.5, '#222'); circle(c, 3, -11, 1.5, '#222');
      rect(c, -9, 20, 7, 5, '#2b2320'); rect(c, 2, 20, 7, 5, '#2b2320');
    },
    sleigh(c) {
      c.fillStyle = '#c4262f'; c.beginPath(); c.moveTo(-24, -10); c.quadraticCurveTo(-22, 10, 4, 9); c.quadraticCurveTo(24, 8, 22, -6); c.lineTo(12, -2); c.quadraticCurveTo(-8, 2, -16, -16); c.fill();
      rect(c, -12, -12, 10, 10, '#2e9e63'); rect(c, -2, -9, 9, 8, '#f2b93b');
      c.strokeStyle = '#f2c14e'; c.lineWidth = 3; c.beginPath(); c.moveTo(-22, 17); c.lineTo(18, 17); c.quadraticCurveTo(32, 16, 27, 5); c.stroke();
      rect(c, -12, 9, 3, 8, '#f2c14e'); rect(c, 9, 9, 3, 8, '#f2c14e');
    },
    deer(c, o, k) {
      ellipse(c, -2, 6, 13, 8, '#a5682f');
      c.strokeStyle = '#8a5223'; c.lineWidth = 3.5; c.lineCap = 'round';
      for (const x of [-11, -5, 2, 7]) { c.beginPath(); c.moveTo(x, 10); c.lineTo(x + Math.sin(k * 18 + x) * 4 * k, 21); c.stroke(); }
      c.lineWidth = 6; c.beginPath(); c.moveTo(7, 3); c.lineTo(12, -9); c.stroke(); circle(c, 13, -11, 6.5, '#a5682f');
      c.lineWidth = 2; c.strokeStyle = '#e8cf9e'; c.beginPath();
      c.moveTo(11, -16); c.lineTo(8, -27); c.moveTo(10, -21); c.lineTo(3, -23); c.moveTo(15, -16); c.lineTo(20, -26); c.moveTo(18, -21); c.lineTo(24, -21); c.stroke();
      circle(c, 19, -9, 2.8 + k * 2, '#ff4040'); circle(c, 13, -13, 1.3, '#222');
    }
  };

  return {
    update(dt) {
      angle += dt * .26;                                        // one turn about every 24 s
      ledFlash = Math.max(0, ledFlash - dt);
      topKick = Math.max(0, topKick - dt * .7);
      for (const it of items) if (it.kick) it.kick = Math.max(0, it.kick - dt * .8);
    },
    spin(d) { angle += d; },
    draw(ctx, time) {
      ellipse(ctx, 0, 6, 120, 18, 'rgba(0,0,0,.35)');
      rect(ctx, -22, -75, 44, 62, '#5a3520');
      poly(ctx, [[-48, -30], [48, -30], [36, 8], [-36, 8]], '#8d2430'); rect(ctx, -50, -36, 100, 10, '#e2ae48');
      glow(ctx, 0, -280, 330, '255,190,90', .14);
      const g = ctx.createLinearGradient(0, TOP, 0, BOTTOM); g.addColorStop(0, '#14573a'); g.addColorStop(1, '#0a3022');
      poly(ctx, [[0, TOP - 6], [RAD * .66, BOTTOM - 12], [-RAD * .66, BOTTOM - 12]], g);

      projected = items.map(project).sort((a, b) => a.z - b.z);
      const colors = LED[ledMode];
      let prevLed = {};
      for (const p of projected) if (p.it.type === 'led') prevLed[p.it.i] = p;
      let prevRib = {};
      for (const p of projected) if (p.it.type === 'ribbon') prevRib[p.it.i] = p;

      for (const p of projected) {
        const it = p.it, shade = .55 + .45 * clamp((p.z / (it.rad || 1) + 1) / 2);
        if (it.type === 'leaf') {
          const s = it.size;
          ctx.globalAlpha = 1;
          ctx.drawImage(leafSprites[p.z < 0 ? 2 : it.v], p.x - s / 2, p.y - s * .32, s, s * .75);
        } else if (it.type === 'ribbon') {
          const q = prevRib[it.i - 1];
          if (q && p.z > -40) {
            ctx.strokeStyle = `rgba(232,183,78,${shade})`; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke();
          }
        } else if (it.type === 'led') {
          const q = prevLed[it.i - 1], c = colors[it.i % colors.length];
          if (q && p.z > -20) { ctx.strokeStyle = 'rgba(30,40,20,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
          const tw = .65 + .35 * Math.sin(time * 4 - it.i * .5);
          glow(ctx, p.x, p.y, 11 + ledFlash * 12, c, tw * shade);
          circle(ctx, p.x, p.y, 2.4, `rgb(${c})`);
        } else if (it.type === 'tw') {
          glow(ctx, p.x, p.y, 9, it.c, Math.pow(.5 + .5 * Math.sin(time * 2.3 + it.p), 2) * shade);
        } else {
          const k = it.kick;
          ctx.save(); ctx.translate(p.x, p.y);
          ctx.rotate(Math.sin(time * 1.3 + it.p) * .06 + Math.sin(k * 16) * .45 * k);
          let dx = 0, dy = 0;
          if (it.kind === 'sleigh') { dx = Math.sin(k * Math.PI * 2) * 26 * k; dy = -Math.sin(k * Math.PI) * 22; }
          if (it.kind === 'deer' || it.kind === 'santa') dy = -Math.abs(Math.sin(k * 9)) * 16 * k;
          const sc = (1 + p.z / RAD * .12) * (1 + Math.sin(k * Math.PI) * .3);
          ctx.translate(dx, dy); ctx.scale(sc, sc);
          if (k) glow(ctx, 0, 0, 44, '255,225,150', k);
          art[it.kind](ctx, it, k);
          if (p.z < 0) ctx.globalAlpha = 1;
          ctx.restore();
        }
      }
      // tree-top star
      const pulse = .85 + .15 * Math.sin(time * 2.4);
      glow(ctx, 0, TOP - 18, 70 * pulse + topKick * 60, '255,215,110', .9);
      star(ctx, 0, TOP - 18, 29 * (1 + Math.sin(topKick * Math.PI) * .4), '#ffe58f', topKick * TAU);
    },
    /* x,y in tree units; reach = tap radius in tree units. Returns true if something responded. */
    tap(x, y, reach, hoverOnly = false) {
      if (Math.hypot(x, y - (TOP - 18)) < 34 + reach * .3) {
        if (!topKick) { topKick = 1; if (!hoverOnly) { Music.chime(1319); Music.chime(1760, .12); } }
        return 'star';
      }
      let best = null, bd = reach;
      for (const p of projected) {
        if (p.it.type !== 'orn' || p.z < -25) continue;
        const d = Math.hypot(p.x - x, p.y - y) - p.z * .02;
        if (d < bd) { bd = d; best = p; }
      }
      // a tap that lands closer to a bulb on the LED strand than to any ornament changes the strand
      if (!hoverOnly && projected.some(p => p.it.type === 'led' && p.z > 30 &&
          Math.hypot(p.x - x, p.y - y) < Math.min(18, best ? Math.hypot(best.x - x, best.y - y) * .8 : 18))) {
        ledMode = (ledMode + 1) % LED.length; ledFlash = .8; Music.chime(1047);
        return 'led';
      }
      if (best) {
        if (hoverOnly) { if (!best.it.kick) best.it.kick = .35; return best.it.kind; }
        best.it.kick = 1;
        if (best.it.kind === 'ball') best.it.color = BALL[(BALL.indexOf(best.it.color) + 1) % BALL.length];
        const notes = { bell: 1568, santa: 659, deer: 784, sleigh: 988, star: 1319 };
        Music.chime(notes[best.it.kind] || 1175);
        if (best.it.kind === 'bell') { Music.chime(2093, .18); Music.chime(1568, .36); }
        return best;
      }
      if (hoverOnly) return null;
      const h = (y - TOP) / (BOTTOM - TOP);
      if (h > 0 && h < 1.08 && Math.abs(x) < radiusAt(h) + 12) {        // tap the branches: LED strip changes
        ledMode = (ledMode + 1) % LED.length; ledFlash = .8; Music.chime(1047);
        return 'led';
      }
      return null;
    },
    get ledMode() { return ledMode; },
    get angle() { return angle; },
    /* for tests */ front() { return projected.filter(p => p.it.type === 'orn' && p.z > 60); }
  };
})();
