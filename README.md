# MineARK

Jogo de sobrevivência e civilização em 3D no navegador, em visual de blocos, na mata amazônica. Cace, pesque, domestique e monte animais brasileiros, construa sua base peça por peça como no ARK e visite vilas com moradores. Feito em JavaScript com three.js, sem instalação.

## Como jogar

Abra o `index.html` do jogo montado por um servidor web. Abrir com dois cliques não funciona, porque o jogo é um módulo JavaScript. Duas formas de fazer isso:

- **GitHub Pages:** no repositório, vá em *Settings → Pages* e escolha a branch `main` e a pasta `/ (root)`. O jogo montado (`index.html` e `assets/`) precisa estar na raiz dessa branch. O GitHub mostra o link do jogo nessa mesma tela depois de alguns minutos.
- **No computador:** monte o jogo (veja *Montar e testar*), rode `python3 -m http.server 8000 -d dist/tudo` e abra `http://localhost:8000`.

## O que tem no jogo

- **Mundo:** mata amazônica fechada, rios, ciclo de dia e noite, minimapa e mapa com névoa.
- **Personagem:** criador de personagem com cabelo, roupa, pinturas corporais (urucum, jenipapo, argila) e acessórios.
- **Combate:** golpe com animação, tacape, faca, lança de arremesso, arco e flecha, zarabatana com dardo envenenado e escudo. As armas se desgastam.
- **Construção estilo ARK:** fundações, paredes, portas, janelas, tetos, escadas e telhados que se encaixam, em madeira e palha ou pedra, com vários andares.
- **Fauna:** mais de 60 espécies brasileiras, a maioria amazônicas, com andaduras de verdade. Caçar espécies ameaçadas tem consequências na vila.
- **Ilha:** mapa de 2 km x 2 km com praia, mata fechada, serra com cachoeira, caverna e vulcão. Lava, calor e queda machucam; cair em água funda não.
- **Mesas de trabalho:** 12 mesas, da bancada à oficina avançada, cada uma com suas receitas. Elas usam a mochila e os baús a até 10 m.
- **Minérios e eras:** cobre e estanho viram bronze, depois vêm ferro, aço e titânio. Cada picareta quebra o minério da era seguinte.
- **Árvores:** toda árvore cai com 6 batidas (menos com machado), solta 2 mudas e não volta sozinha. Mais uma batida tira o toco. Limpe uma área para construir e replante onde quiser: a muda vira árvore em 24 minutos. Pedra e minério voltam no mesmo lugar em 24 minutos.
- **Plantação:** cenoura, batata, mandioca, milho e abóbora. As sementes saem de arbustos, da folhagem e das vilas. Plante, espere, colha e asse na fogueira.
- **Tempo:** um dia de jogo dura 24 minutos.
- **Doma por sono:** adormeça o bicho com dardo, flecha ou cartucho, dê a comida certa e mantenha-o dormindo até a confiança encher.
- **Montaria:** cada bicho pede a sua sela. De couro: cavalos e anta. Leve: pônei, cervo e ema. De carga: búfalo. Reforçada: onça e jacaré. Arreio de água: boto e peixe-boi. Montado, o ataque é o do bicho.
- **Guia de progressão:** a aba Tarefas (J) mostra os próximos passos e marca sozinha o que já foi feito.
- **Pesca:** vara, iscas, minigame de tensão da linha e 12 peixes amazônicos.
- **Vilas:** casas onde dá para entrar, mobiliadas, com moradores que dormem nas redes. Potes e baús podem ser saqueados, mas pegar algo com dono é roubo.

## Controles principais

| Tecla | Ação |
|---|---|
| WASD | andar |
| W duas vezes | correr ou galopar, até soltar o W |
| Shift | agachar; nadando ou com boto e peixe-boi, mergulhar |
| Espaço | pular |
| E | interagir, domar, montar ou descer, abrir mesas e baús |
| E com muda ou semente na mão | plantar (segurar planta sementes em fila) |
| Clique | atacar ou coletar; montado, ataque do bicho |
| Botão direito | defender ou mirar; montado, ataque especial |
| T | trocar munição |
| Tab | inventário |
| C | fabricar |
| B | construir |
| J | tarefas e próximos passos |
| Q | comer |
| 1 a 6 | item na mão |
| M | mapa |
| V | câmera |
| L | registro de pesca |
| Esc | pausa |

