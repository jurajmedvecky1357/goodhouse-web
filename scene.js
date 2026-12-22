// Good House – „blueprint" scéna v4: ostré svietiace hrany, matná hmota budovy, okná, žeriav a častice.
// Čisté WebGL, bez knižníc. Tvary: byt (polyfunkčný objekt), dom (moderná vila), hala, most.
// Pokoj = technický výkres. Scroll = rozpad na častice. „Stavba rastie" = častice si sadajú do stavby.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

function makeShape(name, N) {
  const R = rng(name.length * 7919 + name.charCodeAt(0) * 31);
  const prims = [], solids = [], wins = [];
  // hmota: steny a stropy, ktoré zakryjú zadné hrany; okná: sklo, ktoré sa vie rozsvietiť
  const Q = (a, b, c, d, n) => solids.push([a, b, c, d, n]);
  const extrude = (pts, y0, y1) => {
    const n = pts.length; let cx = 0, cz = 0; pts.forEach(p => { cx += p[0] / n; cz += p[1] / n; });
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n]; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (nx * ((a[0] + b[0]) / 2 - cx) + nz * ((a[1] + b[1]) / 2 - cz) < 0) { nx = -nx; nz = -nz; }
      Q([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [nx, 0, nz]);
      Q([cx, y1, cz], [a[0], y1, a[1]], [b[0], y1, b[1]], [cx, y1, cz], [0, 1, 0]);
    }
  };
  const E = (a, b, k = 1, hl = 0.04) => prims.push({ t: 0, a, b, wt: len(a, b) * k, hl });
  const F = (a, b, c, d, k = 0.2, hl = 0.03) => prims.push({ t: 1, a, b, c, d, wt: len(a, b) * len(a, d) * k * 0.28, hl });

  // okno: rám + stĺpiky + preklad + sklo (plocha)
  const winX = (x0, x1, y0, y1, z, mull = 2, k = 1) => {
    mull = Math.min(mull, 1);
    const p = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    for (let i = 0; i < 4; i++) E(p[i], p[(i + 1) % 4], k, 0.2);
    for (let i = 1; i <= mull; i++) { const x = x0 + (x1 - x0) * i / (mull + 1); E([x, y0, z], [x, y1, z], 0.7, 0.1); }
    E([x0, y0 + (y1 - y0) * 0.72, z], [x1, y0 + (y1 - y0) * 0.72, z], 0.6, 0.1);
    F(p[0], p[1], p[2], p[3], 1.0, 0.45);
    const o = z > 0 ? 0.012 : -0.012; wins.push([p.map(v => [v[0], v[1], v[2] + o]), [0, 0, Math.sign(o)]]);
  };
  const winZ = (z0, z1, y0, y1, x, mull = 2, k = 1) => {
    mull = Math.min(mull, 1);
    const p = [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]];
    for (let i = 0; i < 4; i++) E(p[i], p[(i + 1) % 4], k, 0.2);
    for (let i = 1; i <= mull; i++) { const z = z0 + (z1 - z0) * i / (mull + 1); E([x, y0, z], [x, y1, z], 0.7, 0.1); }
    E([x, y0 + (y1 - y0) * 0.72, z0], [x, y0 + (y1 - y0) * 0.72, z1], 0.6, 0.1);
    F(p[0], p[1], p[2], p[3], 1.0, 0.45);
    const o = x > 0 ? 0.012 : -0.012; wins.push([p.map(v => [v[0] + o, v[1], v[2]]), [Math.sign(o), 0, 0]]);
  };
  const box = (x0, y0, z0, x1, y1, z1, k = 1, walls = 0.15) => {
    const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([i, j]) => E(c[i], c[j], k));
    { const i = 0.008; extrude([[x0 + i, z0 + i], [x1 - i, z0 + i], [x1 - i, z1 - i], [x0 + i, z1 - i]], y0, y1 - i); }
    if (walls) { F(c[0], c[1], c[5], c[4], walls); F(c[1], c[2], c[6], c[5], walls); F(c[2], c[3], c[7], c[6], walls); F(c[3], c[0], c[4], c[7], walls); }
  };
  // obrys podlažia so zaoblením pravého predného rohu (ako na Hrebienku)
  const outline = (x0, x1, z0, z1, r) => {
    const pts = [[x0, z0], [x1, z0], [x1, z1 - r]];
    for (let i = 1; i <= 7; i++) { const a = (i / 7) * Math.PI / 2; pts.push([x1 - r + r * Math.cos(a), z1 - r + r * Math.sin(a)]); }
    pts.push([x0, z1]);
    return pts;
  };
  const slab = (pts, y, t = 0.05, k = 1.1) => {
    const n = pts.length;
    extrude(pts, y - t + 0.004, y - 0.004);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      E([a[0], y, a[1]], [b[0], y, b[1]], k, 0.03);
      E([a[0], y - t, a[1]], [b[0], y - t, b[1]], k * 0.8, 0.02);
      F([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y - t, b[1]], [a[0], y - t, a[1]], 0.9, 0.02);
    }
  };

  let H = 1.5, CY = 0.62, S = 1.1;

  if (name === 'byt') { // polyfunkčný objekt: obchodné prízemie, 3 podlažia, ustúpené 4., zaoblená terasa a balkóny
    const W0 = -1.0, W1 = 1.0, Z0 = -0.7, Z1 = 0.7, RR = 0.3;
    const ol = outline(W0, W1, Z0, Z1, RR);
    extrude(outline(W0 + 0.02, W1 - 0.02, Z0 + 0.02, Z1 - 0.02, RR), 0, 2.03);
    const Ys = [0.55, 1.05, 1.55, 2.05];
    const cols = [-1.0, -0.33, 0.33, 1.0];
    for (const x of cols) for (const z of [Z0, Z1]) E([x, 0, z], [x, 0.55, z], 1.3, 0.05);   // stĺpy prízemia
    for (let i = 0; i < 3; i++) winX(cols[i] + 0.06, cols[i + 1] - 0.06, 0.04, 0.5, Z1, 4);  // výklad
    winZ(Z0 + 0.1, Z1 - 0.4, 0.04, 0.5, W0, 4);
    box(-0.4, 0.55, Z1, 0.4, 0.6, Z1 + 0.32, 1, 0.4);                                          // markíza vchodu
    for (const x of [-0.37, 0.37]) E([x, 0, Z1 + 0.28], [x, 0.55, Z1 + 0.28], 1, 0.05);
    Ys.forEach(y => slab(ol, y));                                                               // stropné dosky
    ol.forEach((p, i) => { if (i % 2 === 0 || i < 3) E([p[0], 0.6, p[1]], [p[0], 2.05, p[1]], 1, 0.03); });
    for (let f = 0; f < 3; f++) {                                                               // okná na 3 podlažiach
      const y0 = 0.55 + f * 0.5 + 0.09, y1 = y0 + 0.33;
      winX(-0.9, -0.5, y0, y1, Z1, 1); winX(-0.38, 0.12, y0, y1, Z1, 2); winX(0.26, 0.62, y0, y1, Z1, 1);
      winX(-0.9, -0.15, y0, y1, Z0, 3);
      winZ(-0.55, 0.0, y0, y1, W0, 2); winZ(0.12, 0.5, y0, y1, W0, 1);
      if (f < 2) winZ(-0.4, 0.2, y0, y1, W1, 2, 1);
    }
    for (const y of [0.55, 1.05]) {                                                             // zaoblené balkóny
      const bp = [[W1, -0.35], [W1 + 0.16, -0.35]];
      for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); bp.push([W1 + 0.16 + 0.14 * Math.cos(a), -0.21 + 0.14 * Math.sin(a)]); }
      bp.push([W1 + 0.3, 0.16]);
      for (let i = 1; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); bp.push([W1 + 0.16 + 0.14 * Math.cos(a), 0.16 + 0.14 * Math.sin(a)]); }
      bp.push([W1, 0.3]);
      for (let i = 0; i < bp.length - 1; i++) {
        const a = bp[i], b = bp[i + 1];
        E([a[0], y, a[1]], [b[0], y, b[1]], 1, 0.03); E([a[0], y - 0.05, a[1]], [b[0], y - 0.05, b[1]], 0.8, 0.02);
        E([a[0], y + 0.24, a[1]], [b[0], y + 0.24, b[1]], 0.9, 0.04);
        if (i % 4 === 0) E([a[0], y, a[1]], [a[0], y + 0.24, a[1]], 0.6, 0.03);
      }
    }
    box(W0, 2.05, Z0, 0.2, 2.5, 0.2, 1, 0.1);                                                   // ustúpené 4. podlažie
    winX(-0.9, -0.1, 2.13, 2.43, 0.2, 3); winZ(-0.55, 0.1, 2.13, 2.43, 0.2, 2); winX(-0.9, -0.1, 2.13, 2.43, Z0, 3);
    slab([[-1.06, -0.76], [0.26, -0.76], [0.26, 0.26], [-1.06, 0.26]], 2.55, 0.05, 1.2);        // strecha
    box(-0.9, 2.55, -0.62, -0.5, 2.78, -0.28, 1, 0.2);                                          // schodisková veža
    const par = ol.filter(p => !(p[0] < 0.2 && p[1] < 0.25));                                   // parapet terasy
    for (let i = 0; i < par.length - 1; i++) { const a = par[i], b = par[i + 1]; E([a[0], 2.2, a[1]], [b[0], 2.2, b[1]], 1, 0.04); }
    par.forEach(p => E([p[0], 2.05, p[1]], [p[0], 2.2, p[1]], 0.7, 0.03));
    box(-1.75, 0, -0.45, -1.0, 0.9, 0.45, 1, 0.1);                                              // nižšia prístavba
    slab([[-1.82, -0.52], [-0.95, -0.52], [-0.95, 0.52], [-1.82, 0.52]], 0.95, 0.05, 1);
    winX(-1.65, -1.12, 0.35, 0.78, 0.45, 2); winZ(-0.3, 0.3, 0.35, 0.78, -1.75, 2);
    H = 2.8; CY = 1.15; S = 0.6;
  } else if (name === 'dom') { // moderná vila
    box(-1.3, 0, -0.55, 0.8, 0.62, 0.55, 1, 0.1);
    box(-0.55, 0.66, -0.5, 1.65, 1.2, 0.5, 1, 0.1);
    slab([[-0.7, -0.66], [1.8, -0.66], [1.8, 0.66], [-0.7, 0.66]], 1.27, 0.07, 1.2);
    box(-2.05, 0, -0.42, -1.3, 0.5, 0.42, 1, 0.1);
    slab([[-2.12, -0.5], [-1.25, -0.5], [-1.25, 0.5], [-2.12, 0.5]], 0.55, 0.05, 1);
    winX(-1.2, -0.32, 0.07, 0.56, 0.55, 3); winX(-0.2, 0.7, 0.07, 0.56, 0.55, 4);
    winX(-0.42, 0.52, 0.76, 1.14, 0.5, 3); winX(0.62, 1.55, 0.76, 1.14, 0.5, 2);
    for (let x = 0.7; x < 1.55; x += 0.12) E([x, 0.76, 0.5], [x, 1.14, 0.5], 0.5, 0.02);
    winZ(-0.32, 0.32, 0.76, 1.14, 1.65, 2);
    winZ(-0.4, 0.4, 0.07, 0.56, -1.3, 2);
    for (const z of [-0.45, 0.45]) E([1.5, 0, z], [1.5, 0.66, z], 1.2, 0.05);
    const wp = [[-0.95, 0.9], [0.95, 0.9], [0.95, 1.6], [-0.95, 1.6]];
    for (let i = 0; i < 4; i++) E([wp[i][0], 0, wp[i][1]], [wp[(i + 1) % 4][0], 0, wp[(i + 1) % 4][1]], 1, 0.04);
    for (let z = 1.0; z < 1.6; z += 0.1) E([-0.95, 0, z], [0.95, 0, z], 0.22, 0.02);
    F([-0.95, 0, 0.9], [0.95, 0, 0.9], [0.95, 0, 1.6], [-0.95, 0, 1.6], 0.5, 0.1);
    H = 1.27; CY = 0.5; S = 0.63;
  } else if (name === 'hala') {
    box(-1.2, 0, -0.62, 1.2, 0.8, 0.62, 1, 0.1);
    const ry = 1.02, y = 0.8;
    E([-1.2, ry, 0], [1.2, ry, 0], 1.1, 0.06);
    for (const s of [-1, 1]) {
      Q([-1.2, y, s * 0.62], [1.2, y, s * 0.62], [1.2, ry - 0.006, 0], [-1.2, ry - 0.006, 0], [0, 0.94, s * 0.34]);
      Q([s * 1.194, y - 0.01, -0.61], [s * 1.194, y - 0.01, 0.61], [s * 1.194, ry - 0.008, 0], [s * 1.194, ry - 0.008, 0], [s, 0, 0]);
    }
    E([-1.2, y, -0.62], [-1.2, ry, 0]); E([-1.2, y, 0.62], [-1.2, ry, 0]); E([1.2, y, -0.62], [1.2, ry, 0]); E([1.2, y, 0.62], [1.2, ry, 0]);
    F([-1.2, y, -0.62], [1.2, y, -0.62], [1.2, ry, 0], [-1.2, ry, 0], 0.35); F([-1.2, y, 0.62], [1.2, y, 0.62], [1.2, ry, 0], [-1.2, ry, 0], 0.35);
    for (let i = 1; i < 6; i++) {
      const x = -1.2 + i * 0.4;
      E([x, y, -0.62], [x, ry, 0], 1, 0.08); E([x, y, 0.62], [x, ry, 0], 1, 0.08);
      E([x, y, -0.62], [x, y, 0.62], 0.8, 0.05); E([x, 0, -0.62], [x, y, -0.62], 0.7, 0.04); E([x, 0, 0.62], [x, y, 0.62], 0.7, 0.04);
      E([x, y, -0.62], [x, ry - 0.02, 0.0], 0.4, 0.03);
    }
    winX(-0.5, 0.1, 0, 0.55, 0.62, 5); winX(0.4, 1.0, 0.3, 0.55, 0.62, 4);
    H = 1.02; CY = 0.5; S = 0.74;
  } else { // most
    box(-2.0, 0.48, -0.14, 2.0, 0.55, 0.14, 1.2, 0.3);
    for (const px of [-0.85, 0.85]) {
      E([px, 0.5, -0.1], [px, 1.7, -0.04], 1.2, 0.08); E([px, 0.5, 0.1], [px, 1.7, 0.04], 1.2, 0.08);
      E([px, 1.7, -0.04], [px, 1.7, 0.04], 1, 0.1); E([px, 1.25, -0.07], [px, 1.25, 0.07], 1, 0.05);
      for (let i = 1; i <= 7; i++) {
        const dx = 0.12 + i * 0.13, ay = 1.66 - i * 0.06;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) E([px, ay, sz * 0.05], [px + sx * dx, 0.55, sz * 0.14], 0.8, 0.05);
      }
      E([px, 0, -0.1], [px, 0.48, -0.1], 1.2, 0.03); E([px, 0, 0.1], [px, 0.48, 0.1], 1.2, 0.03);
    }
    for (const x of [-1.9, 0, 1.9]) { E([x, 0, -0.1], [x, 0.48, -0.1], 1.2, 0.03); E([x, 0, 0.1], [x, 0.48, 0.1], 1.2, 0.03); }
    for (let x = -1.95; x < 2; x += 0.1) { E([x, 0.55, -0.14], [x, 0.66, -0.14], 0.4, 0.02); E([x, 0.55, 0.14], [x, 0.66, 0.14], 0.4, 0.02); }
    H = 1.72; CY = 0.8; S = 0.7;
  }

  const cum = new Float32Array(prims.length);
  let tot = 0; prims.forEach((p, i) => { tot += p.wt; cum[i] = tot; });
  const out = new Float32Array(N * 4);
  for (let n = 0; n < N; n++) {
    const r = R() * tot;
    let lo = 0, hi = prims.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
    const p = prims[lo];
    let x, y, z;
    if (p.t === 0) { const u = R(); x = p.a[0] + (p.b[0] - p.a[0]) * u; y = p.a[1] + (p.b[1] - p.a[1]) * u; z = p.a[2] + (p.b[2] - p.a[2]) * u; }
    else {
      const u = R(), v = R();
      x = p.a[0] + (p.b[0] - p.a[0]) * u + (p.d[0] - p.a[0]) * v;
      y = p.a[1] + (p.b[1] - p.a[1]) * u + (p.d[1] - p.a[1]) * v;
      z = p.a[2] + (p.b[2] - p.a[2]) * u + (p.d[2] - p.a[2]) * v;
    }
    const j = 0.003;
    out[n * 4] = x + (R() - 0.5) * j; out[n * 4 + 1] = y + (R() - 0.5) * j; out[n * 4 + 2] = z + (R() - 0.5) * j;
    out[n * 4 + 3] = (p.t === 1 ? 2 : 0) + (R() < p.hl ? 1 : 0);
  }
  // hrany ako skutočné čiary (4 vrcholy na hranu)
  const edges = prims.filter(p => p.t === 0).map(p => ({ a: p.a, b: p.b, k: Math.min(1, 0.34 + p.wt / (len(p.a, p.b) || 1) * 0.5), g: 0 }));
  return { data: out, H, CY, S, edges, solids, wins };
}

