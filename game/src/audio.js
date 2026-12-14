// Tiny WebAudio synth: splash, bite plip, reel clicks, coin, market bell.
let ctx = null;
export function beep(freq, dur = 0.12, type = 'sine', gain = 0.05, slide = 0) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch (e) { /* silent */ }
}
export const sfx = {
  cast: () => beep(700, 0.18, 'sine', 0.04, -450),
  splash: () => beep(320, 0.15, 'triangle', 0.06, -180),
  bite: () => { beep(980, 0.09, 'square', 0.04); setTimeout(() => beep(1240, 0.1, 'square', 0.04), 90); },
  reel: () => beep(1500 + Math.random() * 500, 0.03, 'square', 0.015),
  catch: () => [660, 880, 1100].forEach((f, i) => setTimeout(() => beep(f, 0.14, 'triangle', 0.06), i * 90)),
  coin: () => { beep(1320, 0.08, 'square', 0.04); setTimeout(() => beep(1760, 0.16, 'square', 0.04), 70); },
  snap: () => beep(220, 0.25, 'sawtooth', 0.06, -140),
  bell: () => beep(1560, 0.5, 'sine', 0.05),
};
