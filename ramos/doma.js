/* ==== [doma] ==== */
/* Doma por sono: dardo, flecha, cartucho, fumaça ou isca enchem a barra de sono; dormindo, o bicho come uma porção
 * a cada 20 s até a confiança chegar em 100%. Vale para todas as espécies. Também: utilidades dos bichos domados,
 * selas, 11 montarias com ataque próprio e o tamanho real de cada espécie.
 * Estende MecSys ([mecanicas]) e [cavalos]: a.tm = { torpor (sono), ko (dormindo), prog (confiança), eff (qualidade) }. */
const DM_MAX = 20;
/* o que cada dieta aceita (meia porção; a preferida vale inteira) */
const DM_DIETA = {
  carne: ["carne_crua", "peixe"],
  peixe: ["peixe", "carne_crua"],
  planta: ["capim", "folhas", "milho", "cenoura", "abobora", "frutas"],
  fruta: ["frutas", "milho", "abobora", "cenoura", "folhas", "castanha", "rapadura"],
  cavalo: ["milho", "cana", "rapadura", "capim"],
  inseto: ["insetos", "isca_minhoca", "ovo"],
  ovo: ["ovo", "insetos", "carne_crua", "frutas"]
};
/* id: [comida preferida, dieta, porções, para que serve, habilidades, modo especial de adormecer]
 * habilidades (todas genéricas, ver dmHabil): colhe [tipo de planta ou null, itens, segundos] · pega · alarme raio · radar [tipo, raio]
 * mapa raio · guarda raio · espanta [quem, raio] · carga casas · bando · sorte · fome · calma · cresce · luz · sono · distrai · ombro */
const DM_ESP = {
  onca: ["carne_crua", "carne", 6, "Luta ao seu lado, leva você e enxerga bichos à noite", { guarda: 16, radar: ["noite", 45] }],
  onca_parda: ["carne_crua", "carne", 4, "Caça ao seu lado e guarda a base", { guarda: 16 }],
  jaguatirica: ["carne_crua", "carne", 2, "Caça bichos pequenos e traz carne", { colhe: [null, ["carne_crua"], 200] }],
  cachorro_vinagre: ["carne_crua", "carne", 1, "Matilha: mais forte em grupo", { bando: 1, guarda: 14 }],
  lobo_guara: ["frutas", "fruta", 2, "Fareja plantas com fruta e mostra no mapa", { radar: ["planta", 50] }],
  bufalo: ["milho", "planta", 8, "Montaria que mais carrega peso", { carga: 24 }],
  anta: ["frutas", "planta", 5, "Montaria de mata e rio", { carga: 12 }],
  cavalo_pantaneiro: ["milho", "cavalo", 4, "Montaria mais rápida em terra", { carga: 6 }],
  cavalo: ["milho", "cavalo", 4, "Montaria rápida, corre em água rasa", { carga: 6 }],
  puruca: ["milho", "cavalo", 3, "Montaria pequena, não atola", { carga: 6 }],
  cervo_pantanal: ["capim", "planta", 3, "Montaria de brejo, pula alto", {}],
  ema: ["frutas", "fruta", 2, "Montaria de arrancada, bota ovo", { colhe: [null, ["ovo"], 300] }],
  tamandua: ["insetos", "inseto", 3, "Junta insetos e defende a base", { colhe: [null, ["insetos"], 80], guarda: 12, espanta: ["inseto", 14] }],
  tatu_canastra: ["insetos", "inseto", 3, "Cava pedra e às vezes minério", { colhe: [null, ["pedra", "pedra", "pedra", "minerio_cobre", "minerio_estanho"], 75], radar: ["pedra", 45] }],
  veado_mateiro: ["capim", "planta", 2, "Avisa quando há perigo", { alarme: 38 }],
  capivara: ["capim", "planta", 2, "Acalma: os bichos por perto gastam menos fome", { calma: 25 }],
  queixada: ["milho", "fruta", 2, "Bando de defesa", { bando: 1, guarda: 14 }],
  cateto: ["frutas", "fruta", 2, "Desenterra raízes e fibra", { colhe: [null, ["fibra", "fibra", "cipo_sono"], 90] }],
  jabuti: ["frutas", "fruta", 2, "Baú que anda (devagar)", { carga: 12 }],
  iguana: ["folhas", "planta", 1, "Colhe folhas e fibra", { colhe: ["bush", ["folhas", "fibra"], 60] }],
  jacuraru: ["ovo", "ovo", 1, "Acha ovos", { colhe: [null, ["ovo"], 260] }],
  paca: ["frutas", "fruta", 1, "Acha frutas", { colhe: ["bush", ["frutas"], 70] }],
  ourico: ["folhas", "planta", 1, "Solta espinhos para armas", { colhe: [null, ["espinho"], 120] }],
  cutia: ["castanha", "fruta", 1, "Enterra castanhas: as plantas por perto voltam mais rápido", { cresce: 16, colhe: [null, ["castanha"], 150] }],
  tatu: ["insetos", "inseto", 1, "Cava barro e pedra", { colhe: [null, ["barro", "pedra"], 70] }],
  tatu_bola: ["insetos", "inseto", 1, "Distrai quem ataca você", { distrai: 14 }],
  quati: ["frutas", "fruta", 1, "Pega flechas e itens caídos", { pega: 25 }],
  gamba: ["ovo", "ovo", 1, "Espanta cobras", { espanta: ["cobra", 16] }],
  macaco_aranha: ["frutas", "fruta", 1, "Colhe no alto das árvores", { colhe: ["tree", ["frutas", "castanha", "folhas"], 60] }],
  guariba: ["folhas", "planta", 2, "O ronco afasta predadores", { espanta: ["predador", 15] }],
  preguica: ["folhas", "planta", 2, "Vai no ombro e você gasta menos fome", { ombro: 1, fome: 0.35 }],
  macaco_prego: ["castanha", "fruta", 1, "Quebra coco e castanha", { colhe: ["tree", ["castanha"], 70] }],
  uacari: ["frutas", "fruta", 1, "Colhe frutas da mata alagada", { colhe: ["tree", ["frutas"], 70] }],
  sauim_coleira: ["frutas", "fruta", 1, "Vai no ombro e avisa perigo", { ombro: 1, alarme: 32 }],
  mico_leao: ["frutas", "fruta", 1, "Vai no ombro e dá sorte na coleta", { ombro: 1, sorte: 0.2 }],
  harpia: ["carne_crua", "carne", 2, "Ave de caça, ataca do alto", { guarda: 18, radar: ["bicho", 55] }],
  tuiuiu: ["peixe", "peixe", 1, "Pesca sozinho", { colhe: ["agua", ["peixe"], 110] }],
  urubu_rei: ["carne_crua", "carne", 1, "Mostra carcaças no mapa", { radar: ["carcaca", 60] }],
  mutum: ["milho", "fruta", 1, "Dá ovo e penas", { colhe: [null, ["ovo", "penas"], 200] }],
  arara: ["castanha", "fruta", 1, "Mostra o mapa em volta", { mapa: 65 }],
  arara_azul: ["castanha", "fruta", 1, "Voa longe e abre muito mapa", { mapa: 85 }],
  tucano: ["frutas", "fruta", 1, "Traz frutas da copa", { colhe: ["tree", ["frutas"], 80] }],
  jacu: ["frutas", "fruta", 1, "Alarme da base", { alarme: 42 }],
  cigana: ["folhas", "planta", 1, "O cheiro afasta insetos", { espanta: ["inseto", 16] }],
  garca: ["peixe", "peixe", 1, "Mostra onde tem peixe", { radar: ["peixe", 55] }],
  seriema: ["insetos", "inseto", 1, "Mata cobras perto da base", { guarda: 16, soCobra: 1 }],
  beija_flor: ["rapadura", "fruta", 1, "Faz as plantas crescerem", { cresce: 18 }, "fumaca"],
  jacare: ["peixe", "peixe", 7, "Montaria de rio e combate", { guarda: 14 }],
  sucuri: ["carne_crua", "carne", 5, "Guarda do rio, prende o inimigo", { guarda: 14, prende: 1 }],
  peixe_boi: ["capim", "planta", 6, "Montaria de mergulho longo", { carga: 12 }],
  boto: ["peixe", "peixe", 4, "Montaria mais rápida na água", { radar: ["peixe", 45] }],
  ariranha: ["peixe", "peixe", 3, "Pesca em família", { bando: 1, colhe: ["agua", ["peixe"], 90] }],
  pirarucu: ["peixe", "peixe", 3, "Criação: dá peixe", { colhe: [null, ["peixe"], 150] }],
  poraque: ["peixe", "peixe", 2, "Dá choque em quem ameaça na água", { guarda: 10, prende: 1 }],
  tracaja: ["frutas", "fruta", 1, "Bota ovo", { colhe: [null, ["ovo"], 260] }],
  arraia: ["peixe", "peixe", 1, "Armadilha viva no raso", { guarda: 7, colhe: [null, ["veneno"], 420] }],
  peixe: ["frutas", "fruta", 1, "Criação em tanque: dá peixe", { colhe: [null, ["peixe"], 120] }, "isca"],
  piranha: ["carne_crua", "carne", 1, "Fosso de defesa", { bando: 1, guarda: 9 }, "isca"],
  surucucu: ["carne_crua", "carne", 2, "Guarda da base, dá veneno", { guarda: 11, colhe: [null, ["veneno"], 200] }],
  cascavel: ["carne_crua", "carne", 1, "Alarme com chocalho, dá veneno", { alarme: 28, colhe: [null, ["veneno"], 280] }],
  jararaca: ["carne_crua", "carne", 1, "Dá veneno", { colhe: [null, ["veneno"], 280] }],
  coral: ["carne_crua", "carne", 1, "Dá veneno mais depressa", { colhe: [null, ["veneno"], 160] }],
  tarantula: ["insetos", "inseto", 1, "Dá teia, que vira corda", { colhe: [null, ["corda"], 180] }],
  sapo: ["insetos", "inseto", 1, "Perto dele o sonífero fica 15% mais forte", { sono: 0.15 }, "fumaca"],
  tucandeira: ["frutas", "fruta", 1, "Formigueiro de defesa", { guarda: 6 }, "fumaca"],
  besouro_tita: ["frutas", "fruta", 1, "Aduba: as plantas por perto voltam mais rápido", { cresce: 14 }, "fumaca"],
  morpho: ["frutas", "fruta", 1, "Ilumina de leve à noite", { luz: 5 }, "fumaca"],
  morcego_vampiro: ["carne_crua", "carne", 1, "Vigia noturno", { alarme: 40, soNoite: 1 }, "fumaca"],
  /* só na ilha */
  caranguejo: ["peixe", "peixe", 1, "Cava barro na areia", { colhe: [null, ["barro"], 80] }],
  escorpiao: ["insetos", "inseto", 1, "Guarda pequeno, dá veneno", { guarda: 8, colhe: [null, ["veneno"], 240] }],
  lagarto_fogo: ["carne_crua", "carne", 4, "Guarda de barriga em brasa, ilumina à noite", { guarda: 15, luz: 6 }]
};
/* tamanho real: [size novo, fator da altura (perna e tronco)]. Calculado do modelo medido: comprimento e altura no ombro
 * batem com a tabela do documento, com o personagem de 1,80 m. */
