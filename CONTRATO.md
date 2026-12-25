# Contrato dos ramos do MineARK
Jogo de navegador (three.js embutido, tudo em UM módulo). Dono: Gustavo. Textos do jogo e comentários em português do Brasil, simples e curtos.

## Pastas
- `assets/base.js`: jogo original. NINGUÉM edita. Leia com grep/sed (as seções começam por `/* ==== [nome] ==== */`; o jogo começa na linha ~19800, antes é three.js).
- `ramos/<seu>.js` e `ramos/<seu>.css`: seu código. É colado no fim do módulo, então enxerga todas as classes, funções e consts do jogo. Só você edita os seus.
- `patches/<seu>.json`: remendos mínimos na base, lista de {por, acha, troca}; `acha` precisa aparecer exatamente 1 vez. Use só quando envolver um prototype não resolver.
- `ramos/nucleo.js`: base comum (eventos, itens, janela). NÃO edite; se faltar algo, faça no seu ramo e diga no relatório.
- Montar: `python3 ferramentas/monta.py dist/<seu> --teste --so nucleo,<seu>`. Testar: `ferramentas/joga.py` (robô; leia o cabeçalho). Rascunhos em /tmp/<seu>/. Não mexa em dist/ dos outros. Não faça commit nem push.
- Cada coisa tem UM dono: modelos na mão e poses = animacoes; munição, receitas e dano no jogador = mesas; sono, doma e montaria = doma; chão, água, recursos e bichos da ilha = ilha. Não crie reserva duplicada em outro ramo (cheque `typeof X !== "undefined"` ou use eventos). Prefixo próprio em tudo que declarar (const/func/class/CSS): ilha=`IL`, mesas=`MS`, mesas_modelos=`MM`, doma=`DM`, animacoes=`AN`, ajudante=`AJ`, coordenador=`CO`, plantas=`PL`, arvores=`AR`, lavoura=`LV`, ajustes=`NADO`/`CTL`. Nome global repetido quebra o jogo inteiro.

## Núcleo (`RAMOS`)
Eventos: `RAMOS.on(ev, fn, prio)`, `RAMOS.emit`, `RAMOS.pede` (primeira resposta != undefined).
- `init(g, init)` partida pronta (o save já foi lido: dados do seu ramo em `g.ramosSave.<seu>`); `antes(dt,g)`/`tick(dt,g)` a cada quadro; `salva(obj,g)` ponha `obj.<seu> = {...}`; `para(g)` limpar DOM/ouvintes.
- `alvos(consider, g)` ofereça alvo: `consider({kind:"seu_tipo",...}, x, z, raio, alcance)`; `usa(t,g)` devolva true se tratou a tecla E; `dica(t,g)` devolva o HTML da dica (`<kbd>E</kbd>Texto`).
- `RAMOS.abre(g, elemento, aoFechar)` / `RAMOS.fecha()` janela modal.
Eventos ENTRE ramos (quem emite → quem escuta):
- `anim` ({quem:"jogador"|"montaria", a?, tipo, dur, alvo?}): doma/mesas/combate emitem, animacoes toca. Tipos do jogador: arco_puxa, arco_solta, zarabatana, besta, espingarda, rifle, espada, picareta, machado, faca, lanca, porrete, comer, beber, fabricar, martelar, montar, arremesso. Da montaria: patada, mordida, chifrada, coice, investida, rabada, bicada, rugido. Sem o ramo animacoes nada quebra.
- `matou(a,g)` (sai do coordenador, uma vez por morte, seja do jogador ou de um domado), `domou(a,g)`, `fabricou(id,qtd,g)`.
- `dano_jogador` via `pede` (a armadura responde por último, prio 100; o traje zera "Calor" e corta "Lava" e "Queimando" pela metade; armadura comum não ajuda em calor nem queda): ({d,causa,src},g) devolve o novo dano (armadura/traje das mesas; calor/lava/queda da ilha usam causa "Lava","Calor","Queda").
  O ramo mesas envolve `Game.prototype.hurt` UMA vez e chama esse `pede`.
- `coleta` via `pede`: (n, g) a ilha responde a rochas de minério.
- `bau_perto` via `pede`: (x,z,r,g) devolve lista de inventários próximos (mesas).
Itens: todos os ids já estão em `ramos/nucleo.js`. Não crie outro id para a mesma coisa. Receitas: `RECIPES` é o que se faz na mão.

## Regras que não se negociam
1. **Leve.** Alvo: notebook fraco no gráfico Baixo (`g.Q.dry`) e PC i5-7400 + GTX 1060 no Alto. Referência hoje no robô: Médio 3,0 ms/passo, 439 mil triângulos, 227 chamadas; Baixo 1,8 ms/passo, 154 mil, 144. Use InstancedMesh, geometria mesclada (`bake`), materiais compartilhados (`mat()`), nada de `new` por quadro em laço quente, nada de PointLight nova depois do carregamento (recompila tudo).
2. **Saves e mapas antigos continuam funcionando** (ids `vale` = Vale do Rio Verde, a mata amazônica, e `serra`; save sem `ramos`). O modo online (seção [online]) também: não mude o formato das mensagens dele.
3. **Celular**: há camada de toque ([mobile-back]/[mobile-front]). Toda ação nova precisa funcionar sem teclado (reaproveite E/clique, ou avise no relatório o botão que falta: o ajudante faz).
4. Visual: chão liso, árvores/bichos/objetos em blocos, como já é.
5. Termine com testes no robô: zero erros, números de ms/passo e triângulos antes/depois, e veja fotos (Read no PNG).

