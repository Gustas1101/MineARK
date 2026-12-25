/* ==== [mesas_modelos] ==== */
/*
 * Modelos das mesas de trabalho e das rochas de minério. Só forma: nada de regra de jogo aqui.
 *   MMmodelo(id) -> { grupo, raio, altura, meia:{x,z}, fogo?:{x,y,z}, fumaca?:{x,y,z} }   origem no chão, frente +z, metros.
 *     fogo: centro da brasa. fumaca: boca da chaminé. O objeto "chama" (grupo.getObjectByName) tem origem na base do fogo:
 *     visible = false apaga (embaixo fica carvão frio) e scale.y faz tremer.  No baú, "tampa" gira em rotation.x (0 a -1.9).
 *   MMrocha(tipo) -> { geo, mat, raio, altura }   para InstancedMesh (cor por vértice, origem no chão).
 * Tudo é montado uma vez, mesclado com bake() e guardado; os clones dividem geometria e material.
 */
const MM_IDS = ["bancada", "pilao", "forno_argila", "selaria", "flecheiro", "forja", "bigorna", "armadura", "forno_alto", "armas_fogo", "oficina", "bau"];
const MM_C = {
  mad: 9857604, madE: 6833712, madC: 12556381, tora: 7228968, corte: 13412718, pedra: 9209471, pedraE: 6643806, pedraC: 11182751,
  tijolo: 11754554, tijoloE: 9126697, barro: 12681292, barroC: 14129252, carvao: 2499619, preto: 1511186, ferro: 7304309, ferroE: 4410957, ferroC: 11120824,
  bronze: 13207614, ouro: 15254074, aco: 9412266, tita: 11122895, couro: 9063990, couroE: 5979168, couroC: 12156490, corda: 14205050, palha: 13806938, palhaE: 11109688,
  cru: 15260864, verde: 5937722, verdeE: 3829290, roxo: 7753896, verm: 12076076, amar: 14263601, azul: 4161448, agua: 4888254, osso: 15262164, papel: 3109512, vidro: 10475232
};
/* --- texturas de 16 px em tons de cinza: a cor vem do vértice --- */
const MM_TEX = {};
function MMtex(tipo) {
  return MM_TEX[tipo] ??= new MeshLambertMaterial({
    vertexColors: true,
    map: tipo === "madeira" ? pixelTex("mm_madeira", (x, y) => {
      const v = x === 0 ? 0.66 : (x % 5 === 2 && hash(x, y >> 2, 61) > 0.35 ? 0.82 : 0.93 + hash(x, y >> 1, 62) * 0.09);
      const no = Math.hypot(x - 10, (y - 6) * 0.6) < 1.5 ? 0.75 : 1;
      return mul([250, 250, 250], v * no);
    }) : pixelTex("mm_tijolo", (x, y) => {
      const f = y >> 2, xx = (x + (f & 1) * 4) % 16;
      const v = y % 4 === 0 || xx % 8 === 0 ? 0.7 : 0.88 + hash(xx >> 3, f, 63) * 0.14 + hash(x, y, 64) * 0.05;
      return mul([245, 245, 245], v);
    })
  });
}
const MM_FOGO = new MeshBasicMaterial({ vertexColors: true });
/** Montador: b = caixa lisa, m = caixa de madeira, t = caixa de tijolo, c = cilindro (pode afinar), l = caixa entre dois pontos. */
class MMMonta {
  constructor(g, seco, seed = 7) {
    this.g = g;
    this.seco = seco;
    this.r = makeRng(seed);
    this.ox = this.oy = this.oz = 0;
    this.a = this.n = 0;
    this.sombra = true;
  }
  /** Muda a origem (e o giro em y) das próximas peças. */
  em(x, y, z, a = 0) {
    this.ox = x;
    this.oy = y;
    this.oz = z;
    this.a = a;
    return this;
  }
  poe(geo, cor, x, y, z, rx, ry, rz, material) {
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new Color(cor), k = this.sombra ? 0.95 + this.r() * 0.1 : 1;
    geo.computeBoundingBox();
    const y0 = geo.boundingBox.min.y, h = geo.boundingBox.max.y - y0 || 1;
    for (let i = 0; i < p.count; i++) {
      const f = this.sombra ? k * (0.8 + 0.2 * Math.min(1, (p.getY(i) - y0) / h)) : 1;
      col[i * 3] = c.r * f;
      col[i * 3 + 1] = c.g * f;
      col[i * 3 + 2] = c.b * f;
    }
    geo.setAttribute("color", new BufferAttribute(col, 3));
    const S = Math.sin(this.a), K = Math.cos(this.a);
    const o = mesh(geo, material ?? mat(16777215), x * K + z * S + this.ox, y + this.oy, z * K - x * S + this.oz);
    o.rotation.order = "YXZ";
    o.rotation.set(rx, ry + this.a, rz);
    this.g.add(o);
    this.n++;
    return o;
  }
  b(cor, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) {
    return this.poe(new BoxGeometry(sx, sy, sz), cor, x, y, z, rx, ry, rz);
  }
  /** Caixa com textura; o veio da madeira segue o lado mais comprido. */
  x(tipo, cor, sx, sy, sz, x, y, z, rx, ry, rz) {
    const geo = new BoxGeometry(sx, sy, sz);
    if (this.seco) return this.poe(geo, cor, x, y, z, rx, ry, rz);
    const S = [sx, sy, sz], L = S.indexOf(Math.max(...S)), uv = geo.attributes.uv, a = tipo === "madeira" ? 0.3 : 0.44, b = tipo === "madeira" ? 0.7 : 0.44;
    const o1 = Math.floor(this.r() * 16) / 16, o2 = Math.floor(this.r() * 16) / 16;
    for (let i = 0; i < 24; i++) {
      const f = i >> 2, U = f < 2 ? 2 : 0, V = f === 2 || f === 3 ? 2 : 1, u = uv.getX(i) * S[U], v = uv.getY(i) * S[V];
      if (tipo !== "madeira") uv.setXY(i, u / a, v / b);
      else if (U === L) uv.setXY(i, v / a + o1, u / b + o2);
      else uv.setXY(i, u / a + o1, v / b + o2);
    }
    return this.poe(geo, cor, x, y, z, rx, ry, rz, MMtex(tipo));
  }
  m(cor, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) {
    return this.x("madeira", cor, sx, sy, sz, x, y, z, rx, ry, rz);
  }
  t(cor, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) {
    return this.x("tijolo", cor, sx, sy, sz, x, y, z, rx, ry, rz);
  }
  c(cor, r0, r1, h, x, y, z, rx = 0, ry = 0, rz = 0, lados = 8) {
    return this.poe(new CylinderGeometry(r1, r0, h, lados), cor, x, y, z, rx, ry, rz);
  }
  l(cor, e, x1, y1, z1, x2, y2, z2, e2 = e) {
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, L = Math.hypot(dx, dy, dz);
    return this.b(cor, e, e2, L, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, -Math.asin(dy / L), Math.atan2(dx, dz), 0);
  }
  /* --- peças que se repetem --- */
  /** Mesa de tábuas: tampo em y = h, 4 pés, travessas e prateleira. */
  mesa(w, d, h, o = {}) {
    const cor = o.cor ?? MM_C.mad, pe = o.pe ?? MM_C.madE, e = o.e ?? 0.08, n = o.n ?? 4, hw = w / 2 - 0.12, hd = d / 2 - 0.1;
    for (let i = 0; i < n; i++) this.m(cor, w - (i % 2) * 0.04, e, d / n - 0.012, (i % 2) * 0.01, h - e / 2, -d / 2 + d / n * (i + 0.5));
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.m(pe, 0.12, h - e, 0.12, a * hw, (h - e) / 2, b * hd);
    for (const b of [-1, 1]) this.m(pe, w - 0.3, 0.1, 0.05, 0, h - e - 0.06, b * hd);
    if (o.prat !== false) {
      const y = o.prat ?? 0.22;
      for (const b of [-1, 1]) this.m(cor, w - 0.2, 0.045, d / 2 - 0.09, 0, y, b * (d / 4 - 0.02));
    }
  }
  martelo(x, y, z, ry = 0, s = 1, cabo = MM_C.madC) {
    const S = Math.sin(ry), K = Math.cos(ry);
    this.b(cabo, 0.035 * s, 0.03 * s, 0.32 * s, x, y, z, 0, ry, 0);
    this.b(MM_C.ferroE, 0.16 * s, 0.07 * s, 0.07 * s, x - S * 0.15 * s, y + 0.01, z - K * 0.15 * s, 0, ry, 0);
  }
  /** Morsa presa na beira da mesa; (x,y,z) = centro do pé, no tampo. */
  morsa(x, y, z, cor = MM_C.ferro) {
    this.b(MM_C.ferroE, 0.2, 0.05, 0.22, x, y + 0.025, z);
    this.b(cor, 0.1, 0.09, 0.3, x, y + 0.09, z + 0.03);
    this.b(cor, 0.22, 0.14, 0.06, x, y + 0.18, z - 0.03);
    this.b(cor, 0.22, 0.14, 0.06, x, y + 0.18, z + 0.1);
    this.b(MM_C.ferroC, 0.2, 0.03, 0.02, x, y + 0.24, z + 0.008);
    this.c(MM_C.ferroC, 0.022, 0.022, 0.16, x, y + 0.09, z + 0.24, Math.PI / 2, 0, 0, 6);
    this.c(MM_C.ferroC, 0.014, 0.014, 0.24, x, y + 0.09, z + 0.3, 0, 0, 1.3, 6);
  }
  balde(x, z, liquido = MM_C.agua, s = 1) {
    this.c(MM_C.mad, 0.15 * s, 0.19 * s, 0.32 * s, x, 0.16 * s, z, 0, 0.3, 0, 10);
    this.c(MM_C.ferroE, 0.165 * s, 0.17 * s, 0.03 * s, x, 0.09 * s, z, 0, 0.3, 0, 10);
    this.c(MM_C.ferroE, 0.187 * s, 0.192 * s, 0.03 * s, x, 0.25 * s, z, 0, 0.3, 0, 10);
    this.c(liquido, 0.165 * s, 0.165 * s, 0.01, x, 0.322 * s, z, 0, 0.3, 0, 10);
  }
  lingotes(cor, x, y, z, ry = 0) {
    const K = Math.cos(ry), S = Math.sin(ry);
    for (const [a, h] of [[-0.075, 0], [0.075, 0], [0, 1]]) this.b(cor, 0.12, 0.06, 0.26, x + a * K, y + 0.032 + h * 0.063, z - a * S, 0, ry + (h ? 0.12 : 0), 0);
  }
  pote(x, y, z, s = 1, cor = MM_C.barro) {
    this.c(cor, 0.09 * s, 0.15 * s, 0.14 * s, x, y + 0.07 * s, z);
    this.c(cor, 0.15 * s, 0.09 * s, 0.1 * s, x, y + 0.19 * s, z);
    this.c(MM_C.barroC, 0.09 * s, 0.11 * s, 0.04 * s, x, y + 0.26 * s, z);
    this.c(MM_C.preto, 0.08 * s, 0.08 * s, 0.01, x, y + 0.281 * s, z);
  }
  cuia(x, y, z, cheio, s = 1) {
    this.c(MM_C.couroE, 0.05 * s, 0.12 * s, 0.08 * s, x, y + 0.04 * s, z);
    this.c(cheio, 0.1 * s, 0.1 * s, 0.012, x, y + 0.081 * s, z);
  }
  /** Roda dentada virada para +z. */
  roda(cor, r, x, y, z, dentes = 8, gira = 0) {
    this.c(cor, r, r, 0.06, x, y, z, Math.PI / 2, 0, 0, 12);
    for (let i = 0; i < dentes; i++) {
      const a = gira + i / dentes * Math.PI * 2;
      this.b(cor, r * 0.3, r * 0.3, 0.055, x + Math.cos(a) * r * 1.06, y + Math.sin(a) * r * 1.06, z, 0, 0, a);
    }
    this.c(MM_C.ferroE, r * 0.62, r * 0.62, 0.02, x, y, z + 0.035, Math.PI / 2, 0, 0, 12);
    for (const a of [0, Math.PI / 2]) this.b(cor, r * 1.25, r * 0.17, 0.02, x, y, z + 0.047, 0, 0, a + gira);
    this.c(MM_C.ferroC, r * 0.2, r * 0.2, 0.05, x, y, z + 0.055, Math.PI / 2, 0, 0, 8);
  }
}
const MM_FAZ = {
  bancada(k) {
    k.mesa(1.9, 0.85, 0.9);
    for (const s of [-1, 1]) k.m(MM_C.madE, 0.09, 0.8, 0.07, s * 0.8, 1.24, -0.4);
    for (let i = 0; i < 3; i++) k.m(i % 2 ? MM_C.mad : MM_C.madC, 1.78, 0.19, 0.035, 0, 1.13 + i * 0.2, -0.36);
    k.m(MM_C.madE, 1.86, 0.05, 0.16, 0, 1.66, -0.35);
    // ferramentas penduradas: martelo, serrote, machadinha, formões
    k.b(MM_C.madC, 0.045, 0.34, 0.035, -0.68, 1.28, -0.32), k.b(MM_C.ferroE, 0.2, 0.08, 0.07, -0.68, 1.46, -0.31);
    k.b(MM_C.ferroC, 0.44, 0.13, 0.014, -0.2, 1.42, -0.325, 0, 0, -0.12), k.b(MM_C.ferroC, 0.4, 0.05, 0.012, -0.19, 1.35, -0.325, 0, 0, -0.02);
    k.b(MM_C.verm, 0.13, 0.19, 0.045, -0.46, 1.43, -0.32), k.b(MM_C.madC, 0.05, 0.4, 0.035, 0.28, 1.31, -0.32);
    k.b(MM_C.ferro, 0.17, 0.14, 0.04, 0.33, 1.46, -0.315), k.b(MM_C.ferroC, 0.03, 0.17, 0.042, 0.42, 1.46, -0.315);
    for (let i = 0; i < 3; i++) k.b(MM_C.amar, 0.04, 0.13, 0.04, 0.58 + i * 0.1, 1.45, -0.32), k.b(MM_C.ferroC, 0.03, 0.15 + i * 0.03, 0.015, 0.58 + i * 0.1, 1.31 - i * 0.015, -0.32);
    k.morsa(0.68, 0.9, 0.28);
    // tábua meio serrada, plaina, caixa de pregos
    k.m(MM_C.madC, 0.95, 0.05, 0.2, -0.25, 0.925, 0.16, 0, 0.08, 0);
    k.b(MM_C.ferroC, 0.4, 0.012, 0.12, 0.02, 1.03, 0.14, 1.35, 1.45, 0.25), k.b(MM_C.verm, 0.04, 0.16, 0.13, 0.05, 1.12, 0.34, 0.2, 0.1, 0);
    k.b(MM_C.madE, 0.1, 0.08, 0.28, -0.72, 0.94, -0.12, 0, 0.5, 0), k.b(MM_C.ferroC, 0.07, 0.1, 0.03, -0.73, 0.99, -0.13, 0.5, 0.5, 0), k.b(MM_C.mad, 0.04, 0.08, 0.05, -0.68, 1.01, -0.04, 0.2, 0.5, 0);
    k.b(MM_C.madE, 0.22, 0.09, 0.16, 0.32, 0.945, -0.18, 0, -0.2, 0), k.b(MM_C.ferro, 0.18, 0.02, 0.12, 0.32, 0.985, -0.18, 0, -0.2, 0);
    for (let i = 0; i < 4; i++) k.b(MM_C.palha, 0.05, 0.015, 0.03, -0.5 + i * 0.13, 0.908, 0.34 + (i % 2) * 0.04, 0, i, 0);
    // prateleira de baixo: toras, pedras, corda
    for (const [y, z] of [[0.32, -0.16], [0.32, 0.02], [0.47, -0.07]]) k.c(MM_C.tora, 0.085, 0.085, 0.7, -0.38, y, z, 0, 0, Math.PI / 2), k.c(MM_C.corte, 0.07, 0.07, 0.71, -0.38, y, z, 0, 0, Math.PI / 2);
    k.b(MM_C.pedra, 0.26, 0.2, 0.24, 0.24, 0.34, 0, 0, 0.3, 0), k.b(MM_C.pedraC, 0.2, 0.15, 0.2, 0.48, 0.32, 0.08, 0, -0.4, 0);
    k.c(MM_C.corda, 0.11, 0.11, 0.07, 0.62, 0.28, -0.16), k.c(MM_C.corda, 0.09, 0.09, 0.06, 0.62, 0.345, -0.16);
  },
  pilao(k) {
    // roda de pedras
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283;
      k.b(i % 3 ? MM_C.pedra : MM_C.pedraC, 0.27, 0.1 + (i % 3) * 0.025, 0.22, -0.42 + Math.cos(a) * 0.5, 0.05, 0.12 + Math.sin(a) * 0.5, 0, -a + 0.2 * (i % 2), 0);
    }
    // pilão de tronco escavado, em forma de taça
    k.em(-0.42, 0, 0.12);
    k.c(MM_C.tora, 0.25, 0.21, 0.2, 0, 0.1, 0, 0, 0, 0, 10), k.c(MM_C.tora, 0.15, 0.17, 0.14, 0, 0.26, 0, 0, 0, 0, 10);
    k.c(MM_C.mad, 0.17, 0.3, 0.2, 0, 0.42, 0, 0, 0, 0, 10), k.c(MM_C.mad, 0.3, 0.31, 0.28, 0, 0.66, 0, 0, 0, 0, 10);
    k.c(MM_C.verm, 0.308, 0.311, 0.05, 0, 0.6, 0, 0, 0, 0, 10), k.c(MM_C.preto, 0.309, 0.312, 0.025, 0, 0.67, 0, 0, 0, 0, 10);
    k.c(MM_C.corte, 0.31, 0.29, 0.03, 0, 0.815, 0, 0, 0, 0, 10), k.c(MM_C.couroE, 0.23, 0.23, 0.012, 0, 0.828, 0, 0, 0, 0, 10), k.c(MM_C.roxo, 0.18, 0.15, 0.03, 0, 0.845, 0, 0, 0, 0, 7);
    // mão de pilão
    k.c(MM_C.madC, 0.075, 0.055, 0.3, 0.05, 0.98, 0, 0, 0, -0.22), k.c(MM_C.madC, 0.04, 0.04, 0.42, 0.13, 1.33, 0, 0, 0, -0.22), k.c(MM_C.madC, 0.05, 0.07, 0.28, 0.206, 1.67, 0, 0, 0, -0.22);
    // banca baixa com cuias
    k.em(0.52, 0, 0);
    k.m(MM_C.madE, 0.95, 0.07, 0.5, 0, 0.5, 0.05);
    for (const s of [-1, 1]) k.m(MM_C.madE, 0.08, 0.47, 0.42, s * 0.36, 0.235, 0.05);
    k.cuia(-0.32, 0.535, 0.17, MM_C.verm), k.cuia(-0.03, 0.535, 0.2, MM_C.verde, 1.1), k.cuia(0.27, 0.535, 0.18, MM_C.amar);
    k.pote(0.3, 0.535, -0.06, 0.95), k.b(MM_C.pedra, 0.34, 0.05, 0.22, -0.18, 0.56, -0.07, 0, 0.15, 0), k.c(MM_C.pedraC, 0.035, 0.035, 0.22, -0.18, 0.62, -0.06, 0, 0.15, Math.PI / 2);
    k.pote(-0.1, 0, 0.02, 1.15, MM_C.barroC);
    // varal de ervas
    k.em(0, 0, -0.42);
    for (const s of [-1, 1]) k.l(MM_C.tora, 0.07, s * 0.9, 0, 0, s * 0.86, 1.8, 0), k.l(MM_C.tora, 0.05, s * 0.86, 1.72, 0, s * 0.76, 1.92, 0);
    k.c(MM_C.madE, 0.03, 0.03, 1.95, 0, 1.78, 0, 0, 0, Math.PI / 2, 6);
    const erva = [MM_C.verde, MM_C.roxo, MM_C.verdeE, MM_C.amar, MM_C.verde, MM_C.roxo];
    for (let i = 0; i < 6; i++) {
      const x = -0.66 + i * 0.26, h = 0.24 + (i * 7 % 3) * 0.05;
      k.b(MM_C.corda, 0.05, 0.1, 0.05, x, 1.71, 0), k.b(erva[i], 0.14, h, 0.12, x, 1.66 - h / 2, 0, 0, i, 0), k.b(i % 2 ? MM_C.verdeE : erva[i], 0.09, 0.1, 0.17, x, 1.63 - h, 0, 0, i * 2, 0);
    }
    // maracá do pajé
    k.em(0, 0, 0);
    k.c(MM_C.verm, 0.05, 0.07, 0.07, 0.9, 0.62, 0.13), k.c(MM_C.amar, 0.07, 0.03, 0.06, 0.9, 0.685, 0.13), k.b(MM_C.madE, 0.03, 0.1, 0.03, 0.9, 0.56, 0.13), k.b(MM_C.azul, 0.02, 0.15, 0.05, 0.9, 0.77, 0.13, 0, 0, 0.25), k.b(MM_C.verm, 0.02, 0.14, 0.05, 0.92, 0.76, 0.13, 0, 0, -0.35);
  },
  forno_argila(k, f) {
    // base de pedra com vão de lenha
    for (const s of [-1, 1]) k.b(MM_C.pedra, 0.38, 0.46, 1.3, s * 0.52, 0.23, -0.05);
    k.b(MM_C.pedraE, 0.7, 0.46, 0.7, 0, 0.23, -0.35), k.b(MM_C.pedraC, 1.5, 0.12, 1.4, 0, 0.52, -0.05);
    for (const [x, y, z, a] of [[-0.56, 0.12, 0.6, 0], [-0.46, 0.34, 0.6, 0], [0.58, 0.13, 0.6, 0], [0.48, 0.35, 0.6, 0]]) k.b(a ? MM_C.pedraE : MM_C.pedraC, 0.24, 0.17, 0.06, x, y, z);
    for (const [x, y] of [[-0.2, 0.09], [0, 0.09], [0.2, 0.09], [-0.1, 0.25], [0.1, 0.25]]) k.c(MM_C.tora, 0.085, 0.085, 0.5, x, y, 0.34, Math.PI / 2, 0, 0, 7), k.c(MM_C.corte, 0.065, 0.065, 0.51, x, y, 0.34, Math.PI / 2, 0, 0, 7);
    // cúpula de barro
    const cup = [[0.64, 0.66, 0.2], [0.66, 0.6, 0.2], [0.6, 0.46, 0.18], [0.46, 0.24, 0.13]];
    let y = 0.58;
    cup.forEach(([a, b, h], i) => {
      k.c(i % 2 ? MM_C.barroC : MM_C.barro, a, b, h, 0, y + h / 2, -0.1, 0, 0.26, 0, 12);
      y += h;
    });
    k.c(MM_C.barro, 0.24, 0.2, 0.04, 0, y + 0.02, -0.1, 0, 0.26, 0, 12);
    for (const [x, yy, z, r] of [[0.52, 0.95, 0.28, 0.9], [-0.55, 0.85, 0.24, -1], [0.3, 1.2, 0.2, 0.5]]) k.b(MM_C.tijoloE, 0.13, 0.025, 0.05, x, yy, z, -0.5, r, 0.4);
    // boca em arco
    k.b(MM_C.preto, 0.44, 0.36, 0.3, 0, 0.77, 0.4);
    for (const s of [-1, 1]) k.b(MM_C.tijolo, 0.11, 0.3, 0.26, s * 0.27, 0.73, 0.46), k.b(MM_C.tijoloE, 0.11, 0.16, 0.26, s * 0.215, 0.93, 0.46, 0, 0, s * 0.75);
    k.b(MM_C.tijolo, 0.32, 0.11, 0.27, 0, 1, 0.46), k.b(MM_C.pedraC, 0.7, 0.05, 0.18, 0, 0.6, 0.64);
    k.b(MM_C.carvao, 0.4, 0.05, 0.12, 0, 0.605, 0.53);
    // chaminé, potes, tijolos e pá
    k.c(MM_C.barro, 0.13, 0.11, 0.5, 0, 1.42, -0.36), k.c(MM_C.barroC, 0.14, 0.15, 0.07, 0, 1.68, -0.36), k.c(MM_C.preto, 0.1, 0.1, 0.01, 0, 1.72, -0.36);
    k.pote(0.95, 0, 0.3, 1.25), k.pote(0.98, 0, -0.1, 0.9, MM_C.barroC);
    for (let i = 0; i < 5; i++) k.b(i % 2 ? MM_C.tijolo : MM_C.tijoloE, 0.24, 0.08, 0.12, -0.96 + (i > 2 ? 0.03 : 0), 0.04 + (i / 2 | 0) * 0.082, 0.22 + (i % 2) * 0.14, 0, i > 2 ? 0.1 : 0, 0);
    k.l(MM_C.madC, 0.04, 0.8, 0.05, 0.62, 0.7, 1.5, 0.2), k.b(MM_C.madC, 0.24, 0.34, 0.03, 0.69, 1.62, 0.17, -0.28, 0.05, 0.06);
    f.fogo(0, 0.63, 0.5, 0.34, 0.09, 0.24), f.sai(0, 1.75, -0.36);
  },
  selaria(k) {
    // cavalete com a sela
    k.em(-0.6, 0, 0.12, 0.95);
    k.m(MM_C.madE, 0.16, 0.12, 1.05, 0, 0.8, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.l(MM_C.mad, 0.07, a * 0.3, 0, b * 0.42, a * 0.04, 0.8, b * 0.36);
    for (const b of [-1, 1]) k.m(MM_C.mad, 0.42, 0.06, 0.05, 0, 0.35, b * 0.4);
    k.b(MM_C.azul, 0.46, 0.05, 0.78, 0, 0.87, 0), k.b(MM_C.amar, 0.47, 0.052, 0.06, 0, 0.87, 0.3), k.b(MM_C.amar, 0.47, 0.052, 0.06, 0, 0.87, -0.3);
    for (const s of [-1, 1]) {
      k.b(MM_C.azul, 0.05, 0.34, 0.78, s * 0.25, 0.72, 0, 0, 0, s * 0.22), k.b(MM_C.amar, 0.055, 0.05, 0.785, s * 0.283, 0.58, 0, 0, 0, s * 0.22);
      k.b(MM_C.couroC, 0.05, 0.4, 0.42, s * 0.29, 0.75, 0.04, 0, 0, s * 0.2), k.b(MM_C.couroE, 0.03, 0.36, 0.05, s * 0.35, 0.56, 0.06, 0, 0, s * 0.06);
      k.b(MM_C.ferroC, 0.04, 0.03, 0.17, s * 0.365, 0.28, 0.06), k.b(MM_C.ferroC, 0.03, 0.12, 0.025, s * 0.365, 0.34, 0.135), k.b(MM_C.ferroC, 0.03, 0.12, 0.025, s * 0.365, 0.34, -0.015);
    }
    k.b(MM_C.couroC, 0.4, 0.09, 0.56, 0, 0.94, 0), k.b(MM_C.couro, 0.32, 0.05, 0.36, 0, 1, 0.02), k.b(MM_C.couroC, 0.38, 0.17, 0.09, 0, 1.04, -0.27, -0.25, 0, 0), k.b(MM_C.couroE, 0.32, 0.06, 0.08, 0, 1.14, -0.3, -0.25, 0, 0);
    k.b(MM_C.couroC, 0.24, 0.15, 0.09, 0, 1.03, 0.26, 0.2, 0, 0), k.c(MM_C.couroE, 0.04, 0.06, 0.12, 0, 1.15, 0.29, 0.3, 0, 0);
    // banca de costura
    k.em(0.5, 0, 0.05);
    k.mesa(1.05, 0.72, 0.82, { n: 3, prat: 0.2 });
    k.b(MM_C.couroC, 0.62, 0.02, 0.44, -0.08, 0.832, 0.06, 0, 0.12, 0), k.b(MM_C.couro, 0.3, 0.022, 0.24, -0.16, 0.852, 0.1, 0, -0.3, 0);
    for (let i = 0; i < 4; i++) k.b(MM_C.cru, 0.03, 0.006, 0.012, -0.24 + i * 0.06, 0.866, 0.2 + i * 0.018 - 0.02, 0, -0.3, 0);
    k.c(MM_C.corda, 0.05, 0.05, 0.11, 0.4, 0.875, -0.2), k.c(MM_C.madE, 0.06, 0.06, 0.02, 0.4, 0.94, -0.2), k.c(MM_C.verm, 0.045, 0.045, 0.1, 0.28, 0.87, -0.24);
    k.b(MM_C.ferroC, 0.16, 0.012, 0.09, 0.33, 0.83, 0.12, 0, 0.6, 0), k.b(MM_C.madC, 0.04, 0.04, 0.13, 0.4, 0.84, 0.21, 0, 0.6, 0), k.martelo(0.4, 0.84, 0.02, 1.3, 0.75);
    k.c(MM_C.couro, 0.09, 0.09, 0.62, -0.08, 0.32, -0.1, 0, 0, Math.PI / 2), k.c(MM_C.couroC, 0.075, 0.075, 0.66, -0.06, 0.31, 0.1, 0, 0, Math.PI / 2), k.c(MM_C.couroE, 0.07, 0.07, 0.58, -0.08, 0.46, 0, 0, 0, Math.PI / 2);
    // varal com couros e cabresto
    k.em(0, 0, -0.44);
    for (const s of [-1, 1]) k.m(MM_C.madE, 0.09, 1.75, 0.09, s * 0.98, 0.875, 0);
    k.m(MM_C.madE, 2.1, 0.08, 0.08, 0, 1.72, 0);
    k.b(MM_C.couroC, 0.56, 0.62, 0.03, 0.62, 1.39, 0.03), k.b(MM_C.couroC, 0.2, 0.2, 0.03, 0.42, 1.04, 0.03, 0, 0, 0.3), k.b(MM_C.couroC, 0.2, 0.2, 0.03, 0.82, 1.04, 0.03, 0, 0, -0.3), k.b(MM_C.cru, 0.26, 0.3, 0.032, 0.62, 1.42, 0.032, 0, 0, 0.2);
    k.b(MM_C.couro, 0.4, 0.5, 0.03, 0.08, 1.45, 0.03), k.b(MM_C.couro, 0.16, 0.18, 0.03, -0.06, 1.16, 0.03, 0, 0, 0.35), k.b(MM_C.couro, 0.16, 0.18, 0.03, 0.22, 1.16, 0.03, 0, 0, -0.35);
    for (const s of [-1, 1]) k.b(MM_C.couroE, 0.035, 0.42, 0.03, -0.55 + s * 0.12, 1.5, 0.05);
    k.b(MM_C.couroE, 0.27, 0.035, 0.03, -0.55, 1.3, 0.05), k.c(MM_C.ouro, 0.04, 0.04, 0.03, -0.55, 1.3, 0.07, Math.PI / 2);
  },
  flecheiro(k) {
    k.mesa(1.7, 0.75, 0.85, { cor: MM_C.madC, pe: MM_C.tora, n: 3 });
    // armação com o arco deitado (bem visível de longe)
    for (const s of [-1, 1]) k.l(MM_C.tora, 0.08, s * 0.76, 0, -0.42, s * 0.76, 2.0, -0.36), k.b(MM_C.corda, 0.1, 0.09, 0.1, s * 0.76, 1.93, -0.36);
    k.c(MM_C.tora, 0.04, 0.04, 1.9, 0, 1.94, -0.36, 0, 0, Math.PI / 2), k.c(MM_C.tora, 0.035, 0.035, 1.6, 0, 1.22, -0.36, 0, 0, Math.PI / 2);
    const P = [[-0.8, 1.42], [-0.62, 1.5], [-0.38, 1.66], [-0.13, 1.735], [0.13, 1.735], [0.38, 1.66], [0.62, 1.5], [0.8, 1.42]];
    for (let i = 0; i < 7; i++) k.l(i === 3 ? MM_C.verm : MM_C.amar, 0.06, P[i][0], P[i][1], -0.28, P[i + 1][0], P[i + 1][1], -0.28, i % 6 ? 0.07 : 0.05);
    k.b(MM_C.cru, 1.56, 0.016, 0.016, 0, 1.43, -0.28);
    for (const s of [-1, 1]) k.b(MM_C.corda, 0.02, 0.26, 0.02, s * 0.3, 1.82, -0.3), k.b(MM_C.verm, 0.07, 0.08, 0.075, s * 0.5, 1.58, -0.28, 0, 0, s * 0.5);
    // cocar de penas pendurado na travessa de baixo
    const pen = [MM_C.verm, MM_C.azul, MM_C.amar, MM_C.verm, MM_C.verde, MM_C.azul];
    for (let i = 0; i < 6; i++) k.b(pen[i], 0.055, 0.2, 0.014, -0.5 + i * 0.09, 1.08, -0.33, 0, 0, (i - 2.5) * 0.07), k.b(MM_C.cru, 0.056, 0.05, 0.015, -0.5 + i * 0.09 + (i - 2.5) * 0.008, 0.985, -0.33, 0, 0, (i - 2.5) * 0.07);
    // flechas em montagem no tampo
    for (let i = 0; i < 3; i++) {
      const z = 0.05 + i * 0.1, x = -0.25 + i * 0.05;
      k.b(MM_C.palha, 0.9, 0.018, 0.018, x, 0.862, z), k.b(i === 1 ? MM_C.azul : MM_C.verm, 0.16, 0.012, 0.055, x - 0.35, 0.866, z), k.b(MM_C.osso, 0.08, 0.02, 0.045, x + 0.48, 0.862, z), k.b(MM_C.osso, 0.035, 0.018, 0.022, x + 0.535, 0.862, z);
    }
    k.cuia(0.5, 0.85, -0.14, MM_C.roxo, 1.1), k.cuia(0.24, 0.85, -0.18, MM_C.osso, 0.9);
    k.b(MM_C.pedra, 0.16, 0.05, 0.12, 0.66, 0.875, 0.16, 0, 0.4, 0), k.b(MM_C.pedraE, 0.05, 0.03, 0.09, 0.52, 0.865, 0.22, 0, 1, 0), k.c(MM_C.corda, 0.08, 0.08, 0.06, -0.62, 0.88, -0.18), k.c(MM_C.corda, 0.06, 0.06, 0.05, -0.62, 0.93, -0.18);
    // aljava com feixe de flechas ao lado
    k.em(1.02, 0, 0.12);
    k.c(MM_C.couro, 0.12, 0.15, 0.62, 0, 0.31, 0), k.c(MM_C.couroE, 0.155, 0.155, 0.05, 0, 0.56, 0), k.c(MM_C.couroE, 0.13, 0.13, 0.05, 0, 0.12, 0), k.c(MM_C.preto, 0.13, 0.13, 0.01, 0, 0.625, 0);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, x = Math.cos(a) * 0.07, z = Math.sin(a) * 0.07, h = 1.12 + (i % 3) * 0.05;
      k.l(MM_C.palha, 0.018, x * 0.6, 0.6, z * 0.6, x * 1.6, h, z * 1.6), k.b(pen[i], 0.055, 0.17, 0.012, x * 1.5, h - 0.09, z * 1.5, 0, a, 0);
    }
    // zarabatana encostada e feixe de varas na prateleira
    k.em(0, 0, 0);
    k.l(MM_C.madE, 0.04, -0.98, 0, 0.12, -0.86, 2.15, -0.34), k.l(MM_C.corda, 0.05, -0.955, 0.45, 0.024, -0.949, 0.55, 0.002), k.l(MM_C.verm, 0.05, -0.88, 1.8, -0.264, -0.877, 1.86, -0.277);
    for (let i = 0; i < 5; i++) k.b(i % 2 ? MM_C.palha : MM_C.palhaE, 1.1, 0.035, 0.035, -0.05, 0.27 + (i > 2 ? 0.035 : 0), -0.1 + (i % 3) * 0.05, 0, 0.02 * i, 0);
    k.b(MM_C.corda, 0.05, 0.09, 0.18, 0.2, 0.285, -0.05), k.b(MM_C.corda, 0.05, 0.09, 0.18, -0.35, 0.285, -0.05);
  },
  forja(k, f) {
    // fornalha
    k.t(MM_C.tijolo, 1.3, 0.7, 0.95, 0.2, 0.35, -0.05), k.b(MM_C.pedraE, 1.4, 0.12, 1.05, 0.2, 0.06, -0.05);
    k.b(MM_C.preto, 0.46, 0.3, 0.02, 0.2, 0.3, 0.43), k.b(MM_C.pedraC, 0.62, 0.08, 0.05, 0.2, 0.48, 0.44);
    k.c(MM_C.tora, 0.05, 0.05, 0.3, 0.1, 0.2, 0.4, Math.PI / 2, 0, 0, 6), k.c(MM_C.tora, 0.05, 0.05, 0.3, 0.26, 0.2, 0.4, Math.PI / 2, 0, 0, 6);
    for (const s of [-1, 1]) k.b(MM_C.pedraC, 0.16, 0.14, 1.02, 0.2 + s * 0.6, 0.77, -0.05);
    k.b(MM_C.pedraC, 1.06, 0.14, 0.15, 0.2, 0.77, 0.38), k.b(MM_C.carvao, 1.06, 0.06, 0.8, 0.2, 0.72, -0.08);
    for (let i = 0; i < 8; i++) k.b(i % 3 ? MM_C.carvao : MM_C.ferroE, 0.12, 0.1, 0.11, 0.2 + Math.cos(i * 0.785) * 0.38, 0.77, -0.02 + Math.sin(i * 0.785) * 0.24, i, i * 2, 0);
    // coifa e chaminé
    for (const s of [-1, 1]) k.t(MM_C.tijoloE, 0.14, 0.55, 0.42, 0.2 + s * 0.52, 1.1, -0.33);
    k.t(MM_C.tijoloE, 1, 0.6, 0.12, 0.2, 1.05, -0.48);
    k.t(MM_C.tijolo, 1.24, 0.2, 0.56, 0.2, 1.46, -0.28), k.t(MM_C.tijolo, 0.94, 0.2, 0.48, 0.2, 1.66, -0.3), k.t(MM_C.tijolo, 0.66, 0.2, 0.44, 0.2, 1.86, -0.31), k.t(MM_C.tijoloE, 0.44, 0.75, 0.4, 0.2, 2.3, -0.32);
    k.b(MM_C.ferroE, 1.28, 0.05, 0.6, 0.2, 1.35, -0.28), k.b(MM_C.pedraC, 0.54, 0.09, 0.5, 0.2, 2.7, -0.32), k.b(MM_C.preto, 0.32, 0.02, 0.28, 0.2, 2.75, -0.32);
    // fole de couro à esquerda, com bico e alavanca
    k.em(-0.86, 0, -0.05);
    for (const b of [-1, 1]) k.b(MM_C.madE, 0.09, 0.6, 0.09, 0.02, 0.3, b * 0.24);
    k.b(MM_C.madE, 0.5, 0.07, 0.6, 0.02, 0.6, 0);
    k.b(MM_C.mad, 0.62, 0.04, 0.5, -0.02, 0.66, 0), k.b(MM_C.mad, 0.62, 0.04, 0.5, -0.03, 0.97, 0, 0, 0, -0.3);
    for (let i = 0; i < 4; i++) k.b(i % 2 ? MM_C.couroE : MM_C.couro, 0.55 - (i % 2) * 0.05, 0.075, 0.46 - (i % 2) * 0.05, -0.03 - i * 0.01, 0.715 + i * 0.062, 0, 0, 0, -0.075 * i);
    k.c(MM_C.bronze, 0.07, 0.04, 0.34, 0.4, 0.74, 0, 0, 0, -Math.PI / 2 - 0.05), k.l(MM_C.madC, 0.05, -0.2, 1.05, 0, -0.42, 1.24, 0.3), k.b(MM_C.corda, 0.07, 0.07, 0.07, -0.42, 1.24, 0.3);
    // ferro no fogo, cadinho, tenazes e balde de carvão
    k.em(0, 0, 0);
    k.b(MM_C.ferro, 0.05, 0.035, 0.52, 0.42, 0.87, 0.32, 0.1, 0.35, 0), k.c(MM_C.pedraE, 0.07, 0.1, 0.16, 0.68, 0.92, 0.36), k.c(MM_C.ouro, 0.08, 0.08, 0.01, 0.68, 1.002, 0.36);
    for (const s of [-1, 1]) k.b(MM_C.ferroE, 0.022, 0.62, 0.022, 0.92, 0.62, 0.2 + s * 0.035, s * 0.06, 0, 0);
    k.b(MM_C.ferroE, 0.05, 0.05, 0.05, 0.92, 0.82, 0.2), k.b(MM_C.ferroC, 0.09, 0.03, 0.2, 0.9, 0.92, 0.2);
    k.c(MM_C.ferro, 0.14, 0.18, 0.3, -0.72, 0.15, 0.52), k.c(MM_C.carvao, 0.16, 0.08, 0.1, -0.72, 0.33, 0.52, 0, 0, 0, 6);
    f.fogo(0.2, 0.76, -0.05, 0.56, 0.1, 0.36), f.sai(0.2, 2.78, -0.32);
  },
  bigorna(k) {
    k.em(-0.12, 0, 0);
    k.c(MM_C.tora, 0.37, 0.33, 0.52, 0, 0.26, 0, 0, 0, 0, 10), k.c(MM_C.corte, 0.3, 0.3, 0.012, 0, 0.525, 0, 0, 0, 0, 10), k.c(MM_C.ferroE, 0.358, 0.354, 0.06, 0, 0.4, 0, 0, 0, 0, 10), k.c(MM_C.ferroE, 0.374, 0.37, 0.05, 0, 0.12, 0, 0, 0, 0, 10);
    for (let i = 0; i < 4; i++) k.b(MM_C.tora, 0.16, 0.14, 0.12, Math.cos(i * 1.57 + 0.6) * 0.36, 0.06, Math.sin(i * 1.57 + 0.6) * 0.36, 0, -i * 1.57 - 0.6, 0.3);
    // bigorna: pé, cintura, corpo, chifre, talão
    k.b(MM_C.ferroE, 0.46, 0.08, 0.3, 0, 0.57, 0), k.b(MM_C.ferroE, 0.36, 0.05, 0.24, 0, 0.63, 0), k.b(MM_C.ferroE, 0.24, 0.12, 0.17, 0, 0.71, 0), k.b(MM_C.ferro, 0.38, 0.07, 0.19, 0.01, 0.79, 0);
    k.b(MM_C.ferro, 0.54, 0.1, 0.21, 0.04, 0.87, 0), k.b(MM_C.ferroC, 0.545, 0.018, 0.212, 0.04, 0.928, 0), k.b(MM_C.ferro, 0.14, 0.05, 0.19, 0.37, 0.895, 0), k.b(MM_C.preto, 0.035, 0.004, 0.035, 0.37, 0.921, 0.03);
    k.b(MM_C.ferro, 0.08, 0.07, 0.17, -0.27, 0.875, 0), k.c(MM_C.ferroC, 0.078, 0.045, 0.18, -0.39, 0.875, 0, 0, 0, Math.PI / 2), k.c(MM_C.ferroC, 0.045, 0.01, 0.14, -0.55, 0.88, 0, 0, 0, Math.PI / 2 - 0.08);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.b(MM_C.ferroC, 0.04, 0.03, 0.04, a * 0.18, 0.62, b * 0.12);
    // lâmina em trabalho e martelo
    k.b(MM_C.bronze, 0.46, 0.02, 0.07, 0.1, 0.947, -0.03, 0, 0.35, 0), k.b(MM_C.bronze, 0.07, 0.019, 0.05, 0.34, 0.947, -0.12, 0, 0.35, 0), k.martelo(-0.08, 0.96, 0.05, 1.1, 1.05);
    // balde de água, suporte de ferramentas, lingotes
    k.em(0, 0, 0);
    k.balde(0.62, 0.3);
    for (const s of [-1, 1]) k.m(MM_C.madE, 0.08, 1.15, 0.08, s * 0.55 + 0.05, 0.575, -0.5);
    k.m(MM_C.mad, 1.26, 0.09, 0.06, 0.05, 1.08, -0.5), k.m(MM_C.mad, 1.2, 0.07, 0.05, 0.05, 0.45, -0.5);
    for (const s of [-1, 1]) k.b(MM_C.ferroE, 0.025, 0.6, 0.02, -0.3 + s * 0.035, 0.8, -0.45, 0, 0, s * 0.06);
    k.b(MM_C.ferroC, 0.05, 0.04, 0.03, -0.3, 0.95, -0.44);
    k.b(MM_C.madC, 0.04, 0.44, 0.04, -0.06, 0.88, -0.45), k.b(MM_C.ferroE, 0.2, 0.1, 0.09, -0.06, 1.12, -0.45), k.b(MM_C.madC, 0.035, 0.4, 0.035, 0.18, 0.9, -0.45), k.b(MM_C.ferro, 0.13, 0.08, 0.07, 0.18, 1.12, -0.45);
    k.b(MM_C.ferroC, 0.07, 0.5, 0.018, 0.42, 0.82, -0.45), k.b(MM_C.ferroC, 0.045, 0.06, 0.017, 0.42, 0.55, -0.45, 0, 0, 0.78), k.b(MM_C.ouro, 0.18, 0.035, 0.05, 0.42, 1.08, -0.44), k.b(MM_C.couroE, 0.04, 0.13, 0.04, 0.42, 1.16, -0.44);
    k.lingotes(MM_C.bronze, -0.62, 0, 0.3, 0.4);
  },
  armadura(k) {
    k.em(-0.35, 0, 0);
    k.mesa(1.3, 0.78, 0.88, { cor: MM_C.madE, pe: MM_C.couroE });
    for (const s of [-1, 1]) k.b(MM_C.ferroE, 0.05, 0.095, 0.8, s * 0.62, 0.84, 0);
    // elmo em conserto, manopla, placas, martelo e rebites
    k.em(-0.68, 0.88, 0.02);
    k.b(MM_C.couroE, 0.2, 0.03, 0.2, 0, 0.015, 0), k.b(MM_C.bronze, 0.27, 0.16, 0.29, 0, 0.11, 0), k.b(MM_C.bronze, 0.22, 0.07, 0.24, 0, 0.22, 0), k.b(MM_C.ouro, 0.05, 0.1, 0.32, 0, 0.24, 0), k.b(MM_C.preto, 0.2, 0.035, 0.02, 0, 0.13, 0.145), k.b(MM_C.ouro, 0.035, 0.13, 0.03, 0, 0.09, 0.15);
    k.em(0, 0, 0);
    k.b(MM_C.ferroC, 0.3, 0.03, 0.24, -0.28, 0.9, 0.17, 0, 0.3, 0), k.b(MM_C.ferro, 0.26, 0.03, 0.2, -0.24, 0.93, 0.15, 0, 0.1, 0), k.martelo(-0.02, 0.9, 0.17, 0.5, 0.9);
    k.b(MM_C.couro, 0.34, 0.025, 0.26, -0.22, 0.892, -0.2, 0, -0.1, 0), k.b(MM_C.ferroE, 0.16, 0.05, 0.12, 0.13, 0.905, -0.2), k.b(MM_C.ouro, 0.13, 0.02, 0.09, 0.13, 0.93, -0.2);
    k.c(MM_C.couro, 0.09, 0.09, 0.7, -0.35, 0.33, -0.05, 0, 0, Math.PI / 2), k.lingotes(MM_C.ferroC, -0.65, 0.24, 0.12, 0.2), k.lingotes(MM_C.ferroC, -0.05, 0.24, 0.12, -0.2);
    // escudo encostado na frente do pé esquerdo
    k.em(-0.98, 0, 0.46);
    k.c(MM_C.verm, 0.27, 0.27, 0.05, 0, 0.3, 0, Math.PI / 2 - 0.22, 0, 0, 12), k.c(MM_C.ferroC, 0.3, 0.3, 0.035, 0, 0.3, -0.008, Math.PI / 2 - 0.22, 0, 0, 12), k.c(MM_C.ouro, 0.08, 0.05, 0.07, 0, 0.31, 0.05, Math.PI / 2 - 0.22), k.b(MM_C.ferroC, 0.05, 0.5, 0.02, 0, 0.305, 0.022, -0.22, 0, 0);
    // manequim com armadura de ferro
    k.em(0.72, 0, -0.05);
    k.b(MM_C.madE, 0.6, 0.07, 0.1, 0, 0.035, 0), k.b(MM_C.madE, 0.1, 0.07, 0.6, 0, 0.036, 0), k.c(MM_C.mad, 0.05, 0.05, 0.85, 0, 0.45, 0);
    for (const s of [-1, 1]) k.b(MM_C.ferro, 0.19, 0.28, 0.27, s * 0.115, 0.82, 0, 0, 0, s * 0.1), k.b(MM_C.ferroC, 0.2, 0.05, 0.28, s * 0.13, 0.69, 0, 0, 0, s * 0.1);
    k.b(MM_C.couroE, 0.42, 0.08, 0.27, 0, 0.98, 0), k.b(MM_C.ouro, 0.09, 0.09, 0.03, 0, 0.98, 0.14);
    k.b(MM_C.ferroC, 0.4, 0.22, 0.28, 0, 1.12, 0), k.b(MM_C.ferroC, 0.48, 0.26, 0.31, 0, 1.34, 0), k.b(MM_C.ferro, 0.05, 0.4, 0.03, 0, 1.27, 0.16), k.b(MM_C.ferro, 0.3, 0.05, 0.24, 0, 1.49, 0);
    for (const s of [-1, 1]) {
      k.b(MM_C.ferro, 0.2, 0.13, 0.3, s * 0.31, 1.45, 0, 0, 0, -s * 0.25), k.b(MM_C.ouro, 0.2, 0.03, 0.31, s * 0.335, 1.385, 0, 0, 0, -s * 0.25), k.b(MM_C.ferroC, 0.12, 0.26, 0.15, s * 0.36, 1.24, 0), k.b(MM_C.ferro, 0.14, 0.2, 0.17, s * 0.37, 1.02, 0), k.b(MM_C.couroE, 0.1, 0.12, 0.12, s * 0.37, 0.87, 0.01);
    }
    k.b(MM_C.madC, 0.12, 0.1, 0.12, 0, 1.55, 0), k.b(MM_C.ferroC, 0.25, 0.24, 0.27, 0, 1.7, 0), k.b(MM_C.ferro, 0.19, 0.06, 0.21, 0, 1.85, 0), k.b(MM_C.preto, 0.2, 0.035, 0.02, 0, 1.73, 0.135), k.b(MM_C.ferro, 0.04, 0.17, 0.03, 0, 1.68, 0.145), k.b(MM_C.verm, 0.05, 0.13, 0.32, 0, 1.92, -0.03);
  },
  forno_alto(k, f) {
    k.b(MM_C.pedraE, 1.76, 0.2, 1.66, 0, 0.1, -0.1), k.b(MM_C.pedra, 1.62, 0.12, 1.52, 0, 0.26, -0.1);
    // corpo de tijolo afinando, com cintas de ferro
    k.t(MM_C.tijolo, 1.46, 0.78, 1.36, 0, 0.7, -0.1), k.t(MM_C.tijoloE, 1.3, 0.5, 1.2, 0, 1.34, -0.1), k.t(MM_C.tijolo, 1.12, 0.46, 1.02, 0, 1.82, -0.1), k.t(MM_C.tijoloE, 0.9, 0.4, 0.82, 0, 2.25, -0.1);
    k.t(MM_C.tijolo, 0.62, 1.05, 0.58, 0, 2.97, -0.1), k.t(MM_C.tijoloE, 0.76, 0.14, 0.72, 0, 3.52, -0.1), k.b(MM_C.preto, 0.44, 0.02, 0.4, 0, 3.6, -0.1);
    k.b(MM_C.ferroE, 1.5, 0.07, 1.4, 0, 1.08, -0.1), k.b(MM_C.ferroE, 1.16, 0.06, 1.06, 0, 2.04, -0.1), k.b(MM_C.ferroE, 0.66, 0.06, 0.62, 0, 2.95, -0.1);
    for (const [y, w] of [[1.08, 0.76], [2.04, 0.59]]) for (const s of [-1, 1]) k.b(MM_C.ferroC, 0.05, 0.05, 0.03, s * w * 0.8, y, w === 0.76 ? 0.605 : 0.435);
    // boca
    k.b(MM_C.preto, 0.56, 0.5, 0.1, 0, 0.58, 0.55);
    for (const s of [-1, 1]) k.b(MM_C.pedraC, 0.15, 0.42, 0.16, s * 0.35, 0.53, 0.6), k.b(MM_C.pedra, 0.15, 0.22, 0.16, s * 0.28, 0.79, 0.6, 0, 0, s * 0.75);
    k.b(MM_C.pedraC, 0.4, 0.15, 0.18, 0, 0.88, 0.6), k.b(MM_C.carvao, 0.54, 0.05, 0.1, 0, 0.345, 0.62);
    // bica e molde do metal
    k.b(MM_C.pedraE, 0.3, 0.1, 0.44, 0, 0.27, 0.83), k.b(MM_C.preto, 0.16, 0.01, 0.44, 0, 0.323, 0.83), k.b(MM_C.pedra, 0.56, 0.12, 0.32, 0, 0.06, 1.1), k.b(MM_C.preto, 0.42, 0.01, 0.2, 0, 0.122, 1.1);
    // canos de ar com fole de caixa à direita
    k.c(MM_C.bronze, 0.07, 0.07, 0.5, 0.86, 0.62, -0.1, 0, 0, Math.PI / 2), k.c(MM_C.bronze, 0.1, 0.1, 0.06, 0.76, 0.62, -0.1, 0, 0, Math.PI / 2);
    k.b(MM_C.madE, 0.42, 0.24, 0.62, 1.16, 0.12, -0.1), k.b(MM_C.mad, 0.44, 0.05, 0.66, 1.16, 0.27, -0.1);
    for (let i = 0; i < 4; i++) k.b(i % 2 ? MM_C.couroE : MM_C.couro, 0.38 - (i % 2) * 0.05, 0.1, 0.56 - (i % 2) * 0.05, 1.16, 0.345 + i * 0.1, -0.1);
    k.b(MM_C.mad, 0.44, 0.06, 0.66, 1.16, 0.77, -0.1), k.b(MM_C.ferroE, 0.05, 0.24, 0.05, 1.16, 0.9, -0.1), k.b(MM_C.madC, 0.06, 0.06, 0.6, 1.16, 1.02, 0, 0.12, 0, 0);
    // escada para carregar, carvão e lingotes
    for (const s of [-1, 1]) k.l(MM_C.madE, 0.06, -1.12, 0, -0.1 + s * 0.2, -0.6, 2.05, -0.1 + s * 0.2);
    for (let i = 0; i < 6; i++) k.b(MM_C.madC, 0.05, 0.04, 0.42, -1.12 + (0.25 + i * 0.32) * 0.2537, 0.25 + i * 0.32, -0.1);
    k.c(MM_C.carvao, 0.3, 0.1, 0.2, -0.88, 0.1, 0.72, 0, 0, 0, 7);
    for (let i = 0; i < 4; i++) k.b(i % 2 ? MM_C.carvao : MM_C.ferroE, 0.11, 0.1, 0.1, -0.88 + Math.cos(i * 1.7) * 0.22, 0.08, 0.72 + Math.sin(i * 1.7) * 0.22, i, i, 0);
    k.lingotes(MM_C.aco, 0.78, 0, 0.92, 0.5), k.lingotes(MM_C.tita, 1.14, 0, 0.72, 0.2);
    f.fogo(0, 0.37, 0.6, 0.46, 0.14, 0.12), f.sai(0, 3.64, -0.1), f.metal = [[0.13, 0.02, 0.46, 0, 0.33, 0.83], [0.13, 0.19, 0.02, 0, 0.23, 1.06], [0.4, 0.02, 0.18, 0, 0.13, 1.1]];
  },
  armas_fogo(k) {
    k.mesa(1.9, 0.82, 0.92, { cor: MM_C.couro, pe: MM_C.couroE, e: 0.1 });
    for (const a of [-1, 1]) k.b(MM_C.ferroE, 0.05, 0.115, 0.84, a * 0.93, 0.87, 0), k.b(MM_C.ferroE, 0.15, 0.06, 0.15, a * 0.83, 0.03, 0.31), k.b(MM_C.ferroE, 0.15, 0.06, 0.15, a * 0.83, 0.03, -0.31);
    // painel com a espingarda no suporte
    for (let i = 0; i < 4; i++) k.m(i % 2 ? MM_C.madE : MM_C.mad, 1.8, 0.2, 0.045, 0, 1.06 + i * 0.205, -0.38);
    for (const s of [-1, 1]) k.b(MM_C.ferroE, 0.07, 0.88, 0.07, s * 0.92, 1.36, -0.38);
    k.b(MM_C.ferroE, 1.92, 0.05, 0.12, 0, 1.79, -0.37);
    k.em(0, 1.56, -0.27);
    k.m(MM_C.couroC, 0.34, 0.13, 0.05, -0.55, -0.05, 0, 0, 0, 0.16), k.b(MM_C.preto, 0.03, 0.15, 0.055, -0.725, -0.078, 0, 0, 0, 0.16), k.m(MM_C.couroC, 0.17, 0.065, 0.05, -0.33, -0.01, 0, 0, 0, 0.3);
    k.b(MM_C.ferroC, 0.24, 0.095, 0.055, -0.17, 0.03, 0), k.b(MM_C.ferroE, 0.11, 0.015, 0.02, -0.22, -0.07, 0), k.b(MM_C.ferroE, 0.015, 0.05, 0.02, -0.2, -0.04, 0), k.b(MM_C.ferroE, 0.05, 0.04, 0.02, -0.28, 0.09, 0, 0, 0, 0.6);
    for (const s of [-1, 1]) k.c(MM_C.ferro, 0.022, 0.022, 0.8, 0.34, 0.045, s * 0.02, 0, 0, Math.PI / 2, 6);
    k.m(MM_C.couroC, 0.32, 0.05, 0.06, 0.14, 0.005, 0), k.b(MM_C.ouro, 0.02, 0.025, 0.02, 0.73, 0.075, 0);
    for (const x of [-0.4, 0.42]) k.b(MM_C.ferro, 0.04, 0.05, 0.14, x, -0.06, -0.02), k.b(MM_C.ferro, 0.04, 0.1, 0.03, x, -0.03, 0.055);
    // cano solto, molas e chaves no painel de baixo
    k.em(0, 0, 0);
    k.c(MM_C.ferroC, 0.022, 0.022, 0.6, -0.45, 1.27, -0.33, 0, 0, Math.PI / 2, 6), k.b(MM_C.ferroC, 0.03, 0.2, 0.02, 0.15, 1.25, -0.34), k.b(MM_C.ferroC, 0.07, 0.05, 0.02, 0.15, 1.36, -0.34), k.b(MM_C.madC, 0.04, 0.12, 0.04, 0.3, 1.3, -0.33), k.b(MM_C.ferroC, 0.02, 0.14, 0.02, 0.3, 1.18, -0.33), k.b(MM_C.madC, 0.04, 0.12, 0.04, 0.42, 1.3, -0.33), k.b(MM_C.ferroC, 0.02, 0.1, 0.02, 0.42, 1.2, -0.33);
    // cartuchos em pé numa tábua furada e caixa cheia
    k.b(MM_C.madC, 0.46, 0.05, 0.18, -0.5, 0.945, 0.14);
    for (let i = 0; i < 8; i++) k.c(i === 6 ? MM_C.roxo : MM_C.verm, 0.022, 0.022, 0.08, -0.66 + (i % 4) * 0.105, 1.01, 0.1 + (i >> 2) * 0.08, 0, 0, 0, 6);
    for (const [x, z] of [[-0.66, 0.1], [-0.555, 0.18], [-0.345, 0.1]]) k.c(MM_C.ouro, 0.024, 0.024, 0.03, x, 0.985, z, 0, 0, 0, 6);
    k.b(MM_C.verdeE, 0.3, 0.13, 0.2, 0.72, 0.985, -0.18, 0, -0.1, 0), k.b(MM_C.amar, 0.31, 0.04, 0.205, 0.72, 1, -0.18, 0, -0.1, 0), k.b(MM_C.verm, 0.26, 0.02, 0.16, 0.72, 1.052, -0.18, 0, -0.1, 0);
    k.morsa(0.45, 0.92, 0.25, MM_C.ferroE), k.c(MM_C.ferroC, 0.025, 0.025, 0.62, 0.45, 1.13, 0.285, 0, 0, Math.PI / 2, 6);
    k.m(MM_C.couroC, 0.32, 0.05, 0.12, -0.08, 0.945, 0.08, 0, 0.4, 0), k.cuia(-0.15, 0.92, -0.2, MM_C.carvao, 1);
    // barril de pólvora ao lado e lingotes embaixo
    k.em(-0.42, 0.25, 0);
    k.c(MM_C.mad, 0.15, 0.19, 0.2, 0, 0.1, 0, 0, 0, 0, 10), k.c(MM_C.mad, 0.19, 0.15, 0.2, 0, 0.3, 0, 0, 0, 0, 10), k.c(MM_C.ferroE, 0.172, 0.18, 0.035, 0, 0.09, 0, 0, 0, 0, 10), k.c(MM_C.ferroE, 0.18, 0.172, 0.035, 0, 0.31, 0, 0, 0, 0, 10), k.b(MM_C.verm, 0.14, 0.14, 0.02, 0, 0.2, 0.185, 0, 0, 0.785);
    k.em(0, 0, 0);
    k.lingotes(MM_C.aco, 0.15, 0.243, 0.05, 0.1), k.lingotes(MM_C.aco, 0.5, 0.243, 0.05, -0.1);
  },
  oficina(k) {
    // mesa de aço com pés em cavalete
    k.b(MM_C.aco, 2.1, 0.07, 0.9, 0, 0.89, 0), k.b(MM_C.ferroE, 2.0, 0.1, 0.8, 0, 0.81, 0), k.b(MM_C.ouro, 2.11, 0.025, 0.02, 0, 0.89, 0.452);
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) k.l(MM_C.ferroE, 0.08, a * 0.92, 0, b * 0.38, a * 0.82, 0.78, b * 0.32);
      k.b(MM_C.ferro, 0.06, 0.06, 0.66, a * 0.88, 0.3, 0);
    }
    k.b(MM_C.ferro, 1.76, 0.04, 0.6, 0, 0.32, 0);
    // painel com engrenagens grandes
    k.b(MM_C.ferroE, 2.0, 0.95, 0.05, 0, 1.42, -0.42), k.b(MM_C.ferro, 2.06, 0.06, 0.09, 0, 1.92, -0.42);
    for (const s of [-1, 1]) k.b(MM_C.ferro, 0.07, 1.05, 0.09, s * 1, 1.42, -0.42);
    k.roda(MM_C.bronze, 0.27, -0.6, 1.52, -0.35, 9, 0), k.roda(MM_C.tita, 0.17, -0.12, 1.61, -0.35, 7, 0.3), k.roda(MM_C.ouro, 0.11, -0.2, 1.25, -0.35, 6, 0.2);
    // desenho técnico preso no painel e canos
    k.b(MM_C.papel, 0.56, 0.42, 0.012, 0.42, 1.6, -0.385), k.b(MM_C.cru, 0.36, 0.014, 0.004, 0.42, 1.62, -0.377), k.b(MM_C.cru, 0.014, 0.12, 0.004, 0.32, 1.57, -0.377), k.b(MM_C.cru, 0.09, 0.05, 0.004, 0.54, 1.58, -0.377);
    k.c(MM_C.bronze, 0.03, 0.03, 0.95, 0.86, 1.42, -0.35, 0, 0, 0, 6), k.c(MM_C.bronze, 0.03, 0.03, 0.5, 0.63, 1.2, -0.35, 0, 0, Math.PI / 2, 6), k.c(MM_C.cru, 0.09, 0.09, 0.04, 0.86, 1.72, -0.31, Math.PI / 2, 0, 0, 10), k.b(MM_C.verm, 0.015, 0.07, 0.01, 0.875, 1.735, -0.286, 0, 0, -0.6);
    // furadeira de coluna à direita
    k.em(0.72, 0.925, -0.02);
    k.b(MM_C.ferroE, 0.3, 0.05, 0.34, 0, 0.025, 0.02), k.c(MM_C.ferroC, 0.035, 0.035, 0.6, 0, 0.33, -0.09), k.b(MM_C.azul, 0.17, 0.2, 0.36, 0, 0.6, 0.02), k.b(MM_C.azul, 0.12, 0.06, 0.26, 0, 0.73, 0), k.c(MM_C.ferroC, 0.04, 0.025, 0.14, 0, 0.45, 0.11), k.c(MM_C.ferroC, 0.01, 0.01, 0.14, 0, 0.32, 0.11, 0, 0, 0, 6), k.b(MM_C.tita, 0.2, 0.03, 0.14, 0, 0.065, 0.11);
    k.b(MM_C.ferroC, 0.02, 0.26, 0.02, 0.1, 0.56, 0.08, 0.6, 0, 0);
    // peças de titânio, torno pequeno, capacete do traje
    k.em(0, 0.925, 0);
    k.lingotes(MM_C.tita, 0.36, 0, 0.18, 0.4), k.lingotes(MM_C.ouro, 0.08, 0, -0.16, 0.1);
    k.b(MM_C.ferroE, 0.62, 0.06, 0.18, -0.36, 0.03, 0.2), k.b(MM_C.azul, 0.16, 0.2, 0.2, -0.6, 0.15, 0.2), k.b(MM_C.ferro, 0.08, 0.15, 0.14, -0.1, 0.13, 0.2), k.c(MM_C.tita, 0.05, 0.035, 0.34, -0.33, 0.16, 0.2, 0, 0, Math.PI / 2), k.b(MM_C.ferroC, 0.06, 0.08, 0.1, -0.33, 0.09, 0.28);
    k.b(MM_C.verm, 0.28, 0.24, 0.28, -0.72, 0.13, -0.18), k.b(MM_C.verm, 0.22, 0.05, 0.22, -0.72, 0.27, -0.18), k.b(MM_C.vidro, 0.22, 0.11, 0.02, -0.72, 0.15, -0.035);
    // embaixo: caixa de peças, bobina, chapa de titânio
    k.em(0, 0.34, 0);
    k.b(MM_C.verm, 0.46, 0.22, 0.3, -0.5, 0.11, 0.05), k.b(MM_C.ferroC, 0.18, 0.03, 0.03, -0.5, 0.25, 0.05), k.b(MM_C.ouro, 0.06, 0.06, 0.02, -0.5, 0.15, 0.205), k.c(MM_C.bronze, 0.13, 0.13, 0.2, 0.05, 0.13, 0.05, 0, 0, Math.PI / 2, 10), k.c(MM_C.ferroE, 0.15, 0.15, 0.025, -0.06, 0.15, 0.05, 0, 0, Math.PI / 2, 10), k.c(MM_C.ferroE, 0.15, 0.15, 0.025, 0.16, 0.15, 0.05, 0, 0, Math.PI / 2, 10);
    for (let i = 0; i < 3; i++) k.b(MM_C.tita, 0.42, 0.03, 0.4, 0.55, 0.02 + i * 0.035, 0, 0, i * 0.08, 0);
  },
  bau(k, f, tampa) {
    // tudo em cor lisa: assim corpo e tampa dão só 2 desenhos
    for (let i = 0; i < 3; i++) k.b(i % 2 ? MM_C.madC : MM_C.mad, 0.92, 0.128, 0.54, 0, 0.13 + i * 0.134, 0);
    k.b(MM_C.preto, 0.84, 0.01, 0.46, 0, 0.462, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.b(MM_C.madE, 0.1, 0.43, 0.1, a * 0.44, 0.245, b * 0.25), k.b(MM_C.ferroE, 0.12, 0.07, 0.12, a * 0.44, 0.035, b * 0.25);
    for (const s of [-0.24, 0.24]) k.b(MM_C.ferro, 0.06, 0.4, 0.57, s, 0.26, 0);
    for (const s of [-1, 1]) k.b(MM_C.ferroE, 0.03, 0.05, 0.2, s * 0.5, 0.32, 0), k.b(MM_C.corda, 0.04, 0.1, 0.035, s * 0.505, 0.27, 0.09), k.b(MM_C.corda, 0.04, 0.1, 0.035, s * 0.505, 0.27, -0.09), k.b(MM_C.corda, 0.04, 0.035, 0.2, s * 0.51, 0.22, 0);
    k.b(MM_C.ouro, 0.13, 0.13, 0.03, 0, 0.38, 0.285), k.b(MM_C.preto, 0.025, 0.05, 0.01, 0, 0.37, 0.302);
    const t = new MMMonta(tampa, k.seco, 9);
    tampa.position.set(0, 0.465, -0.27);
    t.b(MM_C.mad, 0.98, 0.09, 0.6, 0, 0.045, 0.27), t.b(MM_C.madC, 0.96, 0.07, 0.48, 0, 0.125, 0.27), t.b(MM_C.mad, 0.94, 0.05, 0.3, 0, 0.185, 0.27);
    for (const s of [-0.24, 0.24]) t.b(MM_C.ferro, 0.065, 0.095, 0.62, s, 0.046, 0.27), t.b(MM_C.ferro, 0.065, 0.075, 0.5, s, 0.127, 0.27), t.b(MM_C.ferro, 0.065, 0.055, 0.32, s, 0.188, 0.27);
    for (const s of [-1, 1]) t.b(MM_C.madE, 0.05, 0.1, 0.62, s * 0.475, 0.046, 0.27);
    t.b(MM_C.ouro, 0.09, 0.12, 0.03, 0, 0.02, 0.58);
    k.n += t.n;
  }
};
const MM_PRONTO = /* @__PURE__ */ new Map();
/** Modelo pronto para pôr no mundo. Id desconhecido vira bancada. */
function MMmodelo(id) {
  if (!MM_FAZ[id]) id = "bancada";
  const seco = !!currentQuality().dry, ch = id + seco;
  let p = MM_PRONTO.get(ch);
  if (!p) {
    const g = new Group(), info = { fogo: null, sai: null }, tampa = new Group();
    g.name = "mesa_" + id;
    const k = new MMMonta(g, seco, 7 + MM_IDS.indexOf(id) * 13);
    let fg = null;
    const f = {
      metal: [],
      fogo: (x, y, z, w, h, d) => fg = { x, y, z, w, h, d },
      sai: (x, y, z) => info.sai = { x, y, z }
    };
    MM_FAZ[id](k, f, tampa);
    if (id === "bau") tampa.name = "tampa", g.add(tampa);
    bake(g);
    if (fg) {
      const cg = new Group(), c = new MMMonta(cg, true, 5), { w, h, d } = fg;
      c.sombra = false;
      c.b(16737826, w, h * 0.5, d, 0, h * 0.25, 0);
      for (let i = 0; i < 6; i++) c.b([16752168, 16765286, 16733207][i % 3], w * 0.24, h * 0.7, d * 0.34, (i % 3 - 1) * w * 0.32, h * 0.5, (i < 3 ? -1 : 1) * d * 0.22, 0, i, 0);
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * w * 0.24, a = h * (i % 2 ? 1.9 : 1.3);
        c.b(16745767, w * 0.17, a, d * 0.26, x, h * 0.6 + a / 2, 0, 0, i, 0), c.b(16769402, w * 0.09, a * 0.7, d * 0.28, x, h * 0.55 + a * 0.35, d * 0.02, 0, i, 0);
      }
      for (const [sx, sy, sz, x, y, z] of f.metal) c.b(16750899, sx, sy, sz, x - fg.x, y - fg.y, z - fg.z);
      bake(cg);
      const m = cg.children[0];
      m.name = "chama";
      m.material = MM_FOGO;
      m.castShadow = m.receiveShadow = false;
      m.position.set(fg.x, fg.y, fg.z);
      cg.remove(m);
      g.add(m);
      info.fogo = { x: fg.x, y: fg.y + h, z: fg.z };
    }
    const bb = new Box3().setFromObject(g), hx = Math.max(-bb.min.x, bb.max.x), hz = Math.max(-bb.min.z, bb.max.z);
    p = { g, altura: +bb.max.y.toFixed(2), raio: +((hx + hz) / 2).toFixed(2), meia: { x: +hx.toFixed(2), z: +hz.toFixed(2) }, info, pecas: k.n };
    MM_PRONTO.set(ch, p);
  }
  const r = { grupo: p.g.clone(), raio: p.raio, altura: p.altura, meia: { ...p.meia } };
  if (p.info.fogo) r.fogo = { ...p.info.fogo };
  if (p.info.sai) r.fumaca = { ...p.info.sai };
  return r;
}
/* ---------- rochas de minério ---------- */
/* [pedra, pedra escura, veio, veio claro, jeito] */
const MM_ROCHA = {
  ferro: [0x9a705c, 0x7e5a48, 13132842, 15112264, "veio"],
  cobre: [8553090, 6447714, 14248762, 4892816, "veio"],
  estanho: [0x868090, 0x6a6476, 13226454, 15660788, "veio"],
  carvao: [0x8c8c8c, 0x757373, 0x2b2b33, 0x474751, "veio"],
  ouro: [9078382, 6972498, 15778343, 16771450, "veio"],
  titanio: [0x6d6880, 0x565268, 10467523, 14215423, "veio"],
  enxofre: [8221284, 6248518, 15128906, 16774253, "crosta"],
  salitre: [8551278, 6709329, 15395034, 16777215, "crosta"],
  obsidiana: [0x5f5080, 0x54457a, 0x7a66a8, 11573468, "lasca"],
  cristal: [0x6e6690, 0x564c74, 9072880, 13285631, "cristal"]
};
/** Só o cristal (cor clara e azulada) brilha no escuro; a pedra em volta não. */
function MMbrilho() {
  const m = new MeshLambertMaterial({ vertexColors: true, emissive: 16777215 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= vColor.rgb * 0.75 * step(0.35, vColor.b);");
  };
  m.customProgramCacheKey = () => "mm_cristal";
  return m;
}
const MM_ROCHAS = /* @__PURE__ */ new Map();
/** Rocha de ~1,5 m de largura e ~1,1 m de altura. Varie com escala e giro em cada instância. */
function MMrocha(tipo) {
  if (!MM_ROCHA[tipo]) tipo = "ferro";
  let q = MM_ROCHAS.get(tipo);
  if (q) return q;
  const [p1, p2, v1, v2, jeito] = MM_ROCHA[tipo], g = new Group(), k = new MMMonta(g, true, 31 + Object.keys(MM_ROCHA).indexOf(tipo) * 17), r = k.r, R = (a) => (r() - 0.5) * a;
  if (jeito === "lasca") {
    k.c(p1, 0.72, 0.5, 0.3, 0, 0.13, 0, 0, r(), 0, 7);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283 + R(0.4), d = i ? 0.34 + r() * 0.16 : 0, h = i ? 0.45 + r() * 0.4 : 1.15;
      k.c(i % 3 === 1 ? v1 : p2, 0.17, 0.03, h, Math.cos(a) * d, 0.12 + h / 2, Math.sin(a) * d, Math.sin(a) * 0.4 * (d ? 1 : 0), 0, -Math.cos(a) * 0.4 * (d ? 1 : 0), 4);
    }
    for (let i = 0; i < 4; i++) k.b(v2, 0.03, 0.3, 0.05, Math.cos(i * 1.6) * 0.1, 0.5 + i * 0.1, Math.sin(i * 1.6) * 0.1, 0.1, i, 0.12);
  } else {
    // blocos grandes, como as pedras do jogo, meio tortos
    const alto = jeito === "crosta" ? 0.75 : 1;
    k.b(p1, 1.0, 0.72 * alto, 0.9, R(0.1), 0.34 * alto, R(0.1), 0.04, R(0.5), 0.05), k.b(p2, 0.62, 0.5 * alto, 0.6, 0.48, 0.23 * alto, 0.2, 0, 0.5 + R(0.5), -0.08), k.b(p2, 0.56, 0.42 * alto, 0.62, -0.5, 0.2 * alto, -0.14, 0.05, -0.3 + R(0.5), 0.1);
    k.b(p1, 0.64, 0.5 * alto, 0.58, -0.08, 0.8 * alto, -0.04, 0.08, 0.6 + R(0.5), -0.08), k.b(p2, 0.44, 0.34, 0.42, -0.24, 0.15, 0.52, 0, R(1), 0.1), k.b(p1, 0.4, 0.3, 0.42, 0.24, 0.13, -0.54, 0, R(1), 0);
    if (jeito === "cristal") for (let i = 0; i < 7; i++) {
      const a = i / 7 * 6.283 + 0.3, d = i ? 0.36 : 0, h = i ? 0.4 + r() * 0.3 : 0.8, y = i ? 0.5 : 0.85, t = d ? 0.5 : 0.05, rx = Math.sin(a) * t, rz = -Math.cos(a) * t;
      k.c(i % 2 ? v1 : v2, 0.085, 0.1, h, Math.cos(a) * d, y + h / 2, Math.sin(a) * d, rx, 0, rz, 5);
    }
    else {
      // pepitas saindo da pedra: raio maior embaixo, para o veio aparecer de todo lado
      const n = 13;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + R(0.3), y = jeito === "crosta" ? 0.12 + i / n * 0.75 : 0.14 + i / n * 0.9, d = y > 0.64 * alto ? 0.33 : 0.52, s = jeito === "crosta" ? 0.24 : 0.17;
        const caixa = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        k.b(i % 3 === 2 ? v2 : v1, s + r() * 0.12, jeito === "crosta" ? 0.1 + r() * 0.06 : 0.12 + r() * 0.1, s + r() * 0.1, Math.cos(a) * d / caixa * 0.94, y, Math.sin(a) * d / caixa * 0.9, R(0.6), -a, R(0.9));
      }
    }
  }
  bake(g);
  const geo = g.children[0].geometry;
  geo.computeBoundingBox();
  // as rochas são grandes e lisas: a uv não serve para nada
  geo.deleteAttribute("uv");
  q = { geo, mat: jeito === "cristal" ? MMbrilho() : flatMat(), raio: 0.75, altura: +geo.boundingBox.max.y.toFixed(2) };
  MM_ROCHAS.set(tipo, q);
  return q;
}
/* ==== fim [mesas_modelos] ==== */
