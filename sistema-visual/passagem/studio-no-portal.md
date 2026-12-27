# O Studio que está no portal

Mapa de 27/12/2026 do Studio de `neurodynamics-dev/membro`, já migrado para a NRO UI, menos o criador. Serve de modelo para [studio.md](studio.md).

JS clássico global, sem build. `pageStudio(sub, sub2)` em mod-studio.js recebe a rota e chama `stModulo(nome)` para baixar o resto.
Permissão: `podeStudio()` (nucleo/acervo.js:96) = quem aprova, ou está em `studio_config.grupos_acesso`. A rota espera `state.studioPronto`.

## Telas, rotas e funções

| Rota | Tela | Arquivo | Funções de entrada | NRO UI |
|---|---|---|---|---|
| `#/studio` | quadro por situação | mod-studio.js | `stQuadro`, `stCartao`, `stMover`, `stModalPublicada` | sim (`NRO.quadro`) |
| `#/studio/calendario` | mês e semana, lista "Sem data" | mod-studio.js | `stCalendario`, `stSoltarSemData`, `stMudarData`, `stModalData` | sim (`NRO.calendario`) |
| `#/studio/ideias` | ideias e captura rápida | mod-studio.js | `stIdeias`, `stIdeiaRapida`, `stGuardarIdeia`, `stModalIdeia` | sim |
| `#/studio/POST-14` | publicação: plano, aprovação, artes, histórico | mod-studio-publicacao.js | `stPublicacao`, `stAprovHTML`, `stModalDecidir`, `stSalvarPlano`, `stBaixarTodas` | sim |
| janela na publicação | artes prontas (subir, ordenar, tirar) | mod-studio-publicacao.js | `stArtesAbrir`, `stArtesSoltar`, `stArtesSalvar` | sim, com `.cr-prog` do criador |
| `#/studio/config/acesso, contas, imprensa, recursos` | configurações | mod-studio-config.js | `stConfig`, `stCfgAcesso`, `stCfgContas`, `stCfgImprensa`, `stCfgRecursos` | sim |
| `#/studio/banco` | banco de imagens: avaliar, buscar, por link | mod-fotos.js | `fotoBancoImagens`, `ftAvaliar`, `ftModalBusca`, `ftModalLinks` | sim, com a grade `.cr-us-*` do criador |
| `#/studio/criar[/modelo]`, `#/studio/POST-14/arte` | o criador de peças | mod-criador.js (2126 em diante) | `crPaginaCriar`, `crPaginaArte`, `crMonta`, `crPainelEsq`, `crPainelDir` | **não** |
| `#/studio/modelos` | galeria dos modelos | mod-criador.js (2695) | `crPaginaModelos` | **não** |

Compartilhado: `stNav`, `stTopo`, `stUrls` (endereços assinados), `stPlanoHTML/stPlanoLigar/stPlanoLer` (campos `#sp-*`), usados por quadro, publicação e pela janela "Salvar no quadro" do criador (`crModalSalvar`, 2589).
Constantes em nucleo/dominio.js:111-172: `STUDIO_STATUS`, `STUDIO_REDES`, `STUDIO_FORMATOS`, `STUDIO_PILARES`, `STUDIO_TIPOS`, `studioTipo()`.
CSS: css/studio.css (104 linhas, tokens novos, `@layer telas`), css/criador.css (135 linhas, `@layer antigo`, com `--card --dim --fd --fm --ink --line --line2 --muted --panel`), css/fotos.css.

## Banco

Tabelas lidas direto: `studio_publicacoes`, `studio_aprovacoes`, `studio_historico`, `studio_config`, `studio_recursos`, `site_imprensa`, `fotos`, `foto_temas`.
Escritas diretas: `studio_config`, `studio_recursos`, `site_imprensa`. Publicação e foto só mudam por RPC.

| RPC | Quem chama | Definida em |
|---|---|---|
| `studio_publicacao_salvar(p)` | studio, publicação, criador | db/v23_studio.sql |
| `studio_mover(p_id, p_status, p_link)` | studio, publicação, criador | db/v23_studio.sql |
| `studio_decidir(p)` | publicação | db/v23_studio.sql |
| `studio_excluir(p_id)`, `studio_lembretes()` | studio | db/v23_studio.sql |
| `foto_decidir` | fotos | db/2.26.0_banco_de_imagens.sql |
| `fotos_adicionar(p_fotos)` | fotos | db/2.26.0 (a mais nova; também em 2.24.0 e 2.25.0) |
| `foto_salvar`, `foto_imagem_definir` | fotos | db/2.24.0_fotos.sql |
| `foto_status_definir` | fotos | db/2.25.0_fotos_sem_votacao.sql |

