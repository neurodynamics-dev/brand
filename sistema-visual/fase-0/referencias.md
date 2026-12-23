# Referências

O que foi pesquisado, o que combina com a proposta e o que fica de fora. Versões, licenças e datas consultadas no registro do npm em 23/12/2026. O suporte dos navegadores vem do pacote `web-features`, na mesma data.

**O critério.** O novo visual (o [Índice](../../propostas/README.md) e o site) é chapado, tipográfico e fotográfico: papel ou preto, Archivo leve em tamanho grande, linhas finas no lugar de caixas, cor quase ausente. Uma referência entra se ajuda nisso, tem licença que permite uso, está ativa e funciona tanto no portal, que não tem build, quanto no Projects, que é React.

## Adotar

| Referência | Para quê | Licença |
|---|---|---|
| [DTCG 2025.10](https://www.designtokens.org/TR/2025.10/) | Formato dos tokens. Primeira versão estável, com módulo próprio para temas. É relatório de grupo comunitário, não padrão do W3C | aberta |
| [Style Dictionary](https://styledictionary.com) 5.8 | Gerar `tokens.css`, TypeScript e Kotlin da mesma fonte | Apache-2.0 |
| [WCAG 2.2 em português](https://www.w3.org/Translations/WCAG22-pt-BR/) e [ABNT NBR 17225](https://www2.camara.leg.br/a-camara/estruturaadm/gestao-na-camara-dos-deputados/responsabilidade-social-e-ambiental/acessibilidade/pdfs/ABNTNBR17225AcessibilidadeDigitalparaWeb.pdf) | A régua de acessibilidade: nível AA. A norma brasileira, de 2025, parte da WCAG 2.2 | aberta |
| [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) | Teclado e foco de cada componente | W3C |
| [axe-core](https://github.com/dequelabs/axe-core) 4.14 e Playwright | Auditor de acessibilidade e regressão visual. O Playwright já é usado nos repositórios | MPL-2.0, Apache-2.0 |
| [Stylelint](https://stylelint.io) 18 com `declaration-strict-value` | Impedir cor, raio e fonte fora dos tokens, hoje verificados por expressão regular em `auditar.mjs` | MIT |
| [Lucide](https://lucide.dev) 1.96 | Completar o conjunto próprio de ícones. Mesma grade de 24, traço ajustável para 1,7 | ISC |
| [DESIGN.md](https://github.com/google-labs-code/design.md) 0.5 | Resumo da marca que agentes de IA leem e que tem verificador. **O formato está em alfa:** será gerado dos tokens, nunca editado à mão | Apache-2.0 |

## Estudar

Servem de modelo de estrutura ou comportamento. Nenhuma vira dependência sem passar por protótipo.

| Referência | O que observar |
|---|---|
| [GOV.UK](https://design-system.service.gov.uk/community/contribution-criteria/) e [NHS](https://service-manual.nhs.uk/community-and-contribution/contribution-criteria) | Critérios de entrada: útil e único para propor; usável, consistente e versátil para publicar. O NHS acrescenta a segurança clínica |
| [VA.gov](https://design.va.gov/about/maturity-scale) | Escala de maturidade de cada componente. Base da nossa |
| [Carbon](https://carbondesignsystem.com) | Tabelas densas, gráficos e formulários longos |
| [Primer](https://primer.style) | Navegação de aplicativo, listas de trabalho, tokens funcionais |
| [Radix](https://www.radix-ui.com), [Base UI](https://base-ui.com) e [React Aria](https://react-spectrum.adobe.com/react-aria/) | Anatomia e comportamento sem estilo. São React, então não atendem o portal |
| [Zag](https://zagjs.com) | O mesmo como máquinas de estado, sem depender de React. É o plano B se o comportamento nativo não bastar |
| [Web Awesome](https://webawesome.com) | Biblioteca em elementos customizados: como documenta e distribui |
| [Atlassian](https://atlassian.design) | Quadro e arrastar e soltar com alternativa por teclado |
| [GOV.BR](https://www.gov.br/ds/home) | Convenções brasileiras de formulário, data e documento |
| [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) | Lista de detalhes de interação para o auditor de usabilidade |
| [Storybook](https://storybook.js.org/docs/ai/mcp/overview) 11 | Catálogo e servidor MCP para agentes. **O MCP só atende React** e o manifesto ainda não é estável |

## Deixar de fora

| Referência | Motivo |
|---|---|
| Tailwind e shadcn/ui | Trazem outra linguagem de estilo e uma aparência reconhecível. Copiar o código para cada projeto é o que queremos parar de fazer |
| Material e Fluent | A identidade do fornecedor aparece na tela |
| Shopify Polaris (React) | Descontinuado no npm |
| Shoelace | Sem versão nova desde março de 2025; o sucessor é o Web Awesome |
| Phosphor | Sem versão nova desde março de 2024 |
| Kits de blocos animados e efeitos prontos | Brilho, gradiente e vidro são o que o novo visual retira |

## O que o navegador já faz

Cada item nativo é código a menos para escrever, carregar e testar.

| Recurso | Situação | Uso |
|---|---|---|
| `<dialog>`, `@layer`, `:has()`, container queries, `light-dark()`, subgrid | Consolidado | Pode ser a base |
| Popover, `@starting-style`, `<details name>`, View Transitions na mesma página | Recente, nos três motores | Usar |
| Anchor positioning, View Transitions entre páginas, `popover=hint` | Chegou aos três motores neste mês | Usar com alternativa |
| `@scope`, style queries, `field-sizing` | 2026 | Como melhoria |
| `<select>` customizável | Falta o Firefox | Ainda não. Fica o `select.js` |

## Material próprio

O melhor ponto de partida já é nosso: os papéis de cor de `tokens.css`, os contratos de `design-system/v3/components`, o auditor, a distribuição, as assinaturas, o banco de imagens e a skill que o lê.
