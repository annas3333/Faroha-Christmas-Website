/* The gift-opening cinematic, drawn on the top "fx" canvas. */
const GiftShow = (() => {
  return {
    /* onCovered() is called while the screen is fully golden, to swap scenes unseen. */
    async play(onCovered) {
      const cam = Interior.camera();
      const from = { x: cam.ox + Interior.GIFT.x * cam.s, y: cam.oy + Interior.GIFT.y * cam.s, s: cam.s };
      const to = () => ({ x: App.W / 2, y: App.H * .62, s: Math.min(App.W / 230, App.H / 370) });
      Interior.state.gift = false;
      let burst = 0;
      await Tween.run(5.2, p => {
        const t = p * 5.2;
        this.frame = ctx => {
          const k = ease(seg(t, 0, 1.2)), target = to();
          const x = lerp(from.x, target.x, k), y = lerp(from.y, target.y, k), s = lerp(from.s, target.s, k);
          rect(ctx, 0, 0, App.W, App.H, `rgba(10,4,8,${.62 * k})`);
          const untie = ease(seg(t, 1.1, 2.1)), fall = ease(seg(t, 2.0, 2.8)), lid = ease(seg(t, 2.7, 3.8));
          ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
          glow(ctx, 0, 0, 130, '255,200,100', .45);
          Interior.specialGift(ctx, untie, fall, lid);
          ctx.restore();
          if (t > 3 && t < 4.7 && (burst += 1) % 4 === 0) Sparks.burst(x, y - 44 * s, 12, 90 * s, '255,224,130');
          const fill = ease(seg(t, 3.7, 5.2));
          if (fill > 0) {
            glow(ctx, x, y - 50 * s, Math.max(App.W, App.H) * 2.2 * fill + 1, '255,226,150', 1, false);
            rect(ctx, 0, 0, App.W, App.H, `rgba(255,236,185,${seg(t, 4.3, 5.2)})`);
          }
        };
      });
      Music.chime(1047); Music.chime(1319, .15); Music.chime(1568, .3);
      onCovered();
      await Tween.run(1.5, p => { this.frame = ctx => rect(ctx, 0, 0, App.W, App.H, `rgba(255,236,185,${1 - ease(p)})`); });
      this.frame = null;
    },
    frame: null
  };
})();
