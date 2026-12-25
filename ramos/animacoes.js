/* ==== [animacoes] ==== */
/*
 * Animações do jogador e dos bichos (ramo "animacoes", prefixo AN).
 * JOGADOR: por cima da animação de sempre (andar, pular...) entra uma "pose" que diz ONDE está a arma e em que
 *   ponto dela cada mão segura. Os braços chegam lá por cinemática inversa de 2 ossos (anIK), então a mão encosta
 *   na arma de verdade. Golpes são tabelas de quadros-chave (AN_CLIPES); arco, armas de tiro e zarabatana são
 *   funções que seguem a mira. O impacto fica sempre em q = 0.45 do golpe (Character.SWING_HIT).
 * BICHOS: depois da animação de sempre, anBicho() põe ataque (impacto em q = 0.5 = fim do windT), dano, sono e morte.
 * Mão direita de verdade = índice 0 (x negativo); mão esquerda = índice 1. O nó antigo ch.hand é o da esquerda:
 *   nele ficam arco, tocha, vara e escudo; as outras armas vão para ch.anMao (direita).
 * Como disparar de fora: RAMOS.emit("anim", { quem: "jogador" | "montaria", a, tipo, dur, alvo }).
 * Desligar para comparar: AN.off = true.
 */
const AN = { off: false, g: null, longe: 45, combo: 0 };
/* ---------- rascunhos (nada de alocar por quadro) ---------- */
const AN_V = Array.from({ length: 12 }, () => new Vector3()), AN_Q = Array.from({ length: 10 }, () => new Quaternion());
const AN_M = new Matrix4(), AN_E = new Euler(0, 0, 0, "YXZ"), AN_X = new Vector3(1, 0, 0), AN_Y = new Vector3(0, 1, 0), AN_Z = new Vector3(0, 0, 1);
const anSuave = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const anFaixa = (q, a, b) => q <= a ? 0 : q >= b ? 1 : (q - a) / (b - a);
const anSobe = (cur, alvo, passo) => cur < alvo ? Math.min(alvo, cur + passo) : Math.max(alvo, cur - passo);

/* =====================================================================================================
 * 1. Modelos na mão
 * ===================================================================================================== */
/* id -> feitio. Eixos: ferramentas têm o cabo em +y e o fio em +z; arco e armas de tiro apontam para +z. */
const AN_METAL = { bronze: [13208126, 10513192], ferro: [12041410, 8620180], aco: [10135218, 6976634], titanio: [11122895, 7898530] };
const AN_ITENS = {
  espada_bronze: ["espada", "bronze"], espada_aco: ["espada", "aco"],
  picareta_bronze: ["picareta", "bronze"], picareta_ferro: ["picareta", "ferro"], picareta_aco: ["picareta", "aco"], picareta_titanio: ["picareta", "titanio"],
  machado_ferro: ["machado", "ferro"], besta: ["besta"], espingarda: ["espingarda"], rifle: ["rifle"],
  muda_tropical: ["muda", "tropical"], muda_emergente: ["muda", "emergente"], muda_palmeira: ["muda", "palmeira"], muda_araucaria: ["muda", "tropical"],
  semente_cenoura: ["semente", 0xf0812c], semente_batata: ["semente", 0xe2b878], semente_mandioca: ["semente", 0x9c6e3e], semente_milho: ["semente", 0xf2c62e], semente_abobora: ["semente", 0xfff3d6]
};
/** família de movimento de cada item da mão */
function anFamilia(id) {
  if (!id) return "punho";
  if (AN_ITENS[id]) return AN_ITENS[id][0];
  return id;
}
const AN_ESQ = /* @__PURE__ */ new Set(["arco", "tocha", "vara"]);
const AN_TIRO = { besta: 1, espingarda: 1, rifle: 1 };
/* onde as duas mãos seguram: [x, y, z] da principal e da outra, no espaço do objeto */
const AN_PEGA = {
  porrete: [[0, 0.1, 0], [0, -0.07, 0]], machado: [[0, 0.16, 0], [0, -0.05, 0]], picareta: [[0, 0.16, 0], [0, -0.05, 0]],
  lanca: [[0, 0, 0], [0, 0.5, 0]], espada: [[0, 0, 0], null], faca: [[0, 0, 0], null], tocha: [[0, 0, 0], null], punho: [[0, 0, 0], null],
  besta: [[0, -0.06, -0.02], [0, -0.05, 0.24]], espingarda: [[0, -0.06, -0.02], [0, -0.03, 0.27]], rifle: [[0, -0.06, -0.02], [0, -0.05, 0.25]],
  zarabatana: [[0, -0.12, 0], [0, 0.1, 0]], muda: [[0, 0, 0], null], semente: [[0, 0, 0], null]
};
function anModelo(g, id) {
  const f = AN_ITENS[id], wood = mat(PAL.woodDark), rope = mat(PAL.rope), leather = mat(5913122);
  if (id === "arco") {
    /* arco novo: dois braços que dobram, corda em duas metades e flecha encaixada */
    g.add(box$1(rope, 0.05, 0.2, 0.06, 0, 0, 0));
    const lamina = mat(8015662);
    for (const s of [1, -1]) {
      const b = new Group();
      b.name = s > 0 ? "anCima" : "anBaixo";
      b.position.y = s * 0.09;
      const p1 = box$1(lamina, 0.04, 0.32, 0.045, 0, s * 0.15, 0.012), p2 = box$1(lamina, 0.034, 0.28, 0.035, 0, s * 0.415, -0.045);
      p1.rotation.x = -s * 0.1;
      p2.rotation.x = -s * 0.36;
      b.add(p1, p2, box$1(rope, 0.045, 0.035, 0.045, 0, s * 0.525, -0.09));
      bake(b);
      g.add(b);
    }
    for (const n of ["anCordaC", "anCordaB"]) {
      const c = box$1(mat(15655128), 0.012, 1, 0.012, 0, 0, -0.1, false);
      c.name = n;
      g.add(c);
    }
    const fl = new Group();
    fl.name = "anFlecha";
    fl.add(box$1(mat(13217930), 0.022, 0.022, 0.78, 0, 0, 0.39, false), box$1(mat(9276034), 0.045, 0.045, 0.1, 0, 0, 0.82, false), box$1(mat(14700604), 0.075, 8e-3, 0.13, 0, 0, 0.09, false), box$1(mat(14700604), 8e-3, 0.075, 0.13, 0, 0, 0.09, false));
    bake(fl);
    fl.visible = false;
    g.add(fl);
    return true;
  }
  if (!f) return false;
  const [k, m] = f, [c1, c2] = AN_METAL[m] ?? [], m1 = c1 && mat(c1), m2 = c1 && mat(c2);
  if (k === "espada") {
    g.add(box$1(leather, 0.045, 0.2, 0.05, 0, -0.02, 0), box$1(m2, 0.07, 0.05, 0.07, 0, -0.14, 0), box$1(m2, 0.05, 0.05, 0.24, 0, 0.1, 0));
    g.add(box$1(m1, 0.026, 0.62, 0.085, 0, 0.43, 0), box$1(m2, 0.034, 0.5, 0.022, 0, 0.38, 0), box$1(m1, 0.024, 0.07, 0.05, 0, 0.77, 0));
  } else if (k === "picareta") {
    g.add(box$1(wood, 0.045, 0.64, 0.045, 0, 0.21, 0), box$1(m2, 0.075, 0.1, 0.1, 0, 0.48, 0));
    for (const s of [1, -1]) {
      const a = box$1(m1, 0.05, 0.065, 0.17, 0, 0.485, s * 0.12), b = box$1(m1, 0.036, 0.045, 0.12, 0, 0.45, s * 0.245);
      a.rotation.x = s * 0.16;
      b.rotation.x = s * 0.4;
      g.add(a, b);
    }
  } else if (k === "machado") {
    g.add(box$1(wood, 0.045, 0.66, 0.045, 0, 0.21, 0), box$1(m2, 0.07, 0.12, 0.09, 0, 0.45, 0), box$1(m1, 0.04, 0.15, 0.1, 0, 0.45, 0.08), box$1(m1, 0.03, 0.23, 0.06, 0, 0.45, 0.15), box$1(m2, 0.05, 0.08, 0.06, 0, 0.45, -0.065));
  } else if (k === "muda") {
    const p = mesh(plMuda(m), plMat(), 0, -0.02, 0.05);
    p.scale.setScalar(0.62);
    g.add(p);
  } else if (k === "semente") {
    /* saquinho aberto, com a cor da cultura aparecendo em cima */
    g.add(box$1(mat(13215088), 0.15, 0.14, 0.13, 0, -0.04, 0.06), box$1(mat(8016688), 0.12, 0.025, 0.1, 0, 0.04, 0.06), box$1(mat(15517846), 0.17, 0.035, 0.15, 0, 0.07, 0.06), box$1(mat(m), 0.12, 0.03, 0.1, 0, 0.085, 0.06));
  } else if (k === "besta") {
    g.add(box$1(wood, 0.06, 0.075, 0.66, 0, 0, 0.12), box$1(wood, 0.055, 0.13, 0.12, 0, -0.03, -0.26), box$1(wood, 0.045, 0.12, 0.05, 0, -0.07, -0.02), box$1(mat(7302769), 0.07, 0.05, 0.06, 0, 0.03, 0.02));
    const aco = mat(8620180);
    for (const s of [1, -1]) {
      const a = box$1(aco, 0.22, 0.05, 0.04, s * 0.12, 0.01, 0.4), b = box$1(aco, 0.14, 0.04, 0.035, s * 0.275, 0.01, 0.355);
      a.rotation.y = s * 0.18;
      b.rotation.y = s * 0.55;
      g.add(a, b);
    }
    for (const n of ["anCordaC", "anCordaB"]) {
      const c = box$1(mat(15655128), 0.012, 1, 0.012, 0, 0.045, 0.31, false);
      c.name = n;
      g.add(c);
    }
    const fl = new Group();
    fl.name = "anFlecha";
    fl.add(box$1(mat(13217930), 0.02, 0.02, 0.42, 0, 0, 0.21, false), box$1(mat(9276034), 0.035, 0.035, 0.07, 0, 0, 0.44, false), box$1(mat(14700604), 0.06, 8e-3, 0.09, 0, 0, 0.05, false));
    bake(fl);
    g.add(fl);
  } else {
    const rifle = k === "rifle", cano = mat(rifle ? 5133158 : 6250599), esc = mat(3158840), L = rifle ? 0.62 : 0.5;
    g.add(box$1(wood, 0.055, 0.1, 0.2, 0, -0.035, -0.22), box$1(wood, 0.05, 0.075, 0.12, 0, -0.02, -0.09), box$1(esc, 0.06, 0.12, 0.025, 0, -0.035, -0.325));
    g.add(box$1(wood, 0.045, 0.11, 0.05, 0, -0.075, -0.03), box$1(cano, 0.06, 0.085, 0.2, 0, 0.01, 0.06), box$1(cano, 0.035, 0.035, L, 0, 0.03, 0.16 + L / 2));
    g.add(box$1(esc, 0.012, 0.03, 0.02, 0, 0.055, 0.14 + L));
    if (rifle) g.add(box$1(wood, 0.05, 0.05, 0.36, 0, -0.012, 0.3), box$1(esc, 0.035, 0.035, 0.2, 0, 0.095, 0.06), box$1(esc, 0.05, 0.05, 0.04, 0, 0.095, 0.17), box$1(esc, 0.05, 0.05, 0.04, 0, 0.095, -0.05));
    else g.add(box$1(cano, 0.03, 0.03, L - 0.08, 0, -0.012, 0.16 + (L - 0.08) / 2));
    /* telha (espingarda) ou ferrolho (rifle): peça que anda na recarga */
    const p = new Group();
    p.name = "anPeca";
    p.add(rifle ? box$1(m1 ?? mat(12041410), 0.075, 0.022, 0.03, -0.055, 0.02, 0.02) : box$1(wood, 0.06, 0.055, 0.17, 0, -0.018, 0.27));
    g.add(p);
    const luz = new Mesh(BOX$1, AN.fogo ??= new MeshBasicMaterial({ color: 16769402 }));
    luz.name = "anFogo";
    luz.scale.set(0.12, 0.12, 0.2);
    luz.position.set(0, 0.03, 0.26 + L);
    luz.visible = false;
    g.add(luz);
  }
  return true;
}
/* inclinação de repouso (o objeto pendurado na mão, braço para baixo) */
const AN_REPOUSO = { espada: 1.95, picareta: 1.75, machado: 1.75, porrete: 1.8, faca: 1.75, lanca: 0.08, arco: 0.12, zarabatana: 0.12, besta: 1.35, espingarda: 1.35, rifle: 1.35 };
{
  const sync = Player.prototype.syncHeld;
  Player.prototype.syncHeld = function() {
    sync.call(this);
    const id = this.heldItem;
    if (AN_ITENS[id]) this.char.setHeld(id);
  };
  const setH = Character.prototype.setHeld;
  Character.prototype.setHeld = function(h) {
    const mudou = h !== this.held;
    if (mudou && this.heldObj && this.heldObj.parent !== this.hand) this.heldObj.removeFromParent();
    setH.call(this, h);
    if (!mudou || !this.heldObj || !this.v2) return;
    const g = this.heldObj, fam = anFamilia(h);
    if (h === "arco" || AN_ITENS[h] && !g.children.length) {
      g.clear();
      anModelo(g, h);
      g.traverse((o) => {
        if (o.isMesh && o.name !== "anFogo") o.castShadow = true;
      });
    }
    if (AN_REPOUSO[fam] != null) g.rotation.set(AN_REPOUSO[fam], 0, 0);
    if (h !== "tocha" && h !== "vara") bake(g);
    const S = anEstado(this);
    if (!AN_ESQ.has(h)) (this.anMao ??= joint$1(this.el[0], 0, -0.32, 0.02)).add(g);
    S.rq.copy(g.quaternion);
    S.obj = g;
    for (const n of ["anCima", "anBaixo", "anCordaC", "anCordaB", "anFlecha", "anPeca", "anFogo"]) S[n] = g.getObjectByName(n) ?? null;
    S.uo = 0;
    if (S.act && S.act.arma) S.act = null;
    if (S.anCordaC) anCorda(S, fam, fam === "besta" ? 1 : 0, fam === "besta" ? 1 : 0);
  };
}
/** Dobra os braços do arco e estica a corda até o ponto de encaixe. puxa 0..1 */
function anCorda(S, fam, puxa, flecha) {
  if (fam === "besta") {
    const z = 0.31 - 0.27 * puxa;
    S.anCordaC.position.set(0.165, 0.045, (0.31 + z) / 2);
    S.anCordaB.position.set(-0.165, 0.045, (0.31 + z) / 2);
    const L = Math.hypot(0.33, 0.31 - z), a = Math.atan2(0.31 - z, 0.33);
    S.anCordaC.scale.y = S.anCordaB.scale.y = L;
    S.anCordaC.rotation.set(0, -a, Math.PI / 2);
    S.anCordaB.rotation.set(0, a, Math.PI / 2);
    S.anFlecha.position.set(0, 0.055, z);
    S.anFlecha.visible = flecha > 0.5;
    return z;
  }
  const dobra = 0.05 + 0.34 * puxa, c = Math.cos(dobra), s = Math.sin(dobra);
  S.anCima.rotation.x = -dobra;
  S.anBaixo.rotation.x = dobra;
  const ty = 0.09 + 0.53 * c - 0.1 * s, tz = -0.53 * s - 0.1 * c;
  const nz = Math.min(tz, -0.13) - 0.44 * puxa;
  const L = Math.hypot(ty, nz - tz), a = Math.atan2(nz - tz, ty);
  S.anCordaC.position.set(0, ty / 2, (tz + nz) / 2);
  S.anCordaB.position.set(0, -ty / 2, (tz + nz) / 2);
  S.anCordaC.scale.y = S.anCordaB.scale.y = L;
  S.anCordaC.rotation.x = -a;
  S.anCordaB.rotation.x = a;
  S.anFlecha.position.set(-0.035, 0, nz);
  S.anFlecha.visible = flecha > 0.5;
  return nz;
}

