/* ===== renderer: flat colours + depth at low resolution, then all lighting painted on in 2D ===== */
const R = {};
R.init = function (canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is needed');
  R.gl = gl; R.canvas = canvas;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n')); return s; };
  /* The racing game never has lamps, headlight beams, sprite people, blooms, rain, snow, storms or lightning, so the pixel programs are compiled
     with those switched off for good: the graphics chip's compiler then drops all the code for them. The picture is the same; each pixel does less. */
  const slim = (fs) => typeof RACE !== 'undefined' && RACE.slim ? fs.replace(/uniform (int|float) (uNHL|uNL|uNS|uNB|uRim|uBeamGlow|uFlash|uStorm|uStWet|uGlassRain|uBeads|uSnow);/g, (m, t, n) => 'const ' + t + ' ' + n + ' = ' + (t === 'float' ? '0.' : '0') + ';') : fs;
  R.prog = (vs, fs) => { fs = slim(fs); const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nprecision highp float;\n' + vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + fs));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i), nm = u.name.replace(/\[0\]$/, ''); U[nm] = gl.getUniformLocation(p, u.name); } return { p, U }; };
  /* every mesh: position (3 floats), colour + material (4 bytes), texture coordinate (2 floats) */
  R.mesh = (pos, col, uv, idx, inst) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (data, loc, size, type, norm, div) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc);
      if (type === gl.FLOAT || norm) gl.vertexAttribPointer(loc, size, type, norm, 0, 0); else gl.vertexAttribIPointer(loc, size, type, 0, 0); if (div) gl.vertexAttribDivisor(loc, 1); return b; };
    const positionBuffer = buf(pos, 0, 3, gl.FLOAT); buf(col, 1, 4, gl.UNSIGNED_BYTE, true); buf(uv || new Float32Array(pos.length / 3 * 2).fill(.999), 2, 2, gl.FLOAT);
    const m = { vao, positionBuffer, n: idx.length, it: idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, inst: 0 };
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    if (inst) { m.ib1 = buf(inst.a, 3, 4, gl.FLOAT, false, 1); m.ib2 = buf(inst.b, 4, 4, gl.FLOAT, false, 1); m.inst = inst.a.length / 4; }
    gl.bindVertexArray(null); return m; };
  R.setInst = (m, a, b) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.ib1); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, m.ib2); gl.bufferData(gl.ARRAY_BUFFER, b, gl.DYNAMIC_DRAW); m.inst = a.length / 4; };
  R.tex = (w, h, ifmt, fmt, type, filter, data) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); R.W = 0; R.H = 0;
  R.quad = gl.createVertexArray();
  const common = `
    uniform mat4 uVP; uniform vec3 uCam; uniform float uTime;
    out vec4 vCol; out vec2 vUV; out vec3 vW; out vec3 vO; flat out float vMat;`;
  /* objects with a model matrix */
  R.pObj = R.prog(common + `
    layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec2 aUV; uniform mat4 uM;
    void main(){ vec4 w = uM * vec4(aP,1.); vW = w.xyz; vO = aP; vCol = aC; vMat = aC.a; vUV = aUV; gl_Position = uVP * w; }`, OBJ_FS);
  /* instanced objects: position + scale, rotation (yaw, lean) */
  R.pInst = R.prog(common + `
    layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec2 aUV; layout(location=3) in vec4 iA; layout(location=4) in vec4 iB;
    void main(){ float c = cos(iB.x), s = sin(iB.x); vec3 p = aP * iA.w; p = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z);
      p.xz += p.y * iB.yz;                       /* a lean */
      float sway = sin(uTime*.7 + iA.x*.3 + iA.z*.2) * .015 * max(0., p.y - 1.5); p.x += sway; /* the branches move a little in the wind */
      vec3 w = p + iA.xyz; vW = w; vO = aP; vCol = aC; vMat = aC.a; vUV = aUV; gl_Position = uVP * vec4(w,1.); }`, OBJ_FS);
  /* the ground: colour worked out per pixel from the ground fields */
  R.pGround = R.prog(common + `
    layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec2 aUV;
    void main(){ vW = aP; vO = aP; vCol = aC; vUV = aUV; gl_Position = uVP * vec4(aP,1.); }`, GROUND_FS);
  /* the post pass: the 2D lighting */
  R.pPost = R.prog(`out vec2 vUV; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUV = p; gl_Position = vec4(p*2.-1.,0.,1.); }`, POST_FS);
  /* rain, dust, mud, splashes */
  /* a fake lens blur: things nearer the camera than what you're looking at go soft, more the nearer they are */
  R.pVPix = R.prog(`out vec2 vUV; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUV = p; gl_Position = vec4(p*2.-1.,0.,1.); }`,
    `in vec2 vUV; out vec4 o; uniform sampler2D uL; uniform sampler2D uA; uniform sampler2D uD; uniform float uT; uniform float uPW; uniform float uNear; uniform float uFar; uniform sampler2D uA2; uniform int uHasF;
    float mt(ivec2 q){ float m = floor(texelFetch(uA, q, 0).a * 255. + .5); if (m > 99.) m -= 100.; return m; }
    bool veh(ivec2 q){ if (uHasF == 1 && texelFetch(uA2, q, 0).a > .5 / 255.) return false; float m = mt(q); return m == 66. || m == 68. || m == 76. || m == 77.; }   /* a see-through person in front of a car isn't chunked with it */
    int bsz(ivec2 q){ float z = texelFetch(uD, q, 0).r * 2. - 1., d = 2. * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); return int(clamp(floor(uT / (d * uPW) + .5), 1., 24.)); }   /* how many screen pixels one car pixel covers at this distance */
    void main(){ ivec2 p = ivec2(gl_FragCoord.xy), sz = textureSize(uL, 0); if (!veh(p)) { int N = bsz(p); ivec2 b = (p / N) * N, c = min(b + N / 2, sz - 1); o = texelFetch(uL, (veh(c) && bsz(c) == N) ? c : p, 0); return; }
      int N = bsz(p); if (N < 2) { o = texelFetch(uL, p, 0); return; } ivec2 b = (p / N) * N, c = min(b + N / 2, sz - 1);
      if (veh(c)) { o = texelFetch(uL, c, 0); return; }
      for (int k = 0; k < 4; k++) { ivec2 s = min(b + ivec2(k & 1, k >> 1) * (N - 1), sz - 1); if (veh(s)) { o = texelFetch(uL, s, 0); return; } }
      o = texelFetch(uL, p, 0); }`);
  R.pFadeC = R.prog(`out vec2 vUV; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUV = p; gl_Position = vec4(p*2.-1.,0.,1.); }`,
    `in vec2 vUV; out vec4 o; uniform sampler2D uL3; uniform sampler2D uA2; uniform sampler2D uD2; uniform sampler2D uD; uniform vec4 uBox[8]; uniform float uF[8]; uniform int uNF;
    void main(){ ivec2 p = ivec2(gl_FragCoord.xy); if (texelFetch(uA2, p, 0).a < .5 / 255.) discard; if (texelFetch(uD2, p, 0).r > texelFetch(uD, p, 0).r) discard;
      float f = 0.; for (int i = 0; i < 8; i++) { if (i >= uNF) break; vec4 b = uBox[i]; if (vUV.x >= b.x && vUV.x <= b.z && vUV.y >= b.y && vUV.y <= b.w) f = max(f, uF[i]); }
      o = vec4(texelFetch(uL3, p, 0).rgb, 1. - f); }`);
  R.pDof = R.prog(`out vec2 vUV; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUV = p; gl_Position = vec4(p*2.-1.,0.,1.); }`,
    `in vec2 vUV; out vec4 o; uniform sampler2D uL; uniform sampler2D uD; uniform vec2 uRes; uniform float uNear; uniform float uFar; uniform float uFocus; uniform float uAmt; uniform int uTaps;
    float lin(float d){ float z = d*2.-1.; return 2.*uNear*uFar/(uFar+uNear - z*(uFar-uNear)); }
    /* how out of focus a pixel is: nearer than the subject or farther than it; the sharp zone gets thinner as you zoom in */
    uniform float uDep;
    float coc(vec2 q){ float d = texture(uD, q).r; float L = d >= 1. ? uFar : lin(d), dz = L - uFocus, z = uFocus * uDep;
      float n = clamp((-dz - z * .5) / (uFocus * .7), 0., 1.), fr = clamp((dz - z) / (uFocus * 1.6 + 2.), 0., 1.); return max(n, fr); }
    void main(){ float c = coc(vUV), r = c * c * uAmt * 9.; vec4 base = texture(uL, vUV); if (r < .6) { o = base; return; }
      vec3 s = vec3(0.); float w = 0.;
      for (int i = 0; i < 40; i++){ if (i >= uTaps) break; float a = float(i) * 2.39996, rr = sqrt((float(i) + .5) / float(uTaps)) * r; vec2 q = vUV + vec2(cos(a), sin(a)) * rr / uRes;
        float wq = .2 + coc(q); s += texture(uL, q).rgb * wq; w += wq; }
      o = vec4(s / w, 1.); }`);
  R.pMblur = R.prog(`out vec2 vUV; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUV = p; gl_Position = vec4(p*2.-1.,0.,1.); }`,
    `in vec2 vUV; out vec4 o; uniform sampler2D uL; uniform sampler2D uD; uniform mat4 uIVP; uniform mat4 uPVP; uniform mat4 uCarInv; uniform mat4 uCarPrev; uniform vec3 uCarH; uniform float uAmt; uniform vec2 uRes;
    void main(){ float d = texture(uD, vUV).r; vec4 w = uIVP * vec4(vUV * 2. - 1., d * 2. - 1., 1.); w /= w.w;
      if (uCarH.x > 0.) { vec4 l = uCarInv * w; if (abs(l.x) < uCarH.x && l.y > -.2 && l.y < uCarH.y && abs(l.z) < uCarH.z) w = uCarPrev * l; }   /* the truck the camera rides with (or follows) moved too */
      vec4 pp = uPVP * w; if (pp.w <= 0.) { o = texture(uL, vUV); return; } vec2 vel = (vUV - (pp.xy / pp.w * .5 + .5)) * uAmt; float L = length(vel * uRes);
      if (L < .6) { o = texture(uL, vUV); return; } vel *= min(1., 28. / L); vec3 s = vec3(0.); for (int i = 0; i < 12; i++){ s += texture(uL, vUV - vel * (float(i) / 11. - .5)).rgb; } o = vec4(s / 12., 1.); }`);
  R.pRain = R.prog(`uniform mat4 uVP; uniform vec4 uRoof2; uniform float uRoofY2; uniform vec3 uCam; uniform float uTime; uniform vec3 uWind; uniform float uLen; uniform float uBox; uniform vec4 uRoof; uniform float uRoofY;
    out float vB; ` + LIGHT_GLSL + `
    void main(){ int id = gl_VertexID >> 1, end = gl_VertexID & 1;
      uint u = uint(id) * 747796405u + 2891336453u; uint s1 = ((u >> ((u >> 28u) + 4u)) ^ u) * 277803737u; s1 = (s1 >> 22u) ^ s1;
      uint s2 = s1 * 1664525u + 1013904223u, s3 = s2 * 1664525u + 1013904223u, s4 = s3 * 1664525u + 1013904223u;
      vec4 h = vec4(float(s1 & 65535u), float(s2 & 65535u), float(s3 & 65535u), float(s4 & 65535u)) / 65535.;
      /* every drop falls on its own clock, so the rain is even everywhere, never in sheets */
      float fall = 13. + h.w * 3.;
      vec3 p = h.xyz * uBox; p.y -= uTime * fall; p.xz += uWind.xz * uTime;
      p = mod(p - uCam + uBox*.5, uBox) + uCam - uBox*.5;
      vec3 v = vec3(uWind.x, -fall, uWind.z) * uLen;
      if (end == 1) p -= v * .025;
      if ((p.x > uRoof.x && p.x < uRoof.z && p.z > uRoof.y && p.z < uRoof.w && p.y < uRoofY) || (p.x > uRoof2.x && p.x < uRoof2.z && p.z > uRoof2.y && p.z < uRoof2.w && p.y < uRoofY2)) { gl_Position = vec4(2., 2., 2., 1.); vB = 0.; return; }   /* no rain under a roof */
      float dc = length(p - uCam); vB = lightAt(p) * (1. - smoothstep(uBox*.25, uBox*.5, dc)) * smoothstep(1.5, 4., dc); vB += smoothstep(1.5, 4., dc) - 1.;
      gl_Position = uVP * vec4(p,1.); }`,
    `in float vB; out vec4 o; uniform float uRainLit; uniform float uRainBase; void main(){ o = vec4(vec3(.62,.7,.82) * (uRainBase + vB*uRainLit), 1.); }`);
  /* pixel rain: each drop a short streak snapped to the pixel grid, all falling at the wind's slant. Near drops are longer and brighter,
     far ones single dim pixels fading into the fog. Unlit they're a dim grey; under a lamp, a sign or a beam they take its colour. */
  R.pRainPx = R.prog(`uniform mat4 uVP; uniform vec4 uRoof2; uniform float uRoofY2; uniform vec3 uCam; uniform float uTime; uniform vec3 uWind; uniform float uBox; uniform vec4 uRoof; uniform float uRoofY; uniform vec2 uRes;
    out vec3 vC; ` + LIGHT_GLSL + `
    void main(){ int id = gl_VertexID >> 1, end = gl_VertexID & 1;
      uint u = uint(id) * 747796405u + 2891336453u; uint s1 = ((u >> ((u >> 28u) + 4u)) ^ u) * 277803737u; s1 = (s1 >> 22u) ^ s1;
      uint s2 = s1 * 1664525u + 1013904223u, s3 = s2 * 1664525u + 1013904223u, s4 = s3 * 1664525u + 1013904223u;
      vec4 h = vec4(float(s1 & 65535u), float(s2 & 65535u), float(s3 & 65535u), float(s4 & 65535u)) / 65535.;
      float fall = 12. + h.w * 4.; vec3 p = h.xyz * uBox; p.y -= uTime * fall; p.xz += uWind.xz * uTime;
      p = mod(p - uCam + uBox*.5, uBox) + uCam - uBox*.5;
      if ((p.x > uRoof.x && p.x < uRoof.z && p.z > uRoof.y && p.z < uRoof.w && p.y < uRoofY) || (p.x > uRoof2.x && p.x < uRoof2.z && p.z > uRoof2.y && p.z < uRoof2.w && p.y < uRoofY2)) { gl_Position = vec4(2., 2., 2., 1.); vC = vec3(0.); return; }
      float dc = length(p - uCam);
      vec4 q = uVP * vec4(p, 1.), q2 = uVP * vec4(p - vec3(uWind.x, -fall, uWind.z) * .02, 1.);
      if (q.w <= .05) { gl_Position = vec4(2., 2., 2., 1.); vC = vec3(0.); return; }
      vec2 a = (q.xy / q.w * .5 + .5) * uRes, d = (q2.xy / q2.w * .5 + .5) * uRes - a; float dl = length(d); d = dl > 1e-3 ? d / dl : vec2(0., -1.);
      float L = max(1., floor(clamp(34. / dc, 0., 4.)));                                       /* the streak's length in whole pixels: 0 far away (a dot) to 4 up close */
      vec2 sp = floor(a) + .5 + (end == 1 ? floor(d * L + .5) : vec2(0.));
      gl_Position = vec4((sp / uRes * 2. - 1.) * q.w, q.z, q.w);
      float near = 1. - smoothstep(4., uBox * .5, dc), lit = lightAt(p);
      vC = (vec3(.42, .45, .5) * (.35 + .65 * near) * .11 + (vec3(lit) * .45 + lampsC(p)) * .55 * (.4 + .6 * near)) * smoothstep(1.2, 3., dc); }`,
    `in vec3 vC; out vec4 o; uniform float uRainLit; uniform float uRainBase; void main(){ o = vec4(vC * vec3(uRainBase, uRainBase, uRainBase) + vC * (uRainLit - 1.) * .5, 1.); }`);
  /* splashes on the ground round you, and drips falling off the edges of awnings: single dim pixels, lit only when a light finds them */
  R.pDrip = R.prog(`uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; uniform float uGy; uniform int uNE; uniform vec4 uEdge[16]; uniform float uNS; uniform float uRain;
    out vec3 vC; ` + LIGHT_GLSL + `
    float hh(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
    void main(){ int id = gl_VertexID; vec3 p; float vis = 1.;
      if (float(id) < uNS) { float fi = float(id), T = .5 + hh(fi) * .6, ph = fract(uTime / T + hh(fi + 3.)), cyc = floor(uTime / T + hh(fi + 3.));
        p = vec3(uCam.x + (hh(fi + cyc * 7.1) - .5) * 18., uGy + .02 + ph * .12, uCam.z + (hh(fi + cyc * 3.3 + 1.) - .5) * 18.); vis = ph < .14 ? uRain : 0.; }
      else { int k = id - int(uNS), e = k % max(uNE, 1); float fi = float(k); vec4 E = uEdge[e]; float per = 1.1 + hh(fi) * 1.8, tt = fract(uTime / per + hh(fi + 9.)) * per;
        p = vec3(E.x, E.y - (tt < .45 ? 0. : 4.9 * (tt - .45) * (tt - .45)), mix(E.z, E.w, hh(fi + 2.))); if (p.y < uGy || e >= uNE) vis = 0.; }
      float dc = length(p - uCam), lit = lightAt(p);
      vC = vis * (vec3(.42, .45, .5) * .12 + (vec3(lit) * .45 + lampsC(p)) * .6) * smoothstep(1., 2.5, dc) * (1. - smoothstep(14., 22., dc));
      gl_PointSize = dc < 4. ? 2. : 1.; gl_Position = uVP * vec4(p, 1.); }`,
    `in vec3 vC; out vec4 o; void main(){ if (max(vC.r, max(vC.g, vC.b)) < .004) discard; o = vec4(vC, 1.); }`);
  R.pDust = R.prog(`uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; uniform float uBox; out float vB; ` + LIGHT_GLSL + `
    void main(){ int id = gl_VertexID; vec3 h = fract(sin(vec3(float(id)*91.17, float(id)*13.31, float(id)*47.73)) * 43758.5453);
      vec3 p = h * uBox + vec3(sin(uTime*.3+h.x*20.), sin(uTime*.2+h.y*30.)*.5, cos(uTime*.25+h.z*25.)) * .6;
      p = mod(p - uCam + uBox*.5, uBox) + uCam - uBox*.5;
      vB = lightAt(p) * (1. - smoothstep(uBox*.3, uBox*.5, length(p - uCam))); gl_PointSize = 1.; gl_Position = uVP * vec4(p,1.); }`,
    `in float vB; out vec4 o; uniform float uDust; void main(){ if (vB*uDust < .03) discard; o = vec4(vec3(1.,.95,.8) * vB * uDust, 1.); }`);
  /* fine dust: a haze of thousands of tiny specks, only seen where light falls through them; they shimmer and take the light's colour */
  /* fire in a burn barrel: flame tongues rising out of the coals (white-yellow at the root, orange, then deep red as they climb and die),
     swaying and leaning with the wind, and sparks shooting up higher, drifting and blinking out. Up to 8 barrels, 300 particles each, additive */
  R.pFire = R.prog(`uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; uniform float uPx; uniform vec4 uFire[8]; uniform int uNF; uniform vec3 uWind; out vec3 vC; out float vS;
    void main(){ int id = gl_VertexID, f = id / 300, k = id - f * 300; if (f >= uNF) { gl_Position = vec4(2., 2., 2., 1.); vC = vec3(0.); return; }
      vec3 h = fract(sin(vec3(float(k) * 12.9898 + float(f) * 7.1, float(k) * 78.233 + float(f) * 3.3, float(k) * 37.719)) * 43758.5453), b = uFire[f].xyz, p; float L, s;
      if (k < 230) { L = fract(uTime * (1.1 + h.x * .8) + h.y); float a = h.z * 6.2832, r0 = sqrt(h.x) * .21 * (1. - L * .75);
        p = b + vec3(cos(a) * r0, L * (.85 + h.z * .75) * (.8 + .4 * sin(uTime * 3. + h.x * 9.)), sin(a) * r0)
              + vec3(sin(uTime * 7. + h.y * 20.), 0., cos(uTime * 6. + h.x * 30.)) * .06 * L + uWind * L * L * .12;
        vec3 c = L < .15 ? mix(vec3(1., .97, .82), vec3(1., .8, .32), L / .15) : L < .5 ? mix(vec3(1., .8, .32), vec3(1., .45, .1), (L - .15) / .35) : mix(vec3(1., .45, .1), vec3(.9, .16, .03), (L - .5) / .5);
        float fl = .75 + .25 * sin(uTime * 23. + h.x * 40.);
        vC = c * (1. - smoothstep(.55, .95, L)) * fl * 1.5; s = (.2 + h.z * .1) * (1. - L * .55); }   /* each tongue burns bright then goes out, no dull smudge */
      else { L = fract(uTime * (.35 + h.x * .35) + h.y); p = b + vec3((h.z - .5) * .25, L * (1.4 + h.y * 1.6), (h.x - .5) * .25)
              + vec3(sin(L * 9. + h.x * 30.), 0., cos(L * 7. + h.z * 30.)) * .18 * L + uWind * L * .5;
        float bl = step(.35, fract(uTime * (5. + h.z * 9.) + h.x)); vC = vec3(1., .55, .15) * pow(1. - L, .8) * (.4 + .6 * bl) * 1.6; s = .025; }
      float d = length(p - uCam); vS = clamp(uPx * s / max(.3, d), 1., 18.); gl_PointSize = vS; gl_Position = uVP * vec4(p, 1.); }`,
    `in vec3 vC; in float vS; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1. || max(vC.r, max(vC.g, vC.b)) < .01) discard;
      o = vec4(vC * (vS < 2.5 ? 1. : pow(1. - r, 1.4)), 1.); }`);
  R.pDustF = R.prog(`uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; uniform float uBox; out vec3 vC; ` + LIGHT_GLSL + `
    void main(){ int id = gl_VertexID; vec3 h = fract(sin(vec3(float(id)*12.9898, float(id)*78.233, float(id)*37.719)) * 43758.5453);
      vec3 p = h * uBox + vec3(sin(uTime*.9+h.x*40.), sin(uTime*.6+h.y*50.)*.6 - uTime*.03, cos(uTime*.8+h.z*45.)) * .15;
      p = mod(p - uCam + uBox*.5, uBox) + uCam - uBox*.5;
      float L = lightAt(p); vec3 lc = lampsC(p); float tw = .45 + .55 * sin(uTime * (3. + h.x * 6.) + h.y * 60.);
      vC = (vec3(L) * .6 + lc) * tw * (1. - smoothstep(uBox*.3, uBox*.5, length(p - uCam))); gl_PointSize = 1.; gl_Position = uVP * vec4(p,1.); }`,
    `in vec3 vC; out vec4 o; uniform float uDust; void main(){ vec3 c = vC * uDust * .16; if (max(c.r, max(c.g, c.b)) < .008) discard; o = vec4(c, 1.); }`);
  /* motes: fewer, bigger soft flecks drifting slowly; out of the light you hardly see them, in a beam they glow */
  R.pMotes = R.prog(`uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; uniform float uBox; uniform float uPx; out vec3 vC; ` + LIGHT_GLSL + `
    void main(){ int id = gl_VertexID; vec3 h = fract(sin(vec3(float(id)*45.164, float(id)*94.673, float(id)*23.141)) * 43758.5453);
      vec3 p = h * uBox + vec3(sin(uTime*.12+h.x*20.)*1.2, sin(uTime*.09+h.y*30.)*.5 - uTime*.02, cos(uTime*.1+h.z*25.)*1.2);
      p = mod(p - uCam + uBox*.5, uBox) + uCam - uBox*.5; float d = length(p - uCam);
      float L = lightAt(p); vC = (vec3(L) * .8 + lampsC(p)) * (1. - smoothstep(uBox*.3, uBox*.5, d)) * smoothstep(.4, 1.5, d);
      gl_PointSize = clamp(uPx * (.03 + h.x * .03) / max(.5, d), 1., 7.); gl_Position = uVP * vec4(p,1.); }`,
    `in vec3 vC; out vec4 o; uniform float uDust; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; vec3 c = vC * uDust * .5 * (1. - r) * (1. - r); if (max(c.r, max(c.g, c.b)) < .006) discard; o = vec4(c, 1.); }`);
  R.pPart = R.prog(`layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; out vec3 vC; ` + LIGHT_GLSL + `
    void main(){ float L = lightAt(aP); vC = abs(aC.a - 200./255.) < .003 ? aC.rgb * 1.6 : aC.rgb * (uAmb + L*1.6) + aC.a * vec3(.6,.65,.75) * L; gl_PointSize = 1.; gl_Position = uVP * vec4(aP,1.); }`,
    `in vec3 vC; out vec4 o; void main(){ o = vec4(vC,1.); }`);
  /* shadow pass: depth only, from the sun or moon */
  R.pDepth = R.prog(`layout(location=0) in vec3 aP; uniform mat4 uVP; uniform mat4 uM; void main(){ gl_Position = uVP * uM * vec4(aP,1.); }`, `void main(){}`);
  R.pDepthInst = R.prog(`layout(location=0) in vec3 aP; layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; uniform mat4 uVP;
    void main(){ float c = cos(iB.x), s = sin(iB.x); vec3 p = aP * iA.w; p = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); p.xz += p.y * iB.yz; gl_Position = uVP * vec4(p + iA.xyz, 1.); }`, `void main(){}`);
  R.SH = typeof RACE !== 'undefined' ? 1024 : 2048;   /* the racing game's shadow picture is a quarter of the size: plenty for a 216-row frame */ R.tS = R.tex(R.SH, R.SH, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
  R.fS = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.fS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, R.tS, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  R.partVao = gl.createVertexArray(); gl.bindVertexArray(R.partVao);
  R.partPos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.partPos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  R.partCol = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.partCol); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
  gl.bindVertexArray(null);
  R.empty = gl.createVertexArray();
};
R.resize = function (w, h) { const gl = R.gl; if (w === R.W && h === R.H) return; R.W = w; R.H = h;
  for (const k of ['tA', 'tD', 'tL', 'tL2', 'tA2', 'tD2', 'tL3']) if (R[k]) gl.deleteTexture(R[k]);
  R.tA = R.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); R.tD = R.tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
  R.tL = R.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); R.tL2 = R.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
  const fb = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0);
    if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return f; };
  /* a second, separate layer for people who are fading out: lit on its own, then laid over the picture see-through */
  R.tA2 = R.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); R.tD2 = R.tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); R.tL3 = R.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST);
  R.fG2 = fb(R.tA2, R.tD2); R.fL3 = fb(R.tL3, null);
  R.fG = fb(R.tA, R.tD); R.fPost = fb(R.tL, null); R.fPart = fb(R.tL, R.tD); R.fDof = fb(R.tL2, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };

