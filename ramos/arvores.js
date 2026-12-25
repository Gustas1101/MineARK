/* ==== [arvores] ==== */
/* Árvores que se cortam de verdade: 6 batidas, tomba, fica o toco, solta 2 mudas e NÃO volta sozinha.
 * Mudas que se plantam e crescem em um dia de jogo (24 min). Volta de pedras e minérios.
 * Estado de uma árvore com amt < 1:  n.toco = 1 (só o toco)  |  n.arT = quando foi plantada (crescendo)  |  nenhum dos dois (o chão está limpo). */
const AR_CRESCE = DAY_LEN;
/** até aqui (fração do crescimento) aparece a mudinha; depois, a árvore de verdade em miniatura */
const AR_BROTO = 0.22;
const AR_SOLIDA = 0.4;
const AR_EST = ["tropical", "emergente", "palmeira", "araucaria"];
const AR_LARG = { tropical: 0.8, emergente: 1.4, palmeira: 0.45, araucaria: 0.6 };
RES_INFO.tree.regen = RES_INFO.rock.regen = DAY_LEN;
for (const [st, nome, cor, desc] of [
  ["tropical", "Muda de árvore", "#5fa845", "Árvore comum da mata."],
  ["emergente", "Muda de árvore gigante", "#3f8a3a", "Vira uma árvore de até 20 m. Deixe espaço em volta."],
  ["palmeira", "Muda de palmeira", "#7cbf4a", "Cresce até na areia."],
  ["araucaria", "Muda de araucária", "#3c7a4a", "O pinheiro da serra."]
]) {
  const id = "muda_" + st;
  ITEMS[id] ??= { id, name: nome, stack: 50, color: cor, kind: "recurso", value: 2, desc: desc + " Com ela na mão, E no chão planta. Cresce em um dia de jogo (24 min)." };
  ICON[id] ??= ICON.muda_tropical;
}
const AR = {
  g: null,
  /** árvores do mapa que mudaram: id -> 1 toco, 2 tirada, ou a hora em que o lenhador da vila replantou */
  cort: /* @__PURE__ */ new Map(),
  /** árvores plantadas pelo jogador */
  plant: /* @__PURE__ */ new Set(),
  cresc: /* @__PURE__ */ new Set(),
  /** cortadas pela metade: fecham o corte depois de um dia */
  ferida: /* @__PURE__ */ new Set(),
  cel: /* @__PURE__ */ new Map(),
  vila: false,
  id: 1 << 22
};
const arAgora = (g = AR.g) => (g.day + g.t) * DAY_LEN;
const arChao = (g, x, z) => g.world.hf.ilha ? g.world.hf.surf(x, z) : g.world.hf.H(x, z);

/* ---------- construção por cima ---------- */
/** Tem peça, mesa, fogueira ou cabana neste ponto? Conta o que está até `alto` metros acima do chão y. */
function arOcupado(g, x, z, r, y, alto = 3) {
  const w = g.world, bs = g.build?.bs ?? w.bs;
  if (w.pbs.some((b) => Math.hypot(b.x - x, b.z - z) < PB[b.kind].r + r)) return true;
  if (AR.g !== g || !AR.pronto) {
    // durante a abertura as mesas ainda não estão no lugar: vale a lista de áreas limpas
    if (IL.mundo?.g === g && IL.mundo.limpo(x, z, r - 0.5)) return true;
  }
  let hit = false;
  bs?.queryCols(x - r, x + r, z - r, z + r, (c) => {
    if (hit) return;
    const q = bldClosest(c, x, z);
    if (q[2] < r && bldBot(c, q[0], q[1]) < y + alto && bldTop(c, q[0], q[1]) > y - 0.6) hit = true;
  });
  return hit;
}

