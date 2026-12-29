# Manual da marca NeuroDynamics

Site estático em `brand.neurodynamics.dev`, com páginas independentes: `/marca`, `/cores`, `/tipografia`, `/escrita`, `/elementos`, `/aplicacoes` e `/galeria`. A página inicial redireciona os hashes anteriores. Assinaturas, materiais controlados e ferramentas de criação ficam em **SOMA › Marca**.

## Desenvolvimento

```sh
npm ci --prefix scripts
node scripts/servir.mjs
```

O servidor usa `127.0.0.1:8766` e resolve os mesmos endereços sem `.html` do GitHub Pages. Não precisa de credenciais.

- Conteúdo: arquivos HTML na raiz; estilos e comportamento em `site/`.
- Design system: `design-system/tokens.css`, `neuro.css`, `casca.css`, `casca.js`, `formal.css`, `select.*`; regras em `design-system/v3/` (ver `design-system/DIRETRIZES.md`).
- Cabeçalho e rodapé: saem de `design-system/casca.js`, os mesmos dos outros sites. Depois de mudar a casca ou os capítulos, rode `node scripts/montar.mjs`, que gera todas as páginas do manual.
- Consumidores: `node scripts/distribuir.mjs` copia o design system para `ds/` em membro, website, selecao e projects, e para `public/ds/` no studio (que tem build); `node scripts/auditar.mjs <pasta>` roda o checklist de interface.
- Novo visual das plataformas (fases, referências, inventário do Portal do Membro e do Projects): `sistema-visual/`; a medição roda com `node scripts/inventario/medir.mjs`.
- Templates de peças: `templates/`. Dados pessoais dos exemplos são fictícios.

## Gerar imagens e conferir

Com o servidor iniciado e Chromium instalado (`CHROMIUM_PATH` permite indicar outro executável):

```sh
node scripts/gerar-miniaturas.mjs
node scripts/gerar-downloads.mjs
node scripts/conferir.mjs
node design-system/build.mjs --check
```

As fontes dos renderizadores vêm das dependências locais `@fontsource`; não é necessário liberar TLS nem carregar fontes remotas para gerar imagens. `assets/manual/index.json` registra a origem de cada miniatura. `downloads/index.json` lista as dimensões dos 16 wallpapers e da capa de LinkedIn. Os scripts sobrescrevem somente as imagens geradas correspondentes.

As **capas do LinkedIn**, em inglês, feitas com fotos do banco de imagens, ficam em `downloads/linkedin/` (JPG de qualidade 95, sem subamostragem de cor, a partir das fotos no tamanho original): `perfil/` (o banner de cada pessoa, com a logo, 3168 × 792, o dobro de 1584 × 396) e `empresa/` (a capa da página da NeuroDynamics, 2256 × 382, o dobro de 1128 × 191), com as prévias em `assets/manual/linkedin/`. O manifesto `downloads/linkedin/index.json` traz a frase, o idioma, o estilo (`foto`, a foto inteira com uma frase; `faixa`, a foto e o painel chapado), a família e o crédito de cada foto. A página Downloads (seção LinkedIn) e o SOMA (Marca, Capas do LinkedIn) leem esse manifesto; capa nova entra por ele.

Os **papéis de parede de vidro** ficam em `downloads/wallpapers/vidro/`: doze composições com as peças da marca atrás de vidros diferentes e a logo gravada no próprio vidro, em `<nome>-desktop.jpg` (3840 × 2160, serve para TV 4K), `-celular.jpg` (1290 × 2796), `-tablet.jpg` (2732 × 2732, quadrado para girar; a logo fica dentro do quadrado central de 75%) e `-watch.jpg` (410 × 502, só o símbolo). Três deles têm loop de 12 s em vídeo (`-desktop.mp4`, 1920 × 1080, e `-celular.mp4`, 1080 × 1920). O manifesto `index.json` traz nome, vidro, prévia e arquivos; a seção Papéis de parede de Downloads lê dele. As prévias são `assets/manual/wall-vidro-<nome>.jpg`.

