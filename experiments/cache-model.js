/* Pure, deterministic educational model. No hardware timing or cache operations. */
(function (root) {
  function transmission(message, noise) {
    if (!/^[\x20-\x7e]{1,16}$/.test(message)) throw new Error('Use 1–16 printable ASCII characters.');
    if (!Number.isFinite(noise) || noise < 0 || noise > 100) throw new Error('Noise must be between 0 and 100.');
    let seed = 2166136261;
    for (const c of message) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const samples = [];
    // Keep the event sequence stable as the slider moves; scale interference gently.
    const activity = noise / 100;
    for (let char = 0; char < message.length; char++) {
      const frame = '101' + message.charCodeAt(char).toString(2).padStart(7, '0');
      for (let bit = 0; bit < frame.length; bit++) {
        const intended = Number(frame[bit]);
        const disturbed = random() < 0.22 * activity ** 4;
        const cached = disturbed ? !intended : Boolean(intended);
        const jitter = (random() - 0.5) * (12 + 60 * activity ** 2);
        const time = Math.round(Math.max(8, (cached ? 36 : 116) + jitter));
        const decoded = time < 76 ? 1 : 0;
        samples.push({char, bit, intended, cached, disturbed, time, decoded, error: decoded !== intended});
      }
    }
    return samples;
  }
  function characters(message, samples) {
    const result = [];
    for (let i = 0; i < Math.floor(samples.length / 10); i++) {
      const frame = samples.slice(i * 10, i * 10 + 10);
      const framed = frame.slice(0, 3).map(x => x.decoded).join('') === '101';
      const code = parseInt(frame.slice(3).map(x => x.decoded).join(''), 2);
      const value = framed && code >= 32 && code <= 126 ? String.fromCharCode(code) : '�';
      result.push({value, correct: framed && value === message[i]});
    }
    return result;
  }
  root.CacheModel = {transmission, characters};
  if (typeof module !== 'undefined') module.exports = root.CacheModel;
})(typeof window === 'undefined' ? globalThis : window);