// vežový žeriav: g = 1 stojí, g = 2 otáča sa okolo veže
const CRANE = { x: 1.72, z: -0.95, h: 3.35 };
function makeCrane() {
  const e = [], { x, z, h } = CRANE, s = 0.055;
  const L = (a, b, k, g) => e.push({ a: [a[0] + x, a[1], a[2] + z], b: [b[0] + x, b[1], b[2] + z], k, g });
  const c = [[-s, -s], [s, -s], [s, s], [-s, s]];
  c.forEach(p => L([p[0], 0, p[1]], [p[0], h, p[1]], 0.8, 1));
  const n = 15;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    const a = c[j], b = c[(j + 1) % 4], y0 = h * i / n, y1 = h * (i + 1) / n;
    L(i % 2 ? [a[0], y0, a[1]] : [b[0], y0, b[1]], i % 2 ? [b[0], y1, b[1]] : [a[0], y1, a[1]], 0.38, 1);
  }
  c.forEach(p => L([p[0], h, p[1]], [0, h + 0.42, 0], 0.8, 2));
  const jib = 2.5, m = 14, w = 0.05;
  for (const q of [-w, w]) L([0, h, q], [-jib, h, q], 0.85, 2);
  L([0, h + 0.13, 0], [-jib + 0.1, h + 0.05, 0], 0.7, 2);
  for (let i = 0; i < m; i++) {
    const x0 = -jib * i / m, x1 = -jib * (i + 0.5) / m, x2 = -jib * (i + 1) / m, t = h + 0.13 - 0.08 * (i + 0.5) / m;
    for (const q of [-w, w]) { L([x0, h, q], [x1, t, 0], 0.36, 2); L([x1, t, 0], [x2, h, q], 0.36, 2); }
  }
  for (const q of [-w, w]) L([0, h, q], [0.72, h, q], 0.85, 2);
  L([0.72, h, -w], [0.72, h, w], 0.8, 2);
  L([0, h + 0.42, 0], [-jib * 0.62, h + 0.1, 0], 0.5, 2); L([0, h + 0.42, 0], [0.7, h, 0], 0.5, 2);
  for (const q of [-w, w]) { L([0.5, h, q], [0.5, h - 0.2, q], 0.8, 2); L([0.7, h, q], [0.7, h - 0.2, q], 0.8, 2); L([0.5, h - 0.2, q], [0.7, h - 0.2, q], 0.8, 2); }
  const tx = -1.55, ly = h - 0.62; // lano s bremenom
  L([tx, h, 0], [tx, ly, 0], 0.6, 2);
  for (const q of [-0.09, 0.09]) { L([tx, ly, 0], [tx - 0.2, ly - 0.12, q], 0.5, 2); L([tx, ly, 0], [tx + 0.2, ly - 0.12, q], 0.5, 2); L([tx - 0.2, ly - 0.12, q], [tx + 0.2, ly - 0.12, q], 1, 2); }
  for (const p of [-0.2, 0.2]) L([tx + p, ly - 0.12, -0.09], [tx + p, ly - 0.12, 0.09], 1, 2);
  return e;
}