/* =====================================================================================================
 * 2. Pose do jogador
 * ===================================================================================================== */
/* vetor de pose (espaço da coluna, já resolvido): */
const AN_N = 24; /* 0-2 mão dir, 3-5 mão esq, 6-9 giro do objeto, 10-12 cotovelo dir, 13-15 cotovelo esq, 16 coluna x, 17 coluna y, 18 quadril y, 19 quadril giro, 20 passada, 21-23 origem do objeto */
function anEstado(ch) {
  return ch.an ??= {
    act: null, u0: 0, u1: 0, uo: 0, ub: 0, uc: 0, d: new Float32Array(AN_N), f: new Float32Array(AN_N), n: new Float32Array(AN_N), fade: 1, chave: "",
    rq: new Quaternion(), obj: null, puxa: 0, solta: 9, tiroT: 9, tiroDur: 1, mira: 0, dor: 0, dorL: 1, cai: 0, pouso: 0, pousoF: 0, morto: 0, anim: "idle", mount: 0, comida: null
  };
}
/* Tabelas de golpe. Cada linha: [q, x, y, z, inclina, gira, rola, colunaX, colunaY, quadrilY, passada, jeito]
 * x,y,z = origem do objeto no espaço da coluna (ombros em y 0.52, x ±0.32; frente = +z; direita = -x).
 * inclina 0 = cabo para cima, 1.57 = cabo para a frente; gira > 0 = para a esquerda; rola = gira no próprio cabo.
 * jeito do trecho que TERMINA na linha: 0 suave, 1 acelera (golpe), 2 freia. */
const AN_CLIPES = {
  porrete: { mao: 0, k: [
    [0, -0.12, 0.2, 0.42, 0.5, 0, 0, 0.05, 0, 0, 0, 0],
    [0.27, -0.13, 0.72, 0.29, -0.9, 0.75, 0, -0.16, -0.4, 0.02, 0.2, 0],
    [0.45, -0.04, 0.36, 0.45, 1.75, 0.05, 0, 0.36, 0.18, -0.07, 1, 1],
    [0.6, -0.02, 0.24, 0.42, 2.15, -0.05, 0, 0.44, 0.25, -0.09, 1, 2],
    [1, -0.12, 0.2, 0.42, 0.6, 0, 0, 0.05, 0, 0, 0, 0]] },
  machado: { mao: 0, k: [
    [0, -0.12, 0.2, 0.42, 0.7, 0, 0, 0.05, 0, 0, 0, 0],
    [0.27, -0.17, 0.62, 0.27, -0.55, 1.2, 0.5, -0.08, -0.6, 0.02, 0.2, 0],
    [0.45, -0.07, 0.34, 0.46, 1.5, 0, 1.1, 0.26, 0.25, -0.06, 1, 1],
    [0.62, 0.08, 0.24, 0.42, 1.65, 0.6, 1.3, 0.3, 0.5, -0.06, 1, 2],
    [1, -0.12, 0.2, 0.42, 0.7, 0, 0, 0.05, 0, 0, 0, 0]] },
  picareta: { mao: 0, k: [
    [0, -0.08, 0.2, 0.42, 0.7, 0, 0, 0.05, 0, 0, 0, 0],
    [0.28, -0.1, 0.76, 0.3, -1, 0.6, 0, -0.22, -0.25, 0.03, 0.3, 0],
    [0.45, 0, 0.3, 0.47, 1.95, 0, 0, 0.5, 0.05, -0.12, 1, 1],
    [0.58, 0, 0.24, 0.45, 2.05, 0, 0, 0.54, 0.05, -0.13, 1, 2],
    [1, -0.08, 0.2, 0.42, 0.7, 0, 0, 0.05, 0, 0, 0, 0]] },
  espada: { mao: 0, livre: [0.3, 0.3, 0.32], k: [
    [0, -0.3, 0.2, 0.4, 0.9, 0, 0, 0.04, 0, 0, 0, 0],
    [0.26, -0.46, 0.74, 0.05, -0.75, 0.9, 0.4, -0.06, -0.55, 0, 0.3, 0],
    [0.45, -0.1, 0.46, 0.52, 1.45, -0.05, 1.05, 0.2, 0.25, -0.05, 1, 1],
    [0.62, 0.14, 0.26, 0.44, 1.8, 0.95, 1.3, 0.22, 0.6, -0.05, 1, 2],
    [1, -0.3, 0.2, 0.4, 0.9, 0, 0, 0.04, 0, 0, 0, 0]] },
  espada2: { mao: 0, livre: [0.34, 0.2, -0.05], k: [
    [0, -0.1, 0.24, 0.42, 0.9, 0.3, 0, 0.04, 0.1, 0, 0, 0],
    [0.26, 0.14, 0.48, 0.42, 1.2, 1.7, -1.4, 0, 0.6, 0, 0.3, 0],
    [0.45, -0.16, 0.44, 0.53, 1.5, 0, -1.45, 0.16, -0.05, -0.05, 1, 1],
    [0.62, -0.5, 0.42, 0.34, 1.45, -1.25, -1.45, 0.14, -0.5, -0.04, 1, 2],
    [1, -0.3, 0.2, 0.4, 0.9, 0, 0, 0.04, 0, 0, 0, 0]] },
  faca: { mao: 0, livre: [0.2, 0.42, 0.4], k: [
    [0, -0.3, 0.26, 0.34, 1.2, 0, 0, 0.05, 0, 0, 0, 0],
    [0.25, -0.42, 0.34, 0.04, 1.55, 0.1, 0, 0.02, -0.5, -0.02, 0.3, 0],
    [0.45, -0.08, 0.46, 0.57, 1.55, 0.05, 0, 0.2, 0.4, -0.05, 1, 1],
    [0.6, -0.08, 0.46, 0.56, 1.55, 0.05, 0, 0.2, 0.4, -0.05, 1, 0],
    [1, -0.3, 0.26, 0.34, 1.2, 0, 0, 0.05, 0, 0, 0, 0]] },
  faca2: { mao: 0, livre: [0.24, 0.4, 0.36], k: [
    [0, -0.3, 0.26, 0.34, 1.2, 0, 0, 0.05, 0, 0, 0, 0],
    [0.25, -0.42, 0.62, 0.12, 0.2, 0.7, 0.8, 0, -0.45, 0, 0.3, 0],
    [0.45, -0.08, 0.44, 0.54, 1.5, 0.1, 1.3, 0.18, 0.2, -0.04, 1, 1],
    [0.6, 0.14, 0.3, 0.44, 1.7, 0.9, 1.4, 0.2, 0.5, -0.04, 1, 2],
    [1, -0.3, 0.26, 0.34, 1.2, 0, 0, 0.05, 0, 0, 0, 0]] },
  lanca: { mao: 0, raiz: true, k: [
    [0, -0.22, 0.2, 0, 1.35, 0.05, 0, 0.04, -0.7, 0, 0.3, 0],
    [0.27, -0.24, 0.24, -0.2, 1.5, 0.08, 0, -0.04, -1.05, -0.04, 0.5, 0],
    [0.45, -0.16, 0.4, 0.22, 1.56, 0.06, 0, 0.18, -0.75, -0.08, 1.3, 1],
    [0.6, -0.16, 0.4, 0.2, 1.58, 0.06, 0, 0.18, -0.75, -0.08, 1.3, 0],
    [1, -0.22, 0.2, 0, 1.35, 0.05, 0, 0.04, -0.7, 0, 0.3, 0]] },
  arremesso: { mao: 0, livre: [0.12, 0.3, 0.25], raiz: true, semObj: true, k: [
    [0, -0.4, 0.86, -0.12, 1.45, 0.05, 0, -0.1, -0.9, 0, 0.6, 0],
    [0.14, -0.4, 0.88, -0.14, 1.45, 0.05, 0, -0.12, -0.95, 0, 0.6, 0],
    [0.38, -0.18, 0.7, 0.55, 1.6, 0, 0, 0.26, 0.2, -0.05, 1, 1],
    [0.62, 0.06, 0.2, 0.46, 2.2, 0.3, 0, 0.4, 0.45, -0.07, 1, 2],
    [1, -0.24, 0.1, 0.3, 1.8, 0, 0, 0.06, 0, 0, 0, 0]] },
  punho: { mao: 0, livre: [0.18, 0.42, 0.3], k: [
    [0, -0.2, 0.42, 0.3, 0, 0, 0, 0.05, -0.1, 0, 0, 0],
    [0.24, -0.34, 0.38, 0.06, 0, 0, 0, 0.02, -0.5, -0.02, 0.4, 0],
    [0.45, -0.05, 0.5, 0.58, 0, 0, 0, 0.16, 0.5, -0.04, 1, 1],
    [0.56, -0.05, 0.5, 0.57, 0, 0, 0, 0.16, 0.5, -0.04, 1, 0],
    [1, -0.2, 0.42, 0.3, 0, 0, 0, 0.05, 0, 0, 0, 0]] },
  punho2: { mao: 1, livre: [-0.18, 0.42, 0.3], k: [
    [0, 0.2, 0.42, 0.3, 0, 0, 0, 0.05, 0.1, 0, 0, 0],
    [0.24, 0.34, 0.38, 0.06, 0, 0, 0, 0.02, 0.5, -0.02, 0.4, 0],
    [0.45, 0.05, 0.5, 0.58, 0, 0, 0, 0.16, -0.5, -0.04, 1, 1],
    [0.56, 0.05, 0.5, 0.57, 0, 0, 0, 0.16, -0.5, -0.04, 1, 0],
    [1, 0.2, 0.42, 0.3, 0, 0, 0, 0.05, 0, 0, 0, 0]] },
  tocha: { mao: 1, livre: [-0.28, 0.3, 0.3], k: [
    [0, 0.26, 0.3, 0.4, 0.4, 0, 0, 0.04, 0, 0, 0, 0],
    [0.26, 0.46, 0.7, 0.12, -0.3, -0.6, 0, -0.04, 0.5, 0, 0.3, 0],
    [0.45, 0.08, 0.46, 0.53, 1.35, 0, 0, 0.18, -0.25, -0.05, 1, 1],
    [0.62, -0.12, 0.34, 0.46, 1.5, -0.7, 0, 0.2, -0.5, -0.05, 1, 2],
    [1, 0.26, 0.3, 0.4, 0.4, 0, 0, 0.04, 0, 0, 0, 0]] },
  escudo: { mao: 1, livre: [-0.26, 0.3, 0.3], k: [
    [0, 0.2, 0.4, 0.34, 0, 0, 0, 0.05, 0, 0, 0, 0],
    [0.25, 0.26, 0.42, 0.16, 0, 0, 0, 0, 0.45, -0.03, 0.4, 0],
    [0.45, -0.02, 0.48, 0.55, 0, 0, 0, 0.22, -0.55, -0.07, 1.2, 1],
    [0.6, -0.02, 0.48, 0.54, 0, 0, 0, 0.22, -0.55, -0.07, 1.2, 0],
    [1, 0.2, 0.4, 0.34, 0, 0, 0, 0.05, 0, 0, 0, 0]] },
  /* colher com as mãos: puxa folhas e galhos, uma mão de cada vez */
  colher: { mao: 0, livre: [0.14, 0.3, 0.44], semObj: true, k: [
    [0, -0.14, 0.28, 0.44, 0, 0, 0, 0.3, 0, -0.06, 0.4, 0],
    [0.4, -0.1, 0.42, 0.56, 0, 0, 0, 0.4, 0.2, -0.08, 0.5, 0],
    [0.55, -0.1, 0.42, 0.56, 0, 0, 0, 0.42, 0.2, -0.09, 0.5, 0],
    [0.8, -0.24, 0.14, 0.3, 0, 0, 0, 0.22, -0.2, -0.04, 0.4, 1],
    [1, -0.14, 0.28, 0.44, 0, 0, 0, 0.3, 0, -0.06, 0.4, 0]] },
  oferecer: { mao: 0, livre: [0.12, 0.3, 0.5], semObj: true, k: [
    [0, -0.12, 0.2, 0.36, 0, 0, 0, 0.1, 0, 0, 0, 0],
    [0.45, -0.12, 0.34, 0.54, 0, 0, 0, 0.26, 0, -0.04, 0.4, 0],
    [0.7, -0.12, 0.34, 0.54, 0, 0, 0, 0.26, 0, -0.04, 0.4, 0],
    [1, -0.12, 0.2, 0.36, 0, 0, 0, 0.08, 0, 0, 0, 0]] },
  /* cortar carne ou couro: agachado, faca indo e voltando */
  cortar: { mao: 0, livre: [0.14, 0.02, 0.5], ciclos: 0.4, k: [
    [0, -0.18, 0.12, 0.36, 2.1, 0.2, 0, 0.62, 0, -0.26, 0.9, 0],
    [0.5, -0.08, 0.06, 0.52, 2.1, 0.2, 0, 0.66, 0.1, -0.27, 0.9, 0],
    [1, -0.18, 0.12, 0.36, 2.1, 0.2, 0, 0.62, 0, -0.26, 0.9, 0]] },
  /* fabricar: a esquerda firma a peça, a direita bate de leve */
  fabricar: { mao: 0, livre: [0.09, 0.14, 0.45], extra: "martelinho", ciclos: 0.42, k: [
    [0, -0.12, 0.36, 0.4, 0.35, 0.3, 0, 0.26, 0.02, -0.03, 0.2, 0],
    [0.3, -0.14, 0.46, 0.34, 0.05, 0.3, 0, 0.2, -0.05, -0.02, 0.2, 0],
    [0.55, -0.06, 0.24, 0.45, 1.5, 0.35, 0, 0.3, 0.05, -0.04, 0.2, 1],
    [0.7, -0.06, 0.24, 0.45, 1.45, 0.35, 0, 0.3, 0.05, -0.04, 0.2, 0],
    [1, -0.12, 0.36, 0.4, 0.35, 0.3, 0, 0.26, 0.02, -0.03, 0.2, 0]] },
  martelar: { mao: 0, livre: [0.14, 0.22, 0.5], extra: "martelo", ciclos: 0.55, k: [
    [0, -0.2, 0.42, 0.4, 0.4, 0.2, 0, 0.14, 0, 0, 0.5, 0],
    [0.32, -0.34, 0.76, 0.14, -0.6, 0.6, 0, -0.06, -0.35, 0.01, 0.5, 0],
    [0.55, -0.05, 0.36, 0.5, 1.6, 0.15, 0, 0.3, 0.12, -0.06, 0.8, 1],
    [0.68, -0.05, 0.38, 0.5, 1.5, 0.15, 0, 0.3, 0.12, -0.06, 0.8, 0],
    [1, -0.2, 0.42, 0.4, 0.4, 0.2, 0, 0.14, 0, 0, 0.5, 0]] },
  comer: { mao: 0, livre: null, extra: "comida", ciclos: 0.5, k: [
    [0, -0.16, 0.5, 0.42, 0, 0, 0, 0.06, 0, 0, 0, 0],
    [0.4, -0.06, 0.66, 0.36, 0, 0, 0, 0.02, 0.05, 0, 0, 0],
    [0.62, -0.06, 0.67, 0.35, 0, 0, 0, 0.02, 0.05, 0, 0, 0],
    [1, -0.16, 0.5, 0.42, 0, 0, 0, 0.06, 0, 0, 0, 0]] },
  beber: { mao: 0, semObj: true, concha: true, k: [
    [0, -0.09, 0, 0.46, 0, 0, 0, 0.6, 0, -0.18, 0.6, 0],
    [0.32, -0.09, -0.04, 0.5, 0, 0, 0, 0.78, 0, -0.28, 0.8, 0],
    [0.6, -0.09, 0.64, 0.33, 0, 0, 0, 0.12, 0, -0.04, 0.4, 0],
    [0.85, -0.09, 0.66, 0.31, 0, 0, 0, -0.1, 0, 0, 0.2, 0],
    [1, -0.12, 0.3, 0.4, 0, 0, 0, 0, 0, 0, 0, 0]] },
  /* cair na água: braços juntos à frente da cabeça */
  mergulho: { mao: 0, livre: [0.1, 0.92, 0.3], semObj: true, k: [
    [0, -0.1, 0.92, 0.3, 0, 0, 0, 0.35, 0, 0, 0, 0],
    [0.6, -0.1, 0.92, 0.3, 0, 0, 0, 0.3, 0, 0, 0, 0],
    [1, -0.2, 0.6, 0.45, 0, 0, 0, 0.1, 0, 0, 0, 0]] },
  montar: { mao: 0, livre: [0.12, 0.34, 0.5], semObj: true, k: [
    [0, -0.12, 0.4, 0.52, 0, 0, 0, 0.5, 0.3, 0.16, 0, 0],
    [0.6, -0.12, 0.26, 0.48, 0, 0, 0, 0.3, 0, -0.04, 0, 0],
    [1, -0.1, 0.2, 0.42, 0, 0, 0, 0.1, 0, 0, 0, 0]] }
};
for (const n in AN_CLIPES) {
  const c = AN_CLIPES[n];
  c.nome = n;
  c.k = c.k.map((l) => new Float32Array(l));
}
const AN_ALT = { espada: "espada2", faca: "faca2", punho: "punho2" };
const AN_L = new Float32Array(12);
function anTabela(k, q) {
  let i = 1;
  while (i < k.length - 1 && k[i][0] < q) i++;
  const a = k[i - 1], b = k[i], x = anFaixa(q, a[0], b[0]), e = b[11] === 1 ? Math.pow(x, 1.7) : b[11] === 2 ? 1 - (1 - x) * (1 - x) : anSuave(x);
  for (let j = 1; j < 11; j++) AN_L[j] = a[j] + (b[j] - a[j]) * e;
}
/** Peças pequenas que aparecem só durante a ação (martelo, comida). Uma de cada, criadas na primeira vez. */
function anExtra(ch, S, qual) {
  let E = S.extras ??= {};
  if (!E[qual]) {
    const g = new Group(), wood = mat(PAL.woodDark), pedra = mat(9276034);
    if (qual === "comida") {
      AN.matComida ??= new MeshLambertMaterial({ color: 13140558 });
      const m = new Mesh(BOX$1, AN.matComida);
      m.scale.set(0.15, 0.13, 0.16);
      m.position.set(0.04, 0.1, 0.03);
      g.add(m);
    } else {
      const k = qual === "martelo" ? 1.25 : 1;
      g.add(box$1(wood, 0.04 * k, 0.34 * k, 0.04 * k, 0, 0.1 * k, 0), box$1(pedra, 0.09 * k, 0.09 * k, 0.17 * k, 0, 0.27 * k, 0));
      bake(g);
    }
    g.visible = false;
    (ch.anMao ??= joint$1(ch.el[0], 0, -0.32, 0.02)).add(g);
    E[qual] = g;
  }
  return E[qual];
}
/** Começa uma ação do personagem. */
function anToca(ch, nome, dur, o) {
  if (!ch?.v2 || AN.off) return;
  const c = AN_CLIPES[nome];
  if (!c) return;
  const S = anEstado(ch), a = S.act;
  if (a && a.t < 0.12 && a.c.nome.replace("2", "") === nome.replace("2", "")) {
    if (dur) a.dur = dur;
    return;
  }
  const n = a ?? (S.actObj ??= { c: null, t: 0, dur: 1, arma: false });
  n.c = c;
  n.t = 0;
  n.dur = Math.max(0.12, dur || 0.5);
  n.arma = !!(o && o.arma);
  S.act = n;
  S.vez = (S.vez | 0) + 1;
}
/** Golpe com o que está na mão (alternando o lado em armas leves). */
function anGolpe(ch, dur) {
  const f = anFamilia(ch.held), base = AN_CLIPES[f] ? f : f === "arco" || f === "zarabatana" || AN_TIRO[f] ? "punho" : "punho";
  const S = anEstado(ch), alt = AN_ALT[base];
  S.lado = !S.lado;
  if (AN_TIRO[f] || f === "arco") return anToca(ch, "coronhada", dur, { arma: true });
  anToca(ch, alt && !S.lado ? alt : base, dur, { arma: true });
}
AN_CLIPES.coronhada = { nome: "coronhada", mao: 0, coronha: true, k: [
  [0, -0.1, 0.24, 0.4, 0, 0.5, 0, 0.05, 0, 0, 0, 0],
  [0.25, -0.16, 0.36, 0.26, -0.3, 0.9, 0, 0, -0.45, 0, 0.3, 0],
  [0.45, 0, 0.42, 0.5, -0.2, 1.4, 0, 0.2, 0.5, -0.05, 1, 1],
  [0.6, 0, 0.42, 0.48, -0.2, 1.4, 0, 0.2, 0.5, -0.05, 1, 0],
  [1, -0.1, 0.24, 0.4, 0, 0.5, 0, 0.05, 0, 0, 0, 0]].map((l) => new Float32Array(l)) };