/* ---------- estado das árvores do mapa ---------- */
function arMarca(n, v) {
  if (!n.pl) AR.cort.set(n.id, v);
  else if (v === 2) {
    AR.plant.delete(n);
    AR.g.world.spatial.remove(n.col);
  }
}
/** Árvore do mapa entrando na partida (pedaço da ilha criado, ou mapa antigo aberto). m = marca antiga do ramo ilha. */
function arEntra(n, m) {
  let v = AR.cort.get(n.id);
  if (n.type !== "tree") return void (v === 2 && arFora(n));
  // salvamento de antes desta versão: a cortada volta inteira, menos onde já se construiu
  if (v === void 0 && m && m[0] < 1) {
    n.amt = n.max;
    n.regenT = 0;
    if (AR.g && arOcupado(AR.g, n.x, n.z, n.r + 0.5, n.y)) AR.cort.set(n.id, v = 2);
  }
  if (v === void 0) {
    if (n.amt < n.max) AR.ferida.add(n);
    return;
  }
  if (v > 2 && arAgora() - v >= AR_CRESCE) return void AR.cort.delete(n.id);
  n.amt = 0;
  n.regenT = 0;
  if (v === 1) n.toco = 1;
  else if (v > 2) arCresce(n, v);
  if (v !== 2) arPoe(n);
}
/** Planta rasteira que ficou debaixo de uma construção: some de vez. Sem quantidade máxima, nada a faz rebrotar. */
const AR_MATO = /* @__PURE__ */ new Set(["bush", "folhagem", "cipo_sono", "castanha", "clay"]);
function arFora(n) {
  n.amt = n.max = n.regenT = n.s = 0;
  const V = AR.g.veg, c = n.c ?? V.chunkAt(n.x, n.z);
  for (const q of V.slots.get(n) ?? []) {
    const im = c.meshes.get(q.key);
    if (!im) continue;
    im.setMatrixAt(q.i, AR_V.m.makeScale(0, 0, 0).setPosition(n.x, n.y - 5, n.z));
    im.instanceMatrix.needsUpdate = true;
  }
}
/** Tira o capim desenhado em volta de (x, z), onde sai(x, z, y) disser. Os pedaços novos da ilha já nascem sem ele. */
function arCapim(g, x, z, r, sai = (X, Z, Y) => arOcupado(g, X, Z, 0.35, Y)) {
  for (const c of g.veg?.chunks.values() ?? []) {
    if (Math.abs(c.cx - x) > 34 + r || Math.abs(c.cz - z) > 34 + r) continue;
    for (const [k, im] of c.meshes) {
      if (!k.startsWith("g_") && k !== "log") continue;
      const a = im.instanceMatrix.array;
      let mexeu = false;
      for (let i = 0; i < im.count * 16; i += 16) {
        if (!a[i + 5] || Math.abs(a[i + 12] - x) > r || Math.abs(a[i + 14] - z) > r || !sai(a[i + 12], a[i + 14], a[i + 13])) continue;
        a.fill(0, i, i + 12);
        mexeu = true;
      }
      if (mexeu) im.instanceMatrix.needsUpdate = true;
    }
  }
}
/** Árvore saindo (pedaço da ilha recolhido). O que mudou nela continua em AR.cort. */
function arSai(n) {
  AR.ferida.delete(n);
  AR.cresc.delete(n);
  arTira(n);
}
function arCresce(n, t0) {
  n.arT = t0;
  n.arH ??= n.h;
  n.arR ??= n.r;
  n.amt = 0;
  AR.cresc.add(n);
  arTam(n);
}
const arIdade = (n) => clamp((arAgora() - n.arT) / AR_CRESCE, 0, 1);
/** tamanho (0 a 1) da árvore em miniatura */
const arK = (n, q) => lerp$1(1.9 / (n.arH ?? n.h), 1, clamp((q - AR_BROTO) / (1 - AR_BROTO), 0, 1));
/** Acerta altura e largura com a idade; devolve true quando ficou adulta. */
function arTam(n) {
  const q = arIdade(n), k = q < AR_BROTO ? 0.15 : arK(n, q);
  n.h = n.arH * k;
  n.r = n.arR * Math.max(0.35, k);
  if (n.col) n.col.r = n.r;
  if (q < 1) return false;
  n.amt = n.max;
  n.arT = void 0;
  n.regenT = 0;
  AR.cresc.delete(n);
  if (!n.pl) {
    AR.cort.delete(n.id);
    arTira(n);
    AR.g.world.changed.add(n);
  } else arSuja(n);
  return true;
}

