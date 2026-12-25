/* ==== [plantas] ==== */
/* Só aparência: plantas das cinco culturas, terra arada, mudas, tocos, plantas de colher da ilha, ícones e as roças das vilas.
   Tudo é geometria com cor por vértice e um material só (plMat), pronta para InstancedMesh e para bake(). */
const PL_CULTURAS = ["cenoura", "batata", "mandioca", "milho", "abobora"];
/** Altura do camalhão de plCanteiro: as plantas nascem em y = 0 (chão) e já contam com essa terra em volta. */
const PL_TERRA = 0.09;
const plMat = () => flatMat();

/** Montador de peças: caixa afinada, folha dobrada (vista dos dois lados), anel e fruto de gomos. */
class PLMonta {
  P = [];
  N = [];
  C = [];
  y0 = 0;
  cor(c, k = 1) {
    const o = new Color(c);
    return [o.r * k, o.g * k, o.b * k];
  }
  tri(a, b, c, ca, cb, cc, n) {
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = Math.hypot(...n) || 1, y = n[1] / l + 0.4, k = Math.hypot(n[0] / l, y, n[2] / l) || 1;
      // luz puxada um pouco para cima: o lado da sombra continua com cor
      n = [n[0] / l / k, y / k, n[2] / l / k];
    }
    for (const p of [a, b, c]) this.P.push(p[0], p[1] + this.y0, p[2]), this.N.push(...n);
    this.C.push(...ca, ...cb, ...cc);
  }
  quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca, n) {
    this.tri(a, b, c, ca, cb, cc, n);
    this.tri(a, c, d, ca, cc, cd, n);
  }
  /** Caixa de pé em (x,y,z). o: t = largura do topo, ct = cor do topo, incl/dir = tombo, gira, tampa = false tira o topo. */
  caixa(w, h, d, x, y, z, cor, o = {}) {
    const t = o.t ?? 1, cb = this.cor(cor), ct = o.ct === undefined ? cb : this.cor(o.ct), i = o.incl ?? 0, dr = o.dir ?? 0, gr = (o.gira ?? 0) - dr;
    const pt = (sx, sy, sz) => {
      const k = sy ? t : 1, px = sx * w / 2 * k, pz = sz * d / 2 * k, py = sy * h;
      const ax = px * Math.cos(gr) + pz * Math.sin(gr), az = -px * Math.sin(gr) + pz * Math.cos(gr);
      const by = py * Math.cos(i) - az * Math.sin(i), bz = py * Math.sin(i) + az * Math.cos(i);
      return [x + ax * Math.cos(dr) + bz * Math.sin(dr), y + by, z - ax * Math.sin(dr) + bz * Math.cos(dr)];
    };
    const L = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
    for (let k = 0; k < 4; k++) {
      const [a, b] = L[k], [c, e] = L[(k + 1) % 4];
      this.quad(pt(a, 0, b), pt(c, 0, e), pt(c, 1, e), pt(a, 1, b), cb, cb, ct, ct);
    }
    if (o.tampa !== false) this.quad(pt(-1, 1, 1), pt(1, 1, 1), pt(1, 1, -1), pt(-1, 1, -1), o.ctampa === undefined ? ct : this.cor(o.ctampa));
    if (o.fundo) this.quad(pt(-1, 0, -1), pt(1, 0, -1), pt(1, 0, 1), pt(-1, 0, 1), cb);
    return pt(0, 1, 0);
  }
  /** Folha: fita que sai de (x,y,z) para o lado dir, subindo `sobe` e caindo `cai` rad até a ponta. L = [fração, largura]. Devolve a ponta. */
  folha(c, w, x, y, z, dir, sobe, cai, cor, ponta = cor, L = [[0, 0.35], [0.45, 1], [1, 0]]) {
    const cs = Math.cos(dir), sn = Math.sin(dir), c0 = this.cor(cor, 0.8), c1 = this.cor(ponta, 0.8);
    let f = 0, px = 0, py = 0, ant = null;
    for (const [q, lw] of L) {
      const a = sobe - cai * (f + q) / 2, dl = (q - f) * c;
      px += Math.cos(a) * dl;
      py += Math.sin(a) * dl;
      f = q;
      const m = c0.map((v, i) => v + (c1[i] - v) * q), hw = w * lw / 2;
      const e = [x + sn * px + cs * hw, y + py, z + cs * px - sn * hw], d = [x + sn * px - cs * hw, y + py, z + cs * px + sn * hw];
      if (ant) {
        // normal puxada para cima nas duas faces: a folha nunca fica preta por baixo
        const nh = -Math.sin(a) * 0.55, n = [sn * nh, Math.cos(a) * 0.55 + 0.6, cs * nh], l = Math.hypot(...n);
        n.forEach((v, i) => n[i] = v / l);
        const [E, D, M, W] = ant;
        // onde a largura é 0 (base ou ponta) basta um triângulo de cada lado
        if (lw) this.tri(E, e, d, M, m, m, n), this.tri(d, e, E, m, m, M, n);
        if (W) this.tri(E, d, D, M, m, M, n), this.tri(D, d, E, M, m, M, n);
      }
      ant = [e, d, m, lw];
    }
    return [x + sn * px, y + py, z + cs * px];
  }
  /** Fruto redondo de gomos: `n` gomos, sulco mais escuro. */
  gomos(r, h, x, y, z, n, cor, sulco) {
    const A = this.cor(cor), S = this.cor(sulco), M = n * 2, an = [[0.62, 0], [1, 0.35], [0.93, 0.74], [0.42, 1]];
    const p = (i, j) => {
      const a = i % M / M * TAU, k = r * an[j][0] * (i % 2 ? 0.8 : 1);
      return [x + Math.sin(a) * k, y + an[j][1] * h, z + Math.cos(a) * k];
    };
    for (let i = 0; i < M; i++) {
      const a = i % 2 ? S : A, b = i % 2 ? A : S;
      for (let j = 0; j < 3; j++) this.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), a, b, b, a);
      this.tri(p(i, 3), p(i + 1, 3), [x, y + h * 0.9, z], a, b, S);
    }
  }
  fim() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.P, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.N, 3));
    g.setAttribute("uv", new Float32BufferAttribute(new Float32Array(this.P.length / 3 * 2), 2));
    g.setAttribute("color", new Float32BufferAttribute(this.C, 3));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/** Par de folhinhas de broto. */