/* ---------- shadery ---------- */
// spoločná projekcia; vracia (ndc.xy, hĺbka lineárna v obraze, vzdialenosť)
const PROJ = `
precision highp float;
uniform float uAng, uTilt, uAspect, uFocal, uDist, uAlpha, uFadeX; uniform vec2 uOff;
vec4 proj(vec3 p){
  float c = cos(uAng), s = sin(uAng);
  p = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z);
  float ct = cos(uTilt), st = sin(uTilt);
  p = vec3(p.x, ct*p.y - st*p.z, st*p.y + ct*p.z);
  float d = max(uDist - p.z, .6);
  return vec4(p.x*uFocal/d/uAspect + uOff.x, p.y*uFocal/d + uOff.y, 1.5556 - 7.7778/d, d);
}
float fadeX(float x){ return smoothstep(uFadeX-.4, uFadeX+.12, x); }`;

/* častice */
const VS = `${PROJ}
attribute vec4 aFrom; attribute vec4 aTo; attribute vec3 aRnd;
uniform float uMix, uTime, uPx, uDpr, uBuild, uScatter;
uniform float uH, uCY, uS, uHFrom, uCYFrom, uSFrom, uGlow, uClean;
uniform vec2 uMouse;
varying float vA; varying float vHot;
void main(){
  float m = smoothstep(aRnd.x*.38, .62+aRnd.x*.38, uMix);
  vec3 pf = vec3(aFrom.x, aFrom.y-uCYFrom, aFrom.z)*uSFrom;
  vec3 pt = vec3(aTo.x,   aTo.y-uCY,     aTo.z)*uS;
  vec3 p = mix(pf, pt, m);
  float w = mix(mod(aFrom.w, 2.), mod(aTo.w, 2.), m);
  float hh = mix(uHFrom, uH, m), yAbs = mix(aFrom.y, aTo.y, m);
  float fly = sin(m*3.14159);
  p += (aRnd-.5) * fly * 1.6;
  p += (aRnd-.5) * uScatter * 3.0;
  p += vec3(sin(uTime*.6+aRnd.y*40.), cos(uTime*.5+aRnd.z*40.), sin(uTime*.4+aRnd.x*40.)) * mix(.012, .003, uClean);

  // stavba: častice čakajú vo vzduchu nad rezom a klesajú na svoje miesto
  float building = step(uBuild, 1.02);
  float above = yAbs - uBuild*hh, band = .55*hh;
  float q = clamp(above/band, 0., 1.);
  p += building * vec3((aRnd.x-.5)*1.5, .15 + aRnd.y*.95, (aRnd.z-.5)*1.5) * uS * q*q * 1.25;
  float edge = building * (1.-smoothstep(0., .05*hh, abs(above)));
  float air = building * step(0., above) * (1.-q) * (.35+.65*aRnd.y);

  vec4 c = proj(p); float d = c.w;
  gl_Position = vec4(c.xyz, 1.);
  vec2 dm = (c.xy-uMouse) * vec2(uAspect,1.);
  float near = exp(-dot(dm,dm)*16.0);
  float size = uPx * uDpr * (uFocal/d) * (.7 + aRnd.z*.8) * (1. + near*.8 + w*.5 + edge*1.2);
  size *= mix(1.0, 4.4, uGlow);
  gl_PointSize = clamp(size, 1.0, mix(5.0, 24.0, uGlow));
  vHot = clamp(w*.7 + edge + near*.5, 0., 1.);
  float loose = max(1.-uClean, fly);                      // v pokoji častice skoro nevidno
  float a = mix(loose*(.7+aRnd.y*.3) + near*w*loose, air*.75 + edge*.9 + loose*.5, building);
  a *= uAlpha * smoothstep(1.6, 3.4, d) * fadeX(c.x) * mix(1.0, .09, uGlow);
  vA = a;
}`;
const FS = `
precision mediump float;
varying float vA; varying float vHot;
void main(){
  float r = length(gl_PointCoord-.5);
  if (r>.5) discard;
  float a = clamp(pow(1.-r*2., .8) * vA * 1.9, 0., 1.);
  gl_FragColor = vec4(mix(vec3(.16,.54,1.0), vec3(.55,.93,1.0), vHot) * a, 0.);
}`;

