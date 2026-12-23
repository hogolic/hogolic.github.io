'use strict';

(() => {
  const orbit = $('#orbit');
  const carousel = $('#carousel');
  let list = [], prints = [], centers = [], radius, length, small;
  let pos = 0, target = 0, active = -1;
  let raf = 0, last = 0, drag = null, moved = false, travel = 0;

  // Each print occupies an arc proportional to its real width. This keeps
  // landscape and portrait images equally spaced and fully visible.
  function measure() {
    if (!orbit.open) return;
    const w = carousel.clientWidth, h = carousel.clientHeight;
    small = w <= 680;
    radius = w * (small ? 1.62 : 1.15);
    const gap = small ? w * .046 : w * .024;
    const sizes = prints.map((print, i) => {
      const ratio = list[i].width / list[i].height;
      const limit = ratio < 1 ? h*(small ? .66 : .73) : h*.62;
      const width = Math.min(w * (small ? .74 : .39), ratio * limit);
      print.style.width = width + 'px';
      print.style.height = width / ratio + 'px';
      return Math.atan(width / 2 / radius);
    });
    length = 0;
    centers = sizes.map(half => {
      const center = length + half;
      length += 2 * half + gap / radius;
      return center;
    });
    travel = w * (small ? .61 : .31);
    paint();
  }

  function paint() {
    const count = list.length;
    const n = ((pos % count) + count) % count;
    const i = Math.floor(n);
    const arc = centers[i] + (n-i) * ((centers[i+1] ?? length + centers[0]) - centers[i]);
    const front = Math.round(n) % count;
    if (active !== front) {
      active = front;
      const item = list[front];
      $('#orbit-name').textContent = item.name;
      $('#orbit-info').textContent = item.medium;
      $('#orbit-count').textContent = two(front+1) + ' / ' + two(count);
      $('.glow').style.backgroundImage = 'url("assets/preview/' + item.id + '.webp")';
      prints.forEach((print, idx) => {
        if (idx === front) print.setAttribute('aria-current', 'true');
        else print.removeAttribute('aria-current');
        print.tabIndex = idx === front ? 0 : -1;
      });
    }
    prints.forEach((print, j) => {
      let a = centers[j] - arc;
      a -= Math.round(a/length) * length;
      const distance = Math.abs(a);
      const far = distance > 1.06;
      print.hidden = far;
      if (far) return;
      const z = radius * (Math.cos(a)-1);
      const x = radius * Math.sin(a);
      const scale = 1 - Math.min(1, distance * 3.5) * .11;
      print.style.transform = 'translate(-50%,-50%) translate3d(' + x + 'px,' + z*.16 + 'px,' + z + 'px) rotateY(' + a + 'rad) scale(' + scale + ')';
      print.style.opacity = Math.max(0,1 - distance * (small ? .83 : 1.08));
    });
  }
  function frame(now) {
    const dt = Math.max(.001, Math.min(.06, (now-last) / 1000));
    last = now;
    pos += (target - pos) * (1 - Math.exp(-dt * 9));
    if (Math.abs(pos-target) < .001) pos = target;
    paint();
    raf = pos === target ? 0 : requestAnimationFrame(frame);
  }
  function move(to) {
    target = Math.round(to);
    if (reduced.matches) {
      cancelAnimationFrame(raf);
      raf = 0;
      pos = target;
      paint();
    } else if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function enter(items, index) {
    list = items.slice();
    pos = target = index;
    active = -1;
    moved = false;
    prints = list.map((item, i) => {
      const print = el('button', 'print');
      print.type = 'button';
      print.setAttribute('aria-label', '查看《' + item.name + '》');
      const img = new Image();
      img.src = 'assets/preview/' + item.id + '.webp';
      img.alt = item.alt;
      img.draggable = false;
      print.style.setProperty('--reflection','url("' + img.getAttribute('src') + '")');
      print.append(img);
      print.onclick = e => {
        if (moved && e.detail) return;
        if (active === i) {
          move(Math.round(pos));
          openViewer(list,i,img);
        } else {
          let delta = i-active;
          delta -= Math.round(delta/list.length)*list.length;
          move(Math.round(pos)+delta);
        }
      };
      return print;
    });
    $('#scope').textContent = items === collection || filter === 'gallery' ? '全部' : items[0].medium;
    carousel.replaceChildren(...prints);
    orbit.showModal();
    measure();
    animate(carousel, [
      { opacity: 0, transform: 'translateY(8%) scale(.65)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], 850);
    if (!reduced.matches) { pos -= .64; paint(); move(index); }
  }
  $('.navigation .enter-orbit').onclick = () => {
    menu(false);
    enter(collection,collection.findIndex(item => item.id === showcase[current].id));
  };
  $('.filters .enter-orbit').onclick = () => enter(shown,0);
  $('#orbit .prev').onclick = () => move(target-1);
  $('#orbit .next').onclick = () => move(target+1);
  $('#orbit .close').onclick = () => orbit.close();
  orbit.addEventListener('close', () => {
    cancelAnimationFrame(raf);
    raf = 0;
    drag = null;
    carousel.replaceChildren();
    prints = [];
  });
  viewer.addEventListener('close', () => {
    if (!orbit.open || list !== reel) return;
    pos = target = cursor;
    paint();
    prints[cursor].focus({ preventScroll: true });
  });
  new ResizeObserver(measure).observe(carousel);

  carousel.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(raf);
    raf = 0;
    moved = false;
    drag = { x: e.clientX, base: pos, prev: e.clientX, time: performance.now(), velocity: 0, id: e.pointerId };
  });
  carousel.addEventListener('touchmove', e => {
    if (drag && e.cancelable && e.touches.length === 1) e.preventDefault();
  }, { passive: false });
  carousel.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = drag.x - e.clientX;
    if (!moved && Math.abs(dx) < 5) return;
    if (!moved) carousel.setPointerCapture(e.pointerId);
    moved = true;
    const now = performance.now();
    drag.velocity = .6*drag.velocity + .4 * (drag.prev - e.clientX) / Math.max(8,now-drag.time);
    drag.prev = e.clientX;
    drag.time = now;
    pos = drag.base + dx/travel;
    paint();
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const inertia = reduced.matches || performance.now()-drag.time > 90 ? 0 :
      Math.max(-2.5,Math.min(2.5,drag.velocity*140/travel));
    move(pos + inertia);
    drag = null;
  };
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  let lastWheel = 0;
  orbit.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const amount = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(amount) < 3 || performance.now()-lastWheel < 210) return;
    lastWheel = performance.now();
    move(target + Math.sign(amount));
  }, { passive:false });
  orbit.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      move(target + (e.key === 'ArrowLeft' ? -1 : 1));
      e.preventDefault();
    }
    if (e.key === 'Enter' && e.target.matches('.print')) {
      e.preventDefault();
      prints[active].click();
    }
  });
})();
