// Small shared helpers for the admin: the new-order chime and its mute switch.
export const SOUND_MUTE_KEY = 'pistachio:orders:mute';

export const isMuted = () => {
  try { return localStorage.getItem(SOUND_MUTE_KEY) === '1'; } catch { return false; }
};
export const setMuted = (muted) => {
  try { localStorage.setItem(SOUND_MUTE_KEY, muted ? '1' : '0'); } catch { /* storage can be blocked */ }
};

function tone(frequency, duration) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
    setTimeout(() => ctx.close().catch(() => {}), duration + 100);
  } catch { /* sound is best effort */ }
}

export function playChime() {
  if (isMuted()) return;
  tone(987.77, 150);
  setTimeout(() => tone(1318.51, 240), 130);
}