/* ---------- cortar ---------- */
function arDerruba(w, n) {
  const g = AR.g;
  n.regenT = 0;
  AR.ferida.delete(n);
  if (!g || g.world !== w) return;
  arTombo(g, n);
  if (AR.vila) {
    // o lenhador da vila replanta no lugar
    const t = arAgora();
    arMarca(n, Math.max(3, t));
    arCresce(n, t);
    arPoe(n);
    return;
  }
  n.toco = 1;
  arMarca(n, 1);
  arPoe(n);
  arSuja(n);
  arDaMuda(g, n, 2);
  g.tip("ar_muda", "A árvore soltou 2 mudas. Com a muda na mão, E no chão planta: ela cresce em um dia (24 min). Mais uma batida tira o toco.");
}
function arDaMuda(g, n, q) {
  const id = "muda_" + n.style, sobra = g.player.inv.add(id, q);
  if (sobra < q) g.hud.float(g.gfx.camera, n.x, n.y + 2.9, n.z, `+${q - sobra} ${ITEMS[id].name}`, ITEMS[id].color);
  if (sobra) g.hud.toast(`Inventário cheio: ${sobra > 1 ? sobra + " mudas ficaram" : "1 muda ficou"} para trás`, "b");
  g.player.syncHeld();
}
/** Tira o toco ou a muda do chão. */
function arLimpa(n) {
  const natural = !n.pl;
  n.toco = 0;
  n.arT = void 0;
  AR.cresc.delete(n);
  if (natural && n.arH) n.h = n.arH, n.r = n.arR;
  arTira(n);
  arMarca(n, 2);
  if (AR.alvo) AR.alvo.vez = 99;
}
{
  const P = World.prototype, h0 = P.harvest, cd = P.clearDeco, tt = P.tallTreesNear;
  P.harvest = function(n, k) {
    const vivo = n.amt >= 1, q = h0.call(this, n, k);
    if (n.type === "bush" || n.type === "clay") return q;
    if (n.amt >= 1) {
      n.regenT = RES_INFO[n.type].regen;
      if (n.type === "tree") AR.ferida.add(n);
    } else if (n.type === "tree" && vivo) arDerruba(this, n);
    return q;
  };
  /** Construir em cima limpa árvores de paisagem, tocos, mudas e plantas rasteiras. */
  P.clearDeco = function(x, z, r) {
    const fora = cd.call(this, x, z, r), L = [];
    if (AR.g?.world !== this) return fora;
    for (const n of fora) AR.ferida.delete(n), arMarca(n, 2);
    arCapim(AR.g, x, z, r + 1.2);
    this.spatial.query(x, z, r + 2, (c) => {
      const n = c.ref;
      if (c.kind === "node" && AR_MATO.has(n.type) && n.max && !n.cav && !c.cav && arOcupado(AR.g, n.x, n.z, n.r * 0.6, n.y)) AR.cort.set(n.id, 2), arFora(n);
      else if (c.kind === "node" && n.type === "tree" && (n.toco || n.arT !== void 0) && Math.hypot(c.x - x, c.z - z) < c.r + r + 0.5) L.push(n);
    });
    for (const n of L) {
      if (n.arT !== void 0) arDaMuda(AR.g, n, 1);
      arLimpa(n);
    }
    return fora;
  };
  P.tallTreesNear = function(x, z, r) {
    return tt.call(this, x, z, r).filter((n) => n.amt >= 1);
  };
  /* Volta dos recursos (a cada ~1 s). Árvore cortada não volta. O tempo segue o relógio do jogo: dormir também conta. */
  P.regen = function(dt) {
    const g = AR.g?.world === this ? AR.g : null, t = g ? arAgora(g) : 0, d = g ? Math.max(dt, Math.min(DAY_LEN * 3, t - (AR.tR ?? t))) : dt, p = g?.player;
    AR.tR = t;
    const volta = (n) => {
      n.regenT -= d;
      if (n.regenT > 0) return;
      // minério não brota em cima de gente nem dentro de construção: espera mais um pouco
      if (n.amt < 1 && g && (Math.hypot(n.x - p.x, n.z - p.z) < n.r + 1 || arOcupado(g, n.x, n.z, n.r, n.y))) {
        n.regenT = 8;
        return;
      }
      n.amt = n.max;
      n.regenT = 0;
      this.changed.add(n);
      return true;
    };
    for (const n of this.nodes) {
      if (n.amt >= n.max || n.type === "tree") continue;
      if (n.type === "bush" || n.type === "clay") {
        const b = Math.ceil(n.amt);
        n.amt = Math.min(n.max, n.amt + d * n.max / RES_INFO[n.type].regen);
        if (Math.ceil(n.amt) !== b) this.changed.add(n);
      } else volta(n);
    }
    for (const n of AR.ferida) if (n.amt < 1 || volta(n)) AR.ferida.delete(n);
    for (const n of AR.cresc) {
      // bicho domado que faz planta crescer desconta daqui
      if (n.regenT < 0) {
        n.arT += n.regenT;
        if (!n.pl) AR.cort.set(n.id, Math.max(3, n.arT));
        n.regenT = 0;
      }
      arTam(n);
    }
  };
  /* dormir pula horas: conta para os recursos já, antes de o jogo salvar */
  const nd = Game.prototype.newDay;
  Game.prototype.newDay = function() {
    nd.call(this);
    if (AR.g === this) this.world.regen(0);
  };
  const gj = gatherJob;
  gatherJob = function(...a) {
    AR.vila = true;
    try {
      return gj(...a);
    } finally {
      AR.vila = false;
    }
  };
  /* cortada: o modelo da árvore some inteiro; o toco é desenhado à parte */
  const tm = ilVeg0.prototype.treeMats;
  ilVeg0.prototype.treeMats = function(n) {
    const r = tm.call(this, n);
    if (n.amt < 1) r.trunk.makeScale(0, 0, 0).setPosition(n.x, n.y - 5, n.z), r.crown.copy(r.trunk);
    return r;
  };
}

