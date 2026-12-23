'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const two = value => String(value).padStart(2, '0');
const mod = (value, length) => (value + length) % length;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.18,.76,.17,1)';
const hero = $('#home');
const shot = $('#shot');
const scene = $('#scene');
const mast = $('#mast');
const viewer = $('#viewer');
const stage = $('#stage');

function animate(node, frames, duration, delay = 0, timing = ease) {
  if (reduced.matches || !node.animate) return Promise.resolve();
  const a = node.animate(frames, { duration, delay, easing: timing, fill: 'backwards' });
  return a.finished.catch(() => {});
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}
function slideIn(node, delay = 0) {
  animate(node, [
    { opacity: 0, transform: 'translateY(18px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], 750, delay);
}
function introduce() {
  const title = $('#title');
  const name = title.textContent;
  title.setAttribute('aria-label', name);
  title.replaceChildren(...[...name].map((c, i) => {
    const glyph = el('span', '', c);
    glyph.setAttribute('aria-hidden', 'true');
    animate(glyph, [
      { opacity: 0, filter: 'blur(10px)', transform: 'translate(10px,20px) rotate(4deg)' },
      { opacity: 1, filter: 'blur(0)', transform: 'translate(0,0) rotate(0)' },
    ], 840, 75 + i * 84);
    return glyph;
  }));
  animate($('#hand'), [
    { clipPath: 'inset(-15% 105% -20% -10%)', opacity: .3 },
    { clipPath: 'inset(-15% -5% -20% -10%)', opacity: 1 },
  ], 1100, 270, 'cubic-bezier(.45,0,.14,1)');
  slideIn($('.overline'));
}

let current = 0;
let desired = 0;
let changing = false;
const frames = showcase.map((item, i) => {
  const frame = el('button', 'frame');
  frame.type = 'button';
  frame.setAttribute('aria-label', '精选 ' + two(i + 1) + '，' + item.name);
  frame.title = item.name;
  frame.setAttribute('aria-pressed', String(i === current));
  const thumb = new Image();
  thumb.src = 'assets/strip/' + item.id + '.webp';
  thumb.alt = '';
  thumb.draggable = false;
  thumb.style.objectPosition = item.x + '% ' + item.y + '%';
  frame.append(thumb);
  frame.addEventListener('click', () => {
    if (!changing && i === current) openViewer(showcase, current, $('#cover'));
    else showCover(i);
  });
  $('#film').append(frame);
  slideIn(frame, 120 + 54 * i);
  return frame;
});
$('#total').textContent = two(showcase.length);
$('.meter').style.setProperty('--progress',1 / showcase.length);
introduce();
slideIn($('.view'), 430);
slideIn($('.pager'), 240);

function updateSelection(i) {
  frames.forEach((frame, n) => frame.setAttribute('aria-pressed', String(n === i)));
  $('#number').textContent = two(i + 1);
  $('.meter').style.setProperty('--progress', (i + 1) / showcase.length);
}

async function showCover(index) {
  desired = mod(index, showcase.length);
  if (changing || current === desired) return;
  changing = true;
  const target = desired;
  const item = showcase[target];
  const next = new Image();
  next.alt = item.alt;
  next.src = item.src;
  next.draggable = false;
  next.className = 'still';
  next.style.objectPosition = item.x + '% ' + item.y + '%';
  try {
    await next.decode();
    if (desired !== target) return;
    const previous = $('#cover');
    const direction = mod(target-current, showcase.length) <= showcase.length/2 ? 1 : -1;
    const before = showcase[current];
    current = target;
    updateSelection(target);
    next.hidden = true;
    shot.append(next);
    animate($('#names'), [
      { opacity: 1, transform: 'translateX(0)' },
      { opacity: .55, transform: 'translateX(' + -direction*10 + 'px)' },
      { opacity: 1, transform: 'translateX(0)' },
    ], 900, 0, 'ease-in-out');
    const swap = reduced.matches ? Promise.resolve() :
      PortfolioMotion.transition(shot, previous, next, before, item, direction);
    scene.dataset.art = item.id;
    atmosphere.change(item.air);
    await swap;
    previous.remove();
    next.id = 'cover';
    next.hidden = false;
  } catch (error) {
    if (current !== target && desired === target) desired = current;
    console.warn('无法打开作品', item.name, error);
  } finally {
    changing = false;
    if (desired !== current) showCover(desired);
  }
}
const atmosphere = PortfolioMotion.atmosphere(scene, $('#air'), reduced, showcase[0].air);
$('.pager .prev').onclick = () => showCover(desired - 1);
$('.pager .next').onclick = () => showCover(desired + 1);
scene.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduced.matches) return;
  shot.style.setProperty('--x', (0.5 - event.clientX / innerWidth) * 14 + 'px');
  shot.style.setProperty('--y', (0.5 - event.clientY / innerHeight) * 9 + 'px');
});
scene.addEventListener('pointerleave', () => {
  shot.style.removeProperty('--x');
  shot.style.removeProperty('--y');
});
function swipe(node, step, tap) {
  let start = null;
  node.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) { start = null; return; }
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    node.setPointerCapture(e.pointerId);
  });
  // A fast horizontal flick can suppress the next tap in Chromium. Consume
  // just this gesture, leaving vertical scrolling and pinch zoom native.
  node.addEventListener('touchmove', e => {
    if (!start || !e.cancelable || e.touches.length !== 1) return;
    const finger = e.touches[0];
    const dx = Math.abs(finger.clientX - start.x);
    const dy = Math.abs(finger.clientY - start.y);
    if (dx > 6 && dx > dy * 1.4) e.preventDefault();
  }, { passive: false });
  node.addEventListener('pointercancel', () => { start = null; });
  node.addEventListener('pointerup', e => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.4) step(Math.sign(-dx));
    else if (tap && Math.hypot(dx, dy) < 7) tap();
  });
}
swipe(scene, step => showCover(desired + step), () => {
  if (!changing) openViewer(showcase, current, $('#cover'));
});

