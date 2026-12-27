/* "Hello Faroha" as hand-drawn pen strokes, revealed along the path like real writing.
   Each entry is one continuous stroke (M = pen down, C = curve). */
const Phrase = (() => {
  const STROKES = [
    'M8 -80 C18 -104 36 -102 32 -82 C28 -56 22 -24 10 0',                      // H
    'M70 -100 C60 -76 52 -34 52 -10 C52 4 62 2 68 -6',
    'M6 -46 C30 -54 52 -46 72 -26 C90 -24 108 -36 102 -47 C94 -58 76 -46 76 -26 C76 -4 92 4 108 -6' + // crossbar + e
    ' C128 -22 148 -70 142 -92 C138 -108 126 -96 124 -68 C122 -38 122 -2 138 0 C146 1 152 -6 158 -14' + // l
    ' C174 -34 184 -72 178 -92 C174 -108 162 -96 160 -68 C158 -38 158 -2 174 0 C182 1 188 -6 194 -16' + // l
    ' C198 -40 214 -52 224 -44 C236 -34 232 -2 212 0 C196 1 192 -20 202 -36 C208 -48 222 -46 226 -40 C232 -34 240 -34 250 -40', // o
    'M290 -80 C292 -104 316 -100 332 -95 C346 -91 362 -90 374 -102',            // F
    'M340 -94 C336 -62 328 -22 314 -4 C304 9 286 4 290 -10',
    'M310 -48 C322 -52 338 -50 352 -50',
    'M400 -40 C394 -54 368 -48 364 -24 C360 -2 376 4 388 -10 C396 -20 400 -36 402 -46' + // a
    ' C398 -24 394 0 406 0 C414 0 420 -8 424 -18' +
    ' C430 -28 434 -42 436 -52 C436 -43 446 -44 456 -46 C464 -47 462 -38 458 -24 C454 -10 454 0 466 0 C472 0 478 -6 482 -14' + // r
    ' C486 -38 500 -52 512 -45 C524 -36 520 -2 500 0 C484 1 482 -20 492 -36 C498 -48 510 -46 514 -40 C520 -34 528 -34 536 -40' + // o
    ' C550 -52 570 -84 566 -96 C562 -108 550 -96 548 -70 C546 -40 542 -14 540 0 C546 -26 560 -48 572 -46 C586 -44 574 -16 576 -6 C578 3 590 0 598 -10' + // h
    ' C606 -22 612 -40 634 -40 C626 -54 600 -48 596 -24 C592 -2 608 4 620 -10 C628 -20 632 -36 634 -46 C630 -24 626 0 638 0 C648 0 656 -10 664 -20' // a
  ];

  function sample(d) {
    const n = d.match(/[MC]|-?\d+(\.\d+)?/g), pts = [];
    let i = 0, cmd = '', x = 0, y = 0;
    while (i < n.length) {
      if (n[i] === 'M' || n[i] === 'C') cmd = n[i++];
      if (cmd === 'M') { x = +n[i++]; y = +n[i++]; pts.push([x, y]); }
      else {
        const [a, b, c, e, f, g] = n.slice(i, i += 6).map(Number);
        for (let k = 1; k <= 16; k++) {
          const t = k / 16, u = 1 - t;
          pts.push([u * u * u * x + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * f,
                    u * u * u * y + 3 * u * u * t * b + 3 * u * t * t * e + t * t * t * g]);
        }
        x = f; y = g;
      }
    }
    return pts;
  }

  let total = 0;
  const paths = STROKES.map(d => {
    const pts = sample(d), len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const p = { pts, len, start: total };
    total += len[len.length - 1] + 30;          // 30 = pen lift pause
    return p;
  });

  // Little bulbs spaced evenly along the writing, like a light strand.
  const bulbs = [];
  for (const p of paths) {
    let next = 0;
    p.pts.forEach((pt, i) => { if (p.len[i] >= next) { bulbs.push({ x: pt[0], y: pt[1], at: p.start + p.len[i] }); next += 17; } });
  }

  const DURATION = 7;
  return {
    WIDTH: 672, progress: 0, writing: false,
    begin() { this.writing = true; this.progress = 0; },
    update(dt) { if (this.writing && this.progress < 1) this.progress = Math.min(1, this.progress + dt / DURATION); },
    /* Draws with x,y = left end of the baseline and scale s. */
    draw(ctx, x, y, s, time) {
      if (!this.writing) return;
      const reach = this.progress * total, done = this.progress >= 1;
      const pulse = done ? .88 + .12 * Math.sin(time * 2.1) : 1;
      let pen = null;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = ctx.lineJoin = 'round';
      const trace = () => {
        ctx.beginPath();
        for (const p of paths) {
          if (p.start > reach) break;
          ctx.moveTo(p.pts[0][0], p.pts[0][1]);
          for (let i = 1; i < p.pts.length && p.start + p.len[i] <= reach; i++) {
            ctx.lineTo(p.pts[i][0], p.pts[i][1]); pen = p.pts[i];
          }
        }
      };
      trace();
      ctx.globalCompositeOperation = 'lighter';
      for (const [w, c] of [[17, 'rgba(255,170,60,.10)'], [10, 'rgba(255,190,80,.20)'], [5.5, 'rgba(255,214,120,.6)'], [2.4, '#fffbe8']]) {
        ctx.lineWidth = w; ctx.strokeStyle = c; ctx.globalAlpha = pulse; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const hues = ['255,120,90', '255,215,120', '140,235,170', '140,190,255'];
      bulbs.forEach((b, i) => {
        if (b.at > reach) return;
        const tw = .5 + .5 * Math.sin(time * 3 + i * 1.7);
        glow(ctx, b.x, b.y, 5 + tw * 4, hues[i % 4], .35 + tw * .45);
        if ((i * 7 + Math.floor(time * 2)) % 19 === 0) {   // sparkle
          const k = Math.sin((time * 2 % 1) * Math.PI);
          star(ctx, b.x + Math.sin(i) * 9, b.y + Math.cos(i * 3) * 9, 7 * k, '#fff8d8', time);
        }
      });
      if (pen && !done) {
        glow(ctx, pen[0], pen[1], 34, '255,220,140', 1);
        star(ctx, pen[0], pen[1], 9, '#ffffff', time * 4);
        for (let i = 0; i < 6; i++) glow(ctx, pen[0] - Math.random() * 30, pen[1] + (Math.random() - .5) * 34, 4, '255,240,200', Math.random());
      }
      ctx.restore();
    }
  };
})();