const plBroto = (m, x, z, k, cor, ponta, dir = 0.4) => {
  m.caixa(0.03 * k, 0.1 * k, 0.03 * k, x, -0.02, z, 0x86c456, { tampa: false });
  for (const s of [0, Math.PI]) m.folha(0.17 * k, 0.09 * k, x, 0.07 * k, z, dir + s, 0.85, 0.7, 0x6cb84a, 0xb4e06c);
};

const PL_DESENHO = {
  cenoura(m, e, r) {
    const V = 5089076, C = 10146908;
    const pes = [[-0.24, -0.2], [0.22, -0.24], [0, 0.24]];
    if (e === 0) return pes.forEach(([x, z], i) => plBroto(m, x, z, 0.85, V, C, i * 1.3));
    const k = [0, 0.55, 0.85, 1][e];
    pes.forEach(([x, z], i) => {
      const q = k * (0.93 + r() * 0.14), y = e === 3 ? 0.15 : e === 2 ? 0.03 : 0;
      if (e === 3) {
        m.caixa(0.15, 0.13, 0.15, x, -0.02, z, 16086802, { t: 1.12, ct: 16748070, gira: i, tampa: false });
        m.caixa(0.168, 0.045, 0.168, x, 0.11, z, 16748070, { t: 0.55, ct: 15235600, gira: i });
      } else if (e === 2) m.caixa(0.1, 0.04, 0.1, x, 0, z, 16086802, { t: 0.7, gira: i });
      for (let j = 0; j < 4; j++) {
        // cada rama é uma pena: talo fino com folíolos dos dois lados
        const d = i * 0.9 + j * TAU / 4 + r() * 0.4, sb = 1.25 - r() * 0.3, c = 0.46 * q;
        for (const [f, w] of [[0.36, 0.17], [0.55, 0.2], [0.76, 0.17], [0.96, 0.13]]) {
          const px = Math.cos(sb - f * 0.35) * c * f, py = Math.sin(sb - f * 0.35) * c * f;
          const X = x + Math.sin(d) * px, Z = z + Math.cos(d) * px;
          for (const s of f < 0.9 ? [-1, 1] : [0]) m.folha(w * q, 0.1 * q, X, y + py, Z, d + s * 1.05, 0.75, 0.6, V, C, [[0, 1], [1, 0]]);
        }
        m.folha(c, 0.028, x, y, z, d, sb, 0.7, V, C, [[0, 1], [1, 0.8]]);
      }
    });
  },
  batata(m, e, r) {
    const V = 4295988, C = 8240728;
    if (e === 0) return [[-0.13, 0.05], [0.14, -0.06]].forEach(([x, z], i) => plBroto(m, x, z, 1.05, V, C, i * 1.5));
    const k = [0, 0.55, 1, 0.95][e], n = [0, 8, 17, 16][e];
    for (let i = 0; i < n; i++) {
      // folhas largas em camadas: as de baixo deitadas, as de cima em pé
      const f = i / n, d = i * 2.4, a = (0.04 + 0.3 * f) * k, R = 0.14 * (1 - f) * k;
      m.folha((0.34 - 0.1 * f) * k, 0.25 * k, Math.sin(d) * R, 0.02 + a, Math.cos(d) * R, d, 0.35 + f * 0.85, 0.75, i % 3 ? V : 5150784, C, [[0, 0.35], [0.55, 1], [1, 0]]);
    }
    if (e >= 2) for (let i = 0; i < (e === 2 ? 4 : 2); i++) {
      const d = 0.6 + i * 1.7, x = Math.sin(d) * 0.13, z = Math.cos(d) * 0.13, y = 0.42 + r() * 0.05;
      m.caixa(0.02, 0.14, 0.02, x, y - 0.1, z, C, { tampa: false });
      m.caixa(0.1, 0.035, 0.1, x, y + 0.03, z, 0xf6e6ff, { t: 1.2, gira: i });
      m.caixa(0.04, 0.035, 0.04, x, y + 0.065, z, 16762938);
    }
    if (e === 3) [[0.35, 0.13, 0.13], [-0.25, 0.32, 0.12], [0.1, 0.4, 0.105], [-0.36, -0.16, 0.12]].forEach(([x, z, s], i) => {
      m.caixa(s * 1.35, s * 0.5, s, x, -0.02, z, 0xa86c34, { t: 1.12, gira: i * 1.3, tampa: false, ct: 0xc98d4a });
      m.caixa(s * 1.51, s * 0.45, s * 1.12, x, -0.02 + s * 0.5, z, 0xc98d4a, { t: 0.55, gira: i * 1.3, ct: 0xdca760 });
    });
  },
  mandioca(m, e, r) {
    const V = 4164410, C = 8372826, T = 0x9c6e3e, T2 = 0xb98d56;
    const mao = (x, y, z, d, k, dedos = 5) => {
      // pecíolo avermelhado e dedos abertos na ponta
      const p = m.folha(0.2 * k, 0.026, x, y, z, d, 0.55, 0.5, 13196872, 13196872, [[0, 1], [1, 1]]);
      for (let i = 0; i < dedos; i++) {
        const a = (i - (dedos - 1) / 2) * 0.62;
        m.folha((0.3 - Math.abs(a) * 0.06) * k, 0.105 * k, p[0], p[1], p[2], d + a, 0.2, 0.75, V, C, [[0, 0], [0.55, 1], [1, 0]]);
      }
    };
    if (e === 0) {
      m.caixa(0.05, 0.16, 0.05, 0, -0.02, 0, T, { incl: 0.25, ct: T2 });
      return plBroto(m, 0.05, 0.05, 0.95, V, C);
    }
    const alt = [0, 0.38, 0.85, 1.25][e], nf = [0, 5, 7, 9][e], k = [0, 0.8, 1.05, 1.25][e];
    const a = m.caixa(0.06, alt * 0.55, 0.06, 0, -0.04, 0, T, { incl: 0.07, dir: 1, t: 0.85, ct: T2, tampa: false });
    const pts = [];
    if (e > 1) {
      pts.push(m.caixa(0.05, alt * 0.5, 0.05, ...a, T2, { incl: 0.3, dir: 1.2, t: 0.7, ct: 10206792 }));
      pts.push(m.caixa(0.05, alt * 0.4, 0.05, ...a, T2, { incl: 0.42, dir: 4.3, t: 0.7, ct: 10206792 }));
    } else pts.push(m.caixa(0.05, alt * 0.45, 0.05, ...a, T2, { t: 0.7, ct: 10206792 }));
    for (let i = 0; i < nf; i++) {
      const p = pts[i % pts.length], nv = Math.floor(i / pts.length);
      mao(p[0], p[1] - nv * 0.09 * k, p[2], i * 2.4 + r() * 0.3, k * (1 - 0.04 * nv));
    }
    if (e === 3) for (const [d, c] of [[0.5, 0.36], [2.6, 0.3], [4.6, 0.34]]) {
      // raízes compridas deitadas saindo do pé
      m.caixa(0.1, c, 0.1, Math.sin(d) * 0.05, 0.025, Math.cos(d) * 0.05, 11896400, { incl: 1.45, dir: d, t: 0.6, ct: 14462825, ctampa: 0xffdf9c });
    }
  },
  milho(m, e, r) {
    const V = 5150260, C = 10148929;
    const pes = e === 0 ? [[-0.16, 0.05], [0.16, -0.05]] : [[-0.17, 0.08], [0.18, -0.1]];
    pes.forEach(([x, z], i) => {
      if (e === 0) {
        for (let j = 0; j < 3; j++) m.folha(0.27, 0.08, x, -0.01, z, i + j * TAU / 3, 1.3, 0.8, 0x6cb84a, C);
        return;
      }
      const alt = [0, 0.55, 1.35, 1.7][e] * (i ? 0.93 : 1), nf = [0, 4, 6, 6][e], cf = [0, 0.42, 0.62, 0.64][e], d0 = i * 0.8 + 0.5;
      m.caixa(0.07, alt, 0.07, x, -0.03, z, 6856506, { t: 0.55, ct: 10148929, tampa: false });
      for (let j = 0; j < nf; j++) {
        const f = (j + 0.6) / nf;
        m.folha(cf * (1 - 0.3 * Math.abs(f - 0.45)), 0.13, x, alt * f * 0.92, z, d0 + j * Math.PI + r() * 0.5, 1.05, 1.9, V, C, [[0, 0.5], [0.45, 1], [1, 0]]);
      }
      if (e >= 2) for (let j = 0; j < 4; j++) m.folha(e === 3 ? 0.27 : 0.2, 0.035, x, alt - 0.05, z, j * TAU / 4 + i, j ? 1.15 : 1.5, 0.5, 14205050, 15915913, [[0, 0.6], [1, 1]]);
      if (e === 3) {
        // espiga: palha aberta embaixo, grão amarelo em cima, cabelo na ponta
        for (const [h, d] of i ? [[0.75, d0 + 1.4]] : [[0.7, d0 + 1.7], [0.92, d0 - 1.4]]) {
          const X = x + Math.sin(d) * 0.05, Z = z + Math.cos(d) * 0.05;
          const p = m.caixa(0.1, 0.1, 0.1, X, h, Z, 9356362, { incl: 0.35, dir: d, t: 1.25, ct: 12574814, tampa: false });
          m.caixa(0.115, 0.2, 0.115, p[0], p[1] - 0.03, p[2], 0xffc928, { incl: 0.35, dir: d, t: 0.55, ct: 0xffe066, ctampa: 13135418 });
        }
      }
    });
  },
  abobora(m, e, r) {
    const V = 4755766, C = 8241750;
    const folhona = (x, z, h, k, d) => {
      m.caixa(0.022, h, 0.022, x, -0.01, z, C, { tampa: false });
      const c0 = m.cor(C, 0.8), c1 = m.cor(V, 0.85), M = 10, b = [];
      for (let i = 0; i < M; i++) {
        // folha redonda de cinco pontas, um pouco em concha
        const a = d + i / M * TAU, R = 0.17 * k * (i % 2 ? 0.8 : 1.08) * (i ? 1 : 0.45);
        b.push([x + Math.sin(a) * R, h + (i % 2 ? 0.03 : -0.01) + Math.cos(a - d) * -0.03, z + Math.cos(a) * R]);
      }
      const n = [Math.sin(d) * 0.12, 0.98, Math.cos(d) * 0.12], o = [x, h - 0.01, z];
      for (let i = 0; i < M; i++) {
        const p = b[i], q = b[(i + 1) % M];
        m.tri(o, p, q, c0, c1, c1, n);
        if (i % 2) m.tri(o, q, p, c0, c1, c1, n);
      }
    };
    if (e === 0) return plBroto(m, 0, 0, 1.5, V, C);
    const F = [[0, 0, 0.26, 1], [0.27, 0.1, 0.2, 0.95], [-0.2, 0.22, 0.19, 0.95], [-0.27, -0.17, 0.2, 1], [0.12, -0.3, 0.18, 0.95], [0.36, -0.2, 0.14, 0.8], [-0.05, 0.4, 0.14, 0.8]];
    const n = [0, 3, 7, 7][e], k = [0, 0.8, 1.05, 0.95][e];
    if (e > 1) for (const d of [0.9, 2.7, 5.4, 4]) m.folha(0.44, 0.03, 0, 0.03, 0, d, 0.05, 0.1, C, V, [[0, 1], [1, 0.7]]);
    for (let i = 0; i < n; i++) if (e < 3 || (i !== 1 && i !== 2 && i !== 6)) folhona(F[i][0] * (e === 1 ? 0.65 : 1), F[i][1] * (e === 1 ? 0.65 : 1), F[i][2] * k, k * F[i][3], i * 2.1);
    if (e === 2) for (const [x, z] of [[0.17, 0.27], [-0.36, 0.05], [0.28, -0.08]]) {
      for (let j = 0; j < 4; j++) m.folha(0.12, 0.09, x, 0.16, z, j * TAU / 4, 0.9, 0.5, 16748544, 16765498, [[0, 0.4], [1, 0.9]]);
      m.caixa(0.02, 0.16, 0.02, x, 0, z, C, { tampa: false });
    }
    if (e === 3) {
      m.gomos(0.21, 0.27, 0.23, -0.02, 0.2, 6, 16748068, 13919762);
      m.caixa(0.05, 0.09, 0.05, 0.23, 0.22, 0.2, 7311162, { t: 0.7, incl: 0.3, dir: 2 });
      m.gomos(0.145, 0.19, -0.25, -0.02, 0.24, 4, 16752444, 14182936);
      m.caixa(0.035, 0.07, 0.035, -0.25, 0.15, 0.24, 7311162, { t: 0.7, incl: 0.3, dir: 5 });
    }
  }
};