## Decisões do Gustavo
- Ilha de 2 km x 2 km; personagem 1,80 m; bichos em tamanho real. Ferro em rochas espalhadas (estilo ARK), mais longe da praia = mais. Caverna de verdade embaixo da terra, só uma entrada. Rio no topo da serra que vira cachoeira.
- Lava: dano forte e rápido ao encostar, depois queima aos poucos. Queda machuca; cair em água funda não machuca de altura nenhuma.
- TODO bicho precisa ser adormecido para domar (também anta, capivara, cavalos). Montar com sela em bicho com ≥ 90 cm no dorso ou ≥ 2 m se nada, MAIS a onça-pintada (é a do Pantanal, a grande). Sem montaria voadora. Montado, o ataque é o do bicho, como no ARK.
- Animações de verdade: arco com as duas mãos puxando a corda, patada da onça, etc.
- 12 mesas de trabalho. Espingarda existe.
Documentos (leia com mcp__Claude_Docs__read; payload {"kind":"view"}): ilha doc 8bcd7498-bc5d-4648-9a80-33ef8353468b nó e76e304f-4daf; doma doc 426cb3f2-ddcc-4a32-848d-7dcde3df3c12 nó 63bbfa3d-e2e9; mesas doc cd926d55-c660-4bfa-abe9-96568135a102 nó efd884af-5986. São a especificação; não edite os documentos.
Maquete da ilha (visual e formas aprovados): /home/claude/ilha2/index.html (código em build.py; three r128, escala menor).

## Coordenação (para quem mexer depois)
- Altura com duas camadas: na ilha, `hf.H(x,z)` depende de `hf.yRef` (altura de quem pergunta). Fora do passo do jogador ou do bicho, use `IL.chao(g,x,z,y)` ou `ilCtx`. Objeto parado salva o próprio y.
- Nos mapas antigos a altura vem de uma grade de 0,5 m preenchida na primeira consulta (coordenador). Quem mudar o relevo depois do `init` precisa limpar `hf.coA`.
- Nada de laço grande num quadro só: `ILMundo.obra` é um gerador que gasta 1,5 ms por vez. Copas a mais de 88 m usam o modelo simples.
- Nenhuma espécie pode faltar na ilha: `IL_MIN` garante grupos em todos os níveis gráficos. Espécie nova entra em `IL_FAUNA` e em `DM_ESP`.
- Antes de publicar: `testes/tudo.sh` (inclui `percurso.py`, um jogador novo do corte da árvore à colheita), `python3 testes/fumaca.py --longo`, `ferramentas/publica.sh`, `python3 testes/pagina.py`.

## Ordem de montagem e donos
`nucleo, ilha, mesas_modelos, mesas, doma, animacoes, ajudante, coordenador, plantas, arvores, lavoura, ajustes`. O jogo é sempre montado inteiro: um ramo pode chamar função de outro em tempo de jogo, sem conferir se existe.

- **plantas** (`PL`, `pl`): só aparência. `plGeo(cultura, 0 a 3)`, `plCanteiro()`, `plMuda(estilo)`, `plToco(estilo)`, `plChao(id)` (folhagem, cipó-do-sono, castanha e cupim da ilha), ícones das plantas, roças das vilas, cor dos troncos e luz do capim. Um material só: `plMat()`. Até uns 250 triângulos por planta.
- **arvores** (`AR`, `ar`): corte, toco, mudas, volta de pedra e minério, tempo do dia.
  - Toda árvore leva 6 batidas (menos com machado), dá a mesma madeira, solta 2 mudas e NÃO volta. Mais uma batida tira o toco (1 madeira). Construir em cima também tira.
  - Muda na mão + E planta; vira árvore em 24 min; arrancar antes devolve a muda. Árvore cortada pela vila é replantada por ela.
  - Pedra e minério voltam em 24 min no mesmo lugar, mesmo longe; dentro de construção esperam.
  - Um dia = 24 min (`DAY_LEN` = `IL_DIA` = 1440). Salvamento de antes disso: `ramos.ilha.v` < 2, os tempos esticam ao abrir.
  - Para os outros: `arOcupado(g, x, z, r, y, alto)` tem construção?; `arOcupa(x, z, r)` tem árvore, toco ou muda?; `arSolo(g, x, z)` por que nada se planta aqui; `arCapim(g, x, z, r, sai)` tira capim; `arAgora(g)` relógio em segundos. Evento `plantou(n, g)`.
- **lavoura** (`LV`, `lv`): roça do jogador, itens de comida e sementes, venda nas vilas. Semente na mão + E ara 1 m e planta (segurar planta em fila); cresce pelo relógio do jogo, longe e dormindo também. `lvOcupa(x, z, r)` tem canteiro? Evento `colheu(cultura, g)`. A ordem de `LV_CULT` vai no salvamento: cultura nova entra no fim.
- **ajustes** (`NADO`, `nado`, `CTL`): só a ilha no menu (`vale` e `serra` ficam para abrir mundos antigos), correr e agachar (o botão de correr do celular usa a tecla virtual `Correr`), nado dos bichos de terra (`nadoCala` = quanto do corpo fica na água).
- Nada no chão pode parecer preto de dia: modelo novo usa `PLMonta` (normal puxada para cima) ou cor clara. Confira nos três níveis, do lado da sombra.
- Alvo no chão: `RAMOS.on("alvos", ...)`, `usa` e `dica`; só ofereça plantar com semente ou muda na mão e sem outra coisa mais perto.
