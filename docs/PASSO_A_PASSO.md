# Artezão — passo a passo para quem nunca usou

## 1. No computador (Windows)

1. Abra a pasta do Artezão.
2. Dê dois cliques em **Abrir-Artezao-Windows.bat**. Se o Windows perguntar, clique em *Mais informações → Executar assim mesmo*.
3. A tela do Artezão abre numa janela própria. Toque em **Começar** na abertura.
4. Na primeira vez, faça o **guia da interface** (botão *❔ Guia* ou *Aprender a interface*). Ele acende cada botão real, na ordem de uso, e dá XP quando você toca no botão indicado.
5. Escolha um ateliê e depois **Criação livre**, **Aula prática**, **Catálogo** ou **Desafio**.

Para fechar: feche a janela. Seus projetos ficam salvos.

## 2. No celular, usando o computador de casa

1. No computador, dê dois cliques em **Abrir-no-Celular-Windows.bat** e deixe a janela aberta.
2. A janela mostra uma linha como `No celular (mesma rede Wi-Fi) abra: http://192.168.0.10:8876/`.
3. No celular, conectado no **mesmo Wi-Fi**, abra o Chrome ou o Safari e digite esse endereço.

## 3. No celular, sem o computador (depois de publicado no GitHub)

1. Abra `https://SEU-USUARIO.github.io/artezao/` no celular.
2. Para virar aplicativo:
   - **Android (Chrome):** menu ⋮ → *Instalar app* (ou *Adicionar à tela inicial*).
   - **iPhone (Safari):** botão Compartilhar → *Adicionar à Tela de Início*.
3. Pronto: o ícone do Artezão fica na tela e funciona até sem internet depois da primeira abertura.

## 4. Usando no celular

- **Menu:** os botões do topo ficam dentro de **☰ Menu** (canto direito). O guia abre o menu sozinho quando precisa.
- **Bancada 3D:** use **um dedo** para fazer o gesto pedido (ex.: no tie-dye, desenhe um ∞ ou círculos sobre o centro da roupa para torcer). Use os botões **＋ / −** para aproximar e **Girar câmera** para ver de outro ângulo.
- **Materiais e Instruções:** no celular ficam em gavetas; toque em *Materiais* ou *Instruções* para abrir e fechar.
- **Passos:** a fileira numerada embaixo mostra em que passo você está. *▶ Fazer este passo* mostra a ação; *Próximo ▸* avança.
- **Tela cheia:** botão *Tela cheia* na bancada. Gire o celular deitado para ver a bancada maior.
- **Manual em PDF:** botão *Manual* → imprimir ou salvar como PDF.

## 5. Linux e Mac

- **Linux:** abra o terminal na pasta e rode `./abrir-artezao.sh`. Para instalar com atalho no menu: `sh instalador/linux/instalar.sh`.
- **Mac:** dois cliques em **Abrir-Artezao-Mac.command** (na primeira vez: botão direito → *Abrir*). Para instalar: dois cliques em `instalador/mac/instalar.command`.

Linux e Mac precisam de Python 3 (já vem no Mac e na maioria dos Linux) ou Node.

## 6. Se algo der errado

| Problema | O que fazer |
|---|---|
| "A porta 8876 está ocupada" | Feche outra janela do Artezão que esteja aberta. |
| O celular não abre o endereço | Confira se está no mesmo Wi-Fi; o Windows pode pedir para liberar o Python no firewall (marque *Redes privadas*). |
| A bancada 3D fica em branco | Atualize a página. Em celulares muito antigos o 3D pode não funcionar. |
