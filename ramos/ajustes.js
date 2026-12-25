/* =====================================================================================================
 * ramo ajustes: um mapa só, controles como no Minecraft, árvore cortada some inteira, bichos nadam de verdade
 * ===================================================================================================== */

/* ---------- 1. Mapa: só a ilha. Vale e serra continuam no código para abrir mundos salvos antigos. ---------- */
Menus.prototype.selectMap = function(onPick) {
  const m = MAPS.find((x) => x.id === "ilha");
  perfPrecompute(m);
  onPick(m);
};

/* ---------- 2. Controles: Shift agacha (e mergulha), dois toques no W correm até soltar o W ---------- */
const CTL = {
  corre: false,
  ult: -1e9,
  JANELA: 320,
  aperta(t) {
    if (t - this.ult < this.JANELA) this.corre = true;
    this.ult = t;
  },
  /** "Correr" é a tecla virtual do botão de correr do celular. */
  correr(inp) {
    if (!inp.down("KeyW")) this.corre = false;
    return this.corre || inp.down("Correr");
  },
  agachar(inp) {
    return inp.down("ShiftLeft") || inp.down("ShiftRight") || inp.down("ControlLeft") || inp.down("ControlRight");
  }
};
addEventListener("keydown", (e) => {
  if (e.code === "KeyW" && !e.repeat && e.target?.tagName !== "INPUT") CTL.aperta(e.timeStamp);
});
addEventListener("blur", () => CTL.corre = false);
MB_ACT.run.k = "Correr";

/* ---------- 3. Árvores: cortada, some por inteiro (sem toco) e volta no mesmo lugar ---------- */
{
  /* não brota em cima de gente nem de construção: espera mais um pouco */
  const ocupado = (w, n) => Math.hypot(n.x - w.fw_x, n.z - w.fw_z) < n.r + 2 || IL.mundo?.limpo(n.x, n.z, 0.45) || w.pbs.some((b) => Math.hypot(b.x - n.x, b.z - n.z) < PB[b.kind].r + n.r + 0.5) || !!w.bs?.pointIn && (w.bs.pointIn(n.x, n.y + 0.4, n.z, n.r + 0.5) || w.bs.pointIn(n.x, n.y + 2, n.z, n.r + 0.5));
  const rg = World.prototype.regen;
  World.prototype.regen = function(dt) {
    const p = RAMOS_AJ_G?.player;
    this.fw_x = p?.x ?? 1e9;
    this.fw_z = p?.z ?? 1e9;
    for (const n of this.nodes) if (n.type === "tree" && n.amt < 1 && n.regenT <= dt && ocupado(this, n)) n.regenT = dt + 8;
    rg.call(this, dt);
    /* as árvores de paisagem também voltam; as tiradas por uma construção (sem regenT) não */
    for (const n of this.deco) {
      if (n.amt >= 1 || !(n.regenT > 0)) continue;
      n.regenT -= dt;
      if (n.regenT > 0) continue;
      if (ocupado(this, n)) n.regenT = 8;
      else {
        n.amt = n.max ?? 1;
        this.changed.add(n);
      }
    }
  };
}
let RAMOS_AJ_G = null;

