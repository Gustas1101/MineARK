#!/bin/sh
# Monta (se for dist/tudo) e roda todos os testes. uso: testes/tudo.sh [pasta]
cd "$(dirname "$0")/.." || exit 1
P="${1:-dist/tudo}"; erro=0
[ "$P" = dist/tudo ] && { python3 ferramentas/monta.py dist/tudo --teste || erro=1; }
for t in nomes ajustes plantas arvores lavoura percurso saves progressao itens jornada online celular fumaca desempenho; do
  echo "== $t"; python3 "testes/$t.py" "$P" || erro=1
done
[ $erro = 0 ] && echo "TUDO PASSOU" || echo "HOUVE FALHAS"
exit $erro
