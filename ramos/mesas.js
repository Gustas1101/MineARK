/* ==== [mesas] ==== */
/* Mesas de trabalho: construir, fabricar com fila, combustível, baú, armadura no corpo e armas novas.
 * Para outros ramos:
 *   MS_REC.selaria.push({ out, q, c: {item: n}, t }) antes do init põe receita numa mesa;
 *   g.ms.lista = mesas no mundo; evento bau_perto devolve os inventários dos baús;
 *   evento sono (a, quanto, tipo, g): tipo = id da munição (dardo_sono, flecha_sono, cartucho_sono);
 *   evento dano_jogador: a armadura responde por último (prio 100). Quem só quer mudar o valor altera o.d e não devolve nada. */
const MS_SVG = {
  bancada: '<rect x="3" y="11" width="26" height="5" rx="1" fill="#a0703c"/><path d="M6 16v12M26 16v12M6 23h20" stroke="#6b4a2c" stroke-width="3"/><path d="M9 11l5-6 3 3-4 3z" fill="#bdbab2"/>',
  pilao: '<path d="M7 13h18l-3 15H10z" fill="#9a978f"/><ellipse cx="16" cy="13" rx="9" ry="3" fill="#6b6860"/><path d="M17 13L23 2" stroke="#8a5a32" stroke-width="4" stroke-linecap="round"/>',
  forno_argila: '<path d="M4 28V17c0-8 5-12 12-12s12 4 12 12v11z" fill="#c46a3c"/><path d="M11 28v-6c0-4 2-6 5-6s5 2 5 6v6z" fill="#2a1a12"/><path d="M13 28c0-4 3-4 3-8 2 3 3 5 3 8z" fill="#ffb03a"/>',
  selaria: '<path d="M5 14c2-6 6-7 11-7s9 1 11 7l-3 5H8z" fill="#8a5a34"/><path d="M9 19l-3 10M23 19l3 10" stroke="#6b4a2c" stroke-width="3"/><path d="M16 19v7" stroke="#d8c07a" stroke-width="2"/>',
  flecheiro: '<path d="M8 3c13 7 13 19 0 26" stroke="#a0703c" stroke-width="3" fill="none"/><path d="M8 3v26" stroke="#efe8d8"/><path d="M4 16h23" stroke="#c9b08a" stroke-width="2"/><path d="M29 16l-5-3v6z" fill="#bdbab2"/>',
  forja: '<path d="M4 28V14h24v14z" fill="#8a4a34"/><path d="M8 14l3-9h10l3 9z" fill="#6b6860"/><rect x="9" y="19" width="14" height="6" fill="#ff8a2a"/><rect x="12" y="21" width="8" height="4" fill="#ffd36a"/>',
  bigorna: '<path d="M3 10h26v4c-5 0-8 2-8 5v3h3v4H8v-4h3v-3c0-3-3-5-8-5z" fill="#7d848c"/><path d="M3 10h26v2H3z" fill="#b7bcc2"/>',
  armadura: '<path d="M8 5l5 2h6l5-2 4 7-4 3v12H8V15l-4-3z" fill="#b7bcc2"/><path d="M16 9v18M8 19h16" stroke="#7d848c" stroke-width="1.6"/>',
  forno_alto: '<path d="M8 29V9l3-6h10l3 6v20z" fill="#7a4a3a"/><path d="M8 13h16M8 19h16" stroke="#4a2c22" stroke-width="1.5"/><rect x="12" y="21" width="8" height="8" fill="#ffd36a"/>',
  armas_fogo: '<path d="M3 11h22v4H14l-2 4H8l1-4H3z" fill="#5a5f66"/><path d="M3 21h26v3H3z" fill="#a0703c"/><path d="M6 24v5M26 24v5" stroke="#6b4a2c" stroke-width="3"/>',
  oficina: '<circle cx="16" cy="16" r="8" fill="none" stroke="#a9b8cf" stroke-width="5"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3" stroke="#a9b8cf" stroke-width="3"/>',
  bau: '<rect x="4" y="13" width="24" height="14" fill="#8a5a32"/><path d="M4 13c0-5 3-7 6-7h12c3 0 6 2 6 7z" fill="#a0703c"/><rect x="14" y="12" width="4" height="6" fill="#d8c07a"/><path d="M8 7v20M24 7v20" stroke="#5a3a20" stroke-width="2"/>'
};
/* n nome, d para que serve, c custo, req mesa que precisa já existir, fogo usa combustível, cx caixa reserva [x,y,z] */
const MS_MESAS = {
  bancada: { n: "Bancada", d: "Escudo, vara, baú, iscas e conserto das ferramentas de pedra.", c: { madeira: 10, pedra: 5, fibra: 5 }, cx: [1.8, 0.95, 0.8] },
  pilao: { n: "Pilão do pajé", d: "Remédio, sonífero e pólvora.", c: { pedra: 8, madeira: 4 }, req: "bancada", cx: [0.8, 0.9, 0.8] },
  forno_argila: { n: "Forno de argila", d: "Tijolo, pote e carvão. Usa fogo.", c: { barro: 20, pedra: 10 }, req: "bancada", fogo: true, cx: [1.6, 1.5, 1.6] },
  selaria: { n: "Selaria", d: "Selas e roupa de couro.", c: { madeira: 15, couro: 6, corda: 4 }, req: "bancada", cx: [1.8, 1, 0.9] },
  flecheiro: { n: "Mesa do flecheiro", d: "Arco, zarabatana, besta, dardos e flechas.", c: { madeira: 15, corda: 6, osso: 5 }, req: "bancada", cx: [1.8, 1, 0.9] },
  forja: { n: "Forja", d: "Derrete cobre, estanho, ferro e ouro. Usa fogo.", c: { tijolo: 30, pedra: 10 }, req: "forno_argila", fogo: true, cx: [1.8, 1.7, 1.4] },
  bigorna: { n: "Bigorna", d: "Ferramentas e lâminas de metal.", c: { lingote_bronze: 12, madeira: 10 }, req: "forja", cx: [1, 0.9, 0.6] },
  armadura: { n: "Mesa de armadura", d: "Armadura de bronze, ferro e aço.", c: { lingote_ferro: 10, couro: 8 }, req: "forja", cx: [1.8, 1.8, 0.9] },
  forno_alto: { n: "Forno alto", d: "Faz aço e derrete titânio. Usa fogo.", c: { tijolo: 60, lingote_ferro: 15 }, req: "forja", fogo: true, cx: [2, 3.2, 2] },
  armas_fogo: { n: "Mesa de armas de fogo", d: "Espingarda, cartuchos e reparo.", c: { lingote_aco: 12, madeira: 20 }, req: "forno_alto", cx: [2, 1, 0.9] },
  oficina: { n: "Oficina avançada", d: "Rifle, traje contra calor e picareta de titânio.", c: { lingote_aco: 20, lingote_ouro: 10 }, req: "forno_alto", cx: [2.2, 1.6, 1.1] },
  bau: { n: "Baú", d: "Guarda 24 pilhas. As mesas a até 10 m usam o que está dentro. O baú se faz na bancada.", c: { bau: 1 }, cx: [1, 0.7, 0.6] }
};
const MS_ORDEM = Object.keys(MS_MESAS);
/* out item, q quantidade que sai, c custo, t segundos */
const MS_REC = {
  bancada: [
    { out: "escudo", q: 1, c: { madeira: 6, corda: 1, fibra: 2 }, t: 5 },
    { out: "vara", q: 1, c: { madeira: 3, fibra: 2, corda: 1 }, t: 4 },
    { out: "bau", q: 1, c: { madeira: 12, corda: 2 }, t: 5 },
    { out: "isca_carne", q: 4, c: { carne_crua: 1 }, t: 1.5 },
    { out: "isca_fruta", q: 3, c: { frutas: 1 }, t: 1.5 }
  ],
  pilao: [
    { out: "emplastro", q: 1, c: { fibra: 3, frutas: 2 }, t: 3 },
    { out: "fumaca_sono", q: 1, c: { pote: 1, cipo_sono: 3 }, t: 4 },
    { out: "isca_sono", q: 2, c: { isca_fruta: 2, cipo_sono: 1 }, t: 3 },
    { out: "polvora", q: 4, c: { enxofre: 1, salitre: 1, carvao: 1 }, t: 4 }
  ],
  forno_argila: [
    { out: "tijolo", q: 1, c: { barro: 1 }, t: 2 },
    { out: "pote", q: 1, c: { barro: 2 }, t: 4 },
    { out: "carvao", q: 1, c: { madeira: 2 }, t: 3 }
  ],
  selaria: [
    { out: "sela", q: 1, c: { couro: 3, corda: 2 }, t: 6 },
    { out: "sela_leve", q: 1, c: { couro: 2, corda: 1 }, t: 5 },
    { out: "sela_carga", q: 1, c: { couro: 6, corda: 4, madeira: 4 }, t: 8 },
    { out: "arreio_agua", q: 1, c: { couro: 4, borracha: 3 }, t: 7 },
    { out: "sela_reforcada", q: 1, c: { couro: 8, lingote_ferro: 4 }, t: 9 },
    { out: "roupa_couro", q: 1, c: { couro: 10, corda: 4 }, t: 9 }
  ],
  flecheiro: [
    { out: "zarabatana", q: 1, c: { madeira: 4, fibra: 2 }, t: 4 },
    { out: "arco", q: 1, c: { madeira: 4, corda: 2 }, t: 5 },
    { out: "flecha", q: 5, c: { madeira: 1, pedra: 1, fibra: 1 }, t: 2 },
    { out: "dardo", q: 6, c: { madeira: 1, fibra: 2 }, t: 2 },
    { out: "dardo", q: 10, c: { veneno: 1, madeira: 1, fibra: 2 }, t: 2.5, x: "com veneno" },
    { out: "dardo_sono", q: 6, c: { madeira: 1, fibra: 2, cipo_sono: 1 }, t: 2.5 },
    { out: "flecha_sono", q: 1, c: { flecha: 1, cipo_sono: 1 }, t: 1 },
    { out: "besta", q: 1, c: { madeira: 8, corda: 2, lingote_ferro: 4 }, t: 9 }
  ],
  forja: [
    { out: "lingote_bronze", q: 4, c: { minerio_cobre: 3, minerio_estanho: 1 }, t: 6 },
    { out: "lingote_ferro", q: 1, c: { minerio_ferro: 2, carvao: 1 }, t: 4 },
    { out: "lingote_ouro", q: 1, c: { minerio_ouro: 2, carvao: 1 }, t: 5 }
  ],
  bigorna: [
    { out: "picareta_bronze", q: 1, c: { lingote_bronze: 3, madeira: 2 }, t: 6 },
    { out: "picareta_ferro", q: 1, c: { lingote_ferro: 3, madeira: 2 }, t: 7 },
    { out: "picareta_aco", q: 1, c: { lingote_aco: 3, madeira: 2 }, t: 8 },
    { out: "machado_ferro", q: 1, c: { lingote_ferro: 3, madeira: 2 }, t: 7 },
    { out: "espada_bronze", q: 1, c: { lingote_bronze: 5, couro: 1 }, t: 8 },
    { out: "espada_aco", q: 1, c: { lingote_aco: 5, couro: 1 }, t: 10 }
  ],
  armadura: [
    { out: "armadura_bronze", q: 1, c: { lingote_bronze: 16, couro: 6 }, t: 14 },
    { out: "armadura_ferro", q: 1, c: { lingote_ferro: 20, couro: 6 }, t: 18 },
    { out: "armadura_aco", q: 1, c: { lingote_aco: 24, couro: 8 }, t: 22 }
  ],
  forno_alto: [
    { out: "lingote_aco", q: 1, c: { lingote_ferro: 2, carvao: 2 }, t: 6 },
    { out: "lingote_titanio", q: 1, c: { minerio_titanio: 2, carvao: 2 }, t: 8 }
  ],
  armas_fogo: [
    { out: "espingarda", q: 1, c: { lingote_aco: 10, madeira: 6 }, t: 16 },
    { out: "cartucho", q: 4, c: { lingote_ferro: 1, polvora: 2 }, t: 3 },
    { out: "cartucho_sono", q: 2, c: { lingote_ferro: 1, polvora: 1, cipo_sono: 2 }, t: 3 }
  ],
  oficina: [
    { out: "rifle", q: 1, c: { lingote_titanio: 12, lingote_ouro: 4 }, t: 22 },
    { out: "traje_calor", q: 1, c: { lingote_titanio: 8, borracha: 6, couro: 6 }, t: 20 },
    { out: "picareta_titanio", q: 1, c: { lingote_titanio: 4, madeira: 2 }, t: 12 }
  ],
  bau: []
};
/* segundos de fogo por unidade */
const MS_COMB = { madeira: 12, carvao: 45 };
const MS_FILA = 6, MS_MAXIMO = 50, MS_ALC = 10;
/* na mão fica só o básico; o resto foi para as mesas */
const MS_MAO_REC = new Set(["machado", "picareta", "lanca", "tocha", "corda", "porrete", "faca", "capim"]);
const MS_CONS_MAO = {};
for (let i = RECIPES.length - 1; i >= 0; i--) {
  const r = RECIPES[i];
  if (ITEMS[r.out].dur) MS_CONS_MAO[r.out] = r.cost;
  if (!MS_MAO_REC.has(r.out)) RECIPES.splice(i, 1);
}
const msChave = (id, i) => {
  const r = MS_REC[id][i];
  return r.k ??= r.out + (MS_REC[id].findIndex((o) => o.out === r.out) < i ? "#" + r.q : "");
};
const msReceita = (id, k) => MS_REC[id]?.find((r, i) => msChave(id, i) === k);
/** O que esta mesa conserta e quanto custa (metade do material). */
function msConserto(mesa, item) {
  if (!ITEMS[item]?.dur) return null;
  const c = MS_REC[mesa].find((r) => r.out === item)?.c ?? (mesa === "bancada" && MS_MAO_REC.has(item) ? MS_CONS_MAO[item] : null);
  return c ? Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.ceil(v / 2)])) : null;
}
/* --- vários inventários como se fossem um --- */
const msTem = (invs, id) => {
  let n = 0;
  for (const v of invs) n += v.count(id);
  return n;
};
const msDa = (invs, c, vezes = 1) => Object.entries(c).every(([k, v]) => msTem(invs, k) >= v * vezes);
function msPaga(invs, c, vezes = 1) {
  if (!msDa(invs, c, vezes)) return false;
  for (const [k, v] of Object.entries(c)) {
    let f = v * vezes;
    for (const i of invs) {
      const n = Math.min(f, i.count(k));
      if (n > 0) i.remove(k, n);
      f -= n;
    }
  }
  return true;
}
const msNome = (id) => ITEMS[id]?.name ?? id;
const msIc = (id) => svg(MS_SVG[id]);
/* ---------- modelos ---------- */
const MS_PROTO = {};
function msProto(id) {
  if (MS_PROTO[id]) return MS_PROTO[id];
  let g, m = null;
  if (typeof MMmodelo !== "undefined") try {
    m = MMmodelo(id);
    g = m?.grupo;
  } catch (e) {
    RAMOS.erro("MMmodelo " + id, e);
  }
  const [x, y, z] = MS_MESAS[id].cx;
  if (!g) {
    // caixa de reserva, só enquanto não há modelo
    g = new Group();
    g.add(box$1(mat(MS_MESAS[id].fogo ? PAL.clay : PAL.wood), x, y, z, 0, y / 2, 0), box$1(mat(PAL.woodDark), x * 0.7, 0.05, 0.05, 0, y * 0.6, z / 2));
    bake(g);
    if (MS_MESAS[id].fogo) {
      const f = mesh(G.CONE, new MeshBasicMaterial({ color: 16753978 }), 0, y * 0.35, z / 2, false);
      f.scale.set(0.2, 0.4, 0.2);
      f.name = "chama";
      g.add(f);
    }
  }
  return MS_PROTO[id] = { g, fumaca: m?.fumaca ?? (MS_MESAS[id].fogo ? { x: 0, y, z: 0 } : null), mx: m?.meia?.x ?? x / 2, mz: m?.meia?.z ?? z / 2, alt: Math.max(0.4, m?.altura ?? y) };
}
/** Colisor (retângulo girado) no formato da construção por peças. */
const msLocal = (P) => ({ pts: [[-P.mx, -P.mz], [P.mx, -P.mz], [P.mx, P.mz], [-P.mx, P.mz]], y0: 0, y1: P.alt });
/** Chão ou piso no ponto, sem contar outras mesas. */
function msChao(bs, x, z, ref) {
  let g = ilCtx(bs.hf, x, ref, z, () => bs.hf.H(x, z));
  bs.queryCols(x - 0.02, x + 0.02, z - 0.02, z + 0.02, (c) => {
    if (c.pc?.ms || c.st || bldClosest(c, x, z)[2] > 0.02) return;
    const t = bldTop(c, x, z);
    if (t <= ref && t > g) g = t;
  });
  return g;
}
for (const id of MS_ORDEM) BLD_T["ms_" + id] = { id: "ms_" + id, name: MS_MESAS[id].n, desc: MS_MESAS[id].d, cat: "mesa", tierless: true, cost: { madeira: MS_MESAS[id].c }, col: [], sock: [], parts: [], geos: [], hp: 100 };
/* ---------- sistema ---------- */
class MsSys {
  constructor(g, d) {
    this.g = g;
    this.lista = [];
    this.lento = 0;
    this.win = null;
    this.raiz = new Group();
    this.raiz.name = "mesas";
    g.gfx.scene.add(this.raiz);
    this.fum = new InstancedMesh(BOX$1, new MeshBasicMaterial({ color: 7303023, transparent: true, opacity: 0.35, depthWrite: false }), 36);
    this.fum.count = 0;
    this.fum.frustumCulled = false;
    this.fum.castShadow = false;
    this.raiz.add(this.fum);
    this.m4 = new Matrix4();
    this.t = 0;
    MS_ORDEM.forEach(msProto);
    const p = g.player;
    p.corpo = d?.corpo && ITEMS[d.corpo]?.kind === "armadura" ? d.corpo : null;
    p.municao = { ...d?.mun };
    for (const e of Array.isArray(d?.l) ? d.l : []) if (MS_MESAS[e?.id]) this.poe(e.id, +e.x || 0, +e.y || 0, +e.z || 0, +e.r || 0, e);
    msVeste(p);
    this.hud();
  }
  tem(id) {
    return this.lista.some((m) => m.id === id);
  }
  poe(id, x, y, z, rot, d) {
    const P = msProto(id), bs = this.g.build.bs, D = MS_MESAS[id];
    const m = { id, D, P, x, y, z, rot, fila: [], pronto: {}, comb: null, queima: 0, ativo: false, inv: id === "bau" ? new Inventory(24) : null };
    if (d) {
      for (const f of d.f ?? []) if (msReceita(id, f[0]) && f[1] > 0) m.fila.push({ k: f[0], n: f[1] | 0, p: +f[2] || 0 });
      for (const [k, v] of Object.entries(d.p ?? {})) if (ITEMS[k] && v > 0) m.pronto[k] = v | 0;
      if (d.c && MS_COMB[d.c[0]] && d.c[1] > 0) m.comb = { id: d.c[0], q: d.c[1] | 0 };
      m.queima = +d.q || 0;
      m.inv?.load(d.i);
    }
    m.pc = { ms: m, t: "ms_" + id, tier: "madeira", x, y, z, rot, hp: 100, cols: [] };
    m.g = P.g.clone(true);
    m.g.position.set(x, y, z);
    m.g.rotation.y = rot;
    m.chama = D.fogo ? m.g.getObjectByName("chama") : null;
    m.tampa = m.inv ? m.g.getObjectByName("tampa") : null;
    if (m.chama) {
      m.chama.visible = false;
      m.cy = m.chama.scale.y;
    }
    this.raiz.add(m.g);
    this.lista.push(m);
    bs.msN = this.lista.length;
    this.colide(m);
    if (Math.abs(y - bs.hf.H(x, z)) < 0.8) this.g.world.clearDeco(x, z, 0.6);
    return m;
  }
  colide(m) {
    const bs = this.g.build.bs;
    if (m.col) bs.gridDel(bs.cg, m.col.ks, m.col);
    const c = m.col = bs.worldCol(msLocal(m.P), m);
    c.pc = m.pc;
    c.ks = bs.gridAdd(bs.cg, c.minx, c.maxx, c.minz, c.maxz, c, 6);
    m.pc.cols = [c];
  }
  tira(m) {
    const bs = this.g.build.bs, i = this.lista.indexOf(m);
    if (i < 0) return;
    this.lista.splice(i, 1);
    bs.gridDel(bs.cg, m.col.ks, m.col);
    bs.msN = this.lista.length;
    this.raiz.remove(m.g);
    this.g.build.aimCache.f = -1;
    if (this.win?.m === m) RAMOS.fecha();
  }
  salva() {
    const r = (v, k = 100) => Math.round(v * k) / k, p = this.g.player;
    return {
      v: 1, corpo: p.corpo ?? null, mun: p.municao,
      l: this.lista.map((m) => {
        const o = { id: m.id, x: r(m.x), y: r(m.y, 1e3), z: r(m.z), r: r(m.rot, 1e4) };
        if (m.fila.length) o.f = m.fila.map((f) => [f.k, f.n, r(f.p)]);
        if (Object.keys(m.pronto).length) o.p = { ...m.pronto };
        if (m.comb) o.c = [m.comb.id, m.comb.q];
        if (m.queima > 0) o.q = r(m.queima);
        if (m.inv) o.i = m.inv.toJSON();
        return o;
      })
    };
  }
  invs(m) {
    return [this.g.player.inv, ...RAMOS.pede("bau_perto", m.x, m.z, MS_ALC, this.g) ?? []];
  }
  /* --- fila --- */
  pede(m, k, n) {
    const R = msReceita(m.id, k), g = this.g;
    if (!R || n < 1) return false;
    const u = m.fila.at(-1);
    if (u?.k !== k && m.fila.length >= MS_FILA) {
      g.hud.toast("A fila está cheia", "b");
      return false;
    }
    if (!msPaga(this.invs(m), R.c, n)) {
      g.hud.toast("Faltam materiais", "b");
      return false;
    }
    if (u?.k === k) u.n += n;
    else m.fila.push({ k, n, p: 0 });
    g.player.syncHeld();
    if (m.D.fogo && !m.comb && m.queima <= 0) g.hud.toast(`${m.D.n}: ponha madeira ou carvão no fogo`, "b");
    msAnim(m.D.fogo ? "fabricar" : "martelar", 0.7);
    return true;
  }
  cancela(m, i) {
    const f = m.fila[i];
    if (!f) return;
    const R = msReceita(m.id, f.k), volta = {};
    for (const [k, v] of Object.entries(R.c)) volta[k] = v * f.n;
    if (!this.cabe(volta)) return this.g.hud.toast("Sem espaço na mochila para o material", "b");
    for (const [k, v] of Object.entries(volta)) this.g.player.inv.add(k, v);
    m.fila.splice(i, 1);
    this.g.player.syncHeld();
  }
  /** Tudo isto cabe na mochila? */
  cabe(lista) {
    const v = new Inventory(this.g.player.inv.size);
    v.slots = this.g.player.inv.slots.map((s) => s ? { ...s } : null);
    return Object.entries(lista).every(([k, q]) => v.add(k, q) === 0);
  }
  pega(m) {
    const g = this.g, inv = g.player.inv;
    let n = 0, cheio = false;
    for (const [k, q] of Object.entries(m.pronto)) {
      const s = inv.add(k, q);
      n += q - s;
      if (q > s) g.hud.toast(`+${q - s} ${msNome(k)}`, "g");
      if (s) {
        m.pronto[k] = s;
        cheio = true;
      } else delete m.pronto[k];
    }
    if (cheio) g.hud.toast("Inventário cheio: parte ficou na mesa", "b");
    if (n) Sfx.play("pick");
    g.player.syncHeld();
  }
  fogo(m, id) {
    const invs = this.invs(m), n = Math.min(5, msTem(invs, id));
    if (!n) return;
    if (m.comb && m.comb.id !== id && !this.tiraFogo(m)) return;
    if (m.comb && m.comb.q + n > 50) return this.g.hud.toast("O fogo já tem combustível de sobra");
    msPaga(invs, { [id]: n });
    if (m.comb) m.comb.q += n;
    else m.comb = { id, q: n };
    this.g.player.syncHeld();
  }
  tiraFogo(m) {
    if (!m.comb) return true;
    const s = this.g.player.inv.add(m.comb.id, m.comb.q);
    if (s) {
      m.comb.q = s;
      this.g.hud.toast("Inventário cheio", "b");
      return false;
    }
    m.comb = null;
    return true;
  }
  trabalha(m, dt) {
    m.ativo = false;
    for (let lim = 4e3; dt > 1e-6 && m.fila.length && lim > 0; lim--) {
      const f = m.fila[0], R = msReceita(m.id, f.k);
      let s = Math.min(dt, Math.max(0, R.t - f.p));
      if (m.D.fogo) {
        if (m.queima <= 1e-6) {
          m.queima = 0; // sobra de arredondamento: sem zerar, a janela dizia que ainda havia fogo
          if (!m.comb) return;
          m.queima = MS_COMB[m.comb.id];
          if (--m.comb.q <= 0) m.comb = null;
        }
        s = Math.min(s, m.queima);
        m.queima -= s;
      }
      m.ativo = true;
      f.p += s;
      dt -= s;
      if (f.p < R.t - 1e-6) continue;
      f.p = 0;
      f.n--;
      m.pronto[R.out] = (m.pronto[R.out] ?? 0) + R.q;
      RAMOS.emit("fabricou", R.out, R.q, this.g);
      if (f.n > 0) continue;
      m.fila.shift();
      if (!this.win) this.g.hud.toast(`${m.D.n} · pronto: ${msNome(R.out)}`, "g");
    }
  }
  conserta(m, i) {
    const p = this.g.player, s = p.inv.slots[i], c = s && msConserto(m.id, s.id), max = s && ITEMS[s.id].dur;
    if (!c || (s.dur ?? max) >= max) return;
    if (!msPaga(this.invs(m), c)) return this.g.hud.toast("Faltam materiais", "b");
    delete s.dur;
    p.syncHeld();
    Sfx.play("thunk");
    msAnim("martelar", 0.7);
    this.g.hud.toast(`Consertou: ${msNome(s.id)}`, "g");
  }
  recolhe(m) {
    const g = this.g, volta = {};
    const soma = (c, k = 1) => {
      for (const [id, q] of Object.entries(c)) if (q * k > 0) volta[id] = (volta[id] ?? 0) + q * k;
    };
    if (m.inv?.slots.some((s) => s)) return g.hud.toast("Esvazie o baú antes de recolher", "b");
    if (m.inv) soma({ bau: 1 });
    else for (const [id, q] of Object.entries(m.D.c)) soma({ [id]: Math.floor(q / 2) });
    soma(m.pronto);
    for (const f of m.fila) soma(msReceita(m.id, f.k).c, f.n);
    if (m.comb) soma({ [m.comb.id]: m.comb.q });
    if (!this.cabe(volta)) return g.hud.toast("Sem espaço na mochila para recolher", "b");
    for (const [id, q] of Object.entries(volta)) g.player.inv.add(id, q);
    this.tira(m);
    g.player.syncHeld();
    g.hud.toast(`Recolheu: ${m.D.n} (+${Object.entries(volta).map(([k, q]) => q + " " + msNome(k).toLowerCase()).join(", ")})`, "g");
  }
  /* --- fantasma --- */
  comeca(id) {
    const g = this.g, P = msProto(id);
    g.build?.cancel();
    g.panel.hide();
    RAMOS.fecha();
    g.cancelGhost();
    const f = P.g.clone(true);
    f.traverse((o) => {
      if (o.isMesh) {
        o.material = g.ghostOk;
        o.castShadow = false;
      }
    });
    g.gfx.scene.add(f);
    g.ghost = { kind: "ms:" + id, ms: id, g: f, rot: 0, x: 0, y: 0, z: 0, why: "" };
    g.tip("ms_por", MB_TOUCH ? "Mire o lugar, toque na mão para colocar e em Girar para virar." : "Mire o lugar: clique ou E coloca, R gira, Esc cancela.");
  }
  falta(id) {
    const D = MS_MESAS[id];
    if (D.req && !this.tem(D.req)) return "Precisa antes: " + MS_MESAS[D.req].n;
    return this.g.player.inv.has(D.c) ? "" : "Faltam materiais";
  }
  mira() {
    const g = this.g, gh = g.ghost, b = g.build, bs = b.bs, p = g.player, P = msProto(gh.ms), hf = bs.hf;
    const R = b.camRay(), so = [0, 1, 2].map((i) => R.o[i] + R.d[i] * R.t0), semMesa = (c) => !!c.pc?.ms;
    const ph = bs.ray(so, R.d, 7, semMesa), th = b.terrainHit(so, R.d, ph ? ph.t : 7), t = th >= 0 ? th : ph ? ph.t : -1;
    const fr = g.cam.forward();
    let dx = fr.x * 2.8, dz = fr.z * 2.8, ref = p.y + 0.6;
    if (t >= 0) {
      dx = so[0] + R.d[0] * t - p.x;
      dz = so[2] + R.d[2] * t - p.z;
      ref = Math.max(ref, so[1] + R.d[1] * t + 0.1);
      if (ref > p.y + 1.4) ref = p.y + 0.6;
    }
    let L = Math.hypot(dx, dz) || 1;
    const meio = Math.max(P.mx, P.mz);
    dx /= L;
    dz /= L;
    L = clamp(L, meio + 0.6, 5);
    let x, y, z, rot, motivo;
    // encosta na parede: recua até caber
    for (let i = 0; i < 9; i++, L -= 0.15) {
      x = p.x + dx * L;
      z = p.z + dz * L;
      y = msChao(bs, x, z, ref);
      let base = Math.PI / 8, giro = 0;
      if (y > hf.H(x, z) + 0.02) bs.queryCols(x - 0.02, x + 0.02, z - 0.02, z + 0.02, (c) => {
        if (c.pc && !c.pc.ms && Math.abs(c.y1 - y) < 0.05) base = Math.PI / 2, giro = c.pc.rot;
      });
      rot = Math.round((g.cam.yaw - giro) / base) * base + giro + gh.rot;
      motivo = this.cabeAqui(P, { x, y, z, rot });
      if (motivo !== "parede" && motivo !== "piso" || L <= meio + 0.6) break;
    }
    gh.x = x;
    gh.z = z;
    gh.y = motivo === "" ? this.assento : y;
    gh.giro = rot;
    gh.why = motivo === "parede" ? "Algo está no caminho" : motivo === "piso" ? "Não cabe inteira neste piso" : motivo;
    if (!gh.why) gh.why = this.falta(gh.ms);
    gh.g.visible = !g.uiOpen;
    gh.g.position.set(x, gh.y, z);
    gh.g.rotation.y = rot;
    const m = gh.why ? g.ghostBad : g.ghostOk;
    gh.g.traverse((o) => {
      if (o.isMesh) o.material = m;
    });
  }
  /** "" se pode; "parede" (bateu numa peça) ou "piso" (passou da beirada), que valem recuar; senão o motivo. */
  cabeAqui(P, c) {
    const g = this.g, w = g.world, bs = g.build.bs, hf = bs.hf, p = g.player;
    this.assento = c.y;
    if (!hf.inside(c.x, c.z, 20)) return "Muito perto da borda do mapa";
    for (const s of w.sites) if (Math.hypot(s.x - c.x, s.z - c.z) < s.r + 4) return "Dentro das terras de uma vila";
    const piso = c.y > hf.H(c.x, c.z) + 0.02;
    let lo = c.y, hi = c.y;
    const k = bs.worldCol(msLocal(P), c);
    for (const q of k.pts) {
      const h = msChao(bs, c.x + (q[0] - c.x) * 0.9, c.z + (q[1] - c.z) * 0.9, c.y + 0.5);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    if (piso && hi - lo > 0.12) return hi > c.y + 0.12 ? "parede" : "piso";
    if (!piso) {
      if (lo < w.cfg.water + 0.15) return "Terreno alagado";
      if (hi - lo > 0.75) return "Terreno muito inclinado";
      this.assento = lo + (hi - lo) * 0.3;
    }
    let bate = false;
    bs.queryCols(k.minx, k.maxx, k.minz, k.maxz, (o) => {
      if (!bate && !o.st && bldOverlap(k, o, 0.05)) bate = true;
    });
    if (bate) return "parede";
    if (c.y < hf.H(c.x, c.z) + 2.5) {
      w.spatial.query(c.x, c.z, 4, (o) => {
        if (bate || o.kind === "node" && o.ref.deco || !(o.solid() || o.kind === "pb")) return;
        if (bldClosest(k, o.x, o.z)[2] < (o.kind === "node" ? o.r * 0.75 : o.r)) bate = true;
      });
      if (bate) return "Árvore, pedra ou construção no caminho";
    }
    const q = bldClosest(k, p.x, p.z);
    if (q[2] < 0.36 && k.y1 > p.y + 0.3 && k.y0 < p.y + 1.7) return "Você está no caminho";
    return "";
  }
  coloca() {
    const g = this.g, gh = g.ghost, D = MS_MESAS[gh.ms];
    if (gh.why) return g.hud.toast("Não dá para colocar aqui: " + gh.why.toLowerCase(), "b");
    if (!g.player.inv.pay(D.c)) return;
    const m = this.poe(gh.ms, gh.x, gh.y, gh.z, gh.giro);
    g.cancelGhost();
    g.player.face = Math.atan2(m.x - g.player.x, m.z - g.player.z);
    g.player.action = 0.5;
    g.player.actionKind = "build";
    g.player.syncHeld();
    msAnim("martelar", 0.7);
    Sfx.play("thunk");
    g.hud.toast(`${D.n}: no lugar. ${MB_TOUCH ? "Toque na mão" : "Aperte E"} de perto para usar`, "g");
  }
  /* --- cada quadro --- */
  antes(dt) {
    const g = this.g, inp = g.input;
    if (this.win) {
      const fecha = inp.hit("KeyE"), sai = inp.pressed.has("Escape");
      inp.pressed.clear();
      if (sai) inp.pressed.add("Escape");
      const m = this.win.m, p = g.player;
      if (fecha || g.dead || Math.hypot(m.x - p.x, m.z - p.z) > 5) RAMOS.fecha();
      else inp.enabled = false;
    } else if (!g.uiOpen && !g.ghost && !g.build?.ghost && !g.dead && inp.pressed.has("KeyT") && msOpcoes(g.player.heldItem).length > 1) {
      inp.hit("KeyT");
      this.trocaMunicao();
    }
  }
  tick(dt) {
    const g = this.g, p = g.player;
    this.t += dt;
    let fogo = null, fd = 30, nf = 0;
    for (const m of this.lista) {
      if (m.fila.length) this.trabalha(m, dt);
      else m.ativo = false;
      const d = Math.abs(m.x - p.x) + Math.abs(m.z - p.z), v = d < (g.Q.dry ? 60 : 120);
      if (m.g.visible !== v) m.g.visible = v;
      if (m.tampa) {
        const alvo = this.win?.m === m ? -1.9 : 0, r = m.tampa.rotation;
        if (r.x !== alvo) r.x = r.x < alvo ? Math.min(alvo, r.x + dt * 6) : Math.max(alvo, r.x - dt * 6);
      }
      if (!m.D.fogo) continue;
      if (m.chama) {
        if (m.chama.visible !== m.ativo) m.chama.visible = m.ativo;
        if (m.ativo) m.chama.scale.y = m.cy * (1.02 + Math.sin(this.t * 17 + m.x) * 0.16);
      }
      if (!m.ativo) continue;
      if (d < fd) {
        fd = d;
        fogo = m;
      }
      if (m.P.fumaca && d < 50 && nf < 32) {
        const f = m.P.fumaca, s = Math.sin(m.rot), c = Math.cos(m.rot), x = m.x + f.x * c + f.z * s, z = m.z - f.x * s + f.z * c;
        for (let i = 0; i < 4; i++) {
          const k = (this.t * 0.35 + i / 4) % 1, e = 0.12 + k * 0.3;
          this.m4.makeScale(e, e, e).setPosition(x + k * 0.5 + Math.sin(i * 9 + k * 3) * 0.08, m.y + f.y + k * 1.6, z + Math.cos(i * 7 + k * 3) * 0.08);
          this.fum.setMatrixAt(nf++, this.m4);
        }
      }
    }
    if (nf || this.fum.count) {
      this.fum.count = nf;
      this.fum.instanceMatrix.needsUpdate = true;
    }
    // reaproveita a luz única da fogueira
    if (fogo && g.fireLight.intensity === 0) {
      g.fireLight.position.set(fogo.x + Math.sin(fogo.rot), fogo.y + 1.2, fogo.z + Math.cos(fogo.rot));
      g.fireLight.intensity = (g.isNight() ? 26 : 6) * (0.9 + Math.sin(this.t * 20) * 0.1);
    }
    this.lento -= dt;
    if (this.lento <= 0) {
      this.lento = 1;
      const bs = g.build.bs;
      for (const m of this.lista) {
        // tiraram o piso de baixo: a mesa desce
        const y = msChao(bs, m.x, m.z, m.y + 0.35);
        if (m.y - y > 0.25) {
          m.y = m.pc.y = y;
          m.g.position.y = y;
          this.colide(m);
        }
      }
      if (!this.lista.length && p.inv.count("madeira") >= 10) g.tip("ms_bancada", MB_TOUCH ? "Toque em Construir e faça uma Bancada (10 madeiras, 5 pedras, 5 fibras)." : "Aperte B e construa uma Bancada (10 madeiras, 5 pedras, 5 fibras). Ela abre as outras mesas.");
    }
    if (this.win) this.win.quadro(dt);
    this.pintaMunicao();
  }
  /* --- munição na tela --- */
  hud() {
    this.chip = el("button", "ms-mun card hidden");
    this.chip.type = "button";
    this.g.hud.root.appendChild(this.chip);
    this.chip.addEventListener("click", () => this.trocaMunicao());
  }
  trocaMunicao() {
    const p = this.g.player, W = p.heldItem, op = msOpcoes(W);
    if (op.length < 2) return;
    const n = op[(op.indexOf(msMunDe(p, W)) + 1) % op.length];
    p.municao[W] = n;
    Sfx.play("pick");
    this.g.hud.toast(`Munição: ${msNome(n)} (${p.inv.count(n)})`);
  }
  pintaMunicao() {
    const g = this.g, p = g.player, W = p.heldItem, op = msOpcoes(W), ver = op.length && !g.mec?.mount && !g.uiOpen && !g.dead && !g.ghost && !g.build?.ghost;
    let k = "";
    if (ver) {
      const id = msMunDe(p, W);
      k = id + p.inv.count(id) + W;
      if (k !== this.chipK) {
        this.chip.innerHTML = `${ICON[id]}<span><b>${esc(msNome(id))} · ${p.inv.count(id)}</b>${op.length > 1 ? `<small>${MB_TOUCH ? "Toque para trocar" : "<kbd>T</kbd>trocar munição"}</small>` : ""}</span>`;
        this.chip.disabled = op.length < 2;
      }
    }
    if (k !== this.chipK) this.chip.classList.toggle("hidden", !k);
    this.chipK = k;
  }
}
/* ---------- janela da mesa ---------- */
class MsJanela {
  constructor(sys, m) {
    this.s = sys;
    this.m = m;
    this.sel = null;
    this.pt = 0;
    this.conf = 0;
    const bau = !!m.inv;
    this.el = el("div", "ms-tela", `<div class="ms-win card${bau ? " ms-bau" : ""}" role="dialog" aria-label="${m.D.n}"><div class="ms-topo">${msIc(m.id)}<div><b>${m.D.n}</b><small>${bau ? "As mesas a até 10 m usam o que está aqui" : m.D.d}</small></div><button class="btn sm ghost" data-a="tira">Recolher</button><button class="btn sm ghost ms-x" data-a="x" aria-label="Fechar">✕</button></div>${bau ? '<div class="ms-cols"><div data-p="bau"></div><div data-p="inv"></div></div>' : '<div class="ms-meio"><div class="ms-lista" data-p="lista"></div><div class="ms-det" data-p="det"></div></div><div class="ms-pe" data-p="pe"></div>'}</div>`);
    this.partes = {};
    this.el.querySelectorAll("[data-p]").forEach((e) => this.partes[e.dataset.p] = e);
    this.el.addEventListener("click", (e) => this.clique(e, false));
    this.el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (m.inv) this.clique(e, true);
    });
    if (!bau) this.sel = "r:" + msChave(m.id, 0);
    this.pinta();
  }
  poe(p, h) {
    const e = this.partes[p];
    if (e._h !== h) {
      e.innerHTML = h;
      e._h = h;
    }
  }
  quadro(dt) {
    this.pt -= dt;
    if (this.pt > 0) return;
    this.pt = 0.12;
    this.pinta();
  }
  pinta() {
    if (this.conf && performance.now() - this.conf > 3e3) {
      this.conf = 0;
      this.el.querySelector("[data-a=tira]").textContent = "Recolher";
    }
    if (this.m.inv) return this.pintaBau();
    const { m, s } = this, p = s.g.player, invs = s.invs(m);
    let h = "";
    MS_REC[m.id].forEach((r, i) => {
      const k = "r:" + msChave(m.id, i), ok = msDa(invs, r.c);
      h += `<button class="ms-rec${this.sel === k ? " on" : ""}${ok ? "" : " no"}" data-k="${k}">${ICON[r.out]}<span>${esc(msNome(r.out))}${r.x ? ` <em>${r.x}</em>` : ""}</span>${r.q > 1 ? `<i>×${r.q}</i>` : ""}</button>`;
    });
    let cons = "";
    p.inv.slots.forEach((v, i) => {
      const max = v && ITEMS[v.id].dur;
      if (!max || (v.dur ?? max) >= max || !msConserto(m.id, v.id)) return;
      const k = "c:" + i + ":" + v.id;
      cons += `<button class="ms-rec${this.sel === k ? " on" : ""}" data-k="${k}">${ICON[v.id]}<span>${esc(msNome(v.id))}</span><i>${Math.round(v.dur / max * 100)}%</i></button>`;
    });
    this.poe("lista", h + (cons ? `<h4>Consertar</h4>${cons}` : ""));
    this.poe("det", this.detalhe(invs));
    this.poe("pe", this.pe(invs));
    const f = m.fila[0], b = f && this.partes.pe.querySelector(".ms-prog i");
    if (b) b.style.width = f.p / msReceita(m.id, f.k).t * 100 + "%";
  }
  mats(c, invs) {
    return `<div class="ms-mats">${Object.entries(c).map(([k, v]) => {
      const t = msTem(invs, k);
      return `<div class="${t >= v ? "ok" : "no"}">${ICON[k]}<span>${esc(msNome(k))}</span><b>${t}/${v}</b></div>`;
    }).join("")}</div>`;
  }
  detalhe(invs) {
    const { m, s } = this, [t, a, b] = this.sel.split(":");
    if (t === "c") {
      const v = s.g.player.inv.slots[+a], c = v?.id === b && msConserto(m.id, b), max = ITEMS[b].dur;
      if (!c || (v.dur ?? max) >= max) {
        this.sel = "r:" + msChave(m.id, 0);
        return this.detalhe(invs);
      }
      return `<div class="ms-tit">${ICON[b]}<div><b>Consertar ${esc(msNome(b).toLowerCase())}</b><small>${Math.round(v.dur / max * 100)}% inteira · metade do material</small></div></div>${this.mats(c, invs)}<div class="ms-bts"><button class="btn" data-cons="${a}"${msDa(invs, c) ? "" : " disabled"}>Consertar</button></div>`;
    }
    const R = msReceita(m.id, a), d = ITEMS[R.out], n = this.maximo(R, invs);
    const inf = [R.q > 1 ? `faz ${R.q}` : "", `${String(R.t).replace(".", ",")} s`, d.prot ? `protege ${Math.round(d.prot * 100)}%` : "", MS_ARMAS[R.out]?.dano ? `dano ${MS_ARMAS[R.out].dano}` : d.dmg > 6 ? `dano ${d.dmg}` : ""].filter(Boolean).join(" · ");
    return `<div class="ms-tit">${ICON[R.out]}<div><b>${esc(d.name)}</b><small>${inf}</small></div></div><p>${esc(d.desc)}</p>${this.mats(R.c, invs)}<div class="ms-bts"><button class="btn" data-n="1"${n >= 1 ? "" : " disabled"}>Fabricar 1</button><button class="btn ghost" data-n="5"${n >= 5 ? "" : " disabled"} aria-label="Fabricar 5">5</button><button class="btn ghost" data-n="${n}"${n > 1 ? "" : " disabled"}>Máximo${n > 1 ? ` (${n})` : ""}</button></div>`;
  }
  maximo(R, invs) {
    return Math.min(MS_MAXIMO, ...Object.entries(R.c).map(([k, v]) => Math.floor(msTem(invs, k) / v)));
  }
  pe(invs) {
    const m = this.m, pr = Object.entries(m.pronto);
    let h = "";
    if (m.D.fogo) {
      h += `<div class="ms-bl"><h4>Fogo</h4><div class="ms-lin"><button class="slot${m.ativo ? " on" : ""}" data-a="comb" aria-label="Tirar combustível">${m.comb ? ICON[m.comb.id] + `<span class="q">${m.comb.q}</span>` : m.queima > 0 ? svg('<path d="M9 28c-3-7 5-10 5-20 5 4 4 8 6 9 1-2 1-3 1-4 5 6 4 12 1 15z" fill="#ff8a2a"/>') : ""}</button>`;
      for (const id of Object.keys(MS_COMB)) h += `<button class="btn sm ghost" data-fogo="${id}"${msTem(invs, id) ? "" : " disabled"}>+ ${msNome(id)}</button>`;
      h += `</div></div>`;
    }
    const semFogo = m.D.fogo && !m.comb && m.queima <= 0 && m.fila.length;
    h += `<div class="ms-bl ms-cresce"><h4>Fila${semFogo ? ' <em class="bad">sem combustível</em>' : ""}</h4><div class="ms-lin">${m.fila.map((f, i) => `<button class="slot" data-canc="${i}" aria-label="Cancelar ${esc(msNome(msReceita(m.id, f.k).out))}">${ICON[msReceita(m.id, f.k).out]}<span class="q">${f.n}</span><span class="k">✕</span>${i ? "" : '<span class="ms-prog"><i></i></span>'}</button>`).join("") || `<small>${pr.length ? "Fila vazia" : "Escolha algo e fabrique. Pode sair: a mesa continua."}</small>`}</div></div>`;
    if (pr.length) h += `<div class="ms-bl"><h4>Pronto</h4><div class="ms-lin">${pr.slice(0, 4).map(([k, q]) => `<button class="slot ms-pr" data-a="pega" aria-label="Pegar ${esc(msNome(k))}">${ICON[k]}<span class="q">${q}</span></button>`).join("")}<button class="btn sm" data-a="pega">Pegar tudo</button></div></div>`;
    return h;
  }
  pintaBau() {
    const g = this.s.g, grade = (inv, a) => `<div class="grid">${inv.slots.map((v, i) => `<button class="slot" data-${a}="${i}"${v ? ` title="${esc(msNome(v.id))}"` : " disabled"}>${v ? ICON[v.id] + (v.qty > 1 ? `<span class="q">${v.qty}</span>` : "") : ""}</button>`).join("")}</div>`;
    this.poe("bau", `<h4>Baú <small>toque para pegar</small></h4>${grade(this.m.inv, "de")}<div class="ms-bts"><button class="btn sm" data-a="tudo">Pegar tudo</button><button class="btn sm ghost" data-a="junta">Guardar iguais</button></div>`);
    this.poe("inv", `<h4>Mochila <small>toque para guardar</small></h4>${grade(g.player.inv, "para")}`);
  }
  /** Move uma pilha (ou 1) sem perder o desgaste da ferramenta. */
  move(de, para, i, um) {
    const v = de.slots[i];
    if (!v) return 0;
    if (ITEMS[v.id].stack === 1) {
      const j = para.slots.indexOf(null);
      if (j < 0) return 0;
      para.slots[j] = v;
      de.slots[i] = null;
      return 1;
    }
    const q = um ? 1 : v.qty, n = q - para.add(v.id, q);
    v.qty -= n;
    if (v.qty <= 0) de.slots[i] = null;
    return n;
  }
  clique(e, um) {
    const t = e.target, { m, s } = this, g = s.g;
    if (t === this.el) return RAMOS.fecha();
    const b = t.closest("button");
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.a === "x") return RAMOS.fecha();
    if (d.a === "tira") {
      if (!this.conf) {
        this.conf = performance.now();
        b.textContent = "Tocar de novo";
        return;
      }
      s.recolhe(m);
      this.conf = 1;
    } else if (d.k) this.sel = d.k;
    else if (d.n) s.pede(m, this.sel.slice(2), +d.n);
    else if (d.cons) s.conserta(m, +d.cons);
    else if (d.canc) s.cancela(m, +d.canc);
    else if (d.fogo) s.fogo(m, d.fogo);
    else if (d.a === "comb") s.tiraFogo(m);
    else if (d.a === "pega") s.pega(m);
    else if (m.inv) {
      const A = m.inv, B = g.player.inv;
      let n = 0;
      if (d.de) n = this.move(A, B, +d.de, um);
      else if (d.para) n = this.move(B, A, +d.para, um);
      else if (d.a === "tudo") for (let i = 0; i < A.size; i++) n += this.move(A, B, i);
      else if (d.a === "junta") for (let i = 0; i < B.size; i++) if (B.slots[i] && A.count(B.slots[i].id)) n += this.move(B, A, i);
      if (!n) g.hud.toast(d.a === "junta" ? "Nada igual para guardar" : "Não há espaço", "b");
      g.player.syncHeld();
    }
    if (s.win === this) this.pinta();
  }
}
function msAbre(g, m) {
  const w = new MsJanela(g.ms, m);
  RAMOS.abre(g, w.el, () => {
    if (g.ms.win === w) g.ms.win = null;
    g.input.enabled = true;
  });
  g.ms.win = w;
}
/* ---------- ligação com a construção ---------- */
{
  const Bp = BldSys.prototype, inter = Bp.interact, pr = Bp.prompt, dem = Bp.demolish, aim = Bp.aim;
  Bp.interact = function(pc) {
    if (pc.ms) return msAbre(this.g, pc.ms);
    return inter.call(this, pc);
  };
  Bp.prompt = function(pc) {
    const m = pc.ms;
    if (!m) return pr.call(this, pc);
    const n = Object.values(m.pronto).reduce((a, b) => a + b, 0), mut = (x) => `<span style="color:var(--mut)">${x}</span>`;
    const st = n ? ` ${mut(`· ${n} pronto${n > 1 ? "s" : ""}`)}` : m.fila.length ? ` ${mut(m.ativo ? "· trabalhando" : "· sem combustível")}` : "";
    const x = this.dem?.pc === pc && this.dem.t > 0 ? ` · <b>Recolhendo… ${Math.round(this.dem.t * 100)}%</b>` : ` · ${mut("segure <kbd>X</kbd> para recolher")}`;
    return `<kbd>E</kbd>${m.inv ? "Abrir" : "Usar"} ${esc(m.D.n.toLowerCase())}${st}${x}`;
  };
  Bp.demolish = function(pc) {
    if (pc.ms) return this.g.ms.recolhe(pc.ms);
    return dem.call(this, pc);
  };
  Bp.aim = function() {
    if (this.bs.pcs.length || !this.bs.msN || this.aimCache.f === this.frame) return aim.call(this);
    // sem nenhuma peça no mundo a mira original nem procura
    this.aimCache.f = this.frame;
    this.aimCache.v = null;
    const p = this.g.player, R = this.camRay(), so = [0, 1, 2].map((i) => R.o[i] + R.d[i] * R.t0), h = this.bs.ray(so, R.d, 5.5);
    if (!h) return null;
    const x = so[0] + R.d[0] * h.t, y = so[1] + R.d[1] * h.t, z = so[2] + R.d[2] * h.t;
    if (Math.hypot(x - p.x, z - p.z) > 4 || Math.abs(y - p.y - 1) > 4 || this.terrainHit(so, R.d, h.t) >= 0) return null;
    return this.aimCache.v = { pc: h.pc, x, y, z };
  };
  const gy = BldStore.prototype.groundY;
  BldStore.prototype.groundY = function(x, z, y) {
    let g = gy.call(this, x, z, y);
    if (this.msN && !this.pcs.length) this.queryCols(x - 0.2, x + 0.2, z - 0.2, z + 0.2, (c) => {
      const q = bldClosest(c, x, z);
      if (q[2] <= 0.16 && c.y1 <= y + 0.6 && c.y1 > g) g = c.y1;
    });
    return g;
  };
  const pg = BldStore.prototype.pushGround;
  BldStore.prototype.pushGround = function(p, r) {
    if (this.pcs.length || !this.msN) return pg.call(this, p, r);
    const h = this.hf.H(p.x, p.z);
    this.pushCircle(p, r, h + 0.15, h + 1.4);
  };
  const painel = bldPanelHtml;
  bldPanelHtml = function(p) {
    return msPainelHtml(p) + painel(p);
  };
}
function msPainelHtml(p) {
  const s = game?.ms;
  if (!s) return "";
  let h = `<h3 style="margin-top:16px">Mesas</h3><p class="note">Comece pela <b>Bancada</b>. Cada mesa fabrica as suas coisas e usa a mochila e os baús a até 10 m. Pode ficar no chão ou dentro de casa.</p>`;
  for (const id of MS_ORDEM) {
    const D = MS_MESAS[id], f = s.falta(id), req = f.startsWith("Precisa");
    h += `<div class="item${req ? " ms-req" : ""}">${msIc(id)}<div><b>${D.n}</b>${s.tem(id) && id !== "bau" ? ' <small class="ms-tenho">já tem</small>' : ""}<small>${D.d}</small>${req ? `<small class="ms-falta">${f}</small>` : ""}<div class="cost">${Object.entries(D.c).map(([k, v]) => `<span class="${p.inv.count(k) >= v ? "" : "no"}">${v} ${msNome(k).toLowerCase()}</span>`).join("")}</div></div><button class="btn sm" data-build="ms:${id}"${f ? " disabled" : ""}>Posicionar</button></div>`;
  }
  return h;
}
/* ---------- corpo (armadura) ---------- */
const MS_COR = { roupa_couro: [9067060, 6175266], armadura_bronze: [13208126, 9069094], armadura_ferro: [12041410, 8094344], armadura_aco: [9411238, 6187125], traje_calor: [13658682, 3813934] };
const MS_ROUPA = {};
function msVeste(p) {
  const c = p.char, id = p.corpo;
  for (const o of c.msRoupa ?? []) o.removeFromParent();
  c.msRoupa = [];
  const cor = MS_COR[id];
  if (!cor) return;
  const R = MS_ROUPA[id] ??= (() => {
    const a = mat(cor[0]), b = mat(cor[1]), metal = id.startsWith("armadura"), f = (...l) => {
      const g = new Group();
      g.add(...l);
      return bake(g);
    };
    return {
      peito: f(box$1(a, 0.56, 0.46, 0.36, 0, 0.32, 0), box$1(b, 0.58, 0.07, 0.38, 0, 0.1, 0), box$1(b, 0.08, 0.4, 0.38, 0, 0.34, 0), box$1(a, 0.54, 0.14, 0.36, 0, -0.06, 0)),
      ombro: f(box$1(a, 0.2, 0.16, 0.22, 0, 0, 0), box$1(b, 0.21, 0.04, 0.23, 0, -0.08, 0)),
      coxa: f(box$1(a, 0.225, 0.28, 0.25, 0, -0.16, 0)),
      canela: f(box$1(b, 0.18, 0.24, 0.2, 0, -0.2, 0)),
      casco: metal ? f(box$1(a, 0.48, 0.18, 0.5, 0, 0.36, -0.01), box$1(b, 0.5, 0.05, 0.52, 0, 0.27, -0.01), box$1(b, 0.07, 0.05, 0.44, 0, 0.46, -0.01)) : null
    };
  })();
  const poe = (pai, m) => {
    if (!pai || !m) return;
    const o = m.clone();
    pai.add(o);
    c.msRoupa.push(o);
  };
  poe(c.spine, R.peito);
  for (const i of [0, 1]) {
    poe(c.sh[i], R.ombro);
    poe(c.hip[i], R.coxa);
    poe(c.kn[i], R.canela);
  }
  poe(c.head, R.casco);
}
/** Veste o item do espaço i; sem i, tira a roupa. */
function msCorpo(g, i) {
  const p = g.player, inv = p.inv;
  if (i == null) {
    if (!p.corpo) return;
    if (inv.add(p.corpo, 1)) return g.hud.toast("Inventário cheio", "b");
    p.corpo = null;
  } else {
    const s = inv.slots[i];
    if (ITEMS[s?.id]?.kind !== "armadura") return;
    const velha = p.corpo;
    p.corpo = s.id;
    inv.slots[i] = velha ? { id: velha, qty: 1 } : null;
    g.hud.toast(`Vestiu: ${msNome(p.corpo)} (−${Math.round(ITEMS[p.corpo].prot * 100)}% de dano)`, "g");
  }
  msVeste(p);
  p.syncHeld();
}
RAMOS.on("dano_jogador", (o, g) => {
  const A = ITEMS[g.player.corpo], c = String(o.causa ?? "");
  if (!A?.prot || !(o.d > 0) || /queda/i.test(c)) return;
  if (/calor/i.test(c)) return A.calor ? 0 : undefined;
  if (/lava|queima/i.test(c)) return A.calor ? o.d * 0.5 : undefined;
  return o.d * (1 - A.prot);
}, 100);
{
  const Pp = Panel.prototype, rn = Pp.render, ck = Pp.click;
  Pp.render = function() {
    rn.call(this);
    if (!this.open || !this.act.ms) return;
    const p = this.p, B = this.body;
    if (this.tab === "inv") {
      const id = p.corpo, h = `<button class="slot${id ? " on" : ""}" data-ms-corpo aria-label="Corpo">${id ? ICON[id] : svg('<path d="M8 5l5 2h6l5-2 4 7-4 3v12H8V15l-4-3z" fill="none" stroke="#a9b3a0" stroke-width="1.6" stroke-dasharray="3 2"/>')}</button><div><b>Corpo</b><small>${id ? `${esc(msNome(id))} · protege ${Math.round(ITEMS[id].prot * 100)}%${ITEMS[id].calor ? " e aguenta calor" : ""}. Toque para tirar.` : "Sem proteção. Selecione uma roupa ou armadura e toque em Vestir."}</small></div>`;
      let e = B.querySelector(".ms-corpo");
      if (!e) B.querySelector(".grid")?.before(e = el("div", "ms-corpo"));
      if (e && e._h !== h) e.innerHTML = e._h = h;
      const s = p.inv.slots[this.sel], a = !s ? "" : ITEMS[s.id].kind === "armadura" ? "Vestir" : s.id === "bau" ? "Colocar" : "", dt = B.querySelector(".detail");
      if (a && dt && !dt.querySelector("[data-ms-item]")) {
        const b = el("button", "btn sm", a);
        b.dataset.msItem = this.sel;
        dt.querySelector("p").after(b, " ");
      }
      if (s && dt && !dt.querySelector("[data-ms-fora]")) {
        const b = el("button", "btn sm ghost", "Jogar fora");
        b.dataset.msFora = this.sel;
        dt.append(" ", b);
      }
    } else if (this.tab === "craft" && !B.querySelector(".ms-nota")) B.append(el("p", "note ms-nota", "O resto se fabrica nas mesas: abra <b>Construir</b> e comece pela Bancada."));
  };
  Pp.click = function(e) {
    const g = this.act.ms;
    if (g) {
      if (e.target.closest("[data-ms-corpo]")) {
        msCorpo(g, null);
        return this.render();
      }
      const f = e.target.closest("[data-ms-fora]");
      if (f) {
        // dois toques, para não perder nada sem querer
        if (!f.dataset.ok) {
          f.dataset.ok = "1";
          f.textContent = "Tocar de novo para jogar fora";
          return;
        }
        const v = this.p.inv.slots[+f.dataset.msFora];
        this.p.inv.slots[+f.dataset.msFora] = null;
        this.p.syncHeld();
        this.sel = -1;
        if (v) g.hud.toast(`Jogou fora: ${v.qty > 1 ? v.qty + " " : ""}${msNome(v.id)}`);
        return this.render();
      }
      const b = e.target.closest("[data-ms-item]");
      if (b) {
        g.useSlot(+b.dataset.msItem);
        this.sel = -1;
        return this.render();
      }
    }
    return ck.call(this, e);
  };
}
/* ---------- armas ---------- */
/* mun munições aceitas (a primeira é a comum), vel m/s, cd espera, tipo animação, dano só para mostrar na mesa */
const MS_ARMAS = {
  zarabatana: { mun: ["dardo", "dardo_sono"], vel: 30, cd: 1, tipo: "zarabatana", som: "blow", en: 0.5 },
  arco: { mun: ["flecha", "flecha_sono"], cd: 0.45, tipo: "arco_solta", som: "bow", en: 2 },
  besta: { mun: ["flecha", "flecha_sono"], vel: 64, cd: 1.5, tipo: "besta", som: "bow", en: 1, mira: true, forca: 1.65, dano: 53 },
  espingarda: { mun: ["cartucho", "cartucho_sono"], vel: 85, cd: 1.3, tipo: "espingarda", som: "tiro", en: 2, mira: true, sai: "chumbo", dano: 80 },
  rifle: { mun: ["cartucho"], vel: 170, cd: 1.1, tipo: "rifle", som: "tiro", en: 2, mira: true, sai: "bala", dano: 95 }
};
/* dano fixo, sono que põe, g gravidade, volta chance de recolher do chão, cai distância (m) em que o dano começa a cair */
const MS_PROJ = {
  dardo_sono: { dano: 0, sono: 20, g: 4, volta: 0.5 },
  flecha_sono: { dano: 8, sono: 35, g: 7, volta: 0.85 },
  cartucho_sono: { dano: 12, sono: 90, g: 1.5, volta: 0 },
  chumbo: { dano: 80, cai: 8, min: 20, g: 1.5, volta: 0 },
  bala: { dano: 95, g: 1, volta: 0 }
};
for (const [id, cd, reach, kb] of [["espada_bronze", 0.6, 2.6, 1.1], ["espada_aco", 0.58, 2.7, 1.3], ["picareta_bronze", 0.72, 2.3, 1], ["picareta_ferro", 0.7, 2.3, 1.1], ["picareta_aco", 0.68, 2.3, 1.2], ["picareta_titanio", 0.6, 2.3, 1.2], ["machado_ferro", 0.65, 2.4, 1.3]]) WEAP[id] = { dmg: ITEMS[id].dmg, cd, reach, kb, style: "slash" };
for (const id of ["besta", "espingarda", "rifle"]) WEAP[id] = { dmg: ITEMS[id].dmg, cd: 0.8, reach: 2, kb: 1, style: "punch", ranged: true };
/* quanto do tempo de coleta normal cada ferramenta gasta */
const MS_RAPIDO = { machado_ferro: 0.5, picareta_bronze: 0.85, picareta_ferro: 0.7, picareta_aco: 0.58, picareta_titanio: 0.42 };
/** Ferramenta de metal conta como a de pedra para o jogo base. */
const msFerr = (id) => id === "machado_ferro" ? "machado" : id && id.startsWith("picareta_") ? "picareta" : id;
const msOpcoes = (w) => MS_ARMAS[w]?.mun ?? [];
/** Munição da arma: a escolhida; sem escolha, a primeira que houver na mochila. */
function msMunDe(p, w) {
  const op = msOpcoes(w), e = p.municao?.[w];
  return op.includes(e) ? e : op.find((id) => p.inv.count(id) > 0) ?? op[0];
}
const msMun = (C2, base) => msOpcoes(C2.p.heldItem).includes(base) ? msMunDe(C2.p, C2.p.heldItem) : base;
const msAnim = (tipo, dur, alvo) => RAMOS.emit("anim", { quem: "jogador", tipo, dur, alvo });
const MS_GOLPE = { espada_bronze: "espada", espada_aco: "espada", machado: "machado", machado_ferro: "machado", picareta: "picareta", picareta_bronze: "picareta", picareta_ferro: "picareta", picareta_aco: "picareta", picareta_titanio: "picareta", faca: "faca", lanca: "lanca", porrete: "porrete", tocha: "porrete" };
{
  const Cp = Combat.prototype, input = Cp.input, shoot = Cp.shoot, land = Cp.land, model = Cp.model, attack = Cp.attack, ui = Cp.ui, throwS = Cp.throwSpear, onCraft = Cp.onCraft, sfx = Sfx.play;
  Sfx.play = function(k) {
    if (k !== "tiro") return sfx.call(this, k);
    this.noise(0.35, 0.4, 500, 0.4, "lowpass");
    return this.tone(120, 35, 0.22, "square", 0.16);
  };
  Cp.noAmmo = function(id) {
    if (this.fullT > 0) return;
    this.fullT = 1.5;
    const k = msMun(this, id), outra = msOpcoes(this.p.heldItem).find((o) => o !== k && this.p.inv.count(o) > 0);
    this.g.hud.toast(`Sem ${msNome(k).toLowerCase()}. ` + (outra ? `Você tem ${msNome(outra).toLowerCase()}: ${MB_TOUCH ? "toque na munição para trocar" : "T troca"}` : `Faça na ${k.startsWith("cartucho") ? "mesa de armas de fogo" : "mesa do flecheiro"}`), "b");
  };
  Cp.input = function(inp, dt) {
    const g = this.g, p = this.p, W = MS_ARMAS[p.heldItem], m = MEC.sys?.mount;
    if (!W?.mira || g.dead || g.uiOpen || !p.stats.alive || g.ghost || g.build?.ghost || m && (m.rodeo || m.bare)) {
      if (this.msMira) this.aiming = this.msMira = false;
      const puxava = this.drawing;
      input.call(this, inp, dt);
      if (this.drawing && !puxava) msAnim("arco_puxa", 0.8);
      return;
    }
    this.drawing = this.blocking = false;
    this.draw = this.aimT = 0;
    this.aiming = this.msMira = this.rmb && inp.enabled;
    if (this.aiming) this.faceFwd();
    this.tip("arma_" + p.heldItem, `${msNome(p.heldItem)}: ${MB_TOUCH ? "Atacar atira, Defender mira" : "clique atira, botão direito mira"}.`);
    if (this.cd > 0 || !(inp.clicks > 0 || this.lmb && inp.enabled && inp.locked)) return;
    if (p.inv.count(msMunDe(p, p.heldItem)) > 0) this.shoot(W.mun[0], W.forca ?? 1);
    else if (inp.clicks > 0) this.noAmmo(W.mun[0]);
  };
  Cp.shoot = function(kind, power) {
    const p = this.p, id = p.heldItem, W = MS_ARMAS[id];
    if (!W) return shoot.call(this, kind, power);
    kind = msMun(this, kind);
    if (!p.inv.remove(kind, 1)) return;
    this.faceFwd();
    const { start, dir } = this.aimDir(), sai = W.sai && kind === "cartucho" ? W.sai : kind;
    if (W.som === "tiro" && !this.aiming) dir.add(this.v1.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.02)).normalize();
    this.spawn(sai, start, dir.multiplyScalar(W.vel ?? 16 + 36 * power), { power, de: start.clone() });
    const G2 = MS_PROJ[sai]?.g;
    if (G2 != null) this.proj.at(-1).grav = G2;
    this.cd = W.cd;
    this.swing = { style: id === "arco" ? "release" : "blow", t: 0, dur: 0.4, hitAt: 9, done: true, id };
    Sfx.play(W.som);
    this.wear(1);
    p.stats.energia = Math.max(0, p.stats.energia - W.en);
    if (W.som === "tiro") {
      // o estouro assusta quem está em volta
      for (const a of this.g.world.animals) if (a.hp > 0 && !a.pet && Math.abs(a.x - p.x) < 40 && Math.abs(a.z - p.z) < 40) a.alertT = Math.max(a.alertT, 8);
    }
    msAnim(W.tipo, Math.min(1, W.cd));
  };
  const geo = {};
  Cp.model = function(kind) {
    if (!MS_PROJ[kind]) return model.call(this, kind);
    const g = new Group();
    if (!geo[kind]) {
      const t = new Group(), roxo = mat(9071824), metal = mat(12095534), b = (m, x, y, z, a, c, d) => t.add(box$1(m, x, y, z, a, c, d, false));
      if (kind === "chumbo") for (let i = 0; i < 7; i++) b(mat(3355443), 0.03, 0.03, 0.05, Math.cos(i * 2.4) * 0.03 * i, Math.sin(i * 2.4) * 0.03 * i, i * 0.03);
      else if (kind === "bala") b(metal, 0.025, 0.025, 0.4, 0, 0, 0);
      else if (kind === "cartucho_sono") b(roxo, 0.05, 0.05, 0.16, 0, 0, 0), b(metal, 0.02, 0.02, 0.12, 0, 0, 0.12);
      else {
        const f = kind === "flecha_sono", L = f ? 0.7 : 0.32;
        b(mat(13217930), f ? 0.025 : 0.018, f ? 0.025 : 0.018, L, 0, 0, -L * 0.28);
        b(roxo, 0.045, 0.045, 0.1, 0, 0, L * 0.25);
        b(roxo, 0.07, f ? 5e-3 : 0.05, 0.1, 0, 0, -L * 0.72);
      }
      geo[kind] = bake(t).children[0];
    }
    g.add(geo[kind].clone());
    return g;
  };
  Cp.land = function(pr, end) {
    const M2 = MS_PROJ[pr.kind];
    if (!M2) return land.call(this, pr, end);
    const g = this.g, a = end.a;
    if (a) {
      this.group.remove(pr.m);
      let d = M2.dano;
      if (M2.cai) d = Math.max(M2.min, Math.round(d * Math.min(1, M2.cai / Math.max(1, pr.p.distanceTo(pr.data.de)))));
      if (d > 0) {
        // munição de sono tem dano fixo: sem o bônus de ataque furtivo
        if (M2.sono) a.alertT = Math.max(a.alertT, 0.01);
        this.damageAnimal(a, d, { kb: M2.sono ? 0.2 : 1.6, weapon: M2.sono || pr.kind === "bala" ? "flecha" : "chumbo" });
      } else {
        this.hitMark(false);
        Sfx.play("hit");
      }
      if (M2.sono && a.hp > 0) {
        this.lastHit = a;
        this.lastHitT = 6;
        RAMOS.emit("sono", a, M2.sono, pr.kind, g);
      }
      return;
    }
    if (end.lost || Math.random() >= M2.volta) {
      this.group.remove(pr.m);
      if (!end.lost) Sfx.play("thunk");
      return;
    }
    return land.call(this, pr, end);
  };
  Cp.attack = function(a) {
    const r = attack.call(this, a), t = MS_GOLPE[this.p.heldItem];
    if (r && t) msAnim(t, this.swing?.dur ?? 0.4, a ?? undefined);
    return r;
  };
  Cp.throwSpear = function(pw) {
    const n = this.proj.length;
    throwS.call(this, pw);
    if (this.proj.length > n) msAnim("arremesso", 0.45);
  };
  Cp.ui = function(dt) {
    ui.call(this, dt);
    const W = MS_ARMAS[this.p.heldItem];
    if (!W?.mira) {
      this.msFov = 0;
      return;
    }
    this.showCross = true;
    this.g.hud.setCross(true);
    this.ch.style.opacity = "0";
    if (this.aiming && W.tipo === "rifle") {
      const cam = this.g.gfx.camera;
      cam.fov = this.msFov = lerp(this.msFov || cam.fov, 28, 1 - Math.exp(-10 * dt));
      cam.updateProjectionMatrix();
    } else this.msFov = 0;
  };
  Cp.onCraft = function(id) {
    if (id !== "arco") onCraft.call(this, id);
  };
}
/* ---------- ganchos no jogo ---------- */
{
  const Gp = Game.prototype, sg = Gp.startGhost, ug = Gp.updateGhost, pg = Gp.placeGhost, pf = Gp.promptFor, act = Gp.act, hurt = Gp.hurt, us = Gp.useSlot, cr = Gp.craft, ck = Gp.cook, rs = Gp.respawn, sl = Gp.sleep;
  Gp.startGhost = function(k) {
    return k.startsWith("ms:") ? this.ms.comeca(k.slice(3)) : sg.call(this, k);
  };
  Gp.updateGhost = function() {
    return this.ghost?.ms ? this.ms.mira() : ug.call(this);
  };
  Gp.placeGhost = function() {
    return this.ghost?.ms ? this.ms.coloca() : pg.call(this);
  };
  Gp.promptFor = function(t) {
    const gh = this.ghost, p = this.player;
    if (gh?.ms && !this.build?.ghost) {
      const n = esc(MS_MESAS[gh.ms].n);
      return gh.why ? `<span class="bad">${n}: ${esc(gh.why)}</span> · R gira · Esc cancela` : `<kbd>E</kbd>Colocar ${n.toLowerCase()} · R gira · Esc cancela`;
    }
    if (!gh && !this.build?.ghost && t && (t.kind === "fire" || t.kind === "pb" && t.b.kind === "fogueira" && !t.b.working) && p.inv.slots.find((s) => s && ITEMS[s.id].cook)?.id === "latex") return "<kbd>E</kbd>Ferver látex na fogueira";
    return pf.call(this, t);
  };
  Gp.act = function() {
    const p = this.player, t = this.target, livre = !this.ghost && !this.build?.ghost && p.action <= 0.05 && p.stats.alive, sede = p.stats.sede;
    act.call(this);
    if (!livre || !t || p.action <= 0.05) return;
    const f = msFerr(p.heldItem);
    // 0.42 = tempo do jogo base; outro valor quer dizer que outro ramo já cuidou desta coleta
    if (t.kind === "node" && p.action === 0.42 && (t.n.type === "tree" && f === "machado" || t.n.type === "rock" && f === "picareta")) {
      p.action *= MS_RAPIDO[p.heldItem] ?? 1;
      msAnim(f, p.action, t.n);
    } else if (t.kind === "water" && p.stats.sede > sede) msAnim("beber", 0.6);
    else if (t.kind === "pb" && t.b.working) msAnim("martelar", 0.55);
  };
  Gp.hurt = function(d, cause, src) {
    if (!this.player.stats.alive || this.dead) return;
    const o = { d, causa: cause, src };
    d = RAMOS.pede("dano_jogador", o, this) ?? o.d;
    if (!(d > 0)) return;
    return hurt.call(this, d, cause, src);
  };
  Gp.useSlot = function(i) {
    const p = this.player, s = p.inv.slots[i], d = s && ITEMS[s.id];
    if (!d || !this.ms) return us.call(this, i);
    if (d.kind === "armadura") return msCorpo(this, i);
    if (s.id === "bau") return this.ms.comeca("bau");
    const w = Object.keys(MS_ARMAS).filter((k) => MS_ARMAS[k].mun.includes(s.id));
    if (w.length) {
      for (const k of w) p.municao[k] = s.id;
      return this.hud.toast("Munição escolhida: " + d.name);
    }
    const n = p.inv.count(d.id);
    us.call(this, i);
    if (d.food && p.inv.count(d.id) < n) msAnim("comer", 0.8);
  };
  Gp.craft = function(i) {
    const r = RECIPES[i], inv = this.player.inv, n = r ? inv.count(r.out) : 0;
    cr.call(this, i);
    if (!r || inv.count(r.out) <= n) return;
    RAMOS.emit("fabricou", r.out, r.qty, this);
    msAnim("fabricar", r.time);
  };
  Gp.cook = function() {
    const p = this.player, i = p.inv.slots.findIndex((s) => s && ITEMS[s.id].cook);
    if (i < 0 || p.inv.slots[i].id !== "latex") return ck.call(this);
    if (p.inv.room("borracha") < 1) return this.hud.toast("Inventário cheio", "b");
    p.inv.remove("latex", 1);
    p.inv.add("borracha", 1);
    p.action = 1;
    p.actionKind = "build";
    p.syncHeld();
    this.hud.toast("Ferveu o látex: Borracha", "g");
    RAMOS.emit("fabricou", "borracha", 1, this);
  };
  Gp.respawn = function() {
    this.player.corpo = null;
    msVeste(this.player);
    return rs.call(this);
  };
  Gp.sleep = function() {
    const parte = (6 / 24 - this.t + 1) % 1;
    // as mesas trabalham durante a noite
    if (this.ms) for (const m of this.ms.lista) this.ms.trabalha(m, parte * DAY_LEN);
    sl.call(this);
  };
  /* textos antigos que mandavam fabricar na mão */
  const to = Hud.prototype.toast;
  Hud.prototype.toast = function(t, k) {
    if (typeof t === "string" && t.includes("(C)")) t = /emplastro/i.test(t) ? t.replace("(C)", "(pilão do pajé)") : /isca/i.test(t) ? t.replace("(C)", "(bancada)") : /cabresto|sela/i.test(t) ? t.replace(" (C)", " na selaria") : t;
    return to.call(this, t, k);
  };
}
RAMOS.on("init", (g) => {
  g.ms = new MsSys(g, g.ramosSave?.mesas);
  g.panel.act.ms = g;
  const hot = g.hud.onHotbar;
  g.hud.onHotbar = (i) => {
    if (i === g.player.hotbar && msOpcoes(g.player.heldItem).length > 1) g.ms.trocaMunicao();
    else hot(i);
  };
  g.player.syncHeld();
});
RAMOS.on("antes", (dt, g) => g.ms?.antes(dt));
RAMOS.on("tick", (dt, g) => g.ms?.tick(dt));
RAMOS.on("salva", (o, g) => {
  const d = g.ms ? g.ms.salva() : g.ramosSave?.mesas;
  if (d) o.mesas = d;
});
RAMOS.on("alvos", (consider, g) => {
  if (!g.ms) return;
  const p = g.player;
  for (const m of g.ms.lista) if (Math.abs(m.x - p.x) < 5 && Math.abs(m.z - p.z) < 5 && Math.abs(m.y - p.y) < 1.6) {
    // distância até a borda da mesa, não até o centro
    const q = bldClosest(m.col, p.x, p.z);
    consider({ kind: "piece", pc: m.pc }, m.x, m.z, Math.hypot(m.x - p.x, m.z - p.z) - q[2], 1.5);
  }
});
RAMOS.on("bau_perto", (x, z, r, g) => g.ms?.lista.filter((m) => m.inv && Math.hypot(m.x - x, m.z - z) <= r).map((m) => m.inv));
/* ==== fim [mesas] ==== */
