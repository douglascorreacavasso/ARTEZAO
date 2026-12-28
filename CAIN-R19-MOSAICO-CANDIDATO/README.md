# ARTEZÃO · CAIN R19 mosaico

Candidato fonte isolado; atualização incremental 37.0.1 instalada e verificada localmente. Padrão decorativo confirmado; 6–144 peças, pelo menos duas cores, máscara/paleta/contagem idênticas. Validador nativo de receita, não certificação física. Três famílias de arranjo, orçamento 6/6, feedback explícito isolado por hash de padrão, sem XP/exportação automática. Contas e símbolos aprovados excluídos. Não treina pesos e não promove automaticamente. A prova QA-SANITIZED.json vem de navegador real com fixture sintético. Os cinco arquivos do CAIN são byte-exatos e têm hashes em SOURCE-PATCH.json. Nenhuma imagem, projeto pessoal, banco ou dados de instalação são incluídos.

## Reprodução
Use uma cópia autorizada do baseline instalado correspondente aos SHA de SOURCE-PATCH.json (não substitui a branch principal nem outro baseline mais novo). Execute Python 3.14 `apply_candidate.py --baseline CAMINHO --output NOVA_PASTA`; valida bytes de origem/aplica apenas delta e nunca modifica o diretório original. Instale Playwright Python, Pillow e psutil em ambiente aprovado; navegador Microsoft Edge local. Execute `python NOVA_PASTA/qa_native_browser.py` sob guarda de recursos; QA usa servidor loopback e perfil descartável, sem produção. O patch completo não é instalador nem merge.

## Implantação 37.0.1
Instalador incremental Inno Setup (não standalone), 9 arquivos de código, 6 tamanhos exatos do ícone original, nenhum dado privado incluído. Launcher original preservado byte a byte, versão registrada Windows atualizada, backup e igualdade do armazenamento durável verificadas. QA headless de fonte web efetivamente instalada passou; nenhum perfil real aberto ou projeto exportado. Prova sanitizada atualizada.