/* the light that falls on a point: the headlights and lamps, and the glow round the moon when you look toward it.
   Used by rain, dust and mud so they shine in the beams. */
const LIGHT_GLSL = `
  uniform vec3 uHLp[4]; uniform vec3 uHLd[4]; uniform vec4 uHLc[4]; uniform vec4 uHLs[4]; uniform int uNHL;   // headlight: pos, dir, colour+strength, (range, cos inner, cos outer, -)
  uniform vec4 uLp[40]; uniform vec4 uLc[40]; uniform int uNL; uniform float uLSat; uniform float uHY0;
  /* an indoor lamp (negative radius) lights only its own storey of the building: floors are 3.2 m from uHY0 */
  uniform vec4 uWell; uniform vec4 uInA; uniform float uInAY; uniform vec4 uInB; uniform float uInBY;
  /* the warehouse: inside it, light from outside (sky, sun, moon, street lamps, fog glow) only comes in through the roll-up door
     and dies away within a few metres; deep inside it's black unless one of its own lights is on */
  uniform vec4 uWH; uniform vec4 uWHd; uniform vec4 uWH2; uniform float uSprRim;
  /* uWH2: floor height, roof ridge height, camera inside (1/0), its lights on (1/0). From inside, the walls and roof count as inside too
     (they sit on the box's edge), so they go dark with everything else instead of catching the night sky's blue */
  float inWHb(vec3 p){ float m = uWH2.z > .5 ? .75 : 0.; return (p.x > uWH.x - m && p.x < uWH.z + m && p.z > uWH.y - m && p.z < uWH.w + m && p.y < (uWH2.z > .5 ? uWH2.y + .6 : uWHd.w)) ? 1. : 0.; }
  /* outside light only comes in through the roll-up door: a soft spill round the opening, and a shaft that runs straight in across the floor
     (as wide as the door, no higher than its top, fading with depth). The walls either side of the door, inside, stay dark */
  float whK(vec3 p){ if (inWHb(p) < .5) return 1.; float dx = max(0., max(uWHd.x - p.x, p.x - uWHd.y)), dz = max(0., p.z - uWHd.z);
    float spill = exp(-length(vec2(dx * 1.8, dz)) / 2.2);
    float shaft = exp(-dx * 2.2) * exp(-dz / 7.5) * (1. - smoothstep(0., 1.2, p.y - (uWH2.x + 6.2 - dz * .18))) * .75;
    return clamp(max(spill, shaft), 0., 1.); }
  /* corners: darker where wall meets floor and wall meets roof, so the shed reads as a solid box */
  float whAO(vec3 p){ if (inWHb(p) < .5 || uWH.z < 1.) return 1.; float dw = min(min(p.x - uWH.x, uWH.z - p.x), min(p.z - uWH.y, uWH.w - p.z));
    float df = p.y - uWH2.x, dr = uWH2.y - 1.6 - p.y;
    return 1. - .55 * (1. - smoothstep(0., 1.4, max(dw, 0.))) * (1. - smoothstep(0., 1.4, max(df, 0.))) - .3 * (1. - smoothstep(0., 2., max(dw, 0.))) * (1. - smoothstep(0., 2., max(dr, 0.))) - .12 * (1. - smoothstep(0., .5, max(df, 0.))); }
  float indoor(vec3 p){ return ((p.x > uInA.x && p.x < uInA.z && p.z > uInA.y && p.z < uInA.w && p.y < uInAY) || (p.x > uInB.x && p.x < uInB.z && p.z > uInB.y && p.z < uInB.w && p.y < uInBY)) ? 1. : 0.; }
  float lrr(int i){ float w = uLp[i].w; return w < -100. ? -w - 100. : abs(w); }
  float lcut(int i, vec3 p, float k){ if (uLp[i].w >= 0.) return (indoor(uLp[i].xyz) > .5 ? k : k * (1. - .85 * indoor(p))) * (inWHb(uLp[i].xyz) > .5 ? 1. : whK(p)); if (uLp[i].w < -100.) return (p.x < uWell.x || p.x > uWell.z || p.z < uWell.y || p.z > uWell.w) ? 0. : k; float fb = uHY0 + 3.2 * floor((uLp[i].y - uHY0) / 3.2); return (p.y > fb + 3.02 || p.y < fb - .05) ? 0. : k; }                                               // lamps: pos+radius, colour+strength
  uniform vec3 uMoon; uniform float uMoonGlow; uniform float uAmb;
  float cone(vec3 p, int i){ vec3 d = p - uHLp[i]; float L = length(d); float c = dot(d, uHLd[i]) / max(L,1e-3);
    return smoothstep(uHLs[i].z, uHLs[i].y, c) / (1. + pow(L / uHLs[i].x, 2.) * 2.) * uHLc[i].a * step(.0, dot(d, uHLd[i])); }
  vec3 lampsC(vec3 p){ vec3 s = vec3(0.); for (int i = 0; i < 40; i++){ if (i >= uNL) break; vec3 delta = p - uLp[i].xyz;
      float r = lrr(i), d2 = dot(delta, delta);
      if (d2 >= r*r) continue; // Outside the lamp, skip floor and warehouse tests.
      float k = lcut(i, p, 1. - sqrt(d2) / r); s += uLc[i].rgb * uLc[i].a * k * k; } float lm = dot(s, vec3(.299, .587, .114)); return max(vec3(0.), mix(vec3(lm), s, uLSat)); }
  float lamps(vec3 p){ float s = 0.; for (int i = 0; i < 40; i++){ if (i >= uNL) break; vec3 delta = p - uLp[i].xyz;
      float r = lrr(i), d2 = dot(delta, delta);
      if (d2 >= r*r) continue; // Outside the lamp, skip floor and warehouse tests.
      float k = lcut(i, p, 1. - sqrt(d2) / r); s += uLc[i].a * k * k; } return s; }
  float lightAt(vec3 p){ float s = 0.; for (int i = 0; i < 4; i++){ if (i >= uNHL) break; s += cone(p, i); }
    vec3 v = normalize(p - uCam); float m = max(0., dot(v, uMoon)); s += (pow(m, 12.) * uMoonGlow + pow(m, 80.) * uMoonGlow * 1.5) * whK(p);   /* no moon-glint on dust under the warehouse roof */
    return s + lamps(p); }`;