/* ---------- desenho: tocos, mudas e árvores plantadas, por quadrado de 64 m ---------- */
const AR_V = { m: new Matrix4(), q: new Quaternion(), p: new Vector3(), s: new Vector3(), up: new Vector3(0, 1, 0), geo: {} };
const arEstilo = (st) => st === "araucaria" ? "tropical" : st;
function arPoe(n) {
  const ix = Math.floor(n.x / 64), iz = Math.floor(n.z / 64), k = ix + "," + iz;
  let c = AR.cel.get(k);
  if (!c) {
    c = { k, cx: ix * 64 + 32, cz: iz * 64 + 32, l: /* @__PURE__ */ new Set(), g: new Group(), im: /* @__PURE__ */ new Map(), t: 0 };
    AR.raiz.add(c.g);
    AR.cel.set(k, c);
  }
  c.l.add(n);
  n.cel = c;
  c.sujo = true;
}
const arSuja = (n) => n.cel && (n.cel.sujo = true);
function arTira(n) {
  if (!n.cel) return;
  n.cel.l.delete(n);
  n.cel.sujo = true;
  n.cel = null;
}
/** Peças de uma árvore: chama poe(modelo, matriz, cor). */
function arPecas(n, poe) {
  const V = AR_V, st = n.style, w = st === "emergente" ? 1 : Math.min(1.25, n.s), H = n.arH ?? n.h;
  V.q.setFromAxisAngle(V.up, n.ry);
  if (n.toco) {
    const L = AR_LARG[st] * w * 1.04;
    return poe("s_" + arEstilo(st), V.m.compose(V.p.set(n.x, n.y - 0.02, n.z), V.q, V.s.set(L, clamp(L * 1.1, 0.7, 1.3), L)));
  }
  const q = n.arT === void 0 ? 1 : arIdade(n);
  if (q < AR_BROTO) return poe("m_" + arEstilo(st), V.m.compose(V.p.set(n.x, n.y, n.z), V.q, V.s.setScalar(lerp$1(0.9, 2.1, q / AR_BROTO))));
  const k = arK(n, q), cs = (st === "emergente" ? 0.9 + n.s * 0.15 : 0.75 + n.s * 0.3) * k;
  poe("t_" + st, V.m.compose(V.p.set(n.x, n.y, n.z), V.q, V.s.set(w * k, H * k, w * k)));
  poe("c_" + st + (AR.g.Q.dry ? 0 : n.id % 2), V.m.compose(V.p.set(n.x, n.y + (H - (st === "palmeira" ? 0.6 : 1)) * k, n.z), V.q, V.s.setScalar(cs)), n.cor ??= arCor(n));
}
function arCor(n) {
  const r = makeRng(n.id * 13 + 3), k = 0.85 + r() * 0.25;
  return new Color(k * (0.92 + r() * 0.16), k, k * (0.85 + r() * 0.2));
}
function arModelo(k) {
  if (k[1] === "_" && (k[0] === "s" || k[0] === "m")) {
    const geo = AR_V.geo[k] ??= k[0] === "s" ? plToco(k.slice(2)) : plMuda(k.slice(2));
    return { geo, mat: plMat() };
  }
  return AR.g.veg.kinds.get(k);
}
function arMonta(c) {
  const L = /* @__PURE__ */ new Map(), Q = AR.g.Q;
  c.sujo = false;
  c.t = 0;
  c.cresce = false;
  for (const n of c.l) {
    if (n.arT !== void 0) c.cresce = true;
    arPecas(n, (k, m, cor) => {
      let l = L.get(k);
      if (!l) L.set(k, l = []);
      l.push(m.clone(), cor);
    });
  }
  for (const [k, im] of c.im) if (!L.has(k)) im.visible = false, im.count = 0;
  const branco = AR_V.branco ??= new Color(1, 1, 1);
  for (const [k, l] of L) {
    const N = l.length / 2;
    let im = c.im.get(k);
    if (!im || im.instanceMatrix.count < N) {
      if (im) c.g.remove(im), im.dispose();
      const d = arModelo(k);
      im = new InstancedMesh(d.geo, d.mat, Math.max(4, Math.ceil(N * 1.5)));
      im.receiveShadow = true;
      // toco e mudinha não fazem sombra: não se nota e dobraria os triângulos
      im.castShadow = !!Q.shadows && k[0] !== "s" && k[0] !== "m";
      im.matrixAutoUpdate = false;
      c.im.set(k, im);
      c.g.add(im);
    }
    for (let i = 0; i < N; i++) {
      im.setMatrixAt(i, l[i * 2]);
      im.setColorAt(i, l[i * 2 + 1] ?? branco);
    }
    im.count = N;
    im.visible = true;
    im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }
  arLonge(c, true);
}
/** De longe a copa usa o modelo simples do coordenador. */
function arLonge(c, forca) {
  const l = c.d > 88;
  if (!forca && l === c.longe) return;
  c.longe = l;
  for (const [k, im] of c.im) if (CO_GEO[k]) im.geometry = l ? CO_GEO[k] : AR.g.veg.kinds.get(k).geo;
}
function arDesenha(g, dt) {
  const p = g.player, far = g.Q.viewDist + 45, fora = !IL.dentro || IL.jogo !== g;
  let uma = false;
  for (const c of AR.cel.values()) {
    c.t += dt;
    c.d = Math.hypot(c.cx - p.x, c.cz - p.z);
    const ve = fora && c.d < far;
    if (c.g.visible !== ve) c.g.visible = ve;
    if (!c.l.size) {
      AR.raiz.remove(c.g);
      for (const im of c.im.values()) im.dispose();
      AR.cel.delete(c.k);
      continue;
    }
    // mudança do jogador aparece na hora; crescimento, um quadrado por quadro a cada 4 s
    if (ve && (c.sujo || c.cresce && c.t > 4 && !uma)) {
      if (!c.sujo) uma = true;
      arMonta(c);
    }
    if (ve) arLonge(c);
  }
}