/** Cinemática inversa: leva a mão i até (tx,ty,tz) no espaço da coluna, cotovelo apontando para (px,py,pz). */
function anIK(ch, i, tx, ty, tz, px, py, pz, w) {
  const L1 = 0.3, L2 = 0.32, sh = ch.sh[i], u = AN_V[0].set(tx, ty, tz).sub(sh.position);
  const d = clamp(u.length(), 0.14, L1 + L2 - 4e-3);
  u.normalize();
  const cosB = clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1), dobra = Math.PI - Math.acos(cosB);
  /* base local: direção ombro->mão com o cotovelo dobrado, e o lado para onde o cotovelo sai */
  const hy = -L1 - L2 * Math.cos(dobra), hz = L2 * Math.sin(dobra), h = Math.hypot(hy, hz) || 1;
  const a = AN_V[1].set(0, hy / h, hz / h), b = AN_V[2].set(0, -hz / h, hy / h);
  if (b.y > 0) b.negate();
  /* b é perpendicular a "a" no plano da dobra, do lado do cotovelo (0,-L1,0) */
  const p = AN_V[3].set(px, py, pz), k = p.dot(u);
  p.addScaledVector(u, -k);
  if (p.lengthSq() < 1e-5) p.set(0, -1, 0).addScaledVector(u, u.y);
  p.normalize();
  AN_M.makeBasis(a, b, AN_V[4].crossVectors(a, b));
  const q0 = AN_Q[0].setFromRotationMatrix(AN_M);
  AN_M.makeBasis(u, p, AN_V[4].crossVectors(u, p));
  const q1 = AN_Q[1].setFromRotationMatrix(AN_M).multiply(q0.invert());
  if (w >= 1) sh.quaternion.copy(q1);
  else sh.quaternion.slerp(q1, w);
  ch.el[i].rotation.x += (-dobra - ch.el[i].rotation.x) * Math.min(1, w);
}
/** A pose da vez: preenche S.n e devolve os pesos desejados em S.w (mão dir, mão esq, objeto, corpo, cabeça na mira). */
const AN_W = { m0: 0, m1: 0, o: 0, b: 0, c: 0, mao: 0, vel: 12 };
const AN_Q9 = new Quaternion(), AN_P = new Vector3();
function anPoe(n, i, v) {
  n[i] = v.x;
  n[i + 1] = v.y;
  n[i + 2] = v.z;
}
/** Resolve a pose no espaço da coluna. o = origem do objeto (AN_V[5]), q = giro (AN_Q[2]) no quadro escolhido;
 *  se raiz, converte de "corpo + mira" para a coluna. g0/g1 = pontos das mãos no objeto; livre = outra mão solta. */
function anResolve(ch, S, mao, g0, g1, livre, raiz, pitch, yaw, piv) {
  const n = S.n, o = AN_V[5], q = AN_Q[2], A = AN_V[6], B = AN_V[7];
  A.set(g0[0], g0[1], g0[2]).applyQuaternion(q).add(o);
  if (g1) B.set(g1[0], g1[1], g1[2]).applyQuaternion(q).add(o);
  else if (livre) B.set(livre[0], livre[1], livre[2]);
  if (raiz) {
    /* mira: gira tudo em volta do pescoço/ombro; depois desfaz o giro do quadril e da coluna */
    const m = AN_Q[3].setFromEuler(AN_E.set(-pitch, yaw, 0));
    const inv = AN_Q[4].copy(ch.hips.quaternion).multiply(ch.spine.quaternion).invert();
    const c = AN_P.set(0, piv, 0);
    A.sub(c).applyQuaternion(m).add(c).applyQuaternion(inv);
    B.sub(c).applyQuaternion(m).add(c).applyQuaternion(inv);
    o.sub(c).applyQuaternion(m).add(c).applyQuaternion(inv);
    q.premultiply(m).premultiply(inv);
  }
  anPoe(n, mao ? 3 : 0, A);
  anPoe(n, mao ? 0 : 3, B);
  anPoe(n, 21, o);
  n[6] = q.x;
  n[7] = q.y;
  n[8] = q.z;
  n[9] = q.w;
}
function anPolos(ch, S, raiz, ax, ay, az, bx, by, bz) {
  const n = S.n, A = AN_V[6].set(ax, ay, az), B = AN_V[7].set(bx, by, bz);
  if (raiz) {
    const inv = AN_Q[4].copy(ch.hips.quaternion).multiply(ch.spine.quaternion).invert();
    A.applyQuaternion(inv);
    B.applyQuaternion(inv);
  }
  anPoe(n, 10, A);
  anPoe(n, 13, B);
}
/** Corpo primeiro (coluna, quadril, passada), porque a mira é resolvida em cima dele. */
function anCorpo(ch, S, dt, sx, sy, hy, hg, ln, peso, fp, parado) {
  const tiro = S.tiroT < 0.05 && peso > 0, k = tiro ? 1 : 1 - Math.exp(-26 * dt), D = S.corpo ??= new Float32Array(5);
  if (tiro) S.ub = 1;
  if (AN.bruco && S.local) peso = 0; // deitado no jacaré: a coluna é da montaria
  S.ub = anSobe(S.ub, peso, dt * 9);
  if (fp) {
    sx *= 0.3;
    hy *= 0.3;
  }
  if (peso > 0) {
    if (S.ub < 0.2) D[0] = sx, D[1] = sy, D[2] = hy, D[3] = hg, D[4] = ln;
    D[0] += (sx - D[0]) * k;
    D[1] += (sy - D[1]) * k;
    D[2] += (hy - D[2]) * k;
    D[3] += (hg - D[3]) * k;
    D[4] += (ln - D[4]) * k;
  }
  if (S.ub <= 0) return;
  const w = anSuave(S.ub), x0 = ch.spine.rotation.x, y0 = ch.spine.rotation.y;
  ch.spine.rotation.x = lerp(x0, D[0], w);
  ch.spine.rotation.y = lerp(y0, D[1], w);
  ch.head.rotation.x -= (ch.spine.rotation.x - x0) * 0.6;
  ch.head.rotation.y -= (ch.spine.rotation.y - y0) * 0.85 + D[3] * w;
  ch.hips.rotation.y += D[3] * w;
  if (!parado) return;
  const l = D[4] * w, h = Math.max(0, -D[2]) * w;
  ch.hips.position.y += D[2] * w - 0.03 * l;
  /* pernas: a esquerda dá o passo à frente, a direita firma atrás; agachar dobra as duas */
  const a = Math.min(1.3, h * 3.2);
  ch.hip[1].rotation.x += -0.5 * l - a;
  ch.kn[1].rotation.x += 0.42 * l + a * 1.75;
  ch.hip[0].rotation.x += 0.36 * l - a * 0.75;
  ch.kn[0].rotation.x += 0.12 * l + a * 1.55;
  ch.flapF.rotation.x = Math.min(0, ch.hip[1].rotation.x, ch.hip[0].rotation.x) * 0.9;
  ch.flapB.rotation.x = Math.max(0, ch.hip[1].rotation.x, ch.hip[0].rotation.x) * 0.9;
}
/**
 * Pose por cima de tudo. C = contexto do jogador local (ou o contexto fixo dos outros).
 * C: { local, fp, pitch, yaw, puxando, puxa, mirando, lanca, defende, montado, nada }
 */