const PL_CACHE = /* @__PURE__ */ new Map();
const plGuarda = (k, faz) => {
  let g = PL_CACHE.get(k);
  if (!g) {
    const m = new PLMonta();
    faz(m);
    PL_CACHE.set(k, g = m.fim());
  }
  return g;
};
/** Planta da cultura `id` no estágio 0 (broto) a 3 (madura). Metros, origem no chão, cabe em 1 x 1 m. */
function plGeo(id, est) {
  const i = Math.max(0, PL_CULTURAS.indexOf(id)), e = clamp(Math.round(est) || 0, 0, 3);
  return plGuarda("p" + i + e, (m) => {
    m.y0 = PL_TERRA;
    PL_DESENHO[PL_CULTURAS[i]](m, e, makeRng(97 + i * 13 + e));
  });
}
/** Terra arada com camalhões ao longo de z. `larg`/`comp` só mudam nas roças das vilas. */
const plTerra = (m, larg, comp, n, saia) => {
  const A = m.cor(0x91623c), B = m.cor(0x6c462b), S = m.cor(0x91623c), P = [], pas = larg / n;
  P.push([-larg / 2, 0.015, B]);
  for (let i = 0; i < n; i++) {
    const x = -larg / 2 + (i + 0.5) * pas;
    P.push([x - pas * 0.24, PL_TERRA, A], [x + pas * 0.24, PL_TERRA, A], [x + pas * 0.5, 0.015, B]);
  }
  const z = comp / 2;
  for (let i = 1; i < P.length; i++) {
    const [x0, y0, c0] = P[i - 1], [x1, y1, c1] = P[i];
    m.quad([x0, y0, z], [x1, y1, z], [x1, y1, -z], [x0, y0, -z], c0, c1, c1, c0);
    m.quad([x0, -saia, z], [x1, -saia, z], [x1, y1, z], [x0, y0, z], S);
    m.quad([x1, -saia, -z], [x0, -saia, -z], [x0, y0, -z], [x1, y1, -z], S);
  }
  for (const s of [-1, 1]) {
    const x = s * larg / 2, a = [x, -saia, -s * -z], b = [x, -saia, s * -z];
    m.quad(a, b, [x, 0.015, s * -z], [x, 0.015, -s * -z], B);
  }
};
function plCanteiro() {
  return plGuarda("canteiro", (m) => plTerra(m, 0.98, 0.98, 3, 0.25));
}
/** Mudinha de árvore, uns 0,6 m. */
function plMuda(estilo) {
  return plGuarda("m" + estilo, (m) => {
    m.caixa(0.34, 0.07, 0.34, 0, -0.02, 0, 9067570, { t: 0.55, ct: 10645054, gira: 0.4 });
    if (estilo === "palmeira") {
      m.caixa(0.09, 0.16, 0.09, 0, 0.03, 0, 10123854, { t: 0.7, ct: 11515728 });
      for (let i = 0; i < 7; i++) m.folha(0.46, 0.11, 0, 0.17, 0, i * TAU / 7, i % 2 ? 1.25 : 0.95, 1.7, 5216820, 10146908, [[0, 0.3], [0.35, 1], [0.7, 0.8], [1, 0.1]]);
      return;
    }
    const em = estilo === "emergente", h = em ? 0.42 : 0.3;
    m.caixa(0.045, h, 0.045, 0, 0.03, 0, em ? 11575436 : 9264700, { t: 0.7, tampa: false });
    if (em) {
      // fina e alta, folhas compridas em dois andares e um tufo na ponta
      for (let a = 0; a < 3; a++) for (let i = 0; i < 4; i++) m.folha(0.25 - a * 0.045, 0.1, 0, 0.2 + a * 0.12, 0, i * TAU / 4 + a * 0.8, 0.5 + a * 0.3, 0.7, 3643442, 7449165);
    } else {
      // copinha redonda de blocos, como a árvore grande
      m.caixa(0.34, 0.19, 0.34, 0, 0.26, 0, 4760122, { t: 1.05, ct: 6730319, gira: 0.3, fundo: true });
      m.caixa(0.22, 0.13, 0.22, 0.02, 0.45, -0.02, 6204492, { t: 0.9, ct: 9292389, gira: 0.7 });
      m.caixa(0.15, 0.12, 0.15, 0.17, 0.22, 0.1, 5812041, { ct: 7914845, gira: 1, fundo: true });
      m.caixa(0.14, 0.12, 0.14, -0.16, 0.33, -0.1, 5812041, { ct: 7914845, gira: 0.2, fundo: true });
    }
  });
}
/** Toco de 0,35 m com largura 1: quem usa escala x/z pela largura do tronco. */
function plToco(estilo) {
  return plGuarda("t" + estilo, (m) => {
    const [casca, casca2] = estilo === "emergente" ? [0xb49a74, 0xcbb48e] : estilo === "palmeira" ? [0x9c7c50, 0xb8986a] : [0x94683e, 0xb0834f];
    const pe = [[-0.56, 0.56], [0.56, 0.56], [0.56, -0.56], [-0.56, -0.56]], h = 0.35, a = m.cor(casca), b = m.cor(casca2), c = m.cor(casca, 0.8);
    const an = (k, y) => pe.map(([x, z]) => [x * k, y, z * k]);
    const f = an(1, -0.25), d = an(1, 0.03), t = an(0.893, h);
    // topo num plano só, em anéis claros (sem faces sobrepostas, não pisca de longe)
    const cl = [casca2, 0xeccb90, 0xc9995a, 0xf0d29a, 0xcf9f60, 0xf4dcaa].map((v) => m.cor(v)), ks = [0.893, 0.77, 0.62, 0.5, 0.33, 0.2, 0];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      m.quad(f[i], f[j], d[j], d[i], c, c, a, a);
      m.quad(d[i], d[j], t[j], t[i], a, a, b, b);
      for (let q = 0; q < 6; q++) {
        const o = an(ks[q], h), n = an(ks[q + 1], h);
        if (q < 5) m.quad(o[i], o[j], n[j], n[i], cl[q]);
        else m.tri(o[i], o[j], [0, h, 0], cl[q], cl[q], cl[q]);
      }
    }
    // raízes aparentes, para não parecer um caixote
    [0.35, 1.9, 3.5, 5.1].forEach((d2) => m.caixa(0.24, 0.34, 0.2, Math.sin(d2) * 0.42, 0.1, Math.cos(d2) * 0.42, casca, { incl: 1.75, dir: d2, t: 0.45, ct: casca, gira: d2 }));
  });
}

