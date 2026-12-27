/* Stage three, path one: the 15-photo memory tree (rows of 1-2-3-4-5). */
const Memory = (() => {
  const COUNT = 15, ROWS = 5, PW = 500, PH = 590;           // polaroid bitmap size
  const prints = [];
  let loading = null, slots = [], open = null, busy = false;

  /* Each photo is drawn once into a vintage print. The big original is then released,
     which keeps iPhone memory low even with 12-megapixel pictures. */
  function makePrint(img, n) {
    const c = makeCanvas(PW, PH), g = c.getContext('2d'), r = rng(n * 97 + 3);
    rect(g, 0, 0, PW, PH, '#f3e9d2');
    const m = 28, iw = PW - m * 2, ih = PH - 120;
    if (img) {
      const k = Math.max(iw / img.naturalWidth, ih / img.naturalHeight), sw = iw / k, sh = ih / k;
      g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) * .4, sw, sh, m, m, iw, ih);
    } else {
      rect(g, m, m, iw, ih, '#3d4668'); g.fillStyle = '#ffe9b0'; g.textAlign = 'center';
      g.font = '34px Georgia'; g.fillText('Add photo', PW / 2, 230);
      g.font = '26px Georgia'; g.fillText(`photos/photo-${String(n).padStart(2, '0')}.jpg`, PW / 2, 280);
    }
    // warm faded tone, vignette, grain (drawn by hand: canvas filters are unreliable in Safari)
    g.globalCompositeOperation = 'multiply'; rect(g, m, m, iw, ih, 'rgba(255,224,170,.28)');
    g.globalCompositeOperation = 'screen'; rect(g, m, m, iw, ih, 'rgba(70,45,30,.14)');
    g.globalCompositeOperation = 'source-over';
    const v = g.createRadialGradient(PW / 2, m + ih / 2, ih * .3, PW / 2, m + ih / 2, ih * .72);
    v.addColorStop(0, 'rgba(60,30,10,0)'); v.addColorStop(1, 'rgba(60,30,10,.38)'); rect(g, m, m, iw, ih, v);
    for (let i = 0; i < 2600; i++) rect(g, r() * PW, r() * PH, 1.6, 1.6, r() > .5 ? 'rgba(90,60,30,.13)' : 'rgba(255,255,240,.16)');
    for (let i = 0; i < 14; i++) circle(g, r() * PW, r() * PH, 2 + r() * 16, 'rgba(150,100,45,.06)');
    g.strokeStyle = 'rgba(150,110,60,.45)'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, PW - 5, PH - 5);
    return c;
  }
  function copy(src) { const c = makeCanvas(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; }

  function loadOne(n) {
    return new Promise(res => {
      const img = new Image();
      img.onload = () => { res(makePrint(img, n)); img.src = 'data:,'; img.onload = img.onerror = null; };
      img.onerror = () => res(makePrint(null, n));
      img.src = `photos/photo-${String(n).padStart(2, '0')}.jpg`;
    });
  }
  function load() {
    return loading || (loading = (async () => {
      const host = document.getElementById('photos');
      for (let n = 1; n <= COUNT; n++) {                   // one at a time to limit memory
        prints[n - 1] = await loadOne(n);
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'polaroid'; b.setAttribute('aria-label', `Open photo ${n}`);
        b.appendChild(copy(prints[n - 1]));
        b.onclick = () => enlarge(n - 1);
        host.appendChild(b);
        layout();
      }
    })());
  }

  function layout() {
    const short = App.H < 500, top = short ? 56 : 112, bottom = short ? 10 : 26;
    const availH = App.H - top - bottom, ratio = PH / PW;
    const w = Math.min((App.W - 16) / (5 * 1.04), availH / (ROWS * ratio * .98 + .1), 170);
    const h = w * ratio, stepY = Math.min(h * 1.07, (availH - h) / (ROWS - 1)), stepX = w * 1.04;
    const y0 = top + Math.max(0, (availH - (h + stepY * 4)) / 2);
    slots = [];
    let n = 0;
    for (let row = 0; row < ROWS; row++) for (let i = 0; i <= row; i++, n++) {
      const tilt = Math.sin(n * 12.9898) * .085;
      slots.push({ x: App.W / 2 + (i - row / 2) * stepX, y: y0 + h / 2 + row * stepY + Math.cos(n * 7) * h * .025, w, h, tilt, row });
    }
    document.querySelectorAll('.polaroid').forEach((el, i) => {
      const s = slots[i];
      Object.assign(el.style, { left: `${s.x - w / 2}px`, top: `${s.y - h / 2}px`, width: `${w}px`, height: `${h}px`,
        transform: `rotate(${s.tilt}rad)` });
    });
  }

  function draw(ctx, dt, time) {
    ctx.setTransform(App.DPR, 0, 0, App.DPR, 0, 0);
    const g = ctx.createRadialGradient(App.W / 2, App.H * .55, 40, App.W / 2, App.H * .55, Math.max(App.W, App.H) * .8);
    g.addColorStop(0, '#56262a'); g.addColorStop(1, '#0d0a1c');
    rect(ctx, 0, 0, App.W, App.H, g);
    Snow.draw(ctx, dt, .5);
    if (!slots.length) return;
    const last = slots[14], trunkW = last.w * .7;
    rect(ctx, App.W / 2 - trunkW / 2, last.y, trunkW, last.h * .5 + 20, '#4a2c1c');
    // light wires swooping along each row and down the two sides
    const strands = [];
    for (let row = 0; row < ROWS; row++) {
      const a = row * (row + 1) / 2, pts = slots.slice(a, a + row + 1);
      const first = pts[0], end = pts[pts.length - 1];
      const chain = [{ x: first.x - first.w * .62, y: first.y }, ...pts.map(p => ({ x: p.x, y: p.y - p.h * .5 })), { x: end.x + end.w * .62, y: end.y }];
      for (let i = 1; i < chain.length; i++) strands.push([chain[i - 1], chain[i]]);
    }
    const top = slots[0];
    for (const side of [0, 1]) for (let row = 0; row < ROWS - 1; row++) {
      const at = k => slots[k * (k + 1) / 2 + (side ? k : 0)], d = side ? 1 : -1;
      const a = at(row), b = at(row + 1);
      strands.push([{ x: a.x + d * a.w * .52, y: a.y }, { x: b.x + d * b.w * .52, y: b.y }]);
    }
    let n = 0;
    const cols = ['255,205,100', '255,110,90', '130,230,160', '255,235,190'];
    for (const [a, b] of strands) {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + top.h * .14;
      ctx.strokeStyle = 'rgba(190,160,110,.7)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
      for (const t of [.25, .5, .75]) {
        const u = 1 - t, x = u * u * a.x + 2 * u * t * mx + t * t * b.x, y = u * u * a.y + 2 * u * t * my + t * t * b.y, c = cols[n++ % 4];
        glow(ctx, x, y, 10, c, .55 + .45 * Math.sin(time * 2.4 + n));
        circle(ctx, x, y, 2.2, `rgb(${c})`);
      }
    }
    const sy = top.y - top.h / 2 - 26;
    glow(ctx, App.W / 2, sy, 66 + Math.sin(time * 2.5) * 6, '255,215,110', .95);
    star(ctx, App.W / 2, sy, 23, '#ffe58f', Math.sin(time * .7) * .15);
  }

  /* Enlarged view: only the photograph in its paper frame. Tap anywhere to close. */
  function enlargedState(i, k) {
    const s = slots[i], scale = Math.min((App.W - 28) / PW, (App.H - 40) / PH);
    const cx = lerp(s.x, App.W / 2, k), cy = lerp(s.y, App.H / 2, k), sc = lerp(s.w / PW, scale, k);
    return `translate(${cx}px,${cy}px) rotate(${s.tilt * (1 - k)}rad) scale(${sc}) translate(${-PW / 2}px,${-PH / 2}px)`;
  }
  async function enlarge(i) {
    if (open || busy) return;
    busy = true;
    const viewer = document.getElementById('viewer'), shade = document.createElement('div');
    shade.className = 'shade';
    const pic = copy(prints[i]);
    pic.style.width = PW + 'px'; pic.style.height = PH + 'px';
    pic.style.transform = enlargedState(i, 0);
    viewer.replaceChildren(shade, pic); viewer.hidden = false;
    open = { i, pic, shade };
    App.setChrome(false);
    const thumb = document.querySelectorAll('.polaroid')[i];
    thumb.style.visibility = 'hidden';
    Music.chime(1175);
    await Tween.run(.75, p => { const k = ease(p); pic.style.transform = enlargedState(i, k); shade.style.opacity = .88 * k; });
    busy = false;
  }
  async function close() {
    if (!open || busy) return;
    busy = true;
    const { i, pic, shade } = open;
    await Tween.run(.6, p => { const k = 1 - ease(p); pic.style.transform = enlargedState(i, k); shade.style.opacity = .88 * k; });
    document.querySelectorAll('.polaroid')[i].style.visibility = '';
    const viewer = document.getElementById('viewer');
    viewer.hidden = true; viewer.replaceChildren();
    open = null; busy = false;
    App.setChrome(true);
  }

  return {
    load, draw, close,
    layout() { layout(); if (open && !busy) open.pic.style.transform = enlargedState(open.i, 1); },
    get isOpen() { return !!open; }
  };
})();
