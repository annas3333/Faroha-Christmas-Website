/* Stage three, path two: the envelope flies forward, opens, and the letter slides out.
   The living room stays visible behind a soft dim. */
const Letter = (() => {
  const $ = id => document.getElementById(id);
  const s = { dim: 0, k: 0, flap: 0, out: 0, grow: 0, envA: 1 };
  let chars = [], shown = 0, typing = false, busy = false;

  function prepareText() {
    chars = [];
    const split = window.Intl && Intl.Segmenter
      ? t => Array.from(new Intl.Segmenter().segment(t), x => x.segment) : t => Array.from(t);
    document.querySelectorAll('#paper [data-type]').forEach(el => {
      el.dataset.text = el.dataset.text || el.textContent;
      el.textContent = '';
      el.setAttribute('aria-label', el.dataset.text);
      for (const word of el.dataset.text.split(/( )/)) {
        for (const ch of split(word)) {
          const span = document.createElement('span');
          span.textContent = ch; span.className = 'hiddenText';
          el.appendChild(span); chars.push(span);
        }
      }
    });
    shown = 0;
  }
  function reveal(n) {
    for (; shown < Math.min(n, chars.length); shown++) chars[shown].classList.remove('hiddenText');
  }

  function geometry() {
    const cam = Interior.camera();
    const start = { x: cam.ox + Interior.ENV.x * cam.s, y: cam.oy + Interior.ENV.y * cam.s, s: cam.s };
    const big = { x: App.W / 2, y: App.H * .6, s: Math.min(App.W * .94 / 130, App.H * .56 / 84) };
    const pw = Math.min(App.W - 24, 640), ph = Math.min(App.H - 84, 820);
    const paper = { x: (App.W - pw) / 2, y: 68 + (App.H - 68 - ph) / 2 - 6, w: pw, h: ph };
    return { start, big, paper };
  }

  function place(p) {
    const el = $('paper');
    const set = { left: p.x, top: p.y, width: p.w, height: p.h };
    for (const k in set) el.style[k] = set[k] + 'px';
  }

  function draw(ctx, dt, time) {
    ctx.setTransform(App.DPR, 0, 0, App.DPR, 0, 0);
    ctx.clearRect(0, 0, App.W, App.H);
    rect(ctx, 0, 0, App.W, App.H, `rgba(18,6,10,${.55 * s.dim})`);
    const g = geometry();
    const x = lerp(g.start.x, g.big.x, s.k), y = lerp(g.start.y, g.big.y, s.k), sc = lerp(g.start.s, g.big.s, s.k);
    if (s.envA > 0) {
      ctx.save(); ctx.globalAlpha = s.envA;
      ctx.translate(x, y + s.grow * App.H * .5); ctx.scale(sc, sc);
      glow(ctx, 0, 0, 130, '255,180,110', .4 * s.envA);
      Interior.envelope(ctx, s.flap, s.grow > 0 ? 0 : s.out);
      ctx.restore();
    }
    // the sheet rising out of the envelope, then unfolding to reading size
    if (s.grow > 0 && s.grow < 1) {
      const a = { x: g.big.x - 56 * g.big.s, y: g.big.y + (-36 - 66) * g.big.s, w: 112 * g.big.s, h: 72 * g.big.s };
      const k = s.grow, p = g.paper;
      glow(ctx, App.W / 2, App.H / 2, Math.max(p.w, p.h) * .8, '255,200,120', .35 * k);
      rect(ctx, lerp(a.x, p.x, k), lerp(a.y, p.y, k), lerp(a.w, p.w, k), lerp(a.h, p.h, k), '#f9eed3');
    }
    if (s.grow >= 1) {                                        // decorations around the letter
      const p = g.paper;
      glow(ctx, App.W / 2, App.H / 2, Math.max(p.w, p.h) * .75, '255,190,100', .22);
      for (let i = 0; i < 18; i++) {
        const t = i / 18, side = i % 4;
        const px = side < 2 ? p.x + p.w * ((t * 4) % 1) : (side === 2 ? p.x - 6 : p.x + p.w + 6);
        const py = side < 2 ? (side ? p.y + p.h + 8 : p.y - 8) : p.y + p.h * ((t * 4) % 1);
        const k = .5 + .5 * Math.sin(time * 2 + i * 1.9);
        glow(ctx, px, py, 8 + k * 8, '255,214,130', k);
        star(ctx, px, py, 3 + k * 3, '#fff0bd', time * .5 + i);
      }
      for (const [cx, cy, d] of [[p.x + 4, p.y + 2, 1], [p.x + p.w - 4, p.y + p.h - 2, -1]]) {   // holly
        ctx.save(); ctx.translate(cx, cy); ctx.scale(d, d);
        for (const a of [-.5, .9, 2.3]) { ctx.save(); ctx.rotate(a); ellipse(ctx, 17, 0, 18, 8, '#1f6a40'); rect(ctx, 3, -1, 28, 1.5, '#4ca46c'); ctx.restore(); }
        for (const [bx, by] of [[0, 0], [9, 5], [2, 10]]) circle(ctx, bx, by, 5.5, '#d92f3f');
        ctx.restore();
      }
    }
    if (typing) {
      reveal(shown + dt * 120);                                // whole letter in about 7 seconds
      // follow the pen on small screens
      const box = $('paperScroll'), cur = chars[Math.max(0, shown - 1)];
      if (box._follow && cur) {
        const over = cur.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 30;
        if (over > 0) box.scrollTop += over;
      }
      if (shown >= chars.length) typing = false;
    } else if (chars.length && shown < chars.length && !$('paper').hidden) typing = true;
  }

  async function open() {
    if (busy) return;
    busy = true;
    Object.assign(s, { dim: 0, k: 0, flap: 0, out: 0, grow: 0, envA: 1 });
    typing = false; prepareText();
    $('letterLayer').hidden = false; $('paper').hidden = true;
    Interior.state.env = false;
    Music.chime(880);
    await Tween.run(1.4, p => { s.k = ease(p); s.dim = ease(p); });
    await Tween.run(.9, p => { s.flap = ease(p); });
    Music.chime(1175);
    await Tween.run(1.1, p => { s.out = ease(p); });
    await Tween.run(1.0, p => { s.grow = Math.max(.001, ease(p)); s.envA = 1 - ease(p); });
    s.grow = 1;
    const paper = $('paper');
    place(geometry().paper);
    paper.style.opacity = 0; paper.hidden = false;
    const box = $('paperScroll'); box.scrollTop = 0; box._follow = true;
    busy = false;
    await Tween.run(.4, p => { paper.style.opacity = p; });
  }

  async function close() {
    if (busy) return;
    busy = true; typing = false;
    const paper = $('paper');
    await Tween.run(.35, p => { paper.style.opacity = 1 - p; });
    paper.hidden = true; s.envA = 0; s.out = 1;
    await Tween.run(.8, p => { s.grow = Math.max(.001, 1 - ease(p)); s.envA = ease(p); });
    s.grow = 0;
    await Tween.run(.6, p => { s.out = 1 - ease(p); });
    await Tween.run(.5, p => { s.flap = 1 - ease(p); });
    await Tween.run(1.1, p => { s.k = 1 - ease(p); s.dim = 1 - ease(p); });
    Interior.state.env = true;
    $('letterLayer').hidden = true;
    busy = false;
  }

  function init() {
    const box = $('paperScroll');
    // a tap shows the whole letter at once; a manual scroll stops auto-follow
    box.addEventListener('click', () => reveal(chars.length));
    box.addEventListener('touchstart', () => { box._follow = false; }, { passive: true });
    box.addEventListener('wheel', () => { box._follow = false; }, { passive: true });
  }

  return { init, open, close, draw, layout() { if (!$('paper').hidden) place(geometry().paper); } };
})();
