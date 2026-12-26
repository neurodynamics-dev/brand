# Critérios de qualidade

## Ciclo de vida de um elemento

Adaptado da escala do VA.gov e dos critérios do GOV.UK e do NHS.

| Estado | Significa | Pode usar? |
|---|---|---|
| Proposto | Útil para mais de uma tela e sem equivalente na biblioteca | Não |
| Candidato | Desenho aprovado, em teste numa tela-piloto | Só no piloto |
| Disponível | Cumpre a definição de pronto | Sim |
| Consolidado | No ar em dois sistemas há três meses | Sim, preferir |
| Obsoleto | Tem substituto indicado e data para sair | Não em tela nova |

## Definição de pronto

- [ ] Ficha preenchida: propósito, anatomia, variantes, estados, quando não usar
- [ ] Todos os estados: repouso, hover, foco, pressionado, desativado, carregando, erro, vazio
- [ ] Temas claro e escuro; 320, 390, 768, 1440 e 1920 px; texto ampliado a 200%
- [ ] Teclado e foco segundo o padrão ARIA correspondente; testado com leitor de tela
- [ ] Contraste AA sobre todas as superfícies em que aparece
- [ ] Só papéis de token; nenhum valor bruto
- [ ] Conteúdo real: nome longo, número grande, lista vazia, texto em português
- [ ] Movimento reduzido respeitado
- [ ] Testes de comportamento, imagem e acessibilidade no CI

## Metas

A linha de base é o [inventário](../fase-1/inventario.md) de dezembro de 2026. As metas são propostas, a confirmar na Fase 2.

| Medida | Portal | Projects | Meta |
|---|---:|---:|---:|
| Tamanhos de fonte | 31 | 23 | até 9 |
| Raios de canto | 19 | 15 | até 3 |
| Formas de botão sem classe do sistema | 49 | 9 | 0 |
| Telas escuras com falha de contraste | 110 de 110 | 32 de 32 | 0 |
| Regras críticas de acessibilidade violadas | 2 | 1 | 0 |
| CSS próprio do sistema (sem comprimir) | 306 KB | 54 KB | cair a cada migração |

Metas de carregamento (LCP até 2,5 s, INP até 200 ms, CLS até 0,1, os limites "bom" dos Core Web Vitals) entram na Fase 3. **Ainda não há medida de campo**, e a deste levantamento, local, não serve de base.

## Auditores previstos para a Fase 3

| Auditor | Tipo | Verifica |
|---|---|---|
| Tokens | Automático, bloqueia o PR | Valor bruto, classe fora da biblioteca, cópia desatualizada |
| Acessibilidade | Automático, bloqueia | axe em cada tela e tema; roteiro de teclado |
| Imagem | Automático, pede revisão | Diferença visual por componente e tela-piloto |
| Carregamento | Automático, bloqueia | Peso de CSS, JS, fontes e imagens por tela |
| Marca | Agente de IA, comenta | Hierarquia, uso de cor, fotografia, tom do texto |
| Usabilidade | Agente de IA, comenta | Estados que faltam, caminhos sem saída, excesso de ações |

Regra que uma máquina decide com certeza fica no auditor automático. O agente opina sobre o que exige julgamento e não bloqueia sozinho.
