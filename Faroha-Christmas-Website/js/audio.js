/* Background music (one <audio> element that is never recreated) and small chimes. */
const Music = (() => {
  const el = () => document.getElementById('bgm');
  let wantPlaying = false, actx = null;
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 010 7l1.2 1.2a6.7 6.7 0 000-9.4z"/></svg>',
    muted: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM15.5 9.7l1.2-1.2 2.3 2.3 2.3-2.3 1.2 1.2-2.3 2.3 2.3 2.3-1.2 1.2-2.3-2.3-2.3 2.3-1.2-1.2 2.3-2.3z"/></svg>'
  };
  function refresh() {
    const a = el(), p = document.getElementById('playBtn'), m = document.getElementById('muteBtn');
    p.innerHTML = a.paused ? ICON.play : ICON.pause;
    p.setAttribute('aria-label', a.paused ? 'Play music' : 'Pause music');
    m.innerHTML = a.muted ? ICON.muted : ICON.sound;
    m.setAttribute('aria-label', a.muted ? 'Unmute music' : 'Mute music');
  }
  function play() {
    wantPlaying = true;
    const p = el().play();                       // must be called inside a tap on iOS
    if (p) p.then(refresh).catch(refresh);       // blocked or missing file: button stays on "play"
  }
  return {
    start() {
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        actx.resume();
      } catch (e) { actx = null; }
      play();
    },
    init() {
      const a = el();
      a.addEventListener('play', refresh); a.addEventListener('pause', refresh);
      document.getElementById('playBtn').onclick = () => { if (a.paused) play(); else { wantPlaying = false; a.pause(); } };
      document.getElementById('muteBtn').onclick = () => { a.muted = !a.muted; refresh(); };
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) a.pause(); else if (wantPlaying) play();
      });
      refresh();
    },
    chime(freq = 880, delay = 0) {
      if (!actx || el().muted) return;
      const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(.12, t + .01);
      g.gain.exponentialRampToValueAtTime(.0001, t + .9);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 1);
    }
  };
})();
