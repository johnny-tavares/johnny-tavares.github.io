(() => {
  if (new URLSearchParams(window.location.search).get('embed') === '1') document.body.classList.add('embedded');
  const $ = id => document.getElementById(id);
  let message = 'HELLO', samples = [], position = 0, timer = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function stop() { clearInterval(timer); timer = null; $('pause').disabled = position === 0 || position === samples.length; $('pause').textContent = 'Resume'; }
  function reset() {
    stop(); message = $('message').value;
    try { samples = CacheModel.transmission(message, Number($('noise').value)); $('input-error').textContent = ''; }
    catch (e) { samples = []; position = 0; $('input-error').textContent = e.message; $('pause').disabled = true; return false; }
    position = 0; $('pause').disabled = true; render(); return true;
  }
  function advance() { if (position < samples.length) position++; render(); if (position === samples.length) stop(); }
  function play() {
    if (!samples.length) return;
    if (position === samples.length) position = 0;
    $('pause').disabled = false; $('pause').textContent = 'Pause';
    timer = setInterval(advance, reduced ? 160 : 230);
  }
  function render() {
    const current = samples[position - 1];
    const char = current ? current.char : 0;
    $('current-char').textContent = message[char] === ' ' ? '␣' : message[char];
    $('bits').replaceChildren();
    const frame = '101' + message.charCodeAt(char).toString(2).padStart(7, '0');
    [...frame].forEach((bit, i) => { const el = document.createElement('span'); el.textContent = bit; el.className = 'bit' + (i < 3 ? ' frame' : '') + (current && i === current.bit ? ' active' : ''); el.title = i < 3 ? 'Framing marker' : 'Character data'; $('bits').append(el); });
    $('sender-note').textContent = current ? `${current.bit < 3 ? 'Framing marker' : 'Character data'} · intended bit ${current.intended}. Sender ${current.intended ? 'loads' : 'evicts'} the line.` : '101 is the framing marker; the next seven bits encode the character.';
    $('cache-line').className = 'cache-line' + (current ? (current.cached ? ' cached' : ' uncached') + (current.disturbed ? ' disturbed' : '') : '');
    $('cache-state').textContent = current ? (current.cached ? 'Cached' : 'Uncached') : 'Waiting';
    $('cache-detail').textContent = current ? (current.disturbed ? 'State changed before the read' : 'Sender’s state preserved') : 'Ready for the first bit';
    $('interference').className = 'interference' + (current && current.disturbed ? ' active' : '');
    $('interference').textContent = current && current.disturbed ? (current.cached ? 'Background work loaded the line' : 'Background work evicted the line') : 'No competing cache access this step';
    $('measurement').textContent = current ? current.time : '—';
    $('decision').textContent = current ? `${current.time < 76 ? 'Fast' : 'Slow'} read → ${current.decoded}${current.error ? ' · bit differs from sender' : ' · bit matches sender'}` : 'A fast or slow read becomes a bit.';
    const seen = samples.slice(0, position), chars = CacheModel.characters(message, seen);
    $('received').replaceChildren();
    if (!chars.length) $('received').textContent = '—';
    chars.forEach(c => {const el = document.createElement('span'); el.textContent = c.value; el.className = c.correct ? '' : 'wrong'; el.title = c.correct ? 'Correct character' : 'Incorrect character or damaged framing marker'; $('received').append(el);});
    $('errors').textContent = `${seen.filter(s => s.error).length} / ${position}`;
    $('correct').textContent = `${chars.filter(c => c.correct).length} / ${chars.length}`;
    $('progress').max = samples.length; $('progress').value = position;
    $('progress-label').textContent = `${position} / ${samples.length} bits`;
    $('status').textContent = position === samples.length ? 'Transmission complete. Compare the messages, or change background activity and try again.' : position ? `Character ${char + 1} of ${message.length} · ${current.bit < 3 ? 'framing marker' : 'data bit ' + (current.bit - 2)}` : 'Ready. Send a message, or step through the first character.';
    drawTrace(seen);
  }
  function drawTrace(seen) {
    const svg = $('trace'), ns = 'http://www.w3.org/2000/svg'; svg.replaceChildren();
    const width = Math.max(280, svg.clientWidth);
    svg.setAttribute('viewBox', `0 0 ${width} 160`);
    function add(tag, attrs, text) { const el = document.createElementNS(ns, tag); Object.entries(attrs).forEach(([k,v]) => el.setAttribute(k,v)); if(text) el.textContent = text; svg.append(el); }
    add('line', {x1:45,y1:89,x2:width - 15,y2:89,stroke:'#596468','stroke-dasharray':'4 5'});
    seen.forEach((s,i) => { const x = 52 + i / Math.max(samples.length-1,1) * (width - 75), y = 147 - s.time / 180 * 137; add('line',{x1:x,y1:148,x2:x,y2:y,stroke:s.error ? '#edb86c' : s.decoded ? '#00e5ff' : '#737e83','stroke-width':Math.min(6,650/samples.length)}); });
    svg.setAttribute('aria-label', `Timing trace: ${seen.length} samples, ${seen.filter(s=>s.error).length} incorrect bits. Fast readings are below the fixed decision boundary.`);
  }
  $('message-form').addEventListener('submit', e => {e.preventDefault(); if(reset()) play();});
  $('pause').addEventListener('click', () => timer ? stop() : play());
  $('step').addEventListener('click', () => {stop(); if ((!samples.length || message !== $('message').value || position === samples.length) && !reset()) return; advance(); $('pause').disabled = position === samples.length;});
  $('replay').addEventListener('click', reset);
  $('noise').addEventListener('input', () => {$('noise-value').textContent = $('noise').value + '%'; reset();});
  $('message').addEventListener('input', () => {stop(); $('pause').disabled = true; $('status').textContent = 'Message changed. Send or step to begin a new transmission.';});
  document.addEventListener('visibilitychange', () => {if(document.hidden && timer) stop();});
  reset();
  new ResizeObserver(() => drawTrace(samples.slice(0, position))).observe($('trace'));
  if (document.body.classList.contains('embedded') && window.parent !== window) {
    const reportHeight = () => window.parent.postMessage({type:'cache-lab-height', height:Math.ceil(document.body.getBoundingClientRect().height)}, window.location.origin);
    new ResizeObserver(reportHeight).observe(document.body);
    reportHeight();
  }
})();
