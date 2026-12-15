# LIQUID

[Abra a LIQUID no navegador](https://yellow-ocean-0bfa59310.6.azurestaticapps.net/) · [Monte uma caixa](https://yellow-ocean-0bfa59310.6.azurestaticapps.net/#/box) · [Desenhe uma lata](https://yellow-ocean-0bfa59310.6.azurestaticapps.net/#/lab)

![Capa da LIQUID com a lata Acid Lime](public/cover.jpg)

Projeto de portfólio de Guilhermo. Marca fictícia de bebidas, com cinco sabores, um estúdio de rótulos, loja simulada, seis histórias e uma caça à lata dourada. A interface é em inglês. O projeto é estático e tem todos os recursos de execução locais.

## Rodar no computador

Foi desenvolvido com Node.js 24 e npm em Windows. No diretório deste arquivo, execute `npm ci` e depois `npm run dev`. Abra a URL local que o Vite imprimir. Para encerrar, use Ctrl+C no terminal.

| Comando | Resultado |
| --- | --- |
| `npm test` | Testes de preço, caixa, carrinho, configuração compartilhada e misturas |
| `npm run build` | Checagem TypeScript e site pronto em dist/ |
| `npm run preview` | Prévia do build |
| `npm run qa` | Fluxos completos em Chrome com Playwright. Requer um build recente e Chrome instalado |
| `npm run offline` | Versão portátil em ../LIQUID.html |
| `npm run test:offline` | Testa o arquivo portátil com rede e WebGL desativados |

Os testes visuais usam uma instância isolada do Chrome. As evidências vão para ../../work/ em relação à raiz do projeto. Os testes auxiliares look.mjs e inspect.mjs usam a porta 5183, configurável com `npm run dev -- --port 5183`.

Para verificar as interações avançadas no Chrome, execute node tests/interactions.mjs após o build.

## Publicação

A cada push na branch main, o [GitHub Actions](https://github.com/GuilhermoPayossin/Liquid/actions/workflows/azure.yml) usa Node.js 24, roda os testes e publica apenas a pasta dist no Azure Static Web Apps. A chave fica no segredo AZURE_STATIC_WEB_APPS_API_TOKEN do repositório. A pasta docs contém o [atalho do GitHub Pages](https://guilhermopayossin.github.io/Liquid/) que mantém a rota e o design compartilhado ao abrir a aplicação.

Para publicar manualmente, extraia o ZIP de publicação e envie todo o conteúdo para a raiz da hospedagem estática. O index.html deve ficar no mesmo nível da pasta assets. Não há chaves, variáveis de ambiente, migrations ou servidor de aplicação.

Para publicar com um repositório, use a pasta com package.json como raiz, `npm ci` para instalar, `npm run build` para compilar e `dist` como diretório de saída. O projeto usa URLs relativas e navegação por hash. Funciona em subpastas sem regras de redirecionamento. As tags Open Graph usam o endereço HTTPS da aplicação na Azure. Se trocar de domínio, atualize os links no index.html.

O HTML portátil inclui todas as imagens, fontes e scripts. Serve para abrir localmente com duplo clique. Para compartilhar um design que outra pessoa possa abrir, use Share na versão hospedada. Links iniciados em file: ou localhost só têm utilidade no computador de origem. O PNG pode ser compartilhado em qualquer versão.

## Roteiro para explorar

- Arraste a lata na horizontal para girá-la. Após 1,6 segundo em repouso ela começa a voltar. Use as setas ou deslize ao lado da lata para trocar de sabor. Drinks e Culture levam a seções da página inicial.
- Em Drinks, abra um produto. Use Rotate 360° e arraste para conferir o rótulo.
- Em Lab, misture cores em Paint ou RGB. Em Print, digite o nome e escolha a estampa. Sticker controla um adesivo por vez. Studio oferece quatro acabamentos e três luzes. Arraste para girar. Save grava no navegador e Share coloca o design, inclusive o texto, no endereço. Export gera PNG em seis formatos.
- Na Shop, use o + para comprar direto da grade. Escolha um pacote ou tamanho quando houver opções. A foto abre a página de detalhes. Os recortes vêm de studio/gear.png e são exportados por node studio/gear.mjs. O teste node tests/catalog.mjs cobre os filtros, os preços e a sacola. Use --offline para conferir a versão portátil.
- Em Culture, as seis histórias usam capas em proporção 3:2. Abra uma matéria para ler, toque na foto do miolo ou deslize para alternar entre as duas imagens. A barra de leitura permite trocar de matéria e voltar ao índice. Para editar os textos, use src/issue.ts. Para gerar as imagens a partir das folhas do estúdio, use node studio/press.mjs. Teste o índice e a navegação com node tests/culture.mjs.
- Em Build a box, monte 6 ou 12 latas. Arraste uma lata de sabor até uma posição livre ou troque duas posições arrastando dentro da caixa. Escolha uma posição ocupada e clique em outra para trocar a ordem. Escolha um sabor para substituir. O carrinho agrupa caixas de composição igual.
- No rodapé, aceite o desafio e segure a lata dourada por um segundo. Soltar antes cancela. Use as setas para escolher uma lata pelo teclado e segure Espaço. O desconto vale para a próxima compra simulada. Clique no espaço vazio para soltar latas do alto.

## Como foi feito

As imagens de catálogo foram renderizadas no Blender com Cycles. A capa usa um render durante o carregamento e passa a desenhar as gotas no shader 3D ao vivo. Viewer.tsx cria uma segunda malha de revolução em Three.js para as partes interativas e usa shader próprio para luz e acabamento. A malha do navegador é independente do GLB. O Lab pinta o rótulo em Canvas, atualiza a textura e só redesenha quando algo muda. Sem WebGL2, uma projeção em Canvas preserva rotação e exportação com materiais simplificados.

O fluxo de desenvolvimento aproveitou os princípios do Ponytail 5.3.3. Um catálogo alimenta todas as páginas e os únicos dados persistidos são os necessários ao uso local. A animação da capa usa GSAP. A simulação de pigmentos é do Spectral.js. Matter.js cuida da física no rodapé. O jogo é silencioso. Fontes Anton, Mona Sans e Maple Mono. Consulte public/credits.txt para os avisos de terceiros.

| Caminho | Edição |
| --- | --- |
| src/store.ts | Produtos, preços em centavos de dólar, carrinho e caixas |
| src/main.tsx | Rotas, navegação e estado compartilhado |
| src/Home.tsx | Campanha, rolagem e ingredientes |
| src/Catalog.tsx, src/catalog.css | Vitrine, filtros e compra rápida |
| src/Shop.tsx | Detalhes, sacola e checkout |
| src/Lab.tsx, src/art.ts, src/Viewer.tsx | Estúdio, mistura de cor, exportação e renderização |
| src/Stories.tsx, src/issue.ts, src/culture.css | Matérias, capas, progressão de leitura e créditos |
| src/Box.tsx, src/Tray.tsx | Montagem e disposição das latas em uma única cena 3D |
| src/Pile.tsx | Caça à lata dourada |
| studio/ | Fontes gráficas, imagens geradas, cenas, scripts e renders |

## Estúdio

O repositório traz os scripts, os rótulos, o GLB e os arquivos WebP usados no site. As cenas .blend e os renders PNG intermediários ficam fora do Git porque o Blender grava caminhos locais nos metadados. Depois de gerá-los, abra studio/LIQUID-Studio.blend no Blender 5.3. O rótulo já estará incorporado. O arquivo studio/Acid-Lime.glb contém a geometria leve com anel, sem gotas. Para reproduzir os renders, execute os comandos abaixo na raiz do projeto com o Blender no PATH. Eles sobrescrevem os arquivos gerados do estúdio. A semente das gotas é fixa.

```sh
node studio/labels.mjs
blender -b --factory-startup -P studio/render.py
blender -b --factory-startup -P studio/export.py
node studio/assets.mjs
npm run build
```

O script export.py adiciona o anel ao modelo portátil. O arquivo Liquid.blend é a cena intermediária. A produção usou a API Python diretamente em modo de fundo. Não é necessário ativar o MCP.

## Gravação e trilha do vídeo

O site continua silencioso. Para gravar novamente o MP4, use Chrome, FFmpeg (no PATH ou em FFMPEG) e o build de produção. Baixe [District Four, de Kevin MacLeod](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1600039) no site do compositor, coloque o caminho do MP3 original na variável de ambiente MUSIC e rode node studio/capture.mjs. A captura usa o Chrome em uma sessão de teste. Os quadros vão para ../../work/take ou para o diretório definido em FRAMES. O vídeo sai em ../LIQUID.mp4. Para codificar novamente os quadros já capturados, use ENCODE=1.

O vídeo inclui um trecho de District Four (Kevin MacLeod, incompetech.com, 2016, ISRC USUAN1600039). A [licença CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) permite a sincronização com atribuição. Foram feitos cortes, ajuste de volume e fade. Mantenha os créditos na publicação. A música está no vídeo e o MP3 original não acompanha o código.

## Limites desta edição

Loja de demonstração, sem cobranças, contas, envio ou estoque real. Preços, marca, matérias e produtos são conceituais. Imagens editoriais, frutas, gelo, topo de lata e merchandise foram gerados com IA. A compra usa dados de exemplo. O armazenamento depende das permissões do navegador. Limpar os dados do site remove as criações salvas, o desconto e a sacola.

O build reporta um aviso de tamanho para o módulo 3D sob demanda. A tela inicial baixa esse módulo para habilitar a rotação da lata. Os testes de layout em Chrome não substituem a revisão em aparelhos reais ou o monitoramento de desempenho após hospedagem.
