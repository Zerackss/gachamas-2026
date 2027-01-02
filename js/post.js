/* Better looking light: soft contact shadows, a glow around bright things, and film-like colour.
   The scene is drawn to a picture first, and these steps are added on the way to the screen. */
(function () {
  const T = THREE;
  const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const pass = (uniforms, fragmentShader, extra) => new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: "varying vec2 vUv;\n" + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const u = value => ({ value });

  // Returns null when the browser cannot do it. Then the room is simply drawn the plain way.
  window.buildPost = function (renderer, scene, camera) {
    if (!renderer.extensions.has("EXT_color_buffer_float") && !renderer.extensions.has("EXT_color_buffer_half_float")) return null;
    const LEVELS = 5, size = new T.Vector2(), flat = new T.Scene(), eye = new T.Camera();
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; flat.add(quad);
    const colour = { type: T.HalfFloatType, depthBuffer: false };
    const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4) });
    const ao = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { depthBuffer: false }));
    const glow = Array.from({ length: LEVELS }, () => new T.WebGLRenderTarget(4, 4, colour));

    // Contact shadows: look around each point and see how much of its surroundings stands in the way.
    const shade = pass({ depth: u(main.depthTexture), proj: u(new T.Matrix4()), back: u(new T.Matrix4()), px: u(new T.Vector2()) }, `
      uniform sampler2D depth; uniform mat4 proj, back; uniform vec2 px;
      vec3 at(vec2 p) { p = (floor(p / px) + 0.5) * px; vec4 v = back * vec4(vec3(p, texture2D(depth, p).r) * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
      void main() {
        vec2 me = vUv + px * 0.5;                          // the middle of a pixel. On the line between two, rounding would leave stripes
        if (texture2D(depth, me).r > 0.99999) { gl_FragColor = vec4(1.0); return; }
        vec3 p = at(me), r = at(me + vec2(px.x, 0.0)) - p, l = p - at(me - vec2(px.x, 0.0)), t = at(me + vec2(0.0, px.y)) - p, b = p - at(me - vec2(0.0, px.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
        const float R = 0.55; const int N = 14;
        vec2 reach = min(vec2(0.22), R * 0.5 * vec2(proj[0][0], proj[1][1]) / -p.z), c = floor(gl_FragCoord.xy);
        float turn = mod(c.x + c.y * 2.0, 4.0) * 0.25 + mod(floor(c.y * 0.5) + c.x * 2.0, 4.0) * 0.0625, sum = 0.0;
        for (int i = 0; i < N; i++) {
          float k = (float(i) + 0.5) / float(N), a = (float(i) * 2.39996) + turn * 6.28318;
          vec3 v = at(me + vec2(cos(a), sin(a)) * reach * sqrt(k)) - p; float d = length(v);
          sum += max(0.0, dot(n, v) / (d + 0.02) - 0.12) * (1.0 - smoothstep(R * 0.4, R * 1.3, d));
        }
        gl_FragColor = vec4(vec3(clamp(1.0 - sum / float(N) * 2.1, 0.0, 1.0)), 1.0);
      }`);
    const smooth = pass({ src: u(ao[0].texture), depth: u(main.depthTexture), px: u(new T.Vector2()), near: u(0.05), far: u(80) }, `
      uniform sampler2D src, depth; uniform vec2 px; uniform float near, far;
      float z(vec2 p) { float d = texture2D(depth, p + px * 0.25).r; return near * far / (far - d * (far - near)); }
      void main() {
        float here = z(vUv), sum = 0.0, all = 0.0;
        for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
          vec2 p = vUv + (vec2(float(x), float(y)) + 0.5) * px; float w = max(0.001, 1.0 - abs(z(p) - here) * 6.0 / here);
          sum += texture2D(src, p).r * w; all += w;
        }
        gl_FragColor = vec4(vec3(sum / all), 1.0);
      }`);
    // Glow: keep what is brighter than white, then shrink and grow it a few times.
    const TAPS = "vec3 four(sampler2D s, vec2 p, vec2 o) { return (texture2D(s, p + o).rgb + texture2D(s, p - o).rgb + texture2D(s, p + vec2(o.x, -o.y)).rgb + texture2D(s, p + vec2(-o.x, o.y)).rgb) * 0.25; }\n";
    const pick = pass({ src: u(main.texture), px: u(new T.Vector2()) }, TAPS + `uniform sampler2D src; uniform vec2 px;
      void main() { vec3 c = min(four(src, vUv, px * 0.5), vec3(6.0)); float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.1, 1.8, m), 1.0); }`);
    const shrink = pass({ src: u(null), px: u(new T.Vector2()) }, TAPS + "uniform sampler2D src; uniform vec2 px; void main() { gl_FragColor = vec4(four(src, vUv, px) * 0.6 + four(src, vUv, px * 0.5) * 0.4, 1.0); }");
    const grow = pass({ src: u(null), px: u(new T.Vector2()) }, TAPS + "uniform sampler2D src; uniform vec2 px; void main() { gl_FragColor = vec4(four(src, vUv, px) * 0.5 + four(src, vUv, px * 0.5) * 0.3 + texture2D(src, vUv).rgb * 0.2, 1.0); }",
      { blending: T.AdditiveBlending, transparent: true });
    const finish = pass({ src: u(main.texture), ao: u(ao[1].texture), glow: u(glow[0].texture) }, `uniform sampler2D src, ao, glow;
      void main() {
        vec3 c = texture2D(src, vUv).rgb * mix(1.0, texture2D(ao, vUv).r, 0.9) + texture2D(glow, vUv).rgb * 0.3;
        vec2 e = vUv - 0.5; c *= 1.0 - dot(e, e) * 0.42;
        gl_FragColor = vec4(c, 1.0);
        float top = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));       // bends only the highlights, so everything else keeps its colour
        if (top > 0.7) { float s = 1.0 - 0.09 / (top - 0.4); gl_FragColor.rgb = mix(gl_FragColor.rgb * s / top, vec3(s), 1.0 - 1.0 / (0.12 * (top - s) + 1.0)); }
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;   // hides bands in dark gradients
      }`);

    const run = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(flat, eye); };
    let w = 0, h = 0;
    function resize() {
      renderer.getDrawingBufferSize(size); if (size.x === w && size.y === h) return;
      w = size.x; h = size.y; main.setSize(w, h);
      const half = n => [Math.max(2, w >> n), Math.max(2, h >> n)];
      ao.forEach(t => t.setSize(...half(1))); glow.forEach((t, i) => t.setSize(...half(i + 1)));
      shade.uniforms.px.value.set(1 / w, 1 / h); pick.uniforms.px.value.set(1 / w, 1 / h); smooth.uniforms.px.value.set(2 / w, 2 / h);
    }
    return {
      target: main,                                      // what the room is drawn to
      render() {
        resize();
        const auto = renderer.autoClear; renderer.setRenderTarget(main); renderer.render(scene, camera);
        shade.uniforms.proj.value.copy(camera.projectionMatrix); shade.uniforms.back.value.copy(camera.projectionMatrixInverse);
        run(shade, ao[0]); run(smooth, ao[1]); run(pick, glow[0]);
        for (let i = 1; i < LEVELS; i++) { shrink.uniforms.src.value = glow[i - 1].texture; shrink.uniforms.px.value.set(1 / glow[i - 1].width, 1 / glow[i - 1].height); run(shrink, glow[i]); }
        renderer.autoClear = false;
        for (let i = LEVELS - 1; i > 0; i--) { grow.uniforms.src.value = glow[i].texture; grow.uniforms.px.value.set(1 / glow[i].width, 1 / glow[i].height); run(grow, glow[i - 1]); }
        renderer.autoClear = auto; run(finish, null);
      },
      dispose() { [main, ...ao, ...glow].forEach(t => t.dispose()); main.depthTexture.dispose(); },
    };
  };
})();
