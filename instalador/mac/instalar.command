#!/bin/sh
# Instala o Artezão no Mac: copia para ~/Applications/Artezao e cria "Abrir Artezão.command" ali.
set -e; ORIG="$(cd "$(dirname "$0")/../.." && pwd)"; DEST="$HOME/Applications/Artezao"
mkdir -p "$DEST"; cp -R "$ORIG/web" "$ORIG/tools" "$ORIG/servidor.py" "$ORIG/abrir-artezao.sh" "$DEST/"
printf '#!/bin/sh\ncd "%s" && exec sh ./abrir-artezao.sh\n' "$DEST" > "$DEST/Abrir Artezão.command"; chmod +x "$DEST/Abrir Artezão.command" "$DEST/abrir-artezao.sh"
open "$DEST"; echo "Instalado em $DEST. Dê dois cliques em 'Abrir Artezão.command'."