O **sting**, a assinatura em vídeo, fica em `assets/sting/`: os 48 vídeos soltos, em 4K (H.264) e 8K (HEVC 10-bit), 60 fps: a entrada (`NeuroDynamics-sting-<claro|escuro|preto>-<16x9|9x16|4x5|1x1>-<4K|8K>.mp4`, 5 s, termina na logo) e a saída (`NeuroDynamics-sting-saida-<...>-<4K|8K>.mp4`, 4 s, começa na logo), o pacote `NeuroDynamics-sting.zip` com todos eles e o `README` com as regras de uso (o mesmo do pacote, como `README.md`). A página `/aplicacoes/sting` e a seção Sting de Downloads saem de `scripts/manual/paginas/sting.mjs`, que falha na montagem se faltar algum arquivo; as prévias são `assets/manual/sting-claro.jpg`, `sting-escuro.jpg` e `sting-preto.jpg`, o quadro de 4 s da entrada `16x9`. Os vídeos saem de `scripts/sting/linha/` (ver `scripts/sting/LEIAME.md`), e quatro formatos da entrada, em claro e escuro, vão também em `_skill/neurodynamics/assets/sting/`. Mudou o README do sting? Atualize também a página e o `README.md` dentro do ZIP.

Não há backend nem login no manual público. Documentos controlados continuam sujeitos à permissão de Arquivos no SOMA. A versão publicada deve acompanhar a atualização do portal para que os downloads novos estejam disponíveis.

## Banco de imagens

As fotos da marca moram no banco de imagens do SOMA (Studio › Banco de imagens): o admin põe fotos novas, a gestão do Studio aprova uma de cada vez, vendo a foto nas peças da marca, e a equipe vê as aprovadas em Marca › Galeria de fotos. Para peças, wallpapers e banners, leia o banco daqui:

```sh
node scripts/fotos.mjs --tema hospital               # lista
node scripts/fotos.mjs --baixar saida/ --largura 2560 --tag UTI
```

O script usa a função pública `fotos_banco_publico` do SOMA (2.25.0), só com as fotos aprovadas e os campos públicos, e grava um `creditos.json` junto das imagens. As regras de uso (chapado, sem filtro, crédito, tamanhos) estão na skill `.claude/skills/banco-de-imagens/`, que o Claude lê ao criar peças.

## Relatório de AACC (LaTeX)

A pasta [`templates/aacc/`](templates/aacc/) é o template com que um membro ou egresso pede ao Colegiado do curso o aproveitamento de Atividades Acadêmicas Curriculares Complementares, pela Resolução nº 02/2019 da Congregação da Escola de Engenharia (ou pela norma de outro Colegiado), no desenho do relatório formal: a classe `nro-aacc.cls`, o relatório que a pessoa edita, um modelo por tipo de atividade, as regras da equipe em `nro/` e um exemplo fictício completo. O pedido começa no SOMA (Serviços, Aproveitamento de AACC), que gera o ZIP com os dados da pessoa, conduz as aprovações e devolve o PDF com a folha de aprovação autenticável. O passo a passo está no [`LEIAME.md`](templates/aacc/LEIAME.md); a peça está em `/aplicacoes/relatorio-aacc`.

O site serve `assets/template-relatorio-aacc.zip` (o SOMA o baixa) e `assets/exemplo-relatorio-aacc.pdf`. Mudou o template? Rode `templates/aacc/empacotar.sh`, que compila tudo e gera os dois de novo; as prévias da peça (`assets/manual/aacc-capa.jpg` e `aacc-atividade.jpg`) são as páginas 1 e 13 do exemplo, com `pdftoppm -jpeg -scale-to-x 800`.

## Decisões de marca pendentes

As regras de redução mínima da marca, unidade de área de proteção e equivalências oficiais CMYK/Pantone dependem da validação dos responsáveis pela marca. Não foram inventadas medidas ou equivalências nesta implementação.

## Skill de IA

`_skill/neurodynamics/` é a skill que os membros instalam no Claude, no ChatGPT e em outras IAs para criar e revisar peças na marca. Ela exige o conector do SOMA (`membro`, `supabase/functions/mcp`, perfil `marca`), que confere o login, o status de membro e o acesso ao Studio. O começo da pasta com `_` a deixa fora do site.

Depois de mudar a skill, leve-a para o portal, com o repositório `membro` ao lado:

```bash
python3 scripts/empacotar-skill.py
```

Isso grava em `membro/marca/skill/` o zip, o guia e as letras. `--conferir` diz se o portal está em dia.
