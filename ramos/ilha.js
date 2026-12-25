/* ==== [ilha] ==== */
/* Ilha do MineARK (ramo "ilha"): mapa de 2 km x 2 km com sete regiões, caverna, lava, cachoeira e dano de queda.
 * Relevo: grade de 2 m calculada uma vez (ilGera, em fatias, com barra de carregamento) e lida por interpolação.
 * Mundo: pedaços de 64 m criados perto do jogador, sempre iguais (semente = posição). O save guarda só o que mudou.
 * Caverna: segundo chão embaixo do relevo. ILHeight.yRef diz a altura de quem pergunta e escolhe o chão certo.
 * Para outros ramos: hf.H(x,z) já devolve o chão da camada do jogador; IL.dentro diz se ele está na caverna;
 *   IL.regiao(x,z) diz a região; IL.chao(g,x,z,y) devolve o chão visto de uma altura y. */
const IL = {
  S: 7,
  P: 2,
  N: 1024,
  Q: 1025,
  M: 1024,
  MAR: -0.35,
  SEM: -500,
  agua: -0.35,
  jogo: null,
  dentro: false,
  fundo: 0,
  vulcao: [-20, -520],
  ruinas: [-500, -280],
  serra: [500, 240],
  igapo: [-450, 120],
  morro: [430, -300],
  boca: [514, -300, 9],
  RV: 370,
  LAVA_CRATERA: 172,
  NOMES: { 0: "Mar", 1: "Praia do Naufrágio", 2: "Mata Fechada", 3: "Rio e Igapó", 4: "Serra de Pedra", 5: "Morro da Caverna", 6: "Ruínas Antigas", 7: "Vulcão", 8: "Caverna" }
};
/* --- ruído rápido (tabela fixa: a ilha é sempre a mesma) --- */
const ilTab = (() => {
  const t = new Float32Array(65536), r = makeRng(20261);
  for (let i = 0; i < 65536; i++) t[i] = r();
  return t;
})();
const ilHs = (i, j) => ilTab[(i & 255) << 8 | j & 255];
function ilVn(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  let a = x - i, b = z - j;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  const i0 = (i & 255) << 8, i1 = (i + 1 & 255) << 8, j0 = j & 255, j1 = j + 1 & 255;
  const p = ilTab[i0 | j0], q = ilTab[i0 | j1];
  return (p + (ilTab[i1 | j0] - p) * a) * (1 - b) + (q + (ilTab[i1 | j1] - q) * a) * b;
}
const ilFb = (x, z) => ilVn(x, z) * 0.55 + ilVn(x * 2.1 + 9, z * 2.1) * 0.3 + ilVn(x * 4.3, z * 4.3 + 5) * 0.15;
/** Curva lisa pelos pontos (Catmull-Rom), com um ponto a cada ~passo metros. */
function ilCurva(pts, passo) {
  const o = [], n = pts[0].length;
  for (let k = 0; k < pts.length - 1; k++) {
    const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)];
    const m = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / passo));
    for (let i = 0; i < m; i++) {
      const t = i / m, q = [];
      for (let c = 0; c < n; c++) q.push(0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t));
      o.push(q);
    }
  }
  o.push(pts[pts.length - 1].slice());
  return o;
}
/* rio de baixo, rio do alto da serra (da nascente à queda) e trilhas: mexa aqui para mudar o desenho */
IL.rio = ilCurva([[322, 211], [300, 209], [255, 192], [170, 132], [60, 118], [-60, 150], [-160, 168], [-280, 130], [-420, 104], [-560, 140], [-700, 168], [-860, 190], [-1020, 204]], 14).map(([x, z], i) => i < 4 ? [x, z] : [x + (ilVn(i * 0.37, 3) - 0.5) * 26, z + (ilVn(i * 0.41, 9) - 0.5) * 34]);
IL.alto = ilCurva([[588, 280], [552, 306], [500, 268], [446, 262], [404, 220], [368, 211], [300, 211]], 5);
IL.altoS = [0];
for (let k = 1; k < IL.alto.length; k++) IL.altoS.push(IL.altoS[k - 1] + Math.hypot(IL.alto[k][0] - IL.alto[k - 1][0], IL.alto[k][1] - IL.alto[k - 1][1]));
IL.nivAlto = (s) => 76.4 - 6e-3 * s;
IL.larAlto = (s) => 5.2 + 7 * Math.exp(-((s / 13) ** 2));
IL.trilhas = [
  [[14, 866], [6, 760], [0, 640], [-20, 450], [35, 250], [60, 118], [120, 20], [250, -110], [440, -190], [590, -230], [585, -300], [530, -300]],
  [[120, 20], [-120, -110], [-350, -190], [-470, -190], [-500, -232]],
  [[-470, -190], [-350, -250], [-215, -262], [-80, -215], [10, -176], [140, -140], [250, -110]],
  [[-20, 450], [180, 440], [330, 430], [388, 398]],
  [[-20, 450], [-200, 410], [-350, 380], [-462, 345]]
].map((p) => ilCurva(p, 14).map(([x, z], i) => [x + (ilVn(i * 0.5, p[1][0]) - 0.5) * 12, z + (ilVn(i * 0.5, p[1][1] + 7) - 0.5) * 12]));
IL.vilas = [
  { kind: "habitada", name: "Aldeia Ybytu", x: -505, z: 345, r: 27, h: 7 },
  { kind: "abandonada", name: "Ruínas de Itaoca", x: -500, z: -196, r: 17, h: 14 }
];
/** Distância com sinal até a beira do rio do alto e metros descidos: [e, s]. */
function ilRioAlto(x, z) {
  let m = 1e9, q = 0;
  const R = IL.alto, L = IL.altoS;
  for (let k = 0; k < R.length - 1; k++) {
    const a = R[k], b = R[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < m) {
      m = d;
      q = L[k] + (L[k + 1] - L[k]) * t;
    }
  }
  return [m - IL.larAlto(q), q];
}
const ilCone = (d) => Math.pow(Math.max(0, 1 - d), 1.6) * 262;
/** "Raio" da serra com contorno irregular (o contorno fica certinho perto da cachoeira). */
function ilSerraD(x, z) {
  const c = 1 - Math.exp(-((x - 325) ** 2 + (z - 211) ** 2) / 5200);
  return Math.hypot(x - IL.serra[0], z - IL.serra[1]) + (ilFb(x * 7e-3, z * 7e-3 + 3) - 0.5) * 130 * c;
}
/** Carimba numa grade a menor distância até uma linha (só perto dela). */
function ilRisca(A, Q, P, pts, R) {
  const M = IL.M;
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R + M) / P)), i1 = Math.min(Q - 1, Math.ceil((Math.max(ax, bx) + R + M) / P)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R + M) / P)), j1 = Math.min(Q - 1, Math.ceil((Math.max(az, bz) + R + M) / P));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * P - M - ax, z = j * P - M - az, t = clamp((x * dx + z * dz) / l, 0, 1), d = Math.hypot(x - dx * t, z - dz * t), o = j * Q + i;
      if (d < A[o]) A[o] = d;
    }
  }
}
/** Gera o relevo inteiro em fatias. P = metros por célula. Devolve {H, B, L, RD, TR}. */
function* ilGera(P) {
  const M = IL.M, Q = 2 * M / P + 1, T = Q * Q, H = new Float32Array(T), B = new Uint8Array(T), L = new Uint8Array(T), RD = new Float32Array(T).fill(200), TR = new Float32Array(T).fill(20);
  ilRisca(RD, Q, P, IL.rio, 200);
  yield 0.04;
  for (const t of IL.trilhas) ilRisca(TR, Q, P, t, 14);
  yield 0.06;
  const [vx, vz] = IL.vulcao, [rx, rz] = IL.ruinas, [cx, cz] = IL.morro, [mx, mz, my] = IL.boca, [sx, sz] = IL.serra;
  for (let j = 0; j < Q; j++) {
    const z = j * P - M, v = z / 1e3;
    for (let i = 0; i < Q; i++) {
      const o = j * Q + i, x = i * P - M, u = x / 1e3;
      const d = Math.hypot(u / 0.88, v / 0.94) + (ilFb(u * 2.4 + 5, v * 2.4 + 9) - 0.5) * 0.4;
      const s = (0.86 - d) * 900 + (ilFb(x * 0.011, z * 0.011 + 40) - 0.5) * 44;
      if (s < -260) {
        H[o] = -11;
        continue;
      }
      let b = 2, l = 0, h;
      const costa = smooth(0.5, 0.62, ilVn(x * 4e-3 + 3, z * 4e-3 + 8)) * smooth(520, 380, z);
      const plano = 1 - 0.6 * smooth(480, 700, z);
      if (s < 0) {
        h = Math.max(-11, IL.MAR + s * (0.05 + costa * 0.12) - 0.05);
        b = 0;
      } else {
        const praia = IL.MAR + s * 0.05;
        let base = 5.5 + Math.max(0, ilFb(x * 45e-4 + 3, z * 45e-4) - 0.36) * 60 * plano + (ilFb(x * 0.016, z * 0.016) - 0.5) * 8 * plano + (ilFb(x * 0.07, z * 0.07) - 0.5) * 1.7;
        base = Math.max(1.6, base);
        h = lerp$1(praia, base, lerp$1(smooth(26, 120, s), smooth(1, 20, s), costa));
        if (h < 2.4 && s < 70) b = 1;
      }
      // igapó: mata alagada, com ilhotas
      const dig = Math.hypot((x - IL.igapo[0]) / 250, (z - IL.igapo[1]) / 135) + (ilFb(x * 0.012, z * 0.012) - 0.5) * 0.3;
      if (dig < 1 && s > 20) {
        h = lerp$1(-1.75 + ilFb(x * 0.03, z * 0.03) * 3.3, h, smooth(0.62, 1, dig));
        if (dig < 0.88) b = 3;
      }
      // serra: paredão de topo reto
      let ds = 1e3;
      if (Math.abs(x - sx) < 330 && Math.abs(z - sz) < 330) {
        ds = ilSerraD(x, z);
        if (ds < 300) {
          const an = Math.atan2(z - sz, x - sx), rampa = an > 0.15 && an < 2.45, topoH = 78.5 + ilFb(x * 0.02, z * 0.02) * 5 - 2.5 + (ilFb(x * 0.09, z * 0.09) - 0.5) * 1.2;
          const k = rampa || Math.hypot(x - 325, z - 211) < 90 ? 1 : 1 - 0.42 * smooth(0.42, 0.6, ilVn(x * 0.011 + 7, z * 0.011));
          const f = k * (1 - smooth(174, 184, ds)) + (1 - k) * (1 - smooth(148, 158, ds));
          h += (1 - smooth(186, 292, ds)) * 11 + (1 - smooth(182, 204, ds)) * 5;
          h = lerp$1(h, topoH, f);
          if (ds < 262) b = 4;
          // rampa que sobe em volta do paredão, do sudoeste para o leste
          if (rampa) {
            const t = clamp((2.3 - an) / 1.95, 0, 1), y = lerp$1(17, topoH, t), w = Math.abs(ds - 187);
            const lado = smooth(4.2, 7.2, w) * (ds < 187 && t > 0.97 ? 0 : 1);
            if (an < 2.4) h = lerp$1(y, h, Math.max(lado, smooth(2.3, 2.42, an)));
          }
          if (ds < 215) {
            const [e, q] = ilRioAlto(x, z);
            if (e < 12) h = Math.min(h, lerp$1(IL.nivAlto(q) - 1.9, h, smooth(-3, 4.5, e)));
          }
        }
      }
      // vulcão
      const dx = x - vx, dz = z - vz, dr = Math.hypot(dx, dz) / IL.RV;
      if (dr < 1.22) {
        const dv = dr + (ilFb(x * 9e-3 + 1, z * 9e-3) - 0.5) * (0.07 + 0.24 * smooth(0.45, 0.9, dr)), an = Math.atan2(dz, dx);
        if (dv < 1.05) {
          const e = -7 + 11 * smooth(1.05, 0.86, dv) + ilCone(dv) + ilFb(x * 0.02, z * 0.02) * 7 * smooth(0.1, 0.3, dv) + Math.abs(ilVn(an * 9 + ilFb(x * 0.01, z * 0.01) * 2, dv * 2) - 0.5) * 16 * smooth(0.2, 0.4, dv) * smooth(1, 0.7, dv);
          h = Math.max(h, e);
          if (dv < 0.9) b = 7;
          if (dv < 0.172) {
            const f = 1 - smooth(0.128, 0.17, dv);
            h = lerp$1(h, IL.LAVA_CRATERA, f);
            l = f;
          }
          if (dv > 0.12 && dv < 0.88) for (const a of [1.35, 2.5, 0.2]) {
            const w = Math.abs(an - a - (ilVn(dv * 5.5 + a * 7, 2) - 0.5) * 0.7) * dv, g = 0.021 + 0.016 * dv, f = (1 - smooth(g * 0.55, g * 1.45, w)) * (1 - smooth(0.81, 0.87, dv));
            if (f > 0) {
              l = Math.max(l, f);
              h += f * 1.4 - 5 * f * (1 - f);
            }
          }
        }
      }
      // morro da caverna; a boca abre para o leste
      const a = x - cx, c = z - cz, R0 = Math.hypot(a, c) + (ilVn(x * 0.014, z * 0.014) - 0.5) * 46;
      if (R0 < 128 && ds > 260) {
        h = Math.max(h, 9 + 33 * Math.sqrt(Math.max(0, 1 - (R0 / 128) ** 2)) + ilFb(x * 0.035, z * 0.035) * 5);
        b = 5;
      }
      const e = x - mx, w = Math.abs(z - mz);
      if (e > -46 && e < 60 && w < 40) {
        if (e < 0) h = Math.min(h, Math.max(my + 7.6 - e * 0.7 + Math.max(0, w - 7) * 0.8, 9));
        else h = lerp$1(my, h, Math.max(smooth(5, 16, w - e * 0.12), smooth(20, 56, e)));
        if (e < 0 && e >= -2.1 * P) h = Math.max(h, my + 7);
      }
      // ruínas
      const rr = Math.hypot(x - rx, z - rz);
      if (rr < 125) {
        h = lerp$1(14, h, smooth(78, 125, rr + (ilVn(x * 0.03, z * 0.03) - 0.5) * 20));
        if (rr < 104) b = 6;
      }
      for (const q of IL.vilas) {
        const D = Math.hypot(x - q.x, z - q.z);
        if (D < q.r + 16) h = lerp$1(q.h, h, smooth(q.r * 0.9, q.r + 16, D));
      }
      // rio de baixo: leito fundo, vau na trilha e poço da cachoeira
      const rd = RD[o], rw = 11 + 6 * ilVn(x * 0.013, 3) + (b === 3 ? 5 : 0);
      if (rd < rw + 46 && s > -60) {
        const vau = 1 - smooth(9, 18, Math.abs(x - 60)), fundo = lerp$1(-4.1 + ilVn(x * 0.05, z * 0.05), -0.95, vau);
        const leito = lerp$1(fundo, IL.MAR + 0.1, smooth(rw * 0.25, rw, rd)), margem = lerp$1(IL.MAR + 0.1, Math.max(h, 0.1), smooth(rw, rw + (ds < 205 ? 12 : 34), rd));
        h = s < 0 ? Math.min(h, leito) : rd < rw ? Math.min(h, leito) : Math.min(h, margem);
        if (b === 2 && rd < rw + 18) b = 3;
      }
      const pc = Math.hypot(x - 313, z - 211);
      if (pc < 25 && x < 331) h = Math.min(h, lerp$1(-5.5, h, smooth(13, 25, pc)));
      H[o] = h;
      B[o] = b;
      L[o] = l * 255;
      if (l > 0.02 || h < IL.MAR + 0.2 || b === 0) TR[o] = 20;
    }
    if ((j & 15) === 15) yield 0.06 + 0.9 * j / Q;
  }
  return { P, Q, H, B, L, RD, TR };
}
IL.mapa = null;
IL.tarefa = null;
/** Faz um pouco do relevo (ms de orçamento). Devolve true quando está pronto. */
function ilTrabalha(ms) {
  if (IL.mapa) return true;
  IL.tarefa ??= ilGera(IL.P);
  const t0 = performance.now();
  for (; ; ) {
    const r = IL.tarefa.next();
    if (r.done) {
      IL.mapa = r.value;
      IL.tarefa = null;
      return true;
    }
    IL.andamento = r.value;
    if (performance.now() - t0 > ms) return false;
  }
}
/* --- caverna: planta em grade de 1 m (e = quantos metros para dentro da parede) --- */
const ILC = (() => {
  const [mx, mz, my] = IL.boca, p = (x, z, y, r, t) => ({ x: mx + x, z: mz + z, y: my + y, r, t });
  const N = {
    fora: p(9, 0, 0, 4.1, 4.4), boca: p(-8, 0, -0.6, 4.1, 4.4), desce: p(-28, 0, -5, 3.7, 4.2), curva: p(-54, -9, -13, 3.6, 4.2), entra: p(-68, 4, -17.5, 3.8, 4.4), ferroE: p(-78, 5, -19, 4, 5),
    ferro: p(-94, 3, -19.5, 17, 12), sai: p(-109, 0, -19.5, 3.9, 4.6), chega: p(-131, -7, -27, 3.8, 4.4), lagoE: p(-143, -4, -28.5, 4, 5),
    lago: p(-160, -1, -29, 17.5, 13), passa: p(-176, 2, -29, 3.9, 4.6), fenda: p(-197, 8, -37, 3.8, 4.4), lavaE: p(-208, 6, -39.5, 4, 5), lava: p(-224, 3, -40, 16, 12),
    desvio: p(-92, -13, -19.5, 3.7, 4.4), volta1: p(-96, -33, -25, 3.6, 4.2), volta2: p(-112, -48, -32, 3.6, 4.2), cristE: p(-126, -53, -36.5, 3.9, 5), cristal: p(-141, -55, -37, 14, 11)
  };
  const T = [["fora", "boca"], ["boca", "desce"], ["desce", "curva"], ["curva", "entra"], ["entra", "ferroE"], ["sai", "chega"], ["chega", "lagoE"], ["passa", "fenda"], ["fenda", "lavaE"], ["desvio", "volta1"], ["volta1", "volta2"], ["volta2", "cristE"]].map(([a, b]) => [N[a], N[b]]);
  const S = ["ferro", "lago", "lava", "cristal"].map((k) => N[k]);
  const x0 = mx - 250, z0 = mz - 78, W = 262, D = 108, E = new Float32Array(W * D), F = new Float32Array(W * D), Y = new Float32Array(W * D);
  const LX = N.lago.x + 1, LZ = N.lago.z, PX = N.lava.x - 4, PZ = N.lava.z;
  const o = { N, T, x0, z0, W, D, E, F, Y, topo: my + 5, LX, LZ, LR: 11.5, LN: N.lago.y - 0.45, PX, PZ, PR: 8, PN: N.lava.y - 0.7, feito: false };
  o.faz = () => {
    if (o.feito) return;
    o.feito = true;
    const lim = (a) => Math.exp(-0.75 * Math.max(-7, a));
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
      const x = x0 + i, z = z0 + j;
      let m = 60, w = 0, y = 0, t = 0;
      const soma = (d, yy, tt) => {
        const h = Math.max(0, 3 - Math.abs(m - d)) / 3;
        m = Math.min(m, d) - h * h * 0.75;
        const q = lim(d);
        w += q;
        y += q * yy;
        t += q * tt;
      };
      for (const [a, b] of T) {
        const dx = b.x - a.x, dz = b.z - a.z, k = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
        soma(Math.hypot(x - a.x - dx * k, z - a.z - dz * k) - lerp$1(a.r, b.r, k), lerp$1(a.y, b.y, k), lerp$1(a.t, b.t, k));
      }
      for (const s of S) soma(Math.hypot(x - s.x, z - s.z) - s.r + (ilVn(x * 0.16, z * 0.16) - 0.5) * 5, s.y, s.t);
      const k = j * W + i, e = -m - (ilVn(x * 0.3 + 5, z * 0.3) - 0.5) * 1.1 * smooth(mx - 2, mx - 14, x);
      E[k] = e;
      let f = y / w + (ilFb(x * 0.12, z * 0.12) - 0.5) * 0.9 * smooth(mx - 4, mx - 20, x);
      const teto = f + 2.9 + (t / w - 2.9) * (1 - Math.exp(-Math.max(0, e) / (t / w > 7 ? 5 : 1.6))) + (ilFb(x * 0.2 + 30, z * 0.2) - 0.5) * 1.6;
      const dl = Math.hypot(x - LX, (z - LZ) * 1.05) + (ilVn(x * 0.25, z * 0.25) - 0.5) * 3;
      f -= 3.4 * (1 - smooth(6, 12.5, dl));
      const dp = Math.hypot(x - PX, z - PZ);
      f -= 1.9 * (1 - smooth(6.5, 9.5, dp));
      F[k] = f;
      Y[k] = teto;
    }
  };
  const le = (A, x, z) => {
    const u = clamp(x - x0, 0, W - 1.001), v = clamp(z - z0, 0, D - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i;
    return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + W] * (1 - a) + A[k + W + 1] * a) * b;
  };
  o.caixa = (x, z) => x > x0 && x < mx && z > z0 && z < z0 + D - 1;
  o.e = (x, z) => le(E, x, z);
  o.chao = (x, z) => le(F, x, z);
  o.teto = (x, z) => le(Y, x, z);
  /** (x,z) visto da altura y é dentro da caverna? */
  o.sob = (x, z, y, folga = 1.6) => y < o.topo && o.caixa(x, z) && o.e(x, z) > -folga && y < o.teto(x, z) + 1;
  /** Empurra um círculo para dentro das paredes. */
  o.empurra = (p, r) => {
    for (let k = 0; k < 3; k++) {
      const f = r + 0.3 - o.e(p.x, p.z);
      if (f <= 0) return;
      const gx = o.e(p.x + 0.7, p.z) - o.e(p.x - 0.7, p.z), gz = o.e(p.x, p.z + 0.7) - o.e(p.x, p.z - 0.7), l = Math.hypot(gx, gz) || 1;
      p.x += gx / l * Math.min(f, 1);
      p.z += gz / l * Math.min(f, 1);
    }
  };
  return o;
})();
/* --- pirâmide das ruínas (parte do chão: dá para subir pela escada da frente) --- */
IL.pir = { x: -500, z: -286, b: 21, y: 14, d: 3, n: 6, a: 2.8 };
function ilPir(x, z) {
  const P = IL.pir, p = Math.abs(x - P.x), q = z - P.z, m = Math.max(p, Math.abs(q));
  let h = -99;
  if (m < P.b) h = P.y + P.d * Math.min(P.n, Math.floor((P.b - m) / P.a) + 1);
  const L = P.b + 6;
  if (p < 3 && q > 3 && q < L) h = Math.max(h, P.y + Math.min(P.d * P.n, (L - q) / (L - 7.2) * P.d * P.n));
  return h;
}
/* --- relevo do jogo --- */
const ilHF = HeightField;
class ILHeight extends ilHF {
  constructor(cfg) {
    super(cfg);
    ilTrabalha(1e9);
    ILC.faz();
    this.m = IL.mapa;
    this.sites = placeSites(this);
  }
  ilha = true;
  /** Altura de quem pergunta: embaixo do teto da caverna vale o chão da caverna. */
  yRef = 1e9;
  surf(x, z) {
    const { H, P, Q } = this.m, u = (x + IL.M) / P, v = (z + IL.M) / P;
    if (!(u >= 0 && v >= 0 && u < Q - 1 && v < Q - 1)) return -11;
    const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * Q + i;
    let h = a + b <= 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + Q] - H[k]) * b : H[k + Q + 1] + (H[k + Q] - H[k + Q + 1]) * (1 - a) + (H[k + 1] - H[k + Q + 1]) * (1 - b);
    if (x > -522 && x < -478 && z > -308 && z < -258) h = Math.max(h, ilPir(x, z));
    return h;
  }
  sub(x, z) {
    return this.yRef < ILC.topo && ILC.sob(x, z, this.yRef);
  }
  raw(x, z) {
    return this.surf(x, z);
  }
  H(x, z) {
    return this.yRef < ILC.topo && ILC.sob(x, z, this.yRef) ? ILC.chao(x, z) : this.surf(x, z);
  }
  /** Nível da água naquele ponto: mar/rio, rio do alto da serra ou lago da caverna. */
  nivel(x, z) {
    if (this.yRef < ILC.topo && ILC.sob(x, z, this.yRef)) return Math.hypot(x - ILC.LX, z - ILC.LZ) < 15 ? ILC.LN : IL.SEM;
    if (x > 300 && x < 606 && z > 196 && z < 322 && this.surf(x, z) > 66) {
      const [e, s] = ilRioAlto(x, z);
      if (e < 2.5) return IL.nivAlto(s);
    }
    return IL.MAR;
  }
  waterDepth(x, z) {
    return this.nivel(x, z) - this.H(x, z);
  }
  isWater(x, z) {
    return this.H(x, z) < this.nivel(x, z);
  }
  gr(A, x, z) {
    const { P, Q } = this.m, i = clamp(Math.round((x + IL.M) / P), 0, Q - 1), j = clamp(Math.round((z + IL.M) / P), 0, Q - 1);
    return A[j * Q + i];
  }
  riverX() {
    return -2e3;
  }
  riverDist(x, z) {
    return this.gr(this.m.RD, x, z);
  }
  /** 0..1: quanto o ponto é lava (na camada de quem pergunta). */
  lava(x, z) {
    if (this.sub(x, z)) return Math.hypot(x - ILC.PX, z - ILC.PZ) < ILC.PR ? 1 : 0;
    return this.gr(this.m.L, x, z) / 255;
  }
  /** Região (0 a 8) com beiradas irregulares. */
  bio(x, z) {
    return this.gr(this.m.B, x + (ilVn(x * 0.07, z * 0.07) - 0.5) * 16, z + (ilVn(x * 0.07 + 9, z * 0.07) - 0.5) * 16);
  }
}
HeightField = class extends ilHF {
  constructor(cfg) {
    if (cfg.id === "ilha") return new ILHeight(cfg);
    super(cfg);
  }
};
IL.regiao = (x, z) => {
  const hf = IL.jogo?.world.hf;
  return !hf?.ilha ? "" : IL.NOMES[hf.sub(x, z) ? 8 : hf.gr(hf.m.B, x, z)];
};
IL.chao = (g, x, z, y) => ilCtx(g.world.hf, x, y, z, () => g.world.hf.H(x, z));
/** Roda fn com a altura e a água do ponto de vista de (x,y,z). */
function ilCtx(hf, x, y, z, fn) {
  if (!hf.ilha) return fn();
  const y0 = hf.yRef, a0 = IL.agua;
  hf.yRef = y;
  IL.agua = hf.nivel(x, z);
  try {
    return fn();
  } finally {
    hf.yRef = y0;
    IL.agua = a0;
  }
}
/** Campo aberto (cavalos, emas) no meio da mata: 0..1. */
const ilCampo = (x, z) => smooth(0.6, 0.7, ilVn(x * 42e-4 + 11, z * 42e-4 + 4)) * smooth(560, 460, z);
/* --- mapa na lista (o primeiro) --- */
MAPS.unshift({
  id: "ilha",
  name: "Ilha do MineARK",
  tagline: "2 km de ilha, sete regiões e uma caverna",
  description: "Você acorda na Praia do Naufrágio. Quanto mais longe dela, melhor o material e maior o perigo: mata fechada, igapó, serra com cachoeira, caverna, ruínas e um vulcão ativo.",
  seed: 777,
  half: 1e3,
  get water() {
    return IL.agua;
  },
  hillAmp: 10,
  hillFreq: 0.01,
  river: { x0: 0, a1: 0, f1: 0, a2: 0, f2: 0, width: 13 },
  treeDensity: 1,
  treeStyles: ["tropical", "tropical", "emergente", "palmeira"],
  palette: { grassA: 6269e3, grassB: 4164139, grassC: 2844710, sand: 15325594, rock: 9341824, dirt: 9399363 },
  sky: { day: 3114720, horizon: 11985144, dusk: 15764042, night: 462111 },
  fogDensity: 85e-4,
  villages: [{ kind: "habitada", name: "Aldeia Ybytu", people: "Povo do Rio" }, { kind: "abandonada", name: "Ruínas de Itaoca" }],
  fauna: "Mais de 60 espécies, cada uma na sua região",
  species: []
});
{
  const vale = MAPS.find((m) => m.id === "vale"), ps = placeSites, gr = generateResources, gd = generateDecorative, po = populate, fs = findSpawn, bt = buildTerrain, ho = habitatOk;
  IL.mapaPadrao = vale;
  placeSites = function(hf) {
    if (!hf.ilha) return ps(hf);
    return hf.sites = IL.vilas.map((v, index) => ({ kind: v.kind, name: v.name, x: v.x, z: v.z, r: v.r, h: v.h, index }));
  };
  generateResources = (hf) => hf.ilha ? [] : gr(hf);
  generateDecorative = (hf, a, b) => hf.ilha ? [] : gd(hf, a, b);
  populate = (hf, t, m, s) => hf.ilha ? [] : po(hf, t, m, s);
  buildTerrain = (hf, a, dry) => hf.ilha ? new ILChao(hf, dry).group : bt(hf, a, dry);
  findSpawn = function(hf, seed, blocked = () => false) {
    if (!hf.ilha) return fs(hf, seed, blocked);
    const r = makeRng(seed), y0 = hf.yRef;
    hf.yRef = 1e9;
    let o = { x: 14, z: 866 };
    for (let i = 0; i < 400; i++) {
      const x = -60 + r() * 150, z = 838 + r() * 56, y = hf.surf(x, z);
      if (y < 0.6 || y > 2.6 || hf.slope(x, z) > 0.4 || blocked(x, z) || Math.hypot(x - IL.navio[0], z - IL.navio[1]) < 14) continue;
      o = { x, z };
      break;
    }
    hf.yRef = y0;
    return { ...o, reason: "praia", tries: 1 };
  };
  habitatOk = function(hf, sp, x, z) {
    if (!hf.ilha) return ho(hf, sp, x, z);
    if (!hf.inside(x, z, 20)) return false;
    if (hf.sub(x, z)) return ILC.e(x, z) > 1 && hf.waterDepth(x, z) < 0.3 && hf.lava(x, z) < 0.5;
    for (const s of hf.sites) if (dist(s.x, s.z, x, z) < s.r + 12) return false;
    const d = hf.waterDepth(x, z);
    switch (sp.habitat) {
      case "agua":
        return d > sp.minDepth + 0.2;
      case "margem":
        if (d > -0.3) return false;
        for (let k = 0; k < 8; k++) if (hf.isWater(x + Math.cos(k * TAU / 8) * 11, z + Math.sin(k * TAU / 8) * 11)) return true;
        return false;
      case "ceu":
        return true;
      default:
        return d < -0.4 && hf.slope(x, z) < 1 && hf.lava(x, z) < 0.02;
    }
  };
}
IL.navio = [64, 899];
IL.abrigo = [-4, 846];
/* ---------- texturas e materiais ---------- */
const ilRGB = (n) => {
  const c = new Color(n);
  return [c.r, c.g, c.b];
};
const ilMix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const IL_COR = {};
for (const [k, v] of Object.entries({ areia: 15913120, molhada: 12954230, fundo: 2584449, grama: 6268991, grama2: 3438639, folhas: 4865826, campo: 9087050, lodo: 6122296, barro: 10123852, rocha: 9275265, cinza: 5524808, cinza2: 3287852, lama: 8020558, pedra: 10263680, musgo: 6718015, trilha: 10320472 })) IL_COR[k] = ilRGB(v);
let ilGraoT = null;
function ilGrao() {
  if (ilGraoT) return ilGraoT;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d"), im = g.createImageData(128, 128);
  for (let i = 0; i < 16384; i++) {
    const x = i % 128, y = i >> 7, v = (ilFb(x * 0.12, y * 0.12) * 0.6 + ilVn(x * 0.7, y * 0.7) * 0.25 + ilHs(x, y) * 0.15) * 255;
    im.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  ilGraoT = new CanvasTexture(c);
  ilGraoT.wrapS = ilGraoT.wrapT = MirroredRepeatWrapping;
  return ilGraoT;
}
const ilU = { tT: { value: null }, tL: { value: null }, uT: { value: 0 }, uDia: { value: 1 }, uLamp: { value: new Vector4() }, uFogo: { value: new Vector4() } };
const IL_TRI = "float tri(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(tT,p.zy*.12).r*w.x+texture2D(tT,p.xz*.12).r*w.y+texture2D(tT,p.xy*.12).r*w.z;}\n";
const IL_LAVA = `
vec2 h2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec2 placa(vec2 x){vec2 n=floor(x),f=fract(x);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=g+.15+.7*h2(n+g)-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(b)-sqrt(a),sqrt(a));}
float ru(vec2 p){return texture2D(tT,p).r;}
vec3 calor(float t){vec3 c=mix(vec3(.055,.028,.026),vec3(.42,.035,.012),smoothstep(.08,.34,t));c=mix(c,vec3(1.,.27,.02),smoothstep(.3,.6,t));c=mix(c,vec3(1.,.66,.14),smoothstep(.58,.86,t));return mix(c,vec3(1.,.95,.62),smoothstep(.86,1.15,t));}
float rio(float c,float s,float meio){vec2 w=vec2(ru(vec2(c,s-uT*1.5)*.05),ru(vec2(s-uT*1.5,c)*.05+.4))-.5;
 vec2 p=vec2(c*.95,(s-uT*1.5)*.5)+w*1.5;vec2 v=placa(p),v2=placa(p*2.3+7.);
 float racha=1.-smoothstep(.0,.2,v.x),fina=1.-smoothstep(.0,.13,v2.x);
 float veia=ru(vec2(c*.09,(s-uT*3.4)*.022))+.5*ru(vec2(c*.2+.3,(s-uT*3.4)*.05));
 float pulso=smoothstep(.62,1.,sin((s-uT*3.)*.27+2.5*ru(vec2(c*.03,s*.01)))*.5+.5);
 float t=.1+racha*.62+fina*.2+(veia-.72)*1.5*meio+pulso*.34*meio+.2*meio;
 return t+.28*exp(-max(0.,s)*.03)-.1*(1.-meio)-.12*v.y;}
float poco(vec2 x){vec2 w=vec2(ru(x*.03+uT*.004),ru(x.yx*.03-uT*.005))-.5;vec2 v=placa(x*.42+w*2.6+vec2(uT*.05,uT*.03));
 float b=ru(x*.05+vec2(uT*.011,-uT*.008));return .16+(1.-smoothstep(.0,.2,v.x))*.72+(b-.5)*1.1+.12*sin(uT*.9+x.x*.5);}
`;
/** Encaixa trechos num material do three (r170): frag mexe na cor antes da luz; fim, na cor pronta da tela. */
function ilMat(m, frag, fim, tag, extra = "") {
  const V = "varying vec3 vWP;varying vec3 vWN;varying vec3 vA;\n";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ilU);
    s.vertexShader = "attribute vec3 aA;\n" + V + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
 vec4 wq=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wq=instanceMatrix*wq;
 #endif
 vWP=(modelMatrix*wq).xyz;vWN=mat3(modelMatrix)*vec3(normal);vA=aA;`);
    s.fragmentShader = "uniform sampler2D tT;uniform sampler2D tL;uniform float uT;uniform float uDia;uniform vec4 uLamp;uniform vec4 uFogo;\n" + V + IL_TRI + extra + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + frag).replace("#include <fog_fragment>", fim + "\n#include <fog_fragment>");
  };
  m.customProgramCacheKey = () => "il_" + tag;
  return m;
}
const IL_MATS = {};
function ilMats(dry) {
  const k = dry ? "seco" : "cheio";
  if (IL_MATS[k]) return IL_MATS[k];
  ilU.tT.value = ilGrao();
  const o = IL_MATS[k] = {};
  const lavaSeca = `{float l=smoothstep(.35,.55,vA.x);float q=.5+.5*sin(vWP.x*.35+vWP.z*.23+sin(vWP.z*.4-uT*.8)*1.5-uT*.7);vec3 lc=mix(vec3(.78,.13,.02),vec3(1.,.62,.12),q);gl_FragColor.rgb=mix(gl_FragColor.rgb,lc,l);}`;
  const [vx, vz] = IL.vulcao;
  // chão: cor por vértice, rocha em camadas onde é íngreme, lava (vA.x)
  o.chao = dry ? ilMat(new MeshLambertMaterial({ vertexColors: true, color: 13421772 }), `vec3 nn=normalize(vWN);float st=smoothstep(.22,.42,1.-nn.y)*vA.y;float bd=.5+.5*sin(vWP.y*.55+vWP.x*.03);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.165,.15),vec3(.36,.23,.145),bd),st);`, lavaSeca, "chao_seco") : ilMat(new MeshLambertMaterial({ vertexColors: true }), `vec3 nn=normalize(vWN);float g=tri(vWP*1.7,nn)*.5+tri(vWP*.31,nn)*.5;float st=smoothstep(.2,.4,1.-nn.y)*vA.y;
 float bd=.5+.5*sin(vWP.y*.62+sin(vWP.x*.05+vWP.z*.04)*1.6+g*4.);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.19,.155,.14),vec3(.39,.235,.14),bd),st);diffuseColor.rgb*=.4+1.2*g;`, `{float lb=ru(vWP.xz*.03+vWP.y*.02)-.5;float l=smoothstep(.42,.52,vA.x+lb*.3);
 if(vA.x>.02){vec2 d=vWP.xz-vec2(${vx.toFixed(1)},${vz.toFixed(1)});float r=length(d),k=vWP.y<0.?0.:smoothstep(52.,66.,r),t=0.;
 if(l>0.){if(k<1.)t+=poco(vWP.xz*.42)*(1.-k);if(k>0.){float a=atan(d.y,d.x);a-=a<.78?.2:a<1.92?1.35:2.5;t+=rio(a*r*.42,r*.5,smoothstep(.55,.95,vA.x))*k;}}
 vec3 lc=calor(t);gl_FragColor.rgb+=vec3(.62,.15,.02)*smoothstep(.03,.42,vA.x)*(1.-l)*(.75+.25*sin(uT*1.3+r*.1));gl_FragColor.rgb=mix(gl_FragColor.rgb,lc,l);}}`, "chao", IL_LAVA);
  // longe: só cor por vértice e lava simples
  o.longe = ilMat(new MeshLambertMaterial({ vertexColors: true }), dry ? "diffuseColor.rgb*=.8;" : "diffuseColor.rgb*=.95;", lavaSeca.replace("vA.x", "texture2D(tL,(vWP.xz+1024.)/2050.).r").replace(/float q=.*?;/, "float q=smoothstep(.3,.72,texture2D(tT,vWP.xz*.017+vec2(uT*.004,-uT*.006)).r);"), "longe" + k);
  // parede da caverna: luz calculada por vértice, mais a luz do dia na boca (vA), a tocha e a fogueira
  const luz = `vec3 nn=normalize(vWN);vec3 lp=uLamp.xyz-vWP;float ld=length(lp);float lf=uLamp.w*pow(max(0.,1.-ld/21.),2.)*(.35+.65*max(0.,dot(nn,lp/ld)));vec3 fp=uFogo.xyz-vWP;float fd=length(fp);lf+=uFogo.w*pow(max(0.,1.-fd/24.),2.)*(.35+.65*max(0.,dot(nn,fp/fd)));`;
  o.cava = ilMat(new MeshBasicMaterial({ vertexColors: true }), "", luz + (dry ? "float g=.5;" : "float g=tri(vWP*1.4,nn)*.6+tri(vWP*.4,nn)*.4;") + `gl_FragColor=vec4((vColor.rgb+vA*uDia+vec3(.66,.52,.38)*lf)*(.35+1.3*g),1.);`, "cava" + k);
  o.prop = ilMat(new MeshBasicMaterial({ vertexColors: true }), "", luz + `gl_FragColor.rgb=vColor.rgb*(1.+lf*3.);`, "prop");
  o.agua = ilMat(new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }), `float c=vA.x,q=vA.y-uT,cai=vA.z;
 float w=texture2D(tT,vec2(c*.06+.2,q*.05)).r-.5;float n1=texture2D(tT,vec2(c*.13+w*.12,q*.11)).r,n2=texture2D(tT,vec2(c*.34+.5+w*.1,q*.2)).r;
 float fio=texture2D(tT,vec2(c*.55+w*.05,q*.16+.3)).r;float beira=smoothstep(.45,.95,abs(c)+(n2-.5)*.5);
 vec3 rioC=mix(vec3(.03,.2,.28),vec3(.09,.45,.52),n1);rioC=mix(rioC,vec3(.72,.91,1.),max(smoothstep(.6,.74,n2)*.5,beira*.25));
 float br=smoothstep(.3,.66,fio*.6+n2*.4);vec3 queC=mix(vec3(.1,.5,.86),vec3(.95,.99,1.),br);
 diffuseColor.rgb=mix(rioC,queC,cai);diffuseColor.a=mix(.84,.78+.22*br,cai)*(1.-cai*smoothstep(.72,1.,abs(c)+(fio-.5)*.7));`, `gl_FragColor.rgb+=vec3(.5,.8,1.)*(.02+.2*vA.z)*uDia;`, "agua");
  o.espuma = ilMat(new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }), `vec2 e=vA.xy;float d=length(e*vec2(1.35,1.));float n=texture2D(tT,e*.55+vec2(-uT*.09,uT*.03)).r,m=texture2D(tT,e*1.3+vec2(uT*.12,-uT*.1)).r;
 float ferve=smoothstep(.62,.12,d+(n-.5)*.7);float an=smoothstep(.72,1.,sin(d*17.-uT*4.2+n*5.))*smoothstep(1.,.45,d)*smoothstep(.2,.4,d);
 diffuseColor.rgb=vec3(.9,.97,1.);diffuseColor.a=clamp(ferve*(.45+.9*m)+an*.42,0.,.95)*smoothstep(1.,.8,d);`, "", "espuma");
  return o;
}
/* ---------- relevo desenhado em pedaços ---------- */
/** Cor do chão num ponto. ny = quanto a face olha para cima; b = região. */
function ilCorChao(hf, x, z, h, b, tr) {
  const C = IL_COR, n = ilFb(x * 0.018 + 40, z * 0.018 + 40), n2 = ilVn(x * 0.13 + 7, z * 0.13);
  const sec = ilCampo(x, z);
  let g = ilMix(C.grama2, C.grama, smooth(0.3, 0.68, n));
  g = ilMix(g, C.folhas, smooth(0.5, 0.78, ilFb(x * 0.03 + 7, z * 0.03)) * 0.42 * (1 - sec));
  if (sec > 0) g = ilMix(g, C.campo, sec * 0.75);
  let c = g;
  const W = IL.MAR;
  if (h < W) return ilMix(b === 3 || b === 2 ? C.lodo : C.molhada, C.fundo, smooth(W - 0.2, W - 4.5, h));
  if (b === 3) c = ilMix(C.barro, g, smooth(W + 0.2, W + 1.5, h + n2 * 0.5));
  else if (b === 4) {
    c = ilMix(g, C.rocha, smooth(0.5, 0.68, n) * 0.75);
    if (h > 60) {
      c = ilMix(c, C.campo, 0.25);
      if (x > 290 && x < 610 && z > 190 && z < 330) {
        const e = ilRioAlto(x, z)[0];
        c = ilMix(ilMix([0.147, 0.133, 0.09], C.barro, n), c, smooth(-0.5, 3, e));
      }
    }
  } else if (b === 5) c = ilMix(g, C.rocha, smooth(0.42, 0.62, n) * 0.8);
  else if (b === 6) c = ilMix(C.pedra, C.musgo, smooth(0.35, 0.6, n));
  else if (b === 7) c = ilMix(g, ilMix(C.cinza2, C.cinza, n), smooth(12, 34, h + n * 18));
  if (tr < 6) c = ilMix(c, C.trilha, smooth(2.6, 0.9, tr + (n2 - 0.5) * 1.6) * (b === 1 ? 0.25 : 0.8));
  for (const q of IL.vilas) {
    const d = Math.hypot(x - q.x, z - q.z);
    if (d < q.r + 4) c = ilMix(c, C.barro, smooth(q.r + 3, q.r * 0.4, d) * (q.kind === "habitada" ? 0.7 : 0.35) * (0.6 + n2 * 0.6));
  }
  if (b === 6 || b === 4 && h > 20) return c;
  if (b === 3 || b === 2) return ilMix(ilMix(C.lodo, C.lama, smooth(W, W + 0.5, h)), c, smooth(W + 0.3, W + 1.6, h + n2 * 0.9));
  return ilMix(ilMix(C.molhada, C.areia, smooth(W, W + 0.6, h)), c, smooth(W + (b === 1 ? 3 : 1.1), W + (b === 1 ? 4.4 : 2.6), h + n * 1.2));
}
const ilFirme = (b) => b === 7 ? 0.25 : b === 6 ? 0.35 : 1;
class ILChao {
  constructor(hf, dry) {
    this.hf = hf;
    this.mat = ilMats(dry).chao;
    this.group.name = "terrain";
    IL.chaoV = this;
    const i = [], n = 33;
    for (let b = 0; b < 32; b++) for (let a = 0; a < 32; a++) {
      const k = b * n + a;
      i.push(k, k + n, k + 1, k + n, k + n + 1, k + 1);
    }
    this.idx = new BufferAttribute(new Uint16Array(i), 1);
  }
  group = new Group();
  ped = /* @__PURE__ */ new Map();
  faz(cx, cz) {
    const { H, B, L, TR, Q, P } = this.hf.m, n = 33, p = new Float32Array(n * n * 3), N = new Float32Array(n * n * 3), c = new Float32Array(n * n * 3), a = new Float32Array(n * n * 3);
    const at = (i, j) => H[Math.min(Q - 1, Math.max(0, j)) * Q + Math.min(Q - 1, Math.max(0, i))];
    const I0 = (cx * 64 + IL.M) / P, J0 = (cz * 64 + IL.M) / P;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const I = Math.min(Q - 1, I0 + i), J = Math.min(Q - 1, J0 + j), k = J * Q + I, o = (j * n + i) * 3, x = I * P - IL.M, z = J * P - IL.M, h = H[k];
      const e = at(I + 1, J) - at(I - 1, J), f = at(I, J + 1) - at(I, J - 1), l = Math.hypot(e, 4, f), b = this.hf.bio(x, z);
      p[o] = x;
      p[o + 1] = h;
      p[o + 2] = z;
      N[o] = -e / l;
      N[o + 1] = 4 / l;
      N[o + 2] = -f / l;
      const q = ilCorChao(this.hf, x, z, h, b, TR[k]), v = 0.95 + ilHs(I, J) * 0.1;
      c[o] = q[0] * v;
      c[o + 1] = q[1] * v;
      c[o + 2] = q[2] * v;
      a[o] = L[k] / 255;
      a[o + 1] = h < IL.MAR ? 0.2 : ilFirme(b);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(p, 3));
    g.setAttribute("normal", new BufferAttribute(N, 3));
    g.setAttribute("color", new BufferAttribute(c, 3));
    g.setAttribute("aA", new BufferAttribute(a, 3));
    // furo da boca da caverna
    const [mx, mz] = IL.boca, X = cx * 64, Z = cz * 64;
    if (mx > X && mx <= X + 64 && mz + 4 > Z && mz - 4 < Z + 64) {
      const i = [], s = this.idx.array;
      for (let k = 0; k < s.length; k += 6) {
        const x = p[s[k] * 3], z = p[s[k] * 3 + 2];
        if (x >= mx - 4 && x < mx && z >= mz - 4 && z < mz + 4) continue;
        for (let q = 0; q < 6; q++) i.push(s[k + q]);
      }
      g.setIndex(i);
    } else g.setIndex(this.idx);
    g.computeBoundingSphere();
    const m = new Mesh(g, this.mat);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    return m;
  }
  /** Mantém os pedaços em volta do jogador; no máximo `quota` novos por vez. */
  segue(px, pz, R, quota) {
    const r = R + 46, c0 = Math.floor(px / 64), d0 = Math.floor(pz / 64), n = Math.ceil(r / 64), falta = [];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const cx = c0 + i, cz = d0 + j;
      if (cx < -16 || cz < -16 || cx > 15 || cz > 15) continue;
      const d = Math.hypot((cx + 0.5) * 64 - px, (cz + 0.5) * 64 - pz);
      if (d < r && !this.ped.has(cx + "," + cz)) falta.push([d, cx, cz]);
    }
    falta.sort((a, b) => a[0] - b[0]);
    for (const [, cx, cz] of falta.slice(0, quota)) {
      const m = this.faz(cx, cz);
      m.userData.c = [(cx + 0.5) * 64, (cz + 0.5) * 64];
      this.ped.set(cx + "," + cz, m);
      this.group.add(m);
    }
    for (const [k, m] of this.ped) if (Math.hypot(m.userData.c[0] - px, m.userData.c[1] - pz) > r + 70) {
      this.group.remove(m);
      m.geometry.index === this.idx && (m.geometry.index = null);
      m.geometry.dispose();
      this.ped.delete(k);
    }
    return falta.length;
  }
}
/* ---------- visão longe: a ilha inteira numa malha grosseira, com mar, céu, nuvens e fumaça ---------- */
class ILLonge {
  constructor(g) {
    this.g = g;
    const hf = g.world.hf, Q0 = g.Q, dry = !!Q0.dry, S = dry ? 32 : 16, n = 2048 / S + 1, { H, B, L, RD, TR, Q } = hf.m, st = S / 2, M = ilMats(dry);
    const alt = new Float32Array(n * n), cor = [];
    // máscara da lava por pixel: a malha daqui é grossa e serrilhava a beira
    ilU.tL.value ??= Object.assign(new DataTexture(L, Q, Q, RedFormat), { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * st * Q + i * st, x = i * S - 1024, z = j * S - 1024, b = B[k];
      let h = H[k], q = ilCorChao(hf, x, z, h, b, 20);
      const inc = i && j && i < n - 1 && j < n - 1 ? Math.hypot(H[k + st] - H[k - st], H[k + st * Q] - H[k - st * Q]) / (2 * S) : 0;
      // copa das árvores: levanta e escurece onde tem mata
      const mata = (b === 2 || b === 3 && h > 0.3 || b === 5 || b === 4 && h < 40 || b === 7 && h < 26) && h > 1.6 && RD[k] > 22 && inc < 0.8 ? 1 - ilCampo(x, z) : 0;
      if (mata > 0.4) {
        h += 4 + ilVn(i * 0.9, j * 0.9) * 7;
        q = ilMix(q, ilMix([0.022, 0.09, 0.02], [0.07, 0.21, 0.05], ilVn(i * 1.3, j * 1.3)), 0.85);
      }
      if (inc > 0.75 && b !== 7) q = ilMix(q, [0.27, 0.19, 0.14], smooth(0.75, 1.3, inc));
      alt[j * n + i] = h < IL.MAR ? Math.min(h, -3) : h;
      cor.push(q[0], q[1], q[2]);
    }
    const tl = 4, m = (n - 1) / tl;
    for (let tz = 0; tz < tl; tz++) for (let tx = 0; tx < tl; tx++) {
      const p = [], N = [], c = [], a = [], ix = [], w = m + 1;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) {
        const I = tx * m + i, J = tz * m + j, k = J * n + I, q = (u, v) => alt[clamp(J + v, 0, n - 1) * n + clamp(I + u, 0, n - 1)], e = q(1, 0) - q(-1, 0), f = q(0, 1) - q(0, -1), l = Math.hypot(e, 2 * S, f);
        p.push(I * S - 1024, alt[k], J * S - 1024);
        a.push(0, 0, 0);
        N.push(-e / l, 2 * S / l, -f / l);
        for (let s = 0; s < 3; s++) c.push(cor[k * 3 + s]);
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
        const k = j * w + i;
        if (Math.max(p[k * 3 + 1], p[(k + 1) * 3 + 1], p[(k + w) * 3 + 1], p[(k + w + 1) * 3 + 1]) < IL.MAR) continue;
        ix.push(k, k + w, k + 1, k + w, k + w + 1, k + 1);
      }
      if (!ix.length) continue;
      const o = new BufferGeometry();
      o.setAttribute("position", new Float32BufferAttribute(p, 3));
      o.setAttribute("normal", new Float32BufferAttribute(N, 3));
      o.setAttribute("color", new Float32BufferAttribute(c, 3));
      o.setAttribute("aA", new Float32BufferAttribute(a, 3));
      o.setIndex(ix);
      this.cena.add(new Mesh(o, M.longe));
    }
    this.cena.fog = g.gfx.fog;
    this.mar = new Mesh(new PlaneGeometry(7e3, 7e3).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: 1926810 }));
    this.mar.position.y = IL.MAR;
    this.cena.add(this.mar, this.sol, this.sol.target, this.hemi, g.sky.dome, g.sky.clouds);
    // queda d'água vista de longe
    const q = new Mesh(new PlaneGeometry(15, 76), new MeshBasicMaterial({ color: 13625596, side: DoubleSide }));
    q.position.set(317, 38, 211);
    q.rotation.y = -Math.PI / 2;
    this.cena.add(this.cai = q);
    const sk = g.sky;
    sk.R = 900;
    sk.cloudData.forEach((c, i) => {
      const k = i / 9 | 0, a = ilHs(k, 3), b = ilHs(k, 7);
      const j = i % 9, s = (20 + ilHs(i, 1) * 26) * (0.7 + ilHs(k, 5) * 0.8);
      c.x = (a * 2 - 1) * 900 + (ilHs(i, 11) - 0.5) * 120;
      c.z = (b * 2 - 1) * 900 + (ilHs(i, 13) - 0.5) * 90;
      c.y = 330 + ilHs(k, 9) * 70 + (j < 3 ? 0 : (j - 2) * 0.35 * s);
      c.s = s;
    });
    // fumaça e brasas do vulcão (material sem luz: pode trocar de cena sem recompilar)
    this.fum = new InstancedMesh(BOX$1, new MeshBasicMaterial({ color: 8553353, transparent: true, opacity: 0.42, depthWrite: false }), dry ? 14 : 30);
    this.bra = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshBasicMaterial({ fog: false }), dry ? 16 : 50);
    const K = new Color();
    for (let k = 0; k < this.bra.count; k++) this.bra.setColorAt(k, K.setRGB(1, 0.12 + ilHs(k, 1) * 0.25, 0.01 + ilHs(k, 2) * 0.05));
    this.fum.frustumCulled = this.bra.frustumCulled = false;
    this.cena.add(this.fum, this.bra);
    this.cam = new PerspectiveCamera(65, 1, 12, 3200);
  }
  cena = new Scene();
  sol = new DirectionalLight();
  hemi = new HemisphereLight();
  m = new Matrix4();
  v = new Vector3();
  s = new Vector3();
  q = new Quaternion();
  anda(t, px, pz) {
    const [vx, vz] = IL.vulcao, d = Math.hypot(px - vx, pz - vz), alvo = d < 260 ? this.g.gfx.scene : this.cena, y0 = IL.LAVA_CRATERA;
    if (this.fum.parent !== alvo) alvo.add(this.fum, this.bra);
    const nf = this.fum.count, nb = this.bra.count;
    for (let k = 0; k < nf; k++) {
      const u = (t * 0.035 + k / nf) % 1, s = (9 + u * 62) * (1 - smooth(0.75, 1, u));
      this.m.compose(this.v.set(vx + u * u * 240 + Math.sin(k * 4.1) * 22 * (1 - u), y0 + 8 + u * 250, vz + Math.cos(k * 2.7) * 22 - u * 60), this.q, this.s.set(s, s * 0.8, s));
      this.fum.setMatrixAt(k, this.m);
    }
    this.fum.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < nb; k++) {
      const D = 3.5 + ilHs(k, 3) * 2.5, w = t / D + ilHs(k, 4), c = Math.floor(w), u = (w - c) * D, a = ilHs(k, c) * TAU, v = 2 + ilHs(k, c + 9) * 9, y = y0 + (17 + ilHs(c, k) * 20) * u - 6.2 * u * u, s = y < y0 - 1 ? 1e-3 : (0.4 + ilHs(k, 7) * 0.8) * (1 - u / D * 0.6);
      this.m.compose(this.v.set(vx + Math.cos(a) * (6 + v * u), y, vz + Math.sin(a) * (6 + v * u)), this.q, this.s.setScalar(s));
      this.bra.setMatrixAt(k, this.m);
    }
    this.bra.instanceMatrix.needsUpdate = true;
  }
  desenha(r, cam) {
    const G2 = this.g.gfx, c = this.cam;
    c.position.copy(cam.position);
    c.quaternion.copy(cam.quaternion);
    if (c.aspect !== cam.aspect || c.fov !== cam.fov) {
      c.aspect = cam.aspect;
      c.fov = cam.fov;
      c.updateProjectionMatrix();
    }
    this.sol.color.copy(G2.sun.color);
    this.sol.intensity = G2.sun.intensity;
    this.sol.position.subVectors(G2.sun.position, G2.sun.target.position).multiplyScalar(5);
    this.hemi.color.copy(G2.hemi.color);
    this.hemi.groundColor.copy(G2.hemi.groundColor);
    this.hemi.intensity = G2.hemi.intensity;
    this.cai.visible = Math.hypot(c.position.x - 317, c.position.z - 211) > this.g.Q.viewDist + 70;
    this.cai.material.color.setRGB(0.5, 0.8, 1).multiplyScalar(ilU.uDia.value);
    this.fum.material.color.setRGB(0.1 + 0.2 * ilU.uDia.value, 0.09 + 0.19 * ilU.uDia.value, 0.09 + 0.2 * ilU.uDia.value);
    r.render(this.cena, c);
  }
}
/* Neblina da ilha: engrossa até a distância de visão, mas nunca tampa tudo: as montanhas aparecem ao longe. */
const IL_FOG0 = ShaderChunk.fog_fragment;
const IL_FOG = `#ifdef USE_FOG
	float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	if ( fogNear > 2.0 ) fogFactor = 0.5 * fogFactor + 0.34 * smoothstep( fogFar * 0.8, 1900.0, vFogDepth );
	#ifdef TONE_MAPPING
		vec3 ilFc = linearToOutputTexel( vec4( toneMapping( fogColor ), 1.0 ) ).rgb;
	#else
		vec3 ilFc = linearToOutputTexel( vec4( fogColor, 1.0 ) ).rgb;
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, ilFc, fogFactor );
#endif`;
/* ---------- caverna desenhada ---------- */
/** Pequeno construtor de caixas coloridas (tudo vira uma malha só). */
class ILPecas {
  p = [];
  n = [];
  c = [];
  /** cor, largura, altura, fundura, centro x, base y, centro z, giro */
  cx(cor, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, luz = null) {
    const g = new BoxGeometry(w, h, d).toNonIndexed();
    g.applyMatrix4(ILPecas.M.makeRotationFromEuler(ILPecas.E.set(rx, ry, rz)));
    this.poe(g, cor, x, y + h / 2, z, luz);
  }
  poe(g, cor, x, y, z, luz) {
    const a = g.attributes.position, b = g.attributes.normal, q = Array.isArray(cor) ? cor : ilRGB(cor);
    for (let i = 0; i < a.count; i++) {
      this.p.push(a.getX(i) + x, a.getY(i) + y, a.getZ(i) + z);
      this.n.push(b.getX(i), b.getY(i), b.getZ(i));
      const k = luz ? 0.7 + 0.3 * b.getY(i) + 0.12 * b.getX(i) : 1;
      for (let s = 0; s < 3; s++) this.c.push(q[s] * k * (luz ? luz[s] : 1));
    }
    g.dispose();
  }
  geo(aA = false) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.c, 3));
    if (aA) g.setAttribute("aA", new Float32BufferAttribute(new Float32Array(this.p.length), 3));
    g.computeBoundingSphere();
    return g;
  }
}
ILPecas.M = new Matrix4();
ILPecas.E = new Euler();
/** Cor de tela (0..1), sem conversão: usada onde a luz já vem calculada. */
const ilTela = (n) => [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
const ILG = {
  /** Luzes fixas da caverna (só entram no cálculo por vértice, não pesam na placa de vídeo). */
  luzes() {
    if (this.lz) return this.lz;
    const L = [], N = ILC.N, T = this.toc = [], add = (x, y, z, c, r, k) => {
      const q = ilTela(c);
      L.push([x, y, z, q[0] * k, q[1] * k, q[2] * k, r]);
    };
    const tocha = (a, b, t, lado) => {
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), x0 = a.x + dx * t, z0 = a.z + dz * t;
      let k = 1;
      while (k < 9 && ILC.e(x0 - dz / l * lado * k, z0 + dx / l * lado * k) > 0.75) k += 0.2;
      const x = x0 - dz / l * lado * k, z = z0 + dx / l * lado * k, y = ILC.chao(x, z);
      T.push([x, y, z]);
      add(x, y + 2.4, z, 16751688, 17, 1.05);
    };
    tocha(N.boca, N.desce, 0.1, 1);
    tocha(N.boca, N.desce, 0.75, -1);
    tocha(N.desce, N.curva, 0.35, 1);
    tocha(N.desce, N.curva, 0.8, -1);
    tocha(N.curva, N.entra, 0.6, 1);
    tocha(N.entra, N.ferroE, 0.5, -1);
    tocha(N.sai, N.chega, 0.05, 1);
    tocha(N.desvio, N.volta1, 0.05, 1);
    add(N.ferro.x, N.ferro.y + 7, N.ferro.z, 16756848, 24, 0.75);
    add(ILC.LX, ILC.LN + 1, ILC.LZ, 3135184, 22, 0.95);
    add(N.lago.x - 6, N.lago.y + 9, N.lago.z - 6, 4164863, 19, 0.6);
    add(ILC.PX, ILC.PN + 1.6, ILC.PZ, 16734748, 25, 1.7);
    add(N.cristal.x - 5, N.cristal.y + 3, N.cristal.z - 4, 9067775, 19, 1.15);
    add(N.cristal.x + 5, N.cristal.y + 4, N.cristal.z + 3, 4633855, 18, 0.95);
    return this.lz = L;
  },
  claro(x, y, z, n) {
    let r = 0.045, g = 0.05, b = 0.07;
    for (const l of this.luzes()) {
      const a = l[0] - x, c = l[1] - y, e = l[2] - z, d = Math.hypot(a, c, e);
      if (d >= l[6]) continue;
      let f = (1 - d / l[6]) ** 2;
      if (n) f *= 0.3 + 0.7 * Math.max(0, (a * n[0] + c * n[1] + e * n[2]) / (d || 1));
      r += l[3] * f;
      g += l[4] * f;
      b += l[5] * f;
    }
    return [r, g, b];
  },
  /** Superfície lisa tirada do volume oco (redes de superfície), separada em trechos. */
  malha(mat2) {
    const { W, D, E, F, Y, x0, z0 } = ILC, [mx] = IL.boca, y0 = Math.floor(ILC.N.lava.y - 6), A = Math.ceil(ILC.topo + 4) - y0, V = new Float32Array(W * D * A).fill(-1);
    const sm = (a, b, k) => {
      const h = Math.max(0, k - Math.abs(a - b)) / k;
      return Math.min(a, b) - h * h * k * 0.25;
    };
    const lo = new Int16Array(W * D).fill(1), hi = new Int16Array(W * D);
    for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = j * W + i;
      if (E[k] < -3) continue;
      const a = Math.max(1, Math.floor(F[k] - 3) - y0), b = Math.min(A - 2, Math.ceil(Y[k] + 3) - y0);
      lo[k] = a;
      hi[k] = b;
      for (let q = a; q <= b; q++) {
        const y = q + y0, x = x0 + i, z = z0 + j, e = E[k] + (ilVn(x * 0.33 + y * 0.21, z * 0.33 - y * 0.17) - 0.5) * 1.7 * smooth(mx - 1, mx - 8, x);
        V[q * W * D + k] = sm(sm(e, Y[k] - y, 1.8), y - F[k], 0.5);
      }
    }
    const P = [], I = new Map(), id = (i, q, j) => q * W * D + j * W + i, K = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ED = [];
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) ED.push([a, a | b]);
    const f = new Float32Array(8);
    for (let j = 1; j < D - 2; j++) for (let i = 1; i < W - 2; i++) {
      const k = j * W + i;
      if (hi[k] <= 0 && hi[k + 1] <= 0 && hi[k + W] <= 0 && hi[k + W + 1] <= 0) continue;
      let a0 = 999, b0 = 0;
      for (const o of [k, k + 1, k + W, k + W + 1]) if (hi[o] > 0) a0 = Math.min(a0, lo[o]), b0 = Math.max(b0, hi[o]);
      for (let q = Math.max(1, a0 - 1); q <= Math.min(A - 2, b0); q++) {
        let s = 0;
        for (let c = 0; c < 8; c++) {
          f[c] = V[id(i + K[c][0], q + K[c][1], j + K[c][2])];
          if (f[c] > 0) s++;
        }
        if (!s || s === 8) continue;
        let a = 0, b = 0, c = 0, n = 0;
        for (const [e, g] of ED) if (f[e] > 0 !== f[g] > 0) {
          const t = f[e] / (f[e] - f[g]);
          a += lerp$1(K[e][0], K[g][0], t);
          b += lerp$1(K[e][1], K[g][1], t);
          c += lerp$1(K[e][2], K[g][2], t);
          n++;
        }
        I.set(id(i, q, j), P.length / 3);
        P.push(x0 + i + a / n, y0 + q + b / n, z0 + j + c / n);
      }
    }
    // para cada aresta que cruza a parede, um quadrado com as quatro células vizinhas (eixos x, y, z)
    const ix = [], eixo = [1, W * D, W];
    for (const o of I.keys()) for (let a = 0; a < 3; a++) {
      const ar = V[o] > 0;
      if (ar === V[o + eixo[a]] > 0) continue;
      const b = eixo[(a + 1) % 3], c = eixo[(a + 2) % 3], q = [I.get(o - b - c), I.get(o - c), I.get(o), I.get(o - b)];
      if (q.includes(void 0)) continue;
      if (ar) q.reverse();
      ix.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const N = g.attributes.normal.array, c = new Float32Array(P.length), d = new Float32Array(P.length), al1 = ilTela(9075308), al2 = ilTela(6972784), ch = ilTela(9270357);
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], n = [N[i], N[i + 1], N[i + 2]];
      let q = ilMix(al1, al2, ilVn(x * 0.35 + y * 0.3, z * 0.35 - y * 0.2));
      if (n[1] > 0.6) q = ilMix(q, ch, 0.5);
      if (Math.hypot(x - ILC.N.ferro.x, z - ILC.N.ferro.z) < 19 && ilHs(x * 1.4 | 0, (z * 1.4 | 0) + (y | 0) * 7) < 0.1) q = ilTela(14715468);
      if (Math.hypot(x - ILC.PX, z - ILC.PZ) < 9.6 && n[1] > 0.3) q = ilMix(q, [0.2, 0.12, 0.1], 0.7);
      const l = this.claro(x, y, z, n), dl = smooth(mx - 46, mx - 1, x) ** 1.7 * (0.62 + 0.3 * Math.max(0, n[1]) + 0.25 * Math.max(0, n[0]));
      for (let s = 0; s < 3; s++) {
        c[i + s] = q[s] * l[s];
        d[i + s] = q[s] * dl;
      }
    }
    // trechos de 40 m, para desenhar só o que a câmera vê
    const out = new Group(), B = /* @__PURE__ */ new Map();
    for (let i = 0; i < ix.length; i += 6) {
      const x = P[ix[i] * 3];
      if (P[ix[i] * 3] > mx + 0.4 || P[ix[i + 2] * 3] > mx + 0.4) continue;
      const k = Math.floor((x - x0) / 40) + "," + (P[ix[i] * 3 + 2] < IL.boca[1] - 24 ? 1 : 0);
      (B.get(k) ?? B.set(k, []).get(k)).push(ix[i], ix[i + 1], ix[i + 2], ix[i + 3], ix[i + 4], ix[i + 5]);
    }
    for (const l of B.values()) {
      const mp = /* @__PURE__ */ new Map(), p2 = [], n2 = [], c2 = [], a2 = [], i2 = [];
      for (const v of l) {
        let w = mp.get(v);
        if (w === void 0) {
          mp.set(v, w = p2.length / 3);
          for (let s = 0; s < 3; s++) p2.push(P[v * 3 + s]), n2.push(N[v * 3 + s]), c2.push(c[v * 3 + s]), a2.push(d[v * 3 + s]);
        }
        i2.push(w);
      }
      const o = new BufferGeometry();
      o.setAttribute("position", new Float32BufferAttribute(p2, 3));
      o.setAttribute("normal", new Float32BufferAttribute(n2, 3));
      o.setAttribute("color", new Float32BufferAttribute(c2, 3));
      o.setAttribute("aA", new Float32BufferAttribute(a2, 3));
      o.setIndex(i2);
      const m = new Mesh(o, mat2);
      m.matrixAutoUpdate = false;
      out.add(m);
    }
    return out;
  },
  /** Tudo que fica dentro: paredes, tochas, escoras, estalactites, cristais, lago e lava. */
  faz(dry) {
    const M = ilMats(dry), G2 = new Group(), N = ILC.N, r = makeRng(77);
    const mal = this.malha(M.cava);
    G2.add(mal);
    const o = new ILPecas(), L = (x, y, z) => this.claro(x, y, z).map((v) => v + 0.05);
    for (const [x, y, z] of this.toc) {
      o.cx(ilTela(3810323), 0.16, 1.5, 0.16, x, y - 0.1, z, 0.3, 0, 0, [1, 0.9, 0.8]);
      o.cx([1, 0.62, 0.16], 0.3, 0.34, 0.3, x, y + 1.4, z, 0.5);
      o.cx([1, 0.88, 0.5], 0.15, 0.24, 0.15, x, y + 1.72, z, 0.2);
    }
    for (const [a, b, t] of [["boca", "desce", 0.05], ["boca", "desce", 0.6], ["desce", "curva", 0.15], ["desce", "curva", 0.65], ["curva", "entra", 0.3]]) {
      const p = N[a], q = N[b], x = lerp$1(p.x, q.x, t), z = lerp$1(p.z, q.z, t), an = Math.atan2(q.x - p.x, q.z - p.z), sx = Math.cos(an), sz = -Math.sin(an), y = ILC.chao(x, z), l = L(x, y + 2, z).map((v) => v * 1.2 + 0.25 * smooth(IL.boca[0] - 40, IL.boca[0], x));
      for (const k of [-2.7, 2.7]) o.cx(ilTela(7030055), 0.34, 4, 0.34, x + sx * k, ILC.chao(x + sx * k, z + sz * k) - 0.3, z + sz * k, an, 0, 0, l);
      o.cx(ilTela(8212784), 6.2, 0.36, 0.42, x, y + 3.55, z, an, 0, 0, l);
    }
    // estalactites e estalagmites
    for (const [k, n] of [["ferro", 40], ["lago", 46], ["cristal", 26], ["lava", 30]]) for (let i = 0; i < n; i++) {
      const c = N[k], a = r() * TAU, q = Math.sqrt(r()) * c.r * 0.95, x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q, e = ILC.e(x, z), cima = r() < 0.72;
      if (e < 1 || !cima && (e > 4 || k === "lava" && Math.hypot(x - ILC.PX, z - ILC.PZ) < 9.5)) continue;
      const h = cima ? 1.2 + r() * 3 : 0.8 + r() * 1.8, w = 0.35 + r() * 0.5, y = cima ? ILC.teto(x, z) - h + 0.9 : ILC.chao(x, z) - 0.2, g = new ConeGeometry(w, h, 6).toNonIndexed();
      g.computeVertexNormals();
      if (cima) g.rotateX(Math.PI);
      o.poe(g, [0.6, 0.53, 0.48], x, y + h / 2, z, L(x, y + h / 2 + (cima ? -1 : 1), z));
    }
    // cristais
    const ponta = (x, z, cor, h, w, tx, tz) => {
      const y = ILC.chao(x, z) - 0.25, g = new CylinderGeometry(w * 0.8, w, h, 6).toNonIndexed(), t = new ConeGeometry(w * 0.8, w * 2.2, 6).toNonIndexed();
      t.translate(0, h / 2 + w * 1.1, 0);
      for (const q of [g, t]) {
        q.translate(0, h / 2, 0);
        q.applyMatrix4(ILPecas.M.makeRotationFromEuler(ILPecas.E.set(tx, 0, tz)));
        q.computeVertexNormals();
        o.poe(q, q === t ? cor.map((v) => Math.min(1, v * 1.35)) : cor, x, y, z, [1, 1, 1]);
      }
    };
    const CR = [10119167, 5228799, 16743120].map(ilTela);
    for (let i = 0; i < 26; i++) {
      const c = i < 19 ? N.cristal : N.lago, a = i * 2.4, q = c.r * (0.74 + r() * 0.16), x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q;
      if (ILC.e(x, z) < 0.7 || ILC.e(x, z) > 5) continue;
      for (let j = 0; j < 3; j++) ponta(x + (j ? Math.cos(j * 2.6 + a) * 0.6 : 0), z + (j ? Math.sin(j * 2.6 + a) * 0.6 : 0), CR[i < 19 ? i % 3 : 1], (1 + r() * 2.2) * (j ? 0.55 : 1), 0.24 + r() * 0.12, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9);
    }
    G2.add(new Mesh(o.geo(true), M.prop));
    const lago = new Mesh(new CircleGeometry(14, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 1220266, transparent: true, opacity: 0.74, map: dry ? null : ilGrao(), depthWrite: false }));
    lago.position.set(ILC.LX, ILC.LN, ILC.LZ);
    lago.renderOrder = 2;
    const lv = new CircleGeometry(ILC.PR + 1.6, 36).rotateX(-Math.PI / 2), n = lv.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a[i * 3] = 1;
    lv.setAttribute("aA", new BufferAttribute(a, 3));
    lv.setAttribute("color", new BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const lava = new Mesh(lv, M.chao);
    lava.position.set(ILC.PX, ILC.PN, ILC.PZ);
    G2.add(lago, lava);
    return G2;
  }
};
/* ---------- rio do alto, cachoeira, espuma e névoa ---------- */
class ILQueda {
  constructor(hf, dry) {
    const M = ilMats(dry), p = [], a = [], ix = [], R = IL.alto, S = IL.altoS, QZ = 211;
    const fila = (x, y, z, nx, nz, hw, tau, cai) => {
      const k = p.length / 3;
      for (let j = 0; j <= 8; j++) {
        const e = j / 4 - 1, X = x + nx * hw * e, Z = z + nz * hw * e;
        p.push(X, typeof y === "function" ? y(X, Z, e) : y, Z);
        a.push(e, tau, cai);
      }
      if (k) for (let j = 0; j < 8; j++) ix.push(k - 9 + j, k - 8 + j, k + j, k + j, k - 8 + j, k + 1 + j);
    };
    let tau = 0, X0 = 0, ns = 0, lip = 0;
    {
      const dx = R[1][0] - R[0][0], dz = R[1][1] - R[0][1], l = Math.hypot(dx, dz);
      for (let k = 5; k > 0; k--) fila(R[0][0] - dx / l * k * 1.4, IL.nivAlto(0), R[0][1] - dz / l * k * 1.4, -dz / l, dx / l, Math.sqrt(Math.max(0.3, 150 - (k * 2.4) ** 2)), tau += 0.4, 0);
    }
    for (let k = 0; k < R.length - 1; k++) {
      const q = R[k], w = R[Math.max(0, k - 1)], v = R[k + 1], dx = v[0] - w[0], dz = v[1] - w[1], l = Math.hypot(dx, dz), s = S[k];
      if (k > 20 && hf.surf(q[0] - 1.5, q[1]) < IL.nivAlto(s) - 2.6) break;
      // passos menores perto da borda
      const larg = Math.min(IL.larAlto(s) + 2.2, 12);
      fila(q[0], IL.nivAlto(s), q[1], -dz / l, dx / l, larg, tau, 0);
      tau += (S[k + 1] - S[k]) / 5;
      X0 = q[0];
      ns = IL.nivAlto(s);
      lip = larg;
    }
    let y0 = ns;
    for (let k = 1; k < 160; k++) {
      const x = X0 - k * 0.3, b = ns - 0.33 * (k * 0.3) ** 2, m = Math.max(IL.MAR - 0.1, Math.max(b, hf.surf(x, QZ) + 0.5)), ds = Math.hypot(0.3, y0 - m), v = Math.sqrt(6 + 20 * Math.max(0, ns - m)), cai = smooth(0.4, 4, ns - m);
      tau += ds / v * 0.9;
      fila(x, (X, Z, e) => Math.max(IL.MAR - 0.1, Math.max(b, hf.surf(X, Z) + 0.4) - Math.abs(e) * 0.4 * cai), QZ, 0, -1, lerp$1(lip, 8.5, cai), tau, cai);
      y0 = m;
      this.x = x;
      if (m <= IL.MAR) break;
    }
    this.z = QZ;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.setAttribute("aA", new Float32BufferAttribute(a, 3));
    g.setAttribute("color", new Float32BufferAttribute(new Float32Array(p.length).fill(1), 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    const m = new Mesh(g, M.agua);
    m.renderOrder = 3;
    const e = new PlaneGeometry(46, 46).rotateX(-Math.PI / 2), q = e.attributes.position, c = [];
    for (let i = 0; i < q.count; i++) c.push(q.getX(i) / 23, q.getZ(i) / 23, 0);
    e.setAttribute("aA", new Float32BufferAttribute(c, 3));
    e.setAttribute("color", new Float32BufferAttribute(new Float32Array(c.length).fill(1), 3));
    const esp = new Mesh(e, M.espuma);
    esp.position.set(this.x - 1, IL.MAR + 0.06, QZ);
    esp.renderOrder = 4;
    this.group.add(m, esp);
    const NV = dry ? 14 : 44, NG = dry ? 0 : 70, dot = softDot(), pts = (k, size, op) => {
      const g2 = new BufferGeometry();
      g2.setAttribute("position", new BufferAttribute(new Float32Array(k * 3), 3));
      const o = new Points(g2, new PointsMaterial({ map: dot, size, transparent: true, opacity: op, depthWrite: false, color: 15924223 }));
      o.frustumCulled = false;
      o.renderOrder = 5;
      this.group.add(o);
      return o;
    };
    this.nev = pts(NV, 15, 0.3);
    this.got = NG ? pts(NG, 0.9, 0.9) : null;
  }
  group = new Group();
  anda(t, dia) {
    const X = this.x, Z = this.z, W = IL.MAR, p = this.nev.geometry.attributes.position, n = p.count;
    for (let k = 0; k < n; k++) {
      const f = (t * 0.13 + ilHs(k, 1)) % 1, a = ilHs(k, 2) * TAU, r = 2 + f * (8 + ilHs(k, 3) * 11);
      p.setXYZ(k, X - 3 + Math.cos(a) * r - f * 5, W - 2 + f * (8 + ilHs(k, 4) * 17), Z + Math.sin(a) * r * 1.1);
    }
    p.needsUpdate = true;
    this.nev.material.color.setScalar(0.12 + 0.85 * dia);
    if (!this.got) return;
    const q = this.got.geometry.attributes.position;
    for (let k = 0; k < q.count; k++) {
      const d = 0.9 + ilHs(k, 5) * 0.7, z = t / d + ilHs(k, 6), c = Math.floor(z), u = (z - c) * d, a = ilHs(k, c) * TAU, v = 2 + ilHs(c, k) * 5;
      q.setXYZ(k, X - 1 + Math.cos(a) * v * u, W + (5 + ilHs(k, c + 3) * 7) * u - 9.8 * u * u, Z + (ilHs(c, k + 4) - 0.5) * 13 + Math.sin(a) * v * u);
    }
    q.needsUpdate = true;
    this.got.material.color.setScalar(0.15 + 0.85 * dia);
  }
}
/* ---------- marcos: navio, acampamento, pirâmide, colunas e boca da caverna ---------- */
function ilMarcos(w, scene) {
  const hf = w.hf, solido = (x, z, r) => w.spatial.add({ x, z, r, kind: "ilha", solid: () => true });
  const poe = (o, x, y, z, ry = 0, rz = 0) => {
    const m = new Mesh(o.geo(), flatMat());
    m.position.set(x, y, z);
    m.rotation.set(0, ry, rz);
    m.castShadow = m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    scene.add(m);
    return m;
  };
  // navio partido
  {
    const o = new ILPecas(), M1 = 7030055, M2 = 8212784, M3 = 9133368, E2 = 5979938;
    for (let k = -8; k <= 8; k++) {
      const q = k > 4 ? 8.4 - k : 3.3, s = k > 4 ? (k - 4) * 0.45 : k < -5 ? 0.3 : 0;
      if (k === -2 || k === 1) {
        o.cx(E2, 0.4, 0.5, q * 2, k * 1.15, s, 0);
        continue;
      }
      o.cx(M1, 1.12, 0.5, q * 2 - 0.8, k * 1.15, s, 0);
      for (const e of [-1, 1]) if (!(e > 0 && k < 0 && k > -6)) {
        const h = 2.2 + (k < -4 ? 1.5 : 0) + (ilHs(k + 9, e + 3) - 0.5) * 0.6;
        o.cx(k % 2 ? M2 : M3, 1.12, h, 0.25, k * 1.15, s + 0.35, e * q, 0, e * 0.16);
      }
    }
    for (const x of [-7.5, -6.4, -5.3]) o.cx(M3, 1.05, 0.16, 6.2, x, 2.7, 0);
    o.cx(E2, 0.5, 9.5, 0.5, -0.4, 0.3, 0, 0, 0, 0.1);
    o.cx(E2, 0.25, 0.25, 7, -1.2, 7.6, 0, 0, 0, 0.1);
    for (let i = 0; i < 5; i++) o.cx(15655880, 0.08, 1 + i % 2 * 0.5, 1.15, -0.9, 6 - i * 0.12, -2.8 + i * 1.35, 0, 0, 0.12);
    const [X, Z] = IL.navio, y = hf.surf(X, Z);
    poe(o, X, y - 0.5, Z, 0.5, 0.07);
    for (let k = -3; k <= 3; k++) solido(X + Math.cos(0.5) * k * 2.7, Z - Math.sin(0.5) * k * 2.7, 2.9);
    const c = new ILPecas();
    for (const [a, b, s, r] of [[-15, -6, 1, 0.3], [-17, -4, 0.8, 1], [13, -8, 1.1, 0.6], [15, -9.5, 0.7, 0.2], [-6, -13, 0.9, 0.9]]) c.cx(10119998, s, s, s, a, hf.surf(X + a, Z + b) - 0.12, b, r), c.cx(7030055, s + 0.06, 0.1, s + 0.06, a, hf.surf(X + a, Z + b) + s * 0.4, b, r);
    for (const [a, b, r] of [[-11, 3, 0.4], [10, 2, 1.2], [-20, -9, 2]]) c.cx(9133368, 2.6, 0.12, 0.4, a, Math.max(IL.MAR, hf.surf(X + a, Z + b)), b, r, 0.06);
    poe(c, X, 0, Z);
  }
  // abrigo de palha e fogueira apagada do acampamento
  {
    const [X, Z] = IL.abrigo, o = new ILPecas(), y = hf.surf(X, Z);
    for (const [a, b] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) o.cx(7030055, 0.2, 2.4, 0.2, a, hf.surf(X + a, Z + b) - y - 0.2, b);
    for (let k = 0; k < 4; k++) o.cx(k % 2 ? 12163660 : 13479004, 4.6 - k * 1.25, 0.32, 4.6 - k * 0.5, 0, 2.2 + k * 0.32, 0);
    for (let k = 0; k < 7; k++) o.cx(9275265, 0.36, 0.28, 0.32, 5 + Math.cos(k * 0.9) * 0.75, hf.surf(X + 5, Z + 1) - y - 0.05, 1 + Math.sin(k * 0.9) * 0.75, k);
    o.cx(2894892, 0.9, 0.14, 0.2, 5, hf.surf(X + 5, Z + 1) - y, 1, 0.5);
    o.cx(3812898, 0.9, 0.14, 0.2, 5, hf.surf(X + 5, Z + 1) - y + 0.1, 1, 2);
    poe(o, X, y, Z);
    for (const [a, b] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) solido(X + a, Z + b, 0.2);
  }
  // pirâmide
  {
    const P = IL.pir, o = new ILPecas(), r = makeRng(5);
    for (let k = 0; k < P.n; k++) {
      const s = 2 * (P.b - P.a * k), y = P.d * k;
      o.cx(k % 2 ? 10263680 : 11184799, s, P.d + (k ? 0 : 3), s, 0, y - (k ? 0 : 3), 0);
      o.cx(9211010, s + 0.5, 0.45, s + 0.5, 0, y + P.d - 0.45, 0);
      for (let j = 0; j < 11; j++) {
        const a = (r() - 0.5) * (s - 3), f = j % 2 ? 1 : -1, l = 1 + r() * 3.4, q = f * (s / 2 - 0.55 - r() * 0.8);
        if (j % 4 > 1 && f > 0 && Math.abs(a) < 5) continue;
        o.cx(j % 3 ? 6718015 : 5599798, l, 0.14, 1 + r() * 0.8, j % 4 < 2 ? q : a, y + P.d, j % 4 < 2 ? a : q, r() * 0.4);
        if (j % 3 === 0 && !(j % 4 > 1 && f > 0 && Math.abs(a) < 5)) o.cx(5599798, 0.5 + r() * 0.8, 1 + r() * 1.6, 0.16, a, y + P.d - 2, f * (s / 2 + 0.05));
      }
    }
    const L = P.b + 6, n = 36, H2 = P.d * P.n;
    for (let j = 0; j < n; j++) {
      const z = L - (L - 7.2) * (j + 0.5) / n, h = H2 * (j + 0.55) / n;
      o.cx(j % 2 ? 12171167 : 12895402, 5.8, 1.1, (L - 7.2) / n + 0.05, 0, h - 1.1, z);
    }
    for (const e of [-3.3, 3.3]) for (let j = 0; j < 9; j++) o.cx(9211010, 0.8, 2.6, (L - 7.2) / 9 + 0.05, e, H2 * (j + 1) / 9 - 2, L - (L - 7.2) * (j + 0.5) / 9);
    const y = H2;
    for (const [a, b] of [[-2.7, -3], [2.7, -3], [-2.7, 2], [2.7, 2]]) o.cx(12171167, 0.9, 3.6, 0.9, a, y, b);
    o.cx(10855567, 7.4, 0.8, 7.2, 0, y + 3.6, -0.5);
    o.cx(7179850, 5, 0.7, 4.8, 0, y + 4.4, -0.5);
    o.cx(9145976, 1.6, 0.9, 1.6, 0, y, -1.6);
    o.cx(16765756, 0.9, 0.9, 0.9, 0, y + 0.9, -1.6, 0.6);
    poe(o, P.x, P.y, P.z);
    for (const [a, b] of [[-2.7, -3], [2.7, -3], [-2.7, 2], [2.7, 2], [0, -1.6]]) solido(P.x + a, P.z + b, 0.7);
    const c = new ILPecas();
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * TAU + 0.17, R = 38 + r() * 7, x = Math.cos(a) * R, z = Math.sin(a) * R + 4, h = 1.6 + r() * 4.6, g = hf.surf(P.x + x, P.z + z) - P.y;
      if (Math.hypot(P.x + x - IL.vilas[1].x, P.z + z - IL.vilas[1].z) < 19) continue;
      c.cx(9145976, 1.8, 0.6, 1.8, x, g - 0.2, z, a);
      c.cx(12171167, 1.15, h, 1.15, x, g + 0.4, z, a, 0, (r() - 0.5) * 0.12);
      if (h > 4) c.cx(7179850, 1.8, 0.6, 1.8, x, g + h + 0.4, z, a);
      else c.cx(11184799, 1.1, 1.1, 2.6, x + 2, g - 0.15, z + 1, r() * 3);
      solido(P.x + x, P.z + z, 1);
    }
    poe(c, P.x, P.y, P.z);
  }
  // pedras em volta da boca da caverna
  {
    const [X, Z, Y] = IL.boca, o = new ILPecas(), R = [9275265, 8352377, 9999246], r = makeRng(12), b = (w2, h, d, x, y, z, a, c = 0, e = 0) => o.cx(R[r() * 3 | 0], w2, h, d, x, y, z, a, c, e);
    for (const e of [-1, 1]) {
      b(5.5, 5, 3, -1.6, -0.8, e * 5.9, 0.1 * e);
      b(3.6, 3, 2.6, 1.6, -0.6, e * 6.6, 0.5 * e, 0, 0.1);
      b(2.6, 1.8, 2, 4.4, -0.5, e * 7.2, 0.9);
      b(4.5, 3, 3.4, -2.6, 3.7, e * 5.3, 0.25 * e, 0.12 * e);
    }
    b(6.2, 2.7, 7.4, -2.3, 4.15, 0, 0.04, 0.03);
    b(5.4, 2.4, 6, -3.2, 5.6, -3, 0.2, 0, 0.08);
    b(5, 2.2, 6.4, -3.6, 5.7, 3, -0.15, 0.05);
    b(3, 1.6, 3, -0.4, 6.4, 0.6, 0.6);
    b(4.6, 4.6, 5.8, -3.9, 6.2, -2.6, 0.06);
    b(4.4, 4.2, 5.8, -3.8, 6.3, 2.7, -0.08);
    b(3, 2.4, 3.4, -3, 6.2, 5.6, 0.4);
    b(3, 2.2, 3.2, -3, 6.2, -5.8, -0.3);
    for (const e of [-3.4, 3.4]) o.cx(7030055, 0.45, 4.2, 0.45, 0.9, -0.2, e);
    o.cx(8212784, 0.5, 0.5, 8, 0.9, 4, 0);
    poe(o, X, Y, Z);
    for (const e of [-1, 1]) {
      solido(X + 1.6, Z + e * 6.8, 1.7);
      solido(X + 4.4, Z + e * 7.3, 1.2);
    }
  }
}
/* ---------- recursos novos da ilha ---------- */
const IL_PIC = { picareta: 1, picareta_bronze: 2, picareta_ferro: 3, picareta_aco: 4, picareta_titanio: 5 };
const IL_PIC_NOME = ["", "picareta de pedra", "picareta de bronze", "picareta de ferro", "picareta de aço", "picareta de titânio"];
const IL_FACA = /* @__PURE__ */ new Set(["faca"]);
/** tipo do ponto de coleta -> item, nível da picareta, cor da rocha simples (reserva) */
const IL_COLETA = {
  min_cobre: { item: "minerio_cobre", nv: 1, cor: [8020574, 14251834] },
  min_estanho: { item: "minerio_estanho", nv: 1, cor: [7170672, 12173000] },
  min_carvao: { item: "carvao", nv: 1, cor: [7105644, 2500138] },
  min_ferro: { item: "minerio_ferro", nv: 2, cor: [7233367, 14256709] },
  min_enxofre: { item: "enxofre", nv: 2, cor: [8024170, 15128650] },
  min_salitre: { item: "salitre", nv: 2, cor: [8355196, 15329498] },
  min_cristal: { item: "cristal", nv: 2, cor: [6052970, 9071856] },
  min_ouro: { item: "minerio_ouro", nv: 3, cor: [9145976, 15254074] },
  min_obsidiana: { item: "obsidiana", nv: 3, cor: [2827059, 5521518] },
  min_titanio: { item: "minerio_titanio", nv: 4, cor: [6053986, 9412533] },
  seringueira: { item: "latex", faca: true },
  cipo_sono: { item: "cipo_sono" },
  castanha: { item: "castanha" },
  cupim: { item: "insetos" },
  folhagem: { item: "folhas" }
};
const IL_DIA = 600;
for (const [k, max, regen, label, verb] of [
  ["min_cobre", 6, 2 * IL_DIA, "Rocha de cobre", "Quebrar"],
  ["min_estanho", 6, 2 * IL_DIA, "Rocha de estanho", "Quebrar"],
  ["min_carvao", 7, 2 * IL_DIA, "Rocha de carvão", "Quebrar"],
  ["min_ferro", 7, 3 * IL_DIA, "Rocha de ferro", "Quebrar"],
  ["min_enxofre", 6, 2 * IL_DIA, "Rocha de enxofre", "Quebrar"],
  ["min_salitre", 6, 2 * IL_DIA, "Rocha de salitre", "Quebrar"],
  ["min_cristal", 5, 4 * IL_DIA, "Cristal", "Quebrar"],
  ["min_ouro", 4, 4 * IL_DIA, "Rocha de ouro", "Quebrar"],
  ["min_obsidiana", 5, 3 * IL_DIA, "Obsidiana", "Quebrar"],
  ["min_titanio", 5, 4 * IL_DIA, "Rocha de titânio", "Quebrar"],
  ["seringueira", 4, 240, "Seringueira", "Sangrar"],
  ["cipo_sono", 3, 240, "Cipó-do-sono", "Colher"],
  ["castanha", 4, 300, "Castanhas caídas", "Catar"],
  ["cupim", 5, 300, "Cupinzeiro", "Catar insetos do"],
  ["folhagem", 4, 150, "Folhagem", "Colher"]
]) RES_INFO[k] ??= { max, regen, label, verb };
/** Caixas coloridas viram uma geometria para usar em InstancedMesh. */
function ilCaixas(l) {
  const o = new ILPecas();
  for (const b of l) o.cx(...b);
  const g = o.geo(), n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const y = n.getY(i), k = y < -0.5 ? 0.62 : y > 0.5 ? 1 : 0.86;
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return g;
}
function ilRochaSimples(a, b, s) {
  const r = makeRng(s), l = [[a, 1, 0.75, 0.9, 0, -0.05, 0, 0.1], [a, 0.6, 0.5, 0.6, 0.45, -0.05, 0.2, 0.6], [a, 0.62, 0.45, 0.6, -0.1, 0.62, -0.05, 0.7], [a, 0.5, 0.4, 0.5, -0.45, -0.05, 0.2, 0.3]];
  for (let i = 0; i < 10; i++) {
    const q = i * 2.4, y = 0.1 + i * 0.08, d = y > 0.6 ? 0.34 : 0.52;
    l.push([b, 0.2, 0.2, 0.2, Math.cos(q) * d, y, Math.sin(q) * d, r() * 3, r(), 0]);
  }
  return ilCaixas(l);
}
/* ---------- vegetação e recursos por pedaço de 64 m ---------- */
const ilVeg0 = BlockVegetation;
class ILVeg extends ilVeg0 {
  constructor(hf, Q) {
    super(hf, [], [], Q);
    this.group.add(this.cavG);
  }
  cavG = new Group();
  scatterGround() {
  }
  defineKinds() {
    super.defineKinds();
    const f = flatMat(), dry = this.Q.dry;
    for (const [k, d] of Object.entries(IL_COLETA)) if (d.cor) {
      let geo, m = f;
      if (typeof MMrocha === "function") ({ geo, mat: m } = MMrocha(k.slice(4)));
      this.kinds.set(k, { geo: geo ?? ilRochaSimples(d.cor[0], d.cor[1], d.nv * 7 + k.length), mat: m, shadow: true });
    }
    const P1 = 12105646, P2 = 9998194;
    this.kinds.set("t_sering", { geo: ilCaixas([[P1, 0.62, 1.02, 0.62, 0, -0.02, 0], [P2, 0.65, 0.05, 0.4, 0, 0.34, -0.13], [P2, 0.4, 0.09, 0.65, 0.12, 0.52, 0], [P2, 0.65, 0.04, 0.3, 0, 0.7, 0.18], [9274470, 0.64, 0.03, 0.64, 0, -0.01, 0], [P2, 0.66, 0.012, 0.3, 0, 0.17, 0.2, 0, 0.5], [P2, 0.66, 0.012, 0.3, 0, 0.2, 0.2, 0, 0.5], [P2, 0.66, 0.012, 0.3, 0, 0.23, 0.2, 0, 0.5], [15921888, 0.07, 0.07, 0.03, 0, 0.1, 0.32], [4861980, 0.26, 0.035, 0.24, 0, 0.075, 0.42], [15921888, 0.2, 6e-3, 0.18, 0, 0.109, 0.42]]), mat: f, shadow: true });
    const fl = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      fl.push([i % 2 ? 4882479 : 3954732, 0.34, 0.05, 1.05, Math.sin(a) * 0.5, 0.35 + i % 3 * 0.16, Math.cos(a) * 0.5, a, -0.45]);
    }
    this.kinds.set("folhagem", { geo: ilCaixas(fl), mat: f, shadow: false });
    const cp = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7, h = 0.5 + i % 4 * 0.22;
      cp.push([i % 2 ? 5195391 : 6114714, 0.09, h, 0.09, Math.sin(a) * 0.34, 0, Math.cos(a) * 0.34, a, 0.2, 0.15], [i % 3 ? 9067222 : 12027090, 0.2, 0.16, 0.2, Math.sin(a) * 0.36, h * 0.92, Math.cos(a) * 0.36, a]);
    }
    this.kinds.set("cipo_sono", { geo: ilCaixas(cp), mat: f, shadow: false });
    this.kinds.set("castanha", { geo: ilCaixas([[6963746, 0.3, 0.28, 0.3, 0, 0, 0, 0.3], [5913114, 0.26, 0.25, 0.26, 0.45, 0, 0.2, 1], [6963746, 0.28, 0.26, 0.28, -0.3, 0, 0.42, 0.7], [9067058, 0.3, 0.1, 0.3, -0.1, 0, -0.45, 0.2], [14206104, 0.1, 0.08, 0.14, -0.06, 0.08, -0.42, 0.9], [5913114, 0.26, 0.24, 0.26, 0.3, 0, -0.35, 2]]), mat: f, shadow: false });
    this.kinds.set("cupim", { geo: ilCaixas([[9065010, 1.1, 0.7, 1, 0, -0.1, 0, 0.2], [8210986, 0.8, 0.7, 0.75, 0.05, 0.5, 0, 0.7], [9065010, 0.5, 0.6, 0.5, -0.02, 1.1, 0.04, 0.3], [4465176, 0.14, 0.14, 0.1, 0.2, 0.4, 0.5], [4465176, 0.12, 0.12, 0.1, -0.25, 0.9, 0.36]]), mat: f, shadow: true });
    void dry;
  }
  chunkAt(x, z) {
    return this.fixo ?? super.chunkAt(x, z);
  }
  finish(c) {
    for (const _ of this.fecha(c)) ;
  }
  /** O mesmo finish do jogo, um tipo de planta por vez. */
  *fecha(c) {
    const L = [...c.lists], C2 = c.colors;
    c.lists = /* @__PURE__ */ new Map();
    c.colors = /* @__PURE__ */ new Map();
    for (const [k, l] of L) {
      super.finish({ lists: new Map([[k, l]]), colors: C2, meshes: c.meshes, group: c.group, ground: c.ground });
      if (this.semSombra) c.meshes.get(k).castShadow = false;
      yield;
    }
  }
  matDe(n) {
    const f = n.amt >= 1 ? n.type.startsWith("min_") ? 0.62 + 0.38 * n.amt / n.max : 1 : 0;
    this.q.setFromAxisAngle(this.up, n.ry);
    return new Matrix4().compose(this.v.set(n.x, n.y - (n.type.startsWith("min_") ? 0.08 : 0), n.z), this.q, this.s.setScalar(n.s * f));
  }
  addNode(n) {
    const c = n.c;
    this.fixo = c;
    if (!IL_COLETA[n.type]) super.addNode(n);
    else if (n.type === "seringueira") {
      this.q.setFromAxisAngle(this.up, n.ry);
      const t = new Matrix4().compose(this.v.set(n.x, n.y - 0.2, n.z), this.q, this.s.set(1, n.h, 1)), k = new Matrix4().compose(this.v.set(n.x, n.y + n.h - 1, n.z), this.q, this.s.setScalar(1.05));
      this.put(c, "t_sering", t);
      this.put(c, "c_tropical0", k, new Color(1.05, 1.12, 0.8));
      this.slots.set(n, []);
    } else this.slots.set(n, [{ key: n.type, i: this.put(c, n.type, this.matDe(n), n.luz) }]);
    this.fixo = null;
  }
  update(n) {
    const c = n.c;
    if (!c || !c.pronto) return;
    if (IL_COLETA[n.type]) {
      const s = this.slots.get(n)?.[0], im = s && c.meshes.get(s.key);
      if (!im) return;
      im.setMatrixAt(s.i, this.matDe(n));
      im.instanceMatrix.needsUpdate = true;
      return;
    }
    this.fixo = c;
    super.update(n);
    this.fixo = null;
  }
}
BlockVegetation = class extends ilVeg0 {
  constructor(hf, nodes, deco, Q) {
    if (hf.ilha) return new ILVeg(hf, Q);
    super(hf, nodes, deco, Q);
  }
};
/** Cria e recolhe o mundo em volta do jogador. */
class ILMundo {
  constructor(g) {
    this.g = g;
    this.w = g.world;
    this.hf = g.world.hf;
    this.veg = g.veg;
  }
  ped = /* @__PURE__ */ new Map();
  /** recursos mexidos: id -> [quantidade, tempo que falta, quando] */
  mud = /* @__PURE__ */ new Map();
  /** terrenos limpos por construções: [x, z, raio] */
  limpos = [];
  bichos = /* @__PURE__ */ new Map();
  mortos = /* @__PURE__ */ new Map();
  /** quantos de cada grupo já foram domados (não nascem de novo) */
  levados = /* @__PURE__ */ new Map();
  agora() {
    return (this.g.day + this.g.t) * IL_DIA;
  }
  limpo(x, z, r) {
    for (const q of this.limpos) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 0.5) return true;
    return false;
  }
  no(c, i, type, x, z, o = {}) {
    const n = { id: ((c.ix + 16) * 32 + c.iz + 16) * 1024 + i, type, x, z, y: this.hf.surf(x, z), s: 1, h: 0, ry: 0, amt: RES_INFO[type]?.max ?? 1, max: RES_INFO[type]?.max ?? 1, regenT: 0, r: 0, idx: i, c, ...o };
    const m = this.mud.get(n.id);
    if (m) {
      const el2 = this.agora() - m[2], R = RES_INFO[type];
      n.amt = m[0];
      n.regenT = m[1];
      if (type === "bush" || type === "clay") n.amt = Math.min(n.max, n.amt + el2 * n.max / R.regen);
      else if (n.amt < 1) {
        n.regenT -= el2;
        if (n.regenT <= 0) n.amt = n.max;
      }
    }
    return n;
  }
  /** Sorteia o que nasce em cada quadrado de 4 m do pedaço. */
  *semeia(c) {
    const { hf, w, g } = this, r = makeRng((c.ix + 40) * 7919 + (c.iz + 40) * 104729 + 13), r2 = makeRng((c.ix + 40) * 15485863 + (c.iz + 40) * 32452843 + 5), fill = g.Q.forestFill, X0 = c.ix * 64, Z0 = c.iz * 64, P = IL.pir;
    c.nodes = [];
    c.deco = [];
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      if ((i & 7) === 0) yield;
      const x = X0 + i * 4 + 0.7 + r() * 2.6, z = Z0 + j * 4 + 0.7 + r() * 2.6, u = r(), a = r(), b1 = r(), d1 = r(), u2 = r2(), a2 = r2(), b2 = r2(), d2 = r2(), y = hf.surf(x, z), b = hf.gr(hf.m.B, x, z), k = j * 16 + i;
      if (y < -1.1 || hf.gr(hf.m.TR, x, z) < 3.4 || hf.gr(hf.m.L, x, z) > 4) continue;
      const inc = hf.slope(x, z, 1.5);
      if (inc > 1.5) continue;
      let vila = 99;
      for (const s of hf.sites) vila = Math.min(vila, Math.hypot(s.x - x, s.z - z) - s.r);
      if (vila < 4 || Math.abs(x - IL.boca[0]) < 22 && Math.abs(z - IL.boca[1]) < 12 || Math.abs(x - P.x) < P.b + 5 && z > P.z - P.b - 5 && z < P.z + P.b + 14 || Math.hypot(x - IL.navio[0], z - IL.navio[1]) < 13 || Math.hypot(x - IL.abrigo[0] - 2, z - IL.abrigo[1]) < 7.5) continue;
      const rd = hf.riverDist(x, z), alto = b === 4 && y > 60;
      if (alto && x > 290 && x < 610 && z > 190 && z < 330 && ilRioAlto(x, z)[0] < 1.6) continue;
      if (y < IL.MAR + 0.35 && !(b === 3 && y > -1)) continue;
      const mata = ilFb(x * 0.03 + 7, z * 0.03), campo = ilCampo(x, z), clar = smooth(0.24, 0.36, ilVn(x * 0.022 + 60, z * 0.022)), den = (0.35 + 0.8 * mata) * (0.12 + 0.88 * clar) * (1 - campo * 0.9), longe = smooth(640, 120, z), molhado = y < IL.MAR + 0.35;
      // tabela da região: [tipo, chance por quadrado]
      let T, est = "tropical", td = 0;
      if (b === 1) {
        T = [["tree", y > 1.2 ? 0.045 : 0], ["rock", 0.03], ["bush", y > 1 ? 0.03 : 0], ["folhagem", y > 1.4 ? 0.01 : 0]];
        est = "palmeira";
        td = y > 1.5 ? 0.05 : 0;
      } else if (b === 3) {
        T = [["tree", molhado ? 0.07 : 0.14 * (0.4 + mata)], ["clay", !molhado && y < 1.7 ? 0.075 : 0], ["bush", molhado ? 0 : 0.04], ["rock", molhado ? 0 : 0.012], ["min_ferro", molhado ? 0 : 25e-4], ["folhagem", molhado ? 0 : 0.012], ["cipo_sono", molhado ? 0 : 4e-3]];
        est = a < 0.2 ? "emergente" : a < 0.68 ? "tropical" : "palmeira";
        td = molhado ? 0.12 : 0.3 * (0.4 + mata);
      } else if (alto) {
        T = [["tree", 0.03], ["bush", 0.03], ["rock", 0.028], ["min_ferro", 0.013], ["min_cobre", 0.014], ["min_estanho", 0.01], ["min_carvao", 0.012]];
        td = 0.05 * mata;
      } else if (b === 4) {
        T = [["tree", 0.06 * mata + 0.02], ["bush", 0.03], ["rock", 0.03], ["min_ferro", 7e-3], ["min_cobre", 0.012], ["min_estanho", 8e-3], ["min_carvao", 0.01], ["cupim", 3e-3]];
        td = 0.16 * mata;
      } else if (b === 5) {
        T = [["tree", 0.05 * mata], ["bush", 0.03], ["rock", 0.04], ["min_ferro", 9e-3], ["min_carvao", 6e-3], ["min_cobre", 4e-3], ["min_salitre", 2e-3]];
        td = 0.09 * mata;
      } else if (b === 6) {
        const R = Math.hypot(x - P.x, z - P.z);
        T = [["tree", R > 60 ? 0.05 : 0.014], ["bush", 0.03], ["rock", 0.02], ["min_ouro", R > 34 ? 9e-3 : 0], ["min_ferro", 4e-3], ["folhagem", 0.01]];
        td = R > 60 ? 0.14 : 0.02;
      } else if (b === 7) {
        const f = y > 20 ? 0 : 1 - y / 24;
        T = [["tree", 0.09 * f], ["bush", 0.03 * f], ["rock", 0.014], ["min_ferro", 0.013], ["min_obsidiana", y > 22 ? 0.011 : 2e-3], ["min_titanio", y > 60 ? 8e-3 : 0], ["min_enxofre", y > 30 ? 4e-3 : 0]];
        td = 0.24 * f;
      } else {
        T = [["tree", 0.25 * den], ["bush", 0.05], ["rock", 9e-3], ["min_ferro", 8e-4 + 42e-4 * longe], ["seringueira", 0.011 * den], ["cipo_sono", 0.011 * mata], ["castanha", 7e-3 * den], ["cupim", 4e-3 + campo * 0.01], ["folhagem", 0.016 * den], ["min_cobre", 1e-3 * longe], ["min_carvao", 1e-3 * longe]];
        est = a < 0.24 ? "emergente" : a < 0.8 ? "tropical" : "palmeira";
        td = 0.36 * den;
      }
      let q = u, t = null;
      for (const [id, p] of T) {
        if (q < p) {
          t = id;
          break;
        }
        q -= p;
      }
      const min = t && t.startsWith("min_");
      if (t && !(t === "tree" && inc > 1) && !(t !== "tree" && t !== "rock" && !min && inc > 0.8)) {
        const o = { ry: Math.floor(d1 * 4) * Math.PI / 2 };
        if (t === "tree") Object.assign(o, { style: est, s: 0.8 + b1 * 0.6, h: treeHeight(est, () => d1), r: est === "emergente" ? 1.1 : 0.45 });
        else if (t === "rock") o.s = (b === 1 ? 0.4 : 0.6) + b1 * (b === 1 ? 0.4 : 1), o.r = 0.85 * o.s;
        else if (t === "bush") o.s = 0.6 + b1 * 0.45, o.r = 0.7 * o.s;
        else if (t === "clay") o.s = 0.8 + b1 * 0.5, o.r = 0.8 * o.s;
        else if (min) o.s = 0.85 + b1 * (b === 7 || b === 4 ? 1 : 0.55), o.ry = d1 * TAU, o.r = 0.72 * o.s;
        else if (t === "seringueira") o.h = 8 + b1 * 3, o.r = 0.4;
        else if (t === "cupim") o.s = 0.7 + b1 * 0.5, o.r = 0.5 * o.s;
        else o.s = 0.85 + b1 * 0.4, o.r = 0.4;
        c.nodes.push(this.no(c, k, t, x, z, o));
        continue;
      }
      if (t || inc > 1 || u2 > Math.min(0.72, td * fill * 0.9)) continue;
      const e2 = b === 1 ? "palmeira" : b === 2 || b === 3 ? a2 < 0.24 ? "emergente" : a2 < 0.82 ? "tropical" : "palmeira" : "tropical";
      if (this.limpo(x, z, 0.45)) continue;
      c.deco.push(this.no(c, 512 + k, "tree", x, z, { style: e2, s: 0.8 + b2 * 0.6, h: treeHeight(e2, () => d2), ry: Math.floor(d2 * 4) * Math.PI / 2, r: e2 === "emergente" ? 1.1 : 0.45, amt: 1, max: 1, deco: true }));
    }
    for (const n of c.deco) if (this.mud.has(n.id) && n.amt >= 1) n.amt = 1;
    for (const l of [c.nodes, c.deco]) for (const n of l) n.col = w.spatial.add({ x: n.x, z: n.z, r: n.r, kind: "node", ref: n, solid: ilSolido(n) });
  }
  /** Plantinhas do chão. */
  *capim(c) {
    const Q = this.g.Q, hf = this.hf, N = Math.round(1575 * Q.undergrowth), V = this.veg;
    const r = makeRng((c.ix + 40) * 6151 + (c.iz + 40) * 12289 + 3);
    for (let k = 0; k < N; k++) {
      if (k % 48 === 47) {
        V.fixo = null;
        yield;
      }
      const x = c.ix * 64 + Math.floor(r() * 64) + 0.2 + r() * 0.6, z = c.iz * 64 + Math.floor(r() * 64) + 0.2 + r() * 0.6, p = r(), roll = r(), s = 0.7 + r() * 0.6, g = r() * Math.PI, t = 0.85 + r() * 0.3, b = hf.gr(hf.m.B, x, z);
      if (b === 1 || b === 0 || hf.gr(hf.m.TR, x, z) < 1.8) continue;
      const y = hf.surf(x, z);
      if (y < IL.MAR + 0.7 || p > (b === 7 ? y < 18 ? 0.5 : 0 : b === 4 || b === 5 ? 0.55 : b === 6 ? 0.4 : 1) || hf.slope(x, z) > 0.9) continue;
      if (hf.sites.some((q) => Math.hypot(q.x - x, q.z - z) < q.r * 0.85) || b === 4 && y > 60 && ilRioAlto(x, z)[0] < 1) continue;
      const mata = ilFb(x * 0.03 + 7, z * 0.03) > 0.46 && ilCampo(x, z) < 0.4, key = mata ? roll < 0.55 ? "g_fern" : roll < 0.95 ? "g_grass" : "g_flower" : roll < 0.84 ? "g_grass" : roll < 0.92 ? "g_flower" : roll < 0.97 ? "g_flower2" : "g_fern";
      V.q.setFromAxisAngle(V.up, g);
      V.fixo = c;
      V.put(c, key, new Matrix4().compose(V.v.set(x, y - 0.03, z), V.q, V.s.setScalar(s)), new Color().setScalar(t));
    }
    V.fixo = null;
  }
  /** Faz um pedaço inteiro aos poucos: quem chama decide quanto tempo gastar. */
  *obra(k, ix, iz) {
    const V = this.veg;
    let c = this.ped.get(k), n = 0;
    if (!c) {
      c = V.chunkAt(ix * 64 + 32, iz * 64 + 32);
      Object.assign(c, { ix, iz });
      this.ped.set(k, c);
      yield* this.semeia(c);
      for (const l of [c.nodes, c.deco]) for (const q of l) {
        V.addNode(q);
        if (++n % 16 === 0) yield;
      }
      yield* V.fecha(c);
      c.pronto = true;
      this.w.nodes.push(...c.nodes);
      this.w.deco.push(...c.deco);
      if (this.g.perfShadows) this.g.perfShadows.dirty = true;
      return;
    }
    yield* this.capim(c);
    yield* V.fecha(c);
    c.capim = true;
  }
  guarda(n) {
    if (n.amt < n.max) this.mud.set(n.id, [Math.round(n.amt * 10) / 10, Math.round(n.amt < 1 && !n.regenT ? 2 * IL_DIA : n.regenT), Math.round(this.agora())]);
    else this.mud.delete(n.id);
  }
  tira(k, c) {
    const V = this.veg, fora = new Set(c.nodes), fd = new Set(c.deco);
    for (const l of [c.nodes, c.deco]) for (const n of l) {
      this.guarda(n);
      this.w.spatial.remove(n.col);
      V.slots.delete(n);
    }
    this.w.nodes = this.w.nodes.filter((n) => !fora.has(n));
    this.w.deco = this.w.deco.filter((n) => !fd.has(n));
    for (const im of c.meshes.values()) im.dispose();
    V.group.remove(c.group, c.ground);
    V.chunks.delete(k);
    this.ped.delete(k);
    if (this.g.perfShadows) this.g.perfShadows.dirty = true;
  }
  /** tudo = true: cria já o que falta (começo da partida e teletransporte); senão gasta uns 1,5 ms por vez. */
  segue(px, pz, tudo) {
    const D = this.g.Q.viewDist, R = D + 46, Rc = Math.min(D, 75) + 50, c0 = Math.floor(px / 64), d0 = Math.floor(pz / 64), n = Math.ceil(R / 64), falta = [];
    if (this.fazendo) {
      // termina antes o que já começou
      const t0 = performance.now();
      while (tudo || performance.now() - t0 < 1.5) if (this.fazendo.next().done) {
        this.fazendo = null;
        break;
      }
      if (this.fazendo || !tudo) return;
    }
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const ix = c0 + i, iz = d0 + j, d = Math.hypot(ix * 64 + 32 - px, iz * 64 + 32 - pz);
      if (d > R || ix < -16 || iz < -16 || ix > 15 || iz > 15) continue;
      const k = ix + "," + iz, c = this.ped.get(k);
      if (!c) falta.push([d, ix, iz, k]);
      if (!c?.capim && this.g.Q.undergrowth && d < Rc + (tudo ? 40 : 0) && (c || tudo)) falta.push([d + (tudo ? 1e3 : 40), ix, iz, k]);
    }
    falta.sort((a, b) => a[0] - b[0]);
    if (tudo) for (const f of falta) for (const _ of this.obra(f[3], f[1], f[2])) ;
    else if (falta.length) this.fazendo = this.obra(falta[0][3], falta[0][1], falta[0][2]);
    for (const [k, c] of this.ped) if (c.pronto && Math.hypot(c.cx - px, c.cz - pz) > R + 60) this.tira(k, c);
  }
  /* --- recursos fixos da caverna --- */
  caverna() {
    const V = this.veg, r = makeRng(31), N = ILC.N, c = this.cav = { ix: 16, iz: 17, group: V.cavG, ground: V.cavG, cx: 0, cz: 0, meshes: /* @__PURE__ */ new Map(), lists: /* @__PURE__ */ new Map(), colors: /* @__PURE__ */ new Map(), nodes: [], deco: [] };
    const poe = (t, h, q, r0, r1) => {
      for (let i = 0, f = 0; i < 400 && f < q; i++) {
        const a = r() * TAU, d = r0 + r() * (r1 - r0), x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d, s = 0.8 + r() * 0.8;
        if (ILC.e(x, z) < s * 0.8 || Math.hypot(x - ILC.LX, z - ILC.LZ) < 12 || Math.hypot(x - ILC.PX, z - ILC.PZ) < 10 || c.nodes.some((n2) => Math.hypot(n2.x - x, n2.z - z) < 2.3)) continue;
        // deixa livre a passagem entre os túneis
        if (ILC.T.some(([p, q2]) => [p, q2].some((e) => Math.hypot(e.x - x, e.z - z) < 4.6))) continue;
        const l = ILG.claro(x, ILC.chao(x, z) + 1.2, z), n = this.no(c, c.nodes.length, t, x, z, { y: ILC.chao(x, z), s, ry: r() * TAU, r: 0.72 * s });
        void l;
        c.nodes.push(n);
        f++;
      }
    };
    poe("min_ferro", N.ferro, 15, 6, 15.5);
    poe("min_enxofre", N.ferro, 4, 7, 15);
    poe("min_carvao", N.ferro, 3, 7, 15);
    poe("min_salitre", N.lago, 6, 12.5, 16);
    poe("min_ferro", N.lago, 3, 12.5, 16);
    poe("min_cristal", N.cristal, 9, 4, 12);
    poe("min_salitre", N.cristal, 6, 3, 12);
    poe("min_obsidiana", N.lava, 7, 9, 15);
    poe("min_enxofre", N.lava, 6, 9, 15);
    poe("min_ferro", N.lava, 3, 9, 15);
    for (const n of c.nodes) {
      V.addNode(n);
      n.col = this.w.spatial.add({ x: n.x, z: n.z, r: n.r, kind: "node", ref: n, cav: true, solid: ilSolido(n) });
    }
    V.finish(c);
    for (const im of c.meshes.values()) im.castShadow = false;
    c.pronto = true;
    this.w.nodes.push(...c.nodes);
  }
  salva() {
    for (const c of this.ped.values()) for (const l of [c.nodes, c.deco]) for (const n of l) this.guarda(n);
    for (const n of this.cav?.nodes ?? []) this.guarda(n);
    const t = this.agora(), m = [];
    for (const [id, v] of this.mud) if (t - v[2] < 5 * IL_DIA) m.push([id, ...v]);
    return m.slice(-6e3);
  }
}
const IL_SOLIDO = /* @__PURE__ */ new Set(["tree", "rock", "seringueira", "cupim"]);
const ilSolido = (n) => n.deco ? () => n.amt > 0 : n.type === "seringueira" ? () => true : n.type === "tree" ? () => n.amt >= 1 : IL_SOLIDO.has(n.type) || n.type.startsWith("min_") ? () => n.amt >= 1 : () => false;
/* ---------- bichos por região ---------- */
S2("caranguejo", "Caranguejo-uçá", "aranha", "chao", "arisco", 0.32, 6, 0.6, 2.4, 0, 0, 2, 5, 3, 13191722, 9057818, "Mora em tocas na areia e corre de lado quando alguém chega.", { drops: { carne_crua: 1 } });
S2("escorpiao", "Escorpião-preto", "aranha", "chao", "defensivo", 0.38, 14, 0.6, 2.2, 9, 1.6, 1, 2, 3, 2500134, 5916218, "Vive no escuro das cavernas. A ferroada tem veneno.", { veneno: true, venenoDps: 1.2, venenoT: 6, drops: { veneno: 1 } });
S2("lagarto_fogo", "Lagarto-de-fogo", "lagarto", "floresta", "predador", 2.6, 130, 1.4, 6.8, 16, 11, 1, 2, 2, 3350048, 15755290, "Lagarto grande das encostas do vulcão, de barriga em brasa. Não tem medo de fogo.", { drops: { couro_fino: 2, carne_crua: 2 } });
Object.assign(FV2_LOOK, {
  caranguejo: { base: 13191722, knee: 15766122, dark: 8007184 },
  escorpiao: { base: 2500134, knee: 6047290, dark: 1315860 },
  lagarto_fogo: { base: 2759194, pattern: "pontosAmarelos", spot: 16738332, belly: 15755290, crest: 16729112, spikes: true, p: { tail: 0.62, tailN: 5 } }
});
/** chance de um grupo por quadrado de 96 m, por região: 1 praia, 2 mata, 3 rio/igapó, 4 serra, 5 morro, 6 ruínas, 7 vulcão, 0 mar, c campo */
const IL_FAUNA = {
  caranguejo: { 1: 0.9 }, tracaja: { 1: 0.4, 3: 0.35 }, capivara: { 1: 0.25, 3: 0.4 }, garca: { 1: 0.3, 3: 0.3 }, gamba: { 1: 0.1, 2: 0.06, 5: 0.1 },
  anta: { 2: 0.16, 3: 0.14 }, macaco_prego: { 2: 0.26, 6: 0.25 }, macaco_aranha: { 2: 0.16 }, guariba: { 2: 0.14, 3: 0.08 }, preguica: { 2: 0.22 }, onca: { 2: 0.07, 3: 0.03, 6: 0.32 }, onca_parda: { 2: 0.04, 4: 0.1, 7: 0.08 }, jaguatirica: { 2: 0.07 },
  cutia: { 2: 0.26, 5: 0.1 }, paca: { 2: 0.08, 3: 0.16 }, queixada: { 2: 0.03, 4: 0.16 }, cateto: { 2: 0.12, 4: 0.12 }, veado_mateiro: { 2: 0.16, c: 0.2 }, mutum: { 2: 0.16 }, jacu: { 2: 0.16, 6: 0.12 }, arara: { 2: 0.18, 3: 0.12 }, arara_azul: { 2: 0.05, 6: 0.08 }, tucano: { 2: 0.22 },
  harpia: { 2: 0.03, 4: 0.14 }, tamandua: { 2: 0.08, c: 0.25, 4: 0.06 }, tatu: { 2: 0.13, c: 0.1, 7: 0.05 }, tatu_canastra: { 2: 0.04, 4: 0.06 }, tatu_bola: { c: 0.25 }, quati: { 2: 0.1, 4: 0.08 }, ourico: { 2: 0.09 }, jabuti: { 2: 0.13, 6: 0.08 }, jararaca: { 2: 0.1, 5: 0.12, 6: 0.3 }, coral: { 2: 0.06, 6: 0.3 }, surucucu: { 2: 0.04, 5: 0.08, 6: 0.2 }, cascavel: { c: 0.12, 4: 0.13, 6: 0.15, 7: 0.16 },
  tarantula: { 2: 0.1, 5: 0.2, 6: 0.2 }, tucandeira: { 2: 0.07 }, sapo: { 2: 0.08, 3: 0.35 }, morpho: { 2: 0.18, 3: 0.2 }, beija_flor: { 2: 0.2, 6: 0.1 }, besouro_tita: { 2: 0.08 }, jacuraru: { 2: 0.1, 7: 0.1 }, sauim_coleira: { 2: 0.07 }, uacari: { 3: 0.12 }, mico_leao: { 2: 0.08 }, cachorro_vinagre: { 2: 0.05 }, morcego_vampiro: { 2: 0.05, 4: 0.08, 5: 0.35, 6: 0.25 },
  cavalo: { c: 0.35 }, cavalo_pantaneiro: { c: 0.25 }, puruca: { c: 0.25, 3: 0.05 }, bufalo: { c: 0.2, 3: 0.12 }, ema: { c: 0.3 }, seriema: { c: 0.3, 4: 0.08 }, lobo_guara: { c: 0.2, 4: 0.04 }, cervo_pantanal: { c: 0.12, 3: 0.12 },
  jacare: { 3: 0.42 }, ariranha: { 3: 0.14 }, boto: { 3: 0.3, 0: 0.05 }, peixe_boi: { 3: 0.12 }, piranha: { 3: 0.36 }, arraia: { 3: 0.22, 0: 0.12 }, sucuri: { 3: 0.18 }, pirarucu: { 3: 0.2 }, poraque: { 3: 0.15 }, peixe: { 3: 0.5, 0: 0.3 }, cigana: { 3: 0.22 }, tuiuiu: { 3: 0.14, 1: 0.05 }, iguana: { 3: 0.2, 1: 0.12 },
  urubu_rei: { 1: 0.05, 4: 0.16, 6: 0.1, 7: 0.16 }, lagarto_fogo: { 7: 0.36 }, formiga: {}
};
delete IL_FAUNA.formiga;
/** mínimo de grupos na ilha inteira: [quantos, quantos destes a até 400 m da praia]; o resto das espécies tem 5 */
const IL_MIN = {
  capivara: [14, 4], anta: [12, 2], veado_mateiro: [14, 3], cutia: [12, 3], jabuti: [9, 2], cateto: [8, 1], onca: [9, 0], jacare: [10, 0], boto: [8, 0], peixe_boi: [7, 0],
  cavalo: [6, 0], cavalo_pantaneiro: [6, 0], puruca: [6, 0], bufalo: [7, 0], cervo_pantanal: [7, 0], ema: [6, 0], arara: [6, 1], sucuri: [5, 0], caranguejo: [10, 4], lagarto_fogo: [8, 0]
};
let ilBichoId = 5e3;
function ilBicho(m, sp, x, z, hx, hz, gid, r) {
  return { id: ilBichoId++, group: gid, sp, x, z, y: 0, face: r() * TAU, hp: sp.hp, homeX: hx, homeZ: hz, timer: r() * 3, cd: 0, phase: r() * 10, speed: 0, alertT: 0, deadT: 0, stuckT: 0, state: "vagando", wp: null, perch: null, rng: makeRng(r() * 1e9 | 0), aggro: false, inWater: false, looted: false };
}
Object.assign(ILMundo.prototype, {
  /** Povoa um quadrado de 96 m (sempre os mesmos grupos, menos os caçados há pouco). */
  povoa(ix, iz) {
    const { hf, w, g } = this, K = ix + "," + iz, L = [], X0 = ix * 96, Z0 = iz * 96, mult = g.Q.fauna;
    let n = 0;
    for (const id in IL_FAUNA) {
      const sp = SPECIES[id], T = IL_FAUNA[id];
      if (!sp) continue;
      const r = makeRng((ix + 50) * 92821 + (iz + 50) * 68917 + cv2Hash(id) % 1e6), s = r();
      for (let k = 0; k < 7; k++) {
        const x = X0 + r() * 96, z = Z0 + r() * 96;
        const b = this.regiaoDe(x, z), p = T[b];
        if (p === void 0) continue;
        if (!habitatOk(hf, sp, x, z)) continue;
        if (s > p * mult) break;
        this.grupo(L, sp, b, x, z, K + ":" + id, 5e3 + ((ix + 50) * 101 + iz + 50) * 100 + n++ % 100, r);
        break;
      }
    }
    for (const [id, x, z, b, i] of this.fixos().get(K) ?? []) this.grupo(L, SPECIES[id], b, x, z, "f:" + id + i, 3e6 + cv2Hash(id) % 1e4 * 100 + i, makeRng(cv2Hash(id) % 1e6 + i * 77));
    this.poeBichos(L);
    return L;
  },
  /** Região do ponto do jeito que a tabela usa (c = campo). */
  regiaoDe(x, z) {
    const b = this.hf.gr(this.hf.m.B, x, z);
    return b === 2 && ilCampo(x, z) > 0.5 ? "c" : b === 2 && this.hf.surf(x, z) < IL.MAR ? 3 : b;
  },
  /** Um grupo de bichos em volta de (x, z), menos os que já foram domados ou caçados há pouco. */
  grupo(L, sp, b, x, z, key, gid, r) {
    const { hf, w } = this, m = this.mortos.get(key);
    if (m !== void 0 && this.agora() - m < 2 * IL_DIA) return;
    const q = sp.groupMin + Math.floor(r() * (sp.groupMax - sp.groupMin + 1)) - (this.levados.get(key) ?? 0);
    for (let i = 0; i < q; i++) {
      let ox = sp.plan === "formiga" ? 0 : (r() - 0.5) * 6, oz = sp.plan === "formiga" ? 0 : (r() - 0.5) * 6;
      if (!habitatOk(hf, sp, x + ox, z + oz)) ox = oz = 0;
      const a = ilBicho(this, sp, x + ox, z + oz, x, z, gid, r);
      if (sp.id === "onca" && b === 6) for (let c = 0; c < 200 && fv2VariantOf(sp, a) !== "preta"; c++) a.id = ilBichoId++;
      if (sp.plan === "formiga") a.phase = i / q * TAU;
      a.ilK = key;
      place(hf, a, sp.habitat === "copa" ? w.tallTreesNear(a.x, a.z, 40) : []);
      L.push(a);
    }
  },
  /** Grupos garantidos: nenhuma espécie pode faltar na ilha, em nenhum nível gráfico. quadrado -> [id, x, z, região, número] */
  fixos() {
    if (IL.fixos) return IL.fixos;
    const M2 = IL.fixos = /* @__PURE__ */ new Map(), hf = this.hf, y0 = hf.yRef;
    hf.yRef = 1e9;
    for (const id in IL_FAUNA) {
      const sp = SPECIES[id], T = IL_FAUNA[id], [n, perto] = IL_MIN[id] ?? [5, 0], r = makeRng(cv2Hash(id) % 1e6 + 9), P = [];
      if (!sp) continue;
      for (let k = 0; k < 4e4 && P.length < n; k++) {
        const x = (r() * 2 - 1) * 960, z = P.length < perto ? 480 + r() * 440 : (r() * 2 - 1) * 960, b = this.regiaoDe(x, z);
        if (T[b] === void 0 || P.some((q) => Math.hypot(q[0] - x, q[1] - z) < 110) || !habitatOk(hf, sp, x, z)) continue;
        const K = Math.floor(x / 96) + "," + Math.floor(z / 96);
        P.push([x, z]);
        (M2.get(K) ?? M2.set(K, []).get(K)).push([id, x, z, b, P.length]);
      }
    }
    hf.yRef = y0;
    return M2;
  },
  poeBichos(L) {
    this.w.animals.push(...L);
    if (this.g.mec?.cv) this.g.mec.cv.hn = -1;
  },
  preso(a) {
    return !!(a.pet || a.tm || a.petFoe || a.dm || a.cav && (a.cav.halter || a.cav.conf > 0) || this.g.mec?.mount?.a === a);
  },
  recolhe(L) {
    const g = this.g, F = g.fauna, s = /* @__PURE__ */ new Set();
    for (const a of L) {
      if (this.preso(a)) continue;
      if (a.hp <= 0 && a.ilK) this.mortos.set(a.ilK, this.agora());
      s.add(a);
      const r = F.rigs.get(a);
      if (r) {
        F.group.remove(r.root);
        F.rigs.delete(a);
        perfRigToPool(F, a.sp, r);
      }
      g.farAnim.delete(a);
      g.combat?.fx.delete(a);
    }
    if (!s.size) return;
    this.w.animals = this.w.animals.filter((a) => !s.has(a));
    if (g.mec?.cv) g.mec.cv.hn = -1;
  },
  fauna(px, pz, tudo) {
    const R = this.g.Q.dry ? 95 : 150, c0 = Math.floor(px / 96), d0 = Math.floor(pz / 96), n = Math.ceil((R + 68) / 96), falta = [];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const ix = c0 + i, iz = d0 + j, d = Math.hypot(ix * 96 + 48 - px, iz * 96 + 48 - pz), k = ix + "," + iz;
      if (d < R + 30 && !this.bichos.has(k)) falta.push([d, ix, iz, k]);
    }
    falta.sort((a, b) => a[0] - b[0]);
    for (const [, ix, iz, k] of tudo ? falta : falta.slice(0, 1)) this.bichos.set(k, this.povoa(ix, iz));
    for (const [k, L] of this.bichos) {
      if (k === "cav") continue;
      const [ix, iz] = k.split(",");
      if (Math.hypot(ix * 96 + 48 - px, iz * 96 + 48 - pz) < R + 110) continue;
      this.recolhe(L);
      this.bichos.delete(k);
    }
    // bichos da caverna: só perto dela
    const perto = IL.dentro || Math.hypot(px - IL.boca[0], pz - IL.boca[1]) < 40, cav = this.bichos.get("cav");
    if (perto && !cav) this.bichos.set("cav", this.povoaCaverna());
    else if (!perto && cav && Math.hypot(px - IL.boca[0], pz - IL.boca[1]) > 90) {
      this.recolhe(cav);
      this.bichos.delete("cav");
    }
  },
  povoaCaverna() {
    const { hf, w } = this, N = ILC.N, r = Math.random, L = [];
    let gid = 4e3;
    for (const [id, sala, q] of [["morcego_vampiro", "ferro", 5], ["tarantula", "ferro", 3], ["escorpiao", "ferro", 2], ["morcego_vampiro", "lago", 4], ["escorpiao", "lago", 3], ["surucucu", "lago", 1], ["tarantula", "cristal", 3], ["escorpiao", "cristal", 3], ["morcego_vampiro", "cristal", 3], ["lagarto_fogo", "lava", 1], ["escorpiao", "lava", 3]]) {
      const sp = SPECIES[id], h = N[sala], key = "cav:" + id + sala, m = this.mortos.get(key);
      gid++;
      if (m && this.agora() - m < 2 * IL_DIA) continue;
      for (let i = 0; i < q; i++) for (let t = 0; t < 30; t++) {
        const a = r() * TAU, d = Math.sqrt(r()) * h.r * 0.85, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d;
        const b = ilCtx(hf, x, h.y + 1, z, () => {
          if (!habitatOk(hf, sp, x, z) || w.spatial.blocked(x, z, 0.5)) return null;
          const o = ilBicho(this, sp, x, z, h.x, h.z, gid, r);
          place(hf, o, []);
          return o;
        });
        if (!b) continue;
        b.ilK = key;
        b.sub = true;
        L.push(b);
        break;
      }
    }
    this.poeBichos(L);
    return L;
  }
});
{
  const ua = updateAnimal;
  updateAnimal = function(a, dt, hour, w) {
    const hf = w.hf;
    if (!hf.ilha) return ua(a, dt, hour, w);
    if (IL.dentro && !a.sub && !a.pet && a.y > ILC.topo) return;
    const y0 = hf.yRef, a0 = IL.agua;
    // o pet do lado do dono anda na mesma camada que ele
    hf.yRef = a.pet && IL.dentro && ILC.sob(a.x, a.z, w.py) ? w.py : a.y;
    IL.agua = hf.nivel(a.x, a.z);
    ua(a, dt, hour, w);
    // pet preso atrás de uma curva do túnel (ou jogado na pedra) volta para perto do dono
    if (a.pet && IL.dentro && a.pet.mode === "seguir" && IL.jogo?.mec?.mount?.a !== a) {
      const d = dist(a.x, a.z, w.px, w.pz);
      if (d > 14 && d < 60 || d < 60 && !ILC.sob(a.x, a.z, w.py + 6)) {
        a.x = w.px;
        a.z = w.pz;
        a.y = hf.yRef = w.py;
      }
    }
    if (a.sub || hf.yRef < ILC.topo) {
      if (ILC.sob(a.x, a.z, a.y) && a.sp.plan === "morcego") a.y = Math.min(a.y, ILC.teto(a.x, a.z) - 0.5);
    }
    hf.yRef = y0;
    IL.agua = a0;
  };
}
/* ---------- jogador, câmera e colisão na ilha ---------- */
/** Ajustes no mundo da ilha: colisões separadas entre a superfície e a caverna. */
function ilMundo(w) {
  const sp = w.spatial, hf = w.hf, P = Spatial.prototype, na = (x, z, r) => x > ILC.x0 - r && x < IL.boca[0] + r && z > ILC.z0 - r && z < ILC.z0 + ILC.D + r;
  sp.query = function(x, z, r, fn) {
    if (!na(x, z, r + 4)) return P.query.call(this, x, z, r, fn);
    const s = hf.sub(x, z);
    P.query.call(this, x, z, r, (c) => {
      if (!!c.cav === s) fn(c);
    });
  };
  sp.add = function(c) {
    if (c.cav === void 0 && hf.yRef < ILC.topo && hf.sub(c.x, c.z)) c.cav = true;
    return P.add.call(this, c);
  };
  sp.push = function(p, rad) {
    P.push.call(this, p, rad);
    if (hf.yRef < ILC.topo && ILC.caixa(p.x, p.z) && ILC.e(p.x, p.z) > -4 && hf.yRef < ILC.teto(p.x, p.z) + 1) ILC.empurra(p, rad);
  };
  const cd = w.clearDeco;
  w.clearDeco = function(x, z, r) {
    const m = IL.mundo;
    if (!hf.sub(x, z)) {
      const L = m?.limpos ?? (IL.limposCedo ??= []);
      if (!L.some((q) => Math.abs(q[0] - x) < 0.3 && Math.abs(q[1] - z) < 0.3 && q[2] >= r)) L.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, r]);
    }
    return cd.call(this, x, z, r);
  };
}
{
  const W0 = World;
  World = class World extends W0 {
    constructor(cfg, o) {
      if (cfg.id === "ilha") {
        IL.agua = IL.MAR;
        IL.dentro = false;
        IL.mundo = null;
        IL.limposCedo = null;
      }
      super(cfg, o);
      if (this.hf.ilha) ilMundo(this);
    }
  };
}
/** Dano de queda (todos os mapas): até 4 m nada, depois 8 por metro; água funda zera, rasa corta pela metade. */
function ilQueda(g, d, fundo) {
  if (d <= 4 || fundo >= 1.5) return 0;
  const v = (d - 4) * 8 * (fundo > 0.35 ? 0.5 : 1);
  if (v >= 1) g.hurt(v, "Queda");
  return v;
}
{
  const up = Player.prototype.update;
  Player.prototype.update = function(dt, ...a) {
    const hf = this.world.hf, g = IL.jogo, il = hf.ilha, ox = this.x, oy = this.y, oz = this.z, ar = !this.ground && !this.swimming, vy = this.vy, montado = !!g?.mec?.mount;
    if (il) {
      hf.yRef = oy;
      IL.agua = hf.nivel(ox, oz);
    }
    up.call(this, dt, ...a);
    if (g?.player !== this) return;
    if (il) {
      if (ILC.sob(this.x, this.z, this.y, 0.6)) {
        const t = ILC.teto(this.x, this.z) - (montado ? 2.4 : 1.8), c = ILC.chao(this.x, this.z);
        if (this.y > t && t > c) {
          this.y = t;
          this.vy = Math.min(0, this.vy);
          this.pos.y = this.y;
          this.char.root.position.y = this.y;
        }
      } else if (!montado && this.ground && this.y - oy > 0.02) {
        // ladeira íngreme demais não dá para subir a pé
        const S = hf.surf(this.x, this.z), d = Math.hypot(this.x - ox, this.z - oz);
        if (Math.abs(S - this.y) < 0.06 && S - oy > 1.5 * d) {
          let nx = ox, nz = oz;
          for (const [x, z] of [[this.x, oz], [ox, this.z]]) if (hf.surf(x, z) - oy <= 1.5 * (Math.abs(x - ox) + Math.abs(z - oz)) + 1e-3) {
            nx = x;
            nz = z;
            break;
          }
          this.x = nx;
          this.z = nz;
          this.y = Math.max(hf.surf(nx, nz), Math.min(oy, this.y));
          this.pos.set(nx, this.y, nz);
          this.char.root.position.copy(this.pos);
        }
      }
      // correnteza que devolve quem nada para longe
      const q = Math.max(Math.abs(this.x), Math.abs(this.z)) - 925;
      if (q > 0 && this.swimming) {
        const f = Math.min(6, q * q * 25e-4) * dt, l = Math.hypot(this.x, this.z);
        this.x -= this.x / l * f;
        this.z -= this.z / l * f;
        if (q > 20) g.tip("il_mar", "A correnteza puxa você de volta para a ilha.");
      }
      hf.yRef = this.y;
      IL.agua = hf.nivel(this.x, this.z);
      IL.dentro = ILC.sob(this.x, this.z, this.y);
    }
    if (montado || !this.stats.alive || Math.abs(this.y - oy) > Math.abs(vy) * dt * 2 + 3) {
      this.ilTopo = null;
      return;
    }
    const agora = !this.ground && !this.swimming;
    if (agora) this.ilTopo = Math.max(this.ilTopo ?? oy, this.y);
    else if (ar && this.ilTopo != null) {
      const chao = hf.H(this.x, this.z), d = Math.min(this.ilTopo - this.y, vy * vy / 38 + 0.8);
      this.ilTopo = null;
      // pousou numa construção por cima da água? então vale como chão
      const f = this.y > chao + 0.4 && !this.swimming ? 0 : hf.waterDepth(this.x, this.z);
      if (d > 4 && f >= 1.5) RAMOS.emit("anim", { quem: "jogador", tipo: "mergulho", dur: 0.6 });
      ilQueda(g, d, f);
    } else this.ilTopo = null;
  };
  const cu = CameraRig.prototype.update;
  CameraRig.prototype.update = function(dt, t) {
    const hf = this.hf;
    if (!hf.ilha || !IL.dentro) return cu.call(this, dt, t);
    hf.H = (x, z) => ILC.caixa(x, z) ? ILC.chao(x, z) - 0.3 : hf.surf(x, z);
    try {
      cu.call(this, dt, t);
    } finally {
      delete hf.H;
    }
    if (this.fp) return;
    // a câmera não atravessa a pedra: anda da cabeça até ela e para antes da parede
    const c = this.cam.position, x0 = t.x, y0 = t.y + this.eye, z0 = t.z, dx = c.x - x0, dy = c.y - y0, dz = c.z - z0, l = Math.hypot(dx, dy, dz) || 1;
    let k = 0;
    for (let s = 0.25; s <= l + 0.01; s += 0.25) {
      const q = Math.min(1, s / l), x = x0 + dx * q, y = y0 + dy * q, z = z0 + dz * q;
      if (x < IL.boca[0] - 0.5 && (ILC.e(x, z) < 0.55 || y > ILC.teto(x, z) - 0.55 || y < ILC.chao(x, z) + 0.25)) break;
      k = q;
    }
    this.ilK = Math.min(k, (this.ilK ?? 1) + dt * 1.5);
    c.set(x0 + dx * this.ilK, y0 + dy * this.ilK, z0 + dz * this.ilK);
  };
}
/* construções: cada peça pergunta o chão da sua própria altura */
for (const k of ["add", "stilts", "setCols"]) {
  const f = BldStore.prototype[k];
  BldStore.prototype[k] = function(...a) {
    const hf = this.hf;
    if (!hf.ilha) return f.apply(this, a);
    const y0 = hf.yRef;
    hf.yRef = k === "add" ? a[3] : k === "stilts" ? a[1].y : a[0].y;
    try {
      return f.apply(this, a);
    } finally {
      hf.yRef = y0;
    }
  };
}
{
  const f = BldStore.prototype.groundY;
  BldStore.prototype.groundY = function(x, z, y) {
    const hf = this.hf;
    if (!hf.ilha) return f.call(this, x, z, y);
    const y0 = hf.yRef;
    hf.yRef = y;
    const r = f.call(this, x, z, y);
    hf.yRef = y0;
    return r;
  };
}
/* ---------- partida ---------- */
{
  const G2 = Game.prototype, load = G2.load, bv = G2.buildView, mb = Hud.prototype.setMapBase, sh = MapView.prototype.show, pp = perfPrecompute, st = start, th = Menus.prototype.thumb;
  G2.load = function(d) {
    const s = d.ramos?.ilha, w = this.world, hf = w.hf;
    if (!hf.ilha) return load.call(this, d);
    const add = w.addPB;
    let i = 0;
    w.addPB = function(...a) {
      const y0 = hf.yRef, cav = s?.pb?.includes(i++);
      hf.yRef = cav ? ILC.chao(a[1], a[2]) : 1e9;
      const b = add.apply(this, a);
      b.ilCav = !!cav;
      hf.yRef = y0;
      return b;
    };
    hf.yRef = typeof s?.y === "number" ? s.y + 0.3 : 1e9;
    load.call(this, d);
    delete w.addPB;
  };
  G2.buildView = function(b) {
    const hf = this.world.hf;
    if (!hf.ilha) return bv.call(this, b);
    b.ilCav ??= hf.sub(b.x, b.z);
    const y0 = hf.yRef;
    hf.yRef = b.ilCav ? ILC.chao(b.x, b.z) : 1e9;
    bv.call(this, b);
    hf.yRef = y0;
  };
  const rs = G2.respawn;
  G2.respawn = function() {
    if (this.world.hf.ilha) this.world.hf.yRef = 1e9;
    IL.queima = 0;
    rs.call(this);
  };
  /* mapa e minimapa com as cores das regiões */
  Hud.prototype.setMapBase = function(w) {
    const hf = w.hf;
    if (!hf.ilha) return mb.call(this, w);
    this.base = ilPinta(hf, 640);
  };
  MapView.prototype.show = function(w, fog, base, p) {
    sh.call(this, w, fog, base, p);
    if (!w.hf.ilha) return;
    const g = this.c.getContext("2d");
    g.textAlign = "center";
    g.font = 'bold 19px "Alegreya Sans SC", sans-serif';
    for (const [n, x, z] of [[1, 0, 862], [2, 0, 520], [3, -450, 60], [4, 500, 240], [5, 430, -300], [6, -500, -330], [7, -20, -420]]) {
      if (!fog.isSeen(x, z)) continue;
      const X = (x + 1e3) * 0.45, Y = (z + 1e3) * 0.45;
      g.fillStyle = "#000b";
      g.fillText(IL.NOMES[n], X + 1.5, Y + 1.5);
      g.fillStyle = "#fffbe8";
      g.fillText(IL.NOMES[n], X, Y);
    }
    g.textAlign = "start";
  };
  const F0 = FogOfWar;
  FogOfWar = class FogOfWar extends F0 {
    constructor(half) {
      super(half);
      if (half < 500) return;
      this.N = 256;
      this.seen = new Uint8Array(65536);
      this.full.width = this.full.height = 256;
    }
  };
  /* desenho da ilha no cartão de escolha do mapa */
  Menus.prototype.thumb = function(c, m) {
    if (m.id !== "ilha") return th.call(this, c, m);
    const g = c.getContext("2d"), W = c.width, H = c.height, img = g.createImageData(W, H);
    const q = ilGera(16);
    let r;
    do r = q.next();
    while (!r.done);
    const D = r.value, Q = D.Q;
    const at = (x, z) => {
      const i = clamp(Math.round((x + 1024) / 16), 0, Q - 1), j = clamp(Math.round((z + 1024) / 16), 0, Q - 1);
      return j * Q + i;
    }, C2 = { 0: 4889289, 1: 15326620, 2: 4164139, 3: 5992503, 4: 9275265, 5: 8359761, 6: 10263680, 7: 5524808 }, put = (x, y, v) => {
      const o = (y * W + x) * 4;
      img.data.set([v[0], v[1], v[2], 255], o);
    };
    for (let i = 0; i < W; i++) {
      let top = H;
      const x = (i / W * 2 - 1) * 1250;
      for (let j = 0; j <= 220; j++) {
        const z = 1e3 - j / 220 * 2e3, fora = Math.abs(x) > 1e3, k = at(x, z), y = fora ? -5 : D.H[k], sy = Math.round(H - 4 - j / 220 * H * 0.62 - Math.max(y, 0) * 0.3 * (1 - j / 220 * 0.25));
        if (sy >= top) continue;
        let v = y < 0 ? [38, 128, 168] : D.L[k] > 90 ? [255, 140, 40] : (() => {
          const n = C2[D.B[k]], e = (D.H[Math.min(k + 1, Q * Q - 1)] - D.H[Math.max(0, k - 1)]) / 32, s = clamp(0.95 + e * 0.7, 0.45, 1.3);
          return [(n >> 16) * s, (n >> 8 & 255) * s, (n & 255) * s];
        })();
        for (let yy = Math.max(0, sy); yy < top; yy++) put(i, yy, v);
        top = Math.max(0, sy);
      }
      for (let yy = 0; yy < top; yy++) {
        const k = yy / H;
        put(i, yy, [70 + k * 150, 150 + k * 110, 225]);
      }
    }
    g.putImageData(img, 0, 0);
  };
  perfPrecompute = function(cfg) {
    if (cfg?.id !== "ilha") return pp(cfg);
    if (IL.mapa || IL.pre || typeof document === "undefined") return;
    const tique = () => {
      IL.pre = 0;
      if (!IL.jogo && !ilTrabalha(6)) IL.pre = setTimeout(tique, 4);
    };
    IL.pre = setTimeout(tique, 60);
  };
  /* carregamento com barra: o relevo é calculado em fatias antes de montar a partida */
  const G0 = Game, ESPERA = { ilha: true };
  let fatiado = false;
  Game = new Proxy(G0, { construct(T, a, n) {
    if (fatiado && a[2]?.map?.id === "ilha" && !IL.mapa) throw ESPERA;
    return Reflect.construct(T, a, n === Game ? T : n);
  } });
  start = function(make) {
    const barra = (k) => {
      const n = menus.root.querySelector(".note");
      if (n) n.innerHTML = `Erguendo a serra, a caverna e o vulcão…<span style="display:block;height:10px;margin-top:12px;border-radius:5px;background:rgba(255,255,255,.14);overflow:hidden"><i style="display:block;height:100%;width:${Math.round(k * 100)}%;background:var(--gold2,#f0d27a)"></i></span>`;
    };
    st(() => {
      fatiado = true;
      try {
        make();
      } catch (e) {
        if (e !== ESPERA) throw e;
        const passo = () => {
          if (!ilTrabalha(28)) {
            barra(IL.andamento * 0.9);
            setTimeout(passo, 0);
            return;
          }
          barra(0.94);
          setTimeout(() => {
            make();
            menus.hide();
          }, 40);
        };
        setTimeout(() => {
          menus.loading("Preparando a ilha");
          passo();
        }, 0);
      } finally {
        fatiado = false;
      }
    });
  };
}
/** Mapa visto de cima, com sombra do relevo. */
function ilPinta(hf, S) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d"), im = g.createImageData(S, S), { H, B, L, TR, Q, P } = hf.m, k = new Color();
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = (i / S * 2 - 1) * 1e3, z = (j / S * 2 - 1) * 1e3, I = Math.round((x + IL.M) / P), J = Math.round((z + IL.M) / P), q = J * Q + I, h = H[q], o = (j * S + i) * 4;
    if (h < IL.MAR) {
      const d = smooth(0, -8, h);
      im.data.set([52 - d * 22, 138 - d * 44, 168 - d * 40, 255], o);
      continue;
    }
    const v = L[q] > 110 ? [1, 0.2, 0.02] : ilCorChao(hf, x, z, h, B[q], TR[q]), s = clamp(0.95 + (H[q + 1] - H[q - 1] + H[q + Q] - H[q - Q]) * 0.09, 0.45, 1.4);
    k.setRGB(v[0], v[1], v[2]).convertLinearToSRGB();
    im.data.set([k.r * 255 * s, k.g * 255 * s, k.b * 255 * s, 255], o);
  }
  g.putImageData(im, 0, 0);
  return c;
}
/* ---------- ligação com o jogo ---------- */
RAMOS.on("init", (g) => {
  IL.jogo = g;
  const w = g.world, hf = w.hf, s = g.ramosSave?.ilha;
  ShaderChunk.fog_fragment = hf.ilha ? IL_FOG : IL_FOG0;
  if (!hf.ilha) return;
  const dry = !!g.Q.dry, sc = g.gfx.scene, p = g.player;
  ILC.faz();
  const m = IL.mundo = new ILMundo(g);
  for (const [id, a, r, t] of s?.mud ?? []) m.mud.set(id, [a, r, t]);
  for (const [k, t] of s?.mortos ?? []) m.mortos.set(k, t);
  for (const [k, n] of s?.levados ?? []) m.levados.set(k, n);
  for (const q of [...s?.limpos ?? [], ...IL.limposCedo ?? []]) if (!m.limpos.some((o) => o[0] === q[0] && o[1] === q[1] && o[2] >= q[2])) m.limpos.push(q);
  IL.limposCedo = null;
  if (typeof s?.y === "number") {
    hf.yRef = s.y + 0.3;
    p.y = hf.H(p.x, p.z);
  } else p.y = hf.surf(p.x, p.z);
  hf.yRef = p.y;
  IL.agua = hf.nivel(p.x, p.z);
  IL.dentro = ILC.sob(p.x, p.z, p.y);
  IL.fundo = 0;
  IL.queima = IL.calorT = IL.lavaT = 0;
  p.pos.set(p.x, p.y, p.z);
  ilMarcos(w, sc);
  m.cavV = ILG.faz(dry);
  sc.add(m.cavV);
  m.caverna();
  m.queda = new ILQueda(hf, dry);
  sc.add(m.queda.group);
  g.water.mesh.position.y = IL.MAR;
  // sombras: os lançadores precisam de espaço fixo, porque a mata vai e vem
  if (g.perfShadows) {
    const q = g.perfShadows;
    g.veg.semSombra = true;
    for (const [k, d] of g.veg.kinds) if (d.shadow && !q.proxies.has(k)) {
      const i = new InstancedMesh(d.geo, d.mat, k.startsWith("min_") ? 500 : 2600);
      i.count = 0;
      i.castShadow = true;
      i.receiveShadow = false;
      i.frustumCulled = false;
      i.instanceMatrix.setUsage(35048);
      if (!d.geo.boundingSphere) d.geo.computeBoundingSphere();
      q.proxies.set(k, i);
      q.group.add(i);
    }
    g.veg.group.add(q.group);
  }
  m.longe = new ILLonge(g);
  IL.chaoV.segue(p.x, p.z, g.Q.viewDist + 40, 999);
  m.segue(p.x, p.z, true);
  // desenho: primeiro a vista longe, depois o jogo por cima
  const X = g.gfx, rd = X.render, R = X.renderer;
  R.info.autoReset = false;
  X.render = function() {
    R.info.reset();
    ilCena(g, m);
    if (m.semLonge) return rd.call(this);
    m.longe.desenha(R, this.camera);
    const bg = this.scene.background;
    this.scene.background = null;
    R.autoClear = false;
    R.clearDepth();
    rd.call(this);
    R.autoClear = true;
    this.scene.background = bg;
  };
  // no carregamento, prepara um bicho de cada espécie da ilha para não travar depois
  const wu = X.warmup;
  X.warmup = function() {
    const L = w.animals;
    w.animals = Object.keys(IL_FAUNA).concat("escorpiao").map((id) => ({ sp: SPECIES[id] })).filter((a) => a.sp);
    try {
      wu.call(this);
      R.compile(m.longe.cena, m.longe.cam);
    } finally {
      w.animals = L;
    }
  };
  if (!g.tips.has("il_ini")) setTimeout(() => !g.stopped && g.tip("il_ini", "Você está na Praia do Naufrágio. Siga a trilha para o norte: mata, rio, serra, caverna, ruínas e vulcão. Longe da praia o minério é melhor e o perigo também."), 9e3);
});
/** Luz, neblina e o que aparece, conforme o jogador está fora ou dentro da caverna. */
function ilCena(g, m) {
  const p = g.player, X = g.gfx, k = IL.dentro ? smooth(5, 36, IL.boca[0] - p.x) : 0, c = X.camera.position;
  if (m.luzQuadro !== g.sky.sunDir.x + g.t * 1e3 + p.x) {
    m.luzQuadro = g.sky.sunDir.x + g.t * 1e3 + p.x;
    ilU.uDia.value = 0.1 + 0.9 * g.sky.daylight;
    const f = X.fog;
    if (k > 0) {
      X.sun.intensity *= (1 - k) ** 2;
      X.hemi.intensity = lerp$1(X.hemi.intensity, 0.85, k);
      f.color.multiplyScalar(1 - 0.97 * k);
      f.far = lerp$1(f.far, 95, k);
    }
    IL.fundo = k;
  }
  const fora = !IL.dentro || IL.boca[0] - c.x < 48;
  m.semLonge = !fora;
  IL.chaoV.group.visible = fora;
  g.veg.group.visible = true;
  for (const q of g.veg.chunks.values()) if (!fora) q.group.visible = q.ground.visible = false;
  m.cavV.visible = IL.dentro || Math.hypot(p.x - IL.boca[0], p.z - IL.boca[1]) < g.Q.viewDist;
  g.veg.cavG.visible = IL.dentro;
  g.water.mesh.visible = !IL.dentro || IL.boca[0] - c.x < 6 && c.x > IL.boca[0] - 6;
  if (g.amb?.group) g.amb.group.visible = !IL.dentro;
  const T = g.torch, F = g.fireLight;
  ilU.uLamp.value.set(p.x + Math.sin(p.face) * 0.4, p.y + 1.7, p.z + Math.cos(p.face) * 0.4, T.intensity > 0 ? 0.95 + (T.intensity - 13) * 0.03 : 0.13);
  ilU.uFogo.value.set(F.position.x, F.position.y, F.position.z, F.intensity > 0 ? 1.1 : 0);
}
RAMOS.on("tick", (dt, g) => {
  const w = g.world, hf = w.hf, p = g.player;
  // queda montado: o susto divide entre o bicho e o dono
  const M2 = g.mec?.mount;
  if (M2) {
    if (!M2.grounded) IL.topoM = Math.max(IL.topoM ?? -1e9, M2.a.y);
    else if (IL.topoM != null) {
      const d = IL.topoM - M2.a.y, f = ilCtx(hf, M2.a.x, M2.a.y, M2.a.z, () => hf.waterDepth(M2.a.x, M2.a.z));
      IL.topoM = null;
      if (d > 5 && d < 300) ilQueda(g, 4 + (d - 4) * 0.5, f);
    }
  } else IL.topoM = null;
  if (!hf.ilha) return;
  const m = IL.mundo, D = g.Q.viewDist;
  ilU.uT.value += dt;
  if (ilU.uT.value > 3600) ilU.uT.value = 0;
  // o mundo anda junto com o jogador
  const pulo = Math.hypot(p.x - (m.ux ?? p.x), p.z - (m.uz ?? p.z)) > 40;
  m.ux = p.x;
  m.uz = p.z;
  m.vez = (m.vez ?? 0) + 1;
  // cada coisa num quadro diferente, para não somar
  if (pulo || m.vez % 3 === 0) IL.chaoV.segue(p.x, p.z, D + 40, pulo ? 999 : 1);
  if (pulo || !IL.dentro && m.vez % 3) m.segue(p.x, p.z, pulo);
  if (pulo || m.vez % 9 === 1) m.fauna(p.x, p.z, pulo || m.vez === 1);
  if (!IL.dentro) m.longe.anda(ilU.uT.value, p.x, p.z);
  const pq = Math.hypot(p.x - m.queda.x, p.z - m.queda.z);
  m.queda.group.visible = pq < D + 150 && !IL.dentro;
  if (pq < D + 60) m.queda.anda(ilU.uT.value, g.sky.daylight);
  if (m.vez % 12 === 0) {
    if (!IL.dentro) g.fog.reveal(p.x, p.z, 85);
    const r = IL.dentro ? 8 : hf.gr(hf.m.B, p.x, p.z);
    if (r && r !== m.reg) {
      m.regT = (m.regT ?? 0) + 1;
      if (m.regT > 4) {
        m.reg = r;
        m.regT = 0;
        const k = "il_r" + r;
        if (!g.tips.has(k) && p.stats.alive) {
          g.tips.add(k);
          g.hud.showBanner("Região encontrada", IL.NOMES[r], ["", "Nível 1 a 5", "Nível 5 a 15 · onça à noite", "Nível 10 a 20 · cuidado na água", "Nível 15 a 30 · cobre, estanho e carvão", "Nível 25 a 40 · a entrada da caverna fica a leste", "Nível 35 a 50 · ouro", "Nível 50 a 60 · o calor tira vida", "Nível 25 a 40 · leve uma tocha"][r]);
        }
      }
    } else m.regT = 0;
  }
  // lava e calor
  if (!p.stats.alive || g.dead) {
    IL.queima = 0;
    return;
  }
  const chao = hf.H(p.x, p.z), lv = hf.lava(p.x, p.z), sub = IL.dentro;
  IL.lavaT -= dt;
  if (lv > 0.5 && p.y < (sub ? ILC.PN + 0.5 : chao + 0.7)) {
    IL.queima = 5;
    if (IL.lavaT <= 0) {
      IL.lavaT = 0.4;
      g.hurt(16, "Lava");
    }
  } else if (IL.queima > 0) {
    IL.queima -= dt;
    if (p.swimming) IL.queima = 0;
    else if (IL.lavaT <= 0) {
      IL.lavaT = 1;
      g.hurt(4, "Queimando");
    }
  }
  IL.calorT += dt;
  if (IL.calorT > 2) {
    IL.calorT = 0;
    let q = 0;
    if (sub) q = Math.hypot(p.x - ILC.PX, p.z - ILC.PZ) < ILC.PR + 4.5 ? 1 : 0;
    else if (Math.hypot(p.x - IL.vulcao[0], p.z - IL.vulcao[1]) < IL.RV + 20) {
      if (Math.hypot(p.x - IL.vulcao[0], p.z - IL.vulcao[1]) < 78) q = 1.4;
      else for (let i = 0; i < 8 && !q; i++) if (hf.lava(p.x + Math.cos(i * TAU / 8) * 7, p.z + Math.sin(i * TAU / 8) * 7) > 0.45) q = 1;
    }
    if (q && lv < 0.5) {
      g.tip("il_calor", "O calor da lava tira vida aos poucos. Afaste-se ou vista o traje contra calor.");
      g.hurt(3 * q, "Calor");
    }
  }
});
RAMOS.on("salva", (o, g) => {
  const m = IL.mundo, w = g.world;
  if (!w.hf.ilha || !m) return;
  const t = m.agora();
  o.ilha = { v: 1, y: Math.round(g.player.y * 100) / 100, mud: m.salva(), limpos: m.limpos.slice(-3e3), mortos: [...m.mortos].filter(([, v]) => t - v < 2 * IL_DIA), levados: [...m.levados], pb: w.pbs.map((b, i) => b.ilCav ? i : -1).filter((i) => i >= 0) };
});
{
  const ser = Game.prototype.serialize;
  Game.prototype.serialize = function() {
    if (!this.world.hf.ilha) return ser.call(this);
    // os recursos da ilha vão em ramos.ilha (só o que mudou)
    const w = this.world, n = w.nodes;
    w.nodes = [];
    try {
      return ser.call(this);
    } finally {
      w.nodes = n;
    }
  };
}
RAMOS.on("matou", (a) => a.ilK && IL.mundo?.mortos.set(a.ilK, IL.mundo.agora()));
RAMOS.on("domou", (a) => {
  const L = a.ilK && IL.mundo?.levados;
  if (L) L.set(a.ilK, (L.get(a.ilK) ?? 0) + 1);
});
RAMOS.on("para", (g) => {
  if (IL.jogo !== g) return;
  IL.jogo = null;
  IL.agua = IL.MAR;
  IL.dentro = false;
  ShaderChunk.fog_fragment = IL_FOG0;
});
/* ---------- coleta ---------- */
/** O que um ponto de coleta da ilha dá e o que ele pede. undefined se não for da ilha. */
function ilColeta(n, g) {
  const d = IL_COLETA[n?.type];
  if (!d) return void 0;
  const h = g.player.heldItem;
  if (d.nv) {
    const nv = IL_PIC[h] ?? 0;
    return { item: d.item, ok: nv >= d.nv, precisa: IL_PIC_NOME[d.nv], nivel: d.nv, ferramenta: "picareta", tempo: Math.max(0.3, 0.62 - 0.08 * (nv - d.nv)), qtd: nv > d.nv ? 2 : 1 };
  }
  if (d.faca) return { item: d.item, ok: IL_FACA.has(h), precisa: "faca", nivel: 1, ferramenta: "faca", tempo: 0.8, qtd: 1 };
  return { item: d.item, ok: true, precisa: "", nivel: 0, ferramenta: "", tempo: 0.6, qtd: 1 };
}
RAMOS.on("coleta", (n, g) => ilColeta(n, g));
RAMOS.on("usa", (t, g) => {
  if (t.kind !== "node") return;
  const n = t.n, p = g.player, h = p.heldItem;
  let r = ilColeta(n, g);
  // picaretas e machado melhores também servem nas pedras e árvores comuns
  if (!r && n.type === "rock" && IL_PIC[h] > 1) r = { item: "pedra", ok: true, ferramenta: "picareta", tempo: 0.4, qtd: Math.min(3, IL_PIC[h] - 0) };
  if (!r && n.type === "tree" && h === "machado_ferro") r = { item: "madeira", ok: true, ferramenta: "machado", tempo: 0.36, qtd: 2 };
  if (!r) return;
  if (n.amt < 1) return true;
  p.face = Math.atan2(n.x - p.x, n.z - p.z);
  if (!r.ok) {
    p.action = 0.5;
    g.hud.toast(`Precisa de ${r.precisa} na mão`, "b");
    return true;
  }
  if (p.inv.room(r.item) < 1) {
    p.action = 0.4;
    g.hud.toast("Inventário cheio", "b");
    return true;
  }
  p.action = r.tempo;
  p.actionKind = "work";
  if (r.ferramenta) RAMOS.emit("anim", { quem: "jogador", tipo: r.ferramenta, dur: r.tempo, alvo: n });
  const q = g.world.harvest(n, r.qtd);
  g.give(r.item, q, new Vector3(n.x, n.y + 1.6, n.z));
  if (r.ferramenta) g.combat.wear(1);
  return true;
}, 40);
RAMOS.on("dica", (t, g) => {
  if (t.kind !== "node") return;
  const r = ilColeta(t.n, g), i = RES_INFO[t.n.type];
  if (!r) return;
  const mut = (s) => ` <span style="color:var(--mut)">${s}</span>`;
  if (!r.ok) return `<span class="bad">${i.label}: precisa de ${r.precisa}</span>`;
  return `<kbd>E</kbd>${i.verb} ${i.label.toLowerCase()}${mut(`(${Math.floor(t.n.amt)})`)}`;
}, 40);
if (typeof window !== "undefined") window.__ilha = IL;
/* ==== fim [ilha] ==== */
