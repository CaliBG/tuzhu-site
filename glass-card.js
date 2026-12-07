const DUP_PIXEL_RATIO = 1;
const video = document.querySelector('#bg-video');
const card = document.querySelector('[data-glass-card]');
const duplicate = document.querySelector('#dup-video-container');
const canvas = document.querySelector('#dup-image');
const context = canvas?.getContext('2d');

if (video && card && duplicate && context) {
  const viewport = document.documentElement;
  const supportsVideoFrames = typeof video.requestVideoFrameCallback === 'function';
  let animationFrame = null;
  let videoFrame = null;
  let needsFrame = true;
  let previousGeometry;

  function scheduleSync() {
    if (animationFrame === null && !document.hidden) {
      animationFrame = requestAnimationFrame(sync);
    }
  }

  function requestPaint() {
    needsFrame = true;
    scheduleSync();
  }

  function sync() {
    animationFrame = null;
    const rect = card.getBoundingClientRect();
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;

    if (rect.width && rect.height && vw && vh) {
      // A viewport-sized duplicate keeps the filter's chromatic edge bands away
      // from the card edge. Account for its border at the absolute origin.
      const left = -rect.left - card.clientLeft;
      const top = -rect.top - card.clientTop;
      if (!previousGeometry || previousGeometry.left !== left) duplicate.style.left = `${left}px`;
      if (!previousGeometry || previousGeometry.top !== top) duplicate.style.top = `${top}px`;
      if (!previousGeometry || previousGeometry.vw !== vw) duplicate.style.width = `${vw}px`;
      if (!previousGeometry || previousGeometry.vh !== vh) duplicate.style.height = `${vh}px`;
      previousGeometry = { left, top, vw, vh };

      // The soft refraction stays at 1× even on retina to limit SVG filter work.
      const w = Math.round(vw * DUP_PIXEL_RATIO);
      const h = Math.round(vh * DUP_PIXEL_RATIO);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        needsFrame = true;
      }

      if (needsFrame && video.readyState >= 2 && video.videoWidth && video.videoHeight) {
        const cover = Math.max(vw / video.videoWidth, vh / video.videoHeight);
        const sw = vw / cover;
        const sh = vh / cover;
        const sx = (video.videoWidth - sw) / 2;
        const sy = (video.videoHeight - sh) / 2;
        try {
          context.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
          needsFrame = false;
        } catch {
          // A decoded frame may be temporarily unavailable during playback or seeking.
        }
      }
    }

    if (!supportsVideoFrames && !video.paused && !video.ended) {
      requestPaint();
    } else if (card.getAnimations().some((animation) => animation.playState === 'running')) {
      // CSS can move the card between video frames, including while video is paused.
      scheduleSync();
    }
  }

  function watchVideo() {
    if (video.paused || video.ended || document.hidden) return;
    if (!supportsVideoFrames) {
      requestPaint();
    } else if (videoFrame === null) {
      videoFrame = video.requestVideoFrameCallback(() => {
        videoFrame = null;
        requestPaint();
        watchVideo();
      });
    }
  }

  function stopVideoWatch() {
    if (videoFrame === null) return;
    video.cancelVideoFrameCallback(videoFrame);
    videoFrame = null;
  }

  for (const event of ['loadeddata', 'seeked', 'resize']) video.addEventListener(event, requestPaint);
  for (const event of ['play', 'playing']) video.addEventListener(event, watchVideo);
  video.addEventListener('pause', stopVideoWatch);
  video.addEventListener('ended', stopVideoWatch);

  for (const event of ['animationstart', 'animationend', 'animationcancel', 'transitionrun', 'transitionend']) {
    card.addEventListener(event, scheduleSync);
  }
  const resizeObserver = new ResizeObserver(scheduleSync);
  resizeObserver.observe(viewport);
  resizeObserver.observe(card);
  window.addEventListener('resize', scheduleSync);
  window.visualViewport?.addEventListener('resize', scheduleSync);
  window.visualViewport?.addEventListener('scroll', scheduleSync);
  document.addEventListener('glass:refresh', requestPaint);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopVideoWatch();
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      animationFrame = null;
    } else {
      requestPaint();
      watchVideo();
    }
  });

  requestPaint();
  watchVideo();
}