const DM_TAM = {
  onca: [2.1, 1], onca_parda: [1.516, 0.788], jaguatirica: [0.992, 0.835], cachorro_vinagre: [0.725, 1.02], lobo_guara: [1.225, 0.977],
  bufalo: [2.863, 0.8], anta: [2.159, 0.786], cavalo_pantaneiro: [1.903, 1.077], cavalo: [1.812, 1.075], puruca: [1.641, 1.083],
  cervo_pantanal: [2.14, 0.77], ema: [1.49, 1], tamandua: [1.173, 0.98], tatu_canastra: [1.287, 1.03], veado_mateiro: [1.353, 0.764],
  capivara: [1.366, 0.805], queixada: [1.313, 0.798], cateto: [1.075, 0.8], jabuti: [0.505, 1], iguana: [1.335, 1], jacuraru: [0.949, 1],
  paca: [0.798, 0.75], ourico: [0.62, 0.77], cutia: [0.643, 0.72], tatu: [0.611, 0.866], tatu_bola: [0.409, 1.08], quati: [0.72, 1.04],
  gamba: [0.511, 0.835], macaco_aranha: [0.803, 1], guariba: [0.803, 1], preguica: [0.702, 1], macaco_prego: [0.584, 1], uacari: [0.656, 1],
  sauim_coleira: [0.322, 1], mico_leao: [0.353, 1], harpia: [1.112, 1], tuiuiu: [1.704, 1], urubu_rei: [0.849, 1], mutum: [0.865, 1],
  arara: [1.019, 1], arara_azul: [0.996, 1], tucano: [0.504, 1], jacu: [0.792, 1], cigana: [0.737, 1], garca: [1.167, 1], seriema: [0.995, 1],
  beija_flor: [0.096, 1], jacare: [3.504, 1], sucuri: [4.925, 1], peixe_boi: [3.186, 1], boto: [2.353, 1], ariranha: [1.353, 1],
  pirarucu: [2.529, 1], poraque: [1.724, 1], tracaja: [0.454, 1], arraia: [0.566, 1], peixe: [0.918, 1], piranha: [0.333, 1],
  surucucu: [2.473, 1], cascavel: [1.379, 1], jararaca: [1.174, 1], coral: [0.774, 1], tarantula: [0.322, 1], sapo: [0.201, 1],
  besouro_tita: [0.168, 1], morcego_vampiro: [0.138, 1]
};
/* montarias: sela = item; dorso = altura da sela (m); larg = largura do corpo (m); abre = perna do cavaleiro.
 * golpe/especial: [tipo da animação, nome, dano, alcance, recarga, duração, fôlego, extra] */