/* objects: a flat colour (vertex colour × texture art), the material id in alpha; rain beads on the paint and glass */
const OBJ_FS = `
  uniform vec4 uTruckSun;
  uniform float uCabSlot;
  uniform float uCabTrim, uTruckRefl; uniform float uWheelTag; uniform float uHighCab;
  in vec4 vCol; in vec2 vUV; in vec3 vW; in vec3 vO; flat in float vMat; uniform sampler2D uAtlas; uniform float uMatAdd; uniform vec3 uTint; uniform float uBeads; uniform float uTime;
  uniform float uMud; uniform vec4 uMudBox; uniform float uWheelAng; uniform float uIsWheel; uniform float uSnow; uniform float uSeeThrough;
  uniform vec4 uMyBump; uniform vec4 uMyRim; uniform vec4 uMyInt; uniform vec4 uMySeat; uniform vec4 uMySteer; uniform vec4 uMyDecal; uniform sampler2D uMyDecalTex; uniform vec4 uMySkin; uniform sampler2D uMySkinTex; uniform float uDmg; uniform sampler2D uMyGlowTex;
  uniform float uFade; uniform float uLamp; uniform vec4 uDrvA; uniform vec4 uDrvB; uniform vec4 uDrvC; uniform vec4 uDrvT; uniform vec4 uDrvD; uniform vec4 uDrvE; uniform vec4 uDrvF; uniform vec4 uDrvG; uniform sampler2D uDrvTex; uniform sampler2D uDrvTex2; uniform vec2 uDrvTorso; uniform vec4 uPaint; uniform vec4 uPaintB; uniform vec4 uPaintC; uniform float uNum;
  const int BAYER[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
  layout(location=0) out vec4 o;
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
  /* ---- the racing game's paint jobs for the square truck: all flat paint, worked out from where the pixel sits on the truck ---- */
  /* one digit of the race number, from a 3 by 5 grid of dots; q runs 0..1 across the digit */
  float rtDigit(vec2 q, int d){ if (q.x < 0. || q.x >= 1. || q.y < 0. || q.y >= 1.) return 0.; int D[10] = int[10](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695); int cx = int(q.x * 3.), cy = 4 - int(q.y * 5.); return float((D[d] >> (14 - (cy * 3 + cx))) & 1); }
  /* a white number plate; q runs 0..1 across the plate */
  vec3 rtPlate(vec3 col, vec2 q){ if (uNum < .5 || q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return col; vec2 e = min(q, 1. - q); if (e.x + e.y < .1) return col; col = vec3(.93,.92,.88); if (rtDigit((q - vec2(.3,.14)) / vec2(.4,.72), int(uNum + .5) % 10) > .5) col = vec3(.07,.07,.08); return col; }
  /* A = main colour, B = second colour, C = accent. P is the spot on the truck: x forward, y up, z across */
  vec3 rtSkin(vec3 P, float pat, vec3 A, vec3 B, vec3 C){ float y = P.y - .12, az = abs(P.z); bool side = az > .915, lid = !side && y > 1.28 && P.x < -.52, hood = !side && y > 1.2 && P.x > .92, roof = y > 1.8;
    if (uPaint.w > 1.5) { vec3 Nn = cross(dFdx(P), dFdy(P)); Nn /= max(length(Nn), 1e-9); side = abs(Nn.z) > .5 && az > .7 && y < 1.27; lid = false; hood = !side && P.x > .98 && y > .95 && abs(Nn.y) > .45; roof = y > 1.8 && abs(Nn.y) > .5; }   /* the rally truck's sides curve, so they are told by which way they face */
    vec3 pc = A; if (lid) pc = vec3(.15,.15,.17);
    if (pat == 20.) { if ((side && y > .8 && y < 1.02) || roof) pc = B; }                                                              /* two-tone: a band down the side and the roof */
    else if (pat == 21.) { if (lid) pc = A; if (!side && az > .12 && az < .36 && y > 1.0) pc = B; }                                    /* twin stripes nose to tail */
    else if (pat == 22.) { if (side) { float s = y - .68 - max(0., -P.x - 1.) * .22; if (s > 0. && s < .07) pc = C; else if (s >= .07 && s < .14) pc = B; else if (s >= .14 && s < .21) pc = vec3(.96,.77,.19); } }   /* three sunset stripes that kick up at the tail */
    else if (pat == 23.) { if (side && y < .82) pc = mod(floor(P.x / .12) + floor(y / .12), 2.) < .5 ? B : C; else if (lid) pc = mod(floor(P.x / .22) + floor((P.z + 5.) / .22), 2.) < .5 ? B : C; }   /* chequers along the sills and on the lid */
    else if (pat == 24.) { if (side) { if (P.x < 1.2) { if (y > 1.06 && y < 1.16) pc = B; else if (y > 1.02 && y < 1.04) pc = C; } else if (abs(y - 1.11 + (P.x - 1.2) * .9) < .05) pc = B; } }   /* a stripe along the belt that drops down the front wing */
    else if (pat == 25.) { float f = 2.55 - P.x, t = side ? y : P.z, len = .55 + 1.1 * abs(fract(t * 2.3) - .5); if (y > .6 && f < len) pc = f < len * .5 ? C : B; }   /* flames off the nose */
    else if (pat == 26.) { if (side) { float d = P.x * .6 + y; if (d > .9 && d < 1.3) pc = B; else if (d >= 1.3 && d < 1.45) pc = C; } else if (hood) pc = B; }   /* a slash across the doors, coloured hood */
    else if (pat == 28.) { if (side && y < .8) pc = mod(floor((P.x + y) / .16), 2.) < .5 ? B : C; else if (hood || roof) pc = B; else if (side && y > 1.0 && y < 1.1) pc = vec3(.7,1.,.2); }   /* toxic waste: hazard stripes down the sills, a yellow hood and roof, a glowing band */
    else if (pat == 29.) { float tz = abs(fract(P.x * 3.2) - .5); if (side && y < .5 + tz * .5) pc = C; else if (side && y > .8 && y < 1.12 && fract(P.x * 4.1 + P.z * .1) < .34 && y > 1.12 - .12 - fract(P.x * 7.3) * .3) pc = B; else if (hood) pc = B; else if (roof && abs(P.z) < .2) pc = B; }   /* nightmare: a jaw of teeth along the sills, blood dripping from the belt, a red hood */
    else if (pat == 30.) { if (side && y > .98 && y < 1.1) pc = mod(floor(P.x / .1) + floor((y - .98) / .06), 2.) < .5 ? B : A; else if (roof && abs(P.x) < .3 && abs(P.z) < .25) pc = C; else if (roof) pc = A; }   /* a yellow cab: chequered belt line and a roof sign */
    else if (pat == 31.) { if (side && y > .5 && y < .58) pc = B; else if (side && y > .68 && y < .72) pc = C; else if (hood && abs(P.z) < .15) pc = B; else if (roof) pc = B * .85; float sp = fract(sin(dot(floor(P.xz * 30. + y * 14.), vec2(12.9,78.2))) * 4375.5), sq = fract(sin(dot(floor(P.xz * 18. + y * 8. + 3.), vec2(39.3,11.1))) * 2791.3); if (sp > .93) pc = vec3(1.,.92,1.); else if (sp > .82) pc = mix(pc, B * 1.15, .8); else if (sq > .9) pc = mix(pc, C, .7); }   /* a glittery purple: speckles of white, lilac and pink across every panel */
    else if (pat == 32.) { float tz = abs(fract(P.x * 2.7) - .5), fl = .3 + tz * 1.2; if (side && y < fl) pc = y < fl * .55 ? vec3(1., .85, .2) : B; else if (hood || roof) pc = C; }   /* hellfire: flames licking up the sides */
    else if (pat == 33.) { if (side && y > .76 && y < 1.4 && abs(P.x - .2) < .5 + (1.4 - y) * -.2) pc = B; if (side && y > .98 && y < 1.4 && abs(P.x - .2) < (y - .98) * .55) pc = A; if (hood && abs(P.z) < .55 && abs(P.x - 1.55) < .04 + abs(P.z) * .3) pc = C; if (hood && abs(P.x - 1.55) < .05 && abs(P.z) < .06) pc = vec3(.5,.05,.08); }   /* a silver service: a black vest on each door, a red bow tie on the bonnet */
    else if (pat == 34.) { if (side) pc = P.x < -.55 ? A : P.x < .65 ? B : C; else if (hood) pc = C; else if (roof) pc = B; else if (lid) pc = A; }   /* the Romanian tricolour */
    else if (pat == 35.) { vec2 d = vec2(P.x + 1.3, y - .95); float rr = length(d); if (side && rr > .2 && rr < .4) pc = mod(floor(atan(d.y, d.x) * 1.2732 + 8.), 2.) < 1. ? B : A; else if (side && y > .55 && y < .64) pc = C; else if (roof) pc = C; else if (hood) pc = B; }   /* a lifeguard: a life ring on the bed, a yellow stripe, yellow roof */
    else if (pat == 36.) { float fw = .06 + (y - .45) * .34; if (side && y > .45 && y < 1.3 && abs(P.x + 1.3) < fw && mod(floor(y / .07), 2.) < 1.) pc = B; else if (side && y < .42) pc = C; else if (side && y > 1.0 && y < 1.07 && P.x > -.6) pc = B; else if (hood) pc = C; else if (roof && abs(P.z) < .18) pc = B; }   /* a storm chaser: a yellow twister on the bed, a dark skirt, a dark bonnet */
    else if (pat == 38.) { float sp = fract(sin(dot(floor(P.xz * 7. + y * 5.), vec2(12.9,78.2))) * 4375.5); if (sp > .74) pc = B; else if (sp < .1) pc = C; if (lid) pc = A * .8; }   /* an old pickup: faded turquoise with rust patches and primer */
    else if (pat == 39.) { if (side && y < .5) pc = C; else if (side && (abs(y - .52) < .02 || abs(y - 1.17) < .02)) pc = B; else if (side && y > .52 && y < 1.17 && abs(fract(P.x * 1.1) - .5) < .02) pc = B; else if (roof) pc = C; else if (hood && abs(P.z) < .05) pc = B; }   /* a hansom cab: black with maroon skirts and gold coach lines */
    else if (pat == 37.) { float sp = fract(sin(dot(floor(P.xz * 14. + y * 11.), vec2(12.9,78.2))) * 4375.5); if (hood || roof) pc = mix(B, B * .72, step(.55, sp)); else if (side && y < .5) pc = B * (.8 + .2 * sp); else if (side && y > 1.0 && y < 1.06) pc = C; else if (lid) pc = C; }   /* a lunar rover: crinkled gold foil on the bonnet and roof and along the sills */
    else if (pat == 27.) { if (side && y < .74) pc = C; else if (side && y > 1.12 && y < 1.14) pc = B; }                              /* dark sills and a pinstripe */
    if (side && y > .72 && y < 1.2) pc = rtPlate(pc, vec2((P.x - .2) * (P.z > 0. ? 1. : -1.) / .5 + .5, (y - .74) / .46));          /* the number on each door */
    if (lid) pc = rtPlate(pc, vec2(P.z / .62 + .5, (P.x + 2.05) / .95));
    if (uPaint.w > 1.5 && roof) pc = rtPlate(pc, vec2(P.z / .62 + .5, (P.x + .46) / .66));   /* the rally truck carries it on the roof */                                                              /* and on the lid, read from behind */
    return pc; }
  /* ---- the racing trucks' extra art: panel shading and glints on the paint, detailed lamps, bright chrome, a grille, and a pixel driver behind the glass ---- */
  bool dR(vec2 g, float a, float b, float c, float d){ return g.x >= a && g.x < c && g.y >= b && g.y < d; }
  vec3 dSk(int ch){ return ch == 0 ? vec3(.96,.76,.58) : ch == 1 ? vec3(.86,.67,.5) : ch == 2 ? vec3(.9,.85,.68) : ch == 3 ? vec3(.97,.79,.64) : ch == 4 ? vec3(.86,.85,.9) : ch < 7 ? vec3(.94,.93,.86) : ch == 7 ? vec3(.52,.36,.22) : ch == 8 ? vec3(.55,.95,.3) : ch == 9 ? vec3(.3,.28,.36) : ch == 10 ? vec3(.97,.78,.6) : ch == 11 ? vec3(.97,.8,.65) : ch == 12 ? vec3(.85,.15,.12) : ch == 13 ? vec3(.97,.79,.64) : ch == 14 ? vec3(.9,.72,.55) : ch == 15 ? vec3(.95,.72,.5) : ch == 16 ? vec3(.9,.72,.56) : ch == 17 ? vec3(.95) : ch == 18 ? vec3(.96,.78,.62) : ch == 19 ? vec3(.95,.8,.68) : vec3(.97,.8,.66); }
  vec3 dSh(int ch){ return ch == 0 ? vec3(.78,.14,.12) : ch == 1 ? vec3(.33,.4,.2) : ch == 2 ? vec3(.9,.85,.68) : ch == 3 ? vec3(.96,.96,.95) : ch == 4 ? vec3(.09,.07,.12) : ch == 5 ? vec3(.11,.11,.13) : ch == 6 ? vec3(.08,.08,.1) : ch == 7 ? vec3(.5,.22,.2) : ch == 8 ? vec3(.96,.82,.1) : ch == 9 ? vec3(.1,.08,.12) : ch == 10 ? vec3(.6,.2,.15) : ch == 11 ? vec3(.96,.96,.97) : ch == 12 ? vec3(.1,.05,.05) : ch == 13 ? vec3(.97,.97,.96) : ch == 14 ? vec3(.93,.9,.82) : ch == 15 ? vec3(.85,.12,.12) : ch == 16 ? vec3(.95,.8,.1) : ch == 17 ? vec3(.92,.93,.95) : ch == 18 ? vec3(.7,.08,.12) : ch == 19 ? vec3(.1,.1,.12) : vec3(.95,.55,.7); }
  /* the driver, in cells of 4 cm. view 0 = from the side (facing right), 1 = through the windscreen, 2 = through the back window. Returns colour and 1 where he is, 0 where it is only the cab */
  bool drvNoWheel = false;
  vec4 rtDrv(vec2 g, int ch, int view){ vec3 sk = dSk(ch), sh = dSh(ch), bone = vec3(.94,.93,.86), dk = vec3(.08,.07,.07), red = vec3(.8,.15,.12), fur = vec3(.34,.22,.13); vec4 r = vec4(0.);
    if (view == 0) {
      if (dR(g,0.,0.,3.,11.)) r = vec4(.22,.18,.16,1.);
      if (dR(g,3.,0.,9.,4.)) r = vec4(sh,1.); if (dR(g,5.,4.,8.,5.)) r = vec4(sk,1.); if ((!drvNoWheel && dR(g,9.,2.,14.,3.))) r = vec4(sh,1.);
      if (!drvNoWheel && dR(g,14.,1.,15.,5.)) r = vec4(.07,.07,.08,1.); if (!drvNoWheel && dR(g,14.,2.,15.,3.)) r = vec4(sk,1.);
      if (dR(g,4.,5.,9.,10.)) r = vec4(sk,1.); if (ch != 5 && ch != 6 && dR(g,9.,6.,10.,8.)) r = vec4(sk,1.);
      if (dR(g,7.,7.,8.,8.)) r = vec4(dk,1.);
      if (ch == 0) { if (dR(g,3.,8.,10.,11.) || dR(g,3.,5.,5.,8.)) r = vec4(red,1.); if (dR(g,3.,9.,10.,10.)) r = vec4(.95,.95,.92,1.); if (dR(g,7.,7.,10.,9.)) r = vec4(.1,.2,.38,1.); if (dR(g,8.,8.,9.,9.)) r = vec4(1.); }
      else if (ch == 1) { if (dR(g,4.,9.,10.,12.)) r = vec4(.3,.38,.2,1.); if (dR(g,3.,8.,10.,9.)) r = vec4(.2,.26,.13,1.); if (dR(g,6.,10.,7.,11.) || dR(g,8.,9.,9.,10.)) r = vec4(.2,.26,.13,1.); }
      else if (ch == 2) { if (r.a > 0. && g.x >= 3. && g.x < 14. && g.y < 10. && mod(g.y,2.) < 1.) r.rgb *= .76; if (dR(g,7.,7.,9.,8.)) r = vec4(.1,.08,.06,1.); if (dR(g,8.,7.,9.,8.)) r = vec4(1.,.9,.2,1.); }
      else if (ch == 3) { if (dR(g,4.,10.,9.,11.)) r = vec4(.86,.86,.9,1.); if (dR(g,3.,11.,10.,12.)) r = vec4(.97,.97,.97,1.); if (dR(g,8.,6.,10.,7.)) r = vec4(.25,.15,.1,1.); if (dR(g,5.,4.,8.,5.)) r = vec4(red,1.); if (dR(g,7.,2.,8.,3.) || dR(g,7.,0.,8.,1.)) r = vec4(.3,.3,.32,1.); }
      else if (ch == 4) { if (dR(g,4.,9.,9.,11.) || dR(g,3.,5.,5.,10.) || dR(g,8.,9.,9.,10.)) r = vec4(.07,.06,.09,1.); if (dR(g,2.,3.,4.,10.)) r = vec4(.07,.06,.09,1.); if (dR(g,7.,7.,8.,8.)) r = vec4(.95,.12,.12,1.); if (dR(g,8.,6.,9.,7.)) r = vec4(.45,.05,.08,1.); if (dR(g,8.,5.,9.,6.)) r = vec4(1.); if (dR(g,7.,3.,9.,4.)) r = vec4(red,1.); }
      else if (ch == 5) { if (dR(g,3.,5.,5.,11.) || dR(g,4.,10.,9.,12.) || dR(g,3.,9.,9.,10.)) r = vec4(.11,.11,.13,1.); if (dR(g,7.,7.,9.,9.)) r = vec4(.03,.03,.04,1.); if (dR(g,8.,7.,9.,8.)) r = vec4(.9,.2,.1,1.); if (dR(g,9.,6.,10.,7.)) r = vec4(.1,.1,.1,1.); if (dR(g,5.,5.,9.,6.)) r = vec4(mod(g.x,2.) < 1. ? vec3(.15) : bone, 1.); }
      else if (ch == 6) { if (dR(g,3.,0.,9.,4.)) r = vec4(.08,.08,.1,1.); if (dR(g,4.,1.,9.,2.) || dR(g,4.,3.,9.,4.) || dR(g,3.,0.,4.,4.)) r = vec4(bone,1.); if ((!drvNoWheel && dR(g,9.,2.,14.,3.))) r = vec4(bone,1.);
        if (dR(g,7.,7.,9.,9.)) r = vec4(.03,.03,.04,1.); if (dR(g,9.,6.,10.,7.)) r = vec4(.1,.1,.1,1.); if (dR(g,5.,5.,9.,6.)) r = vec4(mod(g.x,2.) < 1. ? vec3(.15) : bone, 1.); if (dR(g,4.,9.,9.,10.) || dR(g,3.,8.,4.,10.)) r = vec4(red,1.); }
      else if (ch >= 10) { vec3 blk = vec3(.05,.04,.05), wht = vec3(.97), rd = vec3(.82,.08,.1);
        if (ch == 10) { if (dR(g,3.,10.,10.,12.)) r = vec4(vec3(.3,.3,.33),1.); if (dR(g,9.,10.,12.,11.)) r = vec4(vec3(.22,.22,.25),1.); if (dR(g,8.,6.,10.,7.)) r = vec4(.2,.14,.1,1.); }
        else if (ch == 11) { if (dR(g,4.,10.,10.,14.) || dR(g,3.,5.,5.,11.)) r = vec4(blk,1.); if (dR(g,6.,7.,10.,9.)) r = vec4(0.,0.,0.,1.); if (dR(g,3.,4.,9.,5.)) r = vec4(wht,1.); }
        else if (ch == 12) { if (dR(g,5.,10.,6.,13.) || dR(g,8.,10.,9.,13.)) r = vec4(.45,.04,.04,1.); if (dR(g,8.,4.,10.,5.)) r = vec4(blk,1.); if (dR(g,7.,7.,9.,8.)) r = vec4(1.,.9,0.,1.); }
        else if (ch == 13) { if (dR(g,4.,10.,9.,11.) || dR(g,3.,6.,4.,10.)) r = vec4(blk,1.); if (dR(g,8.,6.,10.,7.)) r = vec4(blk,1.); if (dR(g,6.,3.,9.,5.)) r = vec4(rd,1.); if (dR(g,3.,0.,8.,3.)) r = vec4(blk,1.); }
        else if (ch == 14) { if (dR(g,3.,10.,10.,14.)) r = vec4(.12,.08,.06,1.); if (dR(g,8.,5.,11.,7.)) r = vec4(.55,.5,.45,1.); if (dR(g,3.,2.,9.,3.)) r = vec4(rd,1.); }
        else if (ch == 18) { if (dR(g,4.,10.,10.,11.)) r = vec4(.7,.08,.12,1.); if (dR(g,2.,10.,5.,11.)) r = vec4(.5,.05,.08,1.); if ((!drvNoWheel && dR(g,9.,2.,14.,3.))) r = vec4(.95,.95,.95,1.); if (dR(g,8.,6.,10.,7.)) r = vec4(.8,.25,.25,1.); }
        else if (ch == 19) { if (dR(g,4.,10.,11.,11.) || dR(g,5.,11.,10.,16.)) r = vec4(.05,.05,.06,1.); if (dR(g,5.,5.,6.,8.)) r = vec4(.3,.25,.22,1.); if (dR(g,8.,6.,10.,7.)) r = vec4(.3,.25,.22,1.); if (dR(g,5.,4.,8.,5.)) r = vec4(.97,.97,.97,1.); }
        else if (ch == 30) { if (dR(g,3.,5.,5.,12.) || dR(g,4.,10.,10.,12.) || dR(g,2.,6.,3.,11.)) r = vec4(.35,.2,.1,1.); if (dR(g,9.,6.,10.,7.)) r = vec4(.9,.3,.42,1.); if (dR(g,7.,8.,8.,9.)) r = vec4(0.,0.,0.,1.); }
        else if (ch == 17) { if (dR(g,3.,4.,10.,12.)) r = vec4(.95,.95,.97,1.); if (dR(g,6.,6.,10.,10.)) r = vec4(.95,.72,.2,1.); if (dR(g,7.,8.,8.,9.)) r = vec4(1.,.95,.7,1.); }
        else if (ch == 16) { vec3 yl = vec3(.95,.8,.1); if (dR(g,3.,5.,5.,12.) || dR(g,3.,10.,10.,12.)) r = vec4(yl,1.); if (dR(g,7.,7.,10.,9.)) r = vec4(.06,.06,.08,1.); if (dR(g,8.,7.,10.,9.) && !dR(g,9.,8.,10.,9.)) r = vec4(.5,.8,1.,1.); }
        else { if (dR(g,4.,10.,10.,11.) || dR(g,9.,10.,13.,11.)) r = vec4(rd,1.); if (dR(g,7.,7.,9.,9.)) r = vec4(.05,.05,.06,1.); if (dR(g,9.,6.,10.,8.)) r = vec4(wht,1.); if (dR(g,8.,3.,9.,4.)) r = vec4(1.,.85,.1,1.); } }
      else if (ch == 9) { if (dR(g,4.,10.,5.,13.) || dR(g,6.,10.,7.,14.) || dR(g,8.,10.,9.,12.) || dR(g,3.,6.,4.,11.)) r = vec4(.05,.04,.07,1.); if (dR(g,7.,7.,10.,10.)) r = vec4(.97,.97,.9,1.); if (dR(g,8.,8.,9.,10.)) r = vec4(.9,.05,.08,1.); if (dR(g,9.,8.,10.,9.)) r = vec4(0.,0.,0.,1.); if (dR(g,5.,5.,11.,6.)) r = vec4(.97,.97,.9,1.); if (dR(g,5.,5.,11.,6.) && mod(g.x,2.) < 1.) r = vec4(.05,.02,.04,1.); if (dR(g,6.,6.,10.,7.) && mod(g.x,2.) >= 1.) r = vec4(.97,.97,.9,1.); }
      else if (ch == 8) { if (dR(g,4.,5.,10.,12.) || dR(g,3.,6.,5.,11.)) r = vec4(sh,1.); if (dR(g,7.,6.,10.,10.)) r = vec4(.12,.3,.1,1.); if (dR(g,8.,7.,10.,9.)) r = vec4(.5,1.,.25,1.); if (dR(g,8.,7.,9.,8.)) r = vec4(1.); if (dR(g,3.,4.,6.,5.)) r = vec4(.2,.2,.2,1.); }
      else { if (dR(g,9.,6.,11.,8.)) r = vec4(.64,.46,.3,1.); if (dR(g,10.,7.,11.,8.)) r = vec4(.03,.03,.03,1.); if (dR(g,5.,10.,7.,12.) || dR(g,3.,5.,5.,10.)) r = vec4(fur,1.); if (dR(g,5.,10.,6.,11.)) r = vec4(.9,.5,.5,1.); if (dR(g,7.,7.,8.,8.)) r = vec4(1.,.85,.1,1.); if (dR(g,9.,5.,10.,6.)) r = vec4(1.); }
    } else if (view == 1) {
      if (dR(g,-5.,0.,5.,4.)) r = vec4(sh,1.); if (dR(g,-1.,4.,1.,5.)) r = vec4(sk,1.); if (dR(g,-3.,5.,3.,10.)) r = vec4(sk,1.);
      if (dR(g,-2.,7.,-1.,8.) || dR(g,1.,7.,2.,8.)) r = vec4(dk,1.); if (dR(g,-1.,6.,1.,7.)) r = vec4(.45,.15,.12,1.);
      if (ch == 0) { if (dR(g,-3.,8.,3.,11.) || dR(g,-3.,5.,-2.,8.) || dR(g,2.,5.,3.,8.)) r = vec4(red,1.); if (dR(g,-1.,9.,1.,11.)) r = vec4(.95,.95,.92,1.); if (dR(g,-2.,7.,2.,9.)) r = vec4(.1,.2,.38,1.); if (dR(g,-2.,8.,-1.,9.)) r = vec4(1.); }
      else if (ch == 1) { if (dR(g,-3.,9.,3.,12.)) r = vec4(.3,.38,.2,1.); if (dR(g,-4.,8.,4.,9.)) r = vec4(.2,.26,.13,1.); }
      else if (ch == 2) { if (r.a > 0. && g.y < 10. && mod(g.y,2.) < 1.) r.rgb *= .76; if (dR(g,-2.,7.,2.,8.)) r = vec4(.1,.08,.06,1.); if (dR(g,-2.,7.,-1.,8.) || dR(g,1.,7.,2.,8.)) r = vec4(1.,.9,.2,1.); }
      else if (ch == 3) { if (dR(g,-3.,10.,3.,11.)) r = vec4(.86,.86,.9,1.); if (dR(g,-4.,11.,4.,12.)) r = vec4(.97,.97,.97,1.); if (dR(g,-2.,6.,2.,7.)) r = vec4(.25,.15,.1,1.); if (dR(g,-1.,4.,1.,5.)) r = vec4(red,1.); }
      else if (ch == 4) { if (dR(g,-3.,9.,3.,11.) || dR(g,-3.,6.,-2.,9.) || dR(g,2.,6.,3.,9.) || dR(g,-1.,8.,1.,9.)) r = vec4(.07,.06,.09,1.); if (dR(g,-5.,4.,-3.,8.) || dR(g,3.,4.,5.,8.)) r = vec4(.07,.06,.09,1.);
        if (dR(g,-2.,7.,-1.,8.) || dR(g,1.,7.,2.,8.)) r = vec4(.95,.12,.12,1.); if (dR(g,-1.,6.,1.,7.)) r = vec4(.45,.05,.08,1.); if (dR(g,-1.,5.,0.,6.) || dR(g,0.,5.,1.,6.)) r = vec4(1.); if (dR(g,-1.,3.,1.,5.)) r = vec4(red,1.); }
      else if (ch == 5) { if (dR(g,-4.,5.,-3.,11.) || dR(g,3.,5.,4.,11.) || dR(g,-3.,10.,3.,12.)) r = vec4(.11,.11,.13,1.); if (dR(g,-2.,7.,0.,9.) || dR(g,1.,7.,3.,9.)) r = vec4(.03,.03,.04,1.); if (dR(g,-1.,7.,0.,8.) || dR(g,1.,7.,2.,8.)) r = vec4(.9,.2,.1,1.); if (dR(g,0.,6.,1.,7.)) r = vec4(.1,.1,.1,1.); if (dR(g,-2.,5.,3.,6.)) r = vec4(mod(g.x,2.) < 1. ? vec3(.15) : bone, 1.); }
      else if (ch == 6) { if (dR(g,-3.,0.,3.,4.)) r = vec4(.08,.08,.1,1.); if (dR(g,-3.,1.,3.,2.) || dR(g,-3.,3.,3.,4.) || dR(g,0.,0.,1.,4.)) r = vec4(bone,1.);
        if (dR(g,-2.,7.,0.,9.) || dR(g,1.,7.,3.,9.)) r = vec4(.03,.03,.04,1.); if (dR(g,0.,6.,1.,7.)) r = vec4(.1,.1,.1,1.); if (dR(g,-2.,5.,3.,6.)) r = vec4(mod(g.x,2.) < 1. ? vec3(.15) : bone, 1.); if (dR(g,-3.,9.,3.,10.)) r = vec4(red,1.); }
      else if (ch >= 10) { vec3 blk = vec3(.05,.04,.05), wht = vec3(.97), rd = vec3(.82,.08,.1);
        if (ch == 10) { if (dR(g,-4.,10.,4.,12.)) r = vec4(vec3(.3,.3,.33),1.); if (dR(g,-4.,9.,4.,10.)) r = vec4(vec3(.22,.22,.25),1.); if (dR(g,-2.,6.,2.,7.)) r = vec4(.2,.14,.1,1.); }
        else if (ch == 11) { if (dR(g,-3.,10.,3.,14.) || dR(g,-4.,5.,-3.,9.) || dR(g,3.,5.,4.,9.)) r = vec4(blk,1.); if (dR(g,-3.,7.,3.,9.)) r = vec4(0.,0.,0.,1.); if (dR(g,-3.,4.,3.,5.)) r = vec4(wht,1.); }
        else if (ch == 12) { if (dR(g,-3.,10.,-2.,13.) || dR(g,2.,10.,3.,13.)) r = vec4(.45,.04,.04,1.); if (dR(g,-2.,7.,-1.,8.) || dR(g,1.,7.,2.,8.)) r = vec4(1.,.9,0.,1.); if (dR(g,-1.,4.,1.,6.)) r = vec4(blk,1.); }
        else if (ch == 13) { if (dR(g,-3.,10.,3.,11.)) r = vec4(blk,1.); if (dR(g,-2.,6.,2.,7.)) r = vec4(blk,1.); if (dR(g,-3.,3.,3.,5.)) r = vec4(rd,1.); if (dR(g,-5.,0.,-1.,3.) || dR(g,1.,0.,5.,3.)) r = vec4(blk,1.); }
        else if (ch == 14) { if (dR(g,-4.,10.,4.,14.)) r = vec4(.12,.08,.06,1.); if (dR(g,-3.,6.,3.,7.)) r = vec4(.55,.5,.45,1.); if (dR(g,-4.,2.,4.,3.)) r = vec4(rd,1.); }
        else if (ch == 18) { if (dR(g,-3.,10.,3.,11.)) r = vec4(.7,.08,.12,1.); if (dR(g,-1.,6.,1.,7.)) r = vec4(.8,.25,.25,1.); if (dR(g,-4.,0.,-1.,3.) || dR(g,1.,0.,4.,3.)) r = vec4(.95,.95,.95,1.); }
        else if (ch == 19) { if (dR(g,-4.,10.,4.,11.) || dR(g,-3.,11.,3.,16.)) r = vec4(.05,.05,.06,1.); if (dR(g,-4.,5.,-3.,8.) || dR(g,3.,5.,4.,8.)) r = vec4(.3,.25,.22,1.); if (dR(g,-2.,6.,2.,7.)) r = vec4(.3,.25,.22,1.); if (dR(g,-3.,3.,3.,5.)) r = vec4(.97,.97,.97,1.); }
        else if (ch == 30) { if (dR(g,-4.,5.,-3.,12.) || dR(g,3.,5.,4.,12.) || dR(g,-3.,10.,3.,12.)) r = vec4(.35,.2,.1,1.); if (dR(g,-1.,6.,1.,7.)) r = vec4(.9,.3,.42,1.); if (dR(g,-2.,7.,-1.,8.) || dR(g,1.,7.,2.,8.)) r = vec4(0.,0.,0.,1.); }
        else if (ch == 17) { if (dR(g,-4.,4.,4.,12.)) r = vec4(.95,.95,.97,1.); if (dR(g,-3.,6.,3.,10.)) r = vec4(.95,.72,.2,1.); if (dR(g,-2.,8.,-1.,9.)) r = vec4(1.,.95,.7,1.); }
        else if (ch == 16) { vec3 yl = vec3(.95,.8,.1); if (dR(g,-4.,10.,4.,12.) || dR(g,-4.,5.,-3.,11.) || dR(g,3.,5.,4.,11.)) r = vec4(yl,1.); if (dR(g,-3.,7.,3.,9.)) r = vec4(.06,.06,.08,1.); if (dR(g,-3.,7.,-1.,9.) || dR(g,1.,7.,3.,9.)) r = vec4(.5,.8,1.,1.); }
        else { if (dR(g,-4.,10.,4.,11.)) r = vec4(rd,1.); if (dR(g,-4.,9.,4.,10.)) r = vec4(.6,.06,.08,1.); if (dR(g,-3.,8.,3.,9.)) r = vec4(.05,.05,.06,1.); if (dR(g,-1.,6.,1.,8.)) r = vec4(wht,1.); } }
      else if (ch == 9) { if (dR(g,-3.,10.,-2.,14.) || dR(g,-1.,10.,0.,15.) || dR(g,1.,10.,2.,13.) || dR(g,-4.,6.,-3.,11.) || dR(g,3.,6.,4.,11.)) r = vec4(.05,.04,.07,1.); if (dR(g,-3.,7.,0.,10.) || dR(g,1.,7.,4.,10.)) r = vec4(.97,.97,.9,1.); if (dR(g,-2.,8.,-1.,10.) || dR(g,2.,8.,3.,10.)) r = vec4(.9,.05,.08,1.); if (dR(g,-3.,4.,4.,6.)) r = vec4(.97,.97,.9,1.); if (dR(g,-3.,4.,4.,6.) && mod(g.x,2.) < 1.) r = vec4(.05,.02,.04,1.); if (dR(g,-3.,5.,4.,6.) && mod(g.x,2.) >= 1.) r = vec4(.97,.97,.9,1.); }
      else if (ch == 8) { if (dR(g,-4.,4.,4.,12.)) r = vec4(sh,1.); if (dR(g,-3.,6.,3.,10.)) r = vec4(.12,.3,.1,1.); if (dR(g,-2.,7.,2.,9.)) r = vec4(.5,1.,.25,1.); if (dR(g,-1.,7.,0.,8.)) r = vec4(1.); if (dR(g,-2.,4.,2.,5.)) r = vec4(.2,.2,.2,1.); }
      else { if (dR(g,-3.,10.,-1.,12.) || dR(g,1.,10.,3.,12.)) r = vec4(fur,1.); if (dR(g,-1.,5.,1.,8.)) r = vec4(.64,.46,.3,1.); if (dR(g,-1.,7.,1.,8.)) r = vec4(.03,.03,.03,1.); if (dR(g,-2.,8.,-1.,9.) || dR(g,1.,8.,2.,9.)) r = vec4(1.,.85,.1,1.); if (dR(g,-1.,5.,0.,6.) || dR(g,0.,5.,1.,6.)) r = vec4(1.); }
      if (!drvNoWheel) { if (dR(g,-5.,0.,5.,3.) && !dR(g,-4.,1.,4.,2.)) r = vec4(.07,.07,.08,1.); if (dR(g,-5.,2.,-4.,3.) || dR(g,4.,2.,5.,3.)) r = vec4(sk,1.); }
    } else {
      vec3 hair = ch == 0 ? red : ch == 1 ? vec3(.3,.38,.2) : ch == 2 ? vec3(.9,.85,.68) : ch == 3 ? vec3(.3,.2,.12) : ch == 4 ? vec3(.07,.06,.09) : ch == 5 ? vec3(.11,.11,.13) : ch == 6 ? bone : ch == 7 ? fur : ch == 8 ? sh : ch == 9 ? vec3(.05,.04,.07) : ch == 10 ? vec3(.3,.3,.33) : ch == 11 ? vec3(.05,.04,.05) : ch == 12 ? vec3(.6,.08,.08) : ch == 13 ? vec3(.05,.04,.05) : ch == 14 ? vec3(.12,.08,.06) : ch == 15 ? vec3(.85,.1,.1) : ch == 16 ? vec3(.95,.8,.1) : ch == 17 ? vec3(.95) : ch == 18 ? vec3(.7,.08,.12) : ch == 19 ? vec3(.05,.05,.06) : vec3(.35,.2,.1);
      if (dR(g,-5.,0.,5.,9.)) r = vec4(.22,.18,.16,1.); if (dR(g,-5.,0.,5.,3.)) r = vec4(sh,1.); if (dR(g,-1.,2.,1.,3.)) r = vec4(sk,1.); if (dR(g,-3.,3.,3.,8.)) r = vec4(hair,1.);
      if (ch == 0 && dR(g,-1.,3.,1.,9.)) r = vec4(.95,.95,.92,1.);
      if (ch == 1 && (dR(g,-4.,6.,4.,7.) )) r = vec4(.2,.26,.13,1.); if (ch == 1 && dR(g,-3.,3.,3.,6.)) r = vec4(sk,1.);
      if (ch == 2 && r.a > 0. && g.y < 9. && mod(g.y,2.) < 1.) r.rgb *= .76;
      if (ch == 3 && (dR(g,-3.,8.,3.,9.))) r = vec4(.86,.86,.9,1.); if (ch == 3 && dR(g,-4.,9.,4.,10.)) r = vec4(.97,.97,.97,1.);
      if (ch == 4 && (dR(g,-5.,2.,-3.,6.) || dR(g,3.,2.,5.,6.))) r = vec4(.07,.06,.09,1.);
      if (ch == 6 && dR(g,2.,5.,4.,7.)) r = vec4(red,1.);
      if (ch == 7 && (dR(g,-3.,8.,-1.,10.) || dR(g,1.,8.,3.,10.))) r = vec4(fur,1.);
    }
    return r; }
  /* the glass of a racing truck: a dim cab seen through it, with the driver, and two cartoon streaks of shine slanting across */
  
  /* the animated driver on its card: q is in the drawing's pixels (x across the card, y up from the seat); see drivers.js */
  float segD(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.); return length(pa - ba * h); }
  /* the Deluxe drivers: the owner's 64x64 art, one frame per character (row) and face (column), about 9 mm a pixel, hands at the belt line */
  vec4 drvDeluxe(vec2 p, float squash){ vec2 d = (p * .04 + vec2(0., .07)) / .009; d.x = d.x / squash + 32.; if (d.x < 0. || d.x >= 64. || d.y < 0. || d.y >= 64.) return vec4(0.);
    ivec2 t = ivec2(int(d.x) + int(uDrvT.z + .5) * 64, int(uDrvT.y + .5) * 64 + 63 - int(d.y)); return texelFetch(uDrvTex, t, 0); }
  /* the three-quarter drawing (uDrvT.w = row * 128 + column + 1): drawn turned to his left; mirrored when he is seen from the other side */
  vec4 drvDeluxe34(vec2 p){ vec2 d = (p * .04 + vec2(0., .07)) / .009; d.x += 32.; if (uDrvA.z < 0.) d.x = 63.99 - d.x; if (d.x < 0. || d.x >= 64. || d.y < 0. || d.y >= 64.) return vec4(0.);
    float v = uDrvT.w - 1., r = floor(v / 128.), f = v - r * 128., band = floor(f / 35.); return texelFetch(uDrvTex, ivec2(int(d.x) + int(f - band * 35.) * 64, int(r + band * 21.) * 64 + 63 - int(d.y)), 0); }
  /* the driver thrown out of the truck (uDrvA.w 2 flying, 3 landed): face on, screaming, arms and legs flailing on uDrvB.xy */
  /* covered in what they landed in: blotches of uDrvD.rgb over uDrvD.w of the body, shaded a little pixel to pixel */
  vec3 drvCoat(vec3 c, vec2 px){ if (uDrvD.w <= 0.) return c; vec2 b = floor(px / 2.); float n = fract(sin(dot(b, vec2(12.9898, 78.233))) * 43758.5453), m = fract(sin(dot(floor(px), vec2(39.3468, 11.135))) * 24634.6345);
    float k = (n * .7 + m * .3); return k < uDrvD.w ? uDrvD.rgb * (.82 + .3 * m) : c; }
  /* landed (Deluxe art, sheet 'Section 5'): a whole lying body, 64 px ≈ 1.5 m, the cell's ground line (7 px up) on the ground; uDrvB.x < 0 mirrors it */
  /* uDrvT.x = 2: the second sheet (Section 8 flying bodies, Section 9 torsos); uDrvC.w > 0: the cell's height that sits on the anchor (32 = the middle, for a flier) */
  vec4 drvBody(vec2 p){ vec2 d = vec2(p.x * .04 / .024 * (uDrvB.x < 0. ? -1. : 1.) + 32., p.y * .04 / .024 + (uDrvC.w > .5 ? uDrvC.w : 7.)); if (d.x < 0. || d.x >= 64. || d.y < 0. || d.y >= 64.) return vec4(0.);
    ivec2 tc = ivec2(int(d.x) + int(uDrvT.z + .5) * 64, int(uDrvT.y + .5) * 64 + 63 - int(d.y)); vec4 c = uDrvT.x > 1.5 ? texelFetch(uDrvTex2, tc, 0) : texelFetch(uDrvTex, tc, 0); return c.a > .5 ? vec4(drvCoat(c.rgb, d), 1.) : vec4(0.); }
  vec4 drvFly(vec2 s, int ch){ vec2 g = floor(s); vec4 r = vec4(0.); bool fly = uDrvA.w < 2.5; vec3 sk = dSk(ch), mo = vec3(.45,.15,.12);
    bool dlx = uDrvT.x > .5, limbs = uDrvE.w < .5;   /* uDrvE.w = 1: the head and shoulders only (the ragdoll draws its own body) */
    vec3 pants = dlx ? uDrvF.rgb : vec3(.16,.17,.24), arm = rtDrv(vec2(0., 1.), ch, 1).rgb, hand = rtDrv(vec2(-5., 2.), ch, 1).rgb;
    float l1 = fly ? .55 * uDrvB.x : .15 * uDrvB.x, l2 = fly ? .55 * uDrvB.y : -.15 * uDrvB.x;
    if (limbs && (segD(s, vec2(-2., .5), vec2(-2.6 - 2.2 * sin(l1), -6.5 + abs(l1))) < .95 || segD(s, vec2(2., .5), vec2(2.6 + 2.2 * sin(l2), -6.5 + abs(l2))) < .95)) r = vec4(drvCoat(pants, s * 2.), 1.);
    /* the Deluxe flier's arms, in its own shirt and hands, flailing out from behind the shoulders (still once he has died in the air) */
    if (dlx && limbs && uDrvG.w < .5) { float a1 = fly ? 2.3 + 1.1 * uDrvB.x : 3.6, a2 = fly ? .84 - 1.1 * uDrvB.y : -.46; vec2 sL = vec2(-4.6, 3.2), sR = vec2(4.6, 3.2), hL = sL + 5.2 * vec2(cos(a1), sin(a1)), hR = sR + 5.2 * vec2(cos(a2), sin(a2));
      if (segD(s, sL, hL) < .9 || segD(s, sR, hR) < .9) r = vec4(drvCoat(uDrvE.rgb, s * 2.), 1.); if (distance(s, hL) < 1.2 || distance(s, hR) < 1.2) r = vec4(drvCoat(uDrvG.rgb, s * 2.), 1.); }
    if (uDrvT.x > .5) { vec4 dl = drvDeluxe(s, 1.); if ((s.y * .04 + .07) / .009 < 15.) dl.a = 0.;   /* out of the truck: the steering wheel and the hands on it (the bottom of the drawing) are cut off */
      if (dl.a > .5) { r = vec4(drvCoat(dl.rgb, (s * .04 + vec2(0., .07)) / .009), 1.);
        if (!fly || uDrvC.z > .5) { vec2 d = (s * .04 + vec2(0., .07)) / .009; d.x += 32.; for (int k = 0; k < 2; k++) { vec2 e = d - vec2(k == 0 ? 24. : 40., 37.);
            if (max(abs(e.x), abs(e.y)) < 5.5) { vec4 sk = texelFetch(uDrvTex, ivec2(int(32. + (k == 0 ? -9. : 9.)) + int(uDrvT.z + .5) * 64, int(uDrvT.y + .5) * 64 + 63 - 29), 0); r.rgb = sk.a > .5 ? sk.rgb : vec3(.9,.8,.7); }
            if (max(abs(e.x), abs(e.y)) < 5. && (abs(e.x - e.y) < 1.3 || abs(e.x + e.y) < 1.3)) r.rgb = vec3(.04); } }
        return r; } return r; }
    drvNoWheel = true; vec4 d = rtDrv(g, ch, 1); drvNoWheel = false; if (d.a > .5) r = d;
    if (fly && r.a > .5 && g.y >= 4. && g.y < 8. && abs(g.x + .5) < 1.6 && (distance(r.rgb, sk) < .03 || distance(r.rgb, mo) < .03)) r.rgb = vec3(.12,.03,.04);   /* the scream */
    if (!fly && r.a > .5 && g.y >= 6. && g.y < 9.) { vec2 e1 = g - vec2(-3., 7.), e2 = g - vec2(1., 7.); if ((abs(e1.x) <= 1. && abs(e1.y) <= 1. && abs(abs(e1.x) - abs(e1.y)) < .5) || (abs(e2.x) <= 1. && abs(e2.y) <= 1. && abs(abs(e2.x) - abs(e2.y)) < .5)) r.rgb = vec3(.04); }   /* X eyes */
    if ((ch == 5 || ch == 6) && r.a > .5 && abs(g.x + .5) < 2.6 && g.y >= 3. && g.y < 6.) r.rgb = g.y == 5. ? vec3(.03) : (mod(g.x, 2.) < 1. ? vec3(.15) : vec3(.94,.93,.86));
    float a1 = fly ? 2.3 + 1.1 * uDrvB.x : 3.6, a2 = fly ? .84 - 1.1 * uDrvB.y : -.46;
    vec2 sL = vec2(-4.2, 3.), sR = vec2(4.2, 3.), hL = sL + 5. * vec2(cos(a1), sin(a1)), hR = sR + 5. * vec2(cos(a2), sin(a2));
    if (segD(s, sL, hL) < .7 || segD(s, sR, hR) < .7) r = vec4(arm, 1.); if (distance(s, hL) < 1. || distance(s, hR) < 1.) r = vec4(hand, 1.);
    if (r.a > .5) r.rgb = drvCoat(r.rgb, s * 2.); return r; }
  vec4 drvBill(vec2 q, int chIn){ int sec = int(uDrvA.x + .5); if (uDrvT.w < -.5) sec = min(sec, 1);   /* your own driver (kit-drawn, front only): seen from the side or behind he is still his drawing, not a stand-in */
    if (uDrvA.w > 3.5) return drvBody(q); if (uDrvA.w > 1.5) return drvFly(q, chIn); bool pas = uDrvA.w > .5; int ch = pas ? 30 : chIn; float st = pas ? 0. : uDrvB.x;
    vec2 p = vec2(q.x, q.y - uDrvB.z); p.x -= uDrvB.y * clamp((p.y + 2.) / 12., 0., 1.);                       /* bounce, then lean from the hips */
    { float hs = uDrvT.x > .5 && sec <= 1 ? 3.2 : 4.5, hk = uDrvT.x > .5 && sec <= 1 ? .5 : 1.; if (p.y >= hs) { vec2 ph = p - vec2(uDrvB.w, uDrvC.x) * hk; if (ph.y >= hs) p = ph; } }                           /* the head bobbles on its own */
    if (sec <= 1 && !pas) p.x -= st * (p.y < 4.5 ? .6 : .35);                                                    /* the body turns into the corner */
    /* Deluxe, seen from the front, at the wheel: his drawing without its own wheel, a touch further back in the seat, bouncing on his springs;
       the wheel in front of him stays put with the truck and turns with the steering, his hands on it and his arms reaching from his shoulders */
    if (uDrvT.x > .5 && sec <= 1 && uDrvT.w < .5 && !pas) { vec2 pd = p; if (sec == 1) pd.x -= uDrvA.z * .5 * clamp((pd.y - 3.) / 6., 0., 1.); vec2 pb = vec2(pd.x / .9, (pd.y - 7.) / .9 + 7.); vec4 dl = drvDeluxe(pb, sec == 1 ? .86 : 1.); if ((pb.y * .04 + .07) / .009 < 15.) dl.a = 0.;
      vec4 r = dl.a > .5 ? vec4(dl.rgb, 1.) : vec4(0.);
      /* a plain body in his shirt colour from under the drawing straight down behind the dashboard, so he is not a floating head when he bounces */
      /* his body under the drawing: the Section 9 torso (shoulders, chest and lap) when there is one (uDrvTorso.x = its column on the second sheet), else plain shirt colour */
      if (r.a < .5 && uDrvTorso.x > 19.5) { vec2 dd = (pb * .04 + vec2(0., .07)) / .009; dd.x = dd.x / (sec == 1 ? .86 : 1.) + 32.; float ty = 15. - dd.y;
        if (dd.x >= 0. && dd.x < 64. && ty >= 0. && ty < 64.) { vec4 tc = texelFetch(uDrvTex2, ivec2(int(dd.x) + int(uDrvTorso.x + .5) * 64, int(uDrvTorso.y + .5) * 64 + int(ty)), 0); if (tc.a > .5) r = vec4(tc.rgb, 1.); } }
      else if (r.a < .5 && abs(pb.x) < 5.2 - max(0., pb.y - 1.2) * .6 && pb.y < 2.2 && pb.y > -13.) r = vec4(uDrvE.rgb * (.82 + .06 * step(abs(pb.x), 1.)), 1.);
      float a = st * 1.4, fx = uDrvE.w, fz = clamp(abs(uDrvG.w), .18, 1.);
      /* the wheel where it really is: out in front of him toward the windscreen (fx = how far the truck's forward points across the picture),
         and seen at the angle you are looking from (fz: face-on from straight ahead, narrow from the side); tilted back toward him, so a little flattened */
      float fw = uDrvF.w; bool wflat = mod(fw, 2.) > .5, noR = mod(floor(fw / 2.), 2.) > .5, noL = floor(fw / 4.) > .5;   /* the face drawing uses his right hand / left hand: leave that one off the wheel */
      float rx = 4.4 * fz, ry = wflat ? .6 : 3.2; vec2 c = vec2(8.5 * fx, wflat ? -.2 : .6), d = q - c, dn = d / vec2(rx, ry); float e = length(dn);
      vec2 hL = c + vec2(rx * cos(.45 + a), ry * sin(.45 + a)), hR = c + vec2(rx * cos(2.69 + a), ry * sin(2.69 + a));
      vec2 bo = vec2(uDrvB.y * .45 + st * .35, uDrvB.z), sL = vec2(3.6, 3.) + bo, sR = vec2(-3.6, 3.) + bo;
      if ((!noL && segD(q, sL, hL) < .8) || (!noR && segD(q, sR, hR) < .8)) r = vec4(uDrvE.rgb, 1.);
      if (e > .82 && e < 1.14) r = vec4(.07,.07,.08,1.); if (e < .82 && abs(-dn.x * sin(a) + dn.y * cos(a)) < .14) r = vec4(.2,.2,.22,1.); if (e < .2) r = vec4(.13,.13,.15,1.);
      if ((!noL && distance(q, hL) < 1.05) || (!noR && distance(q, hR) < 1.05)) r = vec4(uDrvG.rgb, 1.); return r; }
    if (uDrvT.x > .5 && sec == 1 && uDrvT.w > .5) { vec4 dl = drvDeluxe34(p); return dl.a > .5 ? vec4(dl.rgb, 1.) : vec4(0.); }
    if (uDrvT.x > .5 && sec <= 1) { vec2 pd = p; if (sec == 1) pd.x -= uDrvA.z * .5 * clamp((pd.y - 3.) / 6., 0., 1.); vec4 dl = drvDeluxe(pd, sec == 1 ? .86 : 1.); return dl.a > .5 ? vec4(dl.rgb, 1.) : vec4(0.); }
    int view = sec <= 1 ? 1 : sec == 2 ? 0 : 2; vec2 s = p;
    if (sec == 1 || sec == 3) s.x /= .86;
    if (sec == 1 && s.y >= 5. && s.y < 10. && abs(s.x) < 2.6) s.x -= uDrvA.z;                                    /* three-quarter: the face turned toward the truck's nose */
    if (sec >= 3 && s.y < 4.5 && !pas) s.y += st * .9 * clamp(s.x / 5., -1., 1.);                               /* from behind: the shoulders tip with the wheel */
    if (sec == 2) s.x = 6. + uDrvA.y * s.x;
    vec2 g = floor(s); drvNoWheel = true; vec4 r = rtDrv(g, ch, view); drvNoWheel = false;
    vec3 sk = dSk(ch), dkE = vec3(.08,.07,.07), mo = vec3(.45,.15,.12); int ex = int(uDrvC.y + .5);
    /* faces: blink, glance, gasp, grin; the skulls drop their jaws instead */
    if (r.a > .5 && g.y >= 4. && g.y < 11.) { bool eye = distance(r.rgb, dkE) < .03;
      if (uDrvC.z > .5 && eye && g.y >= 6.) r.rgb = sk * .78;
      if (view == 1 && uDrvC.w != 0. && g.y == 7. && uDrvC.z < .5) { vec4 a2 = rtDrv(g - vec2(uDrvC.w, 0.), ch, 1); if (distance(a2.rgb, dkE) < .03) r.rgb = dkE; else if (eye) r.rgb = sk; }
      if (view == 1 && ex > 0) { bool face = distance(r.rgb, sk) < .03 || distance(r.rgb, mo) < .03;
        if (ex == 1 && face && g.x >= -1. && g.x < 1. && g.y >= 5. && g.y < 7.) r.rgb = vec3(.12,.03,.04);
        if (ex == 2 && face && g.x >= -2. && g.x < 2. && g.y == 6.) r.rgb = vec3(.97);
        if (ex == 2 && face && g.x >= -2. && g.x < 2. && g.y == 5.) r.rgb = vec3(.4,.08,.08);
        if ((ch == 5 || ch == 6) && abs(g.x + .5) < 2.6) { if (g.y == 5.) r.rgb = vec3(.03); if (g.y == 4.) r.rgb = mod(g.x, 2.) < 1. ? vec3(.15) : vec3(.94,.93,.86); } }
      if (view == 0 && ex > 0 && g.x >= 8. && g.x < 10. && g.y == 5. && distance(r.rgb, sk) < .05) r.rgb = vec3(.12,.03,.04); }
    if (pas) return r;
    /* the wheel, the arms and the hands, turned by the real steering */
    float a = st * 1.4;
    if (view == 1) { vec3 arm = rtDrv(vec2(0., 1.), ch, 1).rgb, hand = rtDrv(vec2(-5., 2.), ch, 1).rgb; vec2 c = vec2(0., 1.6), d = s - c, dn = d / vec2(4.8, 1.7); float e = length(dn);
      vec2 hL = c + vec2(4.8 * cos(.5 + a), 1.7 * sin(.5 + a)), hR = c + vec2(4.8 * cos(2.64 + a), 1.7 * sin(2.64 + a));
      if (segD(s, vec2(3.4, 3.5), hL) < .62 || segD(s, vec2(-3.4, 3.5), hR) < .62) r = vec4(arm, 1.);
      if (e > .8 && e < 1.15) r = vec4(.07,.07,.08,1.); if (e < .8 && abs(-dn.x * sin(a) + dn.y * cos(a)) < .14) r = vec4(.16,.16,.18,1.);
      if (all(equal(g, floor(hL))) || all(equal(g, floor(hR)))) r = vec4(hand, 1.); }
    else if (view == 0) { drvNoWheel = false; vec3 arm = rtDrv(vec2(11., 2.), ch, 0).rgb, hand = rtDrv(vec2(14., 2.), ch, 0).rgb; drvNoWheel = false;
      float aN = uDrvA.z > 0. ? 2.64 - a : .5 - a, aF = uDrvA.z > 0. ? .5 - a : 2.64 - a; vec2 h = vec2(14., 3. + 2. * sin(aN)), hf = vec2(15., 3. + 2. * sin(aF));
      if (all(equal(g, floor(hf)))) r = vec4(hand * .6, 1.);
      if (segD(s, vec2(8.6, 3.2), h) < .6) r = vec4(arm, 1.);
      if (s.x >= 14.5 && s.x < 15.5 && s.y >= .8 && s.y < 5.2) r = vec4(.07,.07,.08,1.);
      if (all(equal(g, floor(h)))) r = vec4(hand, 1.); }
    else { vec3 arm = rtDrv(vec2(0., 1.), ch, 1).rgb; float yR = 1.2 + 1.2 * sin(.5 - a), yL = 1.2 + 1.2 * sin(2.64 - a);
      if ((g.x == 5. && (g.y == floor(yR) || g.y == floor(yR) + 1.)) || (g.x == -6. && (g.y == floor(yL) || g.y == floor(yL) + 1.))) r = vec4(arm * .85, 1.); }
    return r; }
  vec3 rtGlass(vec3 P, int ch){ vec3 N = cross(dFdx(P), dFdy(P)); float nl = length(N); N = nl > 1e-9 ? N / nl : vec3(0.,0.,1.);
    vec3 col = mix(vec3(.05,.08,.1), vec3(.2,.3,.38), clamp((P.y - 1.3) * 1.2, 0., 1.)); vec4 d = vec4(0.);
    if (abs(N.z) > .6 && abs(P.z) > .74 && P.x > -.4 && P.x < .4 && P.y > 1.4) d = rtDrv(floor(vec2(P.x + .37, P.y - 1.43) / .04), ch, 0);
    else if (abs(N.x) > .5 && P.x > .3) d = rtDrv(floor(vec2((-P.z + .8) / .04 - 30., (P.y - 1.46) / .04)), ch, 1);
    else if (abs(N.x) > .5 && P.x < -.3) d = rtDrv(floor(vec2((P.z + .63) / .04 - 6., (P.y - 1.48) / .04)), ch, 2);
    col = mix(col, d.rgb * .92, d.a); if(uTruckRefl<.5) return col; float f = fract((P.x * 1.4 + P.y * 2. + P.z * .8) * 1.6);
    if (f < .13) col = mix(col, vec3(1.), .32); else if (f > .22 && f < .27) col = mix(col, vec3(1.), .22);
    return col; }
  /* a four-point cartoon glint */
  float rtStar(vec2 s, float k){ return (abs(s.x) < k && abs(s.y) < k && abs(s.x) * abs(s.y) < k * k * .045) ? 1. : 0.; }
  /* shade and shine on the paint: darker toward the sills, lighter on top, door seams and handles, a bright line along the belt, glints */
  vec3 rtFx(vec3 pc, vec3 P){ float y = P.y - .12, az = abs(P.z); bool side = az > .9;
    if (uPaint.w > 1.5) { vec3 Nn = cross(dFdx(P), dFdy(P)); Nn /= max(length(Nn), 1e-9); side = abs(Nn.z) > .5 && az > .7 && y < 1.27; if (!side && abs(Nn.y) < .5) return pc; }
    if (side) { pc *= mix(.74, 1.04, smoothstep(.5, 1.12, y));
      if (y > .56 && y < 1.24) { if (abs(P.x + .47) < .012 || abs(P.x - .47) < .012) pc *= .5; if (P.x > -.34 && P.x < -.2 && y > 1.0 && y < 1.045) pc = vec3(.85,.87,.92); }
      if (y > 1.13 && y < 1.17) pc = mix(pc, vec3(1.), .3); if (y > .56 && y < .6) pc *= .7;
      if (rtStar(vec2(P.x - 1.75, y - 1.0), .15) > .5) pc = vec3(1.); }
    else if (P.y > 1.3) { pc *= 1.07; if (rtStar(vec2(P.x - 1.75, P.z - (P.z > 0. ? .5 : -.5)), .17) > .5 && P.x > 1.0) pc = vec3(1.); if (P.y > 1.95 && rtStar(vec2(P.x + .05, abs(P.z) - .3), .14) > .5) pc = vec3(1.); }
    return pc; }
  /* the lamps, chrome and grille of a racing truck */
  vec3 rtDetail(vec3 c, float m, vec3 P, int ch, bool hi){ float y = P.y - .12;
    if (m == 95.) { vec4 d = drvBill(P.xy, ch); if (d.a < .5) discard; return min(d.rgb * (uDrvT.x > .5 && uDrvA.x < 1.5 ? 1.12 : 1.6), vec3(1.)); }
    if (m == 91.) { vec4 d = rtDrv(floor(vec2(P.x + .37, P.y - 1.43) / .04), ch, 0); if (d.a < .5) discard; return min(d.rgb * 1.6, vec3(1.)); }
    if (m == 93.) { if (ch != 18) discard; vec4 d = rtDrv(floor(vec2(P.x + .37, P.y - 1.43) / .04), 30, 0); if (d.a < .5) discard; return min(d.rgb * 1.6, vec3(1.)); }
    if (m == 94.) { if (ch != 18) discard; vec4 d = gl_FrontFacing ? rtDrv(floor(vec2((P.z - .36) / .04, (P.y - 1.46) / .04)), 30, 1) : rtDrv(floor(vec2((P.z - .36) / .04, (P.y - 1.48) / .04)), 30, 2); if (d.a < .5) discard; return min(d.rgb * 1.6, vec3(1.)); }
    if (m == 92.) { vec4 d = gl_FrontFacing ? rtDrv(floor(vec2((-P.z + .8) / .04 - 30., (P.y - 1.46) / .04)), ch, 1) : rtDrv(floor(vec2((P.z + .63) / .04 - 6., (P.y - 1.48) / .04)), ch, 2); if (d.a < .5) discard; return min(d.rgb * 1.6, vec3(1.)); }
    if (m == 3. && hi) { if ((int(gl_FragCoord.x) & 1) != 0 || (int(gl_FragCoord.y) & 1) != 0) discard;   /* one pixel in four is glass: the cab and its people show clearly */ if(uTruckRefl<.5) return vec3(.1,.17,.22); float f = fract((P.x * 1.4 + P.y * 2. + P.z * .8) * 1.6); return mix(vec3(.1, .17, .22), vec3(.8, .9, .95), (f < .13 ? .5 : 0.) + (f > .22 && f < .27 ? .35 : 0.)); }
    if (m == 3.) return rtGlass(P, ch);
    if (uPaint.w > 1.5) { if (m == 10. && P.x > 2.6 && abs(P.z) < .46 && P.y > .88 && P.y < 1.16) c = mix(c, vec3(.5,.52,.56), step(.55, fract(P.y * 24.)) * step(.2, fract(P.z * 9.))); return c; }
    if (m == 4. && P.x > 2.4) { vec2 q = vec2((abs(P.z) - .72) / .1, (P.y - (P.y > 1.16 ? 1.23 : 1.09)) / .055); float e = max(abs(q.x), abs(q.y)); c = vec3(1.,.96,.8);
      if (e > .78) c = vec3(.5,.52,.56); else if (e > .6) c = vec3(.95,.8,.48); else if (q.x > -.45 && q.x < -.05 && q.y > .05 && q.y < .55) c = vec3(1.); else if (q.x > .1 && q.x < .3 && q.y > -.5 && q.y < -.3) c = vec3(1.,1.,.92); }
    else if (m == 5. && P.x < -2.5) { vec2 q = vec2((abs(P.z) - .83) / .07, (P.y - 1.14) / .16); float e = max(abs(q.x), abs(q.y)); c = q.y < -.35 ? vec3(.93,.93,.88) : q.y < .3 ? vec3(.98,.55,.1) : vec3(.88,.1,.08);
      if (q.y > .3 && fract(q.y * 5.) < .14) c *= .8; if (q.x > -.6 && q.x < -.1 && q.y > .5 && q.y < .8) c = vec3(1.,.8,.78); if (e > .82) c = vec3(.25,.04,.04); }
    else if (m == 2. && abs(P.x) > 2.5 && P.y > .7 && P.y < .98) { c = P.y > .9 ? vec3(.98,.98,1.) : P.y < .8 ? c * .6 : c; }
    else if (m == 10. && P.x > 2.5 && abs(P.z) < .62 && P.y > 1.0 && P.y < 1.32) { c = mix(c, vec3(.56,.58,.64), step(.5, fract(P.y * 22.))); }
    return c; }
  /* ---- the street's surfaces, drawn pixel by pixel in world space: asphalt, slabs, brick, awning cloth, brownstone, car paint ---- */
  uniform float uStWet; uniform float uStY; uniform vec3 uStCam;
  float sn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h3(vec3(i,1.)), h3(vec3(i+vec2(1,0),1.)), f.x), mix(h3(vec3(i+vec2(0,1),1.)), h3(vec3(i+vec2(1,1),1.)), f.x), f.y); }
  float sfb(vec2 p){ return sn2(p)*.55 + sn2(p*2.13+7.1)*.3 + sn2(p*4.41+3.3)*.15; }
  float bandv(float x, float w, float fx){ return mix(x < w ? 1. : 0., w, smoothstep(.45, 1.1, fx / w)); }   /* a line that becomes its average once it's thinner than a pixel: no moire */
  vec3 street(vec3 c, float m){
    const float PX = 24.; vec3 W = vW, cell = floor(W * PX); float g = h3(cell), dc = length(W - uStCam);
    /* when a detail pixel is smaller than a screen pixel it would shimmer: fade the fine grain, specks and hairline cracks out */
    float fw = length(fwidth(W)) * PX, aa = 1. - smoothstep(.3, .9, fw); g = mix(.5, g, aa);
    vec3 N = normalize(cross(dFdx(vW), dFdy(vW))); vec3 c0 = c;
    float hy = W.y - uStY;
    if (m == 61.) { vec2 p = (cell.xz + .5) / PX;                                                          /* asphalt */
      c *= .8 + g * .32; if (g > .972) c = c * 1.5 + .03;                                                  /* aggregate, the odd pale stone */
      c *= mix(1., .58, smoothstep(.6, .76, sfb(p * .35)));                                                 /* oil and water stains */
      float tr = min(min(abs(p.x - 410.3), abs(p.x - 411.7)), min(abs(p.x - 413.3), abs(p.x - 414.7))); c *= mix(.86, 1., smoothstep(.12, .32, tr));   /* worn tyre lanes */
      if (abs(sfb(p * .55 + 11.) - .5) < .011) c = c * .42;                                                 /* sealed cracks */
      if (abs(sfb(p * 1.7 + 4.) - .5) < .006) c = c * .6; }
    else if (m == 62. || m == 67. || m == 65.) { vec2 p = abs(N.y) > .5 ? (cell.xz + .5) / PX : (abs(N.x) > abs(N.z) ? (cell.zy + .5) / PX : (cell.xy + .5) / PX);   /* concrete slabs, the kerb, brownstone */
      c *= .84 + g * .24; c *= mix(1., .68, smoothstep(.58, .76, sfb(p * .9 + 3.)));
      if (h3(floor(W * PX * .5) + .3) > .993 && N.y > .5) c = vec3(.07, .066, .062);                          /* old gum */
      if (abs(sfb(p * 1.25 + 5.) - .5) < .012) c *= mix(1., .45, aa);                                       /* cracks (gone when they'd shimmer) */
      if (m == 65.) { if (abs(sfb(p * 2.6 + 9.) - .5) < .016) c *= mix(1., .55, aa); c *= mix(1., .7, smoothstep(.55, .8, sfb(p * 3. + 1.))); if (N.y < .5) c *= .78; }   /* chipped, stained stone; the risers darker */
      if (m == 67.) c *= mix(.6, 1., smoothstep(0., .14, hy));
      /* the sidewalk, close up: 1.5 m slabs on the pixel grid, each its own shade, scored down the middle; joints full of grime and the odd weed; cracked and heaved slabs; covers and grates */
      if (m == 62. && N.y > .5) { vec2 pc = (cell.xz + .5) / PX, sl = pc / 1.5, f = fract(sl), id = floor(sl), fs = fwidth(W.xz / 1.5); float hs = h3(vec3(id, 11.)), kb = 1. - smoothstep(.3, .9, max(fs.x, fs.y) * 8.);
        c *= mix(.95, .8 + hs * .3, kb);
        float jt = max(bandv(f.x, .03, fs.x), bandv(f.y, .03, fs.y)), sc = bandv(fract(sl.y * 2. + .5), .012, fs.y * 2.) * .55;
        if (hs > .86 && aa > .5 && abs(f.x - f.y * .8 - .1 + (sfb(pc * 6.) - .5) * .12) < .02) c *= .45;                                   /* a cracked slab */
        if (hs < .07) c *= mix(1., .62, (1. - smoothstep(.0, .25, f.y)) * kb);                                                           /* one heaved up, its edge in shadow */
        vec3 jc = c * .3; if (aa > .5 && h3(vec3(floor(pc * 8.), 3.)) > .94) jc = vec3(.06, .085, .035);                                 /* weeds in the cracks */
        c = mix(c, jc, jt); c *= 1. - sc * .35;
        if (h3(vec3(floor(sl / vec2(1., 6.)), 21.)) > .82 && length((f - .5) * vec2(1.5, 1.5)) < .42) {                                  /* a round cover: ring, grid, rust */
          vec2 o = (f - .5) * 1.5; float r = length(o); c = r > .38 ? vec3(.07, .065, .06) : vec3(.15, .14, .13) * (.8 + .4 * step(.5, fract(dot(floor(o * 9.), vec2(1., 1.)) * .5)));
          c = mix(c, vec3(.22, .11, .05), smoothstep(.55, .8, sfb(pc * 3.)) * .7); }
        else if (h3(vec3(id, 31.)) > .93 && f.x < .45 && f.y > .2 && f.y < .8) { c = vec3(.05) + vec3(.14, .13, .12) * step(.5, fract(pc.y * 8.)); }   /* a grate by the kerb */
        c *= mix(1., .62, smoothstep(.62, .82, sfb(pc * .7 + 5.))); }   /* old stains, drips from the awnings */
      }
    else if (m == 63.) { if (N.y > .6) { c = vec3(.085, .08, .078) * (.8 + g * .4); return c; }        /* tar on the roofs */
      const float BP = 32.; vec2 p = abs(N.x) > abs(N.z) ? vec2(W.z, W.y) : vec2(W.x, W.y); vec2 q = floor(p * BP);
      float row = floor(q.y / 3.); float bx = floor((q.x + mod(row, 2.) * 4.) / 8.); vec2 bid = vec2(bx, row);
      bool mortar = mod(q.y, 3.) < 1. || mod(q.x + mod(row, 2.) * 4., 8.) < 1.;
      float hb = h3(vec3(bid, 5.)); vec3 brick = c * (.72 + hb * .42); if (hb > .9) brick *= vec3(.8, .62, .6); else if (hb < .08) brick = brick * .55;   /* a sooty one, a burnt one */
      /* no moire: once a mortar line is thinner than a screen pixel it blends into the bricks' average; once a whole brick is, the bricks blend too */
      float fB = length(fwidth(p)) * BP, aM = 1. - smoothstep(.3, .85, fB), aBr = 1. - smoothstep(1.6, 4., fB);
      vec3 mortC = mix(c, vec3(.2, .19, .17), .6) * .78, brC = mix(c * .9, brick * (.92 + h3(vec3(q, 2.)) * .14 * aM), aBr);
      c = mix(mix(brC, mortC, .36), mortar ? mortC : brC, aM);
      float pt = sfb(p * .22 + 2.); if (pt > .7) { c = mix(c, vec3(.3, .27, .24) * (.86 + g * .2), smoothstep(.7, .74, pt)); if (pt > .82) c *= .7; }   /* old stucco, peeling */
      c *= mix(1., .58, smoothstep(.42, .8, sfb(vec2(p.x * 3., p.y * .22))));                                 /* streaks of grime run down from the sills */
      c *= mix(.55, 1., smoothstep(0., 1.8, hy));                                                           /* soot and splash low down */
      c *= 1. - uStWet * .28 * (.45 + .55 * sfb(vec2(p.x * 2., p.y * .3 - 4.))); }
    else if (m == 64.) { vec2 p = vec2(W.z + W.x, W.y * 2.); c = mix(c, vec3(dot(c, vec3(.333))), .22) * .9;   /* awning cloth, faded */
      c *= .92 + mod(cell.x + cell.y + cell.z, 2.) * .08;
      c *= mix(1., .6, smoothstep(.55, .72, sfb(p * 1.6)));                                                 /* water stains */
      c *= mix(1., .74, smoothstep(.58, .7, sfb(vec2(p.x * 7., p.y * .6))));                                /* runs */
      if (uStCam.y < W.y) { c *= .5; c *= mix(1., .55, step(.56, sfb(p * 2.4 + 6.))); }                     /* underneath: dark, patchy with mildew */
      c *= 1. - uStWet * .32; }
    else if (m == 66.) { c = pow(c, vec3(2.1)) * 1.15;                                                  /* an S-curve on the paint: deep, rich colour, dark darks */
      if (N.y < .5) c *= mix(.32, .78, smoothstep(.25, 1., hy)); else c *= .8;                           /* the sides fall away into shadow, the top holds the light */
      c *= mix(.5, 1., smoothstep(.2, .7, hy)) ; c += vec3(.02, .018, .014) * (1. - smoothstep(.2, .7, hy));   /* road grime up the doors */
      if (g > .94) c *= .72; if (sfb((cell.xz + cell.yy) / PX * 1.5) > .78) c = mix(c, vec3(.26, .13, .06), .75);      /* specks, rust */
      c *= 1. - uStWet * .3; }
    else if (m == 68.) { vec3 q = floor(vec3(vW.x * 40., vW.y * 40. + uTime * (N.y > .5 ? 0. : .9) * h3(floor(vW * 8.)), vW.z * 40.));   /* car glass: near black, beaded with rain that runs down the windows */
      c = vec3(.018, .021, .026); if (uStWet > .05 && h3(q) > 1. - .03 * uStWet) c = vec3(.12, .13, .15); }
    /* ---- inside his building: everything old, dark and coming apart ---- */
    else if (m == 69.) { vec2 p = abs(N.x) > abs(N.z) ? vec2(W.z, W.y) : vec2(W.x, W.y); float lh = mod(W.y - uStY - .15, 3.2);   /* plaster walls */
      c *= .86 + g * .16; c *= mix(1., .72, smoothstep(.45, .8, sfb(p * .7)));                                                 /* blotchy, repainted too many times */
      float ws = sfb(vec2(p.x * .55, 3.1)); if (ws > .5) { float d = 3.05 - lh, dep = (ws - .5) * 7.; if (d < dep) { c = mix(c, c * vec3(.62, .5, .34), .7); if (fract(d * 3.5 + sfb(p * 2.) * .6) < .1) c *= .62; } }   /* water stains running down from the ceiling */
      float pe = sfb(p * 1.05 + 9.); if (pe > .69) { if (pe < .705) c = vec3(.42, .4, .35) * (.8 + g * .3); else c = aa < .5 ? vec3(.17, .12, .08) : mod(floor(p.y * 26.), 3.) < 1. ? vec3(.05, .04, .03) : vec3(.27, .19, .12) * (.75 + g * .4); }   /* plaster fallen off: the lath behind */
      if (aa > .5 && (abs(sfb(p * 1.9 + 2.) - .5) < .008 || abs(sfb(p * 3.7 + 7.) - .5) < .005)) c *= .4;                                   /* cracks */
      c *= mix(.42, 1., smoothstep(0., .45, lh)); c *= mix(1., .82, smoothstep(.9, 1.0, lh) * (1. - smoothstep(1.3, 1.4, lh)) * sfb(p * 4.));   /* filth along the floor, scuffs at hand height */
      if (aa > .5 && lh > 2.4 && h3(floor(W * PX * .5) + 9.) > 1.15 - (lh - 2.4) * .5 * sfb(p * 3.)) c *= vec3(.45, .52, .4); }              /* black mould creeping down from the ceiling */
    else if (m == 70.) { vec2 p = W.xz; float bid = floor(p.y / .13), off = h3(vec3(bid, 3., 1.)) * 1.3, seg = floor((p.x + off) / 1.3);   /* old floorboards */
      float fy = fwidth(p.y / .13), fx = fwidth((p.x + off) / 1.3), kb = 1. - smoothstep(.35, .9, fy);
      float bt = h3(vec3(bid, seg, 2.)); c *= mix(.845, .62 + bt * .45, kb); c *= .9 + .18 * mix(.5, sn2(vec2(p.x * 7., p.y * 40.) + bid), aa);
      c *= mix(1., .35, max(bandv(fract(p.y / .13), .1, fy), bandv(fract((p.x + off) / 1.3), .015, fx)));                    /* gaps between the boards */
      if (h3(vec3(bid, seg, 7.)) > .975) c = vec3(.03, .025, .02);                                                                /* a board gone missing */
      if (aa > .5 && h3(floor(W * PX)) > .995) c = vec3(.15, .14, .12);                                                                       /* nail heads */
      c *= mix(1., .55, smoothstep(.55, .75, sfb(p * .8 + 5.))); c = mix(c, c * vec3(.75, .8, .7), smoothstep(.6, .8, sfb(p * 1.6 + 2.)) * .6); }   /* stains, water damage */
    else if (m == 71.) { vec2 p = W.xz; c *= .84 + g * .18; float st = sfb(p * .45 + 1.);                                         /* ceilings: brown rings where it leaks, sagging patches, the lath showing */
      if (st > .52) { c = mix(c, c * vec3(.6, .47, .3), smoothstep(.52, .6, st)); if (aa > .5 && abs(fract(st * 26.) - .5) < .07) c *= .7; }
      if (sfb(p * .3 + 8.) > .72) c *= .55; if (sfb(p * 1.3 + 4.) > .76) c = aa < .5 ? vec3(.17, .12, .07) : mod(floor(p.x * 26.), 3.) < 1. ? vec3(.04) : vec3(.24, .17, .1);
      if (aa > .5 && abs(sfb(p * 2.1 + 3.) - .5) < .009) c *= .4; }
    else if (m == 72.) { vec2 p = W.xz * 4.; vec2 f = fract(p), id = floor(p); float ht = h3(vec3(id, 4.));                          /* old tile: grimy grout, cracked and chipped */
      vec2 fp = fwidth(p); c *= mix(.93, .82 + ht * .22, 1. - smoothstep(.3, .8, max(fp.x, fp.y))); c = mix(c, c * .35 + vec3(.03), max(bandv(f.x, .09, fp.x), bandv(f.y, .09, fp.y)));
      if (ht > .9 && abs(f.x - f.y) < .06) c *= .4; if (ht < .06 && f.x + f.y < .55) c = vec3(.06, .055, .05); c *= mix(1., .6, smoothstep(.55, .78, sfb(W.xz * .9))); }
    else if (m == 73.) { vec2 p = W.xz; c *= .8 + g * .2; c *= mix(1., .4, bandv(fract(p.x / .9), .02, fwidth(p.x / .9)));                                       /* linoleum: seams lifting, scuffed path, cigarette burns */
      c *= mix(1., .7, smoothstep(.5, .75, sfb(p * 1.2))); if (aa > .5 && h3(floor(W * PX * .5) + 2.) > .993) c = vec3(.05, .04, .03); }
    else if (m == 74.) { vec2 p = W.xz / .6; vec2 f = fract(p); float r = length(f - .5);                                          /* the store's pressed-tin ceiling, painted over, rusting */
      vec2 fq = fwidth(p); c *= .85 + .2 * mix(.75, step(.18, abs(r - .28)), aa) + g * .1; c *= mix(1., .5, max(bandv(f.x, .05, fq.x), bandv(f.y, .05, fq.y))); c = mix(c, vec3(.3, .16, .08), smoothstep(.62, .8, sfb(W.xz * .8)) * .8); }
    if (m == 61. || m == 62. || m == 65. || m == 67.) c *= 1. - uStWet * (m == 61. ? .72 : .55) * (N.y > .5 ? 1. : .6);   /* soaked: asphalt goes nearly black, concrete close behind */
    return mix(c, c0 * (m == 63. ? .78 : .86), smoothstep(30., 60., dc)); }
  /* the Mercedes' paint (mercar.js): each spot takes its colour from the blueprint view that faces it most squarely */
  uniform sampler2D uBP; uniform vec4 uBPk; uniform vec4 uBPk2; uniform vec4 uBPs; uniform vec4 uBPt; uniform vec4 uBPf; uniform vec4 uBPr;
  vec3 bpS(vec4 r, vec2 t){ return texture(uBP, mix(r.xy, r.zw, clamp(t, .002, .998))).rgb; }
  vec3 merc(vec3 p, vec3 n, float m){ float L = uBPk.x, H = uBPk.y;
    if (uBPk2.z > 0.) p = (floor(p / uBPk2.z) + .5) * uBPk2.z;   /* paint pixels of a fixed size on the car itself, like a person's: big up close, small far off */
    vec3 cs = bpS(uBPs, vec2(p.x / L + .5, 1. - p.y / H));
    if (m == 77.) return pow(abs(n.z) > .7 ? cs : vec3(.03), vec3(uBPk2.w)) * uBPk2.y;
    vec3 ct = bpS(uBPt, vec2(p.x / L + .5, .5 + p.z / (2. * uBPk.z))), cf = bpS(uBPf, vec2(.5 - p.z / (2. * uBPk.w), 1. - p.y / H)), cr = bpS(uBPr, vec2(.5 + p.z / (2. * uBPk2.x), 1. - p.y / H));
    float ws = pow(abs(n.z), 4.), wt = pow(max(n.y, 0.), 4.), wf = pow(max(n.x, 0.), 4.), wr = pow(max(-n.x, 0.), 4.);
    vec3 c = (cs * ws + ct * wt + cf * wf + cr * wr) / (ws + wt + wf + wr + 1e-4);
    return pow(n.y < -.55 ? vec3(.03) : c, vec3(uBPk2.w)) * uBPk2.y; }   /* contrast: darker darks, the chrome and lights stay bright */
  void main(){
    vec4 t = texture(uAtlas, vUV); if (t.a < .5) discard;
    vec3 c = vCol.rgb * t.rgb * uTint; float m = floor(vMat * 255. + .5);   /* one material per triangle, never a blend of two */
    /* another racer's lamps: uLamp 1 = always lit, 2 = always dark, 0 = like yours */
    if (uLamp > .5 && (m == 4. || m == 5.)) m = uLamp < 1.5 ? 44. : 2.;
    /* see-through (the ghost, a truck just put back on the road): a screen-door pattern of dropped pixels */
    if (uFade > 0.) { ivec2 q = ivec2(gl_FragCoord.xy) & 3; if ((float(BAYER[q.x + q.y * 4]) + .5) / 16. < uFade) discard; }
    /* paint and liveries: the paint (and, with fresh paint, the rust) takes the colours; the stripes are drawn by where they fall on the truck */
    /* mint condition: one even coat of paint, no chips or fading, and clean bright chrome */
    if (uPaint.w > .5 && uPaintC.w > 1.5 && m == 2.) c = vec3(.80, .81, .83);
    if (uPaint.w > .5 && (m == 1. || (m == 7. && uPaintC.w > .5))) { float sh = (m == 7. || uPaintC.w > 1.5) ? 1. : clamp(dot(vCol.rgb * t.rgb, vec3(.3,.59,.11)) / .79, .55, 1.15);
      vec3 pc = uPaint.rgb, P = vO; float az = abs(P.z), pat = uPaintB.w; bool side = az > .9;
      if (pat >= 20.) pc = rtFx(rtSkin(P, pat >= 100. ? pat - 100. : pat, uPaint.rgb, uPaintB.rgb, uPaintC.rgb), P);
      else if (pat == 1.) { if (P.y < .9) pc = uPaintB.rgb; }
      else if (pat == 2.) { if (az > .1 && az < .28 && (P.y > 1.25 || P.x < -2.6)) pc = uPaintB.rgb; else if (az >= .28 && az < .33 && (P.y > 1.25 || P.x < -2.6)) pc = uPaintC.rgb; }
      else if (pat == 3.) { if (side && P.y > .84 && P.y < .97) pc = uPaintB.rgb; else if (side && P.y >= .97 && P.y < 1.01) pc = uPaintC.rgb; }
      else if (pat == 4.) { float k = P.y - P.x * .18; if (side && k > .72 && k < .94) pc = uPaintB.rgb; else if (side && k >= .94 && k < 1.0) pc = uPaintC.rgb; else if (P.y > 1.25 && P.x > 1.2 && az < .12) pc = uPaintB.rgb; }
      else if (pat == 5.) { if (side && P.y > .8 && P.y < .87) pc = uPaintB.rgb; else if (side && P.y >= .87 && P.y < .94) pc = uPaintC.rgb; else if (side && P.y >= .94 && P.y < 1.01) pc = mix(uPaintB.rgb, uPaint.rgb, .45); }
      else if (pat == 6.) { if ((side && P.x > -.2 && P.x < 1.05 && P.y < 1.23) || (P.y > 1.26 && P.x > 1.25 && az < .62)) pc = uPaintB.rgb; else if (side && P.y < .74) pc = uPaintC.rgb; }
      else if (pat == 7.) { if (P.y > 1.85 || (P.y > 1.26 && P.x > 1.22)) pc = uPaintB.rgb; else if (side && P.y < .72) pc = uPaintC.rgb; }
      c = pc * sh; m = 1.;
      /* your own truck's wrap (rally body): the painted template wraps on by direction: side panels take the side view, upward ones the top
         view, the back and front their own views (the same layout as rally_truck_skin_template.png) */
      if (uMySkin.x > .5) { vec3 Ns = cross(dFdx(P), dFdy(P)); Ns /= max(length(Ns), 1e-9); vec3 an = abs(Ns); vec2 st;
        if (an.z >= an.x && an.z >= an.y) st = vec2(40. + (P.x + 2.85) * 255., 52. + (2.15 - P.y) * 255.);
        else if (an.y >= an.x) st = vec2(40. + (P.x + 2.85) * 140., 580. + (P.z + 1.1) * 140.);
        else if (P.x < 0.) st = vec2(880. + (P.z + 1.1) * 140., 580. + (2.15 - P.y) * 140.);
        else st = vec2(1210. + (1.1 - P.z) * 140., 580. + (2.15 - P.y) * 140.);
        vec2 su = st / vec2(1536., 1024.); vec4 sk = texture(uMySkinTex, su); c = sk.rgb * clamp(sh, .75, 1.1);
        float h1 = texture(uMySkinTex, su + vec2(1.5 / 1536., -1.5 / 1024.)).a; c *= clamp(1. + (sk.a - h1) * 3.5, .78, 1.22);   /* the height map: seams, rust pits and dents catch the light */
        if (uMySkin.y > .5) { vec3 gw = texture(uMyGlowTex, su).rgb; if (max(gw.r, max(gw.g, gw.b)) > .28) { c = gw * 1.15; m = 39.; } } }   /* glowing cracks */
      /* your own truck: the decals and lettering you placed, on both sides (reading the right way on each) and on the hood */
      if (uMyDecal.x > .5) { vec2 tc = vec2(-1.); if (side && P.y > .45 && P.y < 1.95) tc = vec2((P.z > 0. ? (P.x + 2.65) : (2.55 - P.x)) * 200., (1.95 - P.y) * 200.);
        else if (!side && P.x > .95 && P.y > 1.3 && P.y < 1.5 && az < .92) tc = vec2((.92 - P.z) * 200., 320. + (P.x - .92) * 200.);
        else { vec3 Nd = cross(dFdx(P), dFdy(P)); Nd /= max(length(Nd), 1e-9);
          if (abs(Nd.y) > .7 && P.y > 1.8 && P.x > -.55 && P.x < .95 && az < .92) tc = vec2(380. + (.92 - P.z) * 200., 320. + (P.x + .5) * 200.);   /* the roof */
          else if (abs(Nd.y) > .7 && P.y < 1.45 && P.y > .5 && P.x < -.5 && P.x > -2.62 && az < .92) tc = vec2((.92 - P.z) * 200., 660. + (P.x + 2.62) * 200.);   /* the bed floor */
          else if (abs(Nd.x) > .7 && P.x < -2.45 && P.y > .45 && P.y < 1.4 && az < .92) tc = vec2(760. + (P.z + .92) * 200., 320. + (1.36 - P.y) * 200.); }   /* the tailgate */
        if (tc.x >= 0. && tc.x < 1140. && tc.y >= 0. && tc.y < 1080.) { vec4 d = texelFetch(uMyDecalTex, ivec2(tc), 0); c = mix(c, d.rgb * sh, d.a); } }
      /* damage (your truck): grime thickest low down, scratches, and dents that catch the light, all growing as the truck's health drops */
      if (uDmg > .01) { float g = h3(floor(P * 3.1)) * .55 + h3(floor(P * 9.)) * .45, low = clamp((1.7 - P.y) * .9, 0., 1.);
        float grime = smoothstep(.75, .25, g - uDmg * (.55 + .5 * low)) ; c = mix(c, vec3(.27, .22, .16) * sh, clamp(grime * (.25 + .75 * uDmg), 0., .85));
        float scr = step(1. - uDmg * .05, h3(vec3(floor(P.x * 30.), floor(P.y * 2.5), floor(P.z * 6.)))); c = mix(c, vec3(.78, .76, .72) * sh, scr * .8);
        float dent = smoothstep(.82, .97, h3(floor(P * 1.6) + 5.)) * uDmg; c *= 1. - dent * .45 * (.6 + .4 * h3(floor(P * 12.))); } }
    /* your own truck's parts: bumper finish, rims, tyre walls, the cab's inside colours */
    if (uMyBump.w > .5 && m == 2. && uIsWheel < .5) c = uMyBump.rgb * (.85 + .3 * dot(vCol.rgb, vec3(.333)));
    if (uMyRim.w > .5 && uIsWheel > .5 && (m == 9. || m == 2.)) c = uMyRim.rgb * (m == 2. ? 1.15 : .9);
    if (uMyRim.w > 1.5 && uIsWheel > .5 && m == 8. && abs(vO.z) > .12) { float rr = length(vO.xy); if (uMyRim.w < 2.5 ? (rr > .39 && rr < .43) : (rr > .33 && rr < .44)) c = vec3(.92, .91, .88); }   /* white letters ring / whitewalls */
    if (uMyInt.w > .5 && (m == 10. || m == 35.)) { vec3 vc = vCol.rgb * 255.; float lum = dot(vCol.rgb, vec3(.333));
      if (m == 35. || distance(vc, vec3(58., 42., 36.)) < 6. || distance(vc, vec3(96., 74., 56.)) < 6.) c = uMySeat.rgb * (.7 + lum * 1.2);
      else if (distance(vc, vec3(22., 22., 24.)) < 5. || uMySteer.w > 1.5) c = uMySteer.rgb;
      else c = uMyInt.rgb * (.6 + lum * 1.6); }
    // Driver cards use white vertices. Resolve their alpha even with plain paint or no wrap.
    bool driverCard = m >= 91. && m <= 95.;
    if (driverCard || (uPaint.w > .5 && m != 1. && (uPaintB.w >= 20. || m == 3.)))
      c = rtDetail(c, m, vO, clamp(int(uNum + .5) - 1, 0, 19), uHighCab > .5);
    /* from the driver's seat the glass is see-through (the rain on it is painted later), and the inside of the shell is the cab's lining */
    if (uSeeThrough > .5) { if (m == 3.) discard; if (m == 10. && vO.x < 1.45 && vO.x > -.55 && vO.y > .8) m = 88.; if (!gl_FrontFacing) { c = vec3(.16,.145,.13) * (.85 + .3 * fract(sin(dot(floor(vO*40.), vec3(12.9,78.2,37.7)))*43758.5)); m = uCabSlot>0. ? 215.+uCabSlot : 88.; o = vec4(c, m / 255.); return; } }
    /* mud on the tyres: packs into the tread, more at the bottom of the tread */
    if (uIsWheel > .5 && (m == 8. || m == 9.)) { float r = length(vO.xy); float n = h3(floor(vec3(atan(vO.y,vO.x)*40., r*60., vO.z*40.)));
      float mm = uMud * (m == 8. ? 1.2 : .6) * (.7 + .5*n) - (m == 9. ? .4 : 0.);
      if (mm > .45) c = mix(c, vec3(.2,.14,.08) * (.8+.4*n), clamp((mm-.45)*3., 0., 1.)); if (uSnow > .5 && mm > .3) c = mix(c, vec3(.85,.88,.92), .7); }
    /* mud sprayed on the lower body */
    if (uMudBox.w > 0. && m < 14. && m != 3. && m != 4.) { float low = clamp((uMudBox.x - vO.y) / uMudBox.y, 0., 1.); float n = h3(floor(vO*vec3(22.)));
      if (low * uMudBox.w * (.6 + .8*n) > .5) { c = mix(c, vec3(.24,.17,.1), .85); m = 7.; } }
    /* rain beads: specks on the paint, drips running down the glass */
    if (uBeads > 0. && (m == 1. || m == 3. || m == 7.)) { vec3 q = vO; float run = uTime * (m == 3. ? .35 : .06); q.y += run;
      float hh = h3(floor(q * vec3(34., m == 3. ? 9. : 34., 34.)));
      if (hh > 1. - uBeads * (m == 3. ? .09 : .025)) { m = 40.; c = vec3(.55,.6,.66); } }
    if (m > 60.5 && m < 74.5) c = street(c, m);
    if (m > 75.5 && m < 77.5) c = merc(vO, normalize(vCol.rgb * 2. - 1.), m);
    if(uCabTrim>.5) m=88.;
    if(uWheelTag>.5) m=89.;
    // World-space geometric normals on the actual chassis, kit and wheels.
    // Apply diffuse contrast before the shared shadow and local-light pass.
    if(uTruckSun.w>0. && m<88. && m!=4. && m!=6. && m!=39.){
      vec3 Ng=cross(dFdx(vW),dFdy(vW));
      float nDotL=dot(Ng,uTruckSun.xyz)/max(length(Ng),1e-9);
      float sun=max(0.,nDotL);
      vec3 gain=mix(vec3(.80,.84,.94),vec3(1.68,1.39,1.08),sun);
      c*=mix(vec3(1.),gain,uTruckSun.w);
    }
    // Keep identity in the existing material byte for the deferred light pass.
    if(uCabSlot>=0. && m==10. && vO.x>-.57 && vO.x<1. && abs(vO.z)<.88 && vO.y>.96 && vO.y<1.67) m=88.;
    if(uCabSlot>0. && (driverCard || m==88.)){
      o=vec4(c,((driverCard ? 199. : 215.)+uCabSlot)/255.); return;
    }
    o = vec4(c, (m + uMatAdd) / 255.); }`;

