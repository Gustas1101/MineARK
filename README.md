# MineARK

Jogo de sobrevivência e civilização em 3D no navegador, em visual de blocos, na mata amazônica. Cace, pesque, domestique e monte animais brasileiros, construa sua base peça por peça como no ARK e visite vilas com moradores. Feito em JavaScript com three.js, sem instalação.

## Como jogar

Abra o `index.html` por um servidor web. Abrir com dois cliques não funciona, porque o jogo é um módulo JavaScript. Duas formas de fazer isso:

- **GitHub Pages:** no repositório, vá em *Settings → Pages* e escolha a branch `main` e a pasta `/ (root)`. O GitHub mostra o link do jogo nessa mesma tela depois de alguns minutos.
- **No computador:** dentro da pasta, rode `python3 -m http.server 8000` e abra `http://localhost:8000`.

## O que tem no jogo

- **Mundo:** mata amazônica fechada, rios, ciclo de dia e noite, minimapa e mapa com névoa.
- **Personagem:** criador de personagem com cabelo, roupa, pinturas corporais (urucum, jenipapo, argila) e acessórios.
- **Combate:** golpe com animação, tacape, faca, lança de arremesso, arco e flecha, zarabatana com dardo envenenado e escudo. As armas se desgastam.
- **Construção estilo ARK:** fundações, paredes, portas, janelas, tetos, escadas e telhados que se encaixam, em madeira e palha ou pedra, com vários andares.
- **Fauna:** mais de 60 espécies brasileiras, a maioria amazônicas, com andaduras de verdade. Caçar espécies ameaçadas tem consequências na vila.
- **Domesticar e montar:** anta, búfalo, jacaré e cavalos. A doma de cavalos tem aproximação agachado, comida certa, cabresto e rodeio.
- **Pesca:** vara, iscas, minigame de tensão da linha e 12 peixes amazônicos.
- **Vilas:** casas onde dá para entrar, mobiliadas, com moradores que dormem nas redes. Potes e baús podem ser saqueados, mas pegar algo com dono é roubo.

## Controles principais

| Tecla | Ação |
|---|---|
| WASD | andar |
| Shift | correr ou galopar |
| Ctrl | agachar |
| Espaço | pular |
| E | interagir, domar, montar ou descer |
| Clique | atacar ou coletar |
| Botão direito | defender ou mirar |
| Tab | inventário |
| C | fabricar |
| B | construir |
| M | mapa |
| V | câmera |
| L | registro de pesca |
| Esc | pausa |

Na construção: **R** gira a peça, **T** troca o ponto de encaixe, **G** troca o material e segurar **X** desmonta a peça.

## No celular

O jogo reconhece tela de toque sozinho e mostra joystick à esquerda e botões à direita. A câmera gira arrastando o dedo e a pinça dá zoom. Botões de contexto aparecem na construção, na pesca e na montaria. Em *Pausa → Controles de toque* dá para ajustar sensibilidade, tamanho e transparência dos botões, modo canhoto, vibração e qualidade gráfica. Jogue com o celular deitado.

## Jogar com amigos

Em *Jogar com amigos*, no menu, uma pessoa abre a sala e passa o código (parecido com `ONCA-7K3P`) ou o link do convite, que fica na pausa. Até 4 jogadores. O mundo fica no computador de quem abriu, que precisa deixar o jogo aberto na tela. **Enter** abre o chat.

Primeira etapa pronta: ver os outros jogadores, chat e mesmo horário. Árvores, bichos, baús e construções ainda são separados para cada um.

## Gráficos e FPS

Em *Gráficos*, no menu ou na pausa, há quatro níveis: Ultra, Alto, Médio e Baixo. O **Baixo** é para notebook fraco: cores lisas, sem sombras, sem capim, sem nuvens e com visão mais curta. Computadores com vídeo integrado já começam nele.

O contador de FPS fica no alto da tela e pode ser desligado na pausa. Se o jogo travar, confira no Chrome se *Configurações → Sistema → Usar aceleração gráfica quando disponível* está ligado.

## Arquivos

- `index.html`: página do jogo.
- `assets/game.js`: o jogo inteiro, com o three.js incluído no começo do arquivo e o código do jogo depois.
- `assets/game.css`: estilos da interface.
- `servidor/`: servidor das salas online (Cloudflare Workers). Só repassa mensagens entre o anfitrião e os convidados.