const DM_MONTA = {
  cavalo_pantaneiro: { sela: "sela", dorso: 1.42, larg: 0.4, walk: 4.6, run: 12, swim: 2.6, jump: 6.6, stam: 130, turn: 2.5, raso: 0.75, golpe: ["coice", "Coice", 22, 1.9, 1.3, 0.6, 10, { volta: 1, kb: 3 }], esp: ["investida", "Arrancada", 18, 1.6, 7, 0.9, 26, { corre: 0.9 }] },
  cavalo: { sela: "sela", dorso: 1.35, larg: 0.38, walk: 4.5, run: 11, swim: 2.8, jump: 6.4, stam: 120, turn: 2.5, raso: 0.95, golpe: ["coice", "Coice", 20, 1.9, 1.3, 0.6, 10, { volta: 1, kb: 3 }], esp: ["investida", "Arrancada", 16, 1.6, 7, 0.9, 26, { corre: 0.9 }] },
  puruca: { sela: "sela_leve", dorso: 1.18, larg: 0.36, walk: 3.8, run: 8.6, swim: 2.4, jump: 5.6, stam: 110, turn: 2.8, raso: 1, golpe: ["coice", "Coice", 14, 1.7, 1.2, 0.55, 8, { volta: 1, kb: 2.4 }], esp: ["investida", "Arrancada", 12, 1.5, 7, 0.8, 22, { corre: 0.8 }] },
  bufalo: { sela: "sela_carga", dorso: 1.32, larg: 0.86, walk: 3, run: 6.8, swim: 4, swimRun: 4.6, jump: 0, stam: 160, turn: 1.8, raso: 0.95, golpe: ["chifrada", "Chifrada", 34, 1.9, 1.5, 0.7, 12, { kb: 4 }], esp: ["investida", "Investida", 55, 2, 9, 1.2, 45, { corre: 1.2, kb: 6 }] },
  cervo_pantanal: { sela: "sela_leve", dorso: 1.15, larg: 0.41, walk: 4, run: 10, swim: 3.2, jump: 8.6, stam: 105, turn: 2.7, raso: 1, golpe: ["chifrada", "Chifrada", 18, 1.7, 1.1, 0.6, 9, { kb: 2 }], esp: ["investida", "Arrancada", 16, 1.6, 8, 0.8, 26, { corre: 0.8 }] },
  ema: { sela: "sela_leve", dorso: 1.08, larg: 0.45, walk: 3.8, run: 11.4, swim: 1.6, jump: 4.6, stam: 80, turn: 2.9, raso: 0.7, golpe: ["bicada", "Bicada", 12, 1.5, 0.7, 0.4, 6, { kb: 1 }], esp: ["investida", "Arrancada", 10, 1.4, 6, 1.2, 28, { corre: 1.2 }] },
  anta: { sela: "sela", dorso: 0.95, larg: 0.65, walk: 3.6, run: 7.8, swim: 4.8, swimRun: 5.8, jump: 0, stam: 115, turn: 2.2, raso: 1, golpe: ["mordida", "Mordida", 18, 1.6, 1.1, 0.55, 8, { kb: 1.5 }], esp: ["investida", "Investida", 28, 1.7, 8, 1, 34, { corre: 1, kb: 4 }] },
  onca: { sela: "sela_reforcada", dorso: 0.79, larg: 0.5, walk: 3.6, run: 10.2, swim: 3.8, swimRun: 4.6, jump: 7.4, stam: 110, turn: 3, raso: 0.85, golpe: ["patada", "Patada", 32, 1.9, 0.85, 0.55, 9, { kb: 2 }], esp: ["rugido", "Rugido", 0, 20, 14, 1.2, 20, { espanta: 20 }] },
  jacare: { sela: "sela_reforcada", dorso: 0.53, larg: 0.77, walk: 2.4, run: 4.6, swim: 8, swimRun: 10.5, jump: 0, stam: 120, turn: 1.9, raso: 1, golpe: ["mordida", "Bocada", 42, 2.6, 1.5, 0.7, 13, { kb: 1.5 }], esp: ["rabada", "Rabada", 30, 3, 5, 0.8, 24, { volta: 1, todos: 1, kb: 6 }] },
  peixe_boi: { sela: "arreio_agua", dorso: 0.45, larg: 0.85, walk: 0.5, run: 0.5, swim: 4.6, swimRun: 6.2, jump: 0, stam: 170, turn: 1.7, agua: 1.3, ar: 4, desce: 1.9, golpe: ["rabada", "Rabada", 22, 2.4, 1.5, 0.7, 10, { volta: 1, kb: 4 }], esp: ["investida", "Empurrão", 26, 2, 8, 1, 30, { corre: 1, kb: 5 }] },
  boto: { sela: "arreio_agua", dorso: 0.24, larg: 0.47, walk: 0.5, run: 0.5, swim: 8, swimRun: 13, jump: 0, stam: 120, turn: 2.6, agua: 1.2, ar: 2.2, desce: 3, golpe: ["mordida", "Focinhada", 16, 2, 0.9, 0.5, 7, { kb: 2.5 }], esp: ["investida", "Arrancada", 24, 1.9, 7, 0.9, 26, { corre: 0.9, kb: 4 }] }
};
/* o boneco media 2,06 m; aqui ele (e os moradores) ficam com 1,80 m. Olhos, tiro e nado do jogo já contavam com 1,80. */
const DM_ALTURA = 1.8 / 2.06;
{
  const b0 = cv2Build;
  cv2Build = function(ch, look, opts) {
    const r = b0(ch, look, opts);
    if (ch.v2 && !ch.dmAlt) {
      ch.dmAlt = true;
      ch.root.scale.multiplyScalar(DM_ALTURA);
    }
    return r;
  };
}
/* sono máximo = vida + tamanho (antes do tamanho real, para bater com a tabela do documento) */
const DM_SONO = {};
const DM_COBRA = (sp) => sp.plan === "serpente" && sp.habitat !== "agua";
const DM_INSETO = (sp) => sp.plan === "formiga" || sp.plan === "besouro" || sp.plan === "aranha";
const dmBravo = (sp) => sp.temper === "predador" || sp.temper === "defensivo";
const dmNome = (a) => mecPlainName(a.sp);
const dmCardume = (sp) => sp.id === "peixe" || sp.id === "piranha" || sp.plan === "formiga";
const dmVoa = (sp) => ["ave", "aveGrande", "beijaflor", "borboleta", "morcego"].includes(fv2PlanOf(sp)) && sp.id !== "cigana";
const dmNada = (sp) => sp.habitat === "agua" && sp.id !== "ariranha";
{
  for (const id in DM_ESP) {
    const sp = SPECIES[id], E = DM_ESP[id];
    if (!sp) continue;
    DM_SONO[id] = Math.max(20, Math.round((sp.hp + 8 * sp.size) * (dmBravo(sp) ? 1.1 : 1) / 10) * 10);
    const food = {}, M = DM_MONTA[id], base = MEC_TAME[id] ?? {};
    for (const f of DM_DIETA[E[1]]) food[f] = 0.5;
    food[E[0]] = 1;
    MEC_TAME[id] = Object.assign({ walk: sp.walk, run: sp.run, swim: sp.habitat === "agua" || sp.habitat === "margem" ? sp.run : 2, jump: 0, stam: 60, turn: 2.4 }, base, { ride: false, prone: false, swimRun: void 0 }, M, { met: "nocaute", food, ride: !!M, fomeInt: 20 });
    if (M) sp.montaria = true;
  }
  /* tamanho real */
  Object.assign(FV2_LOOK.onca, { p: { L: 0.71, H: 0.19, legH: 0.18, head: [0.19, 0.16, 0.17], tail: { len: 0.32, n: 3, w: 0.05, up: -0.75, curl: 0.35, wag: 0.2, taper: 0.2 } } });
  for (const id in DM_TAM) if (SPECIES[id]) {
    SPECIES[id].size = DM_TAM[id][0];
    (FV2_LOOK[id] ??= {}).dmV = DM_TAM[id][1];
  }
  const quad0 = fv2Quad;
  fv2Quad = function(B, s, P0, L) {
    const v = L.dmV ?? 1;
    if (v === 1) return quad0(B, s, P0, L);
    const P = Object.assign({}, P0, L.p ?? {});
    return quad0(B, s, Object.assign({}, P, { H: P.H * v, legH: P.legH * v }), Object.assign({}, L, { p: null }));
  };
  /* ponto da sela em quem não tinha */
  for (const pl of ["aveCorredora", "golfinho", "peixeBoi"]) {
    const f0 = FV2_PLANS[pl];
    FV2_PLANS[pl] = (B, sp, s, L) => {
      f0(B, sp, s, L);
      const M = DM_MONTA[sp.id];
      if (M) B.point("saddle", "body", 0, M.dorso - (B.meta.bodyY || 0) - (M.agua ? M.dorso * 0.05 : 0), pl === "aveCorredora" ? -0.02 : s * 0.02);
    };
  }
  const sl0 = mecSaddleLocal;
  mecSaddleLocal = function(sp) {
    const M = DM_MONTA[sp.id];
    return M ? { y: M.dorso, z: 0, top: 0 } : sl0(sp);
  };
  /* textos que ensinavam a doma antiga */
  Object.assign(ITEMS.sela, { desc: "Para montar num bicho domado: E nele → Selar. Serve em cavalo e anta." });
  Object.assign(ITEMS.capim, { desc: "Comida de cervo, veado, capivara e peixe-boi. Búfalo, anta e cavalo também aceitam." });
  Object.assign(ITEMS.milho, { desc: "Da roça da vila. Comida preferida de cavalos, pôneis, búfalos, queixadas e mutuns." });
  Object.assign(ITEMS.rapadura, { desc: "Doce de cana feito na fogueira (3 canas). Cavalos aceitam e o beija-flor adora." });
  Object.assign(ITEMS.cabresto, { desc: "Do tempo em que se domava cavalo no rodeio. Hoje a doma é com sono: dardo, flecha ou cartucho." });
  const ic = RECIPES.findIndex((r) => r.out === "cabresto");
  if (ic >= 0) RECIPES.splice(ic, 1);
}
const DM_DICAS = {
  near_nocaute: "Todo bicho pode ser domado. 1) Faça dormir com dardo sonífero (zarabatana) ou flecha sonífera. 2) Aperte E para deixar comida. 3) Se o sono estiver acabando, mais um dardo. Aparece a barra roxa (sono) e a verde (confiança).",
  cav_near: "Cavalos e pôneis andam em manada e são ariscos. Agache (Shift), chegue devagar e acerte dardos soníferos: a manada dispara, mas quem levou dardo vai ficando lento até dormir.",
  cav_bolt: "Assustou! Correr, chegar de frente ou levar carne crua espanta a manada. Agachado e parado, o alerta baixa.",
  cav_vindo: null, cav_bare: null, cav_halter: null, cav_rodeo: null, cav_tamed: null, craft_cabresto: null, needclub: null, knock: null, ko: null,
  menu: "Menu do bicho: use as teclas 1 a 9 ou toque na linha. E monta (com sela) ou fecha.",
  tamed: "Bicho domado! E nele dá ordens (seguir, ficar, vaguear e postura) e mostra para que ele serve. Dê comida de vez em quando.",
  craft_sela: "Sela de couro: serve em cavalo e anta. E no bicho domado → Selar. Depois E de novo para montar.",
  craft_capim: "Feixe de capim: comida de cervo, veado, capivara e peixe-boi. Use para domar e para alimentar.",
  ride: "Montado: W/S acelera e freia, A/D vira, W duas vezes corre (gasta o fôlego dele), Espaço pula (quem pula). Clique ataca com o golpe do bicho e o botão direito usa o especial. E desce. Suas armas ficam guardadas."
};
const DM_TIRO = { sono: false }; // verdadeiro enquanto uma munição de sono acerta: ela não conta como pancada
/** Estado do ramo na partida. */
function dmDe(g) {
  return g.dm ??= { pronto: false, tH: 0, tR: 0, tC: 0, pontos: [], barras: [], fumaca: [], medoT: 0, aviso: 0, el: null };
}
function dmSemMunicao(g, a) {
  const E = DM_ESP[a.sp.id], modo = E[5];
  return modo === "fumaca" ? "É pequeno demais para dardo. Jogue uma fumaça de sono perto dele." : modo === "isca" ? "Cardume adormece com isca de sono: jogue na água perto dele." : `Precisa dormir primeiro: uns ${Math.ceil(DM_SONO[a.sp.id] / 20)} dardos soníferos com a zarabatana${DM_SONO[a.sp.id] >= 60 ? `, ou ${Math.ceil(DM_SONO[a.sp.id] / 35)} flechas soníferas` : ""}.`;
}
/* ---------------- sono ---------------- */
/** Estado de doma do bicho. Cardume e formigueiro dividem o mesmo (dormem e são domados juntos). */
function dmTm(a, w) {
  if (a.tm) return a.tm;
  const t = a.tm = { prog: 0, fomeT: 0, torpor: 0, ko: false, eff: 1, temper: 0, tries: 0, farT: 0, espera: 0, prato: [], dono: a };
  if (dmCardume(a.sp) && a.group >= 0) {
    for (const b of w.animals) if (b.group === a.group && b.sp === a.sp && b.hp > 0 && !b.pet && !b.dmLider) b.tm = t;
  }
  return t;
}
/** Entrada única do sono. tipo: dardo, flecha, cartucho, fumaca, isca, tacape. */
function dmSono(a, quanto, tipo, g) {
  const S = DM_SONO[a?.sp?.id], sys = g?.mec;
  if (!S || !sys || a.hp <= 0 || a.pet || a.dmLider || !(quanto > 0)) return;
  const modo = DM_ESP[a.sp.id][5], k = /fumaca/.test(tipo) ? "fumaca" : /isca/.test(tipo) ? "isca" : "tiro";
  if (modo && modo !== k) {
    sys.tip("dm_modo_" + modo, dmSemMunicao(g, a));
    return;
  }
  const d = dmDe(g), T = dmTm(a, g.world);
  if (d.sapo) quanto *= 1.15;
  T.torpor = Math.min(S * 1.15, T.torpor + quanto);
  T.espera = 2.6;
  sys.setFocus(a);
  sys.float(a.x, a.y + a.sp.size * 0.5 + 0.9, a.z, T.ko ? "Sono reforçado" : `Sono ${Math.min(100, Math.round(T.torpor / S * 100))}%`, "#c9b0ff");
  if (T.ko) return;
  if (T.torpor >= S - 0.01) dmDorme(a, T, g);
  else dmReage(a, g, k === "tiro" ? 1 : 0.3);
}
RAMOS.on("sono", dmSono);
function dmReage(a, g, k) {
  const w = g.world, bravo = dmBravo(a.sp);
  const um = (b, t) => {
    if (b.hp <= 0 || b.pet || b.tm?.ko) return;
    b.alertT = Math.max(b.alertT, t);
    if (bravo && k === 1) {
      b.aggro = true;
      b.provokeT = Math.max(b.provokeT ?? 0, t);
    }
    if (b.state === "pousado" && b.sp.habitat === "ceu") b.timer = 0;
  };
  if (cavIs(a)) g.mec.cavBolt(a, true);
  um(a, 12 * k);
  if (a.group >= 0) for (const b of w.animals) if (b.group === a.group && b !== a && Math.abs(b.x - a.x) < 30 && Math.abs(b.z - a.z) < 30) um(b, 10 * k);
}
function dmDorme(a, T, g) {
  T.ko = true;
  T.fomeT = 3;
  for (const b of g.world.animals) if (b.tm === T) {
    b.aggro = false;
    b.windT = b.provokeT = b.alertT = b.stunT = 0;
    b.poisonT = 0;
    b.perch = b.wp = null;
    b.state = "desacordado";
    b.speed = 0;
  }
  /* os seus bichos param de atacar quem dormiu */
  if (g.mec.threat?.a.tm === T) g.mec.threat = null;
  for (const q of g.mec.pets) if (q.pet?.target?.tm === T) q.pet.target = null;
  if (Math.hypot(a.x - g.player.x, a.z - g.player.z) > 60) return;
  Sfx.tone(420, 150, 0.7, "sine", 0.09);
  g.mec.toast(`${dmNome(a)} dormiu! Aperte E para deixar ${DM_ESP[a.sp.id][0] === "peixe" ? "peixe" : ITEMS[DM_ESP[a.sp.id][0]].name.toLowerCase()}.`, "g");
  g.mec.tip("dm_dormiu", "A barra roxa é o sono: se zerar, ele acorda bravo e a confiança se perde. Mais um dardo segura o sono sem atrapalhar. A verde é a confiança: ele come uma porção a cada 20 segundos.");
}
function dmAcorda(a, T, g) {
  const w = g.world, perto = Math.hypot(a.x - g.player.x, a.z - g.player.z) < 40;
  if (perto && T.prato.length) {
    for (const id of T.prato) g.player.inv.add(id, 1);
    g.mec.toast("Você recolheu a comida que sobrou.");
  }
  for (const b of w.animals) if (b.tm === T) {
    b.tm = null;
    b.alertT = 10;
    if (dmBravo(b.sp)) {
      b.aggro = true;
      b.provokeT = 12;
    }
  }
  if (perto) g.mec.toast(`${dmNome(a)} acordou ${dmBravo(a.sp) ? "furios" : "assustad"}${mecArt(a.sp)}!`, "b");
}
function dmComidas(a) {
  const E = DM_ESP[a.sp.id], n = (id) => id === "peixe" ? "peixe" : ITEMS[id].name.toLowerCase();
  const o = DM_DIETA[E[1]].filter((f) => f !== E[0] && ITEMS[f]).map(n);
  return n(E[0]) + (o.length ? ` (também aceita ${o.join(", ")}, que vale meia porção)` : "");
}
/** Bicho dormindo: sono cai, come do prato, cai devagar ou boia. */
function dmDormindo(a, T, dt, w, g) {
  a.cd -= dt;
  a.alertT = a.windT = a.speed = 0;
  a.aggro = false;
  a.state = "desacordado";
  const hf = w.hf, H = hf.H(a.x, a.z), wat = hf.cfg.water, naAgua = wat - H > 0.35;
  a.inWater = naAgua;
  const ty = naAgua ? Math.max(H, wat - Math.min(0.35, a.sp.size * 0.09)) : H;
  if (a.y > ty) a.y = Math.max(ty, a.y - (a.y - ty > 1.5 ? 3.6 : 1.6) * dt);
  else a.y = Math.min(ty, a.y + 0.9 * dt);
  if (T.dono !== a) {
    if (T.dono.hp <= 0 || T.dono.tm !== T) T.dono = a;
    return;
  }
  T.torpor -= 1.35 * dt;
  if (T.prato.length) {
    T.fomeT -= dt;
    if (T.fomeT <= 0) {
      const id = T.prato.shift(), m = mecFoodMult(MEC_TAME[a.sp.id], id), S = g.mec;
      T.prog = Math.min(100, T.prog + 100 / DM_ESP[a.sp.id][2] * m);
      T.fomeT = 20;
      S.hearts(a, 1);
      S.float(a.x, a.y + a.sp.size * 0.3 + 0.9, a.z, `Confiança ${Math.round(T.prog)}%`, "#b8f07a");
      if (T.prog >= 99.5) {
        S.tameDone(a);
        return;
      }
    }
  }
  if (T.torpor <= 0) dmAcorda(a, T, g);
}
/** E no bicho dormindo: deixa no prato só o que falta para completar a confiança. */
function dmAlimenta(sys, a) {
  const T = a.tm, R = MEC_TAME[a.sp.id], um = 100 / DM_ESP[a.sp.id][2], inv = sys.p.inv;
  sys.setFocus(a);
  if (sys.pets.length >= DM_MAX) return sys.toast(`Você já cuida de ${DM_MAX} bichos, o máximo. Solte um na natureza (E nele) para domar outro.`, "b");
  let falta = 99.5 - T.prog, n = 0, ult = null;
  for (const id of T.prato) falta -= mecFoodMult(R, id) * um;
  if (falta <= 0) return sys.toast(`Já tem comida que chega. Só não deixe ${mecArt(a.sp)} ${dmNome(a).toLowerCase()} acordar.`);
  while (falta > 0) {
    const id = n === 0 && sys.heldFood(a) || sys.bestFood(a);
    if (!id || !inv.remove(id, 1)) break;
    T.prato.push(id);
    falta -= mecFoodMult(R, id) * um;
    n++;
    ult = id;
  }
  if (!n) return sys.toast(`${dmNome(a)} come ${dmComidas(a)}.`, "b");
  sys.p.syncHeld();
  sys.eatAnim(a);
  a.state = "desacordado";
  sys.toast(falta > 0 ? `Deixou ${n} porç${n > 1 ? "ões" : "ão"}. Ainda falta comida para domar.` : `Deixou ${n} porç${n > 1 ? "ões" : "ão"}. Agora é segurar o sono até a confiança encher.`, falta > 0 ? "" : "g");
  void ult;
}
/* ---------------- extensões do MecSys ---------------- */
{
  const M = MecSys.prototype;
  const W = (name, fn) => {
    const f0 = M[name];
    M[name] = function(...args) {
      return fn.call(this, f0, ...args);
    };
  };
  const u0 = updateAnimal;
  updateAnimal = function(a, dt, hour, w) {
    const t = a.tm;
    if (a.hp <= 0 || a.pet || a.dmLider || t?.ko) return u0(a, dt, hour, w);
    if (a.dmMedo > 0) {
      /* espantado (rugido, ronco do guariba, cheiro) */
      a.dmMedo -= dt;
      a.cd -= dt;
      a.aggro = false;
      a.windT = 0;
      a.state = "fugindo";
      const dx = a.x - a.dmMx, dz = a.z - a.dmMz, l = Math.hypot(dx, dz) || 1;
      move(a, a.x + dx / l * 10, a.z + dz / l * 10, a.sp.run, dt, w, a.sp.habitat !== "floresta");
      a.y = Math.max(w.hf.H(a.x, a.z), w.hf.cfg.water - 0.35);
      if (a.dmMedo <= 0) {
        a.homeX = a.x;
        a.homeZ = a.z;
        a.wp = null;
      }
      return;
    }
    if (!t || !(t.torpor > 0)) return u0(a, dt, hour, w);
    /* sonolento: vai ficando lento */
    const ox = a.x, oz = a.z, S = DM_SONO[a.sp.id] ?? 100;
    if (t.dono === a || t.dono?.hp <= 0) {
      t.dono = a;
      if (t.espera > 0) t.espera -= dt;
      else t.torpor = Math.max(0, t.torpor - 4 * dt);
    }
    const antes = t.torpor;
    u0(a, dt, hour, w);
    if (a.tm === t) t.torpor = antes;
    const f = 1 - 0.6 * Math.min(1, t.torpor / S);
    a.x = ox + (a.x - ox) * f;
    a.z = oz + (a.z - oz) * f;
  };
  W("aiHook", function(f0, a, dt, hour, w) {
    if (a.dmLider) {
      dmSegueBando(a, dt, w);
      return true;
    }
    if (!a.pet && a.tm?.ko) {
      dmDormindo(a, a.tm, dt, w, this.g);
      return true;
    }
    const r = f0.call(this, a, dt, hour, w);
    if (a.cav) a.cav.conf = 0; // doma antiga dos cavalos desligada
    return r;
  });
  W("onPlayerDamage", function(f0, a, dmg, o) {
    if (a.pet || a.dmLider || this.mount && this.mount.a === a) return false;
    if (!DM_SONO[a.sp.id] || o.dot || DM_TIRO.sono) return;
    const t = a.tm;
    if (cavIs(a) && !t?.ko) this.cavBolt(a, true);
    if (o.weapon === "porrete" && !DM_ESP[a.sp.id][5]) {
      const T = dmTm(a, this.w);
      T.eff = Math.max(0.2, T.eff - 0.05);
      dmSono(a, dmg * (a.sp.id === "jacare" ? 1.15 : 0.6), "tacape", this.g);
      return Math.max(1, Math.round(dmg * 0.25));
    }
    if (t?.ko) {
      t.eff = Math.max(0.2, t.eff - 0.1);
      this.toast(`Bater em bicho dormindo estraga a doma: qualidade ${Math.round(t.eff * 100)}%`, "b");
    }
  });
  W("interact", function(f0, a) {
    if (a.pet) return f0.call(this, a);
    if (!DM_ESP[a.sp.id]) return false;
    if (a.tm?.ko) dmAlimenta(this, a);
    else if (!(this.dmFala > 0)) {
      this.dmFala = 2.5;
      this.toast(`${dmNome(a)}: ${dmSemMunicao(this.g, a)}`);
    }
    return true;
  });
  W("prompt", function(f0, t) {
    const k = "<kbd>E</kbd>", mut = (s) => `<span style="color:var(--mut)">${s}</span>`, m = this.mount;
    if (m && !m.bravo) {
      const T = m.T;
      return `${k}Descer ${mut(`· <kbd>Clique</kbd> ${esc(T.golpe?.[1] ?? "")} · <kbd>Botão dir.</kbd> ${esc(T.esp?.[1] ?? "")}${T.agua ? " · Shift mergulha · Espaço sobe" : T.jump ? " · Espaço pula" : ""}`)}`;
    }
    const a = t && t.kind === "animal" && t.a.hp > 0 ? t.a : null;
    if (a && !a.pet && DM_ESP[a.sp.id]) {
      const T = a.tm;
      if (!T?.ko) return a.dmLider ? "" : null;
      const f = this.heldFood(a) || this.bestFood(a);
      if (T.prato.length) return `${mut(`${esc(dmNome(a))} está comendo · confiança ${Math.round(T.prog)}% · ${T.prato.length} porç${T.prato.length > 1 ? "ões" : "ão"} no prato`)}`;
      return f ? `${k}Dar ${esc(ITEMS[f].name.toLowerCase())} ${mut(`· confiança ${Math.round(T.prog)}%`)}` : `<span class="bad">Precisa de ${esc(DM_ESP[a.sp.id][0] === "peixe" ? "peixe" : ITEMS[DM_ESP[a.sp.id][0]].name.toLowerCase())}</span> ${mut(`· confiança ${Math.round(T.prog)}%`)}`;
    }
    return f0.call(this, t);
  });
  W("tip", function(f0, id, text) {
    const k = /^near_(cavalo|puruca)/.test(id) ? "cav_near" : id;
    if (k in DM_DICAS) {
      if (DM_DICAS[k] === null) return;
      return this.g.tip("mec_dm_" + k, DM_DICAS[k]);
    }
    return f0.call(this, id, text);
  });
  W("tameDone", function(f0, a) {
    if (this.pets.length >= DM_MAX) return this.toast(`Você já cuida de ${DM_MAX} bichos, o máximo.`, "b");
    const T = a.tm, cv = cavIs(a) ? this.cavTraits(a) : null;
    for (const b of this.w.animals) if (T && b !== a && b.tm === T) {
      b.tm = null;
      b.dmLider = a;
      b.dm = 1; // a ilha não recolhe bicho marcado
    }
    f0.call(this, a);
    if (!a.pet) return;
    if (cv) {
      a.pet.cav = { t: cv.temper, v: cv.vel, e: cv.est, s: cv.salto, f: cv.fav, st: cv.stallion ? 1 : 0 };
      a.cav = null;
    }
    a.homeX = a.x;
    a.homeZ = a.z;
    dmBolsa(a);
    this.toast(`${a.pet.name}: ${DM_ESP[a.sp.id][3]}.`);
    RAMOS.emit("domou", a, this.g);
    this.g.save();
  });
  /* menu: sela certa para cada um, para que serve e a bolsa */
  W("menuItems", function(f0, a) {
    const L = f0.call(this, a), T = this.T(a), P = a.pet;
    if (T?.ride) {
      const nm = ITEMS[T.sela].name.toLowerCase(), tem = this.p.inv.count(T.sela) > 0;
      L[0] = ["1", P.sela ? "Montar" : tem ? `Selar (usa ${nm})` : `Falta ${nm} para montar`, !P.sela && !tem];
    } else L[0] = ["1", "Não dá para montar", true];
    if (P.bolsa) {
      const n = P.bolsa.slots.reduce((s, x) => s + (x ? x.qty : 0), 0);
      L.push(["9", `Abrir a bolsa ${n ? `(${n} ${n > 1 ? "itens" : "item"})` : "(vazia)"}`, false]);
    }
    return L;
  });
  W("renderMenu", function(f0) {
    f0.call(this);
    const m = this.menu, e = this.menuEl;
    if (!m || m.rename || !m.a.pet || e._dm === e._h && e.querySelector(".dm-serve")) return;
    e._dm = e._h;
    const ft = e.querySelector(".ft"), P = m.a.pet, T = this.T(m.a);
    if (ft) ft.innerHTML = `<kbd>E</kbd> ${T?.ride && P.sela ? "montar" : "fechar"} · <kbd>Esc</kbd> fechar`;
    e.querySelector(".s")?.insertAdjacentHTML("afterend", `<div class="dm-serve">${esc(DM_ESP[m.a.sp.id]?.[3] ?? "")}</div>`);
  });
  W("cavAttrHtml", function(f0, a) {
    return f0.call(this, a).replace("Sem sela: só ao passo e sem armas", "Coloque a sela para montar");
  });
  W("menuKey", function(f0, k) {
    const m = this.menu;
    if (!m || m.rename) return;
    const a = m.a, P = a.pet, T = this.T(a);
    if (P && k === "9") {
      if (!P.bolsa) return;
      this.closeMenu();
      dmAbreBolsa(this.g, a);
      return;
    }
    if (P && (k === "1" || k === "E")) {
      if (!T?.ride || !P.sela && k === "E") return this.closeMenu();
      if (!P.sela) {
        if (!this.p.inv.remove(T.sela, 1)) return this.toast(`Falta ${ITEMS[T.sela].name.toLowerCase()}.`, "b");
        P.sela = true;
        this.p.syncHeld();
        this.toast(`${P.name} está selad${mecArt(a.sp)}. Aperte 1 ou E para montar.`, "g");
        return this.renderMenu();
      }
      this.closeMenu();
      this.startRide(a, false);
      return;
    }
    if (k === "8" && m.confirm && P?.bolsa) for (const s of P.bolsa.slots) if (s) this.p.inv.add(s.id, s.qty);
    const r = f0.call(this, k);
    if (P && !a.pet) for (const b of this.w.animals) if (b.dmLider === a) b.dmLider = null;
    return r;
  });
  W("pre", function(f0, dt) {
    const P = this.g.input.pressed;
    if (this.dmFala > 0) this.dmFala -= dt;
    if (this.menu && !this.menu.rename && P.has("Digit9")) {
      P.delete("Digit9");
      this.menuKey("9");
    }
    if (this.mount?.T.agua) {
      P.delete("ControlLeft");
      P.delete("ControlRight");
    }
    f0.call(this, dt);
  });
  W("startRide", function(f0, a, bravo) {
    const T = this.T(a), p = this.p;
    if (bravo || !a.pet?.sela) return;
    const nad = p.swimming;
    if (T.agua || T.swim >= 4) p.swimming = false;
    f0.call(this, a, false);
    if (!this.mount) p.swimming = nad;
    else p.char.setHeld(p.heldItem === "tocha" ? "tocha" : null);
  });
  W("dismount", function(f0, quiet, thrown) {
    const m = this.mount;
    f0.call(this, quiet, thrown);
    if (!m) return;
    const p = this.p, hf = this.w.hf;
    if (hf.waterDepth(p.x, p.z) > 1.15) {
      p.swimming = true;
      p.y = hf.cfg.water - 0.9;
      p.vy = 0;
    }
    p.syncHeld();
  });
  W("ride", function(f0, p, dt, mv, sprint, jump, cy, fp, dive) {
    const m = this.mount;
    if (!m || m.bravo) return f0.call(this, p, dt, mv, sprint, jump, cy, fp, dive);
    const a = m.a, T = m.T, hf = this.w.hf;
    if (m.dmInv > 0) {
      m.dmInv -= dt;
      mv = { x: mv.x * 0.4, z: 1 };
      sprint = true;
      m.v = Math.max(m.v, (T.agua || m.swim ? T.swimRun ?? T.swim : T.run) * 1.3);
    }
    if (T.agua) {
      const s = m.v < -0.05 || mv.z < 0 && m.v < 0.3 ? -1 : 1, d = a.sp.size * 0.45 + 0.3;
      if (hf.waterDepth(a.x + Math.sin(a.face) * d * s, a.z + Math.cos(a.face) * d * s) < T.agua) {
        m.v = 0;
        if (mv.z * s > 0) mv = { x: mv.x, z: 0 };
      }
      jump = false;
    }
    const r = f0.call(this, p, dt, mv, sprint, jump && !T.agua, cy, fp, false);
    if (this.mount !== m) return r;
    const inp = this.g.input;
    if (p.char.dmAlt) {
      /* quadril mais baixo com 1,80 m: sobe o cavaleiro até sentar na sela */
      const h = 0.92 * (1 - DM_ALTURA) - 0.03;
      p.y += h;
      p.pos.y += h;
      p.char.root.position.y += h;
    }
    if (T.agua) {
      const top = hf.cfg.water - a.sp.size * 0.1, fundo = Math.min(top, hf.H(a.x, a.z) + 0.45);
      m.dmY ??= top;
      m.dmY = clamp(m.dmY + (dive ? -T.desce : inp.down("Space") ? T.desce * 1.2 : 0) * dt, fundo, top);
      const dy = m.dmY - a.y, rg = this.g.fauna.rigs.get(a);
      a.y = m.dmY;
      if (rg) rg.root.position.y += dy;
      p.y += dy;
      p.pos.y += dy;
      p.char.root.position.y += dy;
      p.underwater = p.y + 1.5 < hf.cfg.water;
      if (p.underwater) p.stats.folego = Math.min(100, p.stats.folego + 6.5 * dt * (1 - 1 / T.ar));
    } else if (!m.swim && T.raso < 1 && hf.waterDepth(a.x, a.z) > 0.2) m.v = Math.min(m.v, T.run * T.raso * 0.7);
    return r;
  });
  W("riderPose", function(f0, ch, m) {
    f0.call(this, ch, m);
    const T = m.T;
    if (!ch.v2 || !ch.hip || !T.larg) return;
    const z = 0.2 + Math.min(1, T.larg) * 0.85, baixo = T.dorso < 0.6;
    ch.hip[0].rotation.z = -z;
    ch.hip[1].rotation.z = z;
    ch.hip[0].rotation.x = ch.hip[1].rotation.x = baixo ? -1.5 : -1.05;
    ch.kn[0].rotation.x = ch.kn[1].rotation.x = baixo ? 1.75 : 1.25;
  });
  const SELAS = {};
  const geoSela = (t) => SELAS[t] ??= mecBoxes(t === "arreio_agua" ? [[1.04, 0.05, 0.16, 0, 0.02, 0.2, 4161418], [1.04, 0.05, 0.16, 0, 0.02, -0.2, 4161418], [0.5, 0.07, 0.5, 0, 0.03, 0, 2906741], [0.5, 0.1, 0.07, 0, 0.1, 0.24, 14727242]] : t === "sela_leve" ? [[0.8, 0.04, 0.5, 0, 0.02, 0, 11893066], [0.44, 0.08, 0.42, 0, 0.07, 0, 9063472], [0.36, 0.1, 0.06, 0, 0.12, -0.2, 7359534], [0.05, 0.42, 0.06, 0.5, -0.16, 0, 14205050], [0.05, 0.42, 0.06, -0.5, -0.16, 0, 14205050]] : [
    [1.04, 0.05, 0.72, 0, 0.02, 0, t === "sela_reforcada" ? 4866632 : 11546666], [0.46, 0.1, 0.5, 0, 0.09, 0, t === "sela_reforcada" ? 6969936 : 8014374],
    [0.42, 0.12, 0.08, 0, 0.15, 0.24, 6044190], [0.42, 0.1, 0.08, 0, 0.14, -0.24, 6044190], [0.05, 0.42, 0.07, 0.53, -0.18, 0, 14205050], [0.05, 0.42, 0.07, -0.53, -0.18, 0, 14205050],
    ...t === "sela_carga" ? [[0.24, 0.34, 0.5, 0.6, -0.16, -0.5, 11043410], [0.24, 0.34, 0.5, -0.6, -0.16, -0.5, 11043410], [0.8, 0.18, 0.2, 0, 0.1, -0.5, 14205050]] : [],
    ...t === "sela_reforcada" ? [[0.06, 0.26, 0.4, 0.54, -0.12, 0.2, 10134440], [0.06, 0.26, 0.4, -0.54, -0.12, 0.2, 10134440]] : []
  ]);
  W("updateSaddles", function(f0) {
    f0.call(this);
    for (const [a, e] of this.saddles) {
      const M2 = DM_MONTA[a.sp.id];
      if (!M2 || !e.rig || e.dmRig === e.rig) continue;
      e.dmRig = e.rig;
      e.mesh.geometry = geoSela(M2.sela);
      e.mesh.scale.set(M2.larg, 0.75, 0.85);
    }
  });
  W("petBite", function(f0, a, t) {
    const H = DM_ESP[a.sp.id]?.[4], P = a.pet, e0 = P.eff;
    if (H?.bando) {
      let n = 0;
      for (const b of this.pets) if (b !== a && b.sp === a.sp && Math.abs(b.x - a.x) < 14 && Math.abs(b.z - a.z) < 14) n++;
      P.eff = e0 + Math.min(5, n) * 1.1;
    }
    f0.call(this, a, t);
    P.eff = e0;
    if (t.hp <= 0) return;
    const C = this.g.combat;
    if (a.sp.veneno) {
      t.poisonT = 6;
      t.poisonDps = 2.5;
      t.poisonAcc ??= 0;
      C.fx.add(t);
    }
    if (H?.prende) {
      t.stunT = Math.max(t.stunT ?? 0, 0.9);
      C.fx.add(t);
    }
  });
  W("petAI", function(f0, a, dt, w) {
    const sp = a.sp, P = a.pet;
    if (dmNada(sp)) return dmPetAgua(this, a, dt, w);
    if (dmVoa(sp)) return dmPetVoa(this, a, dt, w);
    if (sp.plan === "formiga") {
      const alvo = P.mode === "seguir" ? w : null, x = alvo ? w.px : P.hx, z = alvo ? w.pz : P.hz, d = Math.hypot(x - a.homeX, z - a.homeZ);
      if (d > (alvo ? 4 : 0.5)) {
        const v = Math.min(d, 2.4 * dt) / d;
        a.homeX += (x - a.homeX) * v;
        a.homeZ += (z - a.homeZ) * v;
      }
      if (d > 45) a.homeX = x, a.homeZ = z;
      a.cd -= dt;
      return ants(a, dt, w, 999);
    }
    if (DM_ESP[sp.id]?.[4].ombro && P.mode === "seguir" && !P.target) {
      const p = this.p, d = Math.hypot(a.x - w.px, a.z - w.pz);
      if (d < 2.6 && !p.swimming && !this.mount) {
        /* no ombro */
        const f = p.face, s = this.pets.indexOf(a) % 2 ? 1 : -1;
        a.x = p.x + Math.cos(f) * 0.27 * s;
        a.z = p.z - Math.sin(f) * 0.27 * s;
        a.y = p.y + (p.char.crouching ? 1.05 : 1.4) - (sp.plan === "preguica" ? 0.25 : 0);
        a.face = f;
        a.speed = 0;
        a.state = "parado";
        a.cd -= dt;
        P.stam ??= 60;
        return;
      }
    }
    f0.call(this, a, dt, w);
    if (sp.plan === "serpente") a.y = Math.max(w.hf.H(a.x, a.z), w.hf.cfg.water - 0.1);
  });
}
/** Resto do cardume ou formigueiro domado: anda com o líder. */
function dmSegueBando(a, dt, w) {
  const L = a.dmLider;
  if (!L.pet || L.hp <= 0) {
    a.dmLider = a.dm = null;
    return;
  }
  a.cd -= dt;
  a.aggro = false;
  a.alertT = 0;
  if (a.sp.plan === "formiga") {
    a.homeX = L.homeX;
    a.homeZ = L.homeZ;
    return ants(a, dt, w, 999);
  }
  if (Math.hypot(a.x - L.x, a.z - L.z) > 40) {
    a.x = L.x;
    a.z = L.z;
  }
  a.homeX = L.x;
  a.homeZ = L.z;
  a.wp = [L.x + Math.sin(a.id * 2.4) * 1.6, L.z + Math.cos(a.id * 2.4) * 1.6];
  swim(a, dt, w, 999);
}
/** Alvo do bicho domado que nada ou voa: quem ameaça o dono ou o que ele já escolheu. */
function dmAlvo(sys, a, raio, agua) {
  const P = a.pet, w = sys.w, ok = (t) => t && t.hp > 0 && !t.pet && !t.dmLider && Math.hypot(t.x - a.x, t.z - a.z) < raio && (!agua || w.hf.waterDepth(t.x, t.z) > 0.3);
  if (P.stance === "passivo") return P.target = null;
  if (!ok(P.target)) P.target = ok(sys.threat?.a) ? sys.threat.a : ok(a.petHurtBy) ? a.petHurtBy : null;
  a.petHurtBy = null;
  return P.target;
}
function dmPetAgua(sys, a, dt, w) {
  const P = a.pet, sp = a.sp, hf = w.hf, t = dmAlvo(sys, a, 20, true), min = Math.min(sp.minDepth || 0.6, 1) * 0.7;
  a.cd -= dt;
  a.alertT = 0;
  a.inWater = true;
  if (a.hp < sys.petMaxHp(a)) a.hp += 0.4 * dt;
  P.stam = Math.min(sys.T(a).stam, (P.stam ?? 60) + 6 * dt);
  let gx = P.hx, gz = P.hz, perto = 1.5, v = sp.walk;
  if (t) {
    gx = t.x;
    gz = t.z;
    perto = 1.2 + (sp.size + t.sp.size) * 0.25;
    v = sp.run;
  } else if (P.mode === "seguir") {
    const d = Math.hypot(w.px - a.x, w.pz - a.z);
    gx = w.px;
    gz = w.pz;
    perto = 2.5 + sp.size * 0.5;
    v = d > 9 ? sp.run * 1.3 : sp.walk * 1.5;
    if (d > 50) {
      const n = nearestWater(hf, w.px, w.pz, 26);
      if (n) {
        a.x = n[0];
        a.z = n[1];
      }
    }
  } else if (P.mode === "vaguear") {
    a.homeX = P.hx;
    a.homeZ = P.hz;
    swim(a, dt, w, 999);
    return;
  }
  const dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz);
  a.state = t ? "atacando" : "nadando";
  a.speed = 0;
  if (d > perto) {
    const ang = Math.atan2(dx, dz), s = Math.min(d, v * dt);
    for (const o of [0, 0.7, -0.7, 1.3, -1.3]) {
      const nx = a.x + Math.sin(ang + o) * s, nz = a.z + Math.cos(ang + o) * s;
      if (hf.waterDepth(nx, nz) < min) continue;
      a.x = nx;
      a.z = nz;
      a.face = lerpAngle(a.face, ang + o, Math.min(1, dt * 4));
      a.speed = v;
      break;
    }
  } else if (t) {
    a.face = lerpAngle(a.face, Math.atan2(dx, dz), Math.min(1, dt * 8));
    if (a.cd <= 0) {
      a.cd = 1.2;
      sys.petBite(a, t);
    }
  }
  const ty = hf.cfg.water - Math.min(Math.max(0.12, sp.size * 0.12), hf.waterDepth(a.x, a.z) * 0.6);
  a.y += (ty - a.y) * Math.min(1, dt * 2);
}
function dmPetVoa(sys, a, dt, w) {
  const P = a.pet, sp = a.sp, hf = w.hf, t = dmAlvo(sys, a, 24, false);
  a.cd -= dt;
  a.alertT = 0;
  if (a.hp < sys.petMaxHp(a)) a.hp += 0.4 * dt;
  const chao = Math.max(hf.H(a.x, a.z), hf.cfg.water), seg = P.mode === "seguir", sempre = ["beijaflor", "borboleta", "morcego"].includes(fv2PlanOf(sp));
  let gx = seg ? w.px : P.hx, gz = seg ? w.pz : P.hz, perto = seg ? 2.4 : 0.8, v = Math.max(4, sp.walk);
  if (P.mode === "vaguear") {
    a.phase += dt * 0.35;
    gx += Math.cos(a.phase) * 9;
    gz += Math.sin(a.phase) * 9;
  }
  if (t) {
    gx = t.x;
    gz = t.z;
    perto = 1 + (sp.size + t.sp.size) * 0.25;
    v = Math.max(7, sp.run);
  }
  if (seg && !t && Math.hypot(gx - a.x, gz - a.z) > 60) {
    a.x = gx + 3;
    a.z = gz + 3;
  }
  const dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz);
  if (seg && d > 14) v = Math.max(v, 11);
  if (d > perto * (a.state === "pousado" ? 2 : 1) || sempre || P.mode === "vaguear") {
    const s = Math.min(Math.max(0, d - perto * 0.8), v * dt);
    if (d > 0.01) {
      a.x += dx / d * s;
      a.z += dz / d * s;
      if (s > 1e-3) a.face = lerpAngle(a.face, Math.atan2(dx, dz), Math.min(1, dt * 6));
    }
    a.state = "voando";
    a.speed = s / Math.max(dt, 1e-3);
    const alt = t && d < 5 ? t.sp.size * 0.3 + 0.2 : sempre ? 1.7 + Math.sin(a.phase + sys.g.t * 900) * 0.25 : 2.6;
    a.y += (chao + alt - a.y) * Math.min(1, dt * 2.5);
  } else {
    a.speed = 0;
    a.y = Math.max(chao, a.y - 3.5 * dt);
    a.state = a.y > chao + 0.05 ? "voando" : "pousado";
  }
  if (t && d <= perto + 0.3 && a.cd <= 0) {
    a.cd = 1.2;
    sys.petBite(a, t);
  }
}
/* ---------------- habilidades ---------------- */
function dmBolsa(a, d) {
  const H = DM_ESP[a.sp.id]?.[4], n = H?.carga ?? (H?.colhe || H?.pega ? 4 : 0);
  if (!n || !a.pet) return;
  a.pet.bolsa = new Inventory(n);
  if (d) a.pet.bolsa.load(d);
}
function dmPerigo(sp) {
  return sp.temper === "predador" && sp.id !== "piranha" || !!sp.veneno || sp.id === "queixada";
}
const DM_RADAR = {
  noite: (a, g) => a.hp > 0 && g.isNight(), bicho: (a) => a.hp > 0, peixe: (a) => a.hp > 0 && a.sp.habitat === "agua",
  carcaca: (a) => a.hp <= 0 && !a.looted
};
const DM_ALVO = { cobra: DM_COBRA, inseto: DM_INSETO, predador: (sp) => sp.temper === "predador" && sp.habitat !== "agua" };
function dmEspanta(g, x, z, r, tipo, t = 3) {
  const ok = DM_ALVO[tipo] ?? (() => true);
  let n = 0;
  for (const b of g.world.animals) {
    if (b.hp <= 0 || b.pet || b.dmLider || b.tm?.ko || dmNada(b.sp) || dmVoa(b.sp) || b.sp.habitat === "copa" || b.sp.plan === "formiga" || !ok(b.sp)) continue;
    if (Math.hypot(b.x - x, b.z - z) > r) continue;
    b.dmMedo = Math.max(b.dmMedo ?? 0, t);
    b.dmMx = x;
    b.dmMz = z;
    n++;
  }
  return n;
}
/** Uma volta por segundo: tudo o que os domados fazem sozinhos. */
function dmHabil(g, D, dt) {
  const sys = g.mec, w = g.world, p = g.player, noite = g.isNight();
  D.sapo = D.luz = 0;
  D.sorte = 0;
  D.pontos.length = 0;
  D.aviso -= dt;
  for (const a of sys.pets) {
    const P = a.pet, H = P && DM_ESP[a.sp.id]?.[4];
    if (!H || a.hp <= 0 || sys.mount?.a === a && !H.radar) continue;
    const dp = Math.hypot(a.x - p.x, a.z - p.z);
    if (H.colhe && P.bolsa) {
      const [tipo, itens, seg] = H.colhe;
      P.colT = (P.colT ?? seg) - dt;
      if (P.colT <= 0) {
        P.colT = seg;
        let pode = !tipo;
        if (tipo === "agua") for (let i = 0; i < 8 && !pode; i++) pode = w.hf.waterDepth(a.x + Math.cos(i) * 8, a.z + Math.sin(i) * 8) > 0.4;
        else if (tipo) w.spatial.query(a.x, a.z, 12, (c) => {
          if (pode || c.kind !== "node" || c.ref.type !== tipo || c.ref.amt < 1) return;
          pode = true;
          if (tipo === "bush") w.harvest(c.ref, 1);
        });
        const id = itens[Math.floor(Math.random() * itens.length)];
        if (pode && ITEMS[id]) {
          if (P.bolsa.add(id, 1) > 0) {
            if (!P.cheia) sys.toast(`A bolsa de ${P.name} está cheia (E nele → 9).`);
            P.cheia = true;
          } else {
            P.cheia = false;
            if (dp < 30) sys.float(a.x, a.y + a.sp.size * 0.6 + 0.6, a.z, `+1 ${ITEMS[id].name}`, ITEMS[id].color);
          }
        }
      }
    }
    if (H.pega) {
      const C = g.combat;
      for (let i = C.pickups.length - 1; i >= 0; i--) {
        const k = C.pickups[i];
        if (k.t < 1 || k.id === "lanca" || Math.hypot(k.p.x - a.x, k.p.z - a.z) > H.pega) continue;
        if ((dp < 25 ? p.inv : P.bolsa).add(k.id, 1) > 0) continue;
        C.group.remove(k.m);
        C.pickups.splice(i, 1);
        sys.float(a.x, a.y + 0.8, a.z, `${P.name}: +1 ${ITEMS[k.id].name}`, ITEMS[k.id].color);
        break;
      }
    }
    if (H.alarme && dp < 60 && (!H.soNoite || noite)) {
      let q = null, qd = H.alarme;
      for (const b of w.animals) if (b.hp > 0 && !b.pet && !b.dmLider && !b.tm?.ko && dmPerigo(b.sp)) {
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        if (d < qd) {
          qd = d;
          q = b;
        }
        if (d < H.alarme) D.pontos.push([b.x, b.z, "#ff5a4a"]);
      }
      if (q && D.aviso <= 0) {
        D.aviso = 25;
        const ang = Math.atan2(q.x - p.x, -(q.z - p.z)), rosa = ["norte", "nordeste", "leste", "sudeste", "sul", "sudoeste", "oeste", "noroeste"][Math.round((ang < 0 ? ang + TAU : ang) / (TAU / 8)) % 8];
        Sfx.tone(900, 620, 0.25, "square", 0.04);
        sys.toast(`${P.name} avisa: ${dmNome(q).toLowerCase()} a ${Math.round(Math.hypot(q.x - p.x, q.z - p.z))} m, ao ${rosa}!`, "b");
      }
    }
    if (H.radar && dp < 60) {
      const [tipo, r] = H.radar;
      if (tipo === "planta" || tipo === "pedra") {
        let n = 0;
        w.spatial.query(a.x, a.z, r, (c) => {
          if (n < 40 && c.kind === "node" && c.ref.amt >= 1 && c.ref.type === (tipo === "pedra" ? "rock" : "bush")) {
            n++;
            D.pontos.push([c.ref.x, c.ref.z, tipo === "pedra" ? "#d8d2c4" : "#ff9ad0"]);
          }
        });
      } else for (const b of w.animals) if (!b.pet && DM_RADAR[tipo](b, g) && Math.hypot(b.x - a.x, b.z - a.z) < r) D.pontos.push([b.x, b.z, b.hp <= 0 ? "#c9a0ff" : dmPerigo(b.sp) ? "#ff5a4a" : b.sp.habitat === "agua" ? "#7cd8ff" : "#ffe08a"]);
    }
    if (H.mapa) {
      P.mapT = (P.mapT ?? 0) - dt;
      if (P.mapT <= 0 && dp < 60) {
        P.mapT = 5;
        g.fog.reveal(a.x, a.z, H.mapa);
      }
    }
    if (H.guarda && P.mode !== "seguir" && P.stance !== "passivo" && !P.target) {
      let bd = H.guarda;
      for (const b of w.animals) {
        if (b.hp <= 0 || b.pet || b.dmLider || b.tm?.ko || (H.soCobra ? !DM_COBRA(b.sp) : !(b.aggro || dmPerigo(b.sp)))) continue;
        if (dmNada(a.sp) !== dmNada(b.sp) && dmNada(a.sp) && w.hf.waterDepth(b.x, b.z) < 0.4) continue;
        if (!dmNada(a.sp) && dmNada(b.sp) || b.sp.habitat === "ceu" || b.sp.habitat === "copa") continue;
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        if (d < bd) {
          bd = d;
          P.target = b;
        }
      }
      if (P.target && a.sp.plan === "formiga") {
        const C = g.combat;
        P.target.poisonT = 2;
        P.target.poisonDps = 4;
        P.target.poisonAcc ??= 0;
        C.fx.add(P.target);
        P.target = null;
      }
    }
    if (H.espanta) dmEspanta(g, a.x, a.z, H.espanta[1], H.espanta[0]);
    if (H.distrai && sys.threat && dp < 25 && dmBravo(sys.threat.a.sp)) sys.threat.a.petFoe = a;
    if (H.calma) for (const b of sys.pets) if (b.pet && Math.hypot(b.x - a.x, b.z - a.z) < H.calma) {
      b.pet.fome = Math.min(100, b.pet.fome + 0.03 * dt);
      b.pet.loyal = Math.min(100, b.pet.loyal + 0.03 * dt);
    }
    if (H.cresce) w.spatial.query(a.x, a.z, H.cresce, (c) => {
      const n = c.kind === "node" ? c.ref : null;
      if (!n || n.amt >= n.max || n.type === "rock") return;
      if (n.type === "bush") {
        const b = Math.ceil(n.amt);
        n.amt = Math.min(n.max, n.amt + dt * n.max / RES_INFO.bush.regen);
        if (Math.ceil(n.amt) !== b) w.changed.add(n);
      } else if (n.amt < 1) n.regenT -= dt;
    });
    if (dp < 20) {
      if (H.fome && P.mode === "seguir") p.stats.fome = Math.min(100, p.stats.fome + 0.11 * H.fome * dt);
      if (H.sono) D.sapo = 1;
      if (H.sorte) D.sorte = H.sorte;
      if (H.luz && noite) D.luz = H.luz;
    }
  }
}
/** Bolsa do bicho: clique passa a pilha de um lado para o outro. */
function dmAbreBolsa(g, a) {
  const P = a.pet, inv = g.player.inv, e = el("div", "dm-bolsa card"), casa = (s, l, i) => `<button class="slot" data-l="${l}" data-i="${i}" ${s ? `title="${esc(ITEMS[s.id].name)}"` : "disabled"}>${s ? ICON[s.id] + (s.qty > 1 ? `<span class="q">${s.qty}</span>` : "") : ""}</button>`;
  const pinta = () => {
    e.innerHTML = `<div class="dm-top"><h3>Bolsa de ${esc(P.name)}</h3><button class="btn sm ghost" data-x>Fechar</button></div><div class="dm-g">${P.bolsa.slots.map((s, i) => casa(s, "b", i)).join("")}</div><button class="btn sm" data-tudo>Pegar tudo</button><h4>Suas coisas</h4><div class="dm-g">${inv.slots.map((s, i) => casa(s, "p", i)).join("")}</div><p class="dm-n">Clique num item para passar de um lado para o outro.</p>`;
  };
  const passa = (de, para, i) => {
    const s = de.slots[i];
    if (!s) return;
    if (s.dur != null) {
      const j = para.slots.findIndex((x) => !x);
      if (j < 0) return;
      para.slots[j] = s;
      de.slots[i] = null;
      return;
    }
    const r = para.add(s.id, s.qty);
    if (r > 0) s.qty = r;
    else de.slots[i] = null;
  };
  e.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-x]")) return RAMOS.fecha();
    const b = ev.target.closest("[data-l]");
    if (ev.target.closest("[data-tudo]")) for (let i = 0; i < P.bolsa.size; i++) passa(P.bolsa, inv, i);
    else if (b) b.dataset.l === "b" ? passa(P.bolsa, inv, +b.dataset.i) : passa(inv, P.bolsa, +b.dataset.i);
    else return;
    P.cheia = false;
    g.player.syncHeld();
    pinta();
  });
  pinta();
  RAMOS.abre(g, e);
}
/* ---------------- ataque montado ---------------- */
function dmAtaca(g, esp) {
  const m = g.mec.mount, A = esp ? m.T.esp : m.T.golpe, P = m.a.pet;
  if (!A || m.dmGolpe) return;
  const cdK = esp ? "dmCdE" : "dmCd";
  if (m[cdK] > 0) return;
  if ((P.stam ?? 0) < A[6]) {
    if (!(g.mec.dmFala > 0)) {
      g.mec.dmFala = 2;
      g.mec.toast(`${P.name} está sem fôlego.`, "b");
    }
    return;
  }
  P.stam -= A[6];
  m[cdK] = A[4];
  m.dmGolpe = { A, t: 0, dur: A[5], feito: false, acertou: null };
  if (A[7].corre) {
    m.dmInv = A[7].corre;
    m.dmGolpe.acertou = new Set();
  }
  RAMOS.emit("anim", { quem: "montaria", a: m.a, tipo: A[0], dur: A[5], alvo: dmNaFrente(g, m.a, A)[0] ?? null });
  if (A[0] === "rugido") {
    Sfx.tone(130, 55, 1, "sawtooth", 0.16);
    Sfx.noise(0.6, 0.2, 240, 1.2);
  } else Sfx.play("swing");
}
/** Bichos que o golpe alcança, do mais perto para o mais longe. */
function dmNaFrente(g, a, A) {
  const fx = Math.sin(a.face), fz = Math.cos(a.face), out = [], meio = DM_MONTA[a.sp.id].agua || a.sp.id === "jacare" || a.sp.id === "onca" ? a.sp.size * 0.4 : a.sp.size * 0.33;
  for (const b of g.world.animals) {
    if (b === a || b.hp <= 0 || b.pet || b.dmLider || b.sp.plan === "formiga" || Math.abs(b.x - a.x) > 9 || Math.abs(b.z - a.z) > 9) continue;
    if (Math.abs(b.y - a.y) > 2.2) continue;
    const dx = b.x - a.x, dz = b.z - a.z, dc = Math.hypot(dx, dz), d = dc - b.sp.size * 0.3 - meio;
    if (d > A[3] || !A[7].volta && dc > 0.8 && (dx * fx + dz * fz) / dc < 0.35) continue;
    out.push([b, d]);
  }
  return out.sort((x, y) => x[1] - y[1]).map((x) => x[0]);
}
function dmGolpeTick(g, dt) {
  const m = g.mec.mount;
  if (!m || m.bravo) return;
  if (m.dmCd > 0) m.dmCd -= dt;
  if (m.dmCdE > 0) m.dmCdE -= dt;
  const G2 = m.dmGolpe;
  if (!G2) return;
  const a = m.a, A = G2.A, X = A[7], q = 0.85 + 0.15 * (a.pet?.eff ?? 1);
  G2.t += dt;
  const bate = (b) => g.combat.damageAnimal(b, Math.round(A[2] * q), { kb: X.kb ?? 1, weapon: "montaria" });
  if (X.corre) {
    /* investida: acerta uma vez cada um que estiver no caminho */
    for (const b of dmNaFrente(g, a, A)) if (!G2.acertou.has(b) && (G2.t > G2.dur / 2 || dmPertoDe(a, b))) {
      G2.acertou.add(b);
      bate(b);
    }
  } else if (!G2.feito && G2.t >= G2.dur / 2) {
    G2.feito = true;
    if (X.espanta) {
      const n = dmEspanta(g, a.x, a.z, X.espanta, "", 7);
      if (n) g.mec.toast(`O rugido espantou ${n} bicho${n > 1 ? "s" : ""}.`, "g");
      for (const b of g.world.animals) if (b.dmMedo > 6) g.mec.threat = null;
    } else {
      const L = dmNaFrente(g, a, A);
      for (const b of X.todos ? L : L.slice(0, 1)) bate(b);
    }
  }
  if (G2.t >= G2.dur && !(m.dmInv > 0)) m.dmGolpe = null;
}
const dmPertoDe = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < (a.sp.size + b.sp.size) * 0.38 + 0.5;
/* ---------------- fumaça e isca ---------------- */
const DM_FUM = { geo: null, mat: null };
function dmJoga(g, id) {
  const p = g.player, f = g.cam.forward(), D = dmDe(g), hf = g.world.hf, agua = id === "isca_sono";
  let k = agua ? 6 : 4;
  /* mira de leve: puxa para o alvo certo que estiver na frente */
  let x = p.x + f.x * k, z = p.z + f.z * k, bd = 5;
  for (const a of g.world.animals) {
    if (a.hp <= 0 || a.pet || a.dmLider || (DM_ESP[a.sp.id]?.[5] ?? "") !== (agua ? "isca" : "fumaca")) continue;
    const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz);
    if (d > 11 || (dx * f.x + dz * f.z) / (d || 1) < 0.6) continue;
    const q = Math.hypot(a.x - x, a.z - z);
    if (q < bd) {
      bd = q;
      x = a.x;
      z = a.z;
    }
  }
  if (agua && hf.waterDepth(x, z) < 0.3) return g.hud.toast("A isca de sono é para jogar na água, perto de um cardume.", "b");
  if (!p.inv.remove(id, 1)) return;
  p.face = Math.atan2(x - p.x, z - p.z);
  p.action = 0.5;
  p.actionKind = "work";
  p.syncHeld();
  RAMOS.emit("anim", { quem: "jogador", tipo: "arremesso", dur: 0.5 });
  Sfx.play(agua ? "thunk" : "break");
  D.fumaca.push({ x, z, y: agua ? hf.cfg.water : Math.max(hf.H(x, z), hf.cfg.water), t: 0, dur: agua ? 6 : 7, r: agua ? 7 : 4.2, tipo: agua ? "isca" : "fumaca", pulso: 0.4 });
  if (D.fumaca.length > 4) D.fumaca.shift();
}
function dmFumaca(g, D, dt) {
  const L = D.fumaca, N = 14;
  if (!L.length) {
    if (D.fMesh && D.fMesh.count) D.fMesh.count = 0;
    return;
  }
  if (!D.fMesh) {
    D.fMesh = new InstancedMesh(DM_FUM.geo ??= new BoxGeometry(1, 1, 1), DM_FUM.mat ??= new MeshBasicMaterial({ color: 11045856, transparent: true, opacity: 0.3, depthWrite: false }), 4 * N);
    D.fMesh.frustumCulled = false;
    g.gfx.scene.add(D.fMesh);
    D.fO = new Object3D();
  }
  let n = 0;
  const o = D.fO;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i];
    f.t += dt;
    f.pulso -= dt;
    if (f.pulso <= 0) {
      f.pulso = 1.5;
      const vistos = new Set();
      for (const a of g.world.animals) {
        if (a.hp <= 0 || a.pet || a.dmLider || Math.hypot(a.x - f.x, a.z - f.z) > f.r + (a.sp.plan === "formiga" ? 3 : 0) || a.y - f.y > 6) continue;
        const modo = DM_ESP[a.sp.id]?.[5];
        if (modo ? modo !== f.tipo : f.tipo === "isca" || a.sp.size > 0.45) continue;
        if (a.tm && vistos.has(a.tm)) continue;
        dmSono(a, 24, f.tipo, g);
        if (a.tm) vistos.add(a.tm);
      }
    }
    if (f.t > f.dur) {
      L.splice(i, 1);
      continue;
    }
    const k = Math.min(1, f.t / 0.8), some = Math.min(1, (f.dur - f.t) / 1.2), alt = f.tipo === "isca" ? 0.05 : 1;
    for (let j = 0; j < N; j++) {
      const an = j * 2.4 + f.t * 0.3, r = f.r * 0.8 * k * Math.sqrt((j + 0.5) / N), s = (0.5 + j % 4 * 0.2) * k * some * f.r * 0.28;
      o.position.set(f.x + Math.cos(an) * r, f.y + 0.25 * alt + (j % 5 * 0.28 + Math.sin(f.t + j) * 0.12) * alt, f.z + Math.sin(an) * r);
      o.rotation.set(0, an, 0);
      o.scale.set(s, s * (f.tipo === "isca" ? 0.06 : 0.7), s);
      o.updateMatrix();
      D.fMesh.setMatrixAt(n++, o.matrix);
    }
  }
  D.fMesh.count = n;
  D.fMesh.instanceMatrix.needsUpdate = true;
}
/* ---------------- entrada (clique) ---------------- */
{
  const C = Combat.prototype, inp0 = C.input;
  C.input = function(inp, dt) {
    const g = this.g, m = g.mec?.mount, livre = !g.dead && !g.uiOpen && this.p.stats.alive && !g.ghost && !g.build?.ghost;
    if (m && !m.bravo) {
      this.drawing = this.aiming = this.blocking = false;
      this.draw = this.aimT = 0;
      if (livre) {
        if (inp.clicks > 0 || this.lmb && inp.locked) dmAtaca(g, false);
        else if (this.rmb && inp.enabled) dmAtaca(g, true);
      }
      return;
    }
    const id = this.p.heldItem;
    if (livre && inp.clicks > 0 && this.p.action <= 0.05 && (id === "fumaca_sono" || id === "isca_sono")) {
      dmJoga(g, id);
      return;
    }
    return inp0.call(this, inp, dt);
  };
  /* a munição de sono é do ramo mesas; aqui só se marca que o acerto não é pancada */
  const ld0 = C.land;
  C.land = function(pr, end) {
    DM_TIRO.sono = /_sono$/.test(pr.kind);
    try {
      return ld0.call(this, pr, end);
    } finally {
      DM_TIRO.sono = false;
    }
  };
  const sh0 = Player.prototype.syncHeld;
  Player.prototype.syncHeld = function() {
    sh0.call(this);
    const m = MEC.sys?.mount;
    if (m && MEC.sys.p === this && !m.bravo && this.heldItem !== "tocha") this.char.setHeld(null);
  };
  /* pontos do radar no minimapa */
  const dm0 = Hud.prototype.drawMini;
  Hud.prototype.drawMini = function(p, world, fog) {
    dm0.call(this, p, world, fog);
    const D = game?.dm;
    if (!D || !D.pontos.length || game.player !== p) return;
    const c = this.mctx, S = 170, k = S / (world.hf.cfg.half > 500 ? 120 : 60);
    for (const [x, z, cor] of D.pontos) {
      const dx = (x - p.x) * k, dz = (z - p.z) * k;
      if (dx * dx + dz * dz > 158 * 158) continue;
      c.fillStyle = cor;
      c.fillRect(S + dx - 4, S + dz - 4, 8, 8);
    }
  };
  /* arbustos e árvores às vezes dão folhas, insetos, castanha e cipó-do-sono (mapas antigos) */
  const ft0 = Game.prototype.findTarget;
  Game.prototype.findTarget = function() {
    const t = ft0.call(this);
    if (t && (t.kind === "npc" || t.kind === "animal" && t.a.tm?.ko && !t.a.pet)) return t;
    /* quem dorme tem preferência sobre os seus bichos, plantas e água */
    const p = this.player;
    let b = null, bd = 2.4;
    for (const a of this.world.animals) {
      if (!a.tm?.ko || a.hp <= 0 || a.pet || Math.abs(a.x - p.x) > 5 || Math.abs(a.z - p.z) > 5 || a.y - p.y > 2.6) continue;
      const d = Math.hypot(a.x - p.x, a.z - p.z) - a.sp.size * 0.35;
      if (d < bd) {
        bd = d;
        b = a;
      }
    }
    return b ? { kind: "animal", a: b } : t;
  };
  const act0 = Game.prototype.act;
  Game.prototype.act = function() {
    const t = this.target, n = t && t.kind === "node" ? t.n : null, q = n ? n.amt : 0;
    act0.call(this);
    if (!n || n.amt >= q || n.type !== "bush" && n.type !== "tree") return;
    const D = dmDe(this), v = new Vector3(n.x, n.y + 1.7, n.z), r = Math.random();
    const L = n.type === "bush" ? [["cipo_sono", 0.14], ["folhas", 0.24], ["insetos", 0.14], ["castanha", 0.06]] : [["folhas", 0.12], ["castanha", 0.08], ["insetos", 0.04], ["cipo_sono", 0.05]];
    let s = 0;
    for (const [id, c] of L) if (r < (s += c)) {
      if (this.player.inv.room(id) > 0) this.give(id, 1, v);
      if (id === "cipo_sono") this.tip("dm_cipo", "Cipó-do-sono! Com madeira e fibra ele vira dardo sonífero, para adormecer e domar bichos.");
      break;
    }
    if (D.sorte && Math.random() < D.sorte) this.give(n.type === "bush" ? "frutas" : "madeira", 1, v);
  };
}
/* ---------------- barras sobre o bicho ---------------- */
function dmHud(g, D) {
  const p = g.player, cam = g.gfx.camera, L = [];
  if (!g.dead) for (const a of g.world.animals) {
    const T = a.tm;
    if (!T || a.pet || a.hp <= 0 || T.dono !== a || !(T.torpor > 0)) continue;
    const d = Math.hypot(a.x - p.x, a.z - p.z);
    if (d < 45) L.push([a, d]);
  }
  if (L.length > 1) L.sort((x, y) => x[1] - y[1]);
  if (!D.el) {
    D.el = el("div");
    g.hud.root.append(D.el);
  }
  while (D.barras.length < Math.min(6, L.length)) {
    const e = el("div", "dm-bar", `<b></b><div class="s"><i></i></div><div class="c"><i></i></div>`);
    D.el.append(e);
    D.barras.push({ e, n: e.querySelector("b"), s: e.querySelector(".s i"), c: e.querySelector(".c i"), cc: e.querySelector(".c"), k: "" });
  }
  for (let i = 0; i < D.barras.length; i++) {
    const B = D.barras[i], it = L[i], a = it?.[0], s = a && g.hud.project(cam, a.x, a.y + (a.tm.ko ? a.sp.size * 0.25 + 0.45 : a.sp.size * 0.6 + 0.5), a.z);
    if (!s) {
      if (B.k !== "x") B.e.style.display = "none";
      B.k = "x";
      continue;
    }
    B.e.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-100%)`;
    const T = a.tm, S = DM_SONO[a.sp.id], so = Math.min(100, Math.round(T.torpor / S * 100)), co = Math.round(T.prog), seg = Math.ceil(T.torpor / 1.35 / 5) * 5, k = `${a.id}|${so}|${co}|${T.ko}|${T.prato?.length}|${seg}`;
    if (B.k === k) continue;
    B.k = k;
    B.e.style.display = "block";
    B.n.textContent = T.ko ? `💤 ${dmNome(a)} · ${seg} s${T.prato.length ? "" : " · com fome"}` : `${dmNome(a)} · sono ${so}%`;
    B.e.classList.toggle("fim", T.ko && seg < 25);
    B.s.style.width = so + "%";
    B.cc.style.display = T.ko ? "block" : "none";
    B.c.style.width = co + "%";
  }
}
/* ---------------- ligação com a partida ---------------- */
RAMOS.on("init", (g) => {
  g.fauna._as = new Vector3(0.6, 0.6, 0.6); // formiga perto do tamanho real, mas ainda visível
});
RAMOS.on("antes", (dt, g) => {
  const D = dmDe(g);
  if (D.pronto || !g.mec) return;
  D.pronto = true;
  /* domados do save: bolsa e o resto do cardume */
  const L = (g.ramosSave?.doma?.pets ?? []).slice();
  for (const a of g.mec.pets) {
    const i = L.findIndex((s) => s.sp === a.sp.id && s.n === a.pet.name), s = i >= 0 ? L.splice(i, 1)[0] : null;
    dmBolsa(a, s?.b);
    if (s?.t) a.pet.colT = s.t;
    const o = g.world.animals[a.pet.orig];
    a.homeX = a.x;
    a.homeZ = a.z;
    if (!dmCardume(a.sp)) continue;
    const formiga = a.sp.plan === "formiga", B = o && o !== a && o.sp === a.sp && o.hp <= 0 ? g.world.animals.filter((b) => b.group === o.group && b !== o && !b.pet && b.sp === a.sp && b.hp > 0) : [];
    if (!B.length) for (let k = 0; k < (formiga ? 14 : 6); k++) B.push(g.mec.newAnimal(a.sp, a.x, a.z));
    B.forEach((b, k) => {
      b.dmLider = a;
      b.dm = 1;
      if (formiga) b.phase = k / B.length * TAU;
      else {
        b.x = a.x + Math.sin(k) * 1.5;
        b.z = a.z + Math.cos(k) * 1.5;
      }
    });
  }
  for (const a of g.mec.cavHorses()) if (a.cav) a.cav.conf = 0;
  const h = g.hud.root.querySelector(".hint");
  if (h) h.innerHTML = h.innerHTML.replace("no animal: domar/ordens", "no bicho: comida/ordens");
});
/** Bichos que estavam dormindo quando o jogo foi salvo: acha o mesmo bicho e devolve sono, confiança e prato. */
function dmVolta(g, L) {
  for (const s of L) {
    let a = null, bd = 1e9;
    for (const b of g.world.animals) {
      if (b.sp.id !== s.sp || b.pet || b.hp <= 0 || b.tm || (b.ilK ?? b.id) !== s.k) continue;
      const d = Math.hypot(b.x - s.x, b.z - s.z);
      if (d < bd) {
        bd = d;
        a = b;
      }
    }
    if (!a || !DM_ESP[s.sp]) continue;
    Object.assign(a, { x: s.x, z: s.z, y: s.y, hp: s.hp, perch: null, wp: null, state: "desacordado" });
    Object.assign(dmTm(a, g.world), { ko: true, torpor: s.t, prog: s.p, eff: s.e, fomeT: s.f, prato: s.c.filter((id) => ITEMS[id]) });
  }
}
RAMOS.on("tick", (dt, g) => {
  const D = dmDe(g);
  if (!g.mec) return;
  if (!D.voltou) {
    D.voltou = true;
    dmVolta(g, g.ramosSave?.doma?.dorme ?? []);
  }
  dmGolpeTick(g, dt);
  dmFumaca(g, D, dt);
  D.tH += dt;
  if (D.tH >= 1) {
    dmHabil(g, D, D.tH);
    D.tH = 0;
  }
  if (D.luz && g.torch.intensity < D.luz) g.torch.intensity = D.luz;
  dmHud(g, D);
});
RAMOS.on("salva", (o, g) => {
  if (!g.mec || !g.dm?.pronto) {
    if (g.ramosSave?.doma) o.doma = g.ramosSave.doma;
    return;
  }
  const r = (v) => Math.round(v * 100) / 100;
  o.doma = { dorme: g.world.animals.filter((a) => a.tm?.ko && a.tm.dono === a && a.hp > 0 && !a.pet).map((a) => ({ sp: a.sp.id, k: a.ilK ?? a.id, x: r(a.x), y: r(a.y), z: r(a.z), hp: r(a.hp), t: r(a.tm.torpor), p: r(a.tm.prog), e: a.tm.eff, f: r(a.tm.fomeT), c: a.tm.prato })), pets: g.mec.pets.filter((a) => a.pet && a.hp > 0).map((a) => ({ sp: a.sp.id, n: a.pet.name, b: a.pet.bolsa ? a.pet.bolsa.toJSON() : 0, t: a.pet.colT ? Math.round(a.pet.colT) : 0 })) };
});
/* ==== fim [doma] ==== */
