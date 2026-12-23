// Helpers for talking to a server that may be asleep (free hosting spins down when idle,
// and the first request after that takes up to about a minute).
export const SLOW_MS = 3500;
export const RETRY_DELAYS = [2000, 4000, 8000, 12000, 15000];

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Only reads are retried. Retrying a write could do it twice.
export function isRead(options = {}) {
  return !options.method || String(options.method).toUpperCase() === 'GET';
}

// A 502/503/504 that is NOT one of our own JSON errors came from the host's proxy,
// which means the app is not up yet. Our own 502s (upstream catalogue down) carry an error message.
export function looksAsleep(status, data) {
  return [502, 503, 504].includes(status) && !(data && typeof data.error === 'string');
}

// A slow request alone does not mean the server is asleep (a search can be slow because the catalogue is slow).
// When a request passes slowMs we ask probe() "is the server itself answering?". Only if it is not do we announce waking.
// Without a probe, any slow request counts (the old behaviour).
export function createWakeTracker(emit, slowMs = SLOW_MS, probe = null) {
  let slow = 0;
  return function track() {
    let flagged = false;
    let finished = false;
    const flag = () => {
      if (finished) return;
      flagged = true;
      slow += 1;
      if (slow === 1) emit('anitrack:waking');
    };
    const timer = setTimeout(() => {
      if (!probe) { flag(); return; }
      Promise.resolve().then(probe).then((awake) => { if (!awake) flag(); }, flag);
    }, slowMs);
    return () => {
      finished = true;
      clearTimeout(timer);
      if (flagged) {
        slow -= 1;
        if (slow === 0) emit('anitrack:awake');
      }
    };
  };
}