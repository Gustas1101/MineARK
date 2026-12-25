/* ==== [lavoura] ==== */
/* Plantação do jogador: semente na mão + E ara um canteiro de 1 m e planta. O crescimento sai do relógio do jogo (g.day + g.t, em dias),
 * então vale longe, dormindo e depois de reabrir. O desenho das plantas é do ramo [plantas] (plGeo, plCanteiro, plMat). */
/* id: tempo em dias de jogo; colhe e sementes = [mínimo, máximo]. A ordem vai no salvamento: cultura nova entra só no fim. */
const LV_CULT = {
  cenoura: { nome: "cenoura", dias: 0.5, colhe: [2, 3], sem: [1, 3] },
  batata: { nome: "batata", dias: 0.75, colhe: [2, 4], sem: [1, 3] },
  mandioca: { nome: "mandioca", dias: 1.5, colhe: [2, 4], sem: [1, 2] },
  milho: { nome: "milho", dias: 1, colhe: [2, 3], sem: [1, 3] },
  abobora: { nome: "abóbora", dias: 1.25, colhe: [1, 2], sem: [2, 3] }
};
const LV_IDS = Object.keys(LV_CULT), LV_VEM = [0.25, 0.6, 1];
/* chance de semente por coleta */
const LV_ACHA = { bush: 0.22, folhagem: 0.15 };
const lvDaMao = (p) => {
  const h = p.heldItem;
  return h?.startsWith("semente_") && LV_CULT[h.slice(8)] ? h.slice(8) : null;
};
/* ---------- itens e venda nas vilas ---------- */
{
  const I = {
    cenoura: ["Cenoura", 30, "#ee8330", 2, 12, "Boa crua (+12 de fome), melhor assada.", "cenoura_assada"],
    batata: ["Batata", 30, "#c79a5b", 2, 4, "Crua quase não alimenta (+4 de fome). Asse na fogueira.", "batata_assada"],
    mandioca: ["Mandioca", 30, "#8a5f3c", 3, 6, "Crua faz mal: tira 10 de vida. Asse na fogueira antes de comer.", "mandioca_assada"],
    abobora: ["Abóbora", 15, "#e58a2a", 5, 14, "Crua dá +14 de fome. Assada é um banquete.", "abobora_assada"],
    cenoura_assada: ["Cenoura assada", 20, "#c9682a", 4, 20, "+20 de fome."],
    batata_assada: ["Batata assada", 20, "#b98544", 4, 26, "+26 de fome."],
    mandioca_assada: ["Mandioca assada", 20, "#e6d3a0", 6, 38, "+38 de fome. Assada não faz mal."],
    milho_assado: ["Milho assado", 20, "#d9a431", 4, 24, "+24 de fome."],
    abobora_assada: ["Abóbora assada", 10, "#d0701c", 9, 45, "+45 de fome."]
  };
  for (const [id, [name, stack, color, value, food, desc, cook]] of Object.entries(I)) ITEMS[id] ??= { id, name, stack, color, kind: "comida", value, food, desc, ...cook && { cook } };
  // a espiga já existia só como comida de bicho
  Object.assign(ITEMS.milho, { kind: "comida", food: 10, cook: "milho_assado", desc: "Dá +10 de fome crua e +24 assada. Comida preferida de cavalos, pôneis, búfalos, queixadas e mutuns." });
  const dias = { 0.5: "meio dia", 0.75: "18 horas", 1: "um dia", 1.25: "um dia e 6 horas", 1.5: "um dia e meio" };
  for (const id of LV_IDS) {
    const c = LV_CULT[id], s = "semente_" + id;
    ITEMS[s] ??= { id: s, name: "Semente de " + c.nome, stack: 50, color: ITEMS[id].color, kind: "recurso", value: 3, desc: `Segure na mão, olhe para o chão e aperte E para plantar. Fica pronta em ${dias[c.dias]} de jogo.` };
    for (const k of [id, s]) if (!TRADE_ITEMS.includes(k)) TRADE_ITEMS.push(k);
    TARGET[s] ??= 10;
    TARGET[id] ??= 16;
  }
  const dt = Village.prototype.dailyTick;
  Village.prototype.dailyTick = function(n) {
    if (this.state === "habitada") for (const id of LV_IDS) if (this.get("semente_" + id) < 10) this.add("semente_" + id, 2 + Math.floor(this.rng() * 3));
    return dt.call(this, n);
  };
}
/* ---------- canteiros ---------- */
class LvRoca {
  constructor(g, d) {
    this.g = g;
    this.grupo.name = "lavoura";
    g.gfx.scene.add(this.grupo);
    if (Array.isArray(d?.c)) for (const e of d.c) {
      if (!Array.isArray(e) || !LV_IDS[e[0]] || !e.every(Number.isFinite)) continue;
      this.poe(LV_IDS[e[0]], e[1] | 0, e[2] | 0, e[3]);
    }
    const b = [];
    for (const [x, z, l, w] of [[0, 0.47, 1, 0.06], [0, -0.47, 1, 0.06], [0.47, 0, 0.06, 0.88], [-0.47, 0, 0.06, 0.88]]) b.push(new BoxGeometry(l, 0.05, w).translate(x, 0.07, z));
    this.mira = new Mesh(merge(b), new MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false }));
    this.mira.visible = false;
    g.gfx.scene.add(this.mira);
  }
  grupo = new Group();
  /** "ix,iz" -> { id, ix, iz, x, z, y, t (dia em que plantou), est, m (matriz da terra), mp (matriz da planta) } */
  c = /* @__PURE__ */ new Map();
  malhas = /* @__PURE__ */ new Map();
  sujo = true;
  px = 1e9;
  pz = 1e9;
  tq = 0;
  obras = "";
  get agora() {
    return this.g.day + this.g.t;
  }
  /** Plantação fica sempre no chão de fora: a caverna não conta. */
  fora(x, z, fn) {
    return ilCtx(this.g.world.hf, x, 1e9, z, fn);
  }
  /** Matriz de um canteiro deitado no terreno. */
  deita(ix, iz) {
    const x = ix + 0.5, z = iz + 0.5, hf = this.g.world.hf;
    return this.fora(x, z, () => {
      const y = hf.H(x, z), n = new Vector3(hf.H(x - 0.5, z) - hf.H(x + 0.5, z), 1, hf.H(x, z - 0.5) - hf.H(x, z + 0.5)).normalize();
      const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), n);
      return { x, z, y, m: new Matrix4().compose(new Vector3(x, y + 0.015, z), q, new Vector3(1, 1, 1)) };
    });
  }
  poe(id, ix, iz, t) {
    const k = ix + "," + iz, h = Math.abs(Math.imul(ix, 73856093) ^ Math.imul(iz, 19349663)) % 997, d = this.deita(ix, iz);
    const s = 0.92 + h % 17 / 100, mp = new Matrix4().makeRotationY(h % 4 * Math.PI / 2 + (h % 7 - 3) * 0.05).scale(new Vector3(s, s, s)).setPosition(d.x, d.y + 0.03, d.z);
    const c = { id, ix, iz, ...d, mp, t, est: 0 };
    this.c.set(k, c);
    c.est = this.estagio(c);
    this.sujo = true;
    return c;
  }
  tira(c) {
    this.c.delete(c.ix + "," + c.iz);
    this.sujo = true;
  }
  /** 0 a 1: quanto já cresceu. */
  parte(c) {
    if (c.t > this.agora) c.t = this.agora; // relógio voltou (visita a outra sala)
    return Math.min(1, (this.agora - c.t) / LV_CULT[c.id].dias + 1e-6);
  }
  estagio(c) {
    const f = this.parte(c);
    return LV_VEM.filter((v) => f >= v).length;
  }
  falta(c) {
    const d = (1 - this.parte(c)) * LV_CULT[c.id].dias, h = Math.ceil(d * 24), m = Math.ceil(d * DAY_LEN / 60);
    return `${h} h de jogo (${m} min)`;
  }
  /** Motivo de não poder plantar ("" = pode). */
  motivo(ix, iz) {
    const g = this.g, w = g.world, hf = w.hf, p = g.player, x = ix + 0.5, z = iz + 0.5;
    if (this.c.has(ix + "," + iz)) return "já tem planta aqui";
    const solo = arSolo(g, x, z);
    if (solo) return solo;
    return this.fora(x, z, () => {
      let lo = 1e9, hi = -1e9;
      for (let i = 0; i < 5; i++) {
        const y = hf.H(x + (i < 4 ? i & 1 ? 0.5 : -0.5 : 0), z + (i < 4 ? i & 2 ? 0.5 : -0.5 : 0));
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      if (lo < hf.cfg.water + 0.12) return "terreno alagado";
      if (hi - lo > 0.75) return "terreno muito inclinado";
      if (Math.abs(p.y - hi) > 1.6) return "longe demais do chão";
      if (arOcupado(g, x, z, 0.35, hi, 1.7)) return "tem construção aqui";
      if (arOcupa(x, z, 0.4)) return "tem árvore, toco ou muda aqui";
      let b = false;
      w.spatial.query(x, z, 3, (c) => {
        if (!b && (c.solid() || c.kind === "node" && c.ref.amt >= 1) && Math.hypot(c.x - x, c.z - z) < c.r + 0.4) b = true;
      });
      return b ? "algo está no caminho" : "";
    });
  }
  /** Quadrado à frente do jogador; pula os que já têm planta, para plantar em fila sem mirar. */
  lugar() {
    const p = this.g.player, fx = Math.sin(p.face), fz = Math.cos(p.face);
    for (const d of [1.1, 1.9, 0.2]) {
      const ix = Math.floor(p.x + fx * d), iz = Math.floor(p.z + fz * d);
      if (!this.c.has(ix + "," + iz)) return { ix, iz, x: ix + 0.5, z: iz + 0.5, porque: this.motivo(ix, iz) };
    }
    return null;
  }
  alvos(consider) {
    const p = this.g.player, id = lvDaMao(p), X = Math.floor(p.x), Z = Math.floor(p.z);
    if (this.c.size) for (let i = X - 2; i <= X + 2; i++) for (let j = Z - 2; j <= Z + 2; j++) {
      const c = this.c.get(i + "," + j);
      if (c && Math.abs(c.y - p.y) < 1.6) consider({ kind: "lv_pe", c }, c.x, c.z, c.est === 3 ? 0.3 : id ? -1.5 : 0, id ? 3.4 : 1.9);
    }
    const l = id && !p.swimming && this.lugar();
    if (l) consider({ kind: "lv_planta", id, ...l }, l.x, l.z, 0, 2.6);
  }
  usa(t) {
    const g = this.g, p = g.player, c = t.c, vira = (x, z) => p.face = Math.atan2(x - p.x, z - p.z);
    const nao = (m) => {
      p.action = 0.4;
      g.hud.toast(m, "b");
      return true;
    };
    if (t.kind === "lv_planta") {
      if (t.porque) return nao("Não dá para plantar: " + t.porque);
      if (!p.inv.remove("semente_" + t.id, 1)) return true;
      p.syncHeld();
      vira(t.x, t.z);
      this.capina(this.poe(t.id, t.ix, t.iz, this.agora));
      p.action = 0.6;
      p.actionKind = "work";
      g.tip("lv_plantou", "Plantado! Cresce sozinho, mesmo com você longe ou dormindo. Chegue perto para ver quanto falta.");
      return true;
    }
    if (t.kind !== "lv_pe") return;
    const d = LV_CULT[c.id], s = "semente_" + c.id;
    if (this.c.get(c.ix + "," + c.iz) !== c) return true;
    if (c.est < 3) {
      // dois toques arrancam (segurar a tecla só planta e colhe)
      if (this.arr?.c === c && performance.now() - this.arr.em < 2500) {
        if (p.inv.room(s) < 1) return nao("Inventário cheio");
        this.arr = null;
        this.tira(c);
        g.give(s, 1, new Vector3(c.x, c.y + 0.8, c.z));
        p.action = 0.5;
        p.actionKind = "work";
        return true;
      }
      this.arr = { c, em: performance.now() };
      p.action = 0.25;
      g.hud.toast(`Ainda falta: ${this.falta(c)}. Aperte de novo para arrancar.`);
      return true;
    }
    const q = lvEntre(d.colhe), n = lvEntre(d.sem);
    if (p.inv.room(c.id) < q || p.inv.room(s) < n) return nao("Inventário cheio");
    vira(c.x, c.z);
    this.tira(c);
    RAMOS.emit("colheu", c.id, g);
    g.give(c.id, q, new Vector3(c.x, c.y + 1.1, c.z));
    g.give(s, n, new Vector3(c.x, c.y + 0.7, c.z));
    p.syncHeld();
    p.action = 0.6;
    p.actionKind = "work";
    g.tip("lv_colheu", c.id === "mandioca" || c.id === "batata" ? "Colheita! Asse na fogueira antes de comer. As sementes que vieram junto servem para plantar de novo." : "Colheita! As sementes que vieram junto servem para plantar de novo.");
    return true;
  }
  dica(t) {
    const mut = (s) => ` <span style="color:var(--mut)">${s}</span>`;
    if (t.kind === "lv_planta") {
      const d = LV_CULT[t.id];
      return t.porque ? `<span class="bad">Não dá para plantar: ${t.porque}</span>` : `<kbd>E</kbd>Plantar ${d.nome}${mut(`(${this.g.player.inv.count("semente_" + t.id)}) · pronta em ${d.dias * 24} h de jogo`)}`;
    }
    const n = LV_CULT[t.c.id].nome;
    return t.c.est === 3 ? `<kbd>E</kbd>Colher ${n}` : `Pé de ${n}${mut("· falta " + this.falta(t.c))}`;
  }
  /** Tira o mato desenhado em cima de um canteiro. */
  capina(c) {
    arCapim(this.g, c.x, c.z, 0.75, () => true);
  }
  malha(k, geo, n, sombra) {
    let m = this.malhas.get(k);
    if (!m || m.instanceMatrix.count < n) {
      if (m) {
        this.grupo.remove(m);
        m.dispose();
      }
      let cap = 16;
      while (cap < n) cap *= 2;
      m = new InstancedMesh(geo, plMat(), cap);
      m.receiveShadow = true;
      m.castShadow = sombra && !!this.g.Q.shadows;
      m.matrixAutoUpdate = false;
      this.grupo.add(m);
      this.malhas.set(k, m);
    }
    return m;
  }
  desenha() {
    this.sujo = false;
    const p = this.g.player, R = Math.min(this.g.Q.viewDist, 100) + 14, L = /* @__PURE__ */ new Map(), por = (k, m) => (L.get(k) ?? L.set(k, []).get(k)).push(m);
    this.px = p.x;
    this.pz = p.z;
    for (const c of this.c.values()) {
      if (Math.abs(c.x - p.x) > R || Math.abs(c.z - p.z) > R) continue;
      por("terra", c.m);
      por(c.id + c.est, c.mp);
    }
    // só as plantas altas fazem sombra
    for (const [k, l] of L) {
      const m = this.malha(k, k === "terra" ? plCanteiro() : plGeo(k.slice(0, -1), +k.at(-1)), l.length, /^(milho|mandioca)[23]$/.test(k));
      l.forEach((x, i) => m.setMatrixAt(i, x));
      m.count = l.length;
      m.visible = true;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
    for (const [k, m] of this.malhas) if (!L.has(k)) m.visible = false;
  }
  tick(dt) {
    const g = this.g, p = g.player, t = g.target, livre = !g.ghost && !g.build?.ghost && !g.uiOpen && !g.dead;
    // segurar E planta e colhe em fila
    if (livre && p.action <= 0.05 && (t?.kind === "lv_planta" && !t.porque || t?.kind === "lv_pe" && t.c.est === 3) && g.input.down("KeyE")) g.act();
    const v = livre && t?.kind === "lv_planta";
    this.mira.visible = v;
    if (v) {
      const k = t.ix + "," + t.iz;
      if (this.mk !== k) {
        this.mk = k;
        this.deita(t.ix, t.iz).m.decompose(this.mira.position, this.mira.quaternion, this.mira.scale);
      }
      this.mira.material.color.setHex(t.porque ? 14700094 : 16773304);
    }
    if ((this.tq -= dt) <= 0) {
      this.tq = 0.5;
      if (this.c.size) {
        for (const c of this.c.values()) {
          const e = this.estagio(c);
          if (e !== c.est) {
            c.est = e;
            this.sujo = true;
          }
        }
        const w = g.world, o = `${w.bs?.nextId}|${w.pbId}|${g.ms?.lista.length}`;
        if (o !== this.obras) {
          this.obras = o;
          for (const c of [...this.c.values()]) if (arOcupado(g, c.x, c.z, 0.35, c.y, 1.7)) {
            this.tira(c);
            g.give("semente_" + c.id, 1);
          }
        }
      }
    }
    if (this.sujo || Math.abs(p.x - this.px) > 12 || Math.abs(p.z - this.pz) > 12) this.desenha();
  }
  salva() {
    return { v: 1, c: [...this.c.values()].map((c) => [LV_IDS.indexOf(c.id), c.ix, c.iz, Math.round(c.t * 1e4) / 1e4]) };
  }
}
let lvAtual = null;
/** Tem canteiro a menos de r deste ponto? (para o ramo arvores) */
function lvOcupa(x, z, r) {
  for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++) if (lvAtual?.c.has(i + "," + j)) return true;
  return false;
}
const lvEntre = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
RAMOS.on("init", (g) => {
  lvAtual = g.lv = new LvRoca(g, g.ramosSave?.lavoura);
  // o capim que já está no lugar
  for (const c of g.lv.c.values()) g.lv.capina(c);
  for (const v of g.world.villages) if (v.state === "habitada") for (const id of LV_IDS) {
    v.stock["semente_" + id] ??= 6;
    v.stock[id] ??= 4;
  }
}, 50);
RAMOS.on("tick", (dt, g) => g.lv?.tick(dt));
RAMOS.on("salva", (o, g) => {
  const d = g.lv ? g.lv.salva() : g.ramosSave?.lavoura;
  if (d) o.lavoura = d;
});
RAMOS.on("para", (g) => {
  const l = g.lv;
  if (!l) return;
  if (lvAtual === l) lvAtual = null;
  for (const m of l.malhas.values()) m.dispose();
  l.mira.geometry.dispose();
  l.mira.material.dispose();
});
RAMOS.on("alvos", (consider, g) => g.lv?.alvos(consider));
RAMOS.on("usa", (t, g) => t.kind.startsWith("lv_") ? g.lv.usa(t) : void 0);
/** Alimento cru desta lavoura que está na mão, se der para assar. */
const lvCru = (p) => LV_CULT[p.heldItem] ? p.heldItem : null;
RAMOS.on("dica", (t, g) => {
  if (t.kind.startsWith("lv_")) return g.lv.dica(t);
  const p = g.player;
  if (t.kind === "water" && lvDaMao(p)) return `<kbd>E</kbd>Beber água <span class="bad">· aqui não dá para plantar</span>`;
  if (lvCru(p) && (t.kind === "fire" || t.kind === "pb" && t.b.kind === "fogueira" && !t.b.working)) return `<kbd>E</kbd>Assar ${LV_CULT[p.heldItem].nome} na fogueira`;
});
/* num then: o jogo original também remenda o Game num then, e estes precisam ficar por fora */
Promise.resolve().then(() => {
  const G2 = Game.prototype, ft = G2.findTarget, act = G2.act, cook = G2.cook, eat = G2.eat, us = G2.useSlot;
  /* semente na mão não impede de beber água */
  G2.findTarget = function() {
    const t = ft.call(this);
    if (t?.kind !== "lv_planta" || t.porque !== "terreno alagado") return t;
    const p = this.player, w = this.world, a = w.cfg.water;
    return w.hf.H(p.x + Math.sin(p.face) * 1.4, p.z + Math.cos(p.face) * 1.4) < a + 0.05 || w.hf.H(p.x, p.z) < a + 0.1 ? { kind: "water" } : t;
  };
  /* arbustos e folhagem às vezes dão semente */
  G2.act = function() {
    const t = this.target, n = t?.kind === "node" && LV_ACHA[t.n.type] ? t.n : null, q = n?.amt;
    act.call(this);
    if (!n || n.amt >= q || Math.random() > LV_ACHA[n.type]) return;
    const id = "semente_" + LV_IDS[Math.floor(Math.random() * LV_IDS.length)];
    if (this.player.inv.room(id) < 1) return;
    this.give(id, 1, new Vector3(n.x, n.y + 1.3, n.z));
    this.tip("lv_semente", "Achou uma semente! Coloque na mão (1 a 6), olhe para o chão e aperte E para plantar.");
  };
  /* o que está na mão assa primeiro */
  G2.cook = function() {
    const p = this.player, id = lvCru(p), out = id && ITEMS[id].cook;
    if (!id) return cook.call(this);
    if (p.inv.room(out) < 1) return this.hud.toast("Inventário cheio", "b");
    const s = p.inv.slots[p.hotbar];
    if (!--s.qty) p.inv.slots[p.hotbar] = null;
    p.inv.add(out, 1);
    p.action = 1;
    p.actionKind = "build";
    this.hud.toast(`Assou: ${ITEMS[out].name}`, "g");
    p.syncHeld();
  };
  G2.useSlot = function(i) {
    const p = this.player, q = p.inv.count("mandioca"), crua = p.inv.slots[i]?.id === "mandioca";
    us.call(this, i);
    if (!crua || p.inv.count("mandioca") >= q) return;
    p.stats.damage(10, "Mandioca crua");
    this.hud.toast("Mandioca crua faz mal (−10 de vida). Asse na fogueira!", "b");
  };
  /* tecla de comer: primeiro o que já está pronto; mandioca crua nunca */
  G2.eat = function() {
    const p = this.player, S = p.inv.slots, bom = ["carne_assada", "peixe_assado", "carne_seca", "frutas"];
    if (bom.some((id) => p.inv.count(id))) return eat.call(this);
    let m = -1;
    S.forEach((s, i) => {
      if (s && s.id !== "mandioca" && (LV_CULT[s.id] || LV_CULT[s.id.replace(/_assad[ao]$/, "")]) && (m < 0 || ITEMS[s.id].food > ITEMS[S[m].id].food)) m = i;
    });
    if (m >= 0) return this.useSlot(m);
    if (!p.inv.count("mandioca")) return eat.call(this);
    const come = (s) => s && s.id !== "mandioca" && ITEMS[s.id].food && ITEMS[s.id].kind === "comida";
    m = S.findIndex((s) => come(s) && !ITEMS[s.id].cook);
    if (m < 0) m = S.findIndex(come);
    if (m >= 0) this.useSlot(m);
    else this.hud.toast("Só tem mandioca crua, que faz mal. Asse na fogueira antes.", "b");
  };
});
/* ==== fim [lavoura] ==== */
