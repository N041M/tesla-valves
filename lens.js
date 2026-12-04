// The glass lens. film.js bends the hero film with it and rail-rim.js bends the page under the rail.

// Builds a WebGL program that draws over the whole canvas from one texture. pictureSource is GLSL that declares its uniforms and defines vec4 picture(vec2 p), the colour at canvas pixel p. mainSource is GLSL for main(), which can call rimDepth(), rimWidth(), rimPull() and bent().
// Returns the program, in use and with its texture bound, or null when the shaders do not compile or link.
function lensProgram(gl, pictureSource, mainSource) {
  const vertexSource = `
    attribute vec2 a_corner;
    uniform vec2 u_size;
    varying vec2 v_pixel;
    void main() {
      v_pixel = vec2(a_corner.x * 0.5 + 0.5, 0.5 - a_corner.y * 0.5) * u_size;
      gl_Position = vec4(a_corner, 0.0, 1.0);
    }`;

  // Each glass element is a rounded box. Within its rim the picture is pulled inwards, and red, green and blue are pulled by different amounts so they split at the edge. The split is wide enough to survive the rail's 14 px blur.
  const fragmentSource = `
    precision highp float;
    uniform vec2 u_size;
    uniform float u_scale;
    varying vec2 v_pixel;
    ${pictureSource}

    vec4 frosted(vec2 p, float amount) {
      vec4 sum = picture(p);
      float r = 5.0 * u_scale;
      for (int k = 0; k < 8; k++) {
        float a = float(k) * 0.785398;
        vec2 d = vec2(cos(a), sin(a));
        sum += picture(p + d * r) + picture(p + d * r * 2.0) * 0.5;
      }
      return mix(picture(p), sum / 13.0, amount);
    }

    // Gives how far p lies inside the box's edge. It is negative outside the box.
    float rimDepth(vec2 p, vec2 centre, vec2 halfSize, float rad) {
      vec2 q = abs(p - centre) - (halfSize - rad);
      return -(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad);
    }

    float rimWidth(float rad) {
      return clamp(rad * 0.95, 8.0 * u_scale, 30.0 * u_scale);
    }

    // Gives how far the picture at p, inside the rim, is pulled inwards. It is the pull of red.
    vec2 rimPull(vec2 p, vec2 centre, vec2 halfSize, float rad, float inside) {
      vec2 q = abs(p - centre) - (halfSize - rad);
      vec2 n = (q.x > 0.0 && q.y > 0.0) ? normalize(q) : (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
      n *= sign(p - centre + 0.0001);
      float rim = rimWidth(rad);
      return -n * pow(1.0 - inside / rim, 2.0) * rim * 1.2;
    }

    // Gives the picture at p, which lies inside the rim. frost sets how much the picture nearest the edge is frosted, from 0 to 1.
    vec4 bent(vec2 p, vec2 centre, vec2 halfSize, float rad, float inside, float frost) {
      vec2 pull = rimPull(p, centre, halfSize, rad, inside);
      float m = pow(1.0 - inside / rimWidth(rad), 2.0);
      float f = min(1.0, m * 2.0) * frost;
      vec4 r = frosted(p + pull, f), g = frosted(p + pull * 1.2, f), b = frosted(p + pull * 1.4, f);
      return vec4(r.r, g.g, b.b, (r.a + g.a + b.a) / 3.0);
    }

    ${mainSource}`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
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
  return program;
}