/* ---------- 4. Nado ---------- */
/* velocidade nadando (m/s); quem não está aqui nada devagar */
const NADO_VEL = { anta: 4.4, capivara: 3.6, bufalo: 3, onca: 3.8, onca_parda: 3, jaguatirica: 2.4, cervo_pantanal: 3.2, cachorro_vinagre: 2.8 };
/* estes entram na água por gosto, não só para atravessar */
const NADO_GOSTA = { anta: 0.4, capivara: 0.45, bufalo: 0.3, onca: 0.2, cervo_pantanal: 0.25, cachorro_vinagre: 0.2 };
const NADO_AR = new Set(["ave", "aveGrande", "primata", "preguica", "golfinho", "peixeBoi", "peixe", "peixeGrande", "peixeEletrico", "serpente", "formiga"]);
const NADO_CALA = {};
/** bicho de terra que o nado controla (peixes, botos, cobras-d'água, aves e macacos têm o próprio) */
const nadoTerra = (sp) => sp.habitat !== "agua" && !NADO_AR.has(sp.plan) && !NADO_AR.has(sp.ai) && sp.id !== "ariranha";
/** atravessa água funda por conta própria? */
const nadoPode = (sp) => sp.plan === "crocodilo" || nadoTerra(sp) && sp.size >= 0.7 && fv2PlanOf(sp) !== "ave";
/** quanto do corpo fica embaixo d'água, medido do pé até a linha da água: quase todo o tronco; cabeça e dorso ficam fora */
function nadoCala(a) {
  const c = NADO_CALA[a.sp.id];
  if (c) return c;
  const A = RAMOS_AJ_G?.fauna.rigs.get(a)?.fv2;
  if (!A) return a.sp.size * 0.36;
  const M = A.meta, h = anDim(A).h;
  return NADO_CALA[a.sp.id] = M.kind === "sprawl" ? M.bodyY * 0.6 + h * 0.25 : M.bodyY + h * 0.35;
}
const nadoFundo = (a) => nadoCala(a) - 0.05;
/** altura do corpo boiando, com o balanço da água. A superfície vem da profundidade: serve no mar, no rio e no planalto. */
function nadoAlvo(a, hf) {
  const sup = hf.H(a.x, a.z) + hf.waterDepth(a.x, a.z);
  a.nadoT = a.nadoT ?? a.id * 1.7;
  return sup - nadoCala(a) + Math.sin(a.nadoT * 1.9) * Math.min(0.045, nadoCala(a) * 0.12);
}
/** freio da água: vadeando perde força aos poucos; nadando, a velocidade é a do nado */
function nadoFreio(a, w, v) {
  if (!nadoTerra(a.sp) || a.sp.plan === "crocodilo") return v;
  const d = w.hf.waterDepth(a.x, a.z), f = nadoFundo(a);
  if (d < 0.2) return v;
  const n = NADO_VEL[a.sp.id] ?? 1.5 + Math.min(1.2, a.sp.size * 0.6);
  return d >= f ? Math.min(v, n) : Math.min(v, lerp$1(Math.max(v, n), n, (d - 0.2) / Math.max(0.05, f - 0.2)));
}
{
  const u0 = updateAnimal;
  updateAnimal = function(a, dt, hour, w) {
    const y0 = a.y;
    u0(a, dt, hour, w);
    const sp = a.sp;
    if (a.state === "desacordado" || !nadoTerra(sp) || MEC.sys?.mount?.a === a) return;
    const hf = w.hf, d = hf.waterDepth(a.x, a.z);
    if (d < 0.3) {
      a.nadoV = 0;
      if (a.inWater) a.inWater = false;
      return;
    }
    const H = hf.H(a.x, a.z);
    if (a.hp <= 0) {
      /* morto: afunda devagar até boiar de lado */
      a.y = Math.max(H, Math.max(y0 - 0.5 * dt, H + d - nadoCala(a) - 0.1));
      return;
    }
    const nada = d > nadoFundo(a);
    a.inWater = nada;
    if (!nada) {
      a.nadoV = 0;
      a.y = H;
      return;
    }
    /* empuxo: a água empurra para a linha de flutuação e amortece; quem cai afunda um pouco e volta */
    a.nadoT = (a.nadoT ?? a.id * 1.7) + dt;
    const alvo = Math.max(H, nadoAlvo(a, hf));
    if (dt > 0.12 || Math.abs(y0 - alvo) > 4) {
      a.y = alvo;
      a.nadoV = 0;
      return;
    }
    a.nadoV = (a.nadoV ?? 0) + ((alvo - y0) * 26 - (a.nadoV ?? 0) * 6) * dt;
    a.y = Math.max(H, y0 + a.nadoV * dt);
  };
  /* passeio: quem gosta de água escolhe, às vezes, um ponto dentro dela */
  const pw = pickWander;
  pickWander = function(a, w, radius) {
    const g = NADO_GOSTA[a.sp.id];
    if (g && a.rng() < g) for (let k = 0; k < 8; k++) {
      const an = a.rng() * TAU, r = 4 + a.rng() * Math.max(14, radius), x = a.homeX + Math.cos(an) * r, z = a.homeZ + Math.sin(an) * r, d = w.hf.waterDepth(x, z);
      if (d > 0.5 && d < 4) {
        a.wp = [x, z];
        return;
      }
    }
    pw(a, w, radius);
  };
  /* pose: cachorrinho. Patas remando por baixo, cabeça erguida, rabo esticado na água. */
  const q0 = fv2AnimQuad;
  fv2AnimQuad = function(r, a, dt, dd, M) {
    q0(r, a, dt, dd, M);
    const k = r.nado = fv2Ease(r.nado ?? 0, a.inWater && a.state !== "desacordado" ? 1 : 0, Math.min(1, dt * 5));
    if (k < 0.02) return;
    r.nadoP = ((r.nadoP ?? 0) + dt * (0.75 + Math.min(1, r.v / 3) * 0.75) / Math.max(0.7, Math.sqrt(a.sp.size))) % 1;
    for (let i = 0; i < r.legs.length; i++) {
      const p = (r.nadoP + FV2_TROT[i]) * TAU, L = r.legs[i], tras = i > 1;
      L.rotation.x = lerp$1(L.rotation.x, (tras ? 0.35 : -0.45) + Math.sin(p) * (tras ? 0.5 : 0.62), k);
      if (r.knees[i]) r.knees[i].rotation.x = lerp$1(r.knees[i].rotation.x, 0.35 + Math.max(0, -Math.cos(p)) * 0.95, k);
    }
    const P = r.nadoP * TAU;
    r.body.position.y = lerp$1(r.body.position.y, M.bodyY + Math.sin(P * 2) * 0.012 * a.sp.size, k);
    r.body.rotation.x = lerp$1(r.body.rotation.x, -0.13, k);
    r.body.rotation.z += Math.sin(P) * 0.045 * k;
    if (r.neck) r.neck.rotation.x = lerp$1(r.neck.rotation.x, -0.22, k);
    if (r.head) r.head.rotation.x = lerp$1(r.head.rotation.x, r.neck ? 0.25 : -0.12, k);
    for (let i = 0; i < r.tails.length; i++) {
      r.tails[i].rotation.x = lerp$1(r.tails[i].rotation.x, i ? 0 : 0.12, k);
      r.tails[i].rotation.y = lerp$1(r.tails[i].rotation.y, Math.sin(P - i * 0.7) * 0.3, k);
    }
  };
}
/* ondinhas: anéis que nascem no peito de quem nada e se abrem para trás */
const NADO_ONDA = { l: [], i: 0, t: 0, geo: null };
RAMOS.on("init", (g) => {
  RAMOS_AJ_G = g;
  CTL.corre = false;
  const N = g.Q.dry ? 8 : 18;
  if (!NADO_ONDA.geo) {
    const o = NADO_ONDA.geo = new BufferGeometry(), v = [], ix = [], S = 18;
    for (let i = 0; i <= S; i++) {
      const a = i / S * TAU;
      v.push(Math.cos(a), 0, Math.sin(a), Math.cos(a) * 0.86, 0, Math.sin(a) * 0.86);
      if (i < S) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    o.setAttribute("position", new Float32BufferAttribute(v, 3));
    o.setIndex(ix);
  }
  NADO_ONDA.l = [];
  for (let i = 0; i < N; i++) {
    const m = new Mesh(NADO_ONDA.geo, new MeshBasicMaterial({ color: 15399935, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }));
    m.visible = false;
    m.renderOrder = 3;
    m.vida = 0;
    g.gfx.scene.add(m);
    NADO_ONDA.l.push(m);
  }
});
RAMOS.on("tick", (dt, g) => {
  const O = NADO_ONDA;
  for (const m of O.l) {
    if (!(m.vida > 0)) continue;
    m.vida -= dt / 1.5;
    if (m.vida <= 0) {
      m.visible = false;
      continue;
    }
    const e = 1 - m.vida;
    m.scale.set(m.tam * (0.45 + e * 1.5), 1, m.tam * (0.45 + e * 1.5));
    m.material.opacity = 0.42 * m.vida * Math.min(1, e * 6);
  }
  if ((O.t -= dt) > 0) return;
  O.t = 0.12;
  const p = g.player;
  for (const a of g.world.animals) {
    if (!a.inWater || a.hp <= 0 || !nadoTerra(a.sp) || a.state === "desacordado" || Math.abs(a.x - p.x) > 34 || Math.abs(a.z - p.z) > 34) continue;
    a.ondaT = (a.ondaT ?? 0) - 0.12;
    if (a.ondaT > 0) continue;
    const anda = a.speed > 0.3;
    a.ondaT = anda ? 0.36 : 1.1;
    const m = O.l[O.i = (O.i + 1) % O.l.length], f = anda ? a.sp.size * 0.3 : 0, hf = g.world.hf;
    m.position.set(a.x + Math.sin(a.face) * f, hf.H(a.x, a.z) + hf.waterDepth(a.x, a.z) + 0.03, a.z + Math.cos(a.face) * f);
    m.tam = 0.25 + a.sp.size * 0.4;
    m.vida = 1;
    m.visible = true;
  }
});
RAMOS.on("para", () => {
  for (const m of NADO_ONDA.l) m.removeFromParent(), m.material.dispose();
  NADO_ONDA.l = [];
  RAMOS_AJ_G = null;
});