`studio_config`, uma linha: `grupos_acesso`, `grupos_aprovadores`, `aprovacoes_minimas` (1 a 3), `lembrete_email`, `contas`, `links` (db/v30_emails.sql), `unsplash_chave`, `pexels_chave`.
Arquivos: bucket privado `studio` (`<id da publicação>/`, `<id>/fontes`), 25 MB; bucket público `fotos`, 5 MB.
Regras no banco, que a tela só antecipa: "pronta" exige as aprovações mínimas; "publicada" só sai de "pronta" e pede o link; configurar é de quem aprova.
Fora do Studio também leem: a Agenda (nucleo/agenda-comum.js:65, publicações com data) e o rodapé dos e-mails (mod-mailer.js, `contas` e `links`).

## O que falta

1. **mod-criador.js, linhas 1842 em diante, e css/criador.css.** Ainda usam a casca antiga: `cabecalho` (1), `ibtn` (5), `aviso-box` (4), `confirma(` (2), `.acts` (7), `chip-b` (5), `abreModal` com HTML próprio (8). Troca sugerida: `UI.cab`, `UI.secao`, `UI.campo`, `UI.recorte` ou `UI.escolhas`, `NRO.menu` nas lâminas, `NRO.perguntar`.
2. Acesso no criador, medido pelo auditor: botão da lâmina com `aria-label="Lâmina 1"` diferente do texto à vista (impede); no celular, acentos de 28 px (`.cr-ac`), temas de 42 px (`.cr-tema`) e a chave "Área segura" de 20 px (alvo é 44).
3. `.cr-us-*`, `.cr-prog`: levar para um lugar comum antes de apagar css/criador.css, porque mod-fotos.js e mod-studio-publicacao.js usam.
4. Celular do criador: a barra do topo ocupa três linhas; a ordem é palco, painel esquerdo, painel direito.
5. Carimbar em index.html/versões os arquivos novos mod-studio-publicacao.js e mod-studio-config.js (scripts/carimbar.mjs, do líder).

## Armadilhas

- **Linhas 30 a 1842 de mod-criador.js são o motor de desenho.** O que sai é marca publicada: nenhum pixel muda. Prova: `REF=bad51cd node testes/pecas-iguais.mjs` (289 saídas).
- `crREADME()` (o arquivo que se dá a uma IA) entra na conferência por hash em `pecas-iguais` e em `testes/select-e-studio-ia.mjs`. Mudar chave de modelo, tema, leiaute ou campo, ou a medida de um tamanho, muda o arquivo; rótulo à vista não muda. A descrição `d` dos leiautes pode mudar: só aparece no (i).
- Textos de exemplo dos modelos (`CR_LAYOUTS`, `crTrocarLayout`) são conteúdo de peça. Travessão ali fica.
- As cores de `.cr-tema`, `.cr-ac` e do canvas são conteúdo da peça (vêm de `CR_TEMAS` e `CR_ACENTOS`, em `style`): ficam fixas.
- `#sp-*` existe no plano do Studio **e** em mod-site.js (projeto do site). Nunca na mesma tela; não junte as duas numa janela.
- O histórico chega do banco com seta e é reescrito por `stHistTexto`. Não corrija no banco.
- Hora em branco no plano vira 18:00 (`stPlanoLer`).
- No calendário, o evento arrasta por ponteiro (biblioteca) e a lista "Sem data" por arrastar nativo (`stSoltarSemData`). Os testes usam os dois gestos.
- Os `select` são do navegador com `appearance:base-select`: a seta abre a lista, não troca o valor. No teste: Espaço, seta, Enter.
- `UI.info` no título de uma janela recebe o primeiro foco e abre a dica por cima. Depois de `abreModal`, ponha o foco no primeiro campo (ver `mlFoco` em mod-mailer.js).
- `iframe` em foco não casa com `:focus` no CSS. A prévia avisa por `contentWindow` (`mlFocoPrevia`, `marcaPreviaFoco`).
- O rascunho do criador mora no `localStorage` (`CR_RASCUNHO`), só para peça nova; foto enviada é grande demais e pode não ficar guardada.
- Endereço antigo `#/studio/curadoria[/aba]` cai em `#/studio/banco`: sem aba em nucleo/rotas.js:72, com aba em `pageStudio`.
- `ibtn` desenha `.icon-btn` com `.n-ic` dentro, sem `.ic`: seletor de CSS por `.ic` não pega.

## Testes (rodar na raiz de `membro`, com `python3 -m http.server 8765` ao lado)

`studio.mjs` (59), `studio-artes.mjs` (39), `studio-laminas.mjs` (14), `select-e-studio-ia.mjs` (13), `fotos.mjs` (68), `pecas-iguais.mjs` (289), `colisoes.mjs`, e `textos.mjs --todos /studio /studio/criar ...`. Todos passaram em 27/12/2026.
Banco falso: testes/stub-supabase.js. O `POST-9` de studio.mjs depende de duas ideias criadas antes no mesmo teste.