/* hrany: štvoruholník v obraze, ostré jadro + mäkká žiara */
const LVS = `${PROJ}
attribute vec3 aA; attribute vec3 aB; attribute vec4 aC;   // aC: koniec, strana, jas, skupina+náhoda
uniform float uCY, uS, uH, uMir, uJib, uW, uDraw; uniform vec2 uRes; uniform vec3 uPiv;
varying float vD, vT, vY, vK, vLoc, vF;
vec3 w3(vec3 p, float g){
  if (g > 1.5) { vec2 q = p.xz - uPiv.xz; float c = cos(uJib), s = sin(uJib); p.xz = uPiv.xz + vec2(c*q.x + s*q.y, -s*q.x + c*q.y); }
  return (vec3(p.x, p.y*uMir, p.z) - vec3(0., uCY, 0.)) * uS;
}
void main(){
  float g = floor(aC.w), rnd = fract(aC.w);
  vec4 a = proj(w3(aA, g)), b = proj(w3(aB, g));
  vec2 dir = (b.xy-a.xy)*uRes; float l = max(length(dir), .001); dir /= l;
  vec4 c = mix(a, b, aC.x);
  vec2 px = vec2(-dir.y, dir.x)*aC.y*uW + dir*(aC.x*2.-1.)*.6;
  gl_Position = vec4(c.xy + px/uRes, c.z - .0045, 1.);
  vD = aC.y*uW; vT = aC.x; vY = mix(aA.y, aB.y, aC.x);
  float depth = clamp((uDist + 1.4 - c.w)/2.8, 0., 1.);     // bližšie hrany svietia viac
  vK = aC.z * mix(.5, 1.12, depth) * fadeX(c.x) * uAlpha;
  float ym = min(aA.y, aB.y)/uH;
  vLoc = clamp((uDraw*1.75 - ym*.8 - rnd*.3)/.65, 0., 1.);
  vF = g;
}`;
const LFS = `
precision highp float;
uniform float uBuild, uH, uCore, uPower, uGlowK;
varying float vD, vT, vY, vK, vLoc, vF;
void main(){
  if (vT > vLoc || vLoc <= 0.) discard;
  float lvl = uBuild*uH, on = step(uBuild, 1.02) * step(vF, .5);
  if (on > .5 && vY > lvl) discard;
  float hot = on * (1.-smoothstep(0., .11*uH, lvl-vY));
  hot = max(hot, (1.-step(.999, vLoc)) * smoothstep(vLoc-.25, vLoc, vT));
  float d = abs(vD);
  float core = 1.-smoothstep(uCore-.55, uCore+.65, d);
  float glow = exp(-d*.34/max(uCore,.6)) * uGlowK;
  vec3 col = mix(vec3(.17,.56,.98), vec3(.62,.93,1.), clamp(vK*.75 + hot, 0., 1.));
  float a = (core*(.78+hot*.6) + glow*(1.+hot*2.2)) * vK * uPower;
  gl_FragColor = vec4(col*a, 0.);
}`;

