/* ==== [coordenador] ==== */
/* O que vale para o jogo inteiro: menos conta por quadro, menos triângulos longe e o evento "matou". Roda depois de todos os ramos. */
{
  /* Altura do chão nos mapas antigos: era ruído calculado em toda consulta (40% do passo). Agora cada ponto da grade
   * de meio metro é calculado uma vez, na primeira consulta depois do carregamento, e o resto é interpolação. */
  const P = ilHF.prototype, H0 = P.H;
  P.H = function(x, z) {
    const A = this.coA, n = this.coN;
    if (!A) return H0.call(this, x, z);
    const u = (x + this.coM) * 2, v = (z + this.coM) * 2;
    if (!(u >= 0 && v >= 0 && u < n - 1 && v < n - 1)) return H0.call(this, x, z);
    const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i;
    let p = A[k], q = A[k + 1], r = A[k + n], s = A[k + n + 1];
    if (p !== p) p = A[k] = H0.call(this, i / 2 - this.coM, j / 2 - this.coM);
    if (q !== q) q = A[k + 1] = H0.call(this, (i + 1) / 2 - this.coM, j / 2 - this.coM);
    if (r !== r) r = A[k + n] = H0.call(this, i / 2 - this.coM, (j + 1) / 2 - this.coM);
    if (s !== s) s = A[k + n + 1] = H0.call(this, (i + 1) / 2 - this.coM, (j + 1) / 2 - this.coM);
    return (p + (q - p) * a) * (1 - b) + (r + (s - r) * a) * b;
  };
}
/* Copas simples para longe: blocos de 2 m no lugar de 1 m. De 80 m em diante não se nota. */
const CO_COPA = { c_tropical: [crownTropical, 11, 1], c_emergente: [crownEmergente, 21, 1], c_palmeira: [crownPalm, 31, 0.8], c_araucaria: [crownAraucaria, 41, 1] };
const CO_LONGE = 88;
/* miudezas que somem de longe */
const CO_MIUDO = ["berries", "cipo_sono", "folhagem", "castanha", "clay"];
const CO_GEO = {};
function coCopa(k) {
  const [f, s, t] = CO_COPA[k.slice(0, -1)], v = f(s + k.at(-1) * 7), C = /* @__PURE__ */ new Map();
  for (const [x, y, z] of v) {
    const c = [x + 1 >> 1, y >> 1, z + 1 >> 1], q = c.join();
    C.set(q, { c, n: (C.get(q)?.n ?? 0) + 1 });
  }
  const min = k.startsWith("c_palm") ? 1 : 3;
  return voxMesh([...C.values()].filter((e) => e.n >= min).map((e) => e.c), t * 2, [-0.5, 0, -0.5]);
}
{
  /* árvore de enfeite derrubada: a altura zero deixava uma placa preta no chão */
  const tm = ilVeg0.prototype.treeMats;
  ilVeg0.prototype.treeMats = function(n) {
    const r = tm.call(this, n);
    if (n.deco && n.amt < 1) r.trunk.makeScale(0, 0, 0).setPosition(n.x, n.y - 5, n.z);
    return r;
  };
}
RAMOS.on("init", (g) => {
  const hf = g.world.hf, V = g.veg, Q = g.Q;
  if (!hf.ilha) {
    hf.coM = hf.cfg.half + 20;
    hf.coN = hf.coM * 4 + 1;
    hf.coA = new Float32Array(hf.coN * hf.coN).fill(NaN);
  }
  /* a máscara do mapa era refeita ponto a ponto, com um quadro novo a cada passo do jogador */
  g.fog.mask = function() {
    if (!this.dirty) return this.full;
    this.dirty = false;
    const c = this.coC ??= this.full.getContext("2d"), im = this.coI ??= c.createImageData(this.N, this.N), a = this.coU ??= new Uint32Array(im.data.buffer), s = this.seen;
    for (let i = 0; i < s.length; i++) a[i] = s[i] ? 0 : 0xeb0a0e08;
    c.putImageData(im, 0, 0);
    return this.full;
  };
  if (Q.dry) return;
  for (const k of V.kinds.keys()) if (CO_COPA[k.slice(0, -1)]) CO_GEO[k] ??= coCopa(k);
  const cull = V.cull;
  V.cull = function(x, z) {
    cull.call(this, x, z);
    for (const c of this.chunks.values()) {
      const longe = Math.hypot(c.cx - x, c.cz - z) > CO_LONGE;
      if (c.coL === longe && c.coN === c.meshes.size) continue;
      c.coL = longe;
      c.coN = c.meshes.size;
      for (const [k, m] of c.meshes) if (CO_GEO[k]) m.geometry = longe ? CO_GEO[k] : this.kinds.get(k).geo;
      for (const k of CO_MIUDO) {
        const m = c.meshes.get(k);
        if (m) m.visible = !longe;
      }
    }
  };
  /* sombra das copas: só as faces de fora (no Alto a copa desenha também as de dentro) */
  if (Q.fancyLeaves && g.perfShadows) for (const [k, p] of g.perfShadows.proxies) {
    const d = CO_COPA[k.slice(0, -1)];
    if (d) p.geometry = CO_GEO["s" + k] ??= voxMesh(d[0](d[1] + k.at(-1) * 7), d[2], [-0.5, 0, -0.5]);
  }
}, 40);
/* evento "matou": pelo jogador (golpe, tiro, veneno, montaria) ou por um bicho domado */
{
  const dano = Combat.prototype.damageAnimal, morde = MecSys.prototype.petBite;
  Combat.prototype.damageAnimal = function(a, d, o) {
    const vivo = a.hp > 0;
    dano.call(this, a, d, o);
    if (vivo && a.hp <= 0) RAMOS.emit("matou", a, this.g);
  };
  MecSys.prototype.petBite = function(a, t) {
    const vivo = t.hp > 0;
    morde.call(this, a, t);
    if (vivo && t.hp <= 0) RAMOS.emit("matou", t, this.g);
  };
}
/* cavalo rosilho: era cor-de-rosa; o de verdade é castanho-avermelhado com pelos brancos */
Object.assign(FV2_LOOK.cavalo_pantaneiro.variants.rosilho.look, { base: 9267290, spot: 11439498 });
/* ==== fim [coordenador] ==== */
