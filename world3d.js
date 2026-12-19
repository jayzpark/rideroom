/* 라이드룸 3D 월드 — Three.js(r160) 절차적 지역 풍경
   RRWorld.start({container, course, route:[[lat,lng]...], gradeAt(dk), kom:[a,b], color, state()=>{d,spd,cad,paused,ghosts:[{d,color}]}, time:'day'|'dusk', quality:'high'|'normal'})
   RRWorld.stop()
*/
(function () {
  'use strict';
  const W = {};
  W.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
  let T = null, R = null;

  /* ---------- 지역 설정 ---------- */
  // th: coast|lake|alps|fjord|river|city|canal|hill   wat: 물이 있는 쪽 L/R/null
  const REG = {
    jeju:   { th: 'coast', wat: 'R', hill: 35, trees: 'tangerine', bld: 'jeju', walls: 'basalt', sand: 1, lm: [['hallasan', 33.3617, 126.5292]], rock: 1 },
    shima:  { th: 'coast', wat: 'R', hill: 60, trees: 'broad', bld: 'jeju', islands: 1, br: [[0.16, 0.26, 'cable', 40], [0.55, 0.63, 'cable', 45]] },
    tama:   { th: 'lake', wat: 'L', hill: 70, trees: 'mixed', bld: null, road: 4.5, lm: [['dam', 35.7655, 139.4560]], far: 'hills' },
    amalfi: { th: 'coast', wat: 'R', hill: 260, cliff: 1, trees: 'med', bld: 'pastel', far: 'cliffs', time: 'dusk' },
    ggb:    { th: 'coast', wat: 'R', hill: 80, trees: 'broad', bld: 'pastel', br: [[0.22, 0.62, 'ggb', 62]], far: 'hills', both: [0.22, 0.62] },
    vic:    { th: 'coast', wat: 'R', hill: 25, trees: 'conifer', bld: 'house', far: 'snowsea', sand: 1, rock: 1 },
    brienz: { th: 'lake', wat: 'L', hill: 520, trees: 'conifer', bld: 'chalet', far: 'alps', snow: 1 },
    luzern: { th: 'lake', wat: 'R', hill: 260, trees: 'mixed', bld: 'chalet', far: 'alps', snow: 1 },
    hall:   { th: 'lake', wat: 'L', hill: 700, cliff: 1, trees: 'conifer', bld: 'chalet', far: 'alps', snow: 1, lm: [['church', 47.5622, 13.6493]] },
    geir:   { th: 'fjord', wat: 'L', hill: 800, cliff: 1, trees: 'conifer', bld: 'house', far: 'alps', snow: 1, lm: [['falls', 62.1140, 7.0950]] },
    bow:    { th: 'alps', wat: null, hill: 380, trees: 'conifer', dense: 2, bld: null, far: 'rocky', snow: 1 },
    wak:    { th: 'lake', wat: 'R', hill: 300, trees: 'mixed', bld: 'house', far: 'jagged', snow: 1 },
    han:    { th: 'river', wat: 'R', riverW: 380, trees: 'broad', bld: 'apt', road: 4.5, far: 'skyline', lm: [['tower63', 37.5198, 126.9405], ['ntower', 37.5512, 126.9882]], xbr: 1400 },
    paris:  { th: 'river', wat: 'L', riverW: 120, trees: 'plane', bld: 'paris', lm: [['eiffel', 48.8584, 2.2945]], xbr: 600, stone: 1 },
    ams:    { th: 'canal', wat: 'L', riverW: 24, trees: 'broad', bld: 'canal', road: 5, xbr: 220 },
    lon:    { th: 'river', wat: 'R', riverW: 220, trees: 'plane', bld: 'london', lm: [['bigben', 51.5007, -0.1246], ['eye', 51.5033, -0.1196]], park: 0.45, xbr: 700 },
    prg:    { th: 'river', wat: 'L', riverW: 200, trees: 'broad', bld: 'prague', lm: [['charles', 50.0865, 14.4114], ['vitus', 50.0909, 14.4005]], stone: 1 },
    namsan: { th: 'hill', wat: null, hill: 90, trees: 'broad', dense: 2, bld: null, road: 6, far: 'skyline', lm: [['ntower', 37.5512, 126.9882]] },
    mallorca:{ th: 'coast', wat: 'R', hill: 50, trees: 'palm', bld: 'med', sand: 1, lm: [['cathedral', 39.5675, 2.6483]], far: 'hills', time: 'dusk' },
    champs: { th: 'city', wat: null, trees: 'plane', bld: 'paris', road: 16, lm: [['arc', 48.8738, 2.2950], ['eiffel', 48.8584, 2.2945]] }
  };
  const DEFREG = { th: 'coast', wat: 'R', hill: 40, trees: 'broad', bld: 'house' };

  /* ---------- 유틸 ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fbm = (x, y) => vn(x, y) * .55 + vn(x * 2.1, y * 2.1) * .28 + vn(x * 4.3, y * 4.3) * .17;
  const col = c => new T.Color(c);

  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]);
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function noiseFill(g, w, h, base, amt, n) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = (Math.random() - .5) * amt; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }

  /* ---------- 경로 → 도로 중심선 ---------- */
  function buildPath(o, reg) {
    const pts = o.route, lat0 = pts[0][0], lng0 = pts[0][1], kx = Math.cos(lat0 * Math.PI / 180) * 111320, kz = 110540;
    const proj = p => [(p[1] - lng0) * kx, -(p[0] - lat0) * kz];
    let P = pts.map(proj);
    // 중복 제거
    P = P.filter((p, i) => i === 0 || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 2);
    // 듬성한 경유점이면 코너를 둥글게 (Chaikin)
    const sparse = P.length < 60;
    for (let it = 0; it < (sparse ? 4 : 1); it++) {
      const Q = [P[0]];
      for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
      Q.push(P[P.length - 1]); P = Q;
    }
    // 실제 길이 → 코스 거리로 맞추는 배율
    let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const L = o.course.km * 1000, s = L / Math.max(len, 1);
    P = P.map(p => [p[0] * s, p[1] * s]);
    // 일정 간격 재샘플
    const step = 5, N = Math.max(2, Math.floor(L / step) + 1), X = new Float32Array(N), Z = new Float32Array(N), Y = new Float32Array(N);
    let seg = 1, acc = 0, segLen = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
    for (let i = 0; i < N; i++) {
      const d = i * step * (len * s) / L;
      while (seg < P.length - 1 && acc + segLen < d) { acc += segLen; seg++; segLen = Math.hypot(P[seg][0] - P[seg - 1][0], P[seg][1] - P[seg - 1][1]); }
      const u = clamp((d - acc) / (segLen || 1), 0, 1), a = P[seg - 1], b = P[seg];
      X[i] = a[0] + (b[0] - a[0]) * u; Z[i] = a[1] + (b[1] - a[1]) * u;
    }
    // 높이 (체감 경사와 같은 모양, 평지 테마는 완만하게)
    const kv = { coast: .35, lake: .35, river: .12, canal: .05, city: .08, hill: 1, alps: .9, fjord: .5 }[reg.th] ?? .4;
    for (let i = 1; i < N; i++) Y[i] = Y[i - 1] + o.gradeAt(i * step / 1000) / 100 * step * kv;
    // 다리 구간: 높이 띄우기
    (reg.br || []).forEach(b => { for (let i = 0; i < N; i++) { const f = i / (N - 1); const r = (b[1] - b[0]) * .18; const k = sstep(b[0] - r * .2, b[0] + r, f) * (1 - sstep(b[1] - r, b[1] + r * .2, f)); Y[i] += k * b[3]; } });
    // 접선
    const TX = new Float32Array(N), TZ = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2); let dx = X[b] - X[a], dz = Z[b] - Z[a]; const l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; }
    return { X, Y, Z, TX, TZ, N, step, L, s, lat0, lng0, kx, kz, proj: p => { const q = proj(p); return [q[0] * s, q[1] * s]; } };
  }
  function at(P, d) { d = ((d % P.L) + P.L) % P.L; const f = d / P.step, i = Math.min(P.N - 2, Math.floor(f)), u = f - i; return { x: P.X[i] + (P.X[i + 1] - P.X[i]) * u, y: P.Y[i] + (P.Y[i + 1] - P.Y[i]) * u, z: P.Z[i] + (P.Z[i + 1] - P.Z[i]) * u, tx: P.TX[i], tz: P.TZ[i], i }; }

  /* ---------- 단면(도로 옆 지형) ---------- */
  const OFF = [-900, -600, -420, -300, -210, -150, -105, -75, -52, -36, -25, -17, -11, -7.5, -5, 5, 7.5, 11, 17, 25, 36, 52, 75, 105, 150, 210, 300, 420, 600, 900];
  function makeSide(reg, P, wy, roadW) {
    const hw = roadW / 2, f0 = reg.both ? reg.both[0] : 2, f1 = reg.both ? reg.both[1] : -1;
    return function (i, o) {
      const rh = P.Y[i], ao = Math.abs(o), side = o < 0 ? 'L' : 'R', water = reg.wat === side, f = i / (P.N - 1), d = i * P.step;
      const n = fbm(d / 260 + (o > 0 ? 40 : 0), ao / 220), n2 = fbm(d / 90 + 7, ao / 70);
      if (f > f0 && f < f1) return wy - 12; // 다리 아래: 양쪽 물
      const shore = (w) => rh - .35 - Math.max(0, ao - hw - 2) * w;
      switch (reg.th) {
        case 'coast': case 'lake': case 'fjord': {
          if (water) { const h = shore(reg.cliff ? .9 : .16); return Math.max(h, wy - 14 - ao * .02); }
          const amp = reg.hill || 40, start = reg.cliff ? hw + 3 : 14, sl = reg.th === 'fjord' ? 260 : reg.cliff ? 380 : 520;
          return rh + .15 + amp * sstep(start, start + sl, ao) * (.55 + .9 * n) + n2 * 3 * sstep(8, 40, ao);
        }
        case 'alps': return rh + .15 + (reg.hill || 300) * sstep(60, 700, ao) * (.4 + 1.1 * n) + n2 * 4 * sstep(10, 60, ao);
        case 'hill': return rh + (o > 0 ? 1 : -.6) * (reg.hill || 80) * sstep(10, 260, ao) * (.6 + .7 * n) + n2 * 2;
        case 'river': {
          if (water) { const W2 = reg.riverW || 200, b0 = hw + 9; if (ao < b0) return rh - .1; if (ao < b0 + 6) return rh - .1 - (ao - b0) * 1.1; if (ao < b0 + W2) return wy - 3; if (ao < b0 + W2 + 8) return wy - 3 + (ao - b0 - W2) * 1.2; return rh + .3 + n2 * 1.5; }
          return rh + .1 + (reg.park && f > reg.park ? n2 * 2 : 0) + 18 * sstep(500, 900, ao) * n;
        }
        case 'canal': { if (water) { const b0 = hw + 3, W2 = reg.riverW; if (ao < b0) return rh - .1; if (ao < b0 + 1.5) return wy - 2.2; if (ao < b0 + W2) return wy - 2.2; if (ao < b0 + W2 + 1.5) return rh - .1; } return rh - .1; }
        default: return rh + .05 + 6 * sstep(300, 900, ao) * n;
      }
    };
  }

  /* ---------- 지형 리본 ---------- */
  function buildTerrain(P, side, reg, sc, wy) {
    const st = 3, rows = Math.ceil(P.N / st), cols = OFF.length, pos = new Float32Array(rows * cols * 3), colr = new Float32Array(rows * cols * 3), uv = new Float32Array(rows * cols * 2);
    const cG = col(reg.th === 'alps' || reg.th === 'fjord' ? '#4f7a3a' : reg.th === 'city' || reg.th === 'river' || reg.th === 'canal' ? '#7d8f5c' : '#6d9448'), cR = col(reg.bld === 'pastel' || reg.trees === 'med' ? '#9c8a6e' : '#7a7368'), cS = col('#f4f7fa'), cSa = col('#d9c79b'), cU = col('#4c6a6e'), cP = col('#8a8f87'), tmp = new T.Color();
    const snowY = (reg.snow ? (P.Y.reduce((a, b) => Math.max(a, b), 0) + (reg.hill || 300) * .55) : 1e9);
    for (let r = 0; r < rows; r++) {
      const i = Math.min(P.N - 1, r * st), nx = -P.TZ[i], nz = P.TX[i];
      for (let c = 0; c < cols; c++) {
        const o = OFF[c], h = side(i, o), k = (r * cols + c);
        pos[k * 3] = P.X[i] + nx * o; pos[k * 3 + 1] = h; pos[k * 3 + 2] = P.Z[i] + nz * o;
        uv[k * 2] = o / 8; uv[k * 2 + 1] = i * P.step / 8;
        const prev = c > 0 ? side(i, OFF[c - 1]) : h, slope = Math.abs(h - prev) / Math.max(1, Math.abs(o - (c > 0 ? OFF[c - 1] : o)));
        const ao = Math.abs(o);
        tmp.copy(cG);
        if (reg.th === 'city' || (reg.th === 'river' && ao < 40) || reg.th === 'canal') tmp.copy(cP).lerp(cG, sstep(20, 60, ao) * (reg.th === 'city' ? .3 : .6));
        if (h < wy + 1.2) tmp.copy(reg.sand ? cSa : cU);
        if (slope > .55) tmp.lerp(cR, clamp((slope - .55) * 1.6, 0, 1));
        if (h > snowY) tmp.lerp(cS, sstep(snowY, snowY + 120, h));
        const v = .88 + fbm(pos[k * 3] / 40, pos[k * 3 + 2] / 40) * .24; tmp.multiplyScalar(v);
        colr[k * 3] = tmp.r; colr[k * 3 + 1] = tmp.g; colr[k * 3 + 2] = tmp.b;
      }
    }
    const idx = []; for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { if (c === 14) continue; const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(colr, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tex = canvasTex(256, 256, (x, w, h) => noiseFill(x, w, h, '#c8c8c8', .35, 9000));
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map: tex, side: T.DoubleSide }));
    m.receiveShadow = true; sc.add(m);
  }

  /* ---------- 도로 ---------- */
  function buildRoad(P, reg, sc, roadW) {
    const N = P.N, pos = new Float32Array(N * 2 * 3), uv = new Float32Array(N * 2 * 2), hw = roadW / 2, idx = [];
    for (let i = 0; i < N; i++) { const nx = -P.TZ[i], nz = P.TX[i]; for (let s = 0; s < 2; s++) { const o = s ? hw : -hw, k = i * 2 + s; pos[k * 3] = P.X[i] + nx * o; pos[k * 3 + 1] = P.Y[i] + .06; pos[k * 3 + 2] = P.Z[i] + nz * o; uv[k * 2] = s; uv[k * 2 + 1] = i * P.step / 12; } if (i < N - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const bike = roadW < 6, red = reg.bld === 'apt';
    const tex = canvasTex(256, 512, (x, w, h) => {
      noiseFill(x, w, h, red ? '#8e4a44' : bike ? '#5b6168' : '#3d4146', .22, 14000);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(6, 0, 7, h); x.fillRect(w - 13, 0, 7, h);
      x.fillStyle = bike ? 'rgba(255,255,255,.9)' : 'rgba(255,214,90,.95)'; x.fillRect(w / 2 - 4, 0, 8, h * .55);
      for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 2); }
    });
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, roughness: .85, metalness: 0 })); m.receiveShadow = true; sc.add(m);
  }

  /* ---------- 물 ---------- */
  function buildWater(P, sc, wy, reg, sky) {
    if (!reg.wat && !reg.both && !reg.islands) return null;
    let cx = 0, cz = 0; for (let i = 0; i < P.N; i += 20) { cx += P.X[i]; cz += P.Z[i]; } const n = Math.ceil(P.N / 20); cx /= n; cz /= n;
    const nrm = canvasTex(256, 256, (x, w, h) => { x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const a = Math.random() * 6.28, r = 2 + Math.random() * 10; x.fillStyle = `rgba(${128 + Math.cos(a) * 60},${128 + Math.sin(a) * 60},255,.25)`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, r, r * .4, a, 0, 6.28); x.fill(); } }, [180, 180]);
    nrm.colorSpace = T.NoColorSpace;
    const c = reg.th === 'lake' || reg.th === 'fjord' ? (reg.snow ? '#2f8f9a' : '#2b6f7a') : reg.th === 'river' || reg.th === 'canal' ? '#3f5d5c' : '#1f6fa0';
    const mat = new T.MeshStandardMaterial({ color: c, roughness: .12, metalness: .55, normalMap: nrm, normalScale: new T.Vector2(.55, .55), envMapIntensity: 1 });
    const m = new T.Mesh(new T.PlaneGeometry(60000, 60000), mat); m.rotation.x = -Math.PI / 2; m.position.set(cx, wy, cz); m.receiveShadow = true; sc.add(m);
    return nrm;
  }

  /* ---------- 하늘 ---------- */
  function buildSky(sc, time, sunDir) {
    const top = time === 'dusk' ? '#3b5d9a' : '#2f78c8', hor = time === 'dusk' ? '#f4b57c' : '#cfe6f6';
    const g = new T.SphereGeometry(30000, 32, 16);
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: col(top) }, hor: { value: col(hor) }, sun: { value: sunDir }, sc: { value: col(time === 'dusk' ? '#ffd08a' : '#fff6dc') } },
      vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 top,hor,sun,sc;varying vec3 vP;void main(){float h=max(vP.y,0.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(vP,normalize(sun)),0.);c+=sc*(pow(s,900.)*2.5+pow(s,12.)*.35);if(vP.y<0.)c=hor*.92;gl_FragColor=vec4(c,1.);}' });
    const s = new T.Mesh(g, m); s.renderOrder = -1; sc.add(s); return { s, hor };
  }
  function buildClouds(sc, cx, cz, time) {
    const tex = canvasTex(256, 128, (x, w, h) => { for (let i = 0; i < 26; i++) { const gx = 40 + Math.random() * 176, gy = 50 + Math.random() * 40, r = 18 + Math.random() * 30, gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); } });
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
    const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, color: time === 'dusk' ? '#ffd9c0' : '#ffffff', opacity: .9 });
    for (let i = 0; i < 26; i++) { const sp = new T.Sprite(mat); const a = rnd() * 6.28, r = 3000 + rnd() * 9000; sp.position.set(cx + Math.cos(a) * r, 900 + rnd() * 1300, cz + Math.sin(a) * r); const k = 1800 + rnd() * 2600; sp.scale.set(k, k * .45, 1); sc.add(sp); }
  }

  /* ---------- 먼 산맥 / 스카이라인 ---------- */
  function buildFar(P, sc, reg, wy) {
    let cx = 0, cz = 0, rr = 0; for (let i = 0; i < P.N; i += 10) { cx += P.X[i]; cz += P.Z[i]; } const n = Math.ceil(P.N / 10); cx /= n; cz /= n;
    for (let i = 0; i < P.N; i += 10) rr = Math.max(rr, Math.hypot(P.X[i] - cx, P.Z[i] - cz));
    const far = reg.far || (reg.th === 'alps' || reg.th === 'lake' || reg.th === 'fjord' ? 'alps' : 'hills');
    if (far === 'skyline') { buildSkyline(sc, cx, cz, rr + 1600, P); }
    const R0 = rr + (far === 'alps' || far === 'jagged' || far === 'rocky' ? 4200 : far === 'snowsea' ? 9000 : 3000), seg = 220, pos = [], colr = [], idx = [];
    const base = Math.min(...P.Y) - 30, cR = col(far === 'cliffs' ? '#8a7b66' : far === 'hills' || far === 'skyline' ? '#5f7f59' : '#6f7a86'), cSn = col('#f6f9fc'), t = new T.Color();
    const amp = { alps: 2200, jagged: 2000, rocky: 2400, snowsea: 1800, cliffs: 700, hills: 380, skyline: 260 }[far] || 400;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      let hgt = amp * (.25 + .75 * fbm(i * .07, 3.3)) * (far === 'jagged' ? (.7 + .6 * Math.abs(Math.sin(i * .9))) : 1);
      if (far === 'snowsea' && (a < 1.2 || a > 5.2)) hgt *= .08;
      const ring = [[R0, base], [R0 + 300, base + hgt * .6], [R0 + 900, base + hgt], [R0 + 2200, base + hgt * .5]];
      ring.forEach(([r, y], j) => { pos.push(cx + ca * r, y, cz + sa * r); t.copy(cR); if (reg.snow || far === 'snowsea' || far === 'jagged' || far === 'rocky') t.lerp(cSn, sstep(base + amp * .45, base + amp * .8, y)); colr.push(t.r, t.g, t.b); });
      if (i < seg) for (let j = 0; j < 3; j++) { const a0 = i * 4 + j, b0 = a0 + 4; idx.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
    sc.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })));
    if (reg.islands) { const m = new T.MeshLambertMaterial({ color: '#4f7d45', flatShading: true }); for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 600 + rnd() * 2600, k = 120 + rnd() * 380; const isl = new T.Mesh(new T.SphereGeometry(1, 9, 6), m); isl.scale.set(k, k * (.25 + rnd() * .2), k * (.7 + rnd() * .6)); const p = at(P, rnd() * P.L); isl.position.set(p.x + Math.cos(a) * r, wy - k * .05, p.z + Math.sin(a) * r); sc.add(isl); } }
  }
  function buildSkyline(sc, cx, cz, R0, P) {
    const g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0);
    const tex = windowsTex('#9fb3c4', '#2d3a46', 6, 14);
    const n = 260, m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ map: tex }), n), M = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), c = new T.Color(), base = Math.min(...P.Y) - 2;
    for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = R0 + rnd() * 1500, h = 40 + Math.pow(rnd(), 2.2) * 230; s.set(30 + rnd() * 40, h, 30 + rnd() * 40); p.set(cx + Math.cos(a) * r, base, cz + Math.sin(a) * r); q.setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 3); M.compose(p, q, s); m.setMatrixAt(i, M); m.setColorAt(i, c.setHSL(.58, .08, .55 + rnd() * .3)); }
    sc.add(m);
  }

  /* ---------- 텍스처: 창문 ---------- */
  function windowsTex(wall, glass, cols, rows, opt = {}) {
    return canvasTex(256, 512, (x, w, h) => {
      noiseFill(x, w, h, wall, .12, 4000);
      const cw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const lit = opt.night && Math.random() < .45;
        x.fillStyle = lit ? `rgba(255,${200 + Math.random() * 40},${120 + Math.random() * 60},.95)` : glass;
        x.fillRect(c * cw + cw * .18, r * rh + rh * .2, cw * .64, rh * (opt.tall ? .68 : .55));
        if (opt.sill) { x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(c * cw + cw * .12, r * rh + rh * .78, cw * .76, 3); }
      }
      if (opt.base) { x.fillStyle = opt.base; x.fillRect(0, h - rh * 1.2, w, rh * 1.2); }
    });
  }

  /* ---------- 나무 ---------- */
  function treeGeo(kind) {
    const parts = [];
    const add = (g, c, tx = 0, ty = 0, tz = 0) => { g.translate(tx, ty, tz); const n = g.attributes.position.count, cc = new Float32Array(n * 3), k = col(c); for (let i = 0; i < n; i++) { cc[i * 3] = k.r; cc[i * 3 + 1] = k.g; cc[i * 3 + 2] = k.b; } g.setAttribute('color', new T.BufferAttribute(cc, 3)); parts.push(g.toNonIndexed ? g.toNonIndexed() : g); };
    if (kind === 'conifer') { add(new T.CylinderGeometry(.18, .26, 2, 5), '#5a4030', 0, 1); add(new T.ConeGeometry(1.9, 4.2, 7), '#1f4f33', 0, 3.6); add(new T.ConeGeometry(1.45, 3.4, 7), '#255a3a', 0, 5.6); add(new T.ConeGeometry(.95, 2.6, 7), '#2b6542', 0, 7.4); }
    else if (kind === 'palm') { add(new T.CylinderGeometry(.16, .26, 7, 6), '#8a6a48', 0, 3.5); for (let i = 0; i < 7; i++) { const g = new T.ConeGeometry(.5, 3.6, 4); g.rotateZ(Math.PI / 2.4); g.rotateY(i / 7 * 6.28); add(g, '#3f7d3a', 0, 7.1); } }
    else if (kind === 'cypress') { add(new T.CylinderGeometry(.15, .2, 1.4, 5), '#5a4030', 0, .7); const g = new T.SphereGeometry(1, 8, 6); g.scale(.9, 3.6, .9); add(g, '#2c4a2c', 0, 4.4); }
    else { add(new T.CylinderGeometry(.2, .3, 2.6, 6), '#5d4632', 0, 1.3); const g = new T.IcosahedronGeometry(2.2, 1); g.scale(1, .9, 1); add(g, kind === 'tangerine' ? '#3d6e2f' : kind === 'plane' ? '#5e8a3f' : '#4a7a35', 0, 3.9); if (kind === 'tangerine') for (let i = 0; i < 8; i++) { const o = new T.SphereGeometry(.22, 5, 4); const a = i * .8; add(o, '#f39a1e', Math.cos(a) * 1.9, 3.5 + (i % 3) * .5, Math.sin(a) * 1.9); } }
    return mergeGeos(parts);
  }
  function mergeGeos(arr) {
    let n = 0; arr.forEach(g => n += g.attributes.position.count);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), colr = new Float32Array(n * 3); let o = 0;
    arr.forEach(g => { g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); colr.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(colr, 3)); return g;
  }

  /* ---------- 배치 ---------- */
  function scatter(P, side, reg, sc, wy, roadW, q) {
    const hw = roadW / 2, M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), V = new T.Vector3(), up = new T.Vector3(0, 1, 0), C = new T.Color();
    const trees = [], blds = [], roofs = [], lamps = [], walls = [], rocks = [];
    const tk = reg.trees, dens = (reg.dense || 1) * (q === 'high' ? 1 : .6);
    const isWater = (i, o) => side(i, o) < wy + .6;
    const city = ['city', 'river', 'canal'].includes(reg.th) || ['apt', 'paris', 'canal', 'london', 'prague'].includes(reg.bld);
    for (let i = 0; i < P.N; i += 2) {
      const f = i / (P.N - 1), nx = -P.TZ[i], nz = P.TX[i], yaw = Math.atan2(P.TX[i], P.TZ[i]), d = i * P.step;
      for (const sg of [-1, 1]) {
        const sideW = (sg < 0 ? 'L' : 'R') === reg.wat;
        // 건물
        if (reg.bld && rnd() < (city ? .5 : reg.bld === 'chalet' || reg.bld === 'house' || reg.bld === 'jeju' ? .07 : .12) * (reg.park && f > reg.park ? .1 : 1)) {
          let o;
          if (reg.th === 'river' && sideW) o = hw + 9 + (reg.riverW || 200) + 14 + rnd() * 60;
          else if (reg.th === 'canal' && sideW) o = hw + 3 + reg.riverW + 3 + rnd() * 2;
          else o = hw + (city ? 6 + rnd() * 6 : 12 + rnd() * (reg.bld === 'pastel' ? 160 : 60));
          o *= sg; if (!isWater(i, o)) { const y = side(i, o); blds.push([P.X[i] + nx * o, y, P.Z[i] + nz * o, yaw, f]); }
          if (city && rnd() < .8) { const o2 = (Math.abs(o) + 22 + rnd() * 30) * sg; if (!isWater(i, o2)) blds.push([P.X[i] + nx * o2, side(i, o2), P.Z[i] + nz * o2, yaw, f]); }
        }
        // 나무
        const tN = (city ? .35 : 1.4) * dens * (reg.park && f > reg.park ? 4 : 1);
        for (let k = 0; k < tN; k++) {
          if (rnd() > tN - k) break;
          let o = city ? hw + 2.5 + rnd() * 2 : hw + 4 + Math.pow(rnd(), 1.6) * 260; if (reg.park && f > reg.park) o = hw + 4 + rnd() * 160;
          if (reg.th === 'river' && sideW && !(reg.park && f > reg.park)) continue;
          o *= sg; if (isWater(i, o)) continue; const y = side(i, o), slope = Math.abs(side(i, o + sg * 3) - y) / 3; if (slope > 1.2) continue;
          trees.push([P.X[i] + nx * o + (rnd() - .5) * 8, y - .1, P.Z[i] + nz * o + (rnd() - .5) * 8, rnd() * 6, .75 + rnd() * .7]);
        }
        // 가로등 / 난간 / 돌담
        if (i % 8 === 0 && (city || reg.th === 'river')) { const o = (hw + 1.2) * sg; lamps.push([P.X[i] + nx * o, P.Y[i], P.Z[i] + nz * o, yaw]); }
        if (i % 2 === 0 && reg.walls === 'basalt' && !sideW) { const o = (hw + 1.4) * sg; walls.push([P.X[i] + nx * o, side(i, o), P.Z[i] + nz * o, yaw]); }
        if (i % 2 === 0 && sideW && (reg.th === 'coast' || reg.th === 'lake' || reg.th === 'fjord') && !(reg.br || []).some(b => f > b[0] && f < b[1])) { const o = (hw + .7) * sg; walls.push([P.X[i] + nx * o, P.Y[i], P.Z[i] + nz * o, yaw, 'rail']); }
        if (reg.rock && sideW && rnd() < .5) { const o = (hw + 8 + rnd() * 30) * sg, y = side(i, o); if (y < wy + 2) rocks.push([P.X[i] + nx * o, y, P.Z[i] + nz * o, rnd() * 6, .6 + rnd() * 1.6]); }
      }
    }
    // 나무 인스턴스
    const kinds = tk === 'mixed' ? ['conifer', 'broad'] : tk === 'med' ? ['broad', 'cypress'] : [tk];
    kinds.forEach((kd, ki) => {
      const list = trees.filter((_, j) => j % kinds.length === ki), g = treeGeo(kd), m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ vertexColors: true }), Math.max(1, list.length));
      list.forEach((t, j) => { Q.setFromAxisAngle(up, t[3]); S.setScalar(t[4]); V.set(t[0], t[1], t[2]); M.compose(V, Q, S); m.setMatrixAt(j, M); m.setColorAt(j, C.setHSL(.27 + rnd() * .06, .25, .45 + rnd() * .2).lerp(new T.Color(1, 1, 1), .5)); });
      m.count = list.length; m.castShadow = true; m.receiveShadow = true; sc.add(m);
    });
    buildBuildings(blds, reg, sc);
    if (lamps.length) { const g = mergeGeos([(() => { const a = new T.CylinderGeometry(.07, .09, 6, 5); a.translate(0, 3, 0); return paint(a, '#2c3238'); })(), (() => { const a = new T.BoxGeometry(.5, .18, .9); a.translate(0, 6, -.3); return paint(a, '#f6f1d8'); })()]); inst(g, lamps, (t, M) => M.compose(V.set(t[0], t[1], t[2]), Q.setFromAxisAngle(up, t[3]), S.setScalar(1)), sc, true); }
    if (walls.length) {
      const bw = walls.filter(w => !w[4]), rw = walls.filter(w => w[4]);
      if (bw.length) { const g = paint(new T.BoxGeometry(.7, 1, 9.6), '#6a6a6c'); g.translate(0, .5, 0); inst(g, bw, (t, M) => M.compose(V.set(t[0], t[1], t[2]), Q.setFromAxisAngle(up, t[3]), S.set(1, .8 + h2(t[0], t[2]) * .5, 1)), sc, true, canvasTex(128, 128, (x, w, h) => { noiseFill(x, w, h, '#777', .6, 3000); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 6.3); x.fill(); } })); }
      if (rw.length) { const g = mergeGeos([paint((() => { const a = new T.BoxGeometry(.08, .12, 10.4); a.translate(0, .95, 0); return a; })(), '#c9ced2'), paint((() => { const a = new T.BoxGeometry(.1, .95, .1); a.translate(0, .48, 0); return a; })(), '#8d9398')]); inst(g, rw, (t, M) => M.compose(V.set(t[0], t[1], t[2]), Q.setFromAxisAngle(up, t[3]), S.setScalar(1)), sc, false); }
    }
    if (rocks.length) { const g = paint(new T.DodecahedronGeometry(1, 0), reg.walls === 'basalt' ? '#2e2f31' : '#7d776d'); inst(g, rocks, (t, M) => M.compose(V.set(t[0], t[1], t[2]), Q.setFromAxisAngle(up, t[3]), S.set(t[4] * 1.4, t[4] * .7, t[4])), sc, true); }
  }
  function paint(g, c) { const n = g.attributes.position.count, cc = new Float32Array(n * 3), k = col(c); for (let i = 0; i < n; i++) { cc[i * 3] = k.r; cc[i * 3 + 1] = k.g; cc[i * 3 + 2] = k.b; } g.setAttribute('color', new T.BufferAttribute(cc, 3)); return g.index ? g.toNonIndexed() : g; }
  function inst(g, list, fn, sc, shadow, map) { const M = new T.Matrix4(), m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ vertexColors: true, map: map || null }), list.length); list.forEach((t, j) => { fn(t, M); m.setMatrixAt(j, M); }); m.castShadow = !!shadow; m.receiveShadow = true; sc.add(m); return m; }

  /* ---------- 건물 ---------- */
  const BSTY = {
    apt:    { w: [16, 30], d: [12, 16], h: [40, 85], walls: ['#e9e7e1', '#dcd8cf', '#f1efe9'], glass: '#5c7386', cols: 8, rows: 22, roof: 'flat' },
    paris:  { w: [16, 26], d: [14, 18], h: [18, 24], walls: ['#e3d7bf', '#ddcfb3', '#e8decb'], glass: '#3b4652', cols: 5, rows: 6, roof: 'mansard', rc: '#5d6670', sill: 1, tall: 1 },
    london: { w: [14, 24], d: [12, 18], h: [16, 30], walls: ['#b9a58a', '#c7b8a0', '#9b6e55'], glass: '#33404b', cols: 5, rows: 7, roof: 'flat', sill: 1, tall: 1 },
    prague: { w: [10, 18], d: [10, 14], h: [13, 20], walls: ['#e7c98f', '#e2b58c', '#efe3c7', '#cfd9c4'], glass: '#3a4148', cols: 4, rows: 5, roof: 'gable', rc: '#a5432c', sill: 1 },
    canal:  { w: [5.5, 8], d: [10, 14], h: [13, 19], walls: ['#6d4434', '#3f3732', '#8a5a40', '#e9e4da'], glass: '#2e3338', cols: 3, rows: 5, roof: 'gable', rc: '#2c2a29', sill: 1, tall: 1 },
    chalet: { w: [9, 14], d: [9, 12], h: [7, 10], walls: ['#8b5a33', '#a86b3c', '#f1ece2'], glass: '#3a3f44', cols: 3, rows: 2, roof: 'gable', rc: '#4a3a30', sill: 1 },
    house:  { w: [8, 13], d: [8, 12], h: [5, 8], walls: ['#e9e4d8', '#c9d4dc', '#e5d0b4', '#b7c7b0'], glass: '#3b4652', cols: 3, rows: 2, roof: 'gable', rc: '#5a4a44' },
    jeju:   { w: [8, 12], d: [7, 10], h: [4, 6], walls: ['#f1eee6', '#e7e3da'], glass: '#3b4652', cols: 3, rows: 1, roof: 'gable', rc: '#d5563b' },
    pastel: { w: [8, 14], d: [8, 12], h: [8, 16], walls: ['#f2d4a1', '#f0b8a0', '#f6e7c7', '#cfe1e8', '#f3c6c0', '#fff2d6'], glass: '#4a5560', cols: 3, rows: 3, roof: 'flat', sill: 1 },
    med:    { w: [10, 18], d: [10, 14], h: [10, 22], walls: ['#efe3cc', '#e8d6b6', '#f6efe2'], glass: '#3d4a57', cols: 4, rows: 4, roof: 'flat', sill: 1 }
  };
  function buildBuildings(list, reg, sc) {
    if (!list.length) return;
    const st = BSTY[reg.bld] || BSTY.house, up = new T.Vector3(0, 1, 0), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), V = new T.Vector3(), C = new T.Color();
    const box = new T.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
    const tex = windowsTex('#ffffff', st.glass, st.cols, st.rows, { sill: st.sill, tall: st.tall, base: reg.bld === 'paris' || reg.bld === 'london' ? '#d8cdb6' : null });
    const m = new T.InstancedMesh(box, new T.MeshLambertMaterial({ map: tex }), list.length);
    const roofsL = [];
    list.forEach((b, j) => {
      const w = st.w[0] + rnd() * (st.w[1] - st.w[0]), dd = st.d[0] + rnd() * (st.d[1] - st.d[0]); let h = st.h[0] + rnd() * (st.h[1] - st.h[0]);
      if (reg.bld === 'apt' && rnd() < .3) h *= 1.4;
      Q.setFromAxisAngle(up, b[3]); S.set(w, h, dd); V.set(b[0], b[1] - .5, b[2]); M.compose(V, Q, S); m.setMatrixAt(j, M); m.setColorAt(j, C.set(st.walls[Math.floor(rnd() * st.walls.length)]));
      if (st.roof !== 'flat') roofsL.push([b[0], b[1] - .5 + h, b[2], b[3], w, dd]);
    });
    m.castShadow = true; m.receiveShadow = true; sc.add(m);
    if (roofsL.length) {
      let g;
      if (st.roof === 'mansard') { g = new T.CylinderGeometry(.36, .5, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(1.41, 1, 1.41); g.translate(0, .5, 0); }
      else { g = new T.BufferGeometry(); const v = [-.5, 0, -.5, .5, 0, -.5, 0, 1, -.5, -.5, 0, .5, .5, 0, .5, 0, 1, .5]; g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3]); g = g.toNonIndexed(); g.computeVertexNormals(); }
      const rm = new T.InstancedMesh(g, new T.MeshLambertMaterial({ color: st.rc || '#555' }), roofsL.length);
      roofsL.forEach((r, j) => { Q.setFromAxisAngle(up, r[3]); S.set(r[4] * 1.04, st.roof === 'mansard' ? 4.5 : r[4] * .42, r[5] * 1.04); V.set(r[0], r[1], r[2]); M.compose(V, Q, S); rm.setMatrixAt(j, M); });
      rm.castShadow = true; sc.add(rm);
    }
  }

  /* ---------- 다리 ---------- */
  function buildBridges(P, reg, sc, roadW, wy) {
    const red = new T.MeshStandardMaterial({ color: '#c0392b', roughness: .6 }), white = new T.MeshStandardMaterial({ color: '#eef1f3', roughness: .5 }), stone = new T.MeshLambertMaterial({ color: '#b5a68e' }), conc = new T.MeshLambertMaterial({ color: '#9aa0a4' });
    (reg.br || []).forEach(b => {
      const i0 = Math.floor(b[0] * (P.N - 1)), i1 = Math.floor(b[1] * (P.N - 1)), mat = b[2] === 'ggb' ? red : white, hw = roadW / 2 + 2;
      // 상판 아래 보
      for (let i = i0; i < i1; i += 4) { const nx = -P.TZ[i], nz = P.TX[i], yaw = Math.atan2(P.TX[i], P.TZ[i]); const bm = new T.Mesh(new T.BoxGeometry(roadW + 5, 2.4, 21), b[2] === 'ggb' ? red : conc); bm.position.set(P.X[i], P.Y[i] - 1.3, P.Z[i]); bm.rotation.y = yaw; bm.castShadow = true; sc.add(bm); for (const s of [-1, 1]) { const rl = new T.Mesh(new T.BoxGeometry(.25, 1.2, 21), mat); rl.position.set(P.X[i] + nx * hw * s, P.Y[i] + .6, P.Z[i] + nz * hw * s); rl.rotation.y = yaw; sc.add(rl); } }
      const tw = [i0 + Math.floor((i1 - i0) * .22), i0 + Math.floor((i1 - i0) * .78)], H = b[2] === 'ggb' ? 150 : 90, tops = [];
      tw.forEach(i => {
        const nx = -P.TZ[i], nz = P.TX[i], yaw = Math.atan2(P.TX[i], P.TZ[i]), base = wy - 2, top = P.Y[i] + H;
        for (const s of [-1, 1]) { const c = new T.Mesh(new T.BoxGeometry(4.5, top - base, 6), mat); c.position.set(P.X[i] + nx * (hw + 2) * s, (top + base) / 2, P.Z[i] + nz * (hw + 2) * s); c.rotation.y = yaw; c.castShadow = true; sc.add(c); tops.push([c.position.x, top, c.position.z, s]); }
        for (let k = 0; k < 4; k++) { const y = P.Y[i] + 12 + k * (H - 14) / 3.2; const cb = new T.Mesh(new T.BoxGeometry(hw * 2 + 8, 4, 3.5), mat); cb.position.set(P.X[i], y, P.Z[i]); cb.rotation.y = yaw; sc.add(cb); }
      });
      // 케이블
      for (const s of [-1, 1]) {
        const pts = []; const A = tops.find(t => t[3] === s), B = tops.filter(t => t[3] === s)[1]; if (!A || !B) continue;
        const ia = tw[0], ib = tw[1];
        const half = Math.floor((ib - ia) / 2); for (let i = Math.max(0, ia - half); i <= Math.min(P.N - 1, ib + half); i += 2) { const nx = -P.TZ[i], nz = P.TX[i]; let y; if (i < ia) y = P.Y[i] + 2 + (H - 2) * Math.pow(clamp((i - (ia - half)) / half, 0, 1), 1.6); else if (i > ib) y = P.Y[i] + 2 + (H - 2) * Math.pow(clamp(1 - (i - ib) / half, 0, 1), 1.6); else { const u = (i - ia) / (ib - ia); y = P.Y[i] + 4 + (H - 4) * Math.pow(2 * u - 1, 2); } pts.push(new T.Vector3(P.X[i] + nx * (hw + 2) * s, y, P.Z[i] + nz * (hw + 2) * s)); }
        if (pts.length > 3) { const c = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, b[2] === 'ggb' ? .8 : .5, 6, false), mat); sc.add(c); }
      }
    });
    // 강을 가로지르는 다리(경로 밖)
    if (reg.xbr) {
      for (let d = reg.xbr * .6; d < P.L; d += reg.xbr) {
        const p = at(P, d), i = p.i, nx = -P.TZ[i], nz = P.TX[i], sg = reg.wat === 'L' ? -1 : 1, W2 = reg.riverW, o0 = roadW / 2 + 6, mid = o0 + W2 / 2 + 8;
        const g = new T.Group(); const deck = new T.Mesh(new T.BoxGeometry(14, 2, W2 + 30), reg.stone ? stone : conc); deck.position.y = 7; g.add(deck);
        for (let k = -2; k <= 2; k++) { const pr = new T.Mesh(new T.BoxGeometry(5, 9, 4), reg.stone ? stone : conc); pr.position.set(0, 2.5, k * W2 / 5.5); g.add(pr); }
        if (reg.stone) for (let k = -2; k <= 1; k++) { const ar = new T.Mesh(new T.TorusGeometry(W2 / 11, 1.2, 6, 16, Math.PI), stone); ar.rotation.y = Math.PI / 2; ar.position.set(0, 2, (k + .5) * W2 / 5.5); g.add(ar); }
        g.position.set(p.x + nx * mid * sg, wy - 3, p.z + nz * mid * sg); g.rotation.y = Math.atan2(P.TX[i], P.TZ[i]) + Math.PI / 2 * 0; g.lookAt(p.x + nx * (mid + 10) * sg, wy - 3, p.z + nz * (mid + 10) * sg); g.traverse(o => { o.castShadow = true; }); sc.add(g);
      }
    }
  }

  /* ---------- 랜드마크 ---------- */
  const LM = {
    eiffel() { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#6e5b45', roughness: .8, map: latticeTex(), alphaTest: .4, side: T.DoubleSide });
      const seg = [[0, 57, 62, 36], [57, 115, 36, 20], [115, 270, 20, 3]];
      seg.forEach(([y0, y1, w0, w1]) => { const c = new T.Mesh(new T.CylinderGeometry(w1 * .7, w0 * .7, y1 - y0, 4, 1, true), m); c.rotation.y = Math.PI / 4; c.position.y = (y0 + y1) / 2; g.add(c); });
      [57, 115, 276].forEach((y, k) => { const p = new T.Mesh(new T.BoxGeometry(k === 2 ? 4 : 44 - k * 18, 3, k === 2 ? 4 : 44 - k * 18), new T.MeshStandardMaterial({ color: '#5a4936' })); p.position.y = y; g.add(p); });
      const sp = new T.Mesh(new T.CylinderGeometry(.4, 1.2, 30, 6), new T.MeshStandardMaterial({ color: '#4a3d30' })); sp.position.y = 292; g.add(sp); return g; },
    arc() { const g = new T.Group(), m = new T.MeshLambertMaterial({ color: '#d9cdb2' }); [[-15, 0], [15, 0]].forEach(([x]) => { const p = new T.Mesh(new T.BoxGeometry(14, 30, 22), m); p.position.set(x, 15, 0); g.add(p); }); const t = new T.Mesh(new T.BoxGeometry(45, 20, 22), m); t.position.y = 40; g.add(t); const c = new T.Mesh(new T.BoxGeometry(46, 2, 23), new T.MeshLambertMaterial({ color: '#c2b597' })); c.position.y = 50; g.add(c); return g; },
    ntower() { const g = new T.Group(); const hill = new T.Mesh(new T.ConeGeometry(420, 200, 24), new T.MeshLambertMaterial({ color: '#4e7a3c', flatShading: true })); hill.position.y = 60; g.add(hill); const sh = new T.Mesh(new T.CylinderGeometry(4, 7, 140, 12), new T.MeshStandardMaterial({ color: '#e8ecef' })); sh.position.y = 230; g.add(sh); const pod = new T.Mesh(new T.CylinderGeometry(14, 10, 22, 16), new T.MeshStandardMaterial({ color: '#cfd6dc', metalness: .4, roughness: .4 })); pod.position.y = 300; g.add(pod); const an = new T.Mesh(new T.CylinderGeometry(1, 2, 70, 6), new T.MeshStandardMaterial({ color: '#c94a3a' })); an.position.y = 345; g.add(an); return g; },
    tower63() { const g = new T.Group(); const m = new T.MeshStandardMaterial({ color: '#d9a74a', metalness: .85, roughness: .25 }); const b = new T.Mesh(new T.CylinderGeometry(22, 34, 250, 4), m); b.rotation.y = Math.PI / 4; b.position.y = 125; g.add(b); return g; },
    bigben() { const g = new T.Group(), m = new T.MeshLambertMaterial({ color: '#c9b27c' }); const t = new T.Mesh(new T.BoxGeometry(12, 70, 12), m); t.position.y = 35; g.add(t); const ck = new T.Mesh(new T.BoxGeometry(14, 16, 14), m); ck.position.y = 78; g.add(ck); for (let s = 0; s < 4; s++) { const f = new T.Mesh(new T.CircleGeometry(5, 24), new T.MeshLambertMaterial({ color: '#f3ead2' })); const a = s * Math.PI / 2; f.position.set(Math.sin(a) * 7.05, 78, Math.cos(a) * 7.05); f.rotation.y = a; g.add(f); } const sp = new T.Mesh(new T.ConeGeometry(9, 22, 4), new T.MeshLambertMaterial({ color: '#3b4a4f' })); sp.rotation.y = Math.PI / 4; sp.position.y = 97; g.add(sp); const pal = new T.Mesh(new T.BoxGeometry(30, 26, 220), m); pal.position.set(-20, 13, 110); g.add(pal); return g; },
    eye() { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#e9edf0', metalness: .5, roughness: .4 }); const r = new T.Mesh(new T.TorusGeometry(62, 1.2, 8, 80), m); r.position.y = 70; g.add(r); for (let k = 0; k < 16; k++) { const s = new T.Mesh(new T.BoxGeometry(.4, 124, .4), m); s.position.y = 70; s.rotation.z = k * Math.PI / 16; g.add(s); } for (let k = 0; k < 32; k++) { const a = k / 32 * 6.28, c = new T.Mesh(new T.SphereGeometry(2.2, 8, 6), new T.MeshStandardMaterial({ color: '#cfe8f5', transparent: true, opacity: .8 })); c.position.set(Math.cos(a) * 62, 70 + Math.sin(a) * 62, 0); g.add(c); } const lg = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 80, 6), m); lg.position.set(0, 35, -20); lg.rotation.x = .5; g.add(lg); return g; },
    charles() { const g = new T.Group(), m = new T.MeshLambertMaterial({ color: '#8f8270' }); const d = new T.Mesh(new T.BoxGeometry(10, 3, 500), m); d.position.y = 13; g.add(d); for (let k = -7; k <= 7; k++) { const p = new T.Mesh(new T.BoxGeometry(9, 12, 8), m); p.position.set(0, 6, k * 33); g.add(p); const a = new T.Mesh(new T.TorusGeometry(12, 1.5, 6, 16, Math.PI), m); a.rotation.y = Math.PI / 2; a.position.set(0, 3, k * 33 + 16.5); g.add(a); } [-250, 250].forEach(z => { const t = new T.Mesh(new T.BoxGeometry(14, 40, 14), new T.MeshLambertMaterial({ color: '#4d4740' })); t.position.set(0, 20, z); g.add(t); const r = new T.Mesh(new T.ConeGeometry(11, 18, 4), new T.MeshLambertMaterial({ color: '#3a3e42' })); r.position.set(0, 49, z); r.rotation.y = Math.PI / 4; g.add(r); }); return g; },
    vitus() { const g = new T.Group(); const hill = new T.Mesh(new T.ConeGeometry(500, 70, 20), new T.MeshLambertMaterial({ color: '#5e7d48', flatShading: true })); hill.position.y = 20; g.add(hill); const castle = new T.Mesh(new T.BoxGeometry(300, 30, 60), new T.MeshLambertMaterial({ color: '#efe6d2' })); castle.position.y = 70; g.add(castle); const roof = new T.Mesh(new T.BoxGeometry(305, 8, 62), new T.MeshLambertMaterial({ color: '#7a8f88' })); roof.position.y = 89; g.add(roof); [[-20, 0], [20, 0]].forEach(([x]) => { const s = new T.Mesh(new T.ConeGeometry(7, 60, 8), new T.MeshLambertMaterial({ color: '#2d3a3a' })); s.position.set(x, 140, 0); g.add(s); const b = new T.Mesh(new T.BoxGeometry(14, 50, 14), new T.MeshLambertMaterial({ color: '#4e5352' })); b.position.set(x, 95, 0); g.add(b); }); return g; },
    cathedral() { const g = new T.Group(), m = new T.MeshLambertMaterial({ color: '#d6b98c' }); const n = new T.Mesh(new T.BoxGeometry(40, 44, 120), m); n.position.y = 22; g.add(n); for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(4, 50, 4), m); p.position.set(s * 23, 25, k * 11); g.add(p); const c = new T.Mesh(new T.ConeGeometry(2.6, 8, 4), m); c.position.set(s * 23, 54, k * 11); g.add(c); } const r = new T.Mesh(new T.CircleGeometry(7, 20), new T.MeshLambertMaterial({ color: '#7d8fa8' })); r.position.set(0, 32, 60.1); g.add(r); return g; },
    church() { const g = new T.Group(); const t = new T.Mesh(new T.BoxGeometry(8, 30, 8), new T.MeshLambertMaterial({ color: '#f2efe8' })); t.position.y = 15; g.add(t); const s = new T.Mesh(new T.ConeGeometry(5.5, 22, 8), new T.MeshLambertMaterial({ color: '#4a5560' })); s.position.y = 41; g.add(s); const n = new T.Mesh(new T.BoxGeometry(16, 14, 30), new T.MeshLambertMaterial({ color: '#efe9dd' })); n.position.set(0, 7, 18); g.add(n); return g; },
    dam() { const g = new T.Group(); const w = new T.Mesh(new T.BoxGeometry(400, 30, 18), new T.MeshLambertMaterial({ color: '#c9c4b8' })); w.position.y = 6; g.add(w); for (let k = -1; k <= 1; k += 2) { const t = new T.Mesh(new T.CylinderGeometry(6, 6, 18, 16), new T.MeshLambertMaterial({ color: '#e9e2d0' })); t.position.set(k * 60, 28, 0); g.add(t); const r = new T.Mesh(new T.SphereGeometry(6.5, 16, 8, 0, 6.3, 0, 1.6), new T.MeshLambertMaterial({ color: '#5c8a74' })); r.position.set(k * 60, 37, 0); g.add(r); } return g; },
    hallasan() { const g = new T.Group(); const c = new T.Mesh(new T.ConeGeometry(9000, 1950, 40, 4), new T.MeshLambertMaterial({ color: '#5a7a4a', flatShading: true })); c.position.y = 975; g.add(c); const top = new T.Mesh(new T.ConeGeometry(1500, 330, 24), new T.MeshLambertMaterial({ color: '#8c8a80', flatShading: true })); top.position.y = 1790; g.add(top); return g; },
    falls() { const g = new T.Group(); for (let k = 0; k < 7; k++) { const f = new T.Mesh(new T.PlaneGeometry(9, 280), new T.MeshBasicMaterial({ color: '#f4f8fb', transparent: true, opacity: .8 })); f.position.set(k * 28 - 84, 160 + (k % 2) * 20, 0); g.add(f); } return g; }
  };
  function latticeTex() { const t = canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.moveTo(w, 0); x.lineTo(0, h); x.stroke(); x.strokeRect(0, 0, w, h); }, [6, 30]); return t; }
  function placeLandmarks(P, reg, sc) {
    (reg.lm || []).forEach(([k, la, ln]) => {
      if (!LM[k]) return; let [x, z] = P.proj([la, ln]);
      // 가장 가까운 도로 지점과 거리
      let bi = 0, bd = 1e12; for (let i = 0; i < P.N; i += 3) { const dd = (P.X[i] - x) ** 2 + (P.Z[i] - z) ** 2; if (dd < bd) { bd = dd; bi = i; } }
      const dist = Math.sqrt(bd), big = { hallasan: 1, ntower: 1, vitus: 1 }[k], maxD = big ? 9000 : 2600, minD = k === 'charles' ? 0 : 45;
      let dx = x - P.X[bi], dz = z - P.Z[bi], l = Math.hypot(dx, dz) || 1;
      if (dist > maxD) { x = P.X[bi] + dx / l * maxD; z = P.Z[bi] + dz / l * maxD; }
      if (dist < minD) { const sg = reg.wat === 'R' ? -1 : 1, nx = -P.TZ[bi], nz = P.TX[bi]; x = P.X[bi] + nx * minD * sg * (k === 'eye' ? -1 : 1); z = P.Z[bi] + nz * minD * sg * (k === 'eye' ? -1 : 1); }
      const g = LM[k](); g.position.set(x, P.Y[bi] - (k === 'falls' ? -20 : .5), z);
      if (k === 'charles') { g.position.y = P.Y[bi] - 12; g.rotation.y = Math.atan2(-P.TZ[bi], P.TX[bi]); const nx = -P.TZ[bi], nz = P.TX[bi], sg = reg.wat === 'L' ? -1 : 1, mid = 10 + (reg.riverW || 200) / 2; g.position.x = P.X[bi] + nx * mid * sg; g.position.z = P.Z[bi] + nz * mid * sg; g.lookAt(P.X[bi], g.position.y, P.Z[bi]); }
      else if (k === 'falls') g.lookAt(P.X[bi], g.position.y, P.Z[bi]);
      else g.rotation.y = Math.atan2(P.TX[bi], P.TZ[bi]);
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); sc.add(g);
    });
  }

  /* ---------- 라이더 ---------- */
  function makeRider(color, ghost) {
    const g = new T.Group(), op = ghost ? { transparent: true, opacity: .55 } : {};
    const jersey = new T.MeshStandardMaterial({ color, roughness: .6, ...op }), dark = new T.MeshStandardMaterial({ color: '#1d2125', roughness: .7, ...op }), skin = new T.MeshStandardMaterial({ color: '#e0b48f', roughness: .8, ...op }), metal = new T.MeshStandardMaterial({ color: '#d5d9dd', metalness: .7, roughness: .3, ...op });
    const wheel = () => { const w = new T.Group(); const t = new T.Mesh(new T.TorusGeometry(.34, .03, 6, 24), dark); w.add(t); for (let k = 0; k < 6; k++) { const s = new T.Mesh(new T.BoxGeometry(.012, .66, .012), metal); s.rotation.z = k * Math.PI / 6; w.add(s); } w.rotation.y = Math.PI / 2; return w; };
    const wf = wheel(), wr = wheel(); wf.position.set(0, .34, .52); wr.position.set(0, .34, -.5); g.add(wf, wr);
    const bar = (a, b, mat = jersey, r = .025) => { const v = new T.Vector3().subVectors(b, a), m = new T.Mesh(new T.CylinderGeometry(r, r, v.length(), 6), mat); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()); g.add(m); return m; };
    const V = (x, y, z) => new T.Vector3(x, y, z);
    bar(V(0, .34, -.5), V(0, .52, -.05)); bar(V(0, .52, -.05), V(0, .82, -.18)); bar(V(0, .82, -.18), V(0, .86, .42)); bar(V(0, .52, -.05), V(0, .86, .42)); bar(V(0, .86, .42), V(0, .34, .52), metal);
    bar(V(-.2, .98, .46), V(.2, .98, .46), dark, .02); bar(V(0, .86, .42), V(0, .98, .46), metal);
    const torso = new T.Mesh(new T.CapsuleGeometry(.16, .42, 4, 8), jersey); torso.position.set(0, 1.18, .12); torso.rotation.x = 1.05; g.add(torso);
    const head = new T.Mesh(new T.SphereGeometry(.12, 12, 10), skin); head.position.set(0, 1.42, .44); g.add(head);
    const helmet = new T.Mesh(new T.SphereGeometry(.135, 12, 8, 0, 6.3, 0, 1.6), jersey); helmet.position.copy(head.position).add(V(0, .02, -.01)); g.add(helmet);
    const arms = [-1, 1].map(s => bar(V(s * .17, 1.3, .32), V(s * .19, .99, .46), skin, .04));
    const legs = [-1, 1].map(s => { const th = new T.Mesh(new T.CapsuleGeometry(.065, .36, 4, 6), dark), sh = new T.Mesh(new T.CapsuleGeometry(.05, .34, 4, 6), skin); g.add(th, sh); return { th, sh, s }; });
    g.userData = { legs, wf, wr, crank: 0 };
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function poseRider(g, dt, cad, spd) {
    const u = g.userData; u.crank += (cad / 60) * 6.283 * dt; const rot = spd / 3.6 / .34 * dt; u.wf.rotation.x -= rot; u.wr.rotation.x -= rot;
    const hip = new T.Vector3(0, .9, -.12), bb = new T.Vector3(0, .52, -.05);
    u.legs.forEach((L, k) => {
      const a = u.crank + k * Math.PI, ped = new T.Vector3(L.s * .1, bb.y + Math.sin(a) * .17, bb.z + Math.cos(a) * .17), h = hip.clone().setX(L.s * .1);
      const d = h.distanceTo(ped), l1 = .43, l2 = .42, mid = h.clone().lerp(ped, .5), perp = new T.Vector3(0, ped.z - h.z, -(ped.y - h.y)).normalize(), off = Math.sqrt(Math.max(0, l1 * l1 - (d / 2) ** 2));
      const knee = mid.clone().add(perp.multiplyScalar(off)); if (knee.z < mid.z) knee.copy(mid).sub(perp);
      const set = (m, a2, b2) => { const v = new T.Vector3().subVectors(b2, a2); m.position.copy(a2).add(b2).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); };
      set(L.th, h, knee); set(L.sh, knee, ped);
    });
  }

  /* ---------- 시작 ---------- */
  W.start = async function (o) {
    W.stop();
    T = await (window.THREE ? Promise.resolve(window.THREE) : new Promise((res, rej) => { const s = document.createElement('script'); s.src = W.src; s.onload = () => res(window.THREE); s.onerror = () => rej(new Error('three')); document.head.appendChild(s); }));
    if (!T) throw new Error('three');
    seed = 7 + o.course.id.length * 131;
    const reg = Object.assign({}, DEFREG, REG[o.course.id] || {}), q = o.quality || 'high', time = (o.time && o.time !== 'auto') ? o.time : (reg.time || 'day'), roadW = reg.road || 7;
    const P = buildPath(o, reg), wy = Math.min(...P.Y) - (reg.th === 'river' ? 4 : reg.th === 'canal' ? 1.6 : 2.2), side = makeSide(reg, P, wy, roadW);
    const box = o.container, w = box.clientWidth || 800, h = box.clientHeight || 600;
    const ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 1.6 : 1.1)); ren.setSize(w, h);
    ren.outputColorSpace = T.SRGBColorSpace; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = time === 'dusk' ? 1.05 : 1.0; ren.shadowMap.enabled = q === 'high'; ren.shadowMap.type = T.PCFSoftShadowMap;
    box.innerHTML = ''; box.appendChild(ren.domElement);
    const sc = new T.Scene();
    const sunDir = time === 'dusk' ? new T.Vector3(-.6, .16, -.5).normalize() : new T.Vector3(.45, .8, .35).normalize();
    const sky = buildSky(sc, time, sunDir);
    const far = { alps: 12000, lake: 11000, fjord: 9000, coast: 9000, hill: 6000, river: 5000, canal: 2500, city: 3500 }[reg.th] || 8000;
    sc.fog = new T.Fog(sky.hor, far * .08, far);
    const cam = new T.PerspectiveCamera(62, w / h, .3, 32000);
    sc.add(new T.HemisphereLight(time === 'dusk' ? '#ffd9b8' : '#dbeeff', reg.th === 'alps' ? '#4c5a3a' : '#6b6650', time === 'dusk' ? .8 : 1.05));
    const sun = new T.DirectionalLight(time === 'dusk' ? '#ffc28a' : '#fff4e0', time === 'dusk' ? 2.2 : 2.6); sun.castShadow = q === 'high';
    sun.shadow.mapSize.set(2048, 2048); const sb = sun.shadow.camera; sb.left = -90; sb.right = 90; sb.top = 90; sb.bottom = -90; sb.near = 10; sb.far = 900; sun.shadow.bias = -.0004; sun.shadow.normalBias = .4;
    sc.add(sun, sun.target);
    let cx = 0, cz = 0; for (let i = 0; i < P.N; i += 20) { cx += P.X[i]; cz += P.Z[i]; } cx /= Math.ceil(P.N / 20); cz /= Math.ceil(P.N / 20);
    buildTerrain(P, side, reg, sc, wy); buildRoad(P, reg, sc, roadW);
    const wn = buildWater(P, sc, wy, reg, sky);
    buildFar(P, sc, reg, wy); buildClouds(sc, cx, cz, time);
    scatter(P, side, reg, sc, wy, roadW, q); buildBridges(P, reg, sc, roadW, wy); placeLandmarks(P, reg, sc);
    // 출발 아치 / KOM 표시
    const arch = (d, c, label) => { const p = at(P, d), g = new T.Group(), m = new T.MeshStandardMaterial({ color: c }); for (const s of [-1, 1]) { const po = new T.Mesh(new T.BoxGeometry(.5, 6, .5), m); po.position.set(s * (roadW / 2 + 1), 3, 0); g.add(po); } const top = new T.Mesh(new T.BoxGeometry(roadW + 3, 1.2, .4), m); top.position.y = 6; g.add(top); const tx = canvasTex(256, 64, (x, w2, h2) => { x.fillStyle = c; x.fillRect(0, 0, w2, h2); x.fillStyle = '#fff'; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, w2 / 2, h2 / 2 + 2); }); tx.wrapS = tx.wrapT = T.ClampToEdgeWrapping; const bn = new T.Mesh(new T.PlaneGeometry(roadW + 2.6, 1.1), new T.MeshBasicMaterial({ map: tx })); bn.position.set(0, 6, .22); g.add(bn); const bn2 = bn.clone(); bn2.rotation.y = Math.PI; bn2.position.z = -.22; g.add(bn2); g.position.set(p.x, p.y, p.z); g.rotation.y = Math.atan2(p.tx, p.tz) + Math.PI; sc.add(g); };
    arch(12, '#ff5a3c', 'START'); if (o.kom) { arch(o.kom[0] * 1000, '#e0a800', 'KOM'); arch(o.kom[1] * 1000, '#e0a800', 'KOM 끝'); }
    const me = makeRider(o.color || '#ff5a3c'); sc.add(me);
    const ghosts = []; const camPos = new T.Vector3(), camLook = new T.Vector3(); let first = true, last = performance.now(), dd = 0, raf = 0, dead = false, frames = 0, slow = 0;
    const resize = () => { const w2 = box.clientWidth, h2 = box.clientHeight; if (!w2 || !h2) return; ren.setSize(w2, h2); cam.aspect = w2 / h2; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(box);
    function frame(now) {
      if (dead) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(.1, (now - last) / 1000); last = now; const st = o.state() || {}; const spd = st.spd || 0;
      dd += spd / 3.6 * dt; dd += ((st.d || 0) - dd) * .05; if (first || Math.abs((st.d || 0) - dd) > 60) dd = st.d || 0;
      const p = at(P, dd), yaw = Math.atan2(p.tx, p.tz), ahead = at(P, dd + 3), pitch = Math.atan2(ahead.y - p.y, 3);
      me.position.set(p.x, p.y + .05, p.z); me.rotation.set(0, yaw, 0); me.rotateX(-pitch); poseRider(me, st.paused ? 0 : dt, st.paused ? 0 : (st.cad || (spd > 1 ? 80 : 0)), spd);
      (st.ghosts || []).forEach((gh, k) => { if (!ghosts[k]) { ghosts[k] = makeRider(gh.color, true); sc.add(ghosts[k]); } const gp = at(P, gh.d), gpa = at(P, gh.d + 3); ghosts[k].visible = true; ghosts[k].position.set(gp.x - gp.tz * (k % 2 ? 1.2 : -1.2), gp.y + .05, gp.z + gp.tx * (k % 2 ? 1.2 : -1.2)); ghosts[k].rotation.set(0, Math.atan2(gp.tx, gp.tz), 0); ghosts[k].rotateX(-Math.atan2(gpa.y - gp.y, 3)); poseRider(ghosts[k], dt, gh.d > (ghosts[k].userData.pd || 0) ? 82 : 0, 25); ghosts[k].userData.pd = gh.d; });
      for (let k = (st.ghosts || []).length; k < ghosts.length; k++) ghosts[k].visible = false;
      const back = at(P, dd - 7.5), tgt = new T.Vector3(back.x, Math.max(back.y, p.y) + 2.9, back.z), look = new T.Vector3(...(() => { const a = at(P, dd + 14); return [a.x, a.y + 1.1, a.z]; })());
      if (first || camPos.distanceTo(tgt) > 40) { camPos.copy(tgt); camLook.copy(look); first = false; } else { camPos.lerp(tgt, 1 - Math.pow(.02, dt)); camLook.lerp(look, 1 - Math.pow(.01, dt)); }
      cam.position.copy(camPos); cam.lookAt(camLook);
      sun.position.set(p.x + sunDir.x * 400, p.y + sunDir.y * 400, p.z + sunDir.z * 400); sun.target.position.set(p.x, p.y, p.z);
      sky.s.position.copy(cam.position);
      if (wn) wn.offset.set(now * .000012, now * .000018);
      ren.render(sc, cam);
      // 느리면 자동으로 품질 낮춤
      frames++; if (dt > .045) slow++; if (frames === 180 && slow > 90 && ren.shadowMap.enabled) { ren.shadowMap.enabled = false; sun.castShadow = false; ren.setPixelRatio(1); resize(); }
    }
    raf = requestAnimationFrame(frame);
    R = { stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); try { ren.dispose(); sc.traverse(o2 => { if (o2.geometry) o2.geometry.dispose(); }); } catch (e) { } box.innerHTML = ''; } };
    return true;
  };
  W.stop = function () { if (R) { R.stop(); R = null; } };
  window.RRWorld = W;
})();