/* the ground: grass with flecks and dry patches, gravel lanes, two-track dirt roads with ruts and a grass strip, mud, puddles, leaf litter, rock */
const GROUND_FS = `
  in vec4 vCol; in vec2 vUV; in vec3 vW; in vec3 vO; uniform sampler2D uGF; uniform sampler2D uGS; uniform sampler2D uGR; uniform float uHalf; uniform float uSize; uniform float uSnow; uniform float uWet; uniform float uWetL; uniform vec3 uCam; uniform float uSkin; uniform vec3 uSk[8];
  uniform float uRuts; uniform sampler2D uWear; uniform float uWearOn; uniform float uRoadTop; uniform mediump sampler2DArray uGTA; uniform vec3 uGTm[10]; uniform vec4 uGTon; uniform vec4 uGTk;
  layout(location=0) out vec4 o;
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  vec3 hue3(float h){ return clamp(abs(fract(h + vec3(0., 2./3., 1./3.)) * 6. - 3.) - 1., 0., 1.); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 uv = (vW.xz + uHalf) / uSize; vec4 g = texture(uGF, uv); float sl = texture(uGS, uv).r; vec4 rr = texture(uGR, uv);
    float dist = length(vW - uCam), near = 1. - smoothstep(25., 70., dist);           /* fine detail fades out with distance, so far ground does not shimmer */
    vec2 cell = floor(vW.xz * 8.); float n = h2(cell), n2 = vn(vW.xz * .7), n3 = vn(vW.xz * 3.1), n5 = vn(vW.xz * .09);
    float fine = h2(floor(vW.xz * 14.)), fine2 = h2(floor(vW.xz * 14.) + 17.);
    { float f1 = smoothstep(45., 160., dist); n = mix(n, .5, f1); n3 = mix(n3, .5, f1); n2 = mix(n2, .5, smoothstep(140., 420., dist)); }   /* the coarser grain fades too, further out: far hills go to plain colour instead of crawling patterns */
    float mud = g.g, pud = g.b, forest = g.a;
    /* grass: dull green, dry yellow patches, darker clumps, pale blade flecks */
    vec3 grass = mix(vec3(.29,.33,.17), vec3(.40,.38,.21), n2); grass = mix(grass, vec3(.47,.42,.24), smoothstep(.55,.75,n5) * .7);
    grass *= .86 + .28*n; if (fine > 1. - .07*near) grass *= 1.3; if (fine2 > 1. - .05*near) grass *= .7;
    /* forest floor: brown with leaf litter and twigs */
    vec3 ff = mix(vec3(.19,.15,.11), vec3(.26,.2,.14), n3) * (.85 + .3*n);
    if (fine > 1. - .12*near) ff = mix(vec3(.42,.24,.1), vec3(.5,.36,.14), fine2); else if (fine2 > 1. - .05*near) ff *= .6;
    vec3 c = mix(grass, ff, smoothstep(.3,.7,forest + (n3-.5)*.4)); float m = forest > .5 ? 24. : 20.;
    /* roads, from the distance to the centre line: a hard ragged edge, ruts where the wheels run, a grass strip down the middle of the tracks */
    float d = abs(rr.r * 255. - 128.) / 12., w = max(rr.g * 255. / 40., 1.), gravel = rr.b; if (rr.a < .99) d = 99.;
    float isWood = 0., woodF = 1., woodDust = 0.;
    /* a built track: wooden planks laid along it, each its own shade, dark seams between, a little grain */
    if (gravel > .3 && gravel < .7 && rr.a > .99) { float lat = (rr.r * 255. - 128.) / 6., pf = lat / .55, pid = floor(pf), f = fract(pf), hh = fract(sin(pid * 12.9898) * 43758.5);
      vec3 wd = mix(vec3(.52,.34,.19), vec3(.7,.49,.29), hh) * (.88 + .24*n2); wd *= .93 + .1 * sin(dot(vW.xz, vec2(.61, 1.17)) * 7. + n * 9. + hh * 20.);
      float bj = fract((vW.x * .37 + vW.z * .41) / 3.1 + hh); float seam = (f < .06 || f > .96 || bj < .015) ? .42 : 1.; wd *= seam;
      /* wear on the boards: dark rubber laid down in the lanes the trucks actually use (wandering, broken, two tyre lines each), dusty dirt
         carried onto it in big soft smears, fine grit, a slow change of tone over hundreds of metres so no stretch looks like the last */
      float wan = (vn(vW.xz * .021) - .5) * 9., lane = min(min(abs(lat - (-7. + wan)), abs(lat - (0. + wan * .6))), abs(lat - (6. + wan * .8)));
      float tyre = smoothstep(.34, .08, abs(lane - .9)) * (.35 + .65 * smoothstep(.35, .65, vn(vW.xz * .23 + 4.))) * (.55 + .45 * smoothstep(.2, .6, vn(vW.xz * .05)));
      float dust = smoothstep(.55, .78, vn(vW.xz * .045 + 9.) * .7 + vn(vW.xz * .19) * .3), grit = fine > 1. - .16 * near ? (fine2 > .5 ? 1.18 : .8) : 1.;
      woodF = (.88 + .24 * hh) * (.88 + .24 * n2) * seam * grit * (1. - .38 * tyre) * (.9 + .2 * vn(vW.xz * .013 + 2.)); woodDust = dust * .45;
      /* banking you can read at speed: the steeper the boards, the deeper the shade, and the high side of a berm a touch lighter */
      { vec3 Nw = normalize(cross(dFdx(vW), dFdy(vW))); if (Nw.y < 0.) Nw = -Nw; float st = smoothstep(.04, .45, 1. - Nw.y); woodF *= 1. - .26 * st; woodF *= 1. + .08 * st * smoothstep(0., 6., abs(lat)); }
      c = mix(wd * (1. - .38 * tyre) * grit, vec3(.46, .37, .26) * (.9 + .2 * n), woodDust); m = 21.; d = 99.; isWood = 1.; }
    float edge = w * (.92 + (n3 - .5) * .25 + (fine - .5) * .06 * near);
    if (d < edge) { vec3 dirt = mix(vec3(.36,.28,.19), vec3(.44,.35,.24), n2) * (.9 + .2*n);
      if (gravel > .5) { dirt = mix(vec3(.42,.38,.32), vec3(.5,.46,.39), n2) * (.88 + .24*n); if (fine > 1. - .18*near) dirt *= fine2 > .5 ? 1.25 : .7; }
      else if (fine > 1. - .08*near) dirt *= 1.2;                                  /* pebbles */
      float rut = abs(d - .86); if (uRuts > .5 && rut < .26) { dirt *= .78 + .1*n; if (gravel < .5) dirt = mix(dirt, vec3(.27,.2,.13), .4); }
      if (uRuts > .5 && gravel < .5 && d < .38 + (n3 - .5) * .18) { dirt = mix(grass, dirt, .25); }   /* the strip of grass between the ruts */
      c = dirt; m = 21.; }
    else if (d < edge + .35 && fine > .55) c *= .85;                               /* worn verge */
    /* mud: dark and wet, with shiny streaks */
    float md = smoothstep(.35, .55, mud + (n2-.5)*.3 + (n3-.5)*.2); if (md > .5) { c = vec3(.2,.15,.1) * (.9+.2*n); m = 22.; if (fine > 1. - .1*near) m = 40.; }
    float rk = smoothstep(.4, .7, sl + (n3-.5)*.3); if (rk > .5 && !(uRoadTop > .5 && m == 21.)) {   /* on the island the road stays road up the volcano's slopes */ c = mix(vec3(.3,.3,.29), vec3(.4,.39,.36), n3) * (.85+.3*n); if (fine > .8) c *= .75; m = 25.; }
    if (pud + (n3-.5)*.25 > .42) { c = vec3(.1,.11,.13); m = 23.; }
    if (uSnow > .5 && m != 23.) { float sn = smoothstep(.2,.6, n2 + .3 - (m == 21. ? .3 : 0.) * (.5+n3)); c = mix(c, vec3(.8,.83,.88) * (.92+.1*n), sn); if (sn > .5 && m == 40.) m = 22.; }
    /* map skins (the racing game): the same land, repainted in a few flat colours with hard-edged patches, cartoon style.
       uSk = open ground (two tones), woods, road, wheel ruts, mud / water, rock, far hills. Skin 2 paints the road as rainbow lanes */
    if (uSkin > .5) { float two = step(.5, n5 + (n2 - .5) * .35); vec3 sc = mix(uSk[0], uSk[1], two);
      if (m == 24.) sc = mix(uSk[2], uSk[2] * .86, step(.5, n3));
      if (m == 21.) { if (uSkin > 1.5) { float t = clamp(d / max(edge, .01), 0., .999), k = floor(t * 4.); sc = hue3(k / 4. * .8 + (vW.x + vW.z) * .004) * (k == 3. ? 1.15 : .95) + .08; }
        else { sc = uSk[3]; if (uRuts > .5 && abs(d - .86) < .26) sc = uSk[4]; if (isWood > .5) sc = mix(uSk[3] * woodF, uSk[4] * (.9 + .2 * n), woodDust); } }
      if (m == 22. || m == 40.) sc = uSk[5]; if (m == 23.) sc = min(uSk[5] * 1.18, vec3(1.)); if (m == 25.) sc = uSk[6] * (two > .5 ? 1. : .9);
      /* wet ground (a wet look, or rain): ragged damp patches and a wet margin round every patch of water/mud, where dirt goes darker and
         richer, sand goes damp, and the wheel ruts hold puddles. The tyres throw water exactly where this paints it wet (splash.js wetAt) */
      if (uWetL > .01 && m != 22. && m != 40. && m != 23. && m != 25. && m != 24.) {
        float pt = smoothstep(.5, .66, vn(vW.xz * .05) * .6 + vn(vW.xz * .17 + vec2(3., 1.)) * .4), halo = smoothstep(.12, .36, mud), wt = uWetL * max(pt, halo);
        if (wt > .02) { float lu = dot(sc, vec3(.333)); sc = clamp(mix(vec3(lu), sc, 1. + .5 * wt), 0., 1.) * (1. - .42 * wt);
          if (m == 21. && uSkin < 1.5 && uRuts > .5 && abs(d - .86) < .2 && wt > .6 && vn(vW.xz * .6) > .7) { sc = uSk[5] * .92; m = 23.; } } }
      else if (uWetL > .01 && (m == 22. || m == 40.) && uWetL < 1.5) sc *= 1. - .12 * uWetL;   /* mud a shade darker when it's wet */
      /* the ground textures (grass, dirt road, sand): their detail and their height's light and shade laid over the look's own colours, fading out in the distance */
      /* the ground textures: detail and their height's light and shade laid over the look's own colours, fading out in the distance.
         Layers: 0 grass, 1 dirt road, 2 sand, 3 gravel, 4 mud, 5 rock, 6 black lava rock, 7 snow, 8 heather, 9 wet sand.
         uGTk: x = the look's open ground, y = its rock, z = 1 where sand goes wet by the water */
      if (uGTon.x > .5 && m != 23.) { float fa = uGTon.z * (1. - smoothstep(50., 190., dist)); if (fa > .01) {
          float L = uGTk.x, sz = 4.;
          if (m == 21.) L = gravel > .5 ? 3. : 1.; else if (m == 22. || m == 40.) L = 4.; else if (m == 25.) L = uGTk.y; else if (m == 24.) L = uGTk.x == 8. ? 8. : 0.;
          if (L == 2. && uGTk.z > .5 && (smoothstep(.12, .36, mud) + uWetL * .6 > .5)) L = 9.;   /* damp sand at the water's edge, or in the wet */
          if (uSnow > .5 && m != 21. && m != 25.) L = 7.;
          sz = L == 1. ? 5. : L == 2. || L == 9. ? 6. : L == 3. ? 3. : L == 5. ? 7. : L == 6. ? 6. : L == 7. ? 8. : L == 4. ? 5. : 4.;
          int li = int(L + .5); vec2 p = vW.xz / sz; vec4 tx = texture(uGTA, vec3(p, L)); float hb = texture(uGTA, vec3(p + vec2(.004, -.004), L)).a;
          vec3 det = clamp(tx.rgb / max(uGTm[li], vec3(.05)), .45, 1.7) * clamp(1. + (tx.a - hb) * 4., .7, 1.3); sc *= mix(vec3(1.), det, fa); } }
      c = sc; }
    /* the track wears in as the field goes by: a darker, churned line where the wheels run, deeper lap by lap */
    if (uWearOn > .5) { float wv = texture(uWear, vW.xz / (2. * uHalf) + .5).r; if (wv > .004) { float ch = .75 + .5 * vn(vW.xz * 1.7); c = mix(c, c * vec3(.6, .56, .52) * ch + vec3(.03, .022, .012), clamp(wv * 1.4, 0., .62)); } }
    { float fp = smoothstep(220., 520., dist); c = mix(c, uSkin > .5 ? uSk[7] : vec3(.36,.39,.23), fp); if (fp > .5) m = 20.; }   /* far hills: one plain colour, left for the haze to tint */
    o = vec4(c, m / 255.); }`;