/* hmota a okná */
const SVS = `${PROJ}
attribute vec3 aP; attribute vec4 aN;                       // aN.w: 0 stena, 1–2 okno s náhodou
uniform float uCY, uS;
varying float vY, vL, vWin, vF;
void main(){
  vec4 c = proj((aP - vec3(0., uCY, 0.))*uS);
  gl_Position = vec4(c.xyz - vec3(0., 0., aN.w > .5 ? .0015 : 0.), 1.);
  float cs = cos(uAng), s = sin(uAng);
  vec3 n = vec3(cs*aN.x + s*aN.z, aN.y, -s*aN.x + cs*aN.z);
  vL = clamp(dot(n, normalize(vec3(-.55,.62,.56))), 0., 1.);
  vY = aP.y; vWin = aN.w; vF = fadeX(c.x);
}`;
const SFS = `
precision highp float;
uniform float uBuild, uH, uAlpha, uSolid, uLit, uTime;
varying float vY, vL, vWin, vF;
void main(){
  if (uBuild <= 1.02 && vY > uBuild*uH) discard;
  float a = uSolid*uAlpha*vF;
  if (vWin > .5) {
    float r = vWin - 1.;
    float on = smoothstep(r, r+.08, uLit*.8);
    vec3 glass = mix(vec3(.02,.20,.36), vec3(.05,.36,.58), vL) * .62;
    vec3 warm = mix(vec3(.95,.55,.24), vec3(1.,.78,.50), fract(r*7.3)) * (.38+.5*fract(r*13.7)) * (.8+.35*vL);
    gl_FragColor = vec4(mix(glass, warm, on)*a, a*.9);
  } else {
    vec3 col = mix(vec3(.010,.026,.046), vec3(.030,.098,.158), vL);
    col += vec3(.0,.02,.035)*(vY/uH);
    gl_FragColor = vec4(col*a, a*.93);
  }
}`;