/* ---------- a árvore tombando ---------- */
function arTombo(g, n) {
  const p = g.player;
  if (Math.hypot(n.x - p.x, n.z - p.z) > 70 || !g.veg?.kinds) return;
  const T = AR.tombo ??= [], ant = T.find((q) => q.t < 0) ?? (T.length < 3 ? null : T.reduce((a, b) => a.t > b.t ? a : b));
  const o = ant ?? { g: new Group(), m: [] };
  if (!ant) {
    T.push(o);
    AR.raiz.add(o.g);
  }
  for (const m of o.m) o.g.remove(m), m.dispose();
  o.m = [];
  // peças na posição de uma árvore em pé, com a origem no pé do tronco
  const e = { ...n, x: 0, y: 0, z: 0, h: n.arH ?? n.h, toco: 0, arT: void 0, cor: void 0 };
  arPecas(e, (k, m, cor) => {
    const d = arModelo(k), im = new InstancedMesh(d.geo, d.mat, 1);
    im.setMatrixAt(0, m);
    im.setColorAt(0, cor ?? new Color(1, 1, 1));
    im.receiveShadow = true;
    im.castShadow = !!g.Q.shadows;
    im.frustumCulled = false;
    o.m.push(im);
    o.g.add(im);
  });
  // cai para longe de quem cortou
  const a = AR.vila ? n.id % 7 : Math.atan2(n.x - p.x, n.z - p.z);
  o.eixo = new Vector3(Math.cos(a), 0, -Math.sin(a));
  o.t = 0;
  o.x = n.x;
  o.y = n.y;
  o.z = n.z;
  o.H = e.h;
  o.dur = 0.9 + e.h * 0.035;
  o.bateu = false;
  o.g.visible = true;
  o.g.scale.setScalar(1);
  o.g.position.set(n.x, n.y + 0.3, n.z);
  o.g.quaternion.identity();
  if (!AR.vila) Sfx.noise(0.35, 0.09, 700, 0.8);
}
function arTombaTodas(g, dt) {
  for (const o of AR.tombo ?? []) {
    if (o.t < 0) continue;
    o.t += dt;
    const k = Math.min(1, o.t / o.dur);
    o.g.quaternion.setFromAxisAngle(o.eixo, Math.PI / 2 * 0.97 * k ** 2.4);
    if (k === 1 && !o.bateu) {
      o.bateu = true;
      if (Math.hypot(o.x - g.player.x, o.z - g.player.z) < 35) Sfx.noise(0.4, 0.14, 160, 0.7, "lowpass");
    }
    const f = o.t - o.dur - 0.5;
    if (f > 0) {
      // afunda no chão e some
      o.g.position.y = o.y + 0.3 - f * f * 5;
      if (f > 0.8) {
        o.t = -1;
        o.g.visible = false;
      }
    }
  }
}