/* Plantas e montinhos de colher da ilha: claros de todo lado, para nunca parecerem uma coisa preta no chão. */
const PL_CHAO = {
  /* touceira baixa de folhas largas */
  folhagem(m) {
    const V = 0x4a9c34, C = 0x8ccc50;
    for (let i = 0; i < 7; i++) m.folha(0.8, 0.34, 0, 0.02, 0, i * TAU / 7, 0.75, 1.15, V, C, [[0, 0.25], [0.5, 1], [1, 0]]);
    for (let i = 0; i < 6; i++) m.folha(0.66, 0.3, 0, 0.05, 0, i * TAU / 6 + 0.4, 1.2, 0.95, 0x55a83c, 0xa4dc60, [[0, 0.25], [0.55, 1], [1, 0]]);
  },
  /* hastes verdes que se enrolam, com cachos de flor roxa */
  cipo_sono(m) {
    for (let i = 0; i < 6; i++) {
      const d = i * TAU / 6 + 0.3, R = i % 2 ? 0.32 : 0.2, h = 0.62 + i % 3 * 0.2, x = Math.sin(d) * R, z = Math.cos(d) * R;
      const a = m.caixa(0.075, h * 0.55, 0.075, x, -0.02, z, 0x4a8834, { incl: 0.28, dir: d + 1.2, t: 0.85, ct: 0x5fa845, tampa: false });
      const b = m.caixa(0.065, h * 0.5, 0.065, ...a, 0x5fa845, { incl: 0.25, dir: d - 1.6, t: 0.8, ct: 0x79b956, tampa: false });
      for (const s of [0.4, 2.6]) m.folha(0.3, 0.17, a[0], a[1] - 0.04, a[2], d + s, 0.5, 0.7, 0x5fa845, 0xa6dc80);
      m.caixa(0.2, 0.15, 0.2, b[0], b[1] - 0.05, b[2], i % 2 ? 0x8458dc : 0x9a70ea, { t: 0.65, gira: i, ct: 0xc4a4fa, fundo: true });
    }
  },
  /* ouriços abertos com as castanhas claras aparecendo, em cima de folhas secas */
  castanha(m) {
    for (let i = 0; i < 5; i++) m.folha(0.46, 0.2, Math.sin(i * 1.9) * 0.16, 0.03, Math.cos(i * 1.9) * 0.16, i * 1.25, 0.12, 0.2, 0xb88a4a, 0xdab26c);
    [[0, 0, 0.32], [0.42, 0.16, 0.27], [-0.32, 0.36, 0.29], [0.24, -0.38, 0.26]].forEach(([x, z, w], i) => {
      m.caixa(w * 0.8, w * 0.5, w * 0.8, x, 0, z, 0xa8743e, { t: 1.25, gira: i, ct: 0xbf8a50, ctampa: 0x8a5a30 });
      for (let k = 0; k < 3; k++) m.caixa(w * 0.34, w * 0.3, w * 0.24, x + Math.sin(k * 2.1 + i) * w * 0.2, w * 0.38, z + Math.cos(k * 2.1 + i) * w * 0.2, 0xe0b47c, { t: 0.6, gira: k + i, ct: 0xfbe6bd });
    });
  },
  /* cupinzeiro de barro */
  cupim(m) {
    const A = 0x9c6038, B = 0xb87e4c;
    m.caixa(1.12, 0.75, 1.02, 0, -0.12, 0, A, { t: 0.8, ct: B, gira: 0.2 });
    m.caixa(0.8, 0.62, 0.74, 0.04, 0.55, 0, A, { t: 0.72, ct: B, gira: 0.7 });
    m.caixa(0.5, 0.55, 0.48, -0.02, 1.1, 0.03, A, { t: 0.5, ct: 0xc8915c, gira: 0.3 });
    m.caixa(0.42, 0.62, 0.4, 0.42, 0, 0.3, A, { t: 0.55, ct: B, gira: 1 });
    for (const [x, y, z] of [[0.13, 0.22, 0.5], [-0.2, 0.72, 0.3], [0.3, 0.8, 0.24]]) m.caixa(0.11, 0.11, 0.08, x, y, z, 0x7a4a2a);
  }
};
const plChao = (id) => plGuarda("c" + id, PL_CHAO[id]);
{
  /* Troncos e arbustos do jogo original: o lado da sombra saía preto. Casca mais clara (a mesma do toco) e um mínimo de cor própria. */
  const PL_CLARO = { t_tropical: [1.8, 0x2a1a0e], t_araucaria: [2.3, 0x2c1c12], t_palmeira: [1.35, 0x1c140c], bush: [1.45, 0x0e240a] };
  const dk = ilVeg0.prototype.defineKinds;
  ilVeg0.prototype.defineKinds = function() {
    dk.call(this);
    for (const [k, [c, e]] of Object.entries(PL_CLARO)) {
      const m = this.kinds.get(k).mat;
      m.color.multiplyScalar(c);
      m.emissive.setHex(e);
    }
    /* capim, samambaia e flores: recebem a mesma luz do chão nas duas faces (de lado ficavam quase pretos) */
    for (const [k, { geo, mat: m }] of this.kinds) if (k.startsWith("g_")) {
      const n = geo.attributes.normal, vento = m.onBeforeCompile, chave = m.customProgramCacheKey();
      for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
      m.onBeforeCompile = (sh) => {
        vento(sh);
        sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
      };
      m.customProgramCacheKey = () => chave + "luz";
    }
  };
}