// The journal is independent of the image gallery.
entries.forEach(entry => {
  const row = el(entry.link ? 'a' : 'article', 'entry');
  const body = el('div', 'entry-body');
  body.append(el('span', 'entry-type', entry.type), el('h3', '', entry.title), el('p', '', entry.text));
  row.append(body);
  if (entry.link) {
    row.href = entry.link;
    row.target = '_blank';
    row.rel = 'noopener noreferrer';
    row.append($('.profile svg').cloneNode(true));
  }
  $('#entries').append(row);
});
const reveal = new IntersectionObserver(changes => {
  for (const {target, isIntersecting} of changes) {
    if (!isIntersecting) continue;
    reveal.unobserve(target);
    slideIn(target);
  }
});
$$('.entry, .bio, .journal-title, .archive-head').forEach(item => reveal.observe(item));

// Exhibition wall. Portrait pairs share a row with a wider image.
let filter = '';
let shown = [];
const wall = $('#works');
const rowSizes = {
  gallery: [3,2,3,2,3,2,3,2,2],
  daily: [4,3,4],
  art: [2,2,2,3,2],
};
const entrance = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const card = entry.target;
    entrance.unobserve(card);
    const offset = [...card.parentNode.children].indexOf(card) * 65;
    slideIn(card, offset);
    animate(card.querySelector('.mount img'), [
      { transform: 'scale(1.12)' }, { transform: 'scale(1)' },
    ], 1160, offset);
  }
}, { rootMargin: '0px 0px 30px' });

