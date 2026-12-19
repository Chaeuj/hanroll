'use strict';
// 예시 출력물을 층층이 쌓은 3D 모형으로 만들어 그림으로 바꾼다. 외부 라이브러리는 쓰지 않는다.
const Models = (() => {
  const TAU = Math.PI * 2;
  /* 모형 만들기: 삼각형 목록 [p, q, r, 밝기] */
  function build(fn) {
    const tris = [];
    const tri = (a, b, c, k) => tris.push([a, b, c, k]);
    const quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
    const m = {
      // 높이 z0~z1을 L층으로 쌓는다. f(t, 각도) => [x, y, (z)]
      stack(z0, z1, L, n, f, { k = 1, cap = k, flip = false } = {}) {
        const ring = i => Array.from({ length: n }, (_, j) => { const p = f(i / L, j / n * TAU); return [p[0], p[1], p[2] ?? z0 + (z1 - z0) * i / L]; });
        let lo = ring(0);
        if (!flip) { const c = [0, 1, 2].map(a => lo.reduce((s, p) => s + p[a], 0) / n); for (let j = 0; j < n; j++) tri(c, lo[(j + 1) % n], lo[j], k); }
        for (let i = 1; i <= L; i++) {
          const hi = ring(i);
          for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; flip ? quad(lo[j2], lo[j], hi[j], hi[j2], k) : quad(lo[j], lo[j2], hi[j2], hi[j], k); }
          lo = hi;
        }
        if (cap !== null) { const c = [0, 1, 2].map(a => lo.reduce((s, p) => s + p[a], 0) / n); for (let j = 0; j < n; j++) tri(c, lo[j], lo[(j + 1) % n], cap); }
      },
      turn(z0, z1, r, o = {}) { const { x = 0, y = 0, n = 56, L = 40 } = o; m.stack(z0, z1, L, n, (t, a) => { const R = r(t, a); return [x + R * Math.cos(a), y + R * Math.sin(a)]; }, o); },
      ball(x, y, z, rx, ry, rz, o = {}) { const { n = 36, L = 24 } = o; m.stack(0, 0, L, n, (t, a) => { const u = t * Math.PI, s = Math.sin(u); return [x + rx * s * Math.cos(a), y + ry * s * Math.sin(a), Math.max(0, z - rz * Math.cos(u))]; }, { ...o, cap: null }); },
      // 모서리가 둥근 상자. shift로 위로 갈수록 기울일 수 있다.
      box(x, y, hx, hy, z0, z1, o = {}) { const p = v => Math.sign(v) * Math.pow(Math.abs(v), .18); m.stack(z0, z1, o.L || 14, 40, (t, a) => [x + hx * p(Math.cos(a)), y + hy * p(Math.sin(a)) + (o.shift || 0) * t], o); },
      annulus(z, n, outer, inner, k = 1) { for (let j = 0; j < n; j++) { const a = j / n * TAU, b = (j + 1) / n * TAU, P = (r, t) => [r(t) * Math.cos(t), r(t) * Math.sin(t), z]; quad(P(inner, a), P(outer, a), P(outer, b), P(inner, b), k); } }
    };
    fn(m); return tris;
  }
  const DARK = { k: .22, n: 20, L: 12 };
  const SHAPES = {
    // 눕혀 놓은 필라멘트 롤. 밝기가 음수면 필라멘트 색 대신 어두운 스풀 색을 쓴다.
    spool: m => {
      m.turn(0, .09, () => 1, { k: -1, n: 80, L: 3 }); m.turn(.09, .7, t => .86 + .014 * Math.cos(t * 100), { n: 80, L: 96, cap: null });
      m.turn(.7, .79, () => 1, { k: -1, n: 80, L: 3, cap: null }); m.annulus(.79, 80, () => 1, () => .3, -1); m.turn(.1, .79, () => .3, { k: -.55, n: 48, L: 4, cap: null, flip: true });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.turn(.785, .796, () => .15, { x: .64 * Math.cos(a), y: .64 * Math.sin(a), n: 28, L: 2, k: .8 }); }
    },
    vase: m => m.turn(0, 1.95, (t, a) => (.34 + .4 * Math.sin(.3 + t * 2.75)) * (1 + .055 * Math.cos(12 * a + 5 * t)), { n: 144, L: 60, cap: .2 }),
    lamp: m => m.turn(0, 2.1, (t, a) => .52 * (1 + .2 * Math.cos(4 * a + 4.5 * t)) * (1 - .25 * Math.sin(t * Math.PI)), { n: 120, L: 70 }),
    boat: m => {
      m.stack(0, 0, 24, 80, (t, a) => { const c = Math.cos(a), s = Math.sin(a), g = .7 + .3 * Math.sqrt(t); return [(c > 0 ? 1.2 : .95) * c * g, .5 * s * (c > 0 ? Math.pow(Math.abs(s), .55) : 1) * g, t * (.58 + (c > 0 ? .26 * c * c : 0))]; });
      m.box(-.28, 0, .4, .3, .55, 1.25); m.box(-.28, 0, .5, .38, 1.25, 1.36); m.turn(1.36, 1.74, () => .13, { x: -.4, n: 32, cap: .2 });
      m.box(.12, 0, .012, .19, .86, 1.12, DARK); m.box(-.28, -.3, .2, .012, .86, 1.12, DARK); m.box(-.28, .3, .2, .012, .86, 1.12, DARK);
    },
    gear: m => {
      const N = 420, o = a => .95 + .13 * Math.max(-1, Math.min(1, Math.cos(a * 16) * 2.4)), h = () => .24, hub = () => .44;
      m.stack(0, .4, 14, N, (t, a) => [o(a) * Math.cos(a), o(a) * Math.sin(a)], { cap: null }); m.annulus(.4, N, o, hub);
      m.turn(.4, .72, hub, { cap: null }); m.annulus(.72, 80, hub, h); m.turn(0, .72, h, { cap: null, flip: true, k: .6 });
    },
    cat: m => {
      m.ball(0, .1, .62, .56, .52, .74, { n: 64, L: 40 }); m.ball(0, -.16, 1.42, .5, .46, .43, { n: 64, L: 36 });
      [-1, 1].forEach(s => { m.turn(1.66, 2.16, t => .2 * (1 - t), { x: s * .29, y: -.12, n: 32 }); m.ball(s * .18, -.6, 1.49, .055, .04, .085, DARK); m.ball(s * .24, -.42, .12, .19, .25, .14); });
      m.ball(0, -.63, 1.35, .045, .04, .03, DARK);
      for (let i = 0; i < 22; i++) { const t = i / 21; m.ball(.45 + .4 * Math.sin(t * 2.6), .4 - .35 * t, .12 + t * .75, .12 - .03 * t, .12 - .03 * t, .12 - .03 * t, { n: 16, L: 10 }); }
    },
    octopus: m => {
      m.ball(0, 0, 1.12, .62, .6, .66, { n: 72, L: 40 }); [-1, 1].forEach(s => m.ball(s * .22, -.55, 1.12, .075, .05, .1, DARK));
      for (let k = 0; k < 8; k++) m.stack(0, 0, 44, 22, (t, u) => { const a = k / 8 * TAU + .2 + .5 * Math.sin(t * 3), d = .2 + .95 * t, r = (.22 - .12 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .9) / .1) ** 2)), w = r * Math.cos(u); return [d * Math.cos(a) - w * Math.sin(a), d * Math.sin(a) + w * Math.cos(a), .62 * (1 - t) ** 2 + .22 - .12 * t + r * Math.sin(u)]; });
    },
    rocket: m => {
      m.turn(.34, 2.25, t => .4 * Math.pow(Math.max(0, Math.sin(Math.PI * (.17 + .83 * t))), .7)); m.turn(.12, .36, t => .27 - .06 * t);
      for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .5, c = Math.cos(a), s = Math.sin(a); m.stack(0, 1, 20, 32, (t, u) => { const R = .2 + (.2 + .42 * (1 - t) ** 1.3) * (1 + Math.cos(u)) / 1.6, w = .05 * Math.sign(Math.sin(u) || 1) * Math.pow(Math.abs(Math.sin(u)), .3); return [R * c - w * s, R * s + w * c]; }); }
      m.ball(.12, -.36, 1.5, .13, .07, .13, DARK);
    },
    stand: m => { m.box(0, 0, .62, .78, 0, .15); m.box(0, .1, .46, .075, .1, 1.75, { L: 40, shift: .55 }); m.box(0, -.58, .62, .07, .15, .42); m.box(0, .5, .12, .2, .1, .85, { shift: .05 }); },
    tower: m => {
      m.turn(0, 1.55, t => .62 - .08 * t); m.turn(1.5, 1.72, t => .56 + .16 * Math.min(1, t * 1.6));
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; m.turn(1.72, 1.95, () => .115, { x: .6 * Math.cos(a), y: .6 * Math.sin(a), n: 4, L: 8 }); }
      m.ball(0, -.6, .22, .17, .06, .36, DARK); m.ball(.3, -.48, 1.05, .07, .06, .15, DARK); m.ball(-.3, -.48, 1.05, .07, .06, .15, DARK);
    },
    planter: m => { m.turn(0, 1, (t) => .5 + .25 * t, { n: 8, L: 30, cap: .3 }); m.turn(.95, 2, (t, a) => .42 * Math.pow(Math.max(0, Math.sin(Math.PI * (.22 + .78 * t))), .6) * (1 + .09 * Math.cos(11 * a)), { n: 132 }); m.ball(.0, -.03, 2.02, .13, .13, .1); }
  };

  const meshes = {};
  function mesh(shape, fail) {
    if (shape.tris) return shape; // 만들기에서 넘긴 모형
    const key = shape + '|' + (fail || ''); if (meshes[key]) return meshes[key];
    let tris = build(SHAPES[shape] || SHAPES.vase);
    const bend = p => fail === '바닥 들뜸' || fail === '모서리 휘어짐' ? [p[0], p[1], p[2] + .28 * Math.max(0, p[0]) ** 2] : fail === '거미줄' || !fail ? p : [p[0] + (p[2] > .9 ? .2 : 0), p[1], p[2]];
    tris = tris.map(([a, b, c, k]) => [bend(a), bend(b), bend(c), k]);
    let R = 0, H = 0; tris.forEach(t => t.slice(0, 3).forEach(p => { R = Math.max(R, Math.hypot(p[0], p[1])); H = Math.max(H, p[2]); }));
    const prof = Array(41).fill(0); tris.forEach(t => t.slice(0, 3).forEach(p => { const i = Math.round(p[2] / H * 40); prof[i] = Math.max(prof[i], Math.hypot(p[0], p[1])); }));
    return (meshes[key] = { tris, R, H, prof });
  }

  /* 그리기: 깊이 버퍼를 쓰는 작은 렌더러 */
  // done: 0~1, 아래부터 어디까지 뽑았는지. bed: 출력판, head: 노즐 위치(각도)
  function draw(canvas, shape, hex, fail, yaw = .5, tilt = .42, { done = 1, bed = false, head = null, shadow = .75 } = {}) {
    const W = canvas.width, HH = canvas.height, { tris, R, H, prof } = mesh(shape, fail), upto = done >= 1 ? 1e9 : done * H;
    const img = new ImageData(W, HH), px = img.data, zb = new Float32Array(W * HH).fill(1e9);
    const ca = Math.cos(yaw), sa = Math.sin(yaw), ce = Math.cos(tilt), se = Math.sin(tilt);
    const B = R * 1.2, S = bed ? Math.min(W * .97 / (2.83 * B), HH * .8 / (H * ce + 2.83 * B * se)) : Math.min(W * .94 / (2 * R), HH * .92 / (H * ce + 2 * R * se)), cy = bed ? HH * .97 - 1.415 * B * se * S : HH * .5 + H * ce * S / 2;
    const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const view = p => { const x = p[0] * ca - p[1] * sa, y = p[0] * sa + p[1] * ca; return [W / 2 + x * S, cy - (p[2] * ce + y * se) * S, y * ce - p[2] * se, p[2]]; };
    for (const [a, b, c, kk] of tris) {
      if (Math.min(a[2], b[2], c[2]) > upto) continue;
      const k = Math.abs(kk), base = kk < 0 ? [62, 70, 86] : rgb;
      const A = view(a), B = view(b), C = view(c);
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-6) continue;
      const inside = area > 0; if (inside && done >= 1) continue; // 뒷면. 출력 중에는 속이 찬 단면처럼 칠한다
      const ux = B[0] - A[0], uy = A[1] - B[1], uz = (A[2] - B[2]) * S, vx = C[0] - A[0], vy = A[1] - C[1], vz = (A[2] - C[2]) * S;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const lit = Math.max(0, nx * -.46 + ny * .66 + nz * .59), rim = Math.max(0, nx * .85 + ny * .2 - nz * .1), sp = Math.pow(Math.max(0, nx * -.26 + ny * .37 + nz * .89), 26) * 46 * k;
      const shade = (.38 + .74 * lit + .2 * rim) * k, up = ny * ce + nz * se, amp = kk < 0 ? 0 : .1 * Math.sqrt(Math.max(0, 1 - up * up));
      const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(HH - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const w1 = ((x - A[0]) * (C[1] - A[1]) - (y - A[1]) * (C[0] - A[0])) / area, w2 = ((B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0])) / area, w0 = 1 - w1 - w2;
        if (w0 < -.001 || w1 < -.001 || w2 < -.001) continue;
        const d = w0 * A[2] + w1 * B[2] + w2 * C[2], i = y * W + x; if (d >= zb[i]) continue;
        const z = w0 * A[3] + w1 * B[3] + w2 * C[3]; if (z > upto) continue;
        zb[i] = d;
        if (inside) { const v = (x + y) % 12 < 5 ? .98 : .8; for (let q = 0; q < 3; q++) px[i * 4 + q] = base[q] * v; px[i * 4 + 3] = 255; continue; }
        const line = 1 - amp * .4 + amp * Math.sin(z * 150); // 층 자국
        for (let q = 0; q < 3; q++) px[i * 4 + q] = base[q] * shade * line + sp; px[i * 4 + 3] = 255;
      }
    }
    const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = HH; tmp.getContext('2d').putImageData(img, 0, 0);
    const g = canvas.getContext('2d'); g.clearRect(0, 0, W, HH);
    if (bed) {
      const L = (a, b) => { g.beginPath(); g.moveTo(...view(a).slice(0, 2)); g.lineTo(...view(b).slice(0, 2)); g.stroke(); };
      const face = dz => { g.beginPath(); [[-B, -B], [B, -B], [B, B], [-B, B]].forEach(([x, y], i) => { const p = view([x, y, dz]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); };
      g.fillStyle = '#1d2433'; for (let i = 8; i > 0; i--) face(-i * .008 * B); g.fillStyle = '#fffaf0'; face(0);
      g.strokeStyle = 'rgba(29,36,51,.14)'; g.lineWidth = W / 640; for (let i = -4; i <= 4; i++) { const v = i / 5 * B; L([v, -B, 0], [v, B, 0]); L([-B, v, 0], [B, v, 0]); }
    }
    g.save(); g.translate(W / 2, cy); g.scale(1, se + .08); const sh = g.createRadialGradient(0, 0, 0, 0, 0, R * S * 1.15); sh.addColorStop(0, `rgba(0,0,0,${shadow})`); sh.addColorStop(.7, `rgba(0,0,0,${shadow * .6})`); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, R * S * 1.15, 0, TAU); g.fill(); g.restore();
    g.drawImage(tmp, 0, 0);
    if (head !== null && done < 1) {
      const r = prof[Math.min(40, Math.round(done * 40))] * .8, p = view([r * Math.cos(head), r * Math.sin(head), done * H]), u = W / 100, x = p[0], y = p[1];
      const poly = (c, ...q) => { g.fillStyle = c; g.beginPath(); q.forEach(([a, b], i) => i ? g.lineTo(x + a * u, y + b * u) : g.moveTo(x + a * u, y + b * u)); g.closePath(); g.fill(); };
      g.strokeStyle = hex; g.lineWidth = u * 1.3; g.beginPath(); g.moveTo(x, y - 20 * u); g.lineTo(x, 0); g.stroke();
      poly('#b98a2f', [-.7, 0], [.7, 0], [2.6, -3.4], [-2.6, -3.4]); poly('#1d2433', [-5, -3.4], [5, -3.4], [5, -8.5], [-5, -8.5]);
      for (let i = 0; i < 5; i++) poly(i % 2 ? '#8e98a6' : '#566072', [-4, -8.5 - i * 2.4], [4, -8.5 - i * 2.4], [4, -10.4 - i * 2.4], [-4, -10.4 - i * 2.4]);
    }
    if (fail === '거미줄') { g.strokeStyle = hex; g.globalAlpha = .75; g.lineWidth = W / 420; for (let i = 0; i < 16; i++) { const y = HH * (.3 + (i * 37 % 50) / 100), x = W * (.3 + (i * 23 % 17) / 100); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(W / 2, y + HH * .06, W - x + i, y + (i % 5 - 2) * 8); g.stroke(); } g.globalAlpha = 1; }
  }
  const cache = {};
  function url(shape, hex, fail, light) {
    const key = [shape.key || shape, hex, fail, light].join('|'); if (cache[key]) return cache[key];
    const big = document.createElement('canvas'); big.width = 800; big.height = 680; draw(big, shape, hex, fail, .5, .42, light ? { shadow: .28 } : {});
    const c = document.createElement('canvas'); c.width = 400; c.height = 340; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, 400, 340);
    return (cache[key] = c.toDataURL('image/png'));
  }
  return { draw, url, names: Object.keys(SHAPES) };
})();
