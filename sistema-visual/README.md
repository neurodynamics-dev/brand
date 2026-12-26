# Sistema visual das plataformas

O projeto que leva o novo visual da NeuroDynamics ao Portal do Membro e ao Projects e termina numa biblioteca única de elementos, usada em todos os sistemas da equipe.

| Fase | O que entrega | Situação |
|---|---|---|
| 0. Referências e forma | [Referências selecionadas](fase-0/referencias.md), [arquitetura](fase-0/arquitetura.md), [critérios de qualidade](fase-0/qualidade.md) e [ficha de componente](fase-0/ficha-de-componente.md) | Pronta para revisão |
| 1. Levantamento | [Inventário das duas plataformas](fase-1/inventario.md), medido no navegador, com os [dados](fase-1/dados/) e o script que os refaz | Pronta para revisão |
| 2. Propostas | Direção visual, elementos redesenhados e telas-piloto, para a equipe escolher | Depende das decisões abaixo |
| 3. Interação e biblioteca | Protótipos testados, biblioteca versionada, skills, agentes e auditores | |
| 4. Expansão | Studio, Seleção, Docs, Broadcaster e os demais | |

## Quando cada fase termina

- **Fase 2:** toda família do inventário tem um destino (fica, funde, muda, sai), as telas-piloto foram aprovadas nos dois temas e no celular, e as regras escritas foram atualizadas para não contradizer o visual novo.
- **Fase 3:** cada elemento cumpre a [definição de pronto](fase-0/qualidade.md#definição-de-pronto), os auditores rodam no CI dos dois repositórios e a biblioteca está publicada com acesso restrito.
- **Fase 4:** cada sistema passa pelo mesmo caminho: medir, mapear, migrar, auditar.

## Decisões que destravam a Fase 2

1. **Texto corrido:** Instrument Sans, que está no ar, ou NRO Serif, que está em rascunho no [brand#36](https://github.com/neurodynamics-dev/brand/pull/36), [membro#83](https://github.com/neurodynamics-dev/membro/pull/83), [projects#3](https://github.com/neurodynamics-dev/projects/pull/3) e [website#19](https://github.com/neurodynamics-dev/website/pull/19).
2. **Synapse na ação principal:** o manual e o site já usam botão em tinta ou papel. O portal ainda usa Synapse.
3. **Onde mora a biblioteca restrita:** este repositório é público, então um login na página não protege os arquivos. Ver [arquitetura](fase-0/arquitetura.md#acesso-restrito).

## Medir de novo

Com `membro/` e `projects/` ao lado de `brand/`:

```sh
npm ci --prefix ../projects && npm --prefix ../projects run build
npm ci --prefix scripts/inventario
node scripts/inventario/medir.mjs
```

Leva cerca de um minuto e meio. Usa só os dados de demonstração dos dois repositórios.
