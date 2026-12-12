(() => {
  const frame = document.querySelector('iframe');
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
    const data = event.data;
    if (data?.type !== 'cache-lab-height' || !Number.isFinite(data.height)) return;
    frame.style.height = Math.min(2000, Math.max(200, data.height + 4)) + 'px';
  });
})();