const AN_CTX = { local: false, fp: false, pitch: 0, yaw: 0, puxando: false, puxa: 0, mirando: false, lanca: false, defende: false, montado: null, nada: false };
const AN_CTX0 = { ...AN_CTX };
const AN_G0 = [0, 0, 0], AN_G1 = [0, 0, 0], AN_LV = [0, 0, 0], AN_ZERO = [0, 0, 0];
function anPersonagem(ch, dt, C) {
  const S = anEstado(ch), fam = anFamilia(ch.held), obj = ch.heldObj, W = AN_W;
  W.m0 = W.m1 = W.o = W.b = W.c = W.mao = 0;
  W.vel = 12;
  S.solta += dt;
  S.tiroT += dt;
  let chave = "", nome = "", rep = 0;
  const nada = C.nada, parado = (S.anim === "idle" || S.anim === "work" || S.anim === "build" || S.anim === "talk") && !C.montado;
  const pega = AN_PEGA[fam];
  const n = S.n;
  let act = S.act;
  if (act) {
    act.t += dt;
    if (act.t >= act.dur) act = S.act = null;
  }
  if (S.puxaT > 0) S.puxaT -= dt;
  else if (S.soltaEm) S.soltaEm = false, S.solta = 0;
  const puxando = C.puxando || S.puxaT > 0;
  if (S.dor > 0) S.dor = Math.max(0, S.dor - dt / 0.34);
  if (act) {
    /* ---------- golpes e ações por tabela ---------- */
    const c = act.c, q = act.t / act.dur;
    nome = c.nome;
    chave = nome + "#" + S.vez;
    if (c.ciclos) {
      const ciclos = Math.max(1, Math.round(act.dur / c.ciclos));
      rep = q * ciclos % 1;
      anTabela(c.k, rep);
    } else anTabela(c.k, q);
    const L = AN_L, fim = anFaixa(q, 0.86, 1);
    if (C.fp) {
      /* 1ª pessoa: o golpe passa dentro da visão */
      if (c.extra === "comida" || c.concha) L[2] -= 0.24, L[3] += 0.12;
      else L[2] += c.raiz || fam === "faca" ? 0.07 : 0.2, L[3] += 0.05;
    }
    const raiz = !!c.raiz, mv = C.montado ? 0 : 1;
    anCorpo(ch, S, dt, L[7], raiz && C.yaw ? L[8] + C.yaw : L[8], L[9] * mv, 0, L[10], fim > 0.5 ? 0 : 1, C.fp, parado);
    const pg = c.semObj || c.extra ? null : c.coronha ? pega : AN_PEGA[fam] ?? AN_PEGA.punho;
    AN_V[5].set(L[1], L[2], L[3]);
    AN_Q[2].setFromEuler(AN_E.set(L[4], L[5], 0)).multiply(AN_Q[3].setFromAxisAngle(AN_Y, L[6]));
    let lv = c.livre ?? null;
    if (c.concha) lv = (AN_LV[0] = -L[1], AN_LV[1] = L[2], AN_LV[2] = L[3], AN_LV);
    const g1 = pg ? pg[1] : null;
    anResolve(ch, S, c.mao, pg ? pg[0] : AN_ZERO, g1, lv, raiz, raiz ? C.pitch * 0.8 : 0, raiz ? C.yaw : 0, 0.52);
    if (nome === "arremesso") anPolos(ch, S, true, -0.8, 0.1, -0.6, 0.6, -0.8, 0);
    else if (q > 0.12 && q < 0.4 && !c.ciclos && L[2] > 0.45) anPolos(ch, S, false, -1, 0.1, -0.2, 0.8, -0.3, 0.4);
    else anPolos(ch, S, false, -0.6, -1, -0.2, 0.6, -1, -0.2);
    const w = fim > 0.5 ? 0 : 1;
    if (c.mao) W.m1 = w, W.m0 = lv && !C.montado ? w : 0;
    else W.m0 = w, W.m1 = g1 || lv ? w : 0;
    if (C.montado && !g1 && !c.concha) W.m1 = c.mao ? w : 0;
    W.o = pg && obj && (c.mao === 1) === AN_ESQ.has(ch.held) ? w : 0;
    W.mao = c.mao;
    W.vel = 16;
    if (c.extra && !S.temExtra) S.temExtra = c.extra;
    if (nome === "comer") ch.head.rotation.x += Math.sin(rep * TAU * 2) * 0.05 * (rep > 0.5 ? 1 : 0.2);
    if (nome === "beber") ch.head.rotation.x -= 0.35 * anFaixa(q, 0.5, 0.7) * (1 - fim);
  } else if (nada) {
    anCorpo(ch, S, dt, 0, 0, 0, 0, 0, 0, C.fp, false);
  } else if (fam === "arco" && obj && (puxando || S.solta < 0.55)) {
    /* ---------- arco: a esquerda empurra, a direita puxa a corda até o queixo ---------- */
    chave = "arco";
    const solto = !puxando, r = S.solta;
    if (!solto) S.puxa = S.puxaT > 0 && !C.puxando ? Math.min(1, S.puxa + dt / S.puxaDur) : C.puxa;
    const p = anSuave(S.puxa) * 0.55 + S.puxa * 0.45, yc = -0.34 - 0.74 * p;
    const volta = solto ? anFaixa(r, 0.3, 0.55) : 0;
    anCorpo(ch, S, dt, 0.04 - C.pitch * 0.3, yc + C.yaw - (-0.3), 0, -0.3, 0.45, volta > 0.6 ? 0 : 1, C.fp, parado);
    const treme = !solto && S.puxa >= 1 ? Math.sin(ch.t * 34) * 0.004 : 0;
    const coice = solto ? Math.exp(-r * 9) : 0;
    AN_V[5].set(0.02, 0.555 + treme, 0.55 + 0.27 * p + coice * 0.03);
    AN_Q[2].setFromEuler(AN_E.set(solto ? 0.3 * anSuave(r / 0.12) * (1 - volta) : 0, 0, 0)).multiply(AN_Q[3].setFromAxisAngle(AN_Z, 0.2));
    let nz;
    if (solto) nz = anCorda(S, fam, Math.max(0, S.puxa * 0.12 * Math.cos(r * 60) * Math.exp(-r * 12)), 0);
    else nz = anCorda(S, fam, S.puxa, 1);
    if (solto) {
      /* a mão da corda abre e recua até atrás do ombro */
      const z = 0.55 + 0.27 * p - 0.13 - 0.44 * S.puxa, k = anSuave(r / 0.14);
      AN_LV[0] = -0.02 - 0.16 * k;
      AN_LV[1] = 0.555;
      AN_LV[2] = z - 0.16 * k;
      anResolve(ch, S, 1, AN_ZERO, null, AN_LV, true, C.pitch, C.yaw, 0.54);
    } else {
      AN_G1[0] = -0.02;
      AN_G1[1] = 0;
      AN_G1[2] = nz;
      anResolve(ch, S, 1, AN_ZERO, AN_G1, null, true, C.pitch, C.yaw, 0.54);
    }
    anPolos(ch, S, true, -0.8, 0.35, -0.6, 0.5, -0.8, 0);
    W.m0 = W.m1 = W.o = volta > 0.4 ? 0 : 1;
    W.c = W.o;
    W.mao = 1;
    W.vel = 14;
  } else if (AN_TIRO[fam] && obj) {
    /* ---------- besta, espingarda, rifle: no ombro para mirar; atravessada no peito para andar ---------- */
    const T = S.tiroT, dur = S.tiroDur, q = T / dur, mira = C.mirando || T < dur + 0.9;
    chave = mira ? "mira" : "porte";
    let g0 = pega[0], g1 = pega[1], puxa = 1;
    AN_G0[0] = g0[0], AN_G0[1] = g0[1], AN_G0[2] = g0[2];
    AN_G1[0] = g1[0], AN_G1[1] = g1[1], AN_G1[2] = g1[2];
    if (mira) {
      let coice = 0, sobe = 0, baixa = 0, peca = 0;
      if (T < dur) {
        coice = T < 0.05 ? T / 0.05 : Math.exp(-(T - 0.05) * 9);
        sobe = coice * (fam === "besta" ? 0.05 : 0.2);
        if (fam === "besta") {
          baixa = anSuave(anFaixa(q, 0.2, 0.36)) * (1 - anSuave(anFaixa(q, 0.8, 0.96)));
          puxa = q < 0.42 ? 0 : anSuave(anFaixa(q, 0.42, 0.68));
        } else {
          baixa = 0.35 * anSuave(anFaixa(q, 0.25, 0.38)) * (1 - anSuave(anFaixa(q, 0.72, 0.9)));
          peca = anSuave(anFaixa(q, 0.38, 0.5)) * (1 - anSuave(anFaixa(q, 0.55, 0.68)));
        }
      }
      const besta = fam === "besta", rifle = fam === "rifle";
      if (besta) {
        const z = 0.31 - 0.27 * puxa;
        if (T < dur && q > 0.34 && q < 0.72) {
          /* a direita larga o gatilho e puxa a corda para trás */
          const e = anSuave(anFaixa(q, 0.34, 0.42)) * (1 - anSuave(anFaixa(q, 0.68, 0.72)));
          AN_G0[1] = lerp(g0[1], 0.07, e);
          AN_G0[2] = lerp(g0[2], z, e);
        }
        anCorda(S, fam, puxa, T < dur && q < 0.74 ? 0 : 1);
      } else {
        S.anPeca.position.z = -0.12 * peca;
        if (rifle) {
          AN_G0[0] = lerp(g0[0], -0.07, peca);
          AN_G0[1] = lerp(g0[1], 0.02, peca);
          AN_G0[2] = lerp(g0[2], 0.02 - 0.12 * peca, peca);
        } else AN_G1[2] -= 0.12 * peca;
        S.anFogo.visible = T < 0.06;
      }
      anCorpo(ch, S, dt, 0.06 - C.pitch * 0.3 - coice * 0.1, -0.62 + C.yaw + 0.2 - coice * 0.08, -0.01, -0.2, 0.7, 1, C.fp, parado);
      AN_V[5].set(-0.185 + 0.05 * baixa, 0.6 - baixa * 0.24, 0.36 - coice * 0.09 - 0.04 * baixa);
      AN_Q[2].setFromEuler(AN_E.set(-sobe + baixa * (besta ? 0.55 : 0.5), baixa * 0.25, 0));
      anResolve(ch, S, 0, AN_G0, AN_G1, null, true, C.pitch, C.yaw, 0.54);
      anPolos(ch, S, true, -0.9, -0.5, -0.3, 0.3, -1, 0);
      W.c = 1 - baixa;
    } else {
      if (fam === "besta") anCorda(S, fam, 1, 1);
      else S.anPeca.position.z = 0, S.anFogo.visible = false;
      const corre = S.anim === "run", s = Math.sin(ch.phase) * (S.anim === "walk" || corre ? 1 : 0);
      anCorpo(ch, S, dt, 0, 0, 0, 0, 0, 0, C.fp, false);
      AN_V[5].set(-0.17 + s * 0.02, (C.fp ? 0.36 : 0.14) + Math.abs(s) * 0.02, C.fp ? 0.42 : 0.34);
      AN_Q[2].setFromEuler(AN_E.set(C.fp ? -0.1 : 0.42, C.fp ? 0.25 : 0.95, 0));
      anResolve(ch, S, 0, AN_G0, AN_G1, null, false, 0, 0, 0);
      anPolos(ch, S, false, -0.8, -0.7, -0.5, 0.7, -0.9, 0);
      W.vel = 8;
    }
    W.m0 = W.m1 = W.o = 1;
  } else if (fam === "zarabatana" && obj && (S.tiroT < 1.15 || C.mirando)) {
    /* ---------- zarabatana: as duas mãos junto da boca; enche o peito e sopra ---------- */
    chave = "sopro";
    const T = S.tiroT, sopro = T < 0.5 ? Math.exp(-T * 7) : 0;
    anCorpo(ch, S, dt, -0.02 - C.pitch * 0.25 + sopro * 0.16, C.yaw, 0, 0, 0.4, T < 1 || C.mirando ? 1 : 0, C.fp, parado);
    AN_V[5].set(0, C.fp ? 0.52 : 0.7, 0.24 + 0.4 + sopro * 0.03);
    AN_Q[2].setFromEuler(AN_E.set(Math.PI / 2, 0, 0));
    AN_G0[0] = -0.05, AN_G0[1] = -0.27, AN_G0[2] = 0.03;
    AN_G1[0] = 0.05, AN_G1[1] = -0.1, AN_G1[2] = 0.03;
    anResolve(ch, S, 0, AN_G0, AN_G1, null, true, C.pitch, C.yaw, 0.62);
    anPolos(ch, S, true, -1, -0.5, 0.1, 1, -0.5, 0.1);
    W.m0 = W.m1 = W.o = W.c = T < 1.05 || C.mirando ? 1 : 0;
    W.vel = 18;
  } else if (fam === "lanca" && obj && C.lanca) {
    /* ---------- lança erguida para arremessar ---------- */
    chave = "lanca_mira";
    const e = Math.min(1, C.puxa);
    anCorpo(ch, S, dt, -0.08 - 0.08 * e - C.pitch * 0.2, -0.55 - 0.4 * e + C.yaw, 0, 0, 0.7, 1, C.fp, parado);
    AN_V[5].set(-0.4, 0.84, -0.02 - 0.16 * e);
    AN_Q[2].setFromEuler(AN_E.set(1.5, 0.05, 0));
    AN_LV[0] = 0.1, AN_LV[1] = 0.56, AN_LV[2] = 0.75;
    AN_G0[0] = 0, AN_G0[1] = 0.3, AN_G0[2] = 0;
    AN_V[5].z -= 0.3;
    anResolve(ch, S, 0, AN_G0, null, AN_LV, true, C.pitch, C.yaw, 0.6);
    anPolos(ch, S, true, -1, 0, -0.5, 0.3, -1, 0);
    W.m0 = W.o = 1;
    W.m1 = C.defende ? 0 : 1;
  } else if (C.montado) {
    /* ---------- montado: mãos na rédea (a da arma fica livre) ---------- */
    chave = "redea";
    anCorpo(ch, S, dt, 0, 0, 0, 0, 0, 0, C.fp, false);
    const bal = Math.sin(C.montado.bob) * Math.min(0.03, Math.abs(C.montado.v) * 0.005);
    AN_V[5].set(-0.09, 0.14 + bal, 0.42);
    AN_LV[0] = 0.09, AN_LV[1] = 0.14 + bal, AN_LV[2] = 0.42;
    AN_Q[2].identity();
    anResolve(ch, S, 0, AN_ZERO, null, AN_LV, false, 0, 0, 0);
    anPolos(ch, S, false, -1, -0.8, -0.3, 1, -0.8, -0.3);
    W.m0 = obj && !AN_ESQ.has(ch.held) ? 0 : 1;
    W.m1 = obj && AN_ESQ.has(ch.held) ? 0 : 1;
    if (C.montado.T?.prone) W.m0 = W.m1 = 0;
  } else if (C.fp && obj && pega && S.anim !== "jump") {
    /* ---------- 1ª pessoa: arma erguida dentro da visão ---------- */
    chave = "fp";
    anCorpo(ch, S, dt, 0, 0, 0, 0, 0, 0, true, false);
    const s = Math.sin(ch.phase) * (S.anim === "idle" ? 0 : 1);
    const esq = AN_ESQ.has(ch.held), duas = pega[1] && fam !== "zarabatana" && fam !== "lanca";
    AN_V[5].set((esq ? 0.24 : duas ? -0.14 : -0.24) + s * 0.012, (fam === "lanca" ? 0.3 : 0.36) + Math.abs(s) * 0.015, 0.5);
    AN_Q[2].setFromEuler(AN_E.set(fam === "lanca" || fam === "zarabatana" ? 1.2 : 0.55, esq ? -0.2 : 0.25, 0));
    anResolve(ch, S, esq ? 1 : 0, pega[0], duas ? pega[1] : null, null, false, 0, 0, 0);
    anPolos(ch, S, false, -0.6, -1, -0.2, 0.6, -1, -0.2);
    if (esq) W.m1 = 1;
    else W.m0 = 1;
    if (duas) W.m1 = 1;
    W.o = 1;
    W.mao = esq ? 1 : 0;
    W.vel = 9;
  } else anCorpo(ch, S, dt, 0, 0, 0, 0, 0, 0, C.fp, false);
  if (S.anCima && chave !== "arco" && S.cordaSuja) anCorda(S, "arco", 0, 0);
  S.cordaSuja = chave === "arco";
  /* extras (martelo, comida) aparecem no lugar da arma */
  const ex = act ? act.c.extra : null;
  if (S.extras || ex) {
    if (ex) anExtra(ch, S, ex).visible = true;
    for (const k in S.extras) if (k !== ex) S.extras[k].visible = false;
    if (ex === "comida") S.extras.comida.scale.setScalar(1 - 0.75 * Math.min(1, act.t / act.dur));
  }
  if (obj && !AN_ESQ.has(ch.held)) obj.visible = !(act && (ex || act.c.concha || nome === "colher" || nome === "oferecer"));
  /* defesa com o escudo: antebraço esquerdo na frente do peito */
  if (C.defende && !act && chave !== "arco") {
    if (!W.m1 || !pega?.[1]) {
      n[3] = 0.02, n[4] = 0.4, n[5] = 0.42;
      n[13] = 1, n[14] = -0.6, n[15] = 0.2;
      W.m1 = 1;
      chave = "defesa";
    }
  }
  /* ---------- mistura com a pose mostrada antes ---------- */
  const d = S.d, f = S.f;
  if (chave !== S.chave) {
    f.set(d);
    /* no quadro do tiro a arma já tem de estar apontada: sem mistura */
    S.fade = S.u0 + S.u1 < 0.15 || S.tiroT < 0.05 && chave !== "porte" ? 1 : 0;
    if (S.tiroT < 0.05 && S.fade) S.u0 = S.u1 = S.uo = 1;
    S.chave = chave;
  }
  if (chave) {
    S.fade = Math.min(1, S.fade + dt * 11);
    const e = anSuave(S.fade), giro = 6;
    if (e >= 1) d.set(n);
    else {
      const sg = f[6] * n[6] + f[7] * n[7] + f[8] * n[8] + f[9] * n[9] < 0 ? -1 : 1;
      for (let i = 0; i < AN_N; i++) d[i] = f[i] * (i >= giro && i < giro + 4 ? sg : 1) * (1 - e) + n[i] * e;
      const l = Math.hypot(d[6], d[7], d[8], d[9]) || 1;
      d[6] /= l, d[7] /= l, d[8] /= l, d[9] /= l;
    }
  }
  const v = W.vel * dt;
  S.u0 = anSobe(S.u0, W.m0, v);
  S.u1 = anSobe(S.u1, W.m1, v);
  S.uo = anSobe(S.uo, W.o, v);
  S.uc = anSobe(S.uc, W.c, v);
  if (S.uc > 0) {
    /* cabeça olha exatamente para onde a arma aponta */
    const inv = AN_Q[4].copy(ch.hips.quaternion).multiply(ch.spine.quaternion).invert();
    inv.multiply(AN_Q[3].setFromEuler(AN_E.set(-C.pitch, C.yaw, 0)));
    ch.head.quaternion.slerp(inv, anSuave(S.uc));
  }
  if (S.u0 > 0) anIK(ch, 0, d[0], d[1], d[2], d[10], d[11], d[12], anSuave(S.u0));
  if (S.u1 > 0) anIK(ch, 1, d[3], d[4], d[5], d[13], d[14], d[15], anSuave(S.u1));
  if (obj && !S.extraSo) {
    if (S.uo > 0) {
      const w = anSuave(S.uo), i = AN_ESQ.has(ch.held) ? 1 : 0;
      const m = AN_Q[5].copy(ch.sh[i].quaternion).multiply(ch.el[i].quaternion).invert();
      m.multiply(AN_Q[6].set(d[6], d[7], d[8], d[9]));
      obj.quaternion.copy(S.rq).slerp(m, w);
      /* o cabo fica na mão: desloca o objeto pelo ponto de pega */
      const e = i ? 3 : 0, g = AN_V[8].set(d[21] - d[e], d[22] - d[e + 1], d[23] - d[e + 2]);
      g.applyQuaternion(AN_Q[7].copy(ch.sh[i].quaternion).multiply(ch.el[i].quaternion).invert());
      obj.position.copy(g).multiplyScalar(w);
      S.sujo = true;
    } else if (S.sujo) {
      obj.quaternion.copy(S.rq);
      obj.position.set(0, 0, 0);
      S.sujo = false;
    }
  }
  if (ex) {
    const m = AN_Q[5].copy(ch.sh[0].quaternion).multiply(ch.el[0].quaternion).invert();
    S.extras[ex].quaternion.copy(m.multiply(AN_Q[6].set(d[6], d[7], d[8], d[9])));
  }
  /* ---------- por cima: dano, queda, pouso, morte ---------- */
  if (S.dor > 0) {
    const e = Math.sin(Math.PI * Math.min(1, S.dor * 1.15)) * S.dor;
    ch.spine.rotation.x -= 0.42 * e;
    ch.spine.rotation.z = 0.24 * e * S.dorL;
    ch.head.rotation.x += 0.35 * e;
    if (S.u0 < 0.1) ch.sh[0].rotation.x -= 0.7 * e, ch.el[0].rotation.x -= 0.6 * e;
    if (S.u1 < 0.1) ch.sh[1].rotation.x -= 0.7 * e, ch.el[1].rotation.x -= 0.6 * e;
    if (parado) ch.hips.position.y -= 0.05 * e, ch.kn[0].rotation.x += 0.35 * e, ch.kn[1].rotation.x += 0.35 * e, ch.hip[0].rotation.x -= 0.15 * e, ch.hip[1].rotation.x -= 0.15 * e;
  }
}
/** Antes da animação de sempre: limpa os eixos que ela não toca. */
function anLimpa(ch) {
  for (let i = 0; i < 2; i++) {
    ch.sh[i].rotation.y = 0;
  }
  ch.spine.rotation.z = 0;
  ch.head.rotation.z = 0;
}
{
  const up = Character.prototype.update, sw = Character.prototype.swing;
  Character.prototype.update = function(dt, anim, speed = 1) {
    if (!this.v2 || AN.off) return up.call(this, dt, anim, speed);
    const S = this.an;
    if (S) {
      anLimpa(this);
      S.anim = anim;
    }
    up.call(this, dt, anim, speed);
    if (S?.local) return; // o jogador fecha a pose no fim do quadro (anJogador)
    if (this.held && anim === "work") {
      /* moradores e amigos do online trabalhando com ferramenta: golpe em laço */
      const f = anFamilia(this.held);
      if ((f === "machado" || f === "picareta") && !anEstado(this).act) anToca(this, f, 0.75, { arma: true });
    }
    const Z = this.an;
    if (Z && (Z.act || Z.dor > 0 || Z.u0 > 0 || Z.u1 > 0 || Z.uo > 0 || Z.ub > 0 || Z.solta < 0.6 || Z.puxaT > 0 || Z.soltaEm || Z.tiroT < 1.3 || AN_TIRO[this.held] || Z.sujo)) {
      AN_CTX0.nada = anim === "swim";
      anPersonagem(this, Math.min(dt, 0.1), AN_CTX0);
    }
  };
  /** Golpe com o que estiver na mão. Continua devolvendo a duração; impacto em SWING_HIT. */
  Character.prototype.swing = function(opts = {}) {
    const d = sw.call(this, opts);
    if (!this.v2 || AN.off) return d;
    this.v2.swT = this.v2.swDur;
    if (this.held === "arco" && !this.an?.local) {
      /* amigo do online atirando: puxa rápido e solta */
      const S = anEstado(this);
      S.puxaT = S.puxaDur = d * 0.8;
      S.puxa = 0;
      S.soltaEm = true;
      return d;
    }
    if (this.held === "zarabatana" && !this.an?.local) {
      anEstado(this).tiroT = 0;
      return d;
    }
    anGolpe(this, d);
    return d;
  };
  Object.defineProperty(Character.prototype, "swinging", { configurable: true, get() {
    return !!this.v2 && (this.v2.swT < this.v2.swDur || !!this.an?.act);
  } });
  Object.defineProperty(Character.prototype, "swingProgress", { configurable: true, get() {
    const a = this.an?.act;
    return a ? Math.min(1, a.t / a.dur) : 1;
  } });
}

