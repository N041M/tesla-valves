// Draws the hero film with WebGL and bends it at the rim of each glass element over the film.
// Only Chromium runs SVG filters in backdrop-filter, so drawing the bend here lets other browsers show it too.
// Without WebGL, or when the first frame fails to draw, the <video> stays in view.
{
  const hero = document.querySelector('.hero');
  const video = hero.querySelector('.hero-video');
  const glass = [document.querySelector('.top-rail'), hero.querySelector('.hero-search')];
  const canvas = document.createElement('canvas');

  // The film plays unless the visitor asked for reduced motion, and then the poster stays as a still frame.
  const refused = matchMedia('(prefers-reduced-motion: reduce)').matches ? Promise.resolve(false) : video.play().then(() => false, () => true);
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });

  const vertexSource = `
    attribute vec2 a_corner;
    uniform vec2 u_size;
    varying vec2 v_pixel;
    void main() {
      v_pixel = vec2(a_corner.x * 0.5 + 0.5, 0.5 - a_corner.y * 0.5) * u_size;
      gl_Position = vec4(a_corner, 0.0, 1.0);
    }`;

  // Each glass element is a rounded box. Within its rim the picture is frosted and pulled inwards, and red, green and blue are pulled by slightly different amounts so they split at the edge.
  const fragmentSource = `
    precision highp float;
    uniform sampler2D u_film;
    uniform vec2 u_size;
    uniform vec2 u_cover;
    uniform float u_scale;
    uniform vec4 u_box[2];
    uniform float u_radius[2];
    varying vec2 v_pixel;

    vec3 film(vec2 p) {
      vec3 c = texture2D(u_film, (p / u_size - 0.5) * u_cover + 0.5).rgb * 0.5;
      return clamp((c - 0.5) * 1.15 + 0.5, 0.0, 1.0);
    }

    vec3 frosted(vec2 p, float amount) {
      vec3 sum = film(p);
      float r = 5.0 * u_scale;
      for (int k = 0; k < 8; k++) {
        float a = float(k) * 0.785398;
        vec2 d = vec2(cos(a), sin(a));
        sum += film(p + d * r) + film(p + d * r * 2.0) * 0.5;
      }
      return mix(film(p), sum / 13.0, amount);
    }

    void main() {
      vec2 p = v_pixel;
      for (int i = 0; i < 2; i++) {
        vec2 centre = u_box[i].xy;
        vec2 halfSize = u_box[i].zw;
        float rad = u_radius[i];
        vec2 q = abs(p - centre) - (halfSize - rad);
        float inside = -(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad);
        if (halfSize.x <= 0.0 || inside < 0.0) continue;
        float rim = clamp(rad * 0.95, 8.0 * u_scale, 30.0 * u_scale);
        if (inside >= rim) break;
        vec2 n = (q.x > 0.0 && q.y > 0.0) ? normalize(q) : (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
        n *= sign(p - centre + 0.0001);
        float m = pow(1.0 - inside / rim, 2.0);
        vec2 pull = -n * m * rim * 1.2;
        float frost = min(1.0, m * 2.0);
        gl_FragColor = vec4(
          frosted(p + pull, frost).r,
          frosted(p + pull * 1.08, frost).g,
          frosted(p + pull * 1.16, frost).b,
          1.0);
        return;
      }
      gl_FragColor = vec4(film(p), 1.0);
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

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  }

  const vertex = gl && compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = gl && compile(gl.FRAGMENT_SHADER, fragmentSource);

  const program = vertex && fragment && gl.createProgram();
  if (program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }

  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'a_corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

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

    function draw(ms) {
      if (film) source = film(ms) ?? source;
      else if (video.readyState >= 2) source = video;
      if (!source) return;
      const w = hero.clientWidth, h = hero.clientHeight;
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

      const heroBox = hero.getBoundingClientRect();
      const boxes = [], radii = [];
      for (const el of glass) {
        const b = el.getBoundingClientRect();
        const over = b.width && b.bottom > heroBox.top && b.top < heroBox.bottom;
        boxes.push(...(over ? [(b.left - heroBox.left + b.width / 2) * scale, (b.top - heroBox.top + b.height / 2) * scale, b.width / 2 * scale, b.height / 2 * scale] : [0, 0, 0, 0]));
        radii.push(Math.min(b.width, b.height) / 2 * scale);
      }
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
