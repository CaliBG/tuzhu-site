const page = document.querySelector('#page');
const menu = document.querySelector('#menu');
const menuOpen = document.querySelector('#menu-open');
const menuClose = document.querySelector('#menu-close');
const info = document.querySelector('#info');
const infoTitle = document.querySelector('#info-title');
const infoBody = document.querySelector('#info-body');
let returnFocus = menuOpen;

function setMenu(open, restoreFocus = true) {
  menu.classList.toggle('is-open', open);
  menuOpen.setAttribute('aria-expanded', String(open));
  page.inert = open;
  if (open) {
    menu.inert = false;
    menu.setAttribute('aria-hidden', 'false');
    menuClose.focus({ preventScroll: true });
  } else {
    if (restoreFocus) menuOpen.focus({ preventScroll: true });
    menu.inert = true;
    menu.setAttribute('aria-hidden', 'true');
  }
}

menuOpen.addEventListener('click', () => setMenu(true));
menuClose.addEventListener('click', () => setMenu(false));
document.querySelector('#menu-backdrop').addEventListener('click', () => setMenu(false));
document.querySelector('[data-home]').addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (!menu.classList.contains('is-open') || info.open) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    setMenu(false);
  }
  if (event.key !== 'Tab') return;
  const controls = [...menu.querySelectorAll('button')];
  const edge = event.shiftKey ? controls[0] : controls.at(-1);
  if (document.activeElement === edge) {
    event.preventDefault();
    (event.shiftKey ? controls.at(-1) : controls[0]).focus();
  }
});

for (const button of document.querySelectorAll('[data-info]')) {
  button.addEventListener('click', () => {
    const fromMenu = menu.contains(button);
    returnFocus = fromMenu ? menuOpen : button;
    if (fromMenu) setMenu(false);
    const content = document.getElementById(button.dataset.info);
    infoTitle.textContent = button.textContent.trim();
    infoBody.replaceChildren(content.content.cloneNode(true));
    info.showModal();
    document.querySelector('#info-close').focus();
  });
}
document.querySelector('#info-close').addEventListener('click', () => info.close());
info.addEventListener('click', event => {
  if (event.target !== info) return;
  const box = info.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) info.close();
});
info.addEventListener('close', () => returnFocus.focus({ preventScroll: true }));

const video = document.querySelector('#bg-video');
const motion = document.querySelector('#motion-control');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function syncMotion() {
  const paused = video.paused;
  motion.setAttribute('aria-label', paused ? '播放背景动画' : '暂停背景动画');
  motion.querySelector('span').textContent = paused ? '播放背景' : '暂停背景';
  motion.querySelector('use').setAttribute('href', paused ? '#icon-play' : '#icon-pause');
}
function applyMotionPreference() {
  video.autoplay = !reducedMotion.matches;
  if (reducedMotion.matches) video.pause();
  else video.play().catch(syncMotion);
  syncMotion();
}
motion.addEventListener('click', () => {
  if (video.paused) video.play().catch(syncMotion);
  else video.pause();
});
video.addEventListener('play', syncMotion);
video.addEventListener('pause', syncMotion);
video.addEventListener('error', () => { motion.hidden = true; });
reducedMotion.addEventListener('change', applyMotionPreference);
applyMotionPreference();

const demo = document.querySelector('#demo');
const target = document.querySelector('#demo-target');
const annotation = document.querySelector('#annotation');
const arrow = document.querySelector('#annotation-arrow');
const arrowPath = arrow.querySelector('path');
const annotationToggle = document.querySelector('#annotation-toggle');
const demoReset = document.querySelector('#demo-reset');
const hint = document.querySelector('#demo-hint');
let position = { x: .20, y: .58 };
let drag = null;

function drawAnnotation() {
  if (annotation.hidden) return;
  const width = demo.clientWidth;
  const height = demo.clientHeight;
  const labelWidth = annotation.offsetWidth;
  const labelHeight = annotation.offsetHeight;
  const x = Math.max(5, Math.min(width - labelWidth - 5, width * position.x));
  const y = Math.max(5, Math.min(height - labelHeight - 5, height * position.y));
  annotation.style.left = x + 'px';
  annotation.style.top = y + 'px';
  const surface = demo.getBoundingClientRect();
  const button = target.getBoundingClientRect();
  const end = { x: button.left - surface.left - 6, y: button.bottom - surface.top + 6 };
  const start = { x: x + labelWidth / 2, y: y + labelHeight / 2 };
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const a = angle + .49;
  const b = angle - .49;
  const wing = 9;
  arrowPath.setAttribute('d', [
    'M', start.x, start.y, 'L', end.x, end.y,
    'M', end.x - wing * Math.cos(a), end.y - wing * Math.sin(a),
    'L', end.x, end.y, 'L', end.x - wing * Math.cos(b), end.y - wing * Math.sin(b)
  ].join(' '));
}

function setAnnotationVisible(visible) {
  annotationToggle.setAttribute('aria-checked', String(visible));
  annotation.hidden = !visible;
  arrow.toggleAttribute('hidden', !visible);
  demoReset.disabled = !visible;
  hint.textContent = visible ? '按住蓝色文字标注，拖到合适的位置' : '切换到「标注」，查看加上说明的图片';
  drawAnnotation();
}

annotationToggle.addEventListener('click', () => setAnnotationVisible(annotation.hidden));
document.querySelector('#try-demo').addEventListener('click', () => {
  setAnnotationVisible(true);
  annotation.focus({ preventScroll: true });
  if (!reducedMotion.matches && typeof annotation.animate === 'function') {
    annotation.animate([{ scale: '1' }, { scale: '1.10' }, { scale: '1' }], { duration: 390, easing: 'ease-out' });
  }
});
demoReset.addEventListener('click', () => {
  position = { x: .20, y: .58 };
  drawAnnotation();
});
annotation.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  const label = annotation.getBoundingClientRect();
  drag = { id: event.pointerId, x: event.clientX - label.left, y: event.clientY - label.top };
  annotation.setPointerCapture(event.pointerId);
});
annotation.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const bounds = demo.getBoundingClientRect();
  position = {
    x: Math.max(0, Math.min(1, (event.clientX - bounds.left - drag.x) / bounds.width)),
    y: Math.max(0, Math.min(1, (event.clientY - bounds.top - drag.y) / bounds.height))
  };
  drawAnnotation();
});
annotation.addEventListener('lostpointercapture', () => { drag = null; });
annotation.addEventListener('keydown', event => {
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!direction) return;
  event.preventDefault();
  const delta = event.shiftKey ? 16 : 5;
  const limit = (value, max) => Math.max(0, Math.min(max, value));
  position = {
    x: limit(annotation.offsetLeft + direction[0] * delta, demo.clientWidth - annotation.offsetWidth) / demo.clientWidth,
    y: limit(annotation.offsetTop + direction[1] * delta, demo.clientHeight - annotation.offsetHeight) / demo.clientHeight
  };
  drawAnnotation();
});
new ResizeObserver(drawAnnotation).observe(demo);
drawAnnotation();
