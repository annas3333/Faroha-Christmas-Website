/* Stage two: the living room. World units: floor line y = 0, tree centred on x = 0. */
const Interior = (() => {
  const GIFT = { x: -92, y: 62 }, ENV = { x: 98, y: 64 };
  const state = { gift: true, env: true, fire: 0 };

  function camera() {
    const box = App.H > App.W * 1.05
      ? { x0: -285, x1: 285, y0: -640, y1: 185 }
      : { x0: -420, x1: 420, y0: -625, y1: 195 };
    const s = Math.min(App.W / (box.x1 - box.x0), App.H / (box.y1 - box.y0));
    const oy = App.H - box.y1 * s - Math.max(0, App.H - (box.y1 - box.y0) * s) * .35;
    return { s, ox: App.W / 2, oy };
  }

  function room(ctx, time) {
    let g = ctx.createLinearGradient(0, -700, 0, -20);
    g.addColorStop(0, '#3a1618'); g.addColorStop(1, '#7a3324');
    rect(ctx, -1600, -1800, 3200, 1780, g);
    for (let x = -1600; x < 1600; x += 46) rect(ctx, x, -1800, 3, 1780, 'rgba(255,190,120,.07)');
    rect(ctx, -1600, -40, 3200, 26, '#4a2216');
    g = ctx.createLinearGradient(0, -20, 0, 260); g.addColorStop(0, '#8a5530'); g.addColorStop(1, '#3f2314');
    rect(ctx, -1600, -16, 3200, 1600, g);
    for (let i = 0; i < 9; i++) rect(ctx, -1600, -12 + i * i * 4 + i * 14, 3200, 2, 'rgba(40,18,8,.45)');
    ellipse(ctx, 0, 45, 290, 105, '#7d1f28'); ellipse(ctx, 0, 45, 262, 90, '#a5323a'); ellipse(ctx, 0, 45, 240, 80, '#8c252f');

    // night window
    rrect(ctx, 188, -440, 176, 196, 8, '#5a2c1c');
    rect(ctx, 200, -428, 152, 172, '#142450');
    ctx.save(); ctx.beginPath(); ctx.rect(200, -428, 152, 172); ctx.clip();
    for (let i = 0; i < 30; i++) circle(ctx, 200 + (i * 53 + Math.sin(time + i) * 6) % 152, -428 + (i * 37 + time * 18) % 172, 1.8, '#eaf2ff');
    ellipse(ctx, 276, -250, 110, 26, '#cbd9f3');
    ctx.restore();
    rect(ctx, 273, -428, 6, 172, '#5a2c1c'); rect(ctx, 200, -345, 152, 6, '#5a2c1c');
    for (const s of [[186, 1], [366, -1]]) poly(ctx, [[s[0], -446], [s[0] + 44 * s[1], -446], [s[0] + 12 * s[1], -340], [s[0] + 26 * s[1], -236], [s[0], -236]], '#b3222e');
    rrect(ctx, 180, -458, 192, 14, 6, '#e2ae48');

    // framed wreath
    ctx.lineWidth = 22; ctx.strokeStyle = '#1f6a40'; ctx.beginPath(); ctx.arc(-262, -400, 44, 0, TAU); ctx.stroke();
    for (let i = 0; i < 12; i++) circle(ctx, -262 + Math.cos(i * .524) * 44, -400 + Math.sin(i * .524) * 44, 6, i % 2 ? '#e03a44' : '#ffcf66');
    poly(ctx, [[-262, -356], [-290, -325], [-270, -332], [-262, -346], [-254, -332], [-234, -325]], '#d92f3f');

    fireplace(ctx, time);

    // hanging garlands across the ceiling
    for (let x0 = -780; x0 < 780; x0 += 260) {
      const y = t => -610 + Math.sin(t * Math.PI) * 42;
      ctx.strokeStyle = '#1d5a38'; ctx.lineWidth = 13; ctx.beginPath();
      for (let i = 0; i <= 14; i++) ctx[i ? 'lineTo' : 'moveTo'](x0 + i / 14 * 260, y(i / 14));
      ctx.stroke();
      for (let i = 1; i < 8; i++) {
        const c = ['255,200,90', '255,100,90', '110,230,150'][i % 3], x = x0 + i / 8 * 260;
        glow(ctx, x, y(i / 8) + 10, 16, c, .6 + .4 * Math.sin(time * 2.6 + i + x0));
        circle(ctx, x, y(i / 8) + 9, 3.5, `rgb(${c})`);
      }
    }
    // side table with candle
    rrect(ctx, 270, -80, 96, 12, 4, '#6b3a22'); rect(ctx, 282, -70, 8, 70, '#5a2f1b'); rect(ctx, 346, -70, 8, 70, '#5a2f1b');
    rrect(ctx, 304, -116, 16, 36, 3, '#f7ecd2'); glow(ctx, 312, -126, 40, '255,180,80', .8); ellipse(ctx, 312, -126, 4, 9 + Math.sin(time * 9), '#ffe58a');
    circle(ctx, 342, -92, 12, '#d9d3c2'); circle(ctx, 342, -96, 8, '#7a4327');
  }

  function fireplace(ctx, time) {
    const f = 1 + state.fire;
    rrect(ctx, -378, -218, 178, 220, 6, '#9a5a44');
    for (let row = 0; row < 9; row++) for (let col = 0; col < 5; col++)
      rect(ctx, -374 + col * 36 + (row % 2) * 8, -212 + row * 24, 28, 18, 'rgba(70,25,18,.28)');
    ctx.fillStyle = '#1a0c0a'; ctx.beginPath(); ctx.moveTo(-346, 0); ctx.lineTo(-346, -90); ctx.quadraticCurveTo(-289, -160, -232, -90); ctx.lineTo(-232, 0); ctx.fill();
    glow(ctx, -289, -45, 150 * f + Math.sin(time * 8) * 6, '255,130,40', .6);
    [['#ff5a1f', 40, 82], ['#ff9d2e', 28, 62], ['#ffe27a', 14, 36]].forEach(([c, w, h], i) => {
      for (const dx of [-16, 14]) {
        const x = -289 + dx * (1 - i * .3), tall = h * f * (.8 + .2 * Math.sin(time * (8 + i * 2) + dx));
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w * .6, -10);
        ctx.quadraticCurveTo(x - w * .5, -10 - tall * .5, x + Math.sin(time * 6 + dx) * 6, -10 - tall);
        ctx.quadraticCurveTo(x + w * .5, -10 - tall * .5, x + w * .6, -10); ctx.fill();
      }
    });
    rrect(ctx, -334, -16, 90, 14, 7, '#4b2a18');
    rrect(ctx, -390, -236, 202, 20, 5, '#e7d6bb');
    [[-362, '#d92f3f'], [-289, '#2e9e63'], [-216, '#d92f3f']].forEach(([x, c], i) => {
      ctx.save(); ctx.translate(x, -216); ctx.rotate(Math.sin(time * 1.2 + i) * .04);
      rrect(ctx, -10, 2, 20, 42, 5, c); rrect(ctx, -10, 30, 30, 18, 8, c); rrect(ctx, -12, 0, 24, 10, 4, '#fff'); ctx.restore();
    });
    for (const [x, h] of [[-366, 34], [-346, 24], [-226, 30]]) {
      rect(ctx, x - 5, -236 - h, 10, h, '#f7ecd2'); glow(ctx, x, -242 - h, 22, '255,180,80', .8);
      ellipse(ctx, x, -242 - h, 3, 6 + Math.sin(time * 10 + x), '#ffe58a');
    }
  }

  function box(ctx, x, y, w, h, c, rib) {
    ellipse(ctx, x, y + h / 2, w * .66, 9, 'rgba(0,0,0,.35)');
    rect(ctx, x - w / 2, y - h / 2, w, h, c);
    rect(ctx, x + w * .18, y - h / 2, w * .32, h, 'rgba(0,0,0,.14)');
    rect(ctx, x - 6, y - h / 2, 12, h, rib);
    rect(ctx, x - w / 2 - 4, y - h / 2 - 10, w + 8, 14, c); rect(ctx, x - w / 2 - 4, y - h / 2 + 1, w + 8, 3, 'rgba(0,0,0,.25)');
    rect(ctx, x - 6, y - h / 2 - 10, 12, 14, rib);
    for (const s of [-1, 1]) ellipse(ctx, x + s * 11, y - h / 2 - 15, 11, 6, rib);
    circle(ctx, x, y - h / 2 - 13, 5, rib);
  }

  /* The special gift, also reused by the opening cinematic.
     untie/fall/lid go 0 -> 1. Drawn around its centre. */
  function specialGift(ctx, untie = 0, fall = 0, lid = 0, time = 0) {
    const w = 92, h = 76;
    const gold = ctx.createLinearGradient(-30, -50, 40, 40); gold.addColorStop(0, '#fff0a8'); gold.addColorStop(.5, '#f2b93b'); gold.addColorStop(1, '#b97c18');
    rect(ctx, -w / 2, -h / 2, w, h, '#b81f36');
    rect(ctx, w * .18, -h / 2, w * .32, h, 'rgba(0,0,0,.16)');
    for (let i = 0; i < 12; i++) star(ctx, -36 + (i % 4) * 24, -24 + ((i / 4) | 0) * 24, 4, 'rgba(255,225,150,.65)', i);
    const slide = fall * 70;
    ctx.globalAlpha = 1 - seg(fall, .7, 1);
    ctx.save(); ctx.translate(0, slide); rect(ctx, -8, -h / 2, 16, h * (1 - fall * .35), gold); ctx.restore();
    ctx.globalAlpha = 1;
    if (lid > 0) {                                          // open mouth of the box
      rect(ctx, -w / 2 + 5, -h / 2 - 3, w - 10, 9, '#fff3b8');
      glow(ctx, 0, -h / 2, 70 + lid * 150, '255,215,110', lid);
      for (let i = -3; i <= 3; i++) poly(ctx, [[i * 8 - 4, -h / 2], [i * 8 + 4, -h / 2], [i * 52 + 24, -h / 2 - 230 * lid], [i * 52 - 24, -h / 2 - 230 * lid]], `rgba(255,224,140,${.14 * lid})`);
    }
    ctx.save(); ctx.translate(-lid * 30, -lid * 84); ctx.rotate(-lid * .4);
    rect(ctx, -w / 2 - 6, -h / 2 - 16, w + 12, 20, '#d12c42');
    rect(ctx, -w / 2 - 6, -h / 2 + 1, w + 12, 3, 'rgba(0,0,0,.25)');
    ctx.globalAlpha = 1 - seg(fall, .6, 1);
    rect(ctx, -8, -h / 2 - 16, 16, 20, gold);
    ctx.restore();
    // bow: loops shrink while the tails pull loose, then everything slides away
    ctx.globalAlpha = 1 - seg(fall, .65, 1);
    ctx.save(); ctx.translate(fall * 30, -h / 2 - 17 + fall * fall * 150); ctx.rotate(fall * 1.1);
    ctx.strokeStyle = gold; ctx.lineCap = 'round';
    const loop = 1 - untie;
    for (const s of [-1, 1]) {
      if (loop > .02) { ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.bezierCurveTo(s * 46 * loop, -34 * loop, s * 58 * loop, 8 * loop, 0, 0); ctx.stroke(); }
      ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * (14 + untie * 30), 6, s * (16 + untie * 58), 16 + untie * 10 + Math.sin(untie * 8) * 8, s * (24 + untie * 56), 22 + untie * 46);
      ctx.stroke();
    }
    circle(ctx, 0, 0, 8 * (1 - untie * .7), gold);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* The envelope. flap 0 = closed, 1 = open. Drawn around its centre, 130 x 84. */
  function envelope(ctx, flap = 0, letter = 0, part = 'all') {
    const w = 130, h = 84, red = '#b02a2e';
    if (part !== 'front') {
      rrect(ctx, -w / 2, -h / 2, w, h, 5, '#7d1b20');
      if (flap > .5) flapShape();
    }
    if (part === 'back') return;
    if (letter > 0) {
      const ly = -h / 2 + 6 - letter * 66;
      rect(ctx, -w / 2 + 9, ly, w - 18, h - 12, '#fbf1d8');
      for (let i = 0; i < 5; i++) rect(ctx, -w / 2 + 22, ly + 12 + i * 10, w - 44 - (i % 2) * 16, 2.5, 'rgba(120,60,40,.35)');
    }
    poly(ctx, [[-w / 2, -h / 2], [0, 6], [-w / 2, h / 2]], '#a02428');
    poly(ctx, [[w / 2, -h / 2], [0, 6], [w / 2, h / 2]], '#a02428');
    poly(ctx, [[-w / 2, h / 2], [0, -2], [w / 2, h / 2]], red);
    ctx.strokeStyle = '#e8b84e'; ctx.lineWidth = 1.5; ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
    rect(ctx, -w / 2, 17, w, 8, '#eec05a'); rect(ctx, -w / 2, 23, w, 2, '#b8862c');
    for (const [x, y] of [[-48, 2], [48, 2], [-30, 34], [30, 34]]) star(ctx, x, y, 3.5, '#f7d98a');
    if (flap <= .5) flapShape();
    if (flap < .05) {                                        // gold bow as a seal
      for (const s of [-1, 1]) { ellipse(ctx, s * 12, 9, 12, 7, '#f2c14e'); poly(ctx, [[0, 11], [s * 16, 32], [s * 6, 30]], '#d9a536'); }
      circle(ctx, 0, 10, 8, '#ffe08a'); star(ctx, 0, 10, 5, '#b02a2e');
    }
    function flapShape() {
      const tip = lerp(10, -h / 2 - 54, flap);
      poly(ctx, [[-w / 2, -h / 2], [w / 2, -h / 2], [0, tip]], flap > .5 ? '#8f2025' : '#c23438');
      ctx.strokeStyle = '#e8b84e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(0, tip); ctx.lineTo(w / 2, -h / 2); ctx.stroke();
    }
  }

  function hop(time, offset) { const k = (time + offset) % 2.6; return k < .7 ? -Math.abs(Math.sin(k / .7 * TAU)) * 9 * (1 - k / .7) : 0; }
  function label(ctx, text, x, y, s) {
    const fs = Math.max(12.5, 17 * s) / s;                   // never below 12.5 screen px
    ctx.font = `${fs}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + fs * 1.2;
    rrect(ctx, x - w / 2, y - fs * .85, w, fs * 1.7, fs * .85, 'rgba(50,10,14,.88)');
    ctx.strokeStyle = 'rgba(255,214,140,.7)'; ctx.lineWidth = 1 / s; ctx.stroke();
    ctx.fillStyle = '#ffeec8'; ctx.fillText(text, x, y + 1);
  }

  return {
    state, camera, GIFT, ENV, specialGift, envelope,
    update(dt) { state.fire = Math.max(0, state.fire - dt * .5); Tree.update(dt); },
    draw(ctx, time, labels = true) {
      const cam = camera();
      ctx.save(); ctx.translate(cam.ox, cam.oy); ctx.scale(cam.s, cam.s);
      room(ctx, time);
      Tree.draw(ctx, time);
      box(ctx, -190, 30, 74, 58, '#1f7a4a', '#f2c14e');
      box(ctx, 188, 24, 66, 72, '#e0a92f', '#b81f36');
      box(ctx, -18, 4, 56, 40, '#2e8f5a', '#e8404a');
      box(ctx, 34, 12, 46, 56, '#c22f3c', '#fff0c0');
      box(ctx, 236, 62, 48, 34, '#b81f36', '#f2c14e');
      if (state.gift) {
        const pulse = .5 + .5 * Math.sin(time * 3);
        ellipse(ctx, GIFT.x, GIFT.y + 38, 66, 11, 'rgba(0,0,0,.35)');
        glow(ctx, GIFT.x, GIFT.y - 4, 95 + pulse * 22, '255,210,100', .45 + pulse * .25);
        ctx.save(); ctx.translate(GIFT.x, GIFT.y + hop(time, 0));
        ctx.rotate(hop(time, 0) ? Math.sin(time * 28) * .045 : 0); specialGift(ctx); ctx.restore();
        for (let i = 0; i < 4; i++) star(ctx, GIFT.x + Math.cos(time + i * 1.6) * 62, GIFT.y - 12 + Math.sin(time * 1.3 + i * 2) * 42, 3 + pulse * 3, '#fff2b8', time);
      }
      if (state.env) {
        const pulse = .5 + .5 * Math.sin(time * 3 + 2);
        ellipse(ctx, ENV.x, ENV.y + 40, 76, 10, 'rgba(0,0,0,.35)');
        glow(ctx, ENV.x, ENV.y, 100 + pulse * 18, '255,160,110', .4 + pulse * .25);
        ctx.save(); ctx.translate(ENV.x, ENV.y + hop(time, 1.3));
        ctx.rotate(-.06 + (hop(time, 1.3) ? Math.sin(time * 26) * .05 : 0)); envelope(ctx); ctx.restore();
      }
      glow(ctx, 0, -300, 620, '255,170,80', .08);
      if (labels) {
        if (state.gift) label(ctx, 'Open your gift', GIFT.x - 6, GIFT.y + 66, cam.s);
        if (state.env) label(ctx, 'Click to open the letter', ENV.x + 10, ENV.y + 98, cam.s);
      }
      ctx.restore();
    },
    hit(px, py, hoverOnly = false) {
      const cam = camera(), x = (px - cam.ox) / cam.s, y = (py - cam.oy) / cam.s;
      const near = (o, w, h, down) => Math.abs(x - o.x) < Math.max(w, 26 / cam.s) && y - o.y > -h && y - o.y < down;
      if (!hoverOnly) {
        if (state.gift && near(GIFT, 68, 68, 86)) return 'gift';
        if (state.env && (near(ENV, 74, 55, 58) || (Math.abs(x - ENV.x - 10) < 115 && Math.abs(y - ENV.y - 98) < 22))) return 'letter';
        if (x < -200 && x > -390 && y > -240 && y < 10) { state.fire = 1; Music.chime(523); return 'fire'; }
      }
      const res = Tree.tap(x, y, Math.max(22, 19 / cam.s), hoverOnly);
      if (res && res.it) return { x: cam.ox + res.x * cam.s, y: cam.oy + res.y * cam.s };
      return res;
    }
  };
})();