/* ---------- jogador local: lê o combate que já existe e fecha a pose no fim do quadro ---------- */
function anJogador(g, dt) {
  const p = g.player, ch = p.char;
  if (!ch.v2) return;
  const S = anEstado(ch), C = AN_CTX, cb = g.combat, m = MEC.sys?.mount ?? null, vivo = p.stats.alive;
  S.local = true;
  dt = Math.min(dt, 0.1);
  /* direção da câmera, relativa ao corpo */
  const dir = g.gfx.camera.getWorldDirection(AN_V[9]);
  C.pitch = clamp(Math.asin(clamp(dir.y, -1, 1)), -1, 1);
  C.yaw = clamp(cv2Wrap(Math.atan2(dir.x, dir.z) - ch.root.rotation.y), -1.25, 1.25);
  C.fp = g.cam.fp;
  C.nada = p.swimming && p.moving;
  C.montado = m && !m.rodeo ? m : null;
  AN.bruco = !!C.montado?.T?.prone;
  C.puxando = cb.drawing;
  C.lanca = cb.aiming;
  C.puxa = cb.aiming ? Math.min(1, cb.aimT / 0.5) : cb.draw;
  C.defende = cb.blocking;
  C.mirando = !!AN_TIRO[ch.held] && cb.rmb && !cb.blocking && !g.uiOpen || S.miraT > 0;
  if (S.miraT > 0) S.miraT -= dt;
  /* ações de coleta e de obra: cada vez que o jogo liga p.action, começa o gesto certo */
  if (p.action > (S.acao ?? 0) + 0.02 && !g.dead) {
    const f = anFamilia(ch.held), dica = AN.dica;
    let nome = dica;
    if (!nome) nome = p.actionKind === "work" ? f === "machado" || f === "picareta" ? f : "colher" : "oferecer";
    anToca(ch, nome, nome === "beber" ? Math.max(0.95, p.action) : p.action + (nome === "machado" || nome === "picareta" ? 0.08 : 0.05), { arma: nome === f });
  }
  AN.dica = "";
  S.acao = p.action;
  /* dano: vê a vida cair, venha de onde vier */
  const hp = p.stats.hp;
  if (S.hp != null && hp < S.hp - 1.5 && vivo) S.dor = 1, S.dorL = S.dorL > 0 ? -1 : 1;
  S.hp = hp;
  /* montar: passa a perna e assenta */
  if (m && !S.mount) anToca(ch, "montar", 0.45);
  S.mount = m ? 1 : 0;
  if (m && !m.rodeo && !m.T?.prone && !m.T?.larg) {
    /* pernas abertas na largura do bicho */
    const r = g.fauna.rigs.get(m.a);
    if (r?.fv2) {
      const z = Math.max(0.4, Math.asin(clamp((anDim(r.fv2).w * r.root.scale.x + 0.06) / 0.46, 0, 0.94)));
      ch.hip[0].rotation.z = -z;
      ch.hip[1].rotation.z = z;
      ch.hip[0].rotation.x = ch.hip[1].rotation.x = -1.05;
      ch.kn[0].rotation.x = ch.kn[1].rotation.x = 1.1;
    }
  }
  anPersonagem(ch, dt, C);
  /* queda: braços abertos girando; pouso forte: agacha e apoia a mão */
  const caindo = vivo && !p.ground && !p.swimming && !m && p.vy < -8.5;
  S.cai = anSobe(S.cai, caindo && !S.act ? 1 : 0, dt * 5);
  if (!p.ground) S.vq = Math.min(S.vq ?? 0, p.vy);
  else {
    if (S.vq < -9 && !p.swimming) S.pousoF = clamp((-S.vq - 8) / 8, 0.25, 1), S.pouso = 1;
    S.vq = 0;
  }
  if (p.swimming) S.vq = 0;
  if (S.cai > 0) {
    const w = anSuave(S.cai), t = ch.t * 11;
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1;
      if ((i ? S.u1 : S.u0) > 0.1) continue;
      ch.sh[i].rotation.x = lerp(ch.sh[i].rotation.x, -0.3 + Math.sin(t + i * 2) * 0.5, w);
      ch.sh[i].rotation.z = lerp(ch.sh[i].rotation.z, sx * (1.9 + Math.cos(t + i * 2) * 0.45), w);
      ch.el[i].rotation.x = lerp(ch.el[i].rotation.x, -0.35, w);
    }
    ch.hip[0].rotation.x = lerp(ch.hip[0].rotation.x, -0.6 + Math.sin(t * 0.7) * 0.35, w);
    ch.hip[1].rotation.x = lerp(ch.hip[1].rotation.x, -0.2 - Math.sin(t * 0.7) * 0.35, w);
  }
  if (S.pouso > 0) {
    S.pouso = Math.max(0, S.pouso - dt / (0.35 + 0.35 * S.pousoF));
    const e = anSuave(S.pouso * 1.4) * S.pousoF;
    ch.hips.position.y -= 0.42 * e;
    ch.hip[0].rotation.x -= 1.05 * e, ch.hip[1].rotation.x -= 1.5 * e;
    ch.kn[0].rotation.x += 1.95 * e, ch.kn[1].rotation.x += 1.95 * e;
    ch.spine.rotation.x += 0.75 * e;
    ch.head.rotation.x -= 0.5 * e;
    if (S.u1 < 0.1) ch.sh[1].rotation.x = lerp(ch.sh[1].rotation.x, -0.75, e), ch.sh[1].rotation.z = 0.2;
    if (S.u0 < 0.1) ch.sh[0].rotation.x = lerp(ch.sh[0].rotation.x, 0.7, e), ch.sh[0].rotation.z = -0.5 * e;
  }
  /* morte: joelhos cedem e cai de costas */
  if (!vivo || S.morto > 0) {
    S.morto = vivo ? 0 : Math.min(1, S.morto + dt / 0.85);
    const e = Math.pow(anFaixa(S.morto, 0.18, 1), 1.8), j = Math.sin(Math.PI * Math.min(1, S.morto * 1.25));
    ch.root.rotation.x = -Math.PI / 2 * e;
    if (!vivo) ch.root.position.y = p.y + 0.13 * e - (p.swimming ? 0 : 0.02);
    ch.hip[0].rotation.x -= 0.5 * j, ch.hip[1].rotation.x -= 0.3 * j, ch.kn[0].rotation.x += 0.9 * j, ch.kn[1].rotation.x += 0.7 * j;
    if (!vivo) {
      ch.sh[0].rotation.set(-0.2 * e, 0, -0.06 - 0.9 * e), ch.sh[1].rotation.set(-0.3 * e, 0, 0.06 + 1.15 * e);
      ch.head.rotation.y = 0.35 * e;
    }
  }
  anRedeas(g, ch, C.montado);
}
/* rédeas: duas tiras das mãos até o focinho (bichos de quatro patas com sela) */
function anRedeas(g, ch, m) {
  const r = m && g.fauna.rigs.get(m.a), usa = r?.head && r.fv2 && r.fv2.meta.kind === "quad" && !m.T?.prone;
  let R = AN.redeas;
  if (!usa) {
    if (R) R.visible = false;
    return;
  }
  if (!R || AN.redeasG !== g) {
    R = AN.redeas = new Group();
    AN.redeasG = g;
    for (let i = 0; i < 2; i++) R.add(new Mesh(BOX$1, mat(5913122)));
    g.gfx.scene.add(R);
  }
  R.visible = true;
  r.root.updateMatrixWorld(true);
  ch.root.updateMatrixWorld(true);
  const D = r.fv2.meta.headRest, S = ch.an;
  for (let i = 0; i < 2; i++) {
    /* mão ocupada com arma: as duas tiras vão para a outra mão */
    const k = i === 0 && S.u0 < 0.5 || i === 1 && S.u1 < 0.5 ? 1 - i : i;
    const a = AN_V[10].set(0, -0.3, 0.05).applyMatrix4(ch.el[k].matrixWorld), b = AN_V[11].set((i ? 1 : -1) * D[0] * 0.52, -D[1] * 0.25, D[2] * 0.75).applyMatrix4(r.head.matrixWorld);
    const o = R.children[i], L = a.distanceTo(b);
    o.position.copy(a).add(b).multiplyScalar(0.5);
    o.lookAt(b);
    o.scale.set(0.018, 0.028, L);
  }
}
{
  /* o Combat antigo mexia nos braços aqui; agora só cuida do tranco da câmera e do escudo */
  const anim0 = Combat.prototype.animate;
  Combat.prototype.animate = function(dt) {
    const c = this.p.char;
    if (AN.off || !c.v2) return anim0.call(this, dt);
    const s = this.swing, cam = this.g.cam;
    const kick = cam.fp && s && s.style !== "release" && s.style !== "blow" ? -0.05 * Math.sin(Math.PI * Math.min(1, s.t / s.dur)) * (s.style === "slash" ? 1.6 : 1) : 0;
    cam.fpPitch += kick - (this.kick ?? 0);
    this.kick = kick;
    const quer = this.hasShield();
    if (quer && !this.shield) {
      const sg = new Group(), wood = mat(10253126), dark = mat(5913116), rope = mat(PAL.rope), plate = new Group();
      plate.add(box$1(wood, 0.05, 0.56, 0.44, 0, 0, 0), box$1(dark, 0.06, 0.58, 0.05, 0, 0, 0.12), box$1(dark, 0.06, 0.58, 0.05, 0, 0, -0.12), box$1(rope, 0.065, 0.06, 0.46, 0, 0.1, 0), box$1(rope, 0.065, 0.06, 0.46, 0, -0.12, 0));
      bake(plate);
      sg.add(plate);
      sg.userData.plate = plate;
      this.shield = sg;
      c.el[1].add(sg);
    } else if (!quer && this.shield) {
      this.shield.removeFromParent();
      this.shield = null;
    }
  };
}
/** Escudo: pendurado no antebraço; ao defender (ou bater com ele) vira de frente. */
function anEscudo(g, dt) {
  const sg = g.combat.shield, ch = g.player.char, S = ch.an;
  if (!sg || !S) return;
  const bate = S.act?.c.nome === "escudo";
  S.esc = anSobe(S.esc ?? 0, g.combat.blocking || bate ? 1 : 0, dt * 9);
  const b = anSuave(S.esc), pl = sg.userData.plate;
  sg.visible = !(S.chave === "arco" || AN_TIRO[ch.held]);
  const q = AN_Q[8].copy(ch.sh[1].quaternion).multiply(ch.el[1].quaternion).invert().multiply(AN_Q[9].setFromAxisAngle(AN_Y, -Math.PI / 2));
  pl.quaternion.identity().slerp(q, b);
  const o = AN_V[10].set(0.1, 0, 0).applyQuaternion(pl.quaternion);
  pl.position.set(o.x, o.y - 0.2 - 0.04 * b, o.z);
}
/* ---------- ligações com o jogo ---------- */
{
  const G2 = Game.prototype, dica = (fn, nome, se) => {
    const f0 = G2[fn];
    G2[fn] = function(...a) {
      if (!se || se(this, a)) AN.dica = nome;
      return f0.apply(this, a);
    };
  };
  dica("craft", "fabricar");
  dica("cook", "oferecer");
  dica("workOn", "martelar", (g, a) => !!a[0]?.working);
  dica("butcher", "cortar");
  const act = G2.act;
  G2.act = function() {
    const t = this.target, s0 = this.player.stats.sede;
    act.call(this);
    if (t?.kind === "water" && this.player.stats.sede > s0) AN.dica = "beber";
  };
  const us = G2.useSlot;
  G2.useSlot = function(i) {
    const inv = this.player.inv, s = inv.slots[i], id = s?.id, n = s?.qty;
    us.call(this, i);
    const d = id && ITEMS[id];
    if (d && (d.food || d.heal) && (inv.slots[i]?.id !== id || inv.slots[i].qty < n)) {
      anExtra(this.player.char, anEstado(this.player.char), "comida");
      AN.matComida.color.set(d.color);
      anToca(this.player.char, "comer", 1.3);
    }
  };
  if (typeof BldSys !== "undefined" && BldSys.prototype.place) {
    const pl = BldSys.prototype.place;
    BldSys.prototype.place = function(...a) {
      AN.dica = "martelar";
      return pl.apply(this, a);
    };
  }
  /* tiros: o projétil sai no quadro da soltura */
  const sh = Combat.prototype.shoot;
  Combat.prototype.shoot = function(kind, power, ...r) {
    const p = this.p, ch = p.char, n = p.inv.count(kind), k = ch.held;
    const out = sh.call(this, kind, power, ...r);
    if (p.inv.count(kind) < n) {
      anDispara(ch, k, power);
    }
    return out;
  };
  const ts = Combat.prototype.throwSpear;
  Combat.prototype.throwSpear = function(power) {
    const ch = this.p.char, h = ch.held;
    ts.call(this, power);
    if (h === "lanca" && ch.held !== "lanca") anToca(ch, "arremesso", 0.6, { arma: false });
  };
}
/** Solta o tiro na pose: arco, zarabatana, besta, espingarda, rifle. */
function anDispara(ch, id, power, dur) {
  const S = anEstado(ch), f = anFamilia(id);
  if (NET.papel && S.local && (f === "arco" ? S.solta : S.tiroT) >= 0.1) NET.golpes++; // o amigo vê o tiro
  if (f === "arco") {
    if (S.solta < 0.1) return;
    if (S.puxa < 0.15 || S.solta < 1) S.puxa = Math.max(S.puxa, power ?? 0.75);
    S.puxaT = 0;
    S.solta = 0;
  } else {
    if (S.tiroT < 0.1) return;
    S.tiroT = 0;
    S.tiroDur = dur ?? (f === "besta" ? 1.5 : f === "rifle" ? 1.1 : f === "espingarda" ? 0.95 : 0.5);
  }
}
const AN_GOLPES = /* @__PURE__ */ new Set(["espada", "machado", "picareta", "faca", "lanca", "porrete", "tocha", "punho", "escudo"]);
/* evento comum dos ramos */
RAMOS.on("anim", (e, g0) => {
  const g = g0?.player ? g0 : AN.g;
  if (!e || !g || AN.off) return;
  if (e.quem === "montaria") {
    const r = e.a && g.fauna.rigs.get(e.a);
    if (r?.fv2) anBichoToca(r, e.a, e.tipo, e.dur, e.alvo);
    return;
  }
  const ch = g.player.char, d = e.dur;
  switch (e.tipo) {
    case "arco_puxa": {
      const S = anEstado(ch);
      if (g.combat.drawing) return;
      S.puxa = 0;
      S.puxaDur = S.puxaT = d || 0.8;
      return;
    }
    case "arco_solta":
      return anDispara(ch, "arco", 0.9);
    case "zarabatana":
    case "besta":
    case "espingarda":
    case "rifle":
      return anDispara(ch, e.tipo, 1, d > 0.4 ? d : void 0);
    case "comer":
      anExtra(ch, anEstado(ch), "comida");
      return anToca(ch, "comer", d || 1.3);
    default: {
      const f = AN_CLIPES[e.tipo] ? e.tipo : "oferecer", arma = f === anFamilia(ch.held), S = anEstado(ch);
      /* o golpe do Combat já tocou neste instante: não repete */
      if (AN_GOLPES.has(f) && S.act && S.act.arma && S.act.t < 0.12) return;
      return anToca(ch, f, d, { arma });
    }
  }
});
RAMOS.on("init", (g) => {
  AN.g = g;
  AN.dica = "";
  anEstado(g.player.char).local = true;
  for (const id in AN_ITENS) NET_MAO.add(id);
  g.player.syncHeld();
  const passo = g.step;
  g.step = function(dt) {
    passo.call(this, dt);
    try {
      anPasso(dt, this);
    } catch (e) {
      RAMOS.erro("animacoes", e);
    }
  };
}, 50);
RAMOS.on("para", () => {
  AN.redeas?.removeFromParent();
  AN.redeas = null;
  AN.g = null;
});
/** Fecha as poses. Precisa rodar DEPOIS do passo inteiro (doma antiga e cavalos mexem nos ossos no fim do passo,
 *  por fora do "tick" do núcleo), por isso o passo da própria partida é envolvido no init. */
