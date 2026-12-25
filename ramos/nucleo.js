/* ==== [nucleo] ==== */
/* Base comum dos ramos novos: eventos, itens compartilhados e janelas. Quem precisa conversar com outro ramo passa por aqui. */
const RAMOS = {
  ouvintes: Object.create(null),
  /** Registra uma função num evento. prio menor roda antes. */
  on(ev, fn, prio = 0) {
    const l = this.ouvintes[ev] ??= [];
    l.push({ fn, prio });
    l.sort((a, b) => a.prio - b.prio);
  },
  /** Chama todos. Um ramo com erro não derruba os outros (o erro sai uma vez no console). */
  emit(ev, ...a) {
    const l = this.ouvintes[ev];
    if (l) for (const o of l) try {
      o.fn(...a);
    } catch (e) {
      this.erro(ev, e);
    }
  },
  /** Chama até alguém devolver algo diferente de undefined. */
  pede(ev, ...a) {
    const l = this.ouvintes[ev];
    if (l) for (const o of l) try {
      const r = o.fn(...a);
      if (r !== undefined) return r;
    } catch (e) {
      this.erro(ev, e);
    }
    return undefined;
  },
  vistos: new Set(),
  erro(ev, e) {
    const k = ev + "|" + e?.message;
    if (this.vistos.has(k)) return;
    this.vistos.add(k);
    console.error("[ramos:" + ev + "]", e);
  },
  /* --- janela modal (mesas etc.): só uma aberta por vez; Esc fecha; o jogo solta o mouse --- */
  janela: null,
  abre(g, el, aoFechar) {
    this.fecha();
    g.panel.hide();
    g.unlockForUI();
    document.body.appendChild(el);
    this.janela = { g, el, aoFechar };
  },
  fecha() {
    const j = this.janela;
    if (!j) return;
    this.janela = null;
    j.el.remove();
    j.aoFechar?.();
  }
};
{
  const step = Game.prototype.step;
  Game.prototype.step = function(dt) {
    RAMOS.emit("antes", dt, this);
    step.call(this, dt);
    RAMOS.emit("tick", dt, this);
  };
  const ser = Game.prototype.serialize;
  Game.prototype.serialize = function() {
    const d = ser.call(this);
    d.ramos = {};
    RAMOS.emit("salva", d.ramos, this);
    return d;
  };
  const load = Game.prototype.load;
  Game.prototype.load = function(d) {
    load.call(this, d);
    this.ramosSave = d.ramos ?? {};
  };
  const stop = Game.prototype.stop;
  Game.prototype.stop = function() {
    RAMOS.fecha();
    RAMOS.emit("para", this);
    stop.call(this);
  };
  const ui = Object.getOwnPropertyDescriptor(Game.prototype, "uiOpen").get;
  Object.defineProperty(Game.prototype, "uiOpen", { configurable: true, get() {
    return ui.call(this) || !!RAMOS.janela;
  } });
  const closeUI = Game.prototype.closeUI;
  Game.prototype.closeUI = function() {
    RAMOS.fecha();
    closeUI.call(this);
  };
  const act = Game.prototype.act;
  Game.prototype.act = function() {
    const t = this.target;
    if (t && this.player.stats.alive && this.player.action <= 0.05 && !this.ghost && !this.build?.ghost && RAMOS.pede("usa", t, this)) return;
    act.call(this);
  };
  const prompt = Game.prototype.promptFor;
  Game.prototype.promptFor = function(t) {
    if (t && !this.ghost && !this.build?.ghost) {
      const r = RAMOS.pede("dica", t, this);
      if (r !== undefined) return r;
    }
    return prompt.call(this, t) ?? "";
  };
}
/* --- itens compartilhados por todos os ramos: [nome, pilha, cor, tipo, valor, descrição, extras] --- */
{
  const I = {
    // materiais que se coletam no mapa
    minerio_cobre: ["Minério de cobre", 50, "#d9773a", "recurso", 4, "Vai na forja. Aparece na serra."],
    minerio_estanho: ["Minério de estanho", 50, "#b9c2c6", "recurso", 4, "Vai na forja, junto com o cobre, para fazer bronze."],
    minerio_ferro: ["Minério de ferro", 50, "#b5683c", "recurso", 6, "Rochas com veios alaranjados. Precisa de picareta de bronze."],
    minerio_ouro: ["Minério de ouro", 50, "#e8c23a", "recurso", 14, "Raro, perto das ruínas. Precisa de picareta de ferro."],
    minerio_titanio: ["Minério de titânio", 50, "#8f9fb5", "recurso", 20, "Só no vulcão. Precisa de picareta de aço."],
    obsidiana: ["Obsidiana", 50, "#3a2f4c", "recurso", 10, "Vidro de vulcão, cortante. Precisa de picareta de ferro."],
    carvao: ["Carvão", 50, "#2c2c31", "recurso", 3, "Combustível das fornalhas."],
    enxofre: ["Enxofre", 50, "#e6d84a", "recurso", 5, "Pó amarelo das cavernas. Entra na pólvora."],
    salitre: ["Salitre", 50, "#e9e6da", "recurso", 5, "Sal das cavernas. Entra na pólvora."],
    cristal: ["Cristal", 50, "#8a6cf0", "recurso", 12, "Brilha no escuro da caverna."],
    latex: ["Látex", 40, "#f2efe2", "recurso", 3, "Leite da seringueira. Vira borracha na fogueira.", { cook: "borracha" }],
    cipo_sono: ["Cipó-do-sono", 40, "#6a4fa0", "recurso", 4, "Planta da mata fechada. Base de tudo que faz bicho dormir."],
    folhas: ["Folhas", 50, "#5fa845", "recurso", 1, "Comida de preguiça, guariba e iguana."],
    castanha: ["Castanha", 40, "#7a4a26", "comida", 3, "Castanha-do-pará. +12 de fome.", { food: 12 }],
    insetos: ["Insetos", 40, "#8a6a3a", "recurso", 1, "Comida de tamanduá, tatu e sapo."],
    // materiais processados
    borracha: ["Borracha", 40, "#3a3630", "material", 7, "Látex fervido."],
    tijolo: ["Tijolo", 60, "#b5583a", "material", 4, "Barro cozido no forno de argila."],
    pote: ["Pote de barro", 20, "#c07a4a", "material", 5, "Cozido no forno de argila."],
    polvora: ["Pólvora", 60, "#4a4a4e", "material", 8, "Enxofre, salitre e carvão, feita no pilão."],
    lingote_bronze: ["Lingote de bronze", 40, "#c98a3e", "material", 14, "3 de cobre e 1 de estanho na forja."],
    lingote_ferro: ["Lingote de ferro", 40, "#b7bcc2", "material", 18, "2 de minério e 1 carvão na forja."],
    lingote_ouro: ["Lingote de ouro", 40, "#f0cf4a", "material", 40, "Minério de ouro derretido na forja."],
    lingote_aco: ["Lingote de aço", 40, "#8f9aa6", "material", 34, "Feito no forno alto."],
    lingote_titanio: ["Lingote de titânio", 40, "#a9b8cf", "material", 60, "Feito no forno alto."],
    // sono (doma)
    dardo_sono: ["Dardo sonífero", 40, "#8a6cd0", "material", 4, "Munição da zarabatana. Põe o bicho para dormir sem tirar vida."],
    flecha_sono: ["Flecha sonífera", 40, "#7a5cc0", "material", 5, "Munição do arco. Faz dormir, mas machuca um pouco."],
    cartucho_sono: ["Cartucho tranquilizante", 30, "#6a4fb0", "material", 16, "Munição da espingarda. O sonífero mais forte."],
    fumaca_sono: ["Fumaça de sono", 10, "#a58be0", "ferramenta", 12, "Jogue no chão perto de bichos minúsculos."],
    isca_sono: ["Isca de sono", 20, "#9a80d8", "ferramenta", 8, "Jogue na água para adormecer cardumes."],
    // armas e ferramentas
    besta: ["Besta", 1, "#6b4a2a", "ferramenta", 60, "Atira flechas com muita força.", { dmg: 4, dur: 220 }],
    espingarda: ["Espingarda", 1, "#5a5f66", "ferramenta", 160, "Usa cartuchos comuns ou tranquilizantes.", { dmg: 6, dur: 200 }],
    rifle: ["Rifle", 1, "#4a5260", "ferramenta", 320, "Longo alcance. Usa cartuchos comuns.", { dmg: 6, dur: 260 }],
    cartucho: ["Cartucho", 40, "#c0452e", "material", 8, "Munição da espingarda e do rifle."],
    espada_bronze: ["Espada de bronze", 1, "#c98a3e", "ferramenta", 70, "Lâmina equilibrada.", { dmg: 34, dur: 220 }],
    espada_aco: ["Espada de aço", 1, "#9aa6b2", "ferramenta", 160, "A melhor lâmina da ilha.", { dmg: 52, dur: 400 }],
    picareta_bronze: ["Picareta de bronze", 1, "#c98a3e", "ferramenta", 50, "Quebra ferro, enxofre e salitre.", { dmg: 14, dur: 260 }],
    picareta_ferro: ["Picareta de ferro", 1, "#b7bcc2", "ferramenta", 80, "Quebra ouro e obsidiana.", { dmg: 17, dur: 340 }],
    picareta_aco: ["Picareta de aço", 1, "#8f9aa6", "ferramenta", 130, "Quebra titânio.", { dmg: 20, dur: 460 }],
    picareta_titanio: ["Picareta de titânio", 1, "#a9b8cf", "ferramenta", 240, "A mais rápida de todas.", { dmg: 24, dur: 900 }],
    machado_ferro: ["Machado de ferro", 1, "#b7bcc2", "ferramenta", 80, "Corta madeira muito mais rápido.", { dmg: 20, dur: 340 }],
    // selas
    sela_leve: ["Sela leve", 1, "#b5794a", "ferramenta", 24, "Para pônei, cervo e ema."],
    sela_carga: ["Sela de carga", 1, "#8a5a34", "ferramenta", 60, "Para o búfalo. Leva mais peso."],
    sela_reforcada: ["Sela reforçada", 1, "#6a5a50", "ferramenta", 90, "Para onça e jacaré, que lutam."],
    arreio_agua: ["Arreio de água", 1, "#3f7f8a", "ferramenta", 50, "Para boto e peixe-boi."],
    // proteção (vestir na mesa de armadura ou no inventário)
    roupa_couro: ["Roupa de couro", 1, "#8a5a34", "armadura", 40, "Protege 12% do dano.", { prot: 0.12 }],
    armadura_bronze: ["Armadura de bronze", 1, "#c98a3e", "armadura", 140, "Protege 25% do dano.", { prot: 0.25 }],
    armadura_ferro: ["Armadura de ferro", 1, "#b7bcc2", "armadura", 220, "Protege 40% do dano.", { prot: 0.4 }],
    armadura_aco: ["Armadura de aço", 1, "#8f9aa6", "armadura", 380, "Protege 55% do dano.", { prot: 0.55 }],
    traje_calor: ["Traje contra calor", 1, "#d06a3a", "armadura", 420, "Aguenta o calor do vulcão. Protege 30% do dano.", { prot: 0.3, calor: true }],
    bau: ["Baú", 10, "#9c7346", "material", 12, "Guarda coisas. As mesas até 10 m usam o que está dentro."]
  };
  const letra = (c, n) => `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="5" width="22" height="22" rx="5" fill="${c}"/><text x="16" y="21" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${n.slice(0, 2)}</text></svg>`;
  for (const [id, [name, stack, color, kind, value, desc, extra]] of Object.entries(I)) {
    ITEMS[id] ??= { id, name, stack, color, kind, value, desc, ...extra };
    ICON[id] ??= letra(color, name); // o ramo [ajudante] troca por desenhos
  }
}
/* ==== fim [nucleo] ==== */
