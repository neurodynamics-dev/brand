# Escolha das direções

Na raiz de brand, execute `node scripts/servir.mjs` e abra a rota `/propostas/`. Use o índice para alternar as propostas. As três fotos de capa e pôster foram conferidas na consulta pública do SOMA. Os vídeos vêm de website/media/hero/v4. O formulário demonstra a interação local.

| Direção | Ideia | Composição | Uso |
|---|---|---|---|
| **Manual · Índice (recomendada)** | Começar pela tarefa. | Capa fotográfica em preto e violeta sobre papel, com busca e sete destinos logo abaixo. | Sete destinos, busca com / e download direto do imagotipo. |
| Manual · Biblioteca visual | Reconhecer o recurso pela sua aparência. | Mesa clara com amostras de logo, paleta, tipografia e assinaturas. | As amostras abrem suas diretrizes ou a prancha de assinaturas. |
| **Login · Janela (recomendada)** | Uma janela de movimento acompanha um formulário compacto. | Janela de marcha com 68% da área útil e formulário centralizado na área restante, sobre preto. | Em celular entra o pôster estático; todos os campos ficam juntos. |
| Login · Bancada | Separar a identificação do operador do registro do laboratório. | Janela de cirurgia com 65% da área útil e formulário centralizado em um painel marfim. | Campos claros e botão grafite agrupam os controles de acesso. |

[Índice a 390 px](capturas/indice-390.jpg) · [Índice a 1440 px](capturas/indice-1440.jpg) · [Índice a 1920 px](capturas/indice-1920.jpg)

[Biblioteca a 390 px](capturas/biblioteca-390.jpg) · [Biblioteca a 1440 px](capturas/biblioteca-1440.jpg) · [Biblioteca a 1920 px](capturas/biblioteca-1920.jpg)

[Janela a 390 px](capturas/janela-390.jpg) · [Janela a 1440 px](capturas/janela-1440.jpg) · [Janela a 1920 px](capturas/janela-1920.jpg)

[Bancada a 390 px](capturas/bancada-390.jpg) · [Bancada a 1440 px](capturas/bancada-1440.jpg) · [Bancada a 1920 px](capturas/bancada-1920.jpg)

## Revisão das quatro interfaces

O Índice apresenta a foto de EEG na capa e oferece busca e sete destinos abaixo. A Biblioteca apresenta os recursos de identidade disponíveis sobre fundo claro.  O rodapé das quatro telas reúne o contato em corpo compacto.

O manual usa NeuroDynamics Brand e o SSO usa NeuroDynamics Auth. Os quatro arquivos em media/brand-*.svg e media/auth-*.svg são as exportações da NRO Letra Regular 0.5 na prancha de assinaturas. A largura disponível no cabeçalho determina a composição. No Índice, na Biblioteca e na Bancada, as assinaturas medem 24 px em linha e 29 px em coluna. A Janela usa 32 e 39 px. Nos logins, o formulário fica no centro do espaço à direita; a janela de vídeo tem controle de pausa e a descrição da imagem fica no texto alternativo. Em celular, economia de dados ou movimento reduzido, a mesma área mostra uma foto aprovada.

Na Janela, três formas arredondadas se movem sob o vidro conforme o tempo de reprodução. Cada uma recebe um dos três tons extraídos do quadro apresentado. As tabelas RGB das duas codificações e do pôster são reconstruídas com `python propostas/gerar-paleta.py` (FFmpeg e ffprobe). A pausa fixa as formas e os modos estáticos usam a paleta do pôster.

### Origem das fotos

Consulta somente de leitura feita em 9 de dezembro de 2026 pela função pública fotos_banco_publico do SOMA com `node scripts/fotos.mjs --sem-geradas --json`. A consulta retornou 129 registros. As três fotos usadas como ilustração vieram desse retorno. O crédito é NeuroDynamics.

| ID público no banco | Aplicação |
|---|---|
| neurodynamics/hero-eeg-perfil | Índice |
| neurodynamics/hero-corredor-protese | Janela |
| neurodynamics/hero-cirurgia | Bancada |

[Visão das quatro propostas](capturas/propostas-1440.jpg)

## Tipografia proposta

[Amostra em fundo claro e escuro](capturas/letra-1440.jpg). NRO Letra é um alfabeto original monolinear, desenhado em uma grade, com hastes de corte reto, terminais oblíquos nas ascendentes e ombros compactos. O complemento é texto real. A assinatura principal usa a geometria do SVG oficial. A equipe possui a Cillop Bold. NRO Letra é uma alternativa de peso regular para os nomes de plataforma. A revisão 2 foi comparada com a Cillop Bold enviada pela equipe. Mudaram os contornos de a, b, d, g, n, r, s, o espaço dos caracteres estreitos e a terminação das hastes. A fonte da equipe serviu como referência visual. Os contornos de NRO Letra foram desenhados separadamente.

O fonte editável está em design-system/tipo/gerar.py. Inkscape e fontTools participam apenas da autoria. Os clientes recebem WOFF2, e o Android recebe TTF. O conjunto atende nomes de plataforma em alfabeto latino, incluindo os acentos de Seleção, Gestão e Estúdio. O texto corrido mantém as fontes do institucional.

## Verificação das propostas

No Chromium, a partir das respectivas homes, seguindo links visíveis no desktop:

| Tarefa | Manual atual | Índice |
|---|---:|---:|
| Abrir as diretrizes de logo | 2 | 1 |
| Baixar o imagotipo preto | 1 (PNG) | 1 (SVG) |
| Abrir a paleta | 2 | 1 |


Busca por teclado, Escape para limpar, link de salto, controle mostrar/ocultar senha, formulário local e links de destino exercitados em Chromium. As propostas foram verificadas em 320, 390, 1440 e 1920 px. As imagens de revisão estão em capturas/.

## Referências

Nos repositórios nextlevelbuilder/ui-ux-pro-max-skill e Leonxlnx/taste-skill, ambos MIT na revisão consultada, usamos hierarquia por escala, contexto de tarefa, foco visível, espaçamento proporcional e composições distintas por direção. Nenhum trecho dessas implementações entrou nas propostas.

[Comparação tipográfica com a referência fornecida, o primeiro desenho e a revisão 2](capturas/comparacao-tipografica.png)

## Alcance da rodada

A fundação usa o SVG oficial, nomes em texto real, a fonte local, os ícones de instalação, o manifesto e a folha de estilos da versão 1. A fonte canônica e as cópias podem ser conferidas com `node scripts/sincronizar-identidade.mjs --check`. As rotas anteriores do manual são geradas por `scripts/montar.mjs`. Seleção conserva seu cabeçalho. OncoLink, o validador de documentos e Patrimônio ficaram fora da mudança visual.

Na instância de revisão passaram os builds do Studio, Projects, Docs, Broadcaster web e do renderer Electron. Passaram 55 testes unitários e 386 verificações no navegador do Studio, 104 testes de Projects e 61 de Docs. A checagem independente dos previews antigos do design system indicou divergências em arquivos preexistentes. O Android nativo ficou sem build verificado porque o wrapper Gradle não conseguiu baixar a distribuição. As telas em Chromium foram verificadas por amostragem; a cobertura de teclado e de páginas autenticadas em todos os produtos continua parcial.

As propostas de login usam dados de demonstração e não enviam credenciais. A implementação de SSO, o redesenho em produção e a reorganização operacional dos menus do Broadcaster aguardam a escolha das direções. O inventário administrativo do Supabase permanece pendente de acesso.