function anPasso(dt, g) {
  if (AN.off) return;
  AN.dt = Math.min(dt, 0.1);
  AN.px = g.player.x;
  AN.pz = g.player.z;
  AN.longe = g.Q.dry ? 32 : 55;
  const m = MEC.sys?.mount, r = m && g.fauna.rigs.get(m.a);
  let sela = null;
  if (r?.saddle) {
    r.root.updateMatrixWorld(true);
    sela = r.saddle.getWorldPosition(AN.sela ??= new Vector3());
  }
  g.fauna.rigs.forEach(anBicho);
  if (sela && r.an?.sujo) {
    /* o bicho se mexeu por baixo: o cavaleiro vai junto */
    r.root.updateMatrixWorld(true);
    const p = r.saddle.getWorldPosition(AN_V[10]), c = g.player.char.root;
    c.position.add(p.sub(sela));
    c.rotation.x += r.body.rotation.x * 0.5;
  }
  anJogador(g, dt);
  anEscudo(g, AN.dt);
}

/* =====================================================================================================
 * 3. Bichos
 * ===================================================================================================== */
/* pálpebras e queixo nos bichos de quatro patas: escondidos até a hora de usar */
{
  const quad0 = fv2Quad, inst0 = fv2Instance;
  fv2Quad = function(B, s, P0, L) {
    quad0(B, s, P0, L);
    const P = Object.assign({}, P0, L.p ?? {}), [hw, hh, hd] = P.head.map((v) => v * s), T = fv2Texel(B.sp, L);
    const cel = (v) => clamp(Math.round(v / T), 1, 48), h = cel(hh), dark = cv2Mix(L.base, 0, 0.3);
    if (P.snout && !P.trunk && P.snout[2] >= 0.05) {
      const [sw, sh, sd] = P.snout.map((v) => v * s), y = (P.snoutY ?? -0.25) * hh, z0 = hd * 0.35 + hd / 2 - hd * 0.25;
      B.bone("jaw", "head", 0, y - sh * 0.12, z0);
      const len = sd + hd * 0.22;
      B.box("jaw", [0, -sh * 0.2, len / 2], [sw * 0.92, sh * 0.32, len], "solid", { c: cv2Mix(L.belly, 0, 0.12) });
      B.box("jaw", [0, -sh * 0.02, len * 0.47], [sw * 0.7, sh * 0.08, len * 0.86], "solid", { c: 10828614, ao: false });
      if (P.paw) for (const sx of [-1, 1]) B.box("jaw", [sx * sw * 0.34, sh * 0.1, len * 0.86], [sw * 0.13, sh * 0.3, sw * 0.13], "solid", { c: 15921892, ao: false });
    }
    if (L.frontEyes) {
      const w = cel(hw), ey = Math.round(h * (L.eyeY ?? 0.4)), ex = Math.max(0, Math.round(w * 0.22)), y = hh / 2 - (ey + 0.5) / h * hh;
      B.bone("lid", "head", 0, y, hd * 0.85);
      const n = w >= 9 ? 2 : 1, x = hw / 2 - (ex + n / 2) / w * hw;
      for (const sx of [-1, 1]) B.box("lid", [sx * x, 0, 0], [(n + 0.5) / w * hw, 1.5 / h * hh, 0.02 * s], "solid", { c: dark, ao: false });
    } else {
      const w = cel(hd), d = Math.max(0, Math.round(w * (L.eyeD ?? 0.28))), ey = Math.round((h - 1) * (L.eyeY ?? 0.38));
      B.bone("lid", "head", 0, hh / 2 - (ey + 0.5) / h * hh, hd * 0.85 - (d + 0.5) / w * hd);
      const n = L.eyeRing != null ? 3.2 : 2;
      B.box("lid", [0, 0, 0], [hw * 1.03, n / h * hh, n / w * hd], "solid", { c: dark, ao: false });
    }
  };
  fv2Instance = function(A) {
    const r = inst0(A);
    if (r.B.lid) r.B.lid.scale.setScalar(1e-3);
    return r;
  };
}
/** meia largura, meia altura e meio comprimento do tronco (uma vez por espécie) */
function anDim(A) {
  if (A.anDim) return A.anDim;
  const P = A.geo.attributes.position.array, I = A.geo.attributes.skinIndex.array, b = A.bones.findIndex((x) => x[0] === "body"), c = A.bones.findIndex((x) => x[0] === "chest"), o = A.bw.body;
  let w = 0.01, h = 0.01, l = 0.01;
  for (let i = 0; i < P.length / 3; i++) {
    const k = I[i * 4];
    if (k !== b && k !== c) continue;
    w = Math.max(w, Math.abs(P[i * 3] - o[0]));
    h = Math.max(h, Math.abs(P[i * 3 + 1] - o[1]));
    l = Math.max(l, Math.abs(P[i * 3 + 2] - o[2]));
  }
  return A.anDim = { w, h, l };
}
/** golpe natural de cada bicho; n = quantos golpes já deu (para alternar) */
function anGolpeDe(sp, K, n) {
  const pl = fv2PlanOf(sp);
  switch (pl) {
    case "felino":
      return n % 3 === 2 ? "mordida" : "patada";
    case "bovino":
    case "porco":
    case "cervideo":
      return "chifrada";
    case "equino":
    case "anta":
      return "pisada";
    case "tamandua":
      return "abraco";
    case "crocodilo":
    case "lagarto":
      return "bocada";
  }
  return K === "snake" ? "bote" : K === "bird" || K === "groundbird" ? "bicada" : K === "primate" ? "abraco" : "mordida";
}
function anBichoEstado(r, a) {
  let S = r.an;
  if (!S) S = r.an = { who: null, n: 0, tipo: "", q: -1, dur: 1, wind: 0, lado: 0, L: 0, dor: 0, sujo: false, vista: false, hurt: 0, m: 0 };
  if (S.who !== a) {
    if (S.sujo) anZera(r, S);
    S.who = a;
    S.q = -1;
    S.wind = 0;
    S.dor = 0;
    S.hurt = 0;
    S.n = a.id | 0;
    S.L = a.hp <= 0 && (a.deadT > 1.5 || a.looted) || a.state === "desacordado" ? 1 : 0;
    S.m = 0;
  }
  return S;
}
/** Dispara um golpe avulso (montaria, evento). O impacto cai na metade de dur. */
function anBichoToca(r, a, tipo, dur, alvo) {
  const S = anBichoEstado(r, a);
  if (tipo === "coice") {
    /* com alvo na frente, empina e pisa; atrás (ou sem alvo), coice com as patas de trás */
    const frente = alvo && (alvo.x - a.x) * Math.sin(a.face) + (alvo.z - a.z) * Math.cos(a.face) > 0;
    tipo = frente ? "pisada" : "coice";
  }
  if (r.fv2.meta.kind === "sprawl" && tipo === "mordida") tipo = "bocada";
  S.tipo = tipo;
  S.q = 0;
  S.dur = Math.max(0.25, dur || 0.7);
  S.n++;
  S.lado = S.n & 1;
}
/** devolve ao repouso os eixos que a animação de sempre não toca */
function anZera(r, S) {
  const B = r.body, k = r.fv2.meta.kind;
  B.position.x = B.position.z = 0;
  B.rotation.y = B.rotation.z = B.rotation.x = 0;
  if (k === "quad" || k === "groundbird" || k === "bird") for (const l of r.legs) l.rotation.y = l.rotation.z = 0;
  if (k === "sprawl") for (const l of r.legs) l.rotation.x = 0;
  if (r.neck) r.neck.rotation.z = 0;
  if (r.head) {
    r.head.rotation.z = 0;
    if (k === "sprawl") r.head.position.y = r.fv2.bw.head[1] - r.fv2.bw.body[1];
    if (k === "turtle" || k === "frog") r.head.position.z = r.fv2.bw.head[2] - r.fv2.bw.body[2];
  }
  if (r.chest) r.chest.rotation.y = r.chest.rotation.z = 0, r.chest.scale.x = 1;
  if (r.jaw && k === "quad") r.jaw.rotation.x = 0;
  if (r.B.lid) r.B.lid.scale.setScalar(1e-3);
  for (const s of r.segs) s.rotation.x = 0;
  S.sujo = false;
}
/* valores do golpe: prepara até A (q 0..0.36), dispara até B (0.5 = impacto), segura e volta */
const AN_FA = { pre: 0, s: 0, v: 0, w: 0 };
function anFase(q) {
  const F = AN_FA;
  F.pre = anSuave(q / 0.34);
  F.s = Math.pow(anFaixa(q, 0.37, 0.5), 1.6);
  F.v = 1 - anSuave(anFaixa(q, 0.6, 1));
  F.w = Math.min(1, q / 0.12) * F.v;
}
const anAB = (A, B) => (A * AN_FA.pre * (1 - AN_FA.s) + B * AN_FA.s) * AN_FA.v;
const anMix = (cur, val, w) => cur + (val - cur) * w;
function anBicho(r, a) {
  const A = r.fv2;
  if (!A) return;
  const S = r.an, ko = a.state === "desacordado" || a.tm && a.tm.ko, morto = a.hp <= 0;
  const ocioso = !(a.windT > 0) && !(a.hurtT > 0) && !ko && !morto;
  if (ocioso && (!S || S.who === a && S.q < 0 && !S.wind && S.L <= 0 && S.dor <= 0)) {
    if (S?.sujo) anZera(r, S);
    /* comendo de perto: abaixa a cabeça até o chão e mastiga */
    if (a.state === "comendo" && A.meta.kind === "quad" && r.v < 0.08 && Math.abs(a.x - AN.px) + Math.abs(a.z - AN.pz) < 30) anPasta(r, a);
    else if (S && S.m > 0) S.m = 0, r.jaw && A.meta.kind === "quad" && (r.jaw.rotation.x = 0);
    return;
  }
  if (Math.abs(a.x - AN.px) + Math.abs(a.z - AN.pz) > AN.longe * 1.4 && !morto && !ko) return;
  const Z = S && S.who === a ? S : anBichoEstado(r, a), dt = AN.dt, M = A.meta;
  Z.sujo = true;
  /* --- golpe: preso ao windT do combate --- */
  if (a.windT > 0 && !ko && !morto) {
    if (!Z.wind) {
      Z.tipo = anGolpeDe(a.sp, M.kind, Z.n++);
      Z.lado = Z.n & 1;
    }
    Z.wind = 1;
    Z.q = 0.5 * (1 - a.windT / (a.windMax || 0.5));
    Z.dur = 0.72;
  } else if (Z.q >= 0) {
    if (Z.wind) Z.q = Math.max(Z.q, 0.5), Z.wind = 0;
    Z.q += dt / Z.dur;
    if (Z.q >= 1) Z.q = -1;
  }
  if (ko || morto) Z.q = -1, Z.wind = 0;
  /* --- dano --- */
  if (a.hurtT > Z.hurt + 0.01) Z.dor = 1;
  Z.hurt = a.hurtT > 0 ? a.hurtT : 0;
  if (Z.dor > 0) Z.dor = Math.max(0, Z.dor - dt / 0.4);
  /* --- deitar (sono ou morte) --- */
  Z.L = anSobe(Z.L, ko || morto ? 1 : 0, dt / (morto ? 0.7 : ko ? 1.1 : 0.8));
  if (Z.q >= 0) anAtaca(r, a, Z, M);
  if (Z.dor > 0 && !morto) {
    const e = Math.sin(Math.PI * Math.min(1, Z.dor * 1.2)) * Z.dor;
    if (r.head) r.head.rotation.x -= 0.55 * e, r.head.rotation.z = 0.35 * e * (Z.lado ? 1 : -1);
    if (M.kind !== "fish" && M.kind !== "dolphin") {
      r.body.rotation.z += 0.16 * e * (Z.lado ? -1 : 1);
      r.body.position.y -= M.legLen * 0.14 * e || 0;
    } else r.body.rotation.y += 0.5 * e;
    if (M.kind === "quad") for (let i = 0; i < 4; i++) r.legs[i].rotation.x += (i < 2 ? -0.25 : 0.3) * e, r.knees[i] && (r.knees[i].rotation.x += 0.5 * e);
    if (r.jaw) r.jaw.rotation.x = Math.max(r.jaw.rotation.x, 0.6 * e);
  } else if (r.head && Z.q < 0) r.head.rotation.z = 0;
  if (Z.L > 0) anDeita(r, a, Z, M, morto);
}
/** pastar: focinho desce até o chão, queixo mastiga */
function anPasta(r, a) {
  const M = r.fv2.meta, S = anBichoEstado(r, a);
  S.m = Math.min(1, S.m + AN.dt * 1.5);
  const t = r.t, desce = anSuave(S.m) * (Math.sin(t * 0.35 + a.id) > -0.6 ? 1 : 0.25);
  S.g = (S.g ?? 0) + (desce - (S.g ?? 0)) * Math.min(1, AN.dt * 3);
  if (r.neck && !M.neckLong) {
    const k = M.legLen / (M.headRest[2] * 1.5 + 0.01);
    r.neck.rotation.x = Math.max(r.neck.rotation.x, S.g * clamp(0.35 + k * 0.35, 0.4, 0.95));
    r.chest.rotation.x += S.g * 0.1;
  }
  if (r.jaw) r.jaw.rotation.x = 0.1 + 0.16 * Math.max(0, Math.sin(t * 9 + a.id)) * S.m;
}
function anAtaca(r, a, S, M) {
  const s = a.sp.size, B = r.body, L = r.legs, K = r.knees, q = S.q, F = AN_FA, t = r.t;
  anFase(q);
  const w = F.w, sx = S.lado ? 1 : -1, quad = M.kind === "quad";
  if (quad) {
    /* tira o "empinar" antigo do combate; aqui o corpo é de cada golpe */
    B.rotation.x = 0;
    const nk = r.neck, hd = r.head, ch = r.chest, l = M.legLen;
    let bx = 0, cy = 0, nx = 0, hx = 0, jaw = 0, py = 0, pz = 0;
    switch (S.tipo) {
      case "patada": {
        const i = S.lado, o = 1 - i;
        bx = anAB(-0.34, -0.02);
        py = anAB(0.3, 0) * l;
        pz = anAB(-0.06, 0.24) * s;
        cy = anAB(sx * 0.32, -sx * 0.42);
        nx = anAB(0.12, 0.05);
        hx = anAB(0.1, 0.05);
        jaw = anAB(0.55, 0.7);
        L[i].rotation.x = anMix(L[i].rotation.x, anAB(-1.75, -1.05), w);
        L[i].rotation.z = anAB(sx * 0.75, -sx * 0.7);
        K[i].rotation.x = anMix(K[i].rotation.x, anAB(0.6, 0.05), w);
        L[o].rotation.x = anMix(L[o].rotation.x, -bx + anAB(0.1, -0.35), w);
        for (let j = 2; j < 4; j++) L[j].rotation.x = anMix(L[j].rotation.x, -bx + anAB(-0.25, 0.45), w), K[j].rotation.x = anMix(K[j].rotation.x, anAB(0.55, 0.05), w);
        break;
      }
      case "mordida":
        bx = anAB(0.08, -0.1);
        py = anAB(-0.16, 0.1) * l;
        pz = anAB(-0.12, 0.26) * s;
        nx = anAB(-0.45, 0.32);
        hx = anAB(-0.25, 0.12);
        jaw = q < 0.5 ? 0.95 * F.pre * (1 - anFaixa(q, 0.45, 0.5)) : 0.08;
        for (let j = 0; j < 4; j++) L[j].rotation.x = anMix(L[j].rotation.x, j < 2 ? anAB(-0.35, 0.35) : anAB(-0.3, 0.5), w), K[j].rotation.x = anMix(K[j].rotation.x, anAB(0.5, 0.05), w);
        if (q > 0.5) cy = Math.sin((q - 0.5) * 42) * 0.18 * F.v;
        break;
      case "chifrada":
        bx = anAB(0.16, -0.14);
        py = anAB(-0.12, 0.08) * l;
        pz = anAB(-0.14, 0.26) * s;
        nx = anAB(0.6, -0.45);
        hx = anAB(0.55, -0.4);
        jaw = anAB(0, 0.3);
        for (let j = 0; j < 4; j++) L[j].rotation.x = anMix(L[j].rotation.x, j < 2 ? anAB(-0.4, 0.4) : anAB(-0.3, 0.55), w), K[j].rotation.x = anMix(K[j].rotation.x, anAB(0.45, 0.05), w);
        if (q < 0.3) {
          /* raspa o chão com uma pata antes de ir */
          const e = Math.sin(q / 0.3 * Math.PI * 2);
          L[S.lado].rotation.x = -0.35 + 0.5 * e;
          K[S.lado].rotation.x = 0.7 * Math.max(0, -e);
        }
        break;
      case "pisada":
        bx = anAB(-0.75, -0.02);
        py = anAB(0.62, 0) * l;
        pz = anAB(-0.05, 0.12) * s;
        nx = anAB(0.2, 0.1);
        hx = anAB(0.3, 0.15);
        jaw = anAB(0.4, 0.2);
        for (let j = 0; j < 2; j++) L[j].rotation.x = anMix(L[j].rotation.x, anAB(j === S.lado ? -1.15 : -0.75, -0.3), w), K[j].rotation.x = anMix(K[j].rotation.x, anAB(1.5, 0.05), w);
        for (let j = 2; j < 4; j++) L[j].rotation.x = anMix(L[j].rotation.x, -bx * 0.95 + anAB(-0.2, 0.05), w), K[j].rotation.x = anMix(K[j].rotation.x, anAB(0.3, 0), w);
        break;
      case "coice":
        bx = anAB(-0.1, 0.5);
        py = anAB(-0.08, 0.28) * l;
        nx = anAB(-0.1, 0.35);
        for (let j = 0; j < 2; j++) L[j].rotation.x = anMix(L[j].rotation.x, -bx, w);
        for (let j = 2; j < 4; j++) L[j].rotation.x = anMix(L[j].rotation.x, anAB(-0.75, 1.15), w), K[j].rotation.x = anMix(K[j].rotation.x, anAB(1.2, 0), w);
        break;
      case "abraco":
        bx = anAB(-0.95, -0.7);
        py = anAB(0.75, 0.6) * l;
        pz = anAB(-0.1, 0.12) * s;
        nx = anAB(0.5, 0.4);
        for (let j = 0; j < 2; j++) {
          const u = j ? 1 : -1;
          L[j].rotation.x = anMix(L[j].rotation.x, anAB(-0.9, -0.7), w);
          L[j].rotation.z = anAB(u * 0.95, -u * 0.45);
          K[j].rotation.x = anMix(K[j].rotation.x, anAB(-0.2, -0.5), w);
        }
        for (let j = 2; j < 4; j++) L[j].rotation.x = anMix(L[j].rotation.x, -bx * 0.9, w);
        break;
      case "rugido":
        bx = -0.12 * w;
        nx = -0.35 * w;
        hx = -0.25 * w;
        jaw = 0.95 * w;
        cy = Math.sin(t * 40) * 0.025 * w;
        break;
      default: /* investida */
        bx = 0.1 * w;
        nx = 0.45 * w;
        hx = 0.3 * w;
        pz = anAB(-0.05, 0.2) * s;
    }
    B.rotation.x = bx;
    B.position.y += py;
    B.position.z = pz;
    if (ch) ch.rotation.y = cy;
    if (nk) nk.rotation.x = anMix(nk.rotation.x, nx - bx * 0.6, w), nk.rotation.y = anMix(nk.rotation.y, -cy * 0.8, w);
    if (hd) hd.rotation.x = anMix(hd.rotation.x, hx - bx * 0.3, w), hd.rotation.y = anMix(hd.rotation.y, 0, w);
    if (r.jaw) r.jaw.rotation.x = jaw;
    for (let e = 0; e < r.ears.length; e++) r.ears[e].rotation.x = -0.7 * w;
    if (r.tails[0]) r.tails[0].rotation.x = anMix(r.tails[0].rotation.x, 0.15, w * 0.8);
    return;
  }
  switch (M.kind) {
    case "sprawl": {
      B.rotation.x = 0;
      if (S.tipo === "rabada") {
        const g = anAB(sx * 0.35, -sx * 0.6);
        B.rotation.y = g;
        for (let i = 0; i < r.segs.length; i++) r.segs[i].rotation.y = anMix(r.segs[i].rotation.y, anAB(sx * 0.4, -sx * 0.42), w);
        r.head.rotation.y = -g * 0.8;
        break;
      }
      const agita = q > 0.5 ? Math.sin((q - 0.5) * 48) * 0.5 * F.v : 0;
      B.rotation.x = anAB(-0.14, -0.04);
      B.position.y += anAB(0.35, 0.3) * M.legLen;
      B.position.z = anAB(-0.05, 0.17) * s;
      B.rotation.y = anAB(sx * 0.18, -sx * 0.06) + agita * 0.18;
      r.head.rotation.x = anAB(-0.42, 0.04);
      r.head.rotation.y = anMix(r.head.rotation.y, anAB(-sx * 0.18, 0) + agita * 0.6, w);
      r.head.rotation.z = agita * 0.6;
      if (r.jaw) r.jaw.rotation.x = S.tipo === "rugido" ? 0.7 * w : q < 0.5 ? 0.95 * F.pre * (1 - anFaixa(q, 0.45, 0.5)) : 0.06;
      for (let i = 0; i < r.segs.length; i++) r.segs[i].rotation.y = anMix(r.segs[i].rotation.y, anAB(sx * 0.3, -sx * 0.16) - agita * 0.25, w);
      for (let i = 0; i < 4; i++) L[i].rotation.y = anMix(L[i].rotation.y, (i % 2 ? 1 : -1) * (i < 2 ? 1 : -1) * anAB(-0.4, 0.55), w);
      break;
    }
    case "snake": {
      const n = r.segs.length, seg = s * 0.92 / n, sobe = anAB(0.75, 0.3), g = r.segs;
      B.rotation.x = 0;
      B.position.y += 2.4 * seg * Math.sin(sobe);
      B.position.z = anAB(-0.12, 0.13) * s;
      g[0].rotation.x = -sobe * 0.6, g[1].rotation.x = -sobe * 0.4, g[3].rotation.x = sobe * 0.6, g[4].rotation.x = sobe * 0.4;
      for (let i = 1; i < 7; i++) g[i].rotation.y = anMix(g[i].rotation.y, anAB((i % 4 < 2 ? 1 : -1) * 0.95, 0), w);
      if (s > 3 && q > 0.5) {
        /* sucuri: depois da mordida o corpo se fecha em volta */
        const e = Math.sin(Math.PI * anFaixa(q, 0.5, 1));
        for (let i = 1; i < 10; i++) g[i].rotation.y += 0.55 * e * sx;
      }
      r.head.rotation.x = anAB(-0.35, 0.15);
      r.head.rotation.y = anMix(r.head.rotation.y, 0, w);
      if (r.B.tongue) r.B.tongue.scale.z = 1;
      break;
    }
    case "groundbird":
    case "bird": {
      const voa = a.state === "voando";
      B.rotation.x = voa ? anAB(-0.35, -0.75) : anAB(-0.2, 0.45);
      B.position.z = anAB(-0.08, 0.2) * s;
      if (r.neck) r.neck.rotation.x = anMix(r.neck.rotation.x, anAB(-0.55, 0.85), w);
      if (r.head) r.head.rotation.x = anMix(r.head.rotation.x, anAB(-0.35, 0.5), w), r.head.rotation.y = anMix(r.head.rotation.y, 0, w);
      if (voa) for (const l of L) l.rotation.x = anAB(0.2, -1.1);
      else if (M.kind === "groundbird") for (const l of L) l.rotation.x -= B.rotation.x;
      break;
    }
    case "primate":
      B.rotation.x = anAB(-0.3, 0.45);
      B.position.z = anAB(-0.05, 0.2) * s;
      for (let i = 0; i < 2; i++) {
        L[i].rotation.x = anMix(L[i].rotation.x, anAB(-2.7, -1.1), w);
        K[i].rotation.x = anMix(K[i].rotation.x, anAB(-0.7, -0.1), w);
      }
      if (r.head) r.head.rotation.x = anAB(-0.2, -0.2);
      break;
    case "fish":
    case "dolphin":
    case "ray":
      B.position.z = anAB(-0.14, 0.3) * s;
      if (r.jaw) r.jaw.rotation.x = q < 0.5 ? 0.6 * F.pre : 0;
      if (r.segs[0]) r.segs[0].rotation[M.kind === "dolphin" ? "x" : "y"] = anAB(0.5 * sx, -0.35 * sx);
      break;
    default:
      B.rotation.x = anAB(-0.35, 0.12);
      B.position.z = anAB(-0.08, 0.2) * s;
      if (r.head && (M.kind === "turtle" || M.kind === "frog")) r.head.position.z = r.fv2.bw.head[2] - r.fv2.bw.body[2] + anAB(-0.05, 0.08) * s;
  }
}
/** Deitar de lado (sono: respira devagar; morte: parado). S.L vai de 0 a 1. */
function anDeita(r, a, S, M, morto) {
  const B = r.body, D = anDim(r.fv2), L = r.legs, K = r.knees, l = S.L, t = r.t, lado = a.id & 1 ? 1 : -1;
  const ajoelha = Math.sin(Math.PI * anFaixa(l, 0, 0.7)), e = Math.pow(anSuave(anFaixa(l, 0.22, 1)), 1.25);
  const ar = morto ? 0 : Math.sin(t * 1.5 + a.id), lid = r.B.lid;
  if (lid) lid.scale.setScalar(l > 0.55 ? 1 : 1e-3);
  if (r.jaw && M.kind === "quad") r.jaw.rotation.x = morto ? 0.22 * e : 0.05 + 0.03 * ar;
  switch (M.kind) {
    case "quad": {
      B.rotation.z = lado * 1.5 * e;
      B.rotation.x = 0.22 * ajoelha * (1 - e);
      B.rotation.y = 0;
      B.position.z = 0;
      B.position.y = lerp(M.bodyY - ajoelha * M.legLen * 0.35, D.w * 0.98, e);
      if (r.chest) r.chest.rotation.x = r.chest.rotation.y = 0, r.chest.scale.x = 1 + (morto ? 0 : 0.035 + 0.035 * ar) * e;
      for (let i = 0; i < 4; i++) {
        const cima = (i % 2 ? 1 : -1) === lado, f = i < 2;
        L[i].rotation.x = anMix(L[i].rotation.x, (f ? -0.45 : 0.4) + (cima ? 0.22 : -0.1), l) - (f ? 0.5 * ajoelha * (1 - e) : 0);
        L[i].rotation.z = (cima ? -lado * 0.42 : 0) * e;
        if (K[i]) K[i].rotation.x = anMix(K[i].rotation.x, f ? 0.6 : 0.35, l) + (f ? 1.1 : 0.5) * ajoelha * (1 - e);
      }
      /* pescoço e cabeça caem até encostar no chão */
      if (r.neck) r.neck.rotation.x = anMix(r.neck.rotation.x, M.neckLong ? 0.45 : 0.1, e), r.neck.rotation.y = anMix(r.neck.rotation.y, lado * -0.24, e);
      if (r.head) r.head.rotation.x = anMix(r.head.rotation.x, 0.12, e), r.head.rotation.y = anMix(r.head.rotation.y, lado * -0.12, e), r.head.rotation.z = 0;
      for (let i = 0; i < r.tails.length; i++) r.tails[i].rotation.x = anMix(r.tails[i].rotation.x, i ? 0.05 : -0.1, e), r.tails[i].rotation.y = anMix(r.tails[i].rotation.y, lado * (i ? 0.05 : 0.22), e);
      break;
    }
    case "sprawl": {
      /* dormindo: barriga no chão e patas abertas; morto: de barriga para cima */
      const v = morto ? e : 0;
      B.rotation.set(0, 0, lado * Math.PI * 0.96 * v);
      B.position.z = 0;
      B.position.y = lerp(M.bodyY, D.h * (morto ? 1 : 0.95) + (morto ? Math.sin(Math.PI * v) * D.w * 0.7 : 0.02 * D.h * ar), e);
      r.head.rotation.x = 0.05 * e;
      r.head.rotation.y *= 1 - e;
      r.head.rotation.z = 0;
      if (r.jaw) r.jaw.rotation.x = morto ? 0.35 * e : 0;
      for (let i = 0; i < 4; i++) {
        const u = i % 2 ? 1 : -1;
        L[i].rotation.y = anMix(L[i].rotation.y, u * (i < 2 ? 0.5 : 0.7), e);
        L[i].rotation.z = anMix(L[i].rotation.z, morto ? u * -0.25 : u * 0.42, e);
      }
      for (let i = 0; i < r.segs.length; i++) r.segs[i].rotation.y = anMix(r.segs[i].rotation.y, lado * 0.16, e);
      break;
    }
    case "groundbird":
    case "bird": {
      if (a.y > (AN.g?.world.hf.H(a.x, a.z) ?? 0) + 0.6 && morto) return;
      B.rotation.z = lado * 1.35 * e;
      B.rotation.x = 0;
      B.position.y = lerp(M.bodyY, D.w, e);
      if (morto) for (let i = 0; i < r.wings.length; i++) {
        /* asas dobradas junto do corpo */
        r.wings[i].quaternion.slerp(FV2_QF[i], e);
        r.wings[i].scale.z = 1 - 0.4 * e;
        if (r.hands[i]) r.hands[i].quaternion.slerp(FV2_QI, e);
      }
      for (let i = 0; i < L.length; i++) L[i] && (L[i].rotation.x = anMix(L[i].rotation.x, i ? 0.5 : 0.15, e));
      if (r.neck) r.neck.rotation.x = anMix(r.neck.rotation.x, 0.9, e);
      break;
    }
    case "primate":
      B.rotation.x = -1.45 * e;
      B.rotation.z = 0;
      B.position.y = lerp(M.bodyY, D.l * 1.05 + 0.01 * ar * a.sp.size, e);
      for (let i = 0; i < 4; i++) L[i].rotation.x = anMix(L[i].rotation.x, i < 2 ? -0.15 : -0.1, e), L[i].rotation.z = (i % 2 ? 1 : -1) * (i < 2 ? 0.9 : 0.3) * e, K[i].rotation.x = anMix(K[i].rotation.x, i < 2 ? -0.3 : 0.4, e);
      break;
    case "fish":
    case "dolphin":
    case "ray":
      if (!morto) B.rotation.z = lado * (1.2 + 0.1 * ar) * e;
      break;
    case "snake":
      if (morto) B.rotation.z = Math.PI * e;
      else B.rotation.z = 0;
      break;
    default:
      if (!morto) B.rotation.z = lado * 1.35 * e, B.position.y = lerp(M.bodyY, D.w, e);
  }
}
/* ==== fim [animacoes] ==== */
