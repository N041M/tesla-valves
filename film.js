// Draws the hero film with WebGL and bends it at the rim of each glass element over the film.
// Only Chromium runs SVG filters in backdrop-filter, so drawing the bend here lets other browsers show it too.
// Without WebGL, or when the first frame fails to draw, the <video> stays in view.
{
  const hero = document.querySelector('.hero');
  const video = hero.querySelector('.hero-video');
  const glass = [document.querySelector('.top-rail'), hero.querySelector('.hero-search')];
  const canvas = document.createElement('canvas');

  // The pause button stops the film and the grain, and the visitor's choice is kept on the device. With no choice kept, the film is paused for visitors who asked for reduced motion, and the poster stays as a still frame.
  const toggle = hero.querySelector('.film-toggle');
  const label = toggle.querySelector('.label');
  function show(still) {
    hero.classList.toggle('still', still);
    label.textContent = still ? 'Play film' : 'Pause film';
  }
  // The browser refuses storage when site data is blocked. The choice then lasts until the page is left, as the cart's does.
  let kept = null;
  try { kept = localStorage.getItem('tesla-valves-film'); } catch { /* See the comment above. */ }
  show(kept ? kept === 'paused' : matchMedia('(prefers-reduced-motion: reduce)').matches);
  toggle.addEventListener('click', () => {
    const still = !hero.classList.contains('still');
    show(still);
    if (still) video.pause();
    else video.play();
    try { localStorage.setItem('tesla-valves-film', still ? 'paused' : 'playing'); } catch { /* See the comment on kept. */ }
  });

  // A play that the pause button cuts short ends in AbortError, which is not a refusal.
  const refused = hero.classList.contains('still') ? Promise.resolve(false) : video.play().then(() => false, (e) => e.name !== 'AbortError');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });

  // Over the film, the rim also frosts the picture nearest the edge.
  const pictureSource = `
    uniform sampler2D u_film;
    uniform vec2 u_cover;
    vec4 picture(vec2 p) {
      vec3 c = texture2D(u_film, (p / u_size - 0.5) * u_cover + 0.5).rgb * 0.5;
      return vec4(clamp((c - 0.5) * 1.15 + 0.5, 0.0, 1.0), 1.0);
    }`;

  const mainSource = `
    uniform vec4 u_box[2];
    uniform float u_radius[2];
    void main() {
      vec2 p = v_pixel;
      for (int i = 0; i < 2; i++) {
        float inside = rimDepth(p, u_box[i].xy, u_box[i].zw, u_radius[i]);
        if (u_box[i].z <= 0.0 || inside < 0.0) continue;
        if (inside >= rimWidth(u_radius[i])) break;
        gl_FragColor = bent(p, u_box[i].xy, u_box[i].zw, u_radius[i], inside, 1.0);
        return;
      }
      gl_FragColor = picture(p);
    }`;

  // Safari refuses to autoplay video in Low Power Mode, even muted. There the film is read from the MP4 and decoded with WebCodecs, which that refusal does not cover.
  // Returns a function that moves the film on by a number of milliseconds and gives the frame to show.
  async function decodedFilm(url) {
    const data = new DataView(await (await fetch(url)).arrayBuffer());
    const u32 = (p) => data.getUint32(p);

    // Returns the offset just past the header of the box at the end of the path.
    function find(path, start = 0, end = data.byteLength) {
      const [type, ...rest] = path;
      for (let p = start; p < end; p += u32(p)) {
        if (String.fromCharCode(...new Uint8Array(data.buffer, p + 4, 4)) !== type) continue;
        return rest.length ? find(rest, p + 8, p + u32(p)) : p + 8;
      }
    }
    const table = (type) => find(['moov', 'trak', 'mdia', 'minf', 'stbl', type]);
    const timescale = u32(find(['moov', 'trak', 'mdia', 'mdhd']) + 12);

    const stsz = table('stsz');
    const samples = Array.from({ length: u32(stsz + 8) }, (_, i) => ({ size: u32(stsz + 4) || u32(stsz + 12 + i * 4) }));

    // Samples sit in chunks. Each stsc entry gives the samples per chunk from its first chunk on.
    const stsc = table('stsc'), stco = table('stco');
    for (let c = 0, e = 0, i = 0; c < u32(stco + 4); c++) {
      if (e + 1 < u32(stsc + 4) && u32(stsc + 8 + (e + 1) * 12) === c + 1) e++;
      let offset = u32(stco + 8 + c * 4);
      for (let k = u32(stsc + 12 + e * 12); k > 0; k--, i++) {
        samples[i].offset = offset;
        offset += samples[i].size;
      }
    }

    // The film has B-frames, so samples come in decoding order and ctts gives each one's shift to its showing time.
    const stts = table('stts'), ctts = table('ctts'), stss = table('stss');
    let end = 0;
    for (let e = 0, i = 0; e < u32(stts + 4); e++) {
      for (let k = u32(stts + 8 + e * 8); k > 0; k--, i++) {
        samples[i].time = end;
        end += u32(stts + 12 + e * 8);
      }
    }
    for (let e = 0, i = 0; e < u32(ctts + 4); e++) {
      for (let k = u32(ctts + 8 + e * 8); k > 0; k--, i++) samples[i].time += data.getInt32(ctts + 12 + e * 8);
    }
    for (let e = 0; e < u32(stss + 4); e++) samples[u32(stss + 8 + e * 4) - 1].key = true;
    const first = Math.min(...samples.map((s) => s.time));
    const micro = (t) => Math.round(t / timescale * 1e6);
    const length = micro(end);

    // The avc1 entry has 78 bytes of fields before its avcC box.
    const entry = table('stsd') + 8;
    const avcC = find(['avcC'], entry + 86, entry + u32(entry));
    const description = new Uint8Array(data.buffer, avcC, u32(avcC - 8) - 8);
    const codec = 'avc1.' + [...description.subarray(1, 4)].map((b) => b.toString(16).padStart(2, '0')).join('');

    // A decoding error stops the film on the frame it shows.
    const frames = [];
    const decoder = new VideoDecoder({ output: (frame) => frames.push(frame), error: () => {} });
    decoder.configure({ codec, description });

    let next = 0, loop = 0, flushing = false, clock = 0;
    function feed() {
      while (!flushing && frames.length + decoder.decodeQueueSize < 8) {
        if (next === samples.length) {
          // The decoder holds back the last frames until it is flushed. The film then starts again from its first sample, a key frame.
          flushing = true;
          decoder.flush().then(() => { next = 0; loop++; flushing = false; });
          return;
        }
        const s = samples[next++];
        decoder.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: loop * length + micro(s.time - first), data: new Uint8Array(data.buffer, s.offset, s.size) }));
      }
    }

    return (ms) => {
      feed();
      clock += Math.min(ms, 100) * 1000;
      while (frames.length > 1 && frames[1].timestamp <= clock) frames.shift().close();
      return frames[0];
    };
  }

  const program = gl && lensProgram(gl, pictureSource, mainSource);
  if (program) {
    const at = (name) => gl.getUniformLocation(program, name);
    const uSize = at('u_size'), uCover = at('u_cover'), uScale = at('u_scale'), uBox = at('u_box'), uRadius = at('u_radius');

    // The poster stands in until the video has a frame, and stays when the film does not play.
    const poster = new Image();
    poster.src = video.poster;
    let source = null;
    poster.onload = () => { source ??= poster; };

    // The film is 640 × 480, so drawing above 1.5 device pixels per CSS pixel adds nothing but cost.
    const scale = Math.min(devicePixelRatio, 1.5);

    let film = null;
    refused.then((no) => no && 'VideoDecoder' in window && decodedFilm(video.currentSrc).then((f) => (film = f)));

    // The film runs at 30 frames a second, slower than most screens refresh. A video frame is drawn only once, unless the glass over it moves. Browsers without requestVideoFrameCallback do not say when a new frame arrives, so there every screen refresh counts as a new frame.
    let newFrame = true;
    if ('requestVideoFrameCallback' in video) {
      const onFrame = () => {
        newFrame = true;
        video.requestVideoFrameCallback(onFrame);
      };
      video.requestVideoFrameCallback(onFrame);
    }
    let drawn = '';

    function draw(ms) {
      const previous = source;
      if (film) source = film(hero.classList.contains('still') ? 0 : ms) ?? source;
      else if (video.readyState >= 2) source = video;
      if (!source) return;
      const w = hero.clientWidth, h = hero.clientHeight;

      const heroBox = hero.getBoundingClientRect();
      const boxes = [], radii = [];
      for (const el of glass) {
        const b = el.getBoundingClientRect();
        const over = b.width && b.bottom > heroBox.top && b.top < heroBox.bottom;
        boxes.push(...(over ? [(b.left - heroBox.left + b.width / 2) * scale, (b.top - heroBox.top + b.height / 2) * scale, b.width / 2 * scale, b.height / 2 * scale] : [0, 0, 0, 0]));
        radii.push(Math.min(b.width, b.height) / 2 * scale);
      }
      const layout = [w, h, ...boxes].join();
      if (source === previous && layout === drawn && !(source === video && newFrame)) return;
      drawn = layout;
      if (source === video) newFrame = !('requestVideoFrameCallback' in video);

      if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      const tw = source.displayWidth || source.videoWidth || source.naturalWidth;
      const th = source.displayHeight || source.videoHeight || source.naturalHeight;
      const cover = Math.max(w / tw, h / th);
      gl.uniform2f(uSize, canvas.width, canvas.height);
      gl.uniform2f(uCover, w / (tw * cover), h / (th * cover));
      gl.uniform1f(uScale, scale);
      gl.uniform4fv(uBox, boxes);
      gl.uniform1fv(uRadius, radii);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // The canvas covers the video only once it has drawn a frame without an error.
      if (!canvas.isConnected && gl.getError() === gl.NO_ERROR) video.after(canvas);
    }

    let inView = false, last;
    function frame(now) {
      if (!inView) return;
      draw(now - (last ?? now));
      last = now;
      requestAnimationFrame(frame);
    }

    canvas.className = 'hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    new IntersectionObserver(([entry]) => {
      const start = !inView && entry.isIntersecting;
      inView = entry.isIntersecting;
      if (start) frame(performance.now());
    }).observe(hero);
  }
}