/* the 2D lighting pass */
const POST_FS = `
  in vec2 vUV; out vec4 o; uniform sampler2D uA; uniform sampler2D uD; uniform mat4 uIVP; uniform mat4 uVP; uniform vec3 uCam; uniform float uTime;
  uniform vec2 uRes; uniform vec2 uMoonDir2; uniform float uRim; uniform float uRimW; uniform float uFog; uniform vec3 uFogC; uniform vec4 uWat; uniform vec3 uWatC; uniform vec3 uWatD; uniform float uBeamGlow; uniform float uOutline;
  uniform float uDark; uniform float uFlash; uniform float uPud; uniform float uLampsOn; uniform float uBrake; uniform float uStars; uniform float uSelPulse; uniform float uMoonSize;
  uniform vec4 uBloom[8]; uniform vec4 uBloomC[8]; uniform int uNB; uniform float uNear; uniform float uFar; uniform float uSkyB;
  uniform float uStorm; uniform float uFlashL; uniform vec4 uBolt; uniform vec3 uAmbC; uniform vec3 uKeyC; uniform vec3 uRimC; uniform float uDay; uniform float uNightL; uniform vec3 uSun; uniform float uSunSize; uniform vec3 uSkyZen; uniform vec3 uSkyHor; uniform vec3 uSunGlowC; uniform float uCloud;
  uniform float uFire, uGolden, uGoldenRim;
  uniform sampler2D uLavaMask;
  uniform vec2 uFireMap;
  uniform vec3 uNose, uDrive, uSide;
  uniform vec3 uFleet[48];
  uniform float uPaintGl; uniform float uMaxL; uniform float uAOon; uniform sampler2D uAOtex; uniform mat4 uAOvp; uniform vec2 uAOrange; uniform float uAOtx; uniform float uRays; uniform vec3 uSunUV; uniform vec3 uSprAt[8]; uniform int uNS; uniform vec4 uSprUV[8]; uniform float uSprSz; uniform sampler2D uSprTex; uniform sampler2D uShadow; uniform mat4 uLVP; uniform float uShadowOn; uniform float uSunShade; uniform float uShSoft; uniform float uCel; uniform float uSkyNight; uniform float uShadowDark; uniform float uSBias;
  uniform float uCab; uniform float uSatG; uniform vec3 uWO[3]; uniform vec3 uWU[3]; uniform vec3 uWV[3]; uniform vec3 uWS[3]; uniform float uGlassRain; uniform float uSpd; uniform vec4 uWipe; uniform float uRunT; uniform sampler2D uMud; uniform vec2 uMudSz; uniform float uMudOn; uniform float uMudWater;
  ` + LIGHT_GLSL + `
  float lin(float d){ float z = d*2.-1.; return 2.*uNear*uFar/(uFar+uNear - z*(uFar-uNear)); }
  vec3 wpos(vec2 uv, float d){ vec4 p = uIVP * vec4(uv*2.-1., d*2.-1., 1.); return p.xyz/p.w; }
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  uniform float uStWet; uniform float uFpWet; uniform float uFpFx; uniform float uLBy; uniform float uCarGl; uniform float uMercGlint; uniform float uMercRim; uniform float uBands;
  vec2 lbc(vec2 q){ return vec2(q.x, clamp(q.y, uLBy, 1. - uLBy)); }   /* keep neighbour reads inside the letterbox strip: nothing is drawn under the bars */
  float shine(float m){ if (m==2.||m==9.) return 1.5; if (m==3.) return 1.3; if (m==40.) return 2.2; if (m==1.) return 1.; if (m==23.) return 1.6; if (m==31.) return .9; if (m==34.) return 1.2;
    if (m==8.||m==10.) return .45; if (m==20.||m==26.) return .55; if (m==24.||m==22.) return .5; if (m==30.) return .7; return .8; }
  float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
  float evening(){return uGolden*(1.-smoothstep(.14,.44,uSun.y))*smoothstep(-.07,.035,uSun.y)*(1.-uStorm);}
  vec3 sky(vec3 v){
    if(uFire>.5) return vec3(.009,.006,.014)+vec3(.19,.026,.004)*exp(-max(0.,v.y+.055)*15.);
    if(evening()>.001 && uStorm<.01){
      float r=length(v-uSun), y=max(v.y,0.), hot=exp(-r*3.6);
      vec3 amber=mix(vec3(.99,.46,.205),vec3(1.,.78,.31),hot);
      vec3 c=mix(amber,vec3(.37,.60,.75),smoothstep(.015,.32,y));
      c=mix(c,vec3(.055,.20,.42),smoothstep(.23,.63,y));
      c+=vec3(.26,.19,.047)*exp(-r*6.)+vec3(.31,.32,.13)*exp(-r*19.);
      vec2 a=v.xz/max(length(v.xz),.01);
      vec2 q=a*4.+vec2(uTime*.009+y*2.,y*31.);
      float wisps=vn2(q)*.67+vn2(q*2.4)*.33;
      float veil=smoothstep(.66,.79,wisps)*smoothstep(.035,.14,y)*(1.-smoothstep(.26,.46,y));
      c=mix(c,vec3(1.,.76,.46),veil*.64);
      float disk=1.-smoothstep(.052,.055,r/sqrt(max(.01,uSunSize)));
      c=mix(c,vec3(1.2,1.06,.69),disk);
      vec3 day=mix(uSkyHor,uSkyZen,smoothstep(-.02,.55,y));
      return mix(day,c,evening())*uSkyB;
    }
     float up = clamp(v.y, -.2, 1.);
    vec3 night = mix(vec3(.06,.07,.11), vec3(.015,.02,.04), smoothstep(0., .6, up)), day = mix(uSkyHor, uSkyZen, smoothstep(-.02, .55, up));
    vec3 c = mix(night, day, uDay); float s = max(0., dot(v, uSun));
    c += uSunGlowC * (pow(s, 5.) * (1. - smoothstep(-.05, .45, up)) + pow(s, 70.) * .5);
    if (s > 1. - .0004*uSunSize && uSun.y > -.03) c = vec3(1.,.93,.75) * 1.8;                      /* the sun */
    float m = max(0., dot(v, uMoon)); float nm = 1. - uDay*.75;
    c += (vec3(.22,.24,.3) * pow(m, 6.) * uMoonGlow*.35 + vec3(.35,.37,.42) * pow(m, 40.) * uMoonGlow*.5) * nm;
    if (m > 1. - .0006*uMoonSize && uMoon.y > -.02) c = mix(c, vec3(.92,.92,.86) * (h2(floor(v.xy*900.))*.08 + .92), .35 + .65*nm);
    vec2 sp = floor(v.xz / max(v.y,.05) * 120.); float st = h2(sp); if (v.y > .05 && st > 1. - .004*uStars) c += vec3(.5) * (st - 1. + .004*uStars) / (.004*uStars+1e-5) * smoothstep(.05,.3,v.y) * max(1. - uDay, uSkyNight);
    /* clouds: soft bands, and overcast greys it all */
    /* clouds: puffy banks with real shape and light. Two layers: soft fair-weather heaps (warped, so no two look alike) lit from the sun's
       side with a bright rim and grey bellies, and thin high wisps above them. A few on a clear day, more as it clouds over */
    if (v.y > -.02) { vec2 q = v.xz / (max(v.y, .045) + .12) * .34 + vec2(uTime * .006, uTime * .002);
      vec2 wq = vec2(vn2(q * .35 + 1.7), vn2(q * .35 + 8.3)) - .5;
      float n = vn2(q + wq * 1.6) * .5 + vn2(q * 2.1 + wq + 3.1) * .27 + vn2(q * 4.3 + 7.7) * .15 + vn2(q * 8.7 + 1.3) * .08;
      float amt = clamp(.44 + uCloud * .8, 0., 1.), th = mix(.62, .36, amt), den = smoothstep(th, th + .12, n) * smoothstep(-.01, .12, v.y);
      /* light: a second look a little toward the sun tells how much cloud is between this bit and the sun */
      vec2 sd = normalize(uSun.xz + vec2(1e-4)) * .22; float occ = smoothstep(th, th + .28, vn2(q + sd + wq * 1.6) * .5 + vn2(q * 2.1 + sd * 2.1 + wq + 3.1) * .27 + .2);
      float sunF = max(0., dot(v, uSun)), lit = mix(1., .62, occ) * mix(.85, 1.05, smoothstep(th, th + .35, n));
      vec3 top = mix(vec3(.08, .09, .12), vec3(.98, .97, .95), uDay) + uSunGlowC * .35, belly = mix(vec3(.04, .045, .06), mix(uSkyHor, vec3(.62, .66, .74), .55) * .82, uDay);
      vec3 cc = mix(belly, top, lit) + uSunGlowC * pow(sunF, 6.) * (1. - den) * 1.2 * uDay;   /* the silver lining at the edges toward the sun */
      cc = mix(cc, uSkyHor, smoothstep(.22, .0, v.y) * .5);   /* distant banks melt into the haze */
      c = mix(c, cc, den * .92);
      float ci = smoothstep(.62, .8, vn2(vec2(q.x * .18 + q.y * .05, q.y * 1.3) * 1.4 + 5.)) * smoothstep(.1, .4, v.y) * (.25 + uCloud * .25);
      c = mix(c, mix(vec3(.1), vec3(1., .99, .97), uDay), ci * (1. - den) * .5); }
    c = mix(c, vec3(dot(c, vec3(.3,.4,.3))) * mix(.9, 1.05, uDay), clamp(uCloud - .5, 0., 1.) * .8);
    /* storm clouds: heavy rolling banks, pale on top and near-black underneath, lit from inside when the lightning goes */
    if (uStorm > .01) { c = mix(c, vec3(dot(c, vec3(.3, .45, .25))) * vec3(.62, .72, .7), uStorm * .75);                /* under a storm the whole sky goes a bruised slate-green */
      vec2 q = v.xz / max(v.y, .035) * .42 + vec2(uTime * .012, uTime * .005);
      float n = vn2(q) * .5 + vn2(q * 2.07 + 3.1) * .25 + vn2(q * 4.33 + 7.7) * .125 + vn2(q * 8.9 + 1.3) * .0625 + vn2(q * 17.3) * .03;
      float cov = smoothstep(.58 - uStorm * .42, .76 - uStorm * .34, n) * smoothstep(-.03, .12, v.y);
      float tops = smoothstep(.55, .95, n), belly = 1. - smoothstep(.0, .5, v.y);
      vec3 cc = mix(vec3(.15, .14, .15), vec3(.3, .31, .34), uDay) * mix(.45, 1.25, tops) * mix(1., .6, belly);
      cc += vec3(.22, .12, .06) * (1. - uDay) * (1. - smoothstep(.0, .8, v.y)) * (.6 + .4 * (1. - tops));   /* at night the city's sodium glow on their bellies */
      cc += uSunGlowC * pow(max(0., dot(v, uSun)), 3.) * tops * .6;                                 /* the low sun catching their edges */
      cc += vec3(.6, .65, .85) * uFlashL * (.35 + tops) * (.5 + .5 * vn2(q * .7 + uTime));          /* lightning glowing through */
      { float bd = max(0., dot(v, uBolt.xyz)); cc += vec3(.78, .82, 1.) * uBolt.w * (pow(bd, 40.) * 2.2 + pow(bd, 9.) * .9) * (.4 + tops) * (.6 + .6 * n); }   /* the clouds round the bolt lit up from inside */
      c *= uSkyB; c = mix(c, cc * max(uSkyB, .9), clamp(cov * (.75 + uStorm * .35), 0., 1.)); c *= 1. - uStorm * .25 * smoothstep(.0, .5, v.y); return c; }   /* night or day, the clouds show */
    return c * uSkyB; }
  /* sharp shadows: is this point hidden from the sun (or moon)? one sample, no softening */
  float lightVis(vec3 P){ if (uShadowOn < .5) return 1.; vec4 l = uLVP * vec4(P, 1.); vec3 q = l.xyz / l.w * .5 + .5;
    if (q.x < .002 || q.x > .998 || q.y < .002 || q.y > .998 || q.z > 1.) return 1.; float e = smoothstep(.9, .99, max(abs(q.x-.5), abs(q.y-.5))*2.);
    if (uShSoft > 0.) { float v = 0.; for (int i = 0; i < 9; i++) { vec2 o2 = vec2(float(i % 3) - 1., float(i / 3) - 1.) * uShSoft; v += q.z - uSBias > texture(uShadow, q.xy + o2).r ? e : 1.; } return v / 9.; }   /* soft edges: nine nearby readings averaged */
    float sd = texture(uShadow, q.xy).r; return q.z - uSBias > sd ? e : 1.; }
  /* the wipers: when did a blade last pass over this spot? */
  float lastWipe(vec2 q, float pu){ vec2 d = q - vec2(pu, -.03); float r = length(d); if (r > .62 || uWipe.z < .5) return -1e6;
    float phi = atan(d.y, -d.x), A = uWipe.y, P = uWipe.x, T = uWipe.w; if (phi < 0. || phi > A) return -1e6;
    float t1 = P * acos(clamp(1. - 2.*phi/A, -1., 1.)) / 6.2831853, t2 = P - t1, tau = mod(T, P), base = T - tau;
    return tau >= t2 ? base + t2 : tau >= t1 ? base + t1 : base - P + t2; }
  float bladeAt(vec2 q, float pu){ if (uWipe.z < .5) return 99.; float tau = mod(uWipe.w, uWipe.x), th = uWipe.y * (1. - cos(6.2831853 * tau / uWipe.x)) * .5;
    vec2 a = vec2(pu, -.03), dir = vec2(-cos(th), sin(th)), d = q - a; float t = clamp(dot(d, dir), 0., .6); return length(d - dir * t); }
  /* raindrops on the glass: beads that sit (or creep up the windscreen at speed), runners sliding down or blown back, the wipers clearing them */
  vec3 glassDrops(vec3 col, vec2 q, int w){
    float lum = dot(col, vec3(.3,.5,.2)); col *= vec3(.9,.93,.96);
    if (w == 0) { float b = min(bladeAt(q, .5), bladeAt(q, 1.32)); if (b < .007) return vec3(.02,.02,.025); }
    /* mud: bends the view behind it (the world seen through it shifts and smears), then browns it over */
    if (w == 0 && uMudOn > 0.) { vec4 m = texture(uMud, q / uMudSz); if (m.a > .02) { float op = uMudOn * 1.6;
      vec2 off = (m.rg - .5) * .03 * m.a; vec3 a0 = texture(uA, vUV).rgb, a1 = texture(uA, vUV + off).rgb, a2 = texture(uA, vUV - off * .6 + vec2(.004, 0.)).rgb;
      vec3 bent = clamp((a1 + a2) * .5 * col / max(a0, vec3(.05)), 0., 2.); col = mix(col, bent, clamp(m.a * 1.6 * min(1., op), 0., .85));
      vec3 mc = mix(vec3(.46, .44, .40), vec3(.32, .23, .15), uMudWater) * (.55 + .9 * m.b) * (.35 + lum * 1.2 + .05); col = mix(col, mc, clamp(m.a * .95 * op, 0., .97)); lum = dot(col, vec3(.3,.5,.2)); } }
    float dens = clamp(uGlassRain, 0., 1.);
    if (dens <= .001) return col;
    /* beads */
    vec2 qa = q; if (w == 0) qa.y -= uRunT * clamp((uSpd - 9.) * .012, 0., .3); else qa.x += uRunT * clamp(abs(uSpd) * .025, 0., .5);
    vec2 cell = floor(qa / .013); float hh = h2(cell + float(w) * 31.);
    if (hh < dens * .4) { vec2 c = (cell + .25 + .5 * vec2(h2(cell + 3.), h2(cell + 5.))) * .013; float r = .0018 + .0028 * h2(cell + 7.), dd = length(qa - c);
      float lw = w == 0 ? max(lastWipe(c + (q - qa), .5), lastWipe(c + (q - qa), 1.32)) : -1e6, born = lw + (.3 + 4.5 * h2(cell + 11.)) / max(.25, dens);
      if (dd < r && uWipe.w > born) { vec3 dc = mix(col * .55, vec3(lum * 1.4 + .06), .55); if ((qa - c).y > r * .25 && (qa - c).x < 0.) dc += vec3(.18 + lum * .6); return dc; } }
    /* runners */
    vec2 qb = q; float run = w == 0 ? (uSpd > 12. ? -.2 : .22) : .2; vec2 cl = floor(vec2(qb.x / .05, 0.)); float hc = h2(cl + 77. + float(w) * 9.);
    if (hc < dens * .35) { float spd = run * (.5 + hc * 1.4); float y = mod(qb.y + uRunT * spd + h2(cl + 13.) * 3., .9); float x = (cl.x + .3 + .4 * h2(cl + 17.)) * .05;
      float lw = w == 0 ? max(lastWipe(vec2(x, qb.y), .5), lastWipe(vec2(x, qb.y), 1.32)) : -1e6;
      if (abs(qb.x - x) < .0035 && y < .1 && uWipe.w > lw + 1.5 / max(.25, dens)) return mix(col * .6, vec3(lum * 1.3 + .08), .5) + (y < .012 ? vec3(.15 + lum * .4) : vec3(0.)); }
    return col; }
  /* the Family Portrait sprites block lamp light: a ray from this point to the lamp crosses the sprite's card (turned to face the lamp);
     where it hits a solid pixel, the point is in the sprite's shadow. Pixel-sharp at the feet, softer and lighter the farther it falls. */
  float sprShadow(vec3 P, vec3 Lp, vec3 cR){ float sh = 0.; for (int s = 0; s < 8; s++){ if (s >= uNS) break; vec3 C = uSprAt[s]; vec3 B = vec3(C.x, C.y - 1., C.z);
      vec2 n2 = B.xz - Lp.xz; float nl = length(n2); if (nl < .05) continue; n2 /= nl; vec3 D = Lp - P; float dn = dot(D.xz, n2); if (abs(dn) < 1e-4) continue;
      float t = dot((B - P).xz, n2) / dn; if (t <= 0. || t >= 1.) continue; vec3 X = P + D * t; vec2 rr = vec2(-n2.y, n2.x); if (dot(rr, cR.xz) < 0.) rr = -rr;
      float u = dot((X - B).xz, rr) / uSprSz + .5, v = (X.y - (B.y - .1333)) / uSprSz; if (u < 0. || u > 1. || v < 0. || v > 1.) continue;
      float dist = length(X - P), bl = min(.025, dist * .006), a = 0.; vec4 R = uSprUV[s];
      for (int k = -1; k <= 1; k++){ float uu = clamp(u + float(k) * bl, 0., 1.), vv = clamp(v + float(k) * bl * .5, 0., 1.); a += step(.5, texture(uSprTex, vec2(mix(R.x, R.z, uu), mix(R.w, R.y, vv))).a); }
      sh = max(sh, a / 3. * (1. - .55 * smoothstep(0., 5., dist))); }
    return sh; }
  vec3 lampsCS(vec3 p, vec3 cR){ vec3 s = vec3(0.); for (int i = 0; i < 40; i++){ if (i >= uNL) break; vec3 delta = p - uLp[i].xyz;
      float r = lrr(i), d2 = dot(delta, delta);
      if (d2 >= r*r) continue; // Outside the lamp, skip floor and warehouse tests.
      float k = lcut(i, p, 1. - sqrt(d2) / r); if (k <= 0.) continue;
      float vis = uNS > 0 ? 1. - sprShadow(p, uLp[i].xyz, cR) : 1.; s += uLc[i].rgb * uLc[i].a * k * k * vis; } float lm = dot(s, vec3(.299, .587, .114)); return max(vec3(0.), mix(vec3(lm), s, uLSat)); }
  bool outlineEdge(float depth, float opposite, float center) {
    if (depth >= 1.) return center < 400.;
    float slope = opposite >= 1. ? 0. : max(0., center - lin(opposite));
    return lin(depth) - center > slope * 2.5 + .4 + center * .04;
  }
  void main(){
    vec2 px = 1./uRes; vec4 A = texture(uA, vUV); float d = texture(uD, vUV).r; float mat = floor(A.a*255.+.5);
    int vehicle=-1;
    if(mat>=200. && mat<232.){
      vehicle=(int(mat)-200)%16;
      mat=mat<216. ? 95. : 88.;
    }
    bool sel = mat > 99.; if (sel) mat -= 100.;
    vec3 P = wpos(vUV, d); vec3 V = normalize(P - uCam); float dist = d >= 1. ? 1e4 : length(P - uCam);
    vec3 col;
    if (d >= 1.) col = sky(V);
    else {
      vec3 alb = A.rgb;
      /* base: the world in darkness, a cold moon fill */
      /* headlights, car beams and the flashlight: a sprite standing in the beam throws its shadow down it */
      vec3 cR0 = normalize(vec3(-V.z, 0., V.x)); float lit = 0.; for (int i = 0; i < 4; i++){ if (i >= uNHL) break; float cc = cone(P, i); if (cc > .01 && uNS > 0 && mat != 50.) cc *= 1. - sprShadow(P, uHLp[i], cR0); lit += cc; }
      vec3 litC = vec3(lit) + (mat == 50. ? lampsC(P) : lampsCS(P, normalize(vec3(-V.z, 0., V.x)))); lit = dot(litC, vec3(.3333));
      /* the Family Portrait sprite is lit evenly, like in the 2D game: all its light is worked out at its chest, not pixel by pixel */
      vec3 Pl = P; if (mat == 50.) { float bd = 1e9; for (int s = 0; s < 8; s++){ if (s >= uNS) break; float dd = length((uSprAt[s] - P).xz); if (dd < bd) { bd = dd; Pl = uSprAt[s]; } } if (bd > .9) Pl = P; }   /* a sprite that isn't one of the 8 nearest is lit where it actually stands, not at someone else's chest */ if (mat == 50.) { lit = 0.; litC = vec3(0.); vec3 Vs = normalize(Pl - uCam);
        /* lit from behind, its front stays dark (only its edges catch the light); lit from the camera's side, its front is bright */
        for (int i = 0; i < 4; i++){ if (i >= uNHL) break; if (length((uHLp[i] - Pl).xz) < .9) continue; float fb = dot(normalize(uHLp[i] - Pl), Vs); { float cc = cone(Pl, i) * clamp(.05 + .8 * max(0., -fb) + .3 * (1. - abs(fb)) * (1. - max(0., fb)), 0., 1.); lit += cc; litC += vec3(cc); } }
        for (int j = 0; j < 40; j++){ if (j >= uNL) break; float LL = length(Pl - uLp[j].xyz); float kk = lcut(j, Pl, clamp(1. - LL / lrr(j), 0., 1.)); float fb = dot(normalize(uLp[j].xyz - Pl), Vs); { float lk = uLc[j].a * kk * kk * clamp(.05 + .8 * max(0., -fb) + .3 * (1. - abs(fb)) * (1. - max(0., fb)), 0., 1.); lit += lk; litC += uLc[j].rgb * lk; } } }
      /* the light's colour on the sprite follows the saturation setting too: under a blue lamp you go blue */
      if (mat == 50.) { float lm = dot(litC, vec3(.299, .587, .114)); litC = max(vec3(0.), mix(vec3(lm), litC, uLSat)); }
      /* flat light: the sky's fill, the sun or moon unless something blocks it, the headlights and lamps; no shading by surface angle */
      float vis = lightVis(P);
      vec3 surfaceNormal=cross(dFdx(P),dFdy(P));
      float wk = whK(P), ind = max(indoor(P), 1. - wk); float nsh = 1.;   /* the racing game: trucks, signs and people are brighter on the faces turned to the sun and darker on the ones turned away (the ground keeps its flat light) */
      if (uSunShade > .5 && mat < 20.) { vec3 Ng = cross(dFdx(P), dFdy(P)); float nl = length(Ng); if (nl > 1e-9) { Ng /= nl; if (dot(Ng, P - uCam) > 0.) Ng = -Ng; nsh = .6 + .55 * clamp(dot(Ng, uSun) * .85 + .3, 0., 1.); if (uMaxL > .5) nsh = .38 + 1.05 * clamp(dot(Ng, uSun) * .9 + .25, 0., 1.); if (uCel > .5 && uMaxL < .5) nsh = nsh > .93 ? 1.14 : nsh > .74 ? .9 : .62; } }   /* cartoon shading: three flat steps of light */
      /* sky cover: how much is overhead here (a bridge deck, a canopy). Five readings round the spot for soft edges; the closer the cover, the darker */
      float cov = 0.; if (uAOon > 0.) { vec3 Na = cross(dFdx(P), dFdy(P)); float nla = length(Na); Na = nla > 1e-9 ? Na / nla : vec3(0., 1., 0.); if (dot(Na, P - uCam) > 0.) Na = -Na;
        vec3 Pa = P + vec3(Na.x, 0., Na.z) * 1.8;   /* a steep face looks for cover from a step out in front of it, not from its own top */
        for (int k = 0; k < 5; k++) { vec2 o2 = k == 0 ? vec2(0.) : vec2(k == 1 ? 1. : k == 2 ? -1. : 0., k == 3 ? 1. : k == 4 ? -1. : 0.) * 2.2;
          vec3 q = Pa + vec3(o2.x, 0., o2.y); vec4 c4 = uAOvp * vec4(q, 1.); vec2 tu = c4.xy * .5 + .5; if (tu.x < 0. || tu.y < 0. || tu.x > 1. || tu.y > 1.) continue;
          float hd = texture(uAOtex, tu).r; if (hd >= 1.) continue; float top = uAOrange.x - hd * uAOrange.y, gap = top - P.y;
          if (gap > (k == 0 ? .45 : 2.2)) cov += (1. - smoothstep(5., 24., gap)) * .2; }   /* the readings to the sides only count real overhead cover (a deck, a canopy), not a person or a wall beside the spot */
        cov *= uAOon; }
      vec3 base = (uAmbC * (1. + uFlash * 4.) * (1. - .75 * indoor(P)) + uKeyC * nsh * mix(1. - uShadowDark, 1., uCel > .5 ? step(.5, vis) : vis) * (1. - .6 * indoor(P))) * wk;
      base *= 1. - .82 * cov;
      // Warm direct sun and blue sky fill. Leave local lights and interiors alone.
      float clearDay = uDay * (1. - ind) * (1. - uStorm);
      base *= 1. + clearDay * mix(vec3(-.08, -.015, .065), vec3(.035, .005, -.045), vis);
      float heat=0.; vec3 lavaDir=vec3(0.);
      if(uFire>.5){
        vec3 g=cross(dFdx(P),dFdy(P)), N=g/max(length(g),.00001);
        if(dot(N,V)>0.) N=-N;
        vec2 uv=P.xz/uFireMap.x+.5;
        float ht=max(P.y-uFireMap.y,0.), offset=(14.+ht*.29)/uFireMap.x;
        vec4 mask=vec4(textureLod(uLavaMask,uv+vec2(offset,0.),3.).r,textureLod(uLavaMask,uv-vec2(offset,0.),3.).r,
                       textureLod(uLavaMask,uv+vec2(0.,offset),3.).r,textureLod(uLavaMask,uv-vec2(0.,offset),3.).r);
        vec3 flow=normalize(vec3(mask.x-mask.y,-.72,mask.z-mask.w));
        lavaDir=flow;
        heat=(.26+.28*dot(mask,vec4(1.)))*(.92+.08*sin(uTime*3.+P.x*.25+P.z*.17))/(1.+ht*.008);
        base=vec3(.31,.285,.36)+vec3(1.4,.36,.065)*heat*(.31+max(0.,dot(N,flow)));
        vec3 rel=P-uNose;
        float z=dot(rel,uDrive);
        if(uLampsOn>.5 && z>0. && z<62.){
          float x=dot(rel,uSide), y=dot(rel,cross(uSide,uDrive))+.045*z;
          vec2 beams=vec2(x-.74,x+.74)/(.34+.22*z);
          float cone=exp(-2.3*pow(abs(y)/(.3+.108*z),2.))*dot(exp(-2.15*beams*beams),vec2(1.));
          base+=vec3(1.46,1.37,1.14)*cone*(1.-smoothstep(18.,62.,z));
        }
        base*=1.-.48*cov;
      } else if(evening()>0.){
        base=mix(base,vec3(.425,.40,.49)+vis*nsh*vec3(.78,.405,.17),evening()*.63);
      }
      col = alb * (base + litC * 1.35 * mix(vec3(1.), vec3(1.,.95,.86), uDay)) * mix(mix(vec3(.75,.85,1.15), vec3(1.), ind), vec3(1.), clamp(lit + uDay * wk,0.,1.));
      /* a person on a dark street is as dark as the street: unless a light is actually on them, the night swallows them */
      if (mat == 50.) col *= mix(.58 * wk, 1., clamp(lit * 1.4 + uDay * wk, 0., 1.)); else col *= whAO(P);
      /* MAX graphics: truck paint is glossy, and soaked when it's wet: darker, the sun a hard highlight on it (only where the sun reaches), the sky mirrored in it */
      if (uFire<.5 && uPaintGl > 0. && mat == 1.) { vec3 Nn = normalize(cross(dFdx(P), dFdy(P))); if (dot(Nn, V) > 0.) Nn = -Nn; vec3 Rf = reflect(V, Nn); if (abs(Nn.y) < .6) Rf = normalize(Rf + vec3(0., (fract(P.y / 1.3 + .15) - .5) * .9, 0.));   /* the body's curve: the flat panels bend the reflection, so the horizon runs along the doors */ float w = clamp(uPaintGl - .15, 0., 1.);
        float spk = pow(max(0., dot(Rf, uSun)), mix(14., 60., w));
        /* reflections: follow the bounced line out from the paint; the first thing on screen it passes behind (another truck, a person, a tree) shows in the paint, else the sky */
        vec3 refl = Rf.y > -.02 ? sky(Rf) : mix(uAmbC * .9 + uKeyC * .35, uAmbC * .5, clamp(-Rf.y * 3., 0., 1.));   /* nothing on screen in the way: the sky above the horizon, the dark ground below it, so a hard horizon line runs along the doors like on a real car */ float jr = .5;
        for (int k = 1; k <= 18; k++) { float t = (float(k) + jr) * (float(k) + jr) * .05; vec4 c4 = uVP * vec4(P + Nn * .04 + Rf * t, 1.); if (c4.w <= .1) break; vec2 su = c4.xy / c4.w * .5 + .5;
          if (su.x < 0. || su.y < 0. || su.x > 1. || su.y > 1.) break; float dq = texture(uD, su).r; if (dq >= 1.) continue; float Lq = lin(dq);
          if (c4.w > Lq + .03 && c4.w < Lq + .6 + t * .15) { vec4 a2 = texture(uA, su); refl = a2.rgb * (uAmbC + uKeyC * .9); break; } }
        float fres = .3 + .6 * pow(1. - abs(dot(V, Nn)), 3.);
        float star = pow(max(0., dot(Rf, uSun)), 400.);   /* the hard pin-point glint, white hot */
        col = col * (1. - .2 * w - fres * .35) + uKeyC * spk * vis * (1.4 + 3. * w) + vec3(1.,.97,.9) * star * vis * 6. * length(uKeyC) + refl * fres * (.9 + 1. * w); }
      /* moon rim: if the pixel toward the moon is farther away or sky, this pixel is an edge the moon catches */
      float rim = 0.; float myL = lin(d);
      float dBack = texture(uD, lbc(vUV - uMoonDir2 * px)).r; float slope = dBack >= 1. ? 0. : max(0., myL - lin(dBack));
      for (int k = 1; k <= 3; k++){ if (float(k) > uRimW) break; vec2 q = lbc(vUV + uMoonDir2 * px * float(k)); float dq = texture(uD, q).r;
        if (dq >= 1. || lin(dq) - myL > (uMaxL > .5 && (mat == 95. || mat == 1. || mat == 50.) ? slope * float(k) * 1.5 + .07 + myL * .012 : slope * float(k) * 2.5 + .3 + myL * .03)) { rim = 1. - float(k-1)*.3; break; } }
      if (mat != 50.) col += uRimC * rim * uRim * shine(mat) * (.5 + .5*alb.g/max(.2,alb.g)) * (vis * .7 + .3) * (1. - ind);
      // Directional silhouette for the driver, passengers and airborne sprite bodies.
      bool person=mat>=91. && mat<=95.;
      // Sprite normals face the camera. Instead use the vehicle axes and
      // project the incoming ray to the sloping windshield or a side window.
      if(person || mat==89. || mat==88.){
        vec3 drive=uDrive, side=uSide, nose=uNose;
        if(vehicle>=0){
          int idx=vehicle*3;
          nose=uFleet[idx]; drive=uFleet[idx+1]; side=uFleet[idx+2];
        }
        vec3 upCab=cross(side,drive), rel=P-nose;
        vec3 local=vec3(dot(rel,drive)+2.45,dot(rel,upCab)+1.04,dot(rel,side));
        vec3 sunCab=vec3(dot(uSun,drive),dot(uSun,upCab),dot(uSun,side));
        float frontT=(1.188-local.x-.75*(local.y-1.346))/max(.001,sunCab.x+.75*sunCab.y);
        float sideT=(.99-sign(sunCab.z)*local.z)/max(.001,abs(sunCab.z));
        vec3 hit=local+sunCab*max(0.,min(frontT,sideT));
        // Window sill, roof and A pillars shape one beam across the whole cab.
        float front=step(frontT,sideT);
        float frame=mix(smoothstep(-.13,.01,hit.x)*(1.-smoothstep(.85,1.01,hit.x)),
                        1.-smoothstep(.75,.94,abs(hit.z)),front);
        float pane=frame*smoothstep(1.17,1.36,hit.y)*(1.-smoothstep(1.76,1.93,hit.y));
        float day=smoothstep(-.055,.025,uSun.y)*(1.-uStorm)*(1.-.72*uCloud);
        float direct=day*pane*smoothstep(-.1,.48,sunCab.x+.65*abs(sunCab.z));
        float fireHit=heat*clamp(.33+dot(lavaDir,drive)+.5*abs(dot(lavaDir,side)),0.,1.);
        float seat=person ? (1.-smoothstep(.43,.7,abs(local.x+.12)))*
            (1.-smoothstep(.75,.96,abs(local.z)))*smoothstep(.94,1.22,local.y) : 1.;
        // Modulate the original pigment. No constant white contribution to ink or rubber.
        vec3 pigment=max(vec3(0.),mix(vec3(dot(alb,vec3(.299,.587,.114))),alb,person?1.18:1.04));
        vec3 warmth=mix(vec3(1.,.58,.22),vec3(1.,.94,.85),smoothstep(.08,.55,uSun.y));
        float bounce=day*(.13+.24*max(0.,sunCab.x))*(1.-smoothstep(1.66,2.12,local.y));
        vec3 energy=warmth*(direct*(person?1.65:2.3)+bounce)+vec3(1.,.33,.07)*fireHit+min(litC,vec3(1.))*.38;
        // A low sun fills the cab even below the sill. Preserve upholstery
        // grain and seams by lighting the underlying pigment, never a grey veil.
        if(mat==88.){
          float lowSun=day*(1.-smoothstep(.18,.55,uSun.y));
          float through=lowSun*smoothstep(.35,.94,sunCab.x);
          float rear=1.-smoothstep(-.12,.32,local.x);
          float lining=smoothstep(1.46,1.91,local.y);
          float spill=through*mix(1.6,2.55,rear)*(1.-.48*lining);
          float beam=direct*(1.1+1.5*rear);
          energy+=vec3(1.,.68,.34)*(spill+beam);
        }
        if(!person){
          vec3 n=surfaceNormal/max(length(surfaceNormal),1.e-9);
          if(dot(n,V)>0.) n=-n;
          energy*=.55+.82*max(dot(n,uSun),0.)+.16*max(dot(n,upCab),0.);
        }
        vec3 bright=col+pigment*energy*seat;
        // Compress only the highlights, with the same scale on every colour channel.
        float peak=max(bright.r,max(bright.g,bright.b));
        float hi=max(0.,peak-.80);
        vec3 mapped=bright*((min(.80,peak)+.20*hi/(.20+hi))/max(.0001,peak));
        // The window and weather have already attenuated the trim light.
        float coverage=mat==88. ? 1. : seat*clamp(direct+bounce+fireHit+lit,0.,1.);
        col=mix(col,mapped,coverage);
      }
      bool body=mat==1. || mat==2. || mat==3. || mat==4. || mat==89.;
      if((body || person) && uGoldenRim>0.){
        float facing=smoothstep(-.55,.92,dot(V,uSun));
        vec2 delta=(uSunUV.xy-vUV)*uRes;
        vec2 toward=(uMaxL>.5 && uRays>0.) ? delta/max(length(delta),.01) : uMoonDir2;
        toward=normalize(vec2(toward.x,max(.25,toward.y)));
        if(uFire>.5) toward=vec2(.22,-.97);
        float contour=0.;
        for(int k=1;k<=3;k++){
          if(k>1 && (person || uMaxL<.5)) break;
          vec2 tap=lbc(vUV+toward*px*float(k));
          float z=texture(uD,tap).r;
          if(z>=1. || lin(z)>myL+(person?.028:.105)+myL*.012*float(k)){
            contour=k==1?1.:(k==2?.35:.11); break;
          }
        }
        float strength=contour*uGoldenRim*(1.-smoothstep(35.,95.,myL));
        vec3 gold=mix(vec3(1.,.27,.025),vec3(1.,.82,.35),contour*contour);
        if(uFire>.5){ gold=vec3(1.,.37,.035); strength*=.57+heat; }
        else {
          strength*=(.24+.76*facing)*(.32+.68*vis);
          if(mat==1.) col*=1.-.21*facing*evening();
          if(mat==89. || (uPaintGl>0. && (mat==3. || mat==2.))){
            vec3 g=cross(dFdx(P),dFdy(P)), n=g/max(length(g),1e-6);
            float spec=pow(max(0.,dot(reflect(V,n),uSun)),34.);
            col+=vec3(1.,.74,.28)*uDay*(.38*spec+.25*contour*facing)*(.24+.76*vis);
          }
        }
        if(mat==89.) strength*=1.+.32*facing;
        col+=gold*strength*(1.-.54*min(col,vec3(1.)));
        if(strength>.08) rim=max(rim,contour);
      }
      /* Family Portrait's edge light, on the sprite visitor (material 50): a bright line along the side facing each headlight or lamp,
         strongest when the light is behind it, gone when it's lit straight from the camera's side */
      /* a coloured light grades the sprite like real light on a painting: blacks stay black, the midtones and highlights take the light's colour */
      if (mat == 50.) { float mx = max(litC.r, max(litC.g, litC.b)); if (mx > .02) { vec3 hc = litC / mx; float hl = max(.18, dot(hc, vec3(.299, .587, .114)));
        float lum = dot(col, vec3(.299, .587, .114)), wC = clamp(uLSat * .45, 0., 1.6) * clamp(mx * 1.3, 0., 1.) * (1. - 1. / (1. + 8. * (1. - min(hc.r, min(hc.g, hc.b)))));
        vec3 graded = lum * hc / hl; col = mix(col, graded, clamp(wC * smoothstep(.03, .3, lum), 0., 1.)); } }
      bool isMerc = mat == 76. || mat == 77.;
      if (mat == 50. || (isMerc && uMercRim > 0.)) { float er = 0.; vec3 ec = vec3(0.);
        for (int i = 0; i < 24; i++){ vec3 Lp; vec3 Lc; float I;
          if (i < 4) { if (i >= uNHL || length((uHLp[i] - Pl).xz) < .9) continue; I = cone(Pl, i); Lp = uHLp[i]; Lc = uHLc[i].rgb; }
          else { int j = i - 4; if (j >= uNL) continue; float LL = length(Pl - uLp[j].xyz); float kk = lcut(j, Pl, clamp(1. - LL / lrr(j), 0., 1.)); I = uLc[j].a * kk * kk; Lp = uLp[j].xyz; Lc = uLc[j].rgb; }
          if (I < .12) continue; vec3 lw = normalize(Lp - Pl);   /* only lights you're close to edge-light the sprite */ float fb = dot(lw, normalize(Pl - uCam));
          float k = clamp(max(0., fb) * 1.1 + (1. - abs(fb)) * .55 * (1. - max(0., -fb)), 0., 1.); if (k < .05) continue;
          /* which way the light is on screen: left/right of the camera and above/below the sprite's chest. Only the pixel edges
             facing it light up: the side edges toward it (a column of 1 px) and the top edges if it's above; never the far side or the feet */
          vec3 cR = normalize(vec3(-V.z, 0., V.x)); float sd = dot(lw, cR), up = lw.y;
          vec4 qa = uVP * vec4(Pl, 1.), qb = uVP * vec4(Pl + cR * .0333, 1.); float spx = clamp(length((qb.xy / qb.w - qa.xy / qa.w) * .5 * uRes), 1., 12.);   /* one fine (Generation 5) sprite pixel, in screen pixels: the edge light is that thick */
          float hit = 0.;
          if (abs(sd) > .12) { float mq = floor(texture(uA, lbc(vUV + vec2(sign(sd), 0.) * px * spx)).a * 255. + .5); if (mq > 99.) mq -= 100.; if (isMerc ? (mq != 76. && mq != 77.) : mq != 50.) hit = max(hit, smoothstep(.12, .6, abs(sd))); }
          if (up > .15) { float mq = floor(texture(uA, lbc(vUV + vec2(0., 1.) * px * spx)).a * 255. + .5); if (mq > 99.) mq -= 100.; if (isMerc ? (mq != 76. && mq != 77.) : mq != 50.) hit = max(hit, smoothstep(.15, .7, up) * (.55 + .45 * smoothstep(.05, .5, sd * sign(sd)))); }
          if (!isMerc) hit *= smoothstep(.22, .55, P.y - Pl.y + 1.);   /* the feet and shins stay dark */
          /* the cloth's relief: brightness read as height, so the raised side of a fold facing the light catches a little (slider-scaled) */
          if (uFpFx > .001 && !isMerc) { float hp = max(1., spx * .5); vec2 dl = normalize(vec2(sd, max(0., up) * 1.2) + vec2(1e-4)); vec4 nbA = texture(uA, lbc(vUV + dl * px * hp));
            float mq2 = floor(nbA.a * 255. + .5); if (mq2 > 99.) mq2 -= 100.; if (mq2 == 50.) { float dh = dot(alb - nbA.rgb, vec3(.333)); hit = max(hit, smoothstep(.025, .09, dh) * .38 * (.5 + .5 * k) * uFpFx * (1. - max(0., fb))); } }   /* the relief only from lights to the side or in front: a light behind never lights up the face */
          er += I * k * hit; ec += Lc * I * k * hit; }
        if (er > 0.) { vec3 eC = ec / er; eC = max(vec3(0.), mix(vec3(dot(eC, vec3(.299, .587, .114))), eC, uLSat)); col += eC * min(1.5, er * 2.4) * (isMerc ? uMercRim : uSprRim); } }
      /* soaked cloth under a light: a touch more contrast and a few glints (strength from the "People: wet sheen and relief" slider) */
      if (mat == 50. && uFpWet > .02 && uFpFx > .001) { float lm = max(litC.r, max(litC.g, litC.b)), la = dot(alb, vec3(.333));
        if (la > .07) { float L = dot(col, vec3(.333)); col = mix(col, max(vec3(0.), (col - L) * 1.6 + L * (.75 + 1.1 * smoothstep(.12, .35, la))), uFpWet * clamp(lm * 1.5, 0., 1.) * min(1., uFpFx));
          float gl = pow(h2(floor(P.xz * 30.) + floor(P.y * 30.) * 7.13 + floor(uTime * 2.5)), 22.); col += litC * gl * 2.5 * uFpWet * uFpFx; } }
      /* a cigarette's tip glows on its own: dull red between drags, bright red-hot while they draw on it */
      if (mat == 50.) { vec3 a255 = alb * 255.; if (distance(a255, vec3(96., 206., 252.)) < 2.5) col = vec3(.55, .88, 1.) * 1.8; else if (distance(a255, vec3(150., 212., 238.)) < 2.5) col = vec3(.5, .75, .95) * .9; else if (distance(a255, vec3(201., 61., 33.)) < 2.5) col = vec3(.95, .2, .05) * (1.1 + .25 * sin(uTime * 7.)); else if (distance(a255, vec3(254., 66., 22.)) < 2.5) col = vec3(1., .32, .08) * 2.8;
        /* wet glints on a soaked cloak: a dull grey in the dark, a sharp sparkle in the colour of whatever light finds them */
        else if (distance(a255, vec3(150., 104., 70.)) < 2.5) { col = vec3(.05, .03, .02) + uAmbC * .3 + litC * vec3(1.9, 1.5, 1.2) * (.8 + .4 * h2(floor(uTime * 3.) + P.xz)); }   /* leather catching the light */
        else if (distance(a255, vec3(216., 190., 110.)) < 2.5) { col = vec3(.09, .07, .03) + uAmbC * .5 + litC * vec3(2.4, 2., 1.1); }   /* the brass buckle */
        else if (distance(a255, vec3(132., 136., 146.)) < 2.5) { col = vec3(.035, .036, .04) + uAmbC * .45 + litC * 2.2 * (.8 + .4 * h2(floor(uTime * 4.) + P.xz)); }   /* polished shoes */
        else if (distance(a255, vec3(205., 214., 226.)) < 2.5 || distance(a255, vec3(176., 188., 200.)) < 2.5) { float g = distance(a255, vec3(205., 214., 226.)) < 2.5 ? 1. : .7, lm2 = max(litC.r, max(litC.g, litC.b));
          float tw = .75 + .4 * h2(floor(P.xy * 40.) + floor(uTime * 1.5)); col = (vec3(.07, .075, .085) + uAmbC * .5 + litC * 2.6 * tw) * g * vec3(.86, .92, 1.); } }
      /* neon and lit signs: their own colour, glowing; 46 flickers like a dying tube */
      if (mat == 45.) col = alb * 2.1;
      if (mat == 46.) col = alb * 2.1 * (h2(floor(vec2(uTime * 9., P.x * 3. + P.z))) > .12 ? 1. : .15);
      if (mat == 78.) col = alb;   /* cinema art pack: the picture's own colours, as drawn, not lit by the scene */
      /* wet paint: glossy. Each lamp and beam is mirrored in the paint as a hard highlight, sharper on the flat tops; dry paint has a little of it */
      if (mat == 66.) { vec3 Nn = normalize(cross(dFdx(P), dFdy(P))); if (dot(Nn, V) > 0.) Nn = -Nn; vec3 Rf = reflect(V, Nn); float gl = (.25 + .75 * uStWet) * uCarGl, sh = Nn.y > .6 ? 90. : 40.; vec3 sp = vec3(0.);
        for (int j = 0; j < 40; j++){ if (j >= uNL) break; vec3 lv = uLp[j].xyz - P; float ld = length(lv); sp += uLc[j].rgb * uLc[j].a * pow(max(0., dot(Rf, lv / ld)), sh) * lcut(j, P, clamp(1.5 - ld / (lrr(j) * 2.), 0., 1.)); }
        for (int i = 0; i < 4; i++){ if (i >= uNHL) break; vec3 lv = uHLp[i] - P; float ld = length(lv); sp += uHLc[i].rgb * uHLc[i].a * pow(max(0., dot(Rf, lv / ld)), sh) * clamp(1. - ld / 30., 0., 1.) * 1.5; }
        col += sp * gl * 1.3 + sky(Rf) * .04 * gl * max(0., Nn.y); }
      /* the Mercedes: paint takes the same gloss and wetness as the other cars; anything pale and grey in its paint (chrome trim, rims, grille, lamps) is metal and glints hard */
      if (mat == 76. || mat == 77.) { vec3 Nn = normalize(cross(dFdx(P), dFdy(P))); if (dot(Nn, V) > 0.) Nn = -Nn; vec3 Rf = reflect(V, Nn);
        float la = dot(alb, vec3(.333)), sat = max(alb.r, max(alb.g, alb.b)) - min(alb.r, min(alb.g, alb.b)), chrome = smoothstep(.42, .62, la) * (1. - smoothstep(.05, .12, sat)) * (Nn.y > .75 ? .25 : 1.);   /* bright grey paint that isn't on the roof or bonnet: trim, grille, rims, lamps */
        float gl = (.25 + .75 * uStWet) * uCarGl, sh = mix(Nn.y > .6 ? 60. : 30., 110., chrome); vec3 sp = vec3(0.);
        for (int j = 0; j < 40; j++){ if (j >= uNL) break; vec3 lv = uLp[j].xyz - P; float ld = length(lv); sp += uLc[j].rgb * uLc[j].a * pow(max(0., dot(Rf, lv / ld)), sh) * lcut(j, P, clamp(1.5 - ld / (lrr(j) * 2.), 0., 1.)); }
        for (int i = 0; i < 4; i++){ if (i >= uNHL) break; vec3 lv = uHLp[i] - P; float ld = length(lv); sp += uHLc[i].rgb * uHLc[i].a * pow(max(0., dot(Rf, lv / ld)), sh) * clamp(1. - ld / 30., 0., 1.) * 1.5; }
        sp += uKeyC * pow(max(0., dot(Rf, uSun)), sh) * uDay * 1.5;
        col += min(sp * (gl * 1.3 + chrome * uMercGlint * 2.5), vec3(2.5)) + sky(Rf) * (.05 * gl * max(0., Nn.y) + chrome * uMercGlint * .2); }
      /* car glass: a streak of whatever light is on it slanting across the windscreen, the rain beads catching it brighter */
      if (mat == 68.) { float band = smoothstep(.72, .8, fract((P.x + P.z) * 1.1 + P.y * 2.3)) * (1. - smoothstep(.8, .88, fract((P.x + P.z) * 1.1 + P.y * 2.3)));
        col = alb * (base * .6 + litC * .5) + litC * (band * .3 + (dot(alb, vec3(.333)) > .1 ? .55 : 0.)) + sky(reflect(V, vec3(0., 1., 0.))) * .05 * uCarGl; }
      /* the wet street: every lamp and sign mirrored as a long streak toward you, broken up by the surface; puddles sharper */
      if (uStWet > .01 && (mat == 61. || mat == 62. || mat == 65. || mat == 67.)) { vec3 cR = normalize(vec3(-V.z, 0., V.x));
        /* the surface breaks the reflection up: drier patches, a glint off every wet stone in the asphalt (fewer on concrete), ragged edges;
           only the puddles are smooth mirrors */
        float pm = smoothstep(.6, .74, vn2(P.xz * .45 + 3.)), mic = h2(floor(P.xz * 24.)), mic2 = h2(floor(P.xz * 48.) + 7.), med = vn2(P.xz * 2.3 + 1.) * .7 + vn2(P.xz * 7.1 + 5.) * .3;
        float wetM = mix(.18, 1., smoothstep(.3, .72, med)), glint = mat == 61. ? (mic > .58 ? .55 + mic2 * 1.5 : .06 + mic2 * .2) : (mic > .74 ? .45 + mic2 * 1.1 : .04 + mic2 * .14);
        float tex = mix(glint * wetM, 1.15, pm), jit = (mic - .5) * .03 * (1. - pm) + (vn2(P.xz * 5.) - .5) * .02 * (1. - pm);
        float rough = (mat == 61. ? 1. : 1.7) * (1.6 - pm * .9); vec3 sp = vec3(0.);
        for (int j = 0; j < 40; j++){ if (j >= uNL) break; vec3 Lm = vec3(uLp[j].x, 2. * P.y - uLp[j].y, uLp[j].z); vec3 dv = normalize(Lm - uCam) - V; float dx = dot(dv, cR) + jit;
          float s = exp(-dx * dx * 9000. / rough - dv.y * dv.y * 420. / rough); sp += uLc[j].rgb * uLc[j].a * s * lcut(j, P, clamp(1.4 - length(uLp[j].xyz - P) / (lrr(j) * 2.5), 0., 1.)); }
        for (int i = 0; i < 4; i++){ if (i >= uNHL) break; vec3 Lm = vec3(uHLp[i].x, 2. * P.y - uHLp[i].y, uHLp[i].z); vec3 dv = normalize(Lm - uCam) - V; float dx = dot(dv, cR) + jit;
          sp += uHLc[i].rgb * uHLc[i].a * exp(-dx * dx * 7000. / rough - dv.y * dv.y * 380. / rough) * .55 * max(0., dot(uHLd[i], normalize(uCam - uHLp[i])) + .12); }
        col += sp * uStWet * tex * 1.4 + sky(reflect(V, vec3(0., 1., 0.))) * .04 * uStWet * (.3 + .7 * pm); }
      /* a soft dark patch on the ground under each person's feet, so they always stand on the street, whatever the lights do */
      if (mat != 50. && uNS > 0) { float ao = 0.; for (int k = 0; k < 8; k++){ if (k >= uNS) break; vec3 F = uSprAt[k] - vec3(0., 1., 0.); float hy = P.y - F.y; if (hy > .35 || hy < -.3) continue;
          vec2 dd = (P.xz - F.xz) * vec2(1., 1.); float r = length(dd); ao = max(ao, (1. - smoothstep(.12, .55, r)) * (1. - smoothstep(.05, .35, hy))); }
        col *= 1. - .55 * ao; }
      /* puddles: mirror the sky and the moon */
      /* puddles: dark muddy water that mirrors the sky. How much it mirrors follows the angle (looking straight down you see into the water;
         at a low angle it's a mirror) and the weather: under a grey sky the reflection is a dull grey, not a glare; the sun only glints in
         a puddle when it's out */
      if (mat == 23.) { vec3 r = reflect(V, vec3(0.,1.,0.)); float wob = sin(P.x*9.+uTime*3.)*sin(P.z*7.-uTime*2.)*.01; r.x += wob; r = normalize(r);
        float ov = clamp(max(uCloud, uStorm), 0., 1.), cs = clamp(-V.y, 0., 1.), fr = .04 + .96 * pow(1. - cs, 5.), sunOut = (1. - smoothstep(.35, .8, ov)) * uDay;
        vec3 water = alb * lit * .42, refl = sky(r) * mix(1., .55, ov) * mix(.35, 1., fr) * uPud;
        col = mix(water, refl, mix(.35, .85, fr)) + uKeyC * pow(max(0., dot(r, uSun)), 380.) * sunOut * 2.5 * uPud; }
      /* the sea: wherever the ground lies lower than the water level it is seen through the water: sand in the shallows, turquoise, then deep blue;
         a net of light on the bottom, swells and crests drifting by, white foam where it meets the shore, the sky on it at a glancing angle, glints of sun */
      if (uWat.x > -50. && P.y < uWat.x && ((mat > 19.5 && mat < 26.) || mat == 40. || mat == 90.)) { float dp = uWat.x - P.y, t = uTime; vec2 q = P.xz;
        float w1 = sin(q.x * .55 + t * 1.1 + sin(q.y * .31 + t * .5) * 2.) * sin(q.y * .47 - t * .9 + sin(q.x * .23) * 1.6);
        float w2 = vn2(q * .9 + vec2(t * .35, -t * .25)), w3 = vn2(q * .9 - vec2(t * .3, t * .4) + 7.3), cau = 1. - smoothstep(0., .22, abs(w2 - w3)), shal = exp(-dp * .75), dl = mix(.3, 1., uDay);
        vec3 bed = col * vec3(.92, 1.02, 1.) + uWatC * .12, wc = mix(uWatC * (.88 + .12 * w1), uWatD, smoothstep(.5, 5., dp)) * dl;
        col = mix(wc, bed, shal * .8); col += vec3(.5, .9, .85) * cau * .2 * shal * dl;
        float fw = .14 + .08 * sin(t * .9 + q.x * .21 + q.y * .13), fo = 1. - smoothstep(fw * .6, fw, dp), fb = abs(dp - (.55 + .3 * sin(t * .7 + q.x * .17))) < .045 ? .6 : 0.;
        col = mix(col, vec3(.96, 1., 1.) * dl, clamp(fo + fb * (1. - fo), 0., 1.) * .9);
        col = mix(col, vec3(.8, .97, 1.) * dl, smoothstep(.72, .95, w1) * smoothstep(.8, 2.5, dp) * .5);
        float gl2 = pow(1. - clamp(-V.y, 0., 1.), 4.); col = mix(col, sky(reflect(V, vec3(0., 1., 0.))), gl2 * .45);
        col += vec3(1., .96, .85) * step(.965, vn2(q * 3.1 + vec2(t * .8, t * .5))) * smoothstep(.05, .4, uSun.y) * uDay * .9; }
      if(uFire>.5 && (mat==22. || mat==23. || (uWat.x> -50. && P.y<uWat.x && mat>=20. && mat<=25.))){
        vec2 q=P.xz*.22;
        float melt=vn2(q+uTime*.18)*.65+vn2(q*2.5-uTime*.11)*.35;
        float seam=1.-smoothstep(.015,.095,abs(melt-.49));
        col=mix(vec3(.54,.039,.003),vec3(1.26,.33,.008),smoothstep(.19,.7,melt))+seam*vec3(.65,.48,.056);
      }
      /* lamps and lit windows glow on their own */
      if (mat == 4.) col = mix(col, vec3(1.,.96,.82) * 1.4, uLampsOn);
      if (mat == 44.) col = (inWHb(P) > .5 && uWH2.w < .5) ? alb * .04 : vec3(1.,.96,.82) * 1.4;   /* a warehouse lamp that's switched off is just a dark lens */
      if (mat == 6.) col = mix(col, vec3(1.,.15,.1) * (.5 + uBrake), max(uLampsOn*.6, uBrake));
      if (mat == 37.) col = mix(alb * base * .6, vec3(1.,.72,.38) * (.75 + .1*h2(floor(P.xy*3.))), uNightL);
      if (mat == 38.) col = mix(col, vec3(1.,.9,.7) * 1.5, uNightL);
      if (mat == 39.) col = alb * 1.7;   /* neon: lit on its own */
      if (mat == 5.) col = mix(col, vec3(1.,.6,.15), uLampsOn*.5);
      /* outlines: a dark line where this thing stands in front of something farther away */
      // Each axis shares its two depth samples between opposite edge tests.
      if (uOutline > 0. && rim == 0. && mat != 37. && mat != 38. && mat != 50.) {
        for (int axis = 0; axis < 2; axis++) {
          vec2 stepUV = axis == 0 ? vec2(px.x, 0.) : vec2(0., px.y);
          float a = texture(uD, lbc(vUV + stepUV)).r;
          float b = texture(uD, lbc(vUV - stepUV)).r;
          if (outlineEdge(a, b, myL) || outlineEdge(b, a, myL)) {
            col *= 1. - .55 * uOutline;
            break;
          }
        }
      }
      if (sel) { float e = 0.; for (int k = 0; k < 4; k++){ vec2 o2 = k==0?vec2(1,0):k==1?vec2(-1,0):k==2?vec2(0,1):vec2(0,-1); float mq = floor(texture(uA, vUV + o2*px).a*255.+.5); if (mq < 100.) e = 1.; }
        col = mix(col, vec3(1.,.85,.3), e * (.6 + .4*uSelPulse)) + alb*.1; }
      /* bitmap light on the buildings: the light on brick, stone and pavement falls in a few hard steps, dithered where the steps meet, like pixel art */
      if (uBands > .5 && (mat == 62. || mat == 63. || mat == 64. || mat == 65. || mat == 67.)) {
        vec3 lt = col / max(alb, vec3(.03)); float l = dot(lt, vec3(.3, .59, .11)), q = (floor(l * uBands) + .5) / uBands; col *= mix(1., clamp(q / max(l, 1e-3), 0., 3.), smoothstep(.0, .06, l)); }
      /* fog */
      float f=1.-exp(-dist*uFog*.012);
      vec3 haze=mix(uFogC,vec3(.95,.55,.31),evening()*.68);
      if(uFire>.5){
        haze=vec3(.054,.012,.014)+vec3(.31,.046,.003)*exp(-max(0.,P.y-uFireMap.y)*.043);
        f=1.-exp(-dist*.0031);
      }
      col=mix(col,haze*(1.+uFlash*3.)*wk,f);
    }
    /* the air: beams of light hanging in the rain and fog, brighter where they come toward you */
    if (uBeamGlow > 0. && (uNHL > 0 || uNL > 0)) {
      // Scale only airborne scattering. Surface lighting stays full quality.
      int samples = uRes.y <= 144. ? 6 : (uRes.y < 360. ? 12 : 20);
      float spacing = 1. / float(samples);
       float tmax = min(dist, 70.); float g = 0.; float j = h2(gl_FragCoord.xy + fract(uTime)*7.);
      for (int s = 0; s < 20; s++){ if (s >= samples) break; float ray = (float(s) + j) * spacing; float t = ray*ray*tmax; vec3 q = uCam + V*t; float a = 0.;
        for (int i = 0; i < 4; i++){ if (i >= uNHL) break; vec3 dd = q - uHLp[i]; float LL = length(dd); float c = dot(dd, uHLd[i])/max(LL,1e-3);
          float facing = .35 + .65 * pow(max(0., -dot(V, uHLd[i])), 3.);
          a += smoothstep(uHLs[i].z, uHLs[i].y, c) / (1. + pow(LL/uHLs[i].x, 2.)*3.) * uHLc[i].a * facing * step(0., dot(dd,uHLd[i])); }
        a += lamps(q) * .5; g += a * (tmax * spacing) * (2.*sqrt(ray*ray+.01)); }
      col += vec3(.75,.78,.82) * g * .012 * uBeamGlow; }
    /* blooms: lamps that face you, bright discs and soft halos */
    for (int i = 0; i < 8; i++){ if (i >= uNB) break; vec2 sp = uBloom[i].xy; float r = length((vUV - sp) * uRes); float s = uBloom[i].z, a = uBloom[i].w;
      float dz = texture(uD, sp).r; if (dz < 1. && lin(dz) < uBloomC[i].a - .35) continue;   /* something is in front of the lamp */
      col += uBloomC[i].rgb * (a * smoothstep(s*1.2, s*.6, r) + a * .35 * exp(-r / (s*4.)) ); }
    /* looking out through the cab's windows */
    if (uCab > .5) for (int i = 0; i < 3; i++) { vec3 N = cross(uWU[i], uWV[i]); float den = dot(V, N); if (abs(den) < 1e-4) continue; float t = dot(uWO[i] - uCam, N) / den;
      if (t <= 0. || t > dist + .03) continue; vec3 hp = uCam + V * t - uWO[i]; float u = dot(hp, uWU[i]), v = dot(hp, uWV[i]);
      if (u < 0. || v < 0. || u > uWS[i].x || v > uWS[i].y || u > uWS[i].x - v * uWS[i].z) continue; col = glassDrops(col, vec2(u, v), i); break; }
    /* MAX graphics: shafts of sunlight. Looking from each pixel toward the sun, how much of the way is open sky: where trees, people and trucks break it up, the light comes through in beams */
    if (uFire<.5 && uRays > 0. && uSunUV.z > 0.) { vec2 dv = uSunUV.xy - vUV; float gr = 0., jj = h2(gl_FragCoord.xy + fract(uTime) * 7.);
      for (int s = 0; s < 28; s++) { vec2 q = vUV + dv * ((float(s) + jj) / 28.); if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) continue; gr += texture(uD, q).r >= 1. ? 1. : 0.; }
      float fall = exp(-length((vUV - uSunUV.xy) * vec2(uRes.x / uRes.y, 1.)) * 1.25); col += uSunGlowC * mix(1.4,d>=1.?.13:.72,evening()) * (gr / 28.) * fall * uRays * uSunUV.z * (1. - .7 * uCloud); }
    { float lum = dot(col, vec3(.299, .587, .114)); col = max(vec3(0.), mix(vec3(lum), col, uSatG)); }   /* the colour setting: 1 = as drawn, more = richer */
    o = vec4(col * uDark, 1.); }`;