/* ---------- plantar ---------- */
/** Árvore plantada nova. Tamanho e giro saem do lugar: o salvamento guarda só tipo, ponto e idade. */
function arPlanta(g, st, x, z) {
  const r = makeRng(((x * 2 + 8192) * 16384 + z * 2 + 8192) % 2147483647), s = 0.8 + r() * 0.6, h = treeHeight(st, r);
  const n = { id: AR.id++, type: "tree", style: st, x, z, y: arChao(g, x, z), s, h, ry: Math.floor(r() * 4) * Math.PI / 2, amt: 0, max: RES_INFO.tree.max, regenT: 0, r: st === "emergente" ? 1.1 : 0.45, idx: 0, pl: true };
  n.arH = n.h;
  n.arR = n.r;
  n.col = g.world.spatial.add({ x, z, r: n.r, kind: "node", ref: n, solid: () => n.amt >= 1 || n.arT !== void 0 && n.h > n.arH * AR_SOLIDA });
  AR.plant.add(n);
  return n;
}
/** Lugares onde nada se planta, nem árvore nem roça ("" = pode). */
function arSolo(g, x, z) {
  const hf = g.world.hf;
  if (IL.jogo === g && IL.dentro) return "aqui não bate sol";
  if (!hf.inside(x, z, 12)) return "muito perto da borda do mapa";
  if (hf.sites.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 4)) return "dentro das terras de uma vila";
  if (hf.ilha && hf.lava(x, z) > 0.02) return "chão quente demais";
  if (hf.ilha && hf.gr(hf.m.TR, x, z) < 1.8) return "no meio da trilha";
  return "";
}
/** Por que não dá para plantar esta árvore aqui ("" = dá). */
function arNaoPlanta(g, x, z, st) {
  const w = g.world, hf = w.hf, y = arChao(g, x, z);
  const solo = arSolo(g, x, z);
  if (solo) return solo;
  if (y < (hf.ilha ? hf.nivel(x, z) : w.cfg.water) + 0.3) return "terreno alagado";
  if (Math.abs(y - g.player.y) > 1.6) return "longe demais do chão";
  if (hf.slope(x, z) > 1) return "ladeira muito íngreme";
  if (arOcupado(g, x, z, 0.8, y)) return "tem construção aqui";
  if (lvOcupa(x, z, 0.7)) return "tem um canteiro aqui";
  let q = "";
  const folga = st === "emergente" ? 3 : 1.9;
  w.spatial.query(x, z, 4, (c) => {
    if (q) return;
    const n = c.ref, d = Math.hypot(c.x - x, c.z - z);
    if (c.kind === "node" && n.type === "tree") {
      if (n.amt >= 1 || n.arT !== void 0) d < (n.style === "emergente" ? 3 : folga) && (q = "muito perto de outra árvore");
      else if (n.toco && d < n.r + 0.6) q = "tire o toco antes";
    } else if ((c.solid() || c.kind === "pb") && d < c.r + 0.6) q = "algo está no caminho";
  });
  return q;
}
/** Tem árvore, toco ou muda a menos de r deste ponto? (para o ramo lavoura) */
function arOcupa(x, z, r) {
  let q = false;
  AR.g?.world.spatial.query(x, z, r + 1, (c) => {
    const n = c.ref;
    if (!q && c.kind === "node" && n.type === "tree" && (n.amt >= 1 || n.toco || n.arT !== void 0) && Math.hypot(c.x - x, c.z - z) < c.r + r) q = true;
  });
  return q;
}
const arNaMao = (g) => {
  const h = g.player.heldItem;
  return h && h.startsWith("muda_") && AR_EST.includes(h.slice(5)) ? h.slice(5) : null;
};
RAMOS.on("alvos", (consider, g) => {
  const p = g.player, st = arNaMao(g);
  if (g.mec?.mount) return;
  g.world.spatial.query(p.x, p.z, 4, (c) => {
    const n = c.ref;
    if (c.kind !== "node" || n.type !== "tree" || n.amt >= 1) return;
    if (n.toco) consider({ kind: "ar_toco", n }, n.x, n.z, n.r, 1.7);
    else if (n.arT !== void 0 && !st) consider({ kind: "ar_muda", n }, n.x, n.z, Math.max(0.25, n.r), 1.4);
  });
  if (!st || p.swimming) return;
  const x = Math.round((p.x + Math.sin(p.face) * 1.7) * 2) / 2, z = Math.round((p.z + Math.cos(p.face) * 1.7) * 2) / 2, T = AR.alvo ??= { kind: "ar_planta" };
  if (T.x !== x || T.z !== z || T.st !== st || (T.vez = (T.vez ?? 0) + 1) > 10) Object.assign(T, { x, z, st, vez: 0, nao: arNaoPlanta(g, x, z, st) });
  // olhando para a água, quem vale é beber
  if (T.nao === "terreno alagado") return;
  // raio negativo: qualquer outra coisa por perto ganha deste alvo
  consider(T, x, z, -3, 6.5);
}, 60);
const arFalta = (n) => {
  const s = (1 - arIdade(n)) * AR_CRESCE;
  return s > 90 ? `faltam ${Math.ceil(s / 60)} min` : "falta pouco";
};
RAMOS.on("dica", (t, g) => {
  const mut = (s) => ` <span style="color:var(--mut)">${s}</span>`;
  if (t.kind === "ar_planta") {
    const i = ITEMS["muda_" + t.st];
    return t.nao ? `<span class="bad">Não dá: ${t.nao}</span>` : `<kbd>E</kbd>Plantar ${i.name.toLowerCase()}`;
  }
  if (t.kind === "ar_toco") return `<kbd>E</kbd>Arrancar o toco${mut("(+1 madeira)")}`;
  if (t.kind === "ar_muda") return `<kbd>E</kbd>Arrancar a muda${mut(`· cresceu ${Math.floor(arIdade(t.n) * 100)}% · ${arFalta(t.n)}`)}`;
}, 20);
RAMOS.on("usa", (t, g) => {
  const p = g.player;
  if (t.kind === "ar_planta") {
    p.action = 0.45;
    p.actionKind = "work";
    p.face = Math.atan2(t.x - p.x, t.z - p.z);
    const nao = arNaoPlanta(g, t.x, t.z, t.st);
    if (nao) {
      g.hud.toast("Não dá para plantar: " + nao, "b");
      return true;
    }
    p.inv.remove("muda_" + t.st, 1);
    const n = arPlanta(g, t.st, t.x, t.z);
    arCresce(n, arAgora(g));
    arPoe(n);
    t.vez = 99;
    p.syncHeld();
    Sfx.noise(0.18, 0.08, 420, 0.8);
    g.hud.toast(`${ITEMS["muda_" + t.st].name} plantada: cresce em 24 minutos`, "g");
    RAMOS.emit("plantou", n, g);
    return true;
  }
  if (t.kind !== "ar_toco" && t.kind !== "ar_muda") return;
  const n = t.n;
  p.face = Math.atan2(n.x - p.x, n.z - p.z);
  p.actionKind = "work";
  if (t.kind === "ar_muda") {
    p.action = 0.6;
    if (n.arT === void 0) return true;
    if (p.inv.room("muda_" + n.style) < 1) {
      g.hud.toast("Inventário cheio", "b");
      return true;
    }
    arLimpa(n);
    arDaMuda(g, n, 1);
    return true;
  }
  if (!n.toco) return true;
  if (p.inv.room("madeira") < 1) {
    p.action = 0.4;
    g.hud.toast("Inventário cheio", "b");
    return true;
  }
  const f = msFerr(p.heldItem);
  p.action = f === "machado" ? 0.42 : 0.75;
  if (f === "machado") {
    RAMOS.emit("anim", { quem: "jogador", tipo: "machado", dur: p.action, alvo: n });
    g.combat.wear(1);
  }
  arLimpa(n);
  Sfx.noise(0.2, 0.1, 300, 0.8);
  g.give("madeira", 1, new Vector3(n.x, n.y + 1.2, n.z));
  return true;
}, 20);
{
  /* clique de ataque não arranca a plantação sem querer: arrancar muda é só no E */
  const pr = Combat.prototype.primary;
  Combat.prototype.primary = function() {
    const t = this.g.target;
    if (t?.kind !== "ar_muda") return pr.call(this);
    this.g.target = null;
    pr.call(this);
    this.g.target = t;
  };
}
/** Mudinha transparente no lugar onde vai ser plantada. */
function arFantasma(g) {
  const t = g.target?.kind === "ar_planta" && !g.ghost && !g.build?.ghost ? g.target : null;
  let f = AR.fant;
  if (!t) {
    if (f) f.visible = false;
    return;
  }
  if (!f) {
    f = AR.fant = new Mesh(arModelo("m_tropical").geo, g.ghostOk);
    AR.raiz.add(f);
  }
  f.visible = true;
  f.geometry = arModelo("m_" + arEstilo(t.st)).geo;
  f.material = t.nao ? g.ghostBad : g.ghostOk;
  f.position.set(t.x, arChao(g, t.x, t.z), t.z);
}

