#!/usr/bin/env sh
# Instala o Artezão no Linux (usuário atual, sem sudo): copia para ~/.local/share/artezao e cria atalho no menu.
set -e; ORIG="$(cd "$(dirname "$0")/../.." && pwd)"; DEST="$HOME/.local/share/artezao"
mkdir -p "$DEST" "$HOME/.local/share/applications"
cp -r "$ORIG/web" "$ORIG/tools" "$ORIG/servidor.py" "$ORIG/abrir-artezao.sh" "$DEST/"; chmod +x "$DEST/abrir-artezao.sh"
cat > "$HOME/.local/share/applications/artezao.desktop" <<D
[Desktop Entry]
Type=Application
Name=Artezão
Comment=Laboratório de artesanato 3D
Exec=sh "$DEST/abrir-artezao.sh"
Icon=$DEST/web/icons/icon-512.png
Terminal=true
Categories=Education;Game;
D
echo "Instalado em $DEST. Procure 'Artezão' no menu de aplicativos."
