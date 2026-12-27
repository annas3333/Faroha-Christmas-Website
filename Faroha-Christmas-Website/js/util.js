/* Shared helpers and the single animation clock. */
const App = window.App = { W: 0, H: 0, DPR: 1, time: 0 };

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const seg = (t, a, b) => clamp((t - a) / (b - a));          // progress of a sub-phase
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

/* Tweens advance by a CLAMPED frame time. If Safari stalls a frame (image decode,
   tab switch, address bar resize) the animation waits instead of jumping to its end. */
const Tween = {
  list: [],
  run(duration, onUpdate) {
    return new Promise(done => this.list.push({ t: 0, duration, onUpdate, done, started: false }));
  },
  step(dt) {
    for (const a of this.list.slice()) {
      if (a.started) a.t += dt; else a.started = true;       // first frame is always progress 0
      const p = clamp(a.t / a.duration);
      a.onUpdate(p);
      if (p >= 1) { this.list.splice(this.list.indexOf(a), 1); a.done(); }
    }
  }
};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  return c;
}

/* Pre-rendered glows: much cheaper than shadowBlur on iPhone. */
const glowCache = {};
function glowSprite(rgb) {
  if (!glowCache[rgb]) {
    const c = makeCanvas(64, 64), g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, `rgba(${rgb},1)`);
    grd.addColorStop(.25, `rgba(${rgb},.55)`);
    grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    glowCache[rgb] = c;
  }
  return glowCache[rgb];
}
function glow(ctx, x, y, r, rgb, alpha = 1, additive = true) {
  if (alpha <= 0 || r <= 0) return;
  const a = ctx.globalAlpha, op = ctx.globalCompositeOperation;
  ctx.globalAlpha = a * Math.min(1, alpha);
  if (additive) ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = a; ctx.globalCompositeOperation = op;
}

function circle(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
function ellipse(ctx, x, y, rx, ry, fill) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function poly(ctx, pts, fill) {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function rrect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function star(ctx, x, y, r, fill, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

/* Sparkle particles, shared by every scene (coordinates are screen pixels). */
const Sparks = {
  list: [],
  burst(x, y, n = 18, power = 120, rgb = '255,214,130') {
    for (let i = 0; i < n && this.list.length < 420; i++) {
      const a = Math.random() * TAU, v = power * (.25 + Math.random());
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .3,
        life: .6 + Math.random() * .9, age: 0, r: 2 + Math.random() * 5, rgb });
    }
  },
  draw(ctx, dt) {
    this.list = this.list.filter(p => (p.age += dt) < p.life);
    for (const p of this.list) {
      p.vy += 90 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.age / p.life;
      glow(ctx, p.x, p.y, p.r * 2.4 * k + 1, p.rgb, k);
    }
  }
};

/* Falling snow. Positions are fractions of the screen so resizing is seamless. */
const Snow = (() => {
  const r = rng(77);
  const flakes = Array.from({ length: 190 }, () => ({ x: r(), y: r(), z: .25 + r() * .75, p: r() * TAU }));
  return {
    draw(ctx, dt, amount = 1) {
      const n = Math.floor(flakes.length * amount * (App.W < 700 ? .7 : 1));
      ctx.fillStyle = '#eef4ff';
      for (let i = 0; i < n; i++) {
        const f = flakes[i];
        f.y += dt * (.025 + f.z * .06); f.p += dt;
        f.x += Math.sin(f.p) * dt * .008 + dt * .004;
        if (f.y > 1.02) f.y = -.02;
        if (f.x > 1.02) f.x = -.02;
        ctx.globalAlpha = .3 + f.z * .6;
        ctx.beginPath(); ctx.arc(f.x * App.W, f.y * App.H, f.z * 2.6, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };
})();