/* ---------- roças das vilas (todos os mapas): plantas no lugar dos cones ---------- */
let plSem = 0;
function plRoca() {
  const g = new Group(), r = makeRng(4099 + plSem * 7919), ini = Math.floor(r() * 5), nj = currentQuality().dry ? 5 : 6, pau = mat(PAL.wood), straw = mat(PAL.straw);
  const N = 6, L = 7.2, terra = new PLMonta();
  plTerra(terra, 7.4, 7.4, N, 0.3);
  const solo = mesh(terra.fim(), plMat(), 0, 0.02, 0, false);
  g.add(solo);
  for (let i = 0; i < N; i++) {
    // cada leira é uma cultura; a idade muda de leira para leira e um pouco dentro dela
    const id = PL_CULTURAS[(ini + i) % 5], base = i % 3 === 1 ? 1.6 : 2.7;
    for (let j = 0; j < nj; j++) {
      const x = (i + 0.5) * (7.4 / N) - 3.7, z = (j + 0.5) * (L / nj) - L / 2;
      const p = mesh(plGeo(id, Math.min(3, Math.round(base + r() * 0.8 - 0.3))), plMat(), x, 0.02, z);
      p.rotation.y = Math.floor(r() * 4) * Math.PI / 2 + r() * 0.5;
      p.scale.setScalar(0.95 + r() * 0.2);
      g.add(p);
    }
  }
  for (const [x, z] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) g.add(cyl(pau, 0.08, 1, x, 0.5, z, G.CYL6));
  // espantalho
  g.add(cyl(pau, 0.06, 2, 0, 1, 0, G.CYL6), box$1(pau, 1.2, 0.08, 0.08, 0, 1.5, 0), box$1(mat(PAL.cloth1), 0.5, 0.6, 0.25, 0, 1.4, 0), cyl(straw, 0.3, 0.2, 0, 2.1, 0));
  return g;
}
const plModeloBase = villageModel;
villageModel = function(kind, broken = 0) {
  return kind === "roca" ? plRoca() : plModeloBase(kind, broken);
};
const plAddBase = VillageView.prototype.addBuilding;
VillageView.prototype.addBuilding = function(b) {
  plSem = Math.abs(Math.round(b.x * 3 + b.z * 7)) % 997;
  return plAddBase.call(this, b);
};

