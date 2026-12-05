// Bends the page under the rail's rim with the glass lens, as film.js bends the film.
// The page is redrawn on a 2D canvas for the band under the rail, bent in WebGL, and shown on a canvas behind the rail, so the rail's own blur frosts it like the rest of the page.
// Without WebGL the rail keeps its rim and the page under it does not bend.
{
  const rail = document.querySelector('.top-rail');
  const hero = document.querySelector('.hero');
  const sections = [...document.querySelectorAll('main > section')];
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });

  // Only the rim is drawn, without frost, and it fades out towards the middle of the rail.
  // The redrawn page has no grain and the rim pulls in what lies further inside, so the canvas draws only where green and blue differ from the unsplit picture. A coloured button with no edge under the rim is not drawn either. Elsewhere the real page shows through and the rail keeps its tone.
  const pictureSource = `
    uniform sampler2D u_band;
    uniform vec2 u_bandSize;
    uniform float u_pad;
    vec4 picture(vec2 p) {
      return texture2D(u_band, (p + vec2(0.0, u_pad)) / u_bandSize);
    }`;

  const mainSource = `
    void main() {
      vec2 p = v_pixel;
      vec2 halfSize = u_size * 0.5;
      float rad = min(halfSize.x, halfSize.y);
      float inside = rimDepth(p, halfSize, halfSize, rad);
      float rim = rimWidth(rad);
      if (inside < 0.0 || inside >= rim) {
        gl_FragColor = vec4(0.0);
        return;
      }
      vec4 c = bent(p, halfSize, halfSize, rad, inside, 0.0);
      vec4 plain = picture(p + rimPull(p, halfSize, halfSize, rad, inside));
      float split = max(abs(c.g - plain.g), abs(c.b - plain.b));
      gl_FragColor = c * min(1.0, split * 4.0) * (1.0 - smoothstep(rim * 0.5, rim, inside));
    }`;

  const program = gl && lensProgram(gl, pictureSource, mainSource);
  if (program) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const at = (name) => gl.getUniformLocation(program, name);
    const uSize = at('u_size'), uScale = at('u_scale'), uBandSize = at('u_bandSize'), uPad = at('u_pad');

    const scale = Math.min(devicePixelRatio, 2);
    // The band reaches this far above and below the rail, so the rim can pull in what lies just outside it.
    const pad = 48;
    const band = document.createElement('canvas');
    const ctx = band.getContext('2d');

    // Records the sections' backgrounds, boxes and words in page coordinates.
    const stretch = (s) => ({ '125%': 'expanded', '100%': 'normal' })[s] || s;
    let items = [];
    function collect() {
      items = [];
      const sy = scrollY;
      const range = document.createRange();
      const pageFill = getComputedStyle(document.documentElement).backgroundColor;
      for (const s of sections) {
        const r = s.getBoundingClientRect();
        const bg = getComputedStyle(s).backgroundColor;
        // The fill spans the whole page width, because some sections are narrower than the rail.
        // The hero gets no fill, because film.js already bends its film. Only its words and buttons are redrawn here, so their edges split over the film.
        if (s !== hero) items.push({ kind: 'rect', x: 0, y: r.top + sy, w: document.documentElement.clientWidth, h: r.height, fill: bg === 'rgba(0, 0, 0, 0)' ? pageFill : bg });
        for (const el of s.querySelectorAll('.card, .pill, input, textarea')) {
          const b = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          const stroke = el.classList.contains('glass') ? 'rgba(255,255,255,0.32)' : cs.borderTopWidth !== '0px' ? cs.borderTopColor : null;
          items.push({ kind: 'box', x: b.left, y: b.top + sy, w: b.width, h: b.height, r: Math.min(parseFloat(cs.borderTopLeftRadius), b.height / 2), fill: cs.backgroundColor, stroke });
        }
        const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
        for (let n; (n = walker.nextNode());) {
          const cs = getComputedStyle(n.parentElement);
          const font = `${cs.fontStyle} ${cs.fontWeight} ${stretch(cs.fontStretch)} ${cs.fontSize} ${cs.fontFamily}`;
          ctx.font = font;
          for (const m of n.data.matchAll(/\S+/g)) {
            range.setStart(n, m.index);
            range.setEnd(n, m.index + m[0].length);
            const b = range.getBoundingClientRect();
            if (!b.width) continue;
            const text = cs.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0];
            items.push({ kind: 'word', text, x: b.left, y: b.bottom + sy - ctx.measureText(text).fontBoundingBoxDescent, top: b.top + sy, font, color: cs.color });
          }
        }
      }
    }

    // Draws the recorded page from pad above the rail to pad below it.
    function paint(r) {
      const w = Math.round(r.width * scale), h = Math.round((r.height + pad * 2) * scale);
      if (band.width !== w || band.height !== h) { band.width = w; band.height = h; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const y0 = r.top - pad + scrollY, y1 = r.bottom + pad + scrollY;
      ctx.setTransform(scale, 0, 0, scale, -r.left * scale, -y0 * scale);
      for (const it of items) {
        if (it.kind === 'word') {
          if (it.y < y0 - 100 || it.top > y1) continue;
          ctx.font = it.font;
          if ('fontStretch' in ctx) ctx.fontStretch = it.font.includes('expanded') ? 'expanded' : 'normal';
          ctx.fillStyle = it.color;
          ctx.fillText(it.text, it.x, it.y);
          continue;
        }
        if (it.y > y1 || it.y + it.h < y0) continue;
        ctx.beginPath();
        if (it.kind === 'rect') ctx.rect(it.x, it.y, it.w, it.h);
        else ctx.roundRect(it.x + 0.5, it.y + 0.5, it.w - 1, it.h - 1, it.r);
        ctx.fillStyle = it.fill;
        ctx.fill();
        if (it.stroke) { ctx.strokeStyle = it.stroke; ctx.lineWidth = 1; ctx.stroke(); }
      }
    }

    // At the top of the page the rail is clear, so the canvas shows only once the page scrolls.
    function draw() {
      const r = rail.getBoundingClientRect();
      if (!rail.classList.contains('scrolled')) {
        canvas.style.opacity = 0;
        return;
      }
      canvas.style.opacity = 1;
      paint(r);
      const w = Math.round(r.width * scale), h = Math.round(r.height * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      Object.assign(canvas.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, band);
      gl.uniform2f(uSize, w, h);
      gl.uniform2f(uBandSize, band.width, band.height);
      gl.uniform1f(uPad, pad * scale);
      gl.uniform1f(uScale, scale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    canvas.className = 'rail-rim';
    canvas.setAttribute('aria-hidden', 'true');
    rail.before(canvas);
    const refresh = () => { collect(); draw(); };
    addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true });
    addEventListener('resize', refresh);
    // A page that changes what it shows, as the store does when it filters, sends pagechange so the rim records the new page.
    addEventListener('pagechange', refresh);
    document.fonts.ready.then(refresh);
    refresh();
    // The rail changes size when the search opens, and its tint fades in over 0.3 s once the page scrolls.
    new ResizeObserver(draw).observe(rail);
    rail.addEventListener('transitionend', draw);
  }
}
