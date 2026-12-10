# Validação disponível

Executado fora da Unity: `python tests/validate_data.py` (numpy, Pillow, trimesh). O relatório contém os 15 modelos iniciais e 1 milhão de amostras das equações, orientação das faces, topologia fechada, volta à forma inicial, 1350 casos de parâmetros de câmera e 22 imagens. Não é um milhão de simulações de tecido, não é colisão contínua entre faces nem teste de Unity. As amostras não certificam a aparência do jogo ou desempenho.

Preparado, NÃO executado: `Assets/Editor/ArtezaoSmoke.cs` (15 malhas, tinta localizada, retorno geométrico, persistência de pigmento, imagens, ícone). O build chama este teste antes de compilar. O editor não está instalado no ambiente de execução. Não há executável ou capturas Unity anexados.

Imagens `docs/vitrine-ilustracoes.jpg`: ilustrações de catálogo geradas offline; não fotografias nem captura do novo jogo.
