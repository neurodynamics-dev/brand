# Sistema visual das plataformas

O projeto que leva o novo visual da NeuroDynamics ao Portal do Membro e ao Projects e termina numa biblioteca única de elementos, usada em todos os sistemas da equipe.

| Fase | O que entrega | Situação em 27/12/2026 |
|---|---|---|
| 0. Referências e forma | [Referências selecionadas](fase-0/referencias.md), [arquitetura](fase-0/arquitetura.md), [critérios de qualidade](fase-0/qualidade.md) e [ficha de componente](fase-0/ficha-de-componente.md) | Concluída |
| 1. Levantamento | [Inventário das duas plataformas](fase-1/inventario.md), com os [dados](fase-1/dados/) e o script que os refaz | Concluída |
| 2. Propostas | Uma direção só, aplicada ao SOMA 3.0 e ao Projects, e a [adaptação do sistema de marca](../_biblioteca/proposta-marca/) | Concluída; a revisão final está em `membro/_3.0/PASSAGEM.md` |
| 3. Interação e biblioteca | [NRO UI](../_biblioteca/LEIAME.md), [auditores](../scripts/auditoria/LEIAME.md), skills e agentes | Concluída; falta reduzir o peso do Início do SOMA |
| 4. Expansão | Docs, Studio e Broadcast | [Passagem](passagem/README.md): instruções, pontos de partida e ordem de trabalho |

As decisões que valem para todos os sistemas estão em [passagem](passagem/README.md#decisões-já-tomadas).

## Medir de novo

Com `membro/` e `projects/` ao lado de `brand/`:

```sh
npm ci --prefix ../projects && npm --prefix ../projects run build
npm ci --prefix scripts/inventario
node scripts/inventario/medir.mjs
```

Leva cerca de um minuto e meio. Usa só os dados de demonstração dos dois repositórios.
