# Auditores das interfaces

Conferem se uma tela segue a marca, funciona para todo mundo e abre depressa. Node 22, com os sistemas ao lado de `brand/`.

```bash
npm ci --prefix scripts/auditoria                               # uma vez
node scripts/auditoria/tudo.mjs --app membro                    # os três, um depois do outro
node scripts/auditoria/tudo.mjs --app membro --base ultima      # só falha no que é novo
node scripts/auditoria/tudo.mjs --app projects --rotas /p/EQUIO --capturas /tmp/telas
```

| Script | Confere | O que significa cada código |
|---|---|---|
| `marca.mjs` | cor, letra, forma, blocos e texto, no código e, com `--telas`, na tela aberta | `--regras` |
| `acesso.mjs` | contraste, nomes, teclado, toque, letra a 200%, movimento; abre também busca, menus e janelas | `--verificacoes` |
| `carga.mjs` | quanto cada tela baixa, por arquivo, e em quanto tempo aparece | `--medidas` |

Todos aceitam `--json`, `--base`, `--rotas`, `--todas` e `--raiz`, e saem com 1 quando há falha. Sugestão não derruba. Sem `--todas`, abrem as telas marcadas `principal`, em cerca de um minuto cada.

- **Regra nova ou exceção:** `regras.json`. Os raios são lidos de `_biblioteca/fonte/10-tokens.css`.
- **Palavra nova:** `membro/_3.0/TEXTOS.md`, `regras.json` e `membro/testes/textos.mjs`, que falha se os dois divergirem.
- **Tela, janela ou menu novo:** `apps/<sistema>/rotas.json`. O que não está lá não é aberto.
- **Metas de peso e tempo:** `apps/<sistema>/orcamento.json`.
- **Exceção numa linha:** `/* auditar: ok, <motivo> */`. Sem motivo, vira desvio.
- **Linha de base:** `sistema-visual/auditoria/base-AAAA-MM-DD.json`. Refaça com `tudo.mjs --app membro --app projects --sair <caminho sem extensão>` quando os números caírem, nunca para deixar passar um desvio.

Mudou uma regra? `npm test --prefix scripts/auditoria`: cada uma tem um caso certo e um errado.
