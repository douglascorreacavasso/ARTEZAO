# -*- coding: utf-8 -*-
"""Artezão · servidor local (biblioteca padrão Python).
Serve web/ e mantém projetos/grafo em dados/ (excluídos do Git).
GEP opcional por ARTEZAO_GEP_ARQ e ARTEZAO_GEP_LIB.
Uso: python servidor.py [--porta 8876] [--sem-navegador] [--lan]
"""
import base64
import shutil
import subprocess
import json
import os
import sys
import threading
import time
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(AQUI, 'web')
DADOS = os.path.join(AQUI, 'dados')
PROJ = os.path.join(DADOS, 'projetos.json')
GRAFO_LOCAL = os.path.join(DADOS, 'grafo_local.json')
GEP_ARQ = os.environ.get('ARTEZAO_GEP_ARQ', '')
GEP_LIB = os.environ.get('ARTEZAO_GEP_LIB', '')
TRAVA = threading.Lock()
os.makedirs(DADOS, exist_ok=True)


def ler_json(caminho, padrao):
    try:
        with open(caminho, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return padrao


def gravar_json(caminho, dado):
    tmp = caminho + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(dado, f, ensure_ascii=False, indent=1)
    os.replace(tmp, caminho)


def gep_disponivel():
    return bool(GEP_ARQ and GEP_LIB and os.path.isdir(os.path.dirname(GEP_ARQ)) and os.path.isfile(os.path.join(GEP_LIB, 'gep.py')))


def gravar_gep(ev):
    """ev = {tipo:'uso'|'nota', nos:[{nome,texto,tipo,camada}], nota?, texto?, entrada?, resultado?: 'acerto'|'erro'|'padrao'}"""
    if not gep_disponivel():
        return {'ok': False, 'motivo': 'grafo GEP indisponível (configure ARTEZAO_GEP_ARQ e ARTEZAO_GEP_LIB)'}
    if GEP_LIB not in sys.path:
        sys.path.insert(0, GEP_LIB)
    from gep import GEP  # noqa: E402
    g = GEP('artezao', GEP_ARQ, versao_programa='V27', autor='artezao_v1')
    try:
        ids = []
        for n in ev.get('nos', [])[:40]:
            ids.append(g.no(str(n.get('nome', 'x'))[:100], str(n.get('texto', n.get('nome', '')))[:300],
                            tipo=n.get('tipo', 'conceito') if n.get('tipo') in ('conceito', 'acao', 'procedimento', 'padrao', 'receita', 'entidade') else 'conceito',
                            camada=str(n.get('camada', 'artesanato'))[:40], origem='uso_programa'))
        for i in range(len(ids)):
            for j in range(i + 1, len(ids)):
                g.aresta(ids[i], ids[j], 'coativacao', 1.0, origem='uso_programa')
        # PLANO-MELHORIAS-2026-12-21: 3 eventos simples opcionais — resultado = 'acerto' | 'erro' | 'padrao'.
        # Sem 'resultado' o comportamento é exatamente o de antes.
        resultado = ev.get('resultado') if ev.get('resultado') in ('acerto', 'erro', 'padrao') else None
        entrada = str(ev.get('entrada', ''))
        if resultado:
            entrada = f'[{resultado}] ' + entrada
        ep = g.episodio(entrada=entrada[:500], nos=ids, origem='uso_programa')
        if ev.get('nota') is not None:
            g.feedback(ep, float(ev['nota']), str(ev.get('texto', ''))[:500], origem='douglas_feedback')
        elif resultado in ('acerto', 'erro'):
            g.feedback(ep, 1.0 if resultado == 'acerto' else 0.0, f'resultado medido pelo programa: {resultado}', origem='uso_programa')
        return {'ok': True, 'episodio': ep, 'arquivo': GEP_ARQ, 'resultado': resultado}
    finally:
        g.fechar()


class Tratador(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=WEB, **k)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _json(self, dado, codigo=200):
        corpo = json.dumps(dado, ensure_ascii=False).encode('utf-8')
        self.send_response(codigo)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def _corpo(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 30_000_000:
            raise ValueError('grande demais')
        return json.loads(self.rfile.read(n).decode('utf-8') or '{}')

    def do_GET(self):
        if self.path.startswith('/api/') and self.client_address[0] != '127.0.0.1':
            return self._json({'ok': False}, 403)
        if self.path.startswith('/api/saude'):
            return self._json({'ok': True, 'gep': gep_disponivel(), 'armazenamento': 'servidor local'})
        if self.path.startswith('/api/projetos'):
            return self._json(ler_json(PROJ, []))
        if self.path.startswith('/api/grafo'):
            return self._json(ler_json(GRAFO_LOCAL, {'nos': {}, 'arestas': {}}))
        return super().do_GET()

    def do_POST(self):
        if self.client_address[0] != '127.0.0.1':
            return self._json({'ok': False}, 403)
        try:
            dado = self._corpo()
        except ValueError as e:
            return self._json({'ok': False, 'motivo': str(e)}, 400)
        if self.path == '/api/ocr':
            try:
                if not isinstance(dado, dict) or not isinstance(dado.get('imagem'), str):
                    raise ValueError('Imagem ausente')
                imagem = base64.b64decode(dado['imagem'], validate=True)
                if len(imagem) > 8_000_000 or not imagem.startswith(b'\x89PNG\r\n\x1a\n') or len(imagem) < 24:
                    raise ValueError('PNG inválido ou grande demais')
                w, h = int.from_bytes(imagem[16:20], 'big'), int.from_bytes(imagem[20:24], 'big')
                if not (1 <= w <= 1800 and 1 <= h <= 1800):
                    raise ValueError('Dimensões excedem o limite')
                exe = shutil.which('tesseract')
                if not exe:
                    return self._json({'ok': False, 'motivo': 'Instale Tesseract e o idioma português (por) no computador; ou transcreva manualmente.'}, 503)
                proc = subprocess.run([exe, 'stdin', 'stdout', '-l', 'por'], input=imagem, capture_output=True, timeout=25, check=False)
                if proc.returncode != 0:
                    return self._json({'ok': False, 'motivo': 'OCR falhou. Verifique se o idioma por está instalado.'}, 422)
                return self._json({'ok': True, 'texto': proc.stdout.decode('utf-8', errors='replace')[:100000]})
            except (ValueError, TypeError, subprocess.TimeoutExpired, OSError) as e:
                return self._json({'ok': False, 'motivo': str(e)}, 400)
        with TRAVA:
            if self.path.startswith('/api/projetos'):
                gravar_json(PROJ, dado if isinstance(dado, list) else [])
                return self._json({'ok': True})
            if self.path.startswith('/api/grafo'):
                gravar_json(GRAFO_LOCAL, dado)
                return self._json({'ok': True})
            if self.path.startswith('/api/gep'):
                try:
                    return self._json(gravar_gep(dado))
                except Exception as e:  # o programa segue; o erro aparece na tela
                    return self._json({'ok': False, 'motivo': f'{type(e).__name__}: {e}'})
        return self._json({'ok': False, 'motivo': 'rota desconhecida'}, 404)


def main():
    porta = 8876
    if '--porta' in sys.argv:
        porta = int(sys.argv[sys.argv.index('--porta') + 1])
    srv = None
    for p in range(porta, porta + 10):
        try:
            srv = ThreadingHTTPServer(('0.0.0.0' if '--lan' in sys.argv else '127.0.0.1', p), Tratador)
            porta = p
            break
        except OSError:
            continue
    if srv is None:
        print('Nenhuma porta livre entre', porta, 'e', porta + 9)
        return 1
    url = f'http://127.0.0.1:{porta}/index.html'
    print('Artezão rodando em', url, '(feche esta janela para parar)')
    if '--lan' in sys.argv:
        import socket
        try:
            k = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); k.connect(('10.255.255.255', 1)); ip = k.getsockname()[0]; k.close()
        except OSError:
            ip = 'IP-DO-COMPUTADOR'
        print(f'No celular (mesma rede Wi-Fi) abra: http://{ip}:{porta}/')
        print('Rede privada somente. Dados do celular ficam no próprio navegador.')
    if '--sem-navegador' not in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == '__main__':
    sys.exit(main())
