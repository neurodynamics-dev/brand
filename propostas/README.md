# Escolha das direções

Na raiz de brand, execute `node scripts/servir.mjs` e abra a rota `/propostas/`. Use o índice para alternar as propostas. As fotos vêm de downloads/banco, os vídeos de website/media/hero/v4. O formulário demonstra a interação local.

| Direção | Ideia | Composição | Uso |
|---|---|---|---|
| **Manual · Índice (recomendada)** | Começar pela tarefa. | Fotografia de EEG e índice legível lado a lado. | Oito destinos, busca com / e download direto do imagotipo. |
| Manual · Biblioteca visual | Começar pelo produto que se reconhece. | Fundo escuro, fotografias do ND-01 e da órtese em escalas distintas. | Produtos levam ao download da imagem exibida. |
| **Login · Janela (recomendada)** | Uma janela de movimento acompanha um formulário compacto. | Vídeo da marcha à esquerda, formulário à direita, sobre fundo escuro. | Em celular entra o pôster estático; todos os campos ficam juntos. |
| Login · Bancada | Separar a identificação do operador do registro do laboratório. | Janela panorâmica de cirurgia e formulário em um painel com borda. | A moldura delimita melhor o formulário em monitores largos. |

[Índice a 390 px](capturas/indice-390.jpg) · [Índice a 1440 px](capturas/indice-1440.jpg) · [Índice a 1920 px](capturas/indice-1920.jpg)

[Biblioteca a 390 px](capturas/biblioteca-390.jpg) · [Biblioteca a 1440 px](capturas/biblioteca-1440.jpg) · [Biblioteca a 1920 px](capturas/biblioteca-1920.jpg)

[Janela a 390 px](capturas/janela-390.jpg) · [Janela a 1440 px](capturas/janela-1440.jpg) · [Janela a 1920 px](capturas/janela-1920.jpg)

[Bancada a 390 px](capturas/bancada-390.jpg) · [Bancada a 1440 px](capturas/bancada-1440.jpg) · [Bancada a 1920 px](capturas/bancada-1920.jpg)

## Tipografia proposta

[Amostra em fundo claro e escuro](capturas/letra-1440.jpg). NRO Letra é um alfabeto original monolinear, desenhado em uma grade, com hastes de corte reto, terminais oblíquos nas ascendentes e ombros compactos. O complemento é texto real. A assinatura principal usa a geometria do SVG oficial. A equipe possui a Cillop Bold. NRO Letra é uma alternativa de peso regular para os nomes de plataforma. A revisão 2 foi comparada com a Cillop Bold enviada pela equipe. Mudaram os contornos de a, b, d, g, n, r, s, o espaço dos caracteres estreitos e a terminação das hastes. A fonte da equipe serviu como referência visual. Os contornos de NRO Letra foram desenhados separadamente.

O fonte editável está em design-system/tipo/gerar.py. Inkscape e fontTools participam apenas da autoria. Os clientes recebem WOFF2, e o Android recebe TTF. O conjunto atende nomes de plataforma em alfabeto latino, incluindo os acentos de Seleção, Gestão e Estúdio. O texto corrido mantém as fontes do institucional.

## Verificação das propostas

No Chromium, a partir das respectivas homes, seguindo links visíveis no desktop:

| Tarefa | Manual atual | Índice |
|---|---:|---:|
| Abrir as diretrizes de logo | 2 | 1 |
| Baixar o imagotipo preto | 1 (PNG) | 1 (SVG) |
| Abrir o banco de fotos | 1 | 1 |
| Abrir a paleta | 2 | 1 |

A consulta de fotos por termo dentro do banco depende do serviço de fotos. A contagem acima se encerra ao abrir o banco. A direção Biblioteca oferece ainda duas fotos de produto que podem ser baixadas da primeira tela.

Busca por teclado, Escape para limpar, link de salto, controle mostrar/ocultar senha, formulário local e links de destino exercitados em Chromium. As propostas foram verificadas em 320, 390, 1440 e 1920 px. As imagens de revisão estão em capturas/.

## Referências

Nos repositórios nextlevelbuilder/ui-ux-pro-max-skill e Leonxlnx/taste-skill, ambos MIT na revisão consultada, usamos hierarquia por escala, contexto de tarefa, foco visível, espaçamento proporcional e composições distintas por direção. Nenhum trecho dessas implementações entrou nas propostas.

[Comparação tipográfica com a referência fornecida, o primeiro desenho e a revisão 2](capturas/comparacao-tipografica.png)

## Alcance da rodada

A fundação usa o SVG oficial, nomes em texto real, a fonte local, os ícones de instalação, o manifesto e a folha de estilos da versão 1. A fonte canônica e as cópias podem ser conferidas com `node scripts/sincronizar-identidade.mjs --check`. As rotas anteriores do manual são geradas por `scripts/montar.mjs`. Seleção conserva seu cabeçalho. OncoLink, o validador de documentos e Patrimônio ficaram fora da mudança visual.

Na instância de revisão passaram os builds do Studio, Projects, Docs, Broadcaster web e do renderer Electron. Passaram 55 testes unitários e 386 verificações no navegador do Studio, 104 testes de Projects e 61 de Docs. A checagem independente dos previews antigos do design system indicou divergências em arquivos preexistentes. O Android nativo ficou sem build verificado porque o wrapper Gradle não conseguiu baixar a distribuição. As telas em Chromium foram verificadas por amostragem; a cobertura de teclado e de páginas autenticadas em todos os produtos continua parcial.

As propostas de login usam dados de demonstração e não enviam credenciais. A implementação de SSO, o redesenho em produção e a reorganização operacional dos menus do Broadcaster aguardam a escolha das direções. O inventário administrativo do Supabase permanece pendente de acesso.
