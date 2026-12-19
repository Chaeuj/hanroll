'use strict';
// 치수를 바꿔 만드는 모형. 단위는 mm이고, 틈 없이 닫힌 삼각형 망을 만들어 STL로 내보낸다.
const Maker = (() => {
  const TAU = Math.PI * 2, rad = d => d * Math.PI / 180;

  /* 망 만들기 */
  // 닫힌 단면 [[반지름, 높이], ...]을 축 둘레로 돌린다. turn(z)는 높이에 따른 비틀림(라디안)
  function lathe(loop, n, turn = () => 0) {
    const t = [], rings = loop.map(([r, z]) => Array.from({ length: n }, (_, j) => { const a = j / n * TAU + turn(z); return r ? [r * Math.cos(a), r * Math.sin(a), z] : [0, 0, z]; }));
    loop.forEach((p, i) => {
      const k = (i + 1) % loop.length, q = loop[k], A = rings[i], B = rings[k];
      for (let j = 0; j < n; j++) { const m = (j + 1) % n; if (p[0]) t.push([A[j], A[m], q[0] ? B[m] : B[j]]); if (q[0]) t.push([A[j], B[m], B[j]]); }
    });
    return t;
  }
  // 오목한 다각형을 삼각형으로 나눈다(귀 자르기). 점은 반시계 방향
  function ears(P) {
    const id = P.map((_, i) => i), out = [], cr = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
    while (id.length > 3) {
      const i = id.findIndex((b, i) => {
        const a = id[(i + id.length - 1) % id.length], c = id[(i + 1) % id.length];
        return cr(a, b, c) > 1e-9 && !id.some(p => p !== a && p !== b && p !== c && cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0);
      });
      if (i < 0) break;
      out.push([id[(i + id.length - 1) % id.length], id[i], id[(i + 1) % id.length]]); id.splice(i, 1);
    }
    out.push([...id]); return out;
  }
  // 옆모습 [[앞뒤, 높이], ...]을 폭 w만큼 밀어낸다
  function extrude(P, w) {
    const t = [], L = P.map(([y, z]) => [-w / 2, y, z]), R = P.map(([y, z]) => [w / 2, y, z]);
    ears(P).forEach(([a, b, c]) => { t.push([R[a], R[b], R[c]], [L[a], L[c], L[b]]); });
    P.forEach((_, i) => { const k = (i + 1) % P.length; t.push([L[i], L[k], R[k]], [L[i], R[k], R[i]]); });
    return t;
  }
  // 칸마다 높이가 다른 격자. xs, ys는 경계선, h(i, j)는 칸 높이
  function grid(xs, ys, h) {
    const t = [], nx = xs.length - 1, ny = ys.length - 1, H = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? 0 : h(i, j);
    const quad = (a, b, c, d) => t.push([a, b, c], [a, c, d]);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const [x0, x1, y0, y1, z] = [xs[i], xs[i + 1], ys[j], ys[j + 1], H(i, j)];
      quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); quad([x0, y0, 0], [x0, y1, 0], [x1, y1, 0], [x1, y0, 0]);
      const side = (o, a, b) => { if (z > o) quad([...a, o], [...b, o], [...b, z], [...a, z]); };
      side(H(i + 1, j), [x1, y0], [x1, y1]); side(H(i - 1, j), [x0, y1], [x0, y0]); side(H(i, j + 1), [x1, y1], [x0, y1]); side(H(i, j - 1), [x0, y0], [x1, y0]);
    }
    return t;
  }

  /* 모형. params: [이름, 설명, 최소, 최대, 간격, 처음 값, 단위] */
  const KINDS = {
    ring: {
      name: '스풀 어댑터', use: '스풀 구멍이 거치대 축보다 클 때 끼우는 고리입니다. 자로 잰 값을 그대로 넣으세요.',
      params: [['hole', '스풀 구멍 지름', 20, 80, .5, 55, 'mm'], ['axle', '거치대 축 지름', 6, 70, .5, 25, 'mm'], ['deep', '끼우는 깊이', 5, 40, 1, 15, 'mm'], ['gap', '끼움 여유', 0, 1, .1, .4, 'mm']],
      check: v => v.axle + v.gap * 2 + 4 > v.hole ? '축이 구멍과 너무 비슷합니다. 벽 두께가 2mm보다 얇아지니 축을 줄이거나 구멍을 키우세요.' : '',
      make: v => { const o = (v.hole - v.gap) / 2, i = (v.axle + v.gap) / 2; return lathe([[i, 0], [o + 5, 0], [o + 5, 3], [o, 3], [o, 3 + v.deep], [i, 3 + v.deep]], 96); }
    },
    stand: {
      name: '휴대폰 거치대', use: '케이스를 끼운 두께와 원하는 각도에 맞춥니다.',
      params: [['wide', '폭', 40, 160, 1, 70, 'mm'], ['slot', '기기 두께', 7, 25, .5, 12, 'mm'], ['back', '등판 길이', 60, 160, 1, 100, 'mm'], ['deg', '기울기', 55, 80, 1, 68, '°']],
      check: () => '',
      make: v => {
        const T = 5, lip = 12, s = Math.sin(rad(v.deg)), c = Math.cos(rad(v.deg)), b = T + (v.slot + 1) / s, w = T / s, h = v.back * s, x = v.back * c;
        return extrude([[0, 0], [b + w + x + 8, 0], [b + w + x + 8, T], [b + w, T], [b + w + x, T + h], [b + x, T + h], [b, T], [T, T], [T, T + lip], [0, T + lip]], v.wide);
      }
    },
    tray: {
      name: '칸막이 정리함', use: '서랍 크기에 맞추고, 칸 수를 정합니다.',
      params: [['wide', '가로', 40, 240, 1, 120, 'mm'], ['deep', '세로', 40, 240, 1, 80, 'mm'], ['high', '높이', 10, 100, 1, 30, 'mm'], ['cols', '가로 칸', 1, 6, 1, 3, '칸'], ['rows', '세로 칸', 1, 6, 1, 2, '칸'], ['wall', '벽 두께', .8, 4, .4, 1.6, 'mm']],
      check: () => '',
      make: v => {
        const cut = (size, n) => { const c = (size - v.wall * (n + 1)) / n, a = [-size / 2]; for (let i = 0; i < n; i++) { a.push(a[a.length - 1] + v.wall); a.push(a[a.length - 1] + c); } a.push(size / 2); return a; };
        return grid(cut(v.wide, v.cols), cut(v.deep, v.rows), (i, j) => i % 2 && j % 2 ? 1.6 : v.high);
      }
    },
    pot: {
      name: '화분', use: '화분 크기와 각진 정도, 비틀림을 바꿉니다. 물 빠짐 구멍을 0으로 두면 막힙니다.',
      params: [['top', '위 지름', 40, 180, 1, 100, 'mm'], ['high', '높이', 30, 180, 1, 85, 'mm'], ['sides', '옆면 수', 3, 24, 1, 8, '면'], ['twist', '비틀림', 0, 90, 5, 30, '°'], ['wall', '벽 두께', 1.2, 5, .2, 2.4, 'mm'], ['hole', '물 빠짐 구멍', 0, 20, 1, 8, 'mm']],
      check: () => '',
      make: v => {
        const N = 30, F = 3, w = v.wall / Math.cos(Math.PI / v.sides), r = z => v.top / 2 * (.72 + .28 * z / v.high), a = [], b = [];
        for (let i = 0; i <= N; i++) { const z = v.high * i / N; a.push([r(z), z]); }
        for (let i = N; i >= 0; i--) { const z = F + (v.high - F) * i / N; b.push([r(z) - w, z]); }
        const floor = v.hole ? [[v.hole / 2, F], [v.hole / 2, 0]] : [[0, F], [0, 0]];
        return lathe([...a, ...b, ...floor], v.sides, z => rad(v.twist) * z / v.high);
      }
    }
  };

  // 주소나 저장된 값이 이상해도 정해진 범위로 맞춘다
  function values(kind, text) {
    const raw = String(text || '').split('_');
    return Object.fromEntries(KINDS[kind].params.map(([k, , lo, hi, step, def], i) => {
      const n = raw[i] === undefined || raw[i] === '' ? NaN : Number(raw[i]);
      return [k, Number.isFinite(n) ? +(lo + Math.round((Math.min(hi, Math.max(lo, n)) - lo) / step) * step).toFixed(2) : def];
    }));
  }
  const code = (kind, v) => KINDS[kind].params.map(p => v[p[0]]).join('_');

  function build(kind, v) {
    let t = KINDS[kind].make(v);
    const vol = t.reduce((s, [a, b, c]) => s + (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0);
    if (vol < 0) t = t.map(([a, b, c]) => [a, c, b]); // 바깥쪽이 앞면이 되도록
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    t.forEach(f => f.forEach(p => p.forEach((n, i) => { lo[i] = Math.min(lo[i], n); hi[i] = Math.max(hi[i], n); })));
    return { tris: t, size: hi.map((n, i) => n - lo[i]), mid: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]], cm3: Math.abs(vol) / 1000 };
  }
  function stl(m) {
    const b = new DataView(new ArrayBuffer(84 + m.tris.length * 50)); 'Hanroll parametric model, units mm'.split('').forEach((ch, i) => b.setUint8(i, ch.charCodeAt(0)));
    b.setUint32(80, m.tris.length, true); let o = 84;
    m.tris.forEach(([p, q, r]) => {
      const u = q.map((n, i) => n - p[i]), w = r.map((n, i) => n - p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
      [n.map(x => x / l), p, q, r].forEach(a => a.forEach(x => { b.setFloat32(o, x, true); o += 4; })); o += 2;
    });
    return new Blob([b.buffer], { type: 'model/stl' });
  }
  // 화면용: 가운데로 옮기고 크기를 맞춘다
  const shown = {};
  function view(kind, v) {
    const key = kind + code(kind, v); if (shown[key]) return shown[key];
    const m = build(kind, v), k = 2 / Math.max(...m.size);
    const tris = m.tris.map(f => [...f.map(p => p.map((n, i) => (n - m.mid[i]) * k)), 1]);
    let R = 0; tris.forEach(f => f.slice(0, 3).forEach(p => { R = Math.max(R, Math.hypot(p[0], p[1])); }));
    const keys = Object.keys(shown); if (keys.length > 40) delete shown[keys[0]];
    return (shown[key] = { key, tris, R, H: m.size[2] * k, prof: Array(41).fill(R) });
  }
  return { KINDS, values, code, build, stl, view };
})();