/* podlaha */
const GVS = `${PROJ}
attribute vec3 aP;
uniform float uGY, uGS, uDpr, uRing;
varying float vA;
void main(){
  float r = length(aP.xz);
  vec4 c = proj(vec3(aP.x*uGS, uGY, aP.z*uGS));
  gl_Position = vec4(c.xyz, 1.); gl_PointSize = 2.2*uDpr;
  float ring = exp(-pow((r-uRing)*2.2, 2.))*1.6;
  vA = uAlpha * (1.-smoothstep(1.4, 5.2, r)) * (smoothstep(r-.4, r+.4, uRing) + ring) * smoothstep(1.6, 3.4, c.w) * fadeX(c.x);
}`;
const GFS = `
precision mediump float;
varying float vA; uniform float uDot;
void main(){
  if (uDot > .5 && length(gl_PointCoord-.5) > .5) discard;
  float a = clamp(vA*(uDot > .5 ? .85 : .34), 0., 1.);
  gl_FragColor = vec4(vec3(.2,.58,1.)*a, 0.);
}`;

export function createScene(canvas, opts = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, depth: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const N = opts.count || 14000;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; } return s; };
  // program so všetkými uniformami a atribútmi podľa mena
  const mk = (v, f) => {
    const a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f);
    if (!a || !b) return null;
    const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
    const u = {}, at = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(p, i).name; u[x] = gl.getUniformLocation(p, x); }
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i < n; i++) { const x = gl.getActiveAttrib(p, i).name; at[x] = gl.getAttribLocation(p, x); }
    return { p, u, at };
  };
  const pts = mk(VS, FS), lin = mk(LVS, LFS), sol = mk(SVS, SFS), grd = mk(GVS, GFS);
  if (!pts || !lin || !sol || !grd) return null;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // alfa 0 = svetlo sa pripočíta
  gl.depthFunc(gl.LEQUAL);

  const buf = (data, target = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
  const use = P => { gl.useProgram(P.p); for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); };
  const attr = (loc, b, size, stride = 0, off = 0) => { if (loc === undefined) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off); };
  const f1 = (P, o) => { for (const k in o) if (P.u[k]) gl.uniform1f(P.u[k], o[k]); };

  /* podlaha */
  const EXT = 5, STEP = 0.5, lines = [], dots = [];
  for (let a = -EXT; a <= EXT + 1e-6; a += STEP) {
    for (let b = -EXT; b < EXT - 1e-6; b += STEP) lines.push(b, 0, a, b + STEP, 0, a, a, 0, b, a, 0, b + STEP);
    for (let b = -EXT; b <= EXT + 1e-6; b += STEP) dots.push(a, 0, b);
  }
  const bLines = buf(new Float32Array(lines)), bDots = buf(new Float32Array(dots));

  /* geometria tvarov na GPU */
  const lineBuf = edges => {
    const v = new Float32Array(edges.length * 4 * 10), ix = new Uint16Array(edges.length * 6); let o = 0; const R = rng(5);
    edges.forEach((e, i) => {
      const r = R() * 0.98;
      [[0, -1], [0, 1], [1, -1], [1, 1]].forEach(([t, s]) => { v.set([...e.a, ...e.b, t, s, e.k, e.g + r], o); o += 10; });
      const q = i * 4; ix.set([q, q + 1, q + 2, q + 2, q + 1, q + 3], i * 6);
    });
    return { v: buf(v), i: buf(ix, gl.ELEMENT_ARRAY_BUFFER), n: ix.length };
  };
  const shapes = {};
  const getShape = n => {
    if (shapes[n]) return shapes[n];
    const s = makeShape(n, N), R = rng(17), f = [];
    const quad = (q, nn, w) => [0, 1, 2, 0, 2, 3].forEach(i => f.push(...q[i], ...nn, w));
    s.solids.forEach(q => quad(q, q[4], 0)); s.wins.forEach(([q, nn]) => quad(q, nn, 1.01 + R() * 0.98));
    s.L = lineBuf(s.edges); s.F = { v: buf(new Float32Array(f)), n: f.length / 7 }; s.P = buf(s.data);
    s.edges = s.solids = s.wins = s.data = null;
    return (shapes[n] = s);
  };
  let crane = null;
  const rnd = new Float32Array(N * 3), RR = rng(99);
  for (let i = 0; i < rnd.length; i++) rnd[i] = RR();
  const bRnd = buf(rnd);

  let cur = opts.shape || 'byt', from = getShape(cur), to = from;
  const TILT0 = 0.68; // pohľad zvrchu navyše k tomu, čo posiela main.js
  // tg = cieľ z main.js, st = tlmená hodnota, takže pohyb je hladký aj pri skokovom kolieskovaní
  const st = { ang: 0, tilt: -0.2, offX: 0, offY: 0, focal: 2.8, build: 2, scatter: 0, alpha: 1, fadeX: -2, clean: 1, lit: 0, crane: 0, jib: 0, sway: 0 };
  const tg = { ...st }, PX = 1.9, DIST = 7.5;
  let mix = 1, mixStart = 0, morphing = false, draw = opts.still ? 1 : 0, first = true;
  let dpr = 1, W = 1, Hh = 1, running = false, raf = 0, t0 = performance.now(), last = t0, slow = 0, cap = opts.maxDpr || 1.75;
  let spin = 0, spinV = 0, held = false;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
  const cam = {};

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, cap);
    W = canvas.clientWidth || 1; Hh = canvas.clientHeight || 1;
    const w = Math.round(W * dpr), h = Math.round(Hh * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
  }
  function setShape(name, instant) {
    if (name === cur) return;
    from = morphing ? to : getShape(cur); to = getShape(name); cur = name;
    if (opts.still) instant = true;
    mixStart = performance.now(); mix = instant ? 1 : 0; morphing = !instant;
    if (instant) from = to;
  }

  function frame(now) {
    raf = running ? requestAnimationFrame(frame) : 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    const t = opts.still ? 0 : (now - t0) / 1000;
    // slabšie zariadenie: po sérii pomalých snímok uberie rozlíšenie
    if (dt > 0.034) { if (++slow > 40 && cap > 1) { cap = Math.max(1, cap - 0.4); slow = 0; resize(); } } else if (slow) slow -= 0.5;

    const kd = first || opts.still ? 1 : 1 - Math.exp(-dt * 8);
    for (const k in tg) st[k] += (tg[k] - st[k]) * (k === 'fadeX' ? 1 : kd);
    first = false;
    if (morphing) { mix = Math.min(1, (now - mixStart) / 1500); if (mix >= 1) { morphing = false; from = to; } }
    draw = Math.min(1, draw + dt / 2.1);
    const km = 1 - Math.exp(-dt * 6);
    mouse.x += (mouse.tx - mouse.x) * km; mouse.y += (mouse.ty - mouse.y) * km; mouse.on += (mouse.ton - mouse.on) * km;
    if (!held) { spin += spinV * dt; spinV *= Math.exp(-dt * 2.6); spin *= Math.exp(-dt * 0.35); }

    const asp = W / Hh, k = Math.min(1, Math.max(asp / 1.8, 0.33));
    const m = mix * mix * (3 - 2 * mix), S = from.S * (1 - m) + to.S * m;
    const common = {
      uAng: st.ang + spin + mouse.x * mouse.on * 0.22 + Math.sin(t * 0.32) * 0.11 * st.sway,
      uTilt: st.tilt + TILT0 - mouse.y * mouse.on * 0.07, uAspect: asp, uFocal: st.focal * k * (DIST / 4), uDist: DIST,
      uAlpha: st.alpha, uFadeX: st.fadeX, uTime: t, uDpr: dpr, uBuild: st.build,
    };
    Object.assign(cam, common, { S: to.S, CY: to.CY, offX: st.offX, offY: st.offY });
    const begin = P => { use(P); f1(P, common); gl.uniform2f(P.u.uOff, st.offX, st.offY); };

    gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);

    // 1) podlaha, pri štarte sa rozbehne od stredu
    begin(grd);
    f1(grd, { uGY: -from.CY * from.S * (1 - m) - to.CY * to.S * m, uGS: S, uRing: draw * 9, uDot: 0 });
    attr(grd.at.aP, bLines, 3); gl.drawArrays(gl.LINES, 0, lines.length / 3);
    f1(grd, { uDot: 1 }); attr(grd.at.aP, bDots, 3); gl.drawArrays(gl.POINTS, 0, dots.length / 3);

    // tvar, ktorý sa práve kreslí: pri zmene sa starý stiahne a nový dokreslí
    const sh2 = mix < 0.5 ? from : to;
    const dr = morphing ? (mix < 0.5 ? Math.max(0, 1 - mix / 0.3) : Math.max(0, (mix - 0.55) / 0.45)) : draw;
    const crisp = st.clean * st.clean;
    const setLines = (L, mir, o) => {
      attr(lin.at.aA, L.v, 3, 40, 0); attr(lin.at.aB, L.v, 3, 40, 12); attr(lin.at.aC, L.v, 4, 40, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.i); f1(lin, { uMir: mir, ...o }); gl.drawElements(gl.TRIANGLES, L.n, gl.UNSIGNED_SHORT, 0);
    };
    const lines0 = () => {
      begin(lin);
      gl.uniform2f(lin.u.uRes, W * dpr / 2, Hh * dpr / 2); gl.uniform3f(lin.u.uPiv, CRANE.x, 0, CRANE.z);
      f1(lin, { uCY: sh2.CY, uS: sh2.S, uH: sh2.H, uCore: 0.62 * dpr, uW: 11 * dpr, uDraw: dr, uJib: st.jib + Math.sin(t * 0.4) * 0.05, uGlowK: 0.26 });
    };

    if (crisp * dr > 0.01) {
      // 2) odraz v podlahe
      lines0(); setLines(sh2.L, -1, { uPower: 0.1 * crisp });
      // 3) hmota budovy zakryje podlahu aj zadné hrany
      const solid = crisp * Math.min(1, Math.max(0, (dr - 0.35) / 0.5));
      if (solid > 0.02) {
        gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
        begin(sol); f1(sol, { uCY: sh2.CY, uS: sh2.S, uH: sh2.H, uSolid: solid, uLit: st.lit });
        attr(sol.at.aP, sh2.F.v, 3, 28, 0); attr(sol.at.aN, sh2.F.v, 4, 28, 12); gl.drawArrays(gl.TRIANGLES, 0, sh2.F.n);
        gl.depthMask(false);
      }
      // 4) hrany: viditeľné naplno, skryté len tušené
      lines0(); setLines(sh2.L, 1, { uPower: 1.05 * crisp });
      if (solid > 0.02) {
        gl.depthFunc(gl.GREATER); f1(lin, { uGlowK: 0.03 }); setLines(sh2.L, 1, { uPower: 0.085 * crisp }); gl.depthFunc(gl.LEQUAL);
      }
      // 5) žeriav
      if (st.crane > 0.01 && cur === 'byt') {
        crane = crane || lineBuf(makeCrane());
        f1(lin, { uGlowK: 0.12, uDraw: st.crane }); setLines(crane, 1, { uPower: 0.62 * crisp });
      }
      gl.disable(gl.DEPTH_TEST);
    }

    // 6) častice
    if (st.clean < 0.995 || morphing || st.build <= 1.02 || mouse.on > 0.05) {
      begin(pts);
      attr(pts.at.aFrom, from.P, 4); attr(pts.at.aTo, to.P, 4); attr(pts.at.aRnd, bRnd, 3);
      f1(pts, { uMix: morphing ? mix : 1, uPx: PX * (W < 700 ? 0.85 : 1), uScatter: st.scatter, uClean: st.clean, uH: to.H, uCY: to.CY, uS: to.S, uHFrom: from.H, uCYFrom: from.CY, uSFrom: from.S, uGlow: 1 });
      if (mouse.on > 0.05) gl.uniform2f(pts.u.uMouse, mouse.x, mouse.y); else gl.uniform2f(pts.u.uMouse, 9, 9);
      gl.drawArrays(gl.POINTS, 0, N); f1(pts, { uGlow: 0 }); gl.drawArrays(gl.POINTS, 0, N);
    }
    opts.onFrame && opts.onFrame(st);
  }

  resize();
  return {
    set(o, instant) { Object.assign(tg, o); if (instant) Object.assign(st, o); },
    setShape,
    // bod modelu → pixely na obrazovke (pre popisy v HTML)
    project(x, y, z) {
      let X = x * cam.S, Y = (y - cam.CY) * cam.S, Z = z * cam.S;
      const c = Math.cos(cam.uAng), s = Math.sin(cam.uAng), x1 = c * X + s * Z, z1 = -s * X + c * Z;
      const ct = Math.cos(cam.uTilt), sn = Math.sin(cam.uTilt), y1 = ct * Y - sn * z1, z2 = sn * Y + ct * z1, d = cam.uDist - z2;
      return [((x1 * cam.uFocal / d / cam.uAspect + cam.offX) + 1) / 2 * W, (1 - (y1 * cam.uFocal / d + cam.offY)) / 2 * Hh];
    },
    pointer(nx, ny) { mouse.tx = nx; mouse.ty = ny; mouse.ton = 1; },
    leave() { mouse.ton = 0; },
    grab() { held = true; spinV = 0; },
    drag(dx, dt) { spin += dx; spinV = spinV * 0.6 + (dx / Math.max(dt, 0.008)) * 0.4; },
    drop() { held = false; },
    resize,
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    get running() { return running; },
    get shape() { return cur; },
  };
}
