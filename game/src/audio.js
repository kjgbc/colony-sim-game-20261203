// Tiny synthesised sound effects (WebAudio, no files). Created lazily on the
// first user gesture so the browser never blocks autoplay.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}
export function toggleMute() {
  muted = !muted;
  return muted;
}
function ensure() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
function blip(freq, dur, type, gain) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}
export function sfxClick() {
  blip(660, 0.07, 'sine', 0.08);
}
export function sfxBuild() {
  blip(220, 0.12, 'square', 0.06);
  setTimeout(() => blip(330, 0.12, 'square', 0.06), 90);
}
export function sfxDay() {
  blip(523, 0.09, 'sine', 0.05);
}
export function sfxAlert() {
  blip(196, 0.18, 'sawtooth', 0.07);
}
export function sfxGoal() {
  [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.16, 'sine', 0.08), i * 110));
}