/* ---------- mudar o nível gráfico ---------- */
/* Níveis mais altos têm mais árvores de enfeite. As que só existem no nível novo não podem aparecer numa clareira que o jogador já abriu:
 * ao abrir num nível mais alto, os quadrados de 4 m vizinhos de cada corte ficam de sobreaviso até serem criados. */
function arClareiras() {
  const S = AR.susp;
  for (const [id, v] of AR.cort) {
    if (v > 2) continue;
    const ped = Math.floor(id / 1024), k = id % 512, X = (ped >> 5) * 16 + k % 16, Z = ped % 32 * 16 + (k >> 4);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const x = X + a, z = Z + b;
      if (x < 0 || z < 0 || x > 511 || z > 511) continue;
      const q = ((x >> 4) * 32 + (z >> 4)) * 1024 + 512 + (z & 15) * 16 + (x & 15);
      if (!AR.cort.has(q)) S.add(q);
    }
  }
}
/** Árvore de enfeite prestes a nascer. soAgora = não existia no nível gráfico de antes. Devolve true se ela não deve aparecer. */
function arNova(id, soAgora) {
  if (!AR.susp.delete(id) || !soAgora) return false;
  AR.cort.set(id, 2);
  return true;
}

/* ---------- salvar e abrir ---------- */
/** Lista de números inteiros -> texto curto (diferenças em base 36). */
const arCod = (l) => {
  let a = 0;
  return l.sort((x, y) => x - y).map((v) => {
    const d = v - a;
    a = v;
    return d.toString(36);
  }).join(".");
};
const arDec = (t) => {
  let a = 0;
  return t ? t.split(".").map((v) => a += parseInt(v, 36)) : [];
};
RAMOS.on("salva", (o, g) => {
  if (AR.g !== g) return;
  const L = { 1: [], 2: [] }, r = [], p = [];
  for (const [id, v] of AR.cort) v > 2 ? arAgora(g) - v < AR_CRESCE && r.push(id, Math.round(v)) : L[v].push(id);
  // plantadas: tipo, x e z em meios metros, batidas que faltam (0 toco, -1 crescendo), hora em que foi plantada
  for (const n of AR.plant) p.push(AR_EST.indexOf(n.style), Math.round(n.x * 2), Math.round(n.z * 2), n.toco ? 0 : n.arT !== void 0 ? -1 : Math.floor(n.amt), n.arT !== void 0 ? Math.round(n.arT) : 0);
  o.arvores = { v: 1, toco: arCod(L[1]), fora: arCod(L[2]), vila: r, plant: p, mato: [g.Q.forestFill, g.world.hf.ilha ? AR.matoV : g.world.deco.length] };
  if (AR.susp.size) o.arvores.susp = arCod([...AR.susp]);
});
/* antes da ilha criar os pedaços: ela pergunta o estado de cada árvore */
RAMOS.on("init", (g) => {
  const s = g.ramosSave?.arvores;
  Object.assign(AR, { g, cort: /* @__PURE__ */ new Map(), plant: /* @__PURE__ */ new Set(), cresc: /* @__PURE__ */ new Set(), ferida: /* @__PURE__ */ new Set(), cel: /* @__PURE__ */ new Map(), raiz: new Group(), id: 1 << 22, tR: null, alvo: null, fant: null, tombo: null, pronto: false, vila: false });
  g.gfx.scene.add(AR.raiz);
  for (const id of arDec(s?.toco)) AR.cort.set(id, 1);
  for (const id of arDec(s?.fora)) AR.cort.set(id, 2);
  for (let i = 0; i + 1 < (s?.vila?.length ?? 0); i += 2) AR.cort.set(s.vila[i], s.vila[i + 1]);
  const [f0, f1] = s?.mato ?? [g.Q.forestFill, g.Q.forestFill], il = g.world.hf.ilha, sobe = g.Q.forestFill > f0;
  AR.susp = new Set(arDec(s?.susp));
  AR.matoV = il && AR.susp.size ? Math.min(f0, f1) : f0;
  if (il && sobe) arClareiras();
  const P = s?.plant ?? [];
  for (let i = 0; i + 4 < P.length; i += 5) {
    const n = arPlanta(g, AR_EST[P[i]] ?? "tropical", P[i + 1] / 2, P[i + 2] / 2);
    if (P[i + 3] < 0) arCresce(n, P[i + 4]);
    else if (P[i + 3] === 0) n.toco = 1;
    else {
      n.amt = P[i + 3];
      if (n.amt < n.max) n.regenT = RES_INFO.tree.regen, AR.ferida.add(n);
    }
    arPoe(n);
  }
}, -10);
/* depois de todos (mesas já no lugar) */
RAMOS.on("init", (g) => {
  const w = g.world, novo = !g.ramosSave?.arvores;
  if (!w.hf.ilha) {
    for (const b of [...w.pbs, ...g.build?.bs.pcs ?? []]) arCapim(g, b.x, b.z, 3);
    // mapas antigos: as árvores já estão todas aí
    const [f0, q0] = g.ramosSave?.arvores?.mato ?? [9, 0];
    if (g.Q.forestFill > f0) {
      const C = w.nodes.concat(w.deco).filter((n) => AR.cort.get(n.id) <= 2);
      for (const n of w.deco.slice(q0)) if (C.some((c) => Math.hypot(c.x - n.x, c.z - n.z) < 9)) AR.cort.set(n.id, 2);
    }
    for (const n of w.deco) {
      const tirada = n.amt < 1;
      n.amt = n.max = RES_INFO.tree.max;
      if (tirada || novo && arOcupado(g, n.x, n.z, n.r, n.y)) AR.cort.set(n.id, 2);
      arEntra(n);
      if (n.amt < 1) w.changed.add(n);
    }
    for (const n of w.nodes) {
      if (n.type === "tree") {
        const era = n.amt;
        arEntra(n, era < 1 ? [0] : null);
        if (era < n.max) w.changed.add(n), n.regenT = RES_INFO.tree.regen;
      } else if (AR.cort.get(n.id) === 2) arFora(n);
      else if (n.type === "rock" && n.amt < n.max && !(n.regenT > 0)) n.regenT = RES_INFO.rock.regen;
    }
  }
  AR.pronto = true;
  arDesenha(g, 0);
}, 50);
RAMOS.on("tick", (dt, g) => {
  if (AR.g !== g) return;
  arDesenha(g, dt);
  arTombaTodas(g, dt);
  arFantasma(g);
});
RAMOS.on("para", (g) => {
  if (AR.g !== g) return;
  for (const c of AR.cel.values()) for (const im of c.im.values()) im.dispose();
  AR.raiz.removeFromParent();
  AR.g = null;
  AR.cort = /* @__PURE__ */ new Map();
});
/* ==== fim [arvores] ==== */