Na construção: **R** gira a peça, **T** troca o ponto de encaixe, **G** troca o material e segurar **X** desmonta a peça.

## No celular

O jogo reconhece tela de toque sozinho e mostra joystick à esquerda e botões à direita. A câmera gira arrastando o dedo e a pinça dá zoom. Botões de contexto aparecem na construção, na pesca, na montaria e com arma de munição na mão (botão *Munição*). Montado, o botão dourado ataca, o de cima faz o golpe especial do bicho e, com boto ou peixe-boi, aparece o de mergulho. Em *Pausa → Controles de toque* dá para ajustar sensibilidade, tamanho e transparência dos botões, modo canhoto, vibração e qualidade gráfica. Jogue com o celular deitado.

## Jogar com amigos

Em *Jogar com amigos*, no menu, uma pessoa abre a sala e passa o código (parecido com `ONCA-7K3P`) ou o link do convite, que fica na pausa. Até 4 jogadores. O mundo fica no computador de quem abriu, que precisa deixar o jogo aberto na tela. **Enter** abre o chat.

Primeira etapa pronta: ver os outros jogadores, chat e mesmo horário. Árvores, bichos, baús e construções ainda são separados para cada um.

## Gráficos e FPS

Em *Gráficos*, no menu ou na pausa, há quatro níveis: Ultra, Alto, Médio e Baixo. O **Baixo** é para notebook fraco: cores lisas, sem sombras, sem capim, sem nuvens e com visão mais curta. Computadores com vídeo integrado já começam nele.

O contador de FPS fica no alto da tela e pode ser desligado na pausa. Se o jogo travar, confira no Chrome se *Configurações → Sistema → Usar aceleração gráfica quando disponível* está ligado.

## Arquivos

- `index.html`: página do jogo.
- `assets/base.js` e `assets/game.css`: jogo original, com o three.js no começo do arquivo. Não se edita.
- `ramos/`: o que foi acrescentado, um arquivo por assunto: `nucleo` (eventos, itens e janelas), `ilha`, `mesas_modelos`, `mesas`, `doma`, `animacoes`, `ajudante` (ícones, toque, ajuda), `coordenador` (desempenho), `plantas` (modelos), `arvores`, `lavoura` e `ajustes` (controles e nado).
- `patches/`: remendos pequenos na base, para o que um ramo não consegue mudar de fora.
- `ferramentas/`: `monta.py` junta tudo, `publica.sh` prepara a pasta `publicar/` e `joga.py` é o robô de teste.
- `testes/`: testes automáticos.
- `servidor/`: servidor das salas online (Cloudflare Workers). Só repassa mensagens entre o anfitrião e os convidados.
- `CONTRATO.md`: regras para quem mexe no código.

## Montar e testar

```
python3 ferramentas/monta.py dist/tudo            # monta o jogo em dist/tudo
python3 -m http.server 8000 -d dist/tudo          # abre em http://localhost:8000
testes/tudo.sh                                    # monta com --teste e roda todos os testes
```

Montar pede Python 3 e Node. Os testes pedem também o Playwright com Chromium. Para montar só uma parte: `--so nucleo,doma`. O teste online precisa do servidor local (`cd servidor && npm ci && npx wrangler dev --local --port 8787`); sem ele, é pulado.

## Publicar

```
ferramentas/publica.sh          # cria publicar/ (sem código de teste)
python3 testes/pagina.py        # abre essa pasta e joga pela interface
```

Depois é só trocar o conteúdo da branch `main` pelo da pasta `publicar/`. Guarde estes fontes em outra branch: a pasta publicada só leva o jogo montado.