function buildCard(work, i) {
  const portrait = work.height > work.width;
  const card = el('button', portrait ? 'card portrait' : 'card');
  card.type = 'button';
  card.setAttribute('aria-haspopup', 'dialog');
  card.style.setProperty('--ratio', portrait ? .78 : work.width / work.height);
  const mount = el('span', 'mount');
  const img = new Image();
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = work.alt;
  img.src = 'assets/preview/' + work.id + '.webp';
  mount.append(img);
  const credit = el('span', 'credit');
  credit.append(el('strong', '', work.name), el('small', '', work.medium));
  card.append(mount, credit);
  card.addEventListener('click', () => openViewer(shown, i, img));
  entrance.observe(card);
  return card;
}
function displayWorks(key) {
  if (filter === key) return;
  filter = key;
  shown = collection.filter(work => key === 'gallery' || work.kind === key);
  $('#count').textContent = '(' + two(shown.length) + ')';
  $$('.filters a').forEach(link => {
    if (link.hash === '#' + key) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  entrance.disconnect();
  const frag = document.createDocumentFragment();
  for (let i = 0, row = 0; i < shown.length; row++) {
    const count = rowSizes[key][row] || 2;
    const group = el('div', 'row');
    const end = Math.min(i + count, shown.length);
    while (i < end) {
      group.append(buildCard(shown[i], i));
      i++;
    }
    frag.append(group);
  }
  wall.replaceChildren(frag);
}

function menu(open) {
  mast.classList.toggle('open', open);
  $('.menu').setAttribute('aria-expanded', String(open));
  $('.menu').setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  $('main').inert = open;
  $('footer').inert = open;
}
$('.menu').onclick = () => {
  menu(!mast.classList.contains('open'));
  if (mast.classList.contains('open')) $('.navigation a').focus({ preventScroll: true });
};
mast.addEventListener('click', e => { if (e.target === mast) menu(false); });
matchMedia('(min-width: 861px)').addEventListener('change', () => menu(false));
function go(hash, instant = false) {
  const target = hash.slice(1) || 'home';
  const category = Object.hasOwn(rowSizes, target);
  const dest = document.getElementById(category ? 'gallery' : target);
  if (!dest) return;
  if (category) displayWorks(target);
  dest.scrollIntoView({ behavior: instant || reduced.matches ? 'instant' : 'smooth' });
}
$$('a[href^="#"]').forEach(link => {
  link.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    menu(false);
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    go(link.hash);
    if (link.classList.contains('skip')) $('.profile').focus({ preventScroll: true });
  };
});
window.addEventListener('popstate', () => {
  if (viewer.open) viewer.close();
  if ($('#orbit').open) $('#orbit').close();
  menu(false);
  go(location.hash, true);
});
function onScroll() {
  const y = window.scrollY;
  const height = hero.offsetHeight;
  const active = ['about', 'gallery', 'updates'].find(id =>
    document.getElementById(id).getBoundingClientRect().top < innerHeight * .4) || 'home';
  mast.classList.toggle('solid', y > 60);
  for (const link of $$('.navigation a')) {
    if (link.hash === '#' + active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  if (y <= height && !reduced.matches) scene.style.setProperty('--drift', Math.max(y,0) * .26 + 'px');
}
displayWorks(['#art','#daily'].includes(location.hash) ? location.hash.slice(1) : 'gallery');
if (location.hash) go(location.hash, true);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);


// Full images open from the cover or print, without losing the current category.
let reel = [];
let cursor = 0;
let ticket = 0;
function fromPrint(img, source, item) {
  const src = source.getBoundingClientRect();
  const bounds = stage.getBoundingClientRect();
  const ratio = item.width / item.height;
  const w = Math.min(bounds.width, bounds.height * ratio);
  const h = w / ratio;
  const scale = Math.max(src.width / w, src.height / h);
  const dx = src.x + src.width / 2 - (bounds.x + bounds.width / 2);
  const dy = src.y + src.height / 2 - (bounds.y + bounds.height / 2);
  const x = Math.max(0, (bounds.width - src.width / scale) / 2);
  const y = Math.max(0, (bounds.height - src.height / scale) / 2);
  animate(img, [
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')', clipPath: 'inset(' + y + 'px ' + x + 'px)' },
    { transform: 'translate(0,0) scale(1)', clipPath: 'inset(0px 0px)' },
  ], 710);
}
async function showPrint(index, source) {
  const token = ++ticket;
  const dir = Math.sign(index - cursor);
  cursor = mod(index, reel.length);
  const item = reel[cursor];
  const img = new Image();
  img.src = item.src;
  img.alt = item.alt;
  img.draggable = false;
  if (source) {
    const first = source.cloneNode(false);
    first.removeAttribute('id');
    first.className = '';
    first.loading = 'eager';
    first.style.objectPosition = 'center';
    stage.replaceChildren(first);
    fromPrint(first, source, item);
    // Upgrade the preview while retaining its running animation.
    img.decode().then(() => {
      if (ticket === token) first.src = item.src;
    }).catch(() => {});
  } else {
    try { await img.decode(); } catch { img.src = 'assets/preview/' + item.id + '.webp'; }
    if (token !== ticket) return;
    stage.replaceChildren(img);
    animate(img, [
      { opacity: .35, transform: 'translateX(' + dir * 44 + 'px) scale(.985)' },
      { opacity: 1, transform: 'translateX(0) scale(1)' },
    ], 500);
  }
  $('#work-title').textContent = item.name;
  $('#work-medium').textContent = item.series
    ? 'Krea 2 · 自训 LoRA · ' + item.series : '日常 · 黎睿宸';
  $('#position').textContent = two(cursor + 1) + '  /  ' + two(reel.length);
  slideIn($('.legend'));
}
function openViewer(list, index, source) {
  if (viewer.open) return;
  reel = list;
  viewer.showModal();
  animate(viewer, [{ backgroundColor: '#0a0c0e22' },{ backgroundColor: '#0a0c0e' }], 550);
  showPrint(index, source);
}
viewer.onclose = () => {
  ticket++;
  stage.replaceChildren();
  if (reel === showcase) showCover(cursor);
};
$('#viewer .close').onclick = () => viewer.close();
viewer.addEventListener('click', e => {
  if (e.target === viewer) viewer.close();
});
$('#viewer .prev').onclick = () => showPrint(cursor - 1);
$('#viewer .next').onclick = () => showPrint(cursor + 1);
swipe(stage, step => showPrint(cursor + step));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mast.classList.contains('open')) {
    menu(false);
    $('.menu').focus();
    return;
  }
  if (e.altKey || e.metaKey || e.ctrlKey || mast.classList.contains('open')) return;
  const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
  if (!step) return;
  if (viewer.open) showPrint(cursor + step);
  else if (!$('#orbit').open && scrollY < hero.offsetHeight * .5) showCover(desired + step);
  else return;
  e.preventDefault();
});

if (document.fullscreenEnabled) {
  const buttons = $$('.fullscreen');
  function describeScreen() {
    const label = document.fullscreenElement ? '退出全屏' : '进入全屏';
    for (const btn of buttons) {
      btn.title = label;
      btn.setAttribute('aria-label', label);
      btn.querySelector('use').setAttribute('href',document.fullscreenElement ? '#shrink' : '#expand');
    }
  }
  buttons.forEach(btn => {
    btn.hidden = false;
    btn.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { buttons.forEach(button => { button.hidden = true; }); }
    };
  });
  document.addEventListener('fullscreenchange', describeScreen);
}