/* ---------- ícones (32x32, no traço dos do ajudante) ---------- */
{
  const torrao = '<path d="M5 27c1-4 5-6 11-6s10 2 11 6c-6 2.500-16 2.500-22 0z" fill="#8a5c38"/><path d="M8 25c1.500-2 4-2.800 8-2.800s6 .6 8 2" stroke="#b98556" stroke-width="1.500" fill="none" stroke-linecap="round"/>';
  /* saquinho de semente com o desenho da cultura na frente */
  const saco = (f) => svg(`<path d="M8 10c-5 6-6 16-1 19h18c5-3 4-13-1-19z" fill="#c9a570"/><path d="M8 10c-5 6-6 16-1 19h4c-4-4-3-13 1-19z" fill="#e4c896"/><path d="M8 4l4 2 4-2.500L20 6l4-2-1.500 6h-13z" fill="#b08a54"/><rect x="8" y="8.500" width="16" height="2.800" rx="1.300" fill="#7a5330"/>${f}`);
  const gr = (c, l, p) => p.map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3" fill="${c}" transform="rotate(${a} ${x} ${y})"/><ellipse cx="${x - .6}" cy="${y - .8}" rx=".7" ry="1.200" fill="${l}" transform="rotate(${a} ${x} ${y})"/>`).join("");
  const brasa = '<path d="M4 29h24" stroke="#7a5330" stroke-width="2.400" stroke-linecap="round"/><path d="M8 29c-1-2 1-3 1-5 2 1.500 2.500 3 2 5zM15 29c-1.500-2.500 1-3.500 1-6 2.500 2 3 4 2 6zM22 29c-1-2 1-3 1-5 2 1.500 2.500 3 2 5z" fill="#f08a2c"/>';
  const vapor = '<path d="M10 7c-2-2 2-3 0-5M16 6c-2-2 2-3 0-5M22 7c-2-2 2-3 0-5" stroke="#f4efe2" stroke-width="1.500" fill="none" stroke-linecap="round"/>';
  const cen = (c, l, e) => `<path d="M21 9c3 3 2 7-2 10L5 28.500c-1 .5-2-.5-1.500-1.500L13 13c2-4 5-6.500 8-4z" fill="${c}"/><path d="M14.500 13.500C17 10 19 9.500 20.500 10.500L6 26z" fill="${l}"/><path d="M12 16l3 2.500M9 20.500l2.500 2M17 17.500l2 1" stroke="${e}" stroke-width="1.400" stroke-linecap="round"/>`;
  const rama = '<path d="M20 11c-1-4 0-7 2-10 2 3 2 6 0 10zM21 11c1-4 4-7 8-7.500-1 4-3.500 7-8 7.500zM21 12c3-1.500 6-1 9 1-3 1.700-6 1.500-9-1z" fill="#5fae3f"/><path d="M21 10.500l1-7M22 10.500l5-5" stroke="#a6dc80" stroke-width="1.200" stroke-linecap="round"/>';
  const bat = (c, l, e) => `<path d="M12 9c5-2 9 0 10 4s-1 7-6 8-10 0-11-4 3-6.500 7-8z" fill="${c}"/><path d="M12 10.500c3-1.300 6-.8 7.500 1-4-.5-9 1-11.500 4.500-.5-2.500 1-4.300 4-5.500z" fill="${l}"/><path d="M18 17c5-1.500 9 0 10 3.500s-2 6.500-6 7.500-9-.5-9.500-4 2-6 5.500-7z" fill="${c}"/><path d="M18 18.500c3-1 6-.5 7.500 1.200-4-.4-8 1-10.500 4-.6-2.200.5-4.300 3-5.200z" fill="${l}"/><g fill="${e}"><circle cx="17" cy="16" r=".9"/><circle cx="11" cy="17.500" r=".9"/><circle cx="24" cy="23" r=".9"/><circle cx="19" cy="25" r=".9"/></g>`;
  const mand = (c, l, e) => `<path d="M8 6c4-1 8 3 12 9 3 5 6 9 9 13-6-1-12-3-17-8S4 7 8 6z" fill="${c}"/><path d="M9 8c4 0 7 4 10.500 9-4-1-8-3.500-10-9z" fill="${l}"/><path d="M8 13l3-1M11 18l4-2.500M17 23l3-3" stroke="${e}" stroke-width="1.300" stroke-linecap="round"/><ellipse cx="7.500" cy="9" rx="3.200" ry="4.200" fill="#fff6e0" transform="rotate(-25 7.500 9)"/><ellipse cx="7.500" cy="9" rx="1" ry="1.500" fill="#d9c49a"/>`;
  const esp = (c, l, e) => `<path d="M16 3c5 0 6.500 6 6.500 12S20 27 16 27s-6.500-6-6.500-12S11 3 16 3z" fill="${c}"/><path d="M13 5c-2 3-2.500 14 0 19" stroke="${l}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M10.500 9h11M9.600 13h12.800M9.600 17h12.800M10.500 21h11M14 4v22M18 4v22" stroke="${e}" stroke-width="1.100"/>`;
  const abo = (c, l, e) => `<ellipse cx="8.500" cy="19" rx="6" ry="8" fill="${e}"/><ellipse cx="23.500" cy="19" rx="6" ry="8" fill="${e}"/><ellipse cx="12" cy="19" rx="5.500" ry="9" fill="${c}"/><ellipse cx="20" cy="19" rx="5.500" ry="9" fill="${c}"/><ellipse cx="16" cy="19" rx="4.500" ry="9.500" fill="${l}"/>`;
  const cabinho = '<path d="M14.500 11c0-4 1-6 4-8l2 1.500c-2 1.500-3 3.500-2.500 6.500z" fill="#5f8a38"/><path d="M19 9c3-4 8-4 10-1-3 2.500-7 3-10 1z" fill="#6dbb4f"/>';
  Object.assign(ICON, {
    muda_tropical: svg(torrao + '<rect x="14.800" y="15" width="2.600" height="9" fill="#94683e"/><rect x="7" y="8" width="18" height="9" rx="1.500" fill="#4c9338"/><rect x="10" y="3" width="11" height="7" rx="1.500" fill="#6dbb4f"/><rect x="7" y="8" width="18" height="2.500" rx="1.200" fill="#86cf62"/><rect x="10" y="3" width="11" height="2.200" rx="1.100" fill="#a6dc80"/>'),
    muda_emergente: svg(torrao + '<rect x="14.900" y="4" width="2.200" height="20" fill="#b49a74"/><path d="M16 20c-4 0-8-1-10-5 5-1 8 1 10 5zM16 20c4 0 8-1 10-5-5-1-8 1-10 5zM16 13c-3 0-6-1-7.500-4.500C12 8 15 9.500 16 13zM16 13c3 0 6-1 7.500-4.500C20 8 17 9.500 16 13zM16 7c-2-2-2-4 0-6 2 2 2 4 0 6z" fill="#4c9338"/><path d="M8 16l7 3.500M24 16l-7 3.500M10.500 9.500l5 3M21.500 9.500l-5 3" stroke="#a6dc80" stroke-width="1.100" stroke-linecap="round"/>'),
    muda_palmeira: svg(torrao + '<path d="M13.500 24l1-8h3l1 8z" fill="#9c7c50"/><path d="M16 17C13 10 8 7 2 9c4 1 9 4 14 8zM16 17c3-7 8-10 14-8-4 1-9 4-14 8zM16 17C11 14 6 14 3 19c5-2 9-2 13-2zM16 17c5-3 10-3 13 2-5-2-9-2-13-2zM16 17c-3-6-3-11 0-16 3 5 3 10 0 16z" fill="#5cab45"/><path d="M16 15V4M14 14C11 10 8 9 5 9M18 14c3-4 6-5 9-5" stroke="#b4e08a" stroke-width="1.200" fill="none" stroke-linecap="round"/>'),
    semente_cenoura: saco('<g transform="translate(6 11) scale(.62)">' + cen("#f0812c", "#ffab5e", "#b9541a") + rama + "</g>"),
    semente_batata: saco('<g transform="translate(5.500 9.500) scale(.62)">' + bat("#c08a4c", "#e2b878", "#7d5528") + "</g>"),
    semente_mandioca: saco('<g transform="translate(5.500 10.500) scale(.62)">' + mand("#8f5c30", "#b9824e", "#5e3a1c") + "</g>"),
    semente_milho: saco(gr("#f2c62e", "#fff0a0", [[12, 17, -20], [19, 16, 25], [15.500, 22, 5], [21.500, 23, -30], [10, 24, 30]])),
    semente_abobora: saco(gr("#fff3d6", "#ffffff", [[12, 17, -20], [19, 16, 25], [15.500, 22, 5], [21.500, 23, -30], [10, 24, 30]]) + '<circle cx="24" cy="25" r="5" fill="#f0812c"/><path d="M24 20.500v9M21.500 21.500c-1 2.500-1 5 0 7M26.500 21.500c1 2.500 1 5 0 7" stroke="#b9541a" stroke-width="1" fill="none"/><path d="M24 20.500l1.500-2.500" stroke="#5f8a38" stroke-width="1.800"/>'),
    cenoura: svg(cen("#f0812c", "#ffab5e", "#b9541a") + rama),
    batata: svg(bat("#c08a4c", "#e2b878", "#7d5528")),
    mandioca: svg(mand("#8f5c30", "#b9824e", "#5e3a1c")),
    milho: svg(esp("#f0c232", "#ffe88a", "#c08f1c") + '<path d="M16 30C9 28 6 21 7 12c4 4 7 10 9 18zM16 30c7-2 10-9 9-18-4 4-7 10-9 18z" fill="#6dbb4f"/><path d="M15 28c-3-4-5-8-7-13M17 28c3-4 5-8 7-13" stroke="#b4e08a" stroke-width="1.200" fill="none" stroke-linecap="round"/>'),
    abobora: svg(abo("#f0812c", "#ffa04c", "#cf6118") + cabinho),
    cenoura_assada: svg(vapor + '<g transform="translate(3 5) scale(.78)">' + cen("#cf6a20", "#f0a050", "#6e3517") + "</g>" + brasa),
    batata_assada: svg(vapor + '<g transform="translate(3 3) scale(.8)">' + bat("#a0622c", "#d29a4c", "#5e3a1c") + '<path d="M9 13l8 4" stroke="#fff0b4" stroke-width="2.600" stroke-linecap="round"/></g>' + brasa),
    mandioca_assada: svg(vapor + '<path d="M4 18l15-10 4 4L8 23zM11 22l15-9 3 4-14 8z" fill="#eebf5c"/><path d="M4 18l15-10 1 1L5.500 20zM11 22l15-9 1 1.300-15 9z" fill="#ffe6a0"/><path d="M10 17l2 2M15 13.500l2 2M18 20.500l2 2M22 17.500l2 2" stroke="#a8641e" stroke-width="1.500" stroke-linecap="round"/>' + brasa),
    milho_assado: svg(vapor + '<g transform="translate(29 1) rotate(68) scale(.86)">' + esp("#d99a28", "#ffd870", "#8a5418") + '<path d="M12 10h2M18 14h2M12 18h2M17 21h2" stroke="#5e3414" stroke-width="2"/></g>' + brasa),
    abobora_assada: svg(vapor + '<path d="M3 13c3 8 8 11 13 11s10-3 13-11c-3 3-7 4-13 4S6 16 3 13z" fill="#cf6118"/><path d="M5 13.500C8 19 12 21 16 21s8-2 11-7.500c-3 2-7 3-11 3s-8-1-11-3z" fill="#ffb04c"/><path d="M10 17.500l1 2M16 18.500v2M22 17.500l-1 2" stroke="#a8541e" stroke-width="1.500" stroke-linecap="round"/>' + brasa)
  });
}
/* ==== fim [plantas] ==== */
