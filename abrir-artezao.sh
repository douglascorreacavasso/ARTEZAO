#!/usr/bin/env sh
# Abre o Artezão no Linux ou Mac. Use "./abrir-artezao.sh --lan" para abrir também no celular (mesmo Wi-Fi).
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1; then exec python3 servidor.py "$@"; fi
if command -v node >/dev/null 2>&1; then exec node tools/servidor.mjs "$@"; fi
echo "Instale o Python 3 ou o Node para abrir o Artezão."; exit 1
