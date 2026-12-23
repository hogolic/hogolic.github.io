'use strict';

const PortfolioMotion = (() => {
  // Only the transition uses the GPU surface. At rest the browser paints the
  // original, full-resolution image. A CSS shutter also works on file://.
  function shutter(next, direction) {
    next.hidden = false;
    if (!next.animate) return;
    const reveal = direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    return next.animate([
      { clipPath: reveal, transform: 'scale(1.11)' },
      { clipPath: 'inset(0)', transform: 'scale(1)' },
    ], { duration: 770, easing: 'cubic-bezier(.7,0,.14,1)' }).finished.catch(() => {});
  }

  const vertex = `
    attribute vec2 pos;
    varying vec2 uv;
    void main() {
      gl_Position = vec4(pos, 0., 1.);
      uv = pos * vec2(.5, -.5) + .5;
    }
  `;
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D outgoing, incoming;
    uniform vec4 crop0, crop1;
    uniform float t, dir;

    vec3 refractColor(sampler2D tex, vec4 crop, vec2 p, vec2 fringe) {
      vec2 q = p * crop.xy + crop.zw;
      vec2 f = fringe * crop.xy;
      return vec3(texture2D(tex,q+f).r, texture2D(tex,q).g, texture2D(tex,q-f).b);
    }
    void main() {
      float energy = 4. * t * (1. - t);
      float x = .5 + dir * (uv.x - .5);
      float y = uv.y - .5;
      // A curved wavefront, with narrower ridges of glass on its trailing edge.
      float flow = .032 * sin(5.2 * y + 3.2 * t) - .085 * y - .18 * y * y;
      float d = x - (1.21 - 1.42*t) + flow * energy;
      float band = 1. - smoothstep(0., .245, abs(d));
      float crest = exp(-abs(d)*25.);
      float ripple = sin(65.*d + 1.1) * .009 + sin(22.*d) * .032;
      vec2 axis = vec2(dir, y * .42);
      vec2 offset = axis * (ripple * band + crest * .037) * energy;
      vec2 split = axis * (.0085 * crest + .002 * band) * energy;
      vec2 oldUV = (uv - .5) * (1. - .12*t) + .5 + vec2(.05 * t * dir, 0.);
      vec2 newUV = (uv - .5) * (.89 + .11*t) + .5 - vec2(.04 * (1.-t) * dir, 0.);
      vec3 a = refractColor(outgoing, crop0, oldUV + offset, split);
      vec3 b = refractColor(incoming, crop1, newUV - offset, -split);
      float blend = smoothstep(-.075, .075, d + .032*(b.g-a.g));
      vec3 color = mix(a, b, blend);
      vec3 glint = vec3(1.,.89,.69) * (.16*crest + .045*band) * energy;
      gl_FragColor = vec4(color + glint, 1.);
    }
  `;

  function createLens() {
    const canvas = document.createElement('canvas');
    canvas.className = 'lens';
    canvas.setAttribute('aria-hidden','true');
    const gl = canvas.getContext('webgl', {
      stencil: false, alpha: false, antialias: false, depth: false, powerPreference: 'low-power',
    });
    if (!gl) return null;
    const program = gl.createProgram();
    function compile(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER, vertex);
    compile(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 3,-1, -1,3]),gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'pos');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const uniform = name => gl.getUniformLocation(program, name);
    const time = uniform('t');
    const dir = uniform('dir');
    const textures = [gl.createTexture(), gl.createTexture()];
    gl.uniform1i(uniform('outgoing'), 0);
    gl.uniform1i(uniform('incoming'), 1);
    function upload(i, img, item, aspect) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      // Match object-fit: cover and the focal point set in works.js.
      const ratio = aspect * img.naturalHeight / img.naturalWidth;
      const sx = Math.min(ratio,1), sy = Math.min(1 / ratio,1);
      gl.uniform4f(uniform('crop' + i),sx,sy,(1-sx)*item.x/100,(1-sy)*item.y/100);
    }
    return async (shot, previous, next, before, item, direction) => {
      if (gl.isContextLost()) throw Error('WebGL context lost');
      const w = shot.clientWidth, h = shot.clientHeight;
      const scale = Math.min(devicePixelRatio, 1.65, Math.sqrt(2000000 / (w * h)));
      canvas.width = Math.round(w*scale);
      canvas.height = Math.round(h*scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      upload(0,previous,before,w/h);
      upload(1,next,item,w/h);
      gl.uniform1f(dir,direction);
      try {
        await new Promise(resolve => {
          let start;
          function paint(now) {
            start ??= now;
            const phase = Math.min(1,(now-start)/940);
            gl.uniform1f(time,phase*phase*(3-2*phase));
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            if (!canvas.isConnected) shot.append(canvas);
            if (phase < 1 && !gl.isContextLost()) requestAnimationFrame(paint);
            else resolve();
          }
          requestAnimationFrame(paint);
        });
        next.hidden = false;
      } finally {
        canvas.remove();
      }
    };
  }
  let lens;
  async function transition(...args) {
    const next = args[2];
    const direction = args[5];
    if (location.protocol !== 'file:') {
      try {
        if (lens === undefined) lens = createLens();
        if (lens) return await lens(...args);
      } catch {
        lens = null;
      }
    }
    return shutter(next,direction);
  }

  // Each cover gets its own foreground. Small prepainted sprites keep blurs
  // off the animation path. Speed, softness and rotation depend on depth.
  function mote(color, shape, blur) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 80;
    const pen = tile.getContext('2d');
    pen.translate(40,40);
    pen.fillStyle = color;
    pen.shadowColor = color;
    pen.shadowBlur = shape === 'petals' ? 9 : 14;
    if (blur) pen.filter = 'blur(' + blur + 'px)';
    pen.beginPath();
    if (shape === 'bubbles') {
      pen.strokeStyle = color;
      pen.lineWidth = 1.7;
      pen.arc(0,0,18,0,Math.PI*2);
      pen.stroke();
      pen.beginPath();
      pen.arc(6,-10,4,0,Math.PI*2);
    } else if (shape === 'petals') {
      pen.moveTo(-19,5);
      pen.bezierCurveTo(-9,-10,15,-14,19,-7);
      pen.bezierCurveTo(20,4,-2,13,-19,5);
    } else pen.arc(0,0,10,0,Math.PI*2);
    pen.fill();
    return tile;
  }
  function atmosphere(scene, canvas, motion, startMode) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return { change() {} };
    let width, height, scale;
    let visible = false, raf = 0, prior = 0, elapsed = 0;
    let mode = startMode, particles, tiles, gust = 0, fade = 1;
    let mouse = { x: -200, y: -200 };
    const breeze = { petals: -34, rain: -26, embers: -18, light: 6, bubbles: 8, mist: -75 };
    const fall = { petals: 14, rain: 330, embers: -31, light: -8, bubbles: -41, mist: -14 };
    function populate() {
      const color = { petals:'#fff6df', bubbles:'#cff5ff', embers:'#ffcb81', mist:'#d1e2ff', light:'#ffe4a0' }[mode];
      tiles = mode === 'rain' ? [] : [0,3,7].map(blur => mote(color, mode, blur));
      const count = { rain: 90, mist: 22, petals: 32, bubbles: 35, embers: 34, light: 19 }[mode];
      particles = Array.from({ length: Math.round(count * Math.min(1,width/1100 * .65+.46)) }, () => {
        const z = Math.random() ** 1.6;
        return {
          x: Math.random() * width, y: Math.random() * height, z, phase: Math.random() * 6.28,
          speed: (.5+z) * (.8 + Math.random() * .55),
          size: (5+z*z*24) * (mode === 'petals' || mode === 'bubbles' ? 1.32 : .8),
          alpha: .35 + .65*Math.random(),
        };
      });
    }
    function resize() {
      width = scene.clientWidth;
      height = scene.clientHeight;
      scale = Math.min(1.5, devicePixelRatio, 1800 / Math.max(1,width));
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.setTransform(scale,0,0,scale,0,0);
      populate();
    }
    function paint(time) {
      raf = requestAnimationFrame(paint);
      if (time - prior < 1000/50) return;
      const dt = Math.min(.05,(time-prior)/1000);
      prior = time;
      elapsed += dt;
      fade = Math.min(1,fade + dt * 1.15);
      gust *= Math.pow(.16, dt);
      ctx.clearRect(0,0,width,height);
      ctx.strokeStyle = '#d0e6fc';
      const wind = breeze[mode] * (1 + Math.sin(elapsed*.82)*.23 + gust);
      for (const p of particles) {
        const wave = Math.sin(elapsed*p.speed + p.phase);
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const eddy = Math.max(0,1-(dx*dx+dy*dy)/32000) * 1.3;
        p.x += dt * (wind*p.speed + 8*wave + eddy*dx);
        p.y += dt * (fall[mode]*p.speed + 18*wave + eddy*dy);
        if (p.x < -28) p.x += width+56;
        if (p.x > width+28) p.x -= width+56;
        if (p.y < -28) p.y += height+56;
        if (p.y > height+28) p.y -= height+56;
        if (mode === 'rain') {
          const length = 8 + 17*p.z;
          ctx.globalAlpha = p.alpha * fade * .27;
          ctx.lineWidth = .45 + p.z * .6;
          ctx.beginPath();
          ctx.moveTo(p.x,p.y);
          ctx.lineTo(p.x - length*.105,p.y+length);
          ctx.stroke();
        } else {
          ctx.save();
          ctx.translate(p.x,p.y);
          ctx.rotate(p.phase + elapsed * (.42+p.z) + wave);
          const roll = mode === 'petals';
          const h = roll ? p.size * (.2 + Math.abs(wave)*.8) : p.size;
          ctx.globalAlpha = fade * p.alpha * (.62+.28*wave) * (mode === 'mist' ? .5 : 1);
          ctx.drawImage(tiles[p.z > .84 ? 2 : p.z > .5 ? 1 : 0], -p.size/2,-h/2,p.size,h);
          ctx.restore();
        }
      }
    }
    function check() {
      const on = visible && !document.hidden && !motion.matches && !document.querySelector('dialog[open]');
      if (on && !raf) raf = requestAnimationFrame(paint);
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    new ResizeObserver(resize).observe(scene);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; check(); }).observe(scene);
    const observe = new MutationObserver(check);
    document.querySelectorAll('dialog').forEach(dialog =>
      observe.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
    motion.addEventListener('change', check);
    document.addEventListener('visibilitychange', check);
    scene.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mouse = { x:e.clientX, y:e.clientY };
      gust = Math.min(.85, gust + Math.abs(e.movementX)*.0017);
    });
    scene.addEventListener('pointerleave', () => { mouse = { x:-200, y:-200 }; });
    resize();
    return {
      change(newMode) { mode = newMode; fade = 0; gust = 1.7; populate(); },
    };
  }
  return { transition, atmosphere };
})();
