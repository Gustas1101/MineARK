#!/bin/sh
# Monta a versão de publicar em publicar/, sem --teste: é só trocar o conteúdo da branch main do repositório por essa pasta.
# uso: ferramentas/publica.sh        (não faz commit nem push)
set -e
cd "$(dirname "$0")/.."
rm -rf publicar
python3 ferramentas/monta.py publicar
cp -r servidor publicar/servidor
rm -rf publicar/servidor/node_modules publicar/servidor/.wrangler
# o navegador guarda game.js; o ?v= muda quando o jogo muda e obriga a baixar o novo
V=$(cat publicar/assets/game.js publicar/assets/game.css | sha256sum | cut -c1-10)
sed -i "s|\./assets/game\.js|./assets/game.js?v=$V|; s|\./assets/game\.css|./assets/game.css?v=$V|" publicar/index.html
# README sem a parte de montar, que fala de pastas que não vão junto
python3 - <<'P'
import pathlib
t=pathlib.Path('README.md').read_text(encoding='utf8'); i=t.index('## Arquivos')
t=t[:i]+'''## Arquivos

- `index.html`: página do jogo.
- `assets/game.js` e `assets/game.css`: o jogo, já montado. São gerados: não edite aqui, a próxima publicação apaga.
- `servidor/`: servidor das salas online (Cloudflare Workers). Só repassa mensagens entre o anfitrião e os convidados.
'''
t=t.replace("monte o jogo (veja *Montar e testar*), rode `python3 -m http.server 8000 -d dist/tudo` e abra","rode `python3 -m http.server 8000` nesta pasta e abra").replace("Abra o `index.html` do jogo montado por um servidor web.","Abra o `index.html` por um servidor web.").replace(" O jogo montado (`index.html` e `assets/`) precisa estar na raiz dessa branch.","")
pathlib.Path('publicar/README.md').write_text(t,encoding='utf8')
P
grep -q "__e = (c) => eval" publicar/assets/game.js && { echo "ERRO: saiu com o código de teste"; exit 1; }
grep -c "?v=$V" publicar/index.html | grep -qx 2 || { echo "ERRO: index.html não aponta para a versão nova"; exit 1; }
echo "pronto: publicar/ (versão $V, $(du -sh publicar | cut -f1))"
